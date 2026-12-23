import http from 'node:http';
import https from 'node:https';
import { setTimeout as wait } from 'node:timers/promises';

const portalHost = 'legislatie.just.ro';
// The home page is not behind the check, and a pass picked up there is refused on the law pages.
const checkedPage = `https://${portalHost}/Public/DetaliiDocument/73657`;
const solverUrl = process.env.FLARESOLVERR_URL ?? 'http://flaresolverr:8191/v1';
// For everything one request needs; ssm-usor stops listening after 30 seconds.
const requestTimeoutMs = 35_000;
const solveTimeoutMs = 60_000;
// A nightly run asks for about 130 pages; without this pause each one would start its own browser
// when the check cannot be passed.
const failedSolvePauseMs = 5 * 60_000;
// The portal turns away the odd request even at a slow pace, for a second or two. The wait stays
// inside requestTimeoutMs whatever Retry-After says.
const busyWaitMs = 5_000;
const maxBusyWaitMs = 10_000;
const maxBodyBytes = 1024 * 1024;

const requestHeaders = ['accept', 'accept-encoding', 'accept-language', 'content-type', 'user-agent'];
const responseHeaders = [
  'cf-mitigated',
  'content-encoding',
  'content-language',
  'content-type',
  'etag',
  'last-modified',
  'location',
  'retry-after',
];

const log = (message) => console.log(`${new Date().toISOString()} ${message}`);
// fetch and an aborted request keep the actual reason in `cause`.
const reason = ({ cause, message }) => cause?.message || cause?.code || message;

let pass = null;
let solving = null;
let lastFailedSolve = -Infinity;

async function solve() {
  const response = await fetch(solverUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      cmd: 'request.get',
      url: checkedPage,
      maxTimeout: solveTimeoutMs,
      returnOnlyCookies: true,
    }),
    signal: AbortSignal.timeout(solveTimeoutMs + 10_000),
  });
  const { status, message, solution } = await response.json();
  if (status !== 'ok') throw new Error(message);
  const clearance = solution.cookies.find((cookie) => cookie.name === 'cf_clearance');
  if (!clearance || !solution.userAgent) throw new Error('FlareSolverr returned no usable pass');
  // Cloudflare ties the cookie to the browser's user agent and to this address.
  return { cookie: `cf_clearance=${clearance.value}`, userAgent: solution.userAgent, worked: false };
}

async function renewPass(refused) {
  if (pass !== refused) return pass;
  if (Date.now() - lastFailedSolve < failedSolvePauseMs) return null;
  const started = Date.now();
  solving ??= solve()
    .then((fresh) => {
      log(`FlareSolverr got a pass in ${Date.now() - started} ms`);
      pass = fresh;
      return fresh;
    })
    .catch((error) => {
      log(`could not pass the portal check: ${reason(error)}`);
      lastFailedSolve = Date.now();
      return null;
    })
    .finally(() => {
      solving = null;
    });
  return solving;
}

function askPortal({ method, url, headers, body, signal }, currentPass) {
  const sent = { host: portalHost };
  for (const name of requestHeaders) if (headers[name]) sent[name] = headers[name];
  if (body.length > 0) sent['content-length'] = body.length;
  if (currentPass) {
    sent['user-agent'] = currentPass.userAgent;
    sent.cookie = currentPass.cookie;
  }
  return new Promise((resolve, reject) => {
    const request = https.request(
      // media-net has no IPv6, so the pass is bound to the IPv4 address.
      { host: portalHost, path: url, method, headers: sent, family: 4, signal },
      (answer) => {
        readBody(answer).then(
          (content) => resolve({ status: answer.statusCode, headers: answer.headers, content }),
          reject
        );
      }
    );
    request.on('error', reject);
    request.end(body);
  });
}

async function readBody(incoming, maxBytes = Infinity) {
  const chunks = [];
  let size = 0;
  for await (const chunk of incoming) {
    size += chunk.length;
    if (size > maxBytes) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// The solve goes on when one caller leaves: the pass serves the requests after it.
const orAborted = (promise, signal) =>
  new Promise((resolve, reject) => {
    signal.throwIfAborted();
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    promise.then(resolve, reject);
  });

async function readPortal(asked) {
  const { method, url, signal } = asked;
  let waited = false;
  for (;;) {
    const used = pass;
    const answer = await askPortal(asked, used);
    if (answer.headers['cf-mitigated'] === 'challenge') {
      // The solve may have been for an earlier caller that has left since.
      if (used && used === pass && !used.worked) {
        log('the portal refused the new pass');
        pass = null;
        lastFailedSolve = Date.now();
        return answer;
      }
      if (!(await orAborted(renewPass(used), signal))) return answer;
    } else if (answer.status === 429 && !waited) {
      waited = true;
      const retryAfter = answer.headers['retry-after'];
      const waitMs = Math.min(Number(retryAfter) * 1000 || busyWaitMs, maxBusyWaitMs);
      log(`${method} ${url} 429, Retry-After ${retryAfter ?? 'not given'}: again in ${waitMs} ms`);
      await wait(waitMs, undefined, { signal });
    } else {
      if (used && answer.status !== 429) used.worked = true;
      return answer;
    }
  }
}

async function relay(incoming, outgoing) {
  const callerLeft = new AbortController();
  outgoing.on('close', () => {
    if (!outgoing.writableFinished) callerLeft.abort(new Error('the caller left'));
  });
  const body = await readBody(incoming, maxBodyBytes);
  if (!body) {
    outgoing.writeHead(413).end();
    return;
  }
  const { method, url, headers } = incoming;
  const signal = AbortSignal.any([callerLeft.signal, AbortSignal.timeout(requestTimeoutMs)]);
  const answer = await readPortal({ method, url, headers, body, signal });
  log(`${method} ${url} ${answer.status}`);
  // The zone obfuscates email addresses in the HTML it proxies; no-transform keeps Cloudflare from
  // rewriting the law's text.
  const sent = { 'cache-control': 'no-transform' };
  for (const name of responseHeaders) if (answer.headers[name]) sent[name] = answer.headers[name];
  outgoing.writeHead(answer.status, sent).end(answer.content);
}

const server = http.createServer((incoming, outgoing) => {
  if (incoming.url === '/healthz') {
    outgoing.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok\n');
    return;
  }
  relay(incoming, outgoing).catch((error) => {
    log(`${incoming.method} ${incoming.url} failed: ${reason(error)}`);
    outgoing.writeHead(502).end();
  });
});

server.listen(8080, () => log('listening on 8080'));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(0));
