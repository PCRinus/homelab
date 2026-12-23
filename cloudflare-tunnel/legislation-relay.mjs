import http from 'node:http';
import https from 'node:https';

const portalHost = 'legislatie.just.ro';
// The home page is not behind the check, and a pass picked up there is refused on the law pages.
const checkedPage = `https://${portalHost}/Public/DetaliiDocument/73657`;
const solverUrl = process.env.FLARESOLVERR_URL ?? 'http://flaresolverr:8191/v1';
const portalTimeoutMs = 35_000;
const solveTimeoutMs = 60_000;
// A nightly run asks for about 130 pages; without this pause each one would start its own browser
// when the check cannot be passed.
const failedSolvePauseMs = 5 * 60_000;
// The portal turns away the odd request even at a slow pace, for a second or two. ssm-usor gives up
// on a request after 30 seconds, so the wait stays short whatever Retry-After says.
const busyWaitMs = 5_000;
const maxBusyWaitMs = 10_000;
const maxBodyBytes = 1024 * 1024;

const requestHeaders = ['accept', 'accept-encoding', 'accept-language', 'content-type', 'user-agent'];
const droppedResponseHeaders = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'set-cookie',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (message) => console.log(`${new Date().toISOString()} ${message}`);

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
  if (!clearance) throw new Error('FlareSolverr returned no cf_clearance cookie');
  // Cloudflare ties the cookie to the browser's user agent and to this address.
  return { cookie: `cf_clearance=${clearance.value}`, userAgent: solution.userAgent };
}

async function renewPass(refused) {
  if (pass !== refused) return pass;
  if (Date.now() - lastFailedSolve < failedSolvePauseMs) return null;
  solving ??= solve()
    .then((fresh) => {
      log('passed the portal check');
      pass = fresh;
      return fresh;
    })
    .catch((error) => {
      log(`could not pass the portal check: ${error.message}`);
      lastFailedSolve = Date.now();
      return null;
    })
    .finally(() => {
      solving = null;
    });
  return solving;
}

function askPortal({ method, url, headers, body }, currentPass) {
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
      { host: portalHost, path: url, method, headers: sent, family: 4 },
      resolve
    );
    request.setTimeout(portalTimeoutMs, () => request.destroy(new Error('the portal timed out')));
    request.on('error', reject);
    request.end(body);
  });
}

async function readBody(incoming) {
  const chunks = [];
  let size = 0;
  for await (const chunk of incoming) {
    size += chunk.length;
    if (size > maxBodyBytes) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function relay(incoming, outgoing) {
  const body = await readBody(incoming);
  if (!body) {
    outgoing.writeHead(413).end();
    return;
  }
  const { method, url, headers } = incoming;
  const asked = { method, url, headers, body };
  let used = pass;
  let answer = await askPortal(asked, used);
  if (answer.headers['cf-mitigated'] === 'challenge') {
    const fresh = await renewPass(used);
    if (fresh) {
      answer.resume();
      used = fresh;
      answer = await askPortal(asked, used);
    }
  }
  if (answer.statusCode === 429) {
    const retryAfter = answer.headers['retry-after'];
    const waitMs = Math.min(Number(retryAfter) * 1000 || busyWaitMs, maxBusyWaitMs);
    log(`${method} ${url} 429, Retry-After ${retryAfter ?? 'not given'}: again in ${waitMs} ms`);
    answer.resume();
    await wait(waitMs);
    answer = await askPortal(asked, used);
  }
  log(`${method} ${url} ${answer.statusCode}`);
  outgoing.writeHead(
    answer.statusCode,
    Object.fromEntries(
      Object.entries(answer.headers).filter(([name]) => !droppedResponseHeaders.has(name))
    )
  );
  answer.on('error', () => outgoing.destroy());
  answer.pipe(outgoing);
}

const server = http.createServer((incoming, outgoing) => {
  if (incoming.url === '/healthz') {
    outgoing.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok\n');
    return;
  }
  relay(incoming, outgoing).catch((error) => {
    log(`${incoming.method} ${incoming.url} failed: ${error.message}`);
    if (outgoing.headersSent) outgoing.destroy();
    else outgoing.writeHead(502).end();
  });
});

server.listen(8080);
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(0));
