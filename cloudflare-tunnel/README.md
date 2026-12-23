# Cloudflare Tunnel & Terraform Configuration

This directory contains the infrastructure-as-code setup for managing Cloudflare resources including DNS records, Zero Trust Tunnels, Zero Trust Access (SSO authentication), and zone settings.

## 📁 Directory Structure

```
cloudflare-tunnel/
├── compose.yml              # Docker Compose for running cloudflared
├── legislation-relay.mjs    # The legislatie.just.ro relay (Node script)
├── mmuncii-relay.conf       # nginx config for the mmuncii.gov.ro relay
├── cdep-relay.conf          # nginx config for the www.cdep.ro relay
├── tunnel-token            # Tunnel authentication token (gitignored)
├── main.tf                 # Main Terraform configuration (provider, variables, zone settings)
├── dns.tf                  # DNS records
├── tunnel.tf               # Zero Trust tunnel configuration
├── access.tf               # Zero Trust Access configuration (SSO/authentication)
├── waf.tf                  # WAF custom rules and security settings
├── r2.tf                   # R2 bucket for Terraform state
├── terraform.tfvars        # Variable values (gitignored - contains sensitive data)
└── README.md              # This file
```

## 🔐 Prerequisites

### Required Tools
- **Terraform** (`~> 1.5+`)
- **Docker & Docker Compose** (for running the tunnel)
- **cf-terraforming** (installed at `/usr/local/bin/cf-terraforming`)

### System Requirements

Cloudflared requires increased UDP buffer sizes for optimal performance. This has been configured system-wide:

```bash
# Already configured in /etc/sysctl.d/99-cloudflared.conf
net.core.rmem_max=7500000
net.core.wmem_max=7500000
```

These settings:
- Increase UDP receive/send buffer max from 416KB to 7.5MB
- Eliminate QUIC buffer warnings in cloudflared logs
- Are system-wide (affect all applications, but only used when explicitly requested)
- Persist across reboots
- Are safe and commonly used for high-throughput network applications

If you need to reapply these settings:
```bash
sudo sysctl -p /etc/sysctl.d/99-cloudflared.conf
```

### Environment Variables
Set these before running Terraform commands:

```bash
export CLOUDFLARE_API_TOKEN="your-api-token-here"

# Required for R2 state backend
export AWS_ACCESS_KEY_ID="your-r2-access-key"
export AWS_SECRET_ACCESS_KEY="your-r2-secret-key"
```

### API Token Permissions
For this stack, use least privilege and scope resources to:
- **Account Resources**: `Include -> Techsly SRL`
- **Zone Resources**: `Include -> home-server.me`

You can use either one token for all operations, or two tokens:
- **Plan token** (read-only) for `terraform plan`
- **Apply token** (edit) for `terraform apply` and CI deploys

Required permission groups (same list for both tokens):
- **Zone -> Zone -> Read/Edit**
- **Zone -> DNS -> Read/Edit**
- **Zone -> Zone Settings -> Read/Edit**
- **Zone -> Zone WAF -> Read/Edit**
- **Zone -> Cache Rules (Rulesets) -> Read/Edit**
- **Account -> Cloudflare One Networks -> Read/Edit**
- **Account -> Cloudflare One Connector: cloudflared -> Read/Edit**
- **Account -> Access: Organizations, Identity Providers, and Groups -> Read/Edit**
- **Account -> Access: Apps and Policies -> Read/Edit**
- **Account -> Access: Service Tokens -> Read/Edit** (the legislation relay's token; without it the apply fails with `auth.forbidden` on `access/service_tokens`)
- **Account -> Workers R2 Storage -> Read/Edit**

> Use **Read** for plan-only tokens and **Edit** for apply/deploy tokens.

## 🚀 Terraform Usage

### Initialize Terraform
```bash
terraform init
```

### View Changes
```bash
terraform plan
```

### Apply Changes
```bash
terraform apply
```

### Import Existing Resources
If you need to import additional resources:

```bash
# Generate Terraform config from Cloudflare
cf-terraforming generate \
  --token $CLOUDFLARE_API_TOKEN \
  -z <zone-id> \
  --resource-type "cloudflare_dns_record" > new_resources.tf

# Generate import commands
cf-terraforming import \
  --token $CLOUDFLARE_API_TOKEN \
  -z <zone-id> \
  --resource-type "cloudflare_dns_record" > import.sh

# Execute imports
bash import.sh
```

## 🔒 Cloudflare Tunnel Setup

### How It Works

1. **Tunnel Definition** (Terraform) - Creates the tunnel in Cloudflare
2. **Tunnel Configuration** (Terraform or Local) - Defines ingress rules
3. **Tunnel Daemon** (Docker) - Runs cloudflared to establish the connection

### Active Tunnel

- **Tunnel ID**: `0ba69785-f553-4e75-ae68-1f3f990e573d`
- **Name**: `homeserver`
- **Config Source**: `cloudflare` (managed via Terraform)

### Ingress Rules

Current services exposed through the tunnel:

| Hostname | Service | Port |
|----------|---------|------|
| `ha.home-server.me` | Home Assistant | 8123 |
| `books.home-server.me` | Calibre-Web Automated (`cwa`) | 8083 |
| `shelfmark.home-server.me` | Shelfmark | 8084 |
| `legislation-relay.home-server.me` | Legislation relay (Node) | 8080 |
| `mmuncii-relay.home-server.me` | mmuncii.gov.ro relay (nginx) | 8080 |
| `cdep-relay.home-server.me` | www.cdep.ro relay (nginx) | 8080 |

### Managing the Tunnel

**Start/Restart the tunnel:**
```bash
sudo docker compose up -d
sudo docker compose restart
```

**View tunnel logs:**
```bash
sudo docker compose logs -f cloudflared
```

**Stop the tunnel:**
```bash
sudo docker compose down
```

### Adding New Services

1. Set up the service's Docker network before deploying cloudflared. For example, the [ebooks Stack](../ebooks/README.md) creates `ebooks_default`, which cloudflared joins as an external network. Add it without a `gw_priority`: `media-net` keeps the default gateway so Home Assistant, on host networking, still sees the tunnel's requests from a trusted proxy address.
2. Add a proxied CNAME in [dns.tf](dns.tf) and a hostname rule before the final 404 in [tunnel.tf](tunnel.tf). Use the Docker service name and container port as the origin.
3. Check that the [wildcard Access application](access.tf) covers the hostname. Add the HTTPS URL to [Homepage](../homepage/services.yaml) and update [the layout](../homepage/settings.yaml) for new groups.
4. Review the Terraform plan on the PR. Merging to `main` applies Terraform and deploys Compose. Verify an anonymous request reaches the Access login and that the origin responds from the shared network.

## 🔧 Configuration Files

### terraform.tfvars
```hcl
zone_id    = "your-zone-id"
account_id = "your-account-id"
domain     = "home-server.me"
```

## 📊 Managed Resources

### DNS Records (selected)
- `www.home-server.me` - A record pointing to `203.0.113.10`
- `home-server.me` - CNAME to tunnel
- `books.home-server.me` and `shelfmark.home-server.me` - CNAMEs to tunnel
- `ha.home-server.me` - CNAME to tunnel
- `legislation-relay.home-server.me` - CNAME to tunnel
- `mmuncii-relay.home-server.me` - CNAME to tunnel
- `cdep-relay.home-server.me` - CNAME to tunnel

### Cloudflare Tunnel (1)
- Tunnel: `homeserver` (`0ba69785-f553-4e75-ae68-1f3f990e573d`)
- Tunnel Config: Remotely managed via Terraform

### Zone Settings (3)
- TLS 1.3: Enabled
- Automatic HTTPS Rewrites: Enabled
- SSL Mode: Strict

### WAF & Security (waf.tf)
- Custom WAF rules for traffic filtering
- Country allowlist (RO, GR, RS, HU only)
- Threat score challenges
- Bad bot/scanner blocking
- Cache bypass rules for Plex streaming

### Zero Trust Access
- **Identity Provider**: Google OAuth
- **Access Group**: Homelab Authorized Users
- **Protected Services**: `*.home-server.me` (wildcard)
- **Homepage** (`home-server.me`): Google login, same group as the protected services
- **Bypassed Services**: Home Assistant
- **Service Tokens Only**: `legislation-relay.home-server.me`, `mmuncii-relay.home-server.me` and `cdep-relay.home-server.me`

## 🛡️ Zero Trust Access (SSO Authentication)

Zero Trust Access provides Single Sign-On (SSO) authentication for all homelab services using Google as the identity provider.

### How It Works

```
User → Cloudflare Edge → Access Check → Tunnel → Service
                              ↓
                    Google OAuth Login
                    (if not authenticated)
```

1. User visits a protected service (e.g., `sonarr.home-server.me`)
2. Cloudflare Access checks for valid session cookie
3. If no valid session → redirect to Google login
4. After authentication → session cookie set for `*.home-server.me`
5. User can access all protected services without re-authenticating (SSO)

### Access Policies

| Domain | Policy | Description |
|--------|--------|-------------|
| `*.home-server.me` | **Protected** | Requires Google login (7-day session) |
| `home-server.me` | **Protected** | Homepage dashboard; the apex is outside the wildcard, so it has its own application (7-day session) |
| `ha.home-server.me` | **Bypass** | Home Assistant (uses own auth + mobile app) |
| `legislation-relay.home-server.me` | **Service Auth** | `ssm-usor-legislation` and `ssm-usor-legislation-non-prod` service tokens only |
| `mmuncii-relay.home-server.me` | **Service Auth** | Same two service tokens |
| `cdep-relay.home-server.me` | **Service Auth** | Same two service tokens |

### Authorized Users

Authorized users are defined in `access.tf` in the `cloudflare_zero_trust_access_group.authorized_users` resource:

```hcl
resource "cloudflare_zero_trust_access_group" "authorized_users" {
  account_id = var.account_id
  name       = "Homelab Authorized Users"

  include = [{
    email = {
      email = "mircea.casapu@gmail.com"
    }
  }]
}
```

To add more users, add additional email blocks:

```hcl
include = [
  { email = { email = "mircea.casapu@gmail.com" } },
  { email = { email = "family.member@gmail.com" } },
]
```

### Adding a New User

New users must be added in **two places** for authentication to work:

#### Step 1: Add to Google Cloud Console (Authentication)

This allows the user to authenticate via Google OAuth:

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Navigate to **APIs & Services** → **OAuth consent screen**
3. Scroll down to **Test users** section
4. Click **+ Add Users**
5. Enter the user's Gmail address (e.g., `newuser@gmail.com`)
6. Click **Save**

> **Note**: The OAuth app is in "Testing" mode, which limits access to explicitly added test users. This is intentional for security — only approved users can authenticate.

#### Step 2: Add to Cloudflare Access Group (Authorization)

This authorizes the user to access your services:

1. Edit `access.tf`
2. Add the new email to the `authorized_users` group:

```hcl
resource "cloudflare_zero_trust_access_group" "authorized_users" {
  account_id = var.account_id
  name       = "Homelab Authorized Users"

  include = [
    { email = { email = "mircea.casapu@gmail.com" } },
    { email = { email = "newuser@gmail.com" } },  # New user
  ]
}
```

3. Commit and push to trigger the deployment pipeline, or run:

```bash
cd cloudflare-tunnel
terraform apply
```

#### Why Both Steps?

| Layer | Purpose | Error if user is missing |
|-------|---------|--------------------------|
| **Google Test Users** | Can they authenticate with Google? | "You don't have access to this app" |
| **Cloudflare Access Group** | Are they authorized to access services? | "Access Denied" after Google login |

### Session Duration

- **Protected services**: 7 days (`168h`)
- **Bypass services**: N/A (no Access session needed)

After 7 days, users will need to re-authenticate via Google.

### Google OAuth Configuration

The Google Identity Provider is configured in `access.tf`. OAuth credentials are stored as:
- `google_oauth_client_id` - Variable in `terraform.tfvars`
- `google_oauth_client_secret` - Variable in `terraform.tfvars`

**Google Cloud Console Setup:**

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project (or use existing)
3. Navigate to **APIs & Services** → **OAuth consent screen**
   - Select **External** user type
   - Fill in app name, support email, and developer email
   - **Scopes**: Leave as default (no additional scopes needed)
     - Cloudflare Access only needs: `openid`, `email`, `profile` (included by default)
   - Add yourself as a **Test user**
   - Leave publishing status as **Testing** (limits to approved test users only)
4. Navigate to **APIs & Services** → **Credentials**
   - Click **+ Create Credentials** → **OAuth client ID**
   - Application type: **Web application**
   - Name: `Cloudflare Access`
   - Authorized redirect URI: `https://pcrinus.cloudflareaccess.com/cdn-cgi/access/callback`
5. Copy **Client ID** and **Client Secret** to `terraform.tfvars`

> **Note on Scopes**: Cloudflare Access only requires basic OpenID Connect scopes (`openid`, `email`, `profile`) which are included by default. You don't need to add any additional scopes in the OAuth consent screen.

> **Note on Publishing Status**: Keep the app in "Testing" mode. This means only explicitly added test users can authenticate — acting as an additional security layer. Users will see a "Google hasn't verified this app" warning on first login, which they can click through.

### Adding a New Protected Service

New services under `*.home-server.me` are automatically protected by the wildcard Access Application. Just:

1. Add the service to `tunnel.tf` (ingress rule)
2. Add DNS record in `dns.tf`
3. Apply Terraform changes

### Adding a New Bypass Service

To add a service that should NOT require authentication:

```hcl
# In access.tf
resource "cloudflare_zero_trust_access_application" "myservice_bypass" {
  account_id       = var.account_id
  name             = "My Service (Bypass)"
  domain           = "myservice.home-server.me"
  type             = "self_hosted"
  session_duration = "24h"

  allow_authenticate_via_warp = false
  app_launcher_visible        = false

  policies = [{
    name       = "Bypass - Allow Everyone"
    decision   = "bypass"
    precedence = 1
    include = [{
      everyone = {}
    }]
  }]
}
```

### Troubleshooting Access Issues

**"Access Denied" after login:**
- Verify your email is in the authorized users group in `access.tf`
- Check that you're logging in with the correct Google account

**Redirect loop:**
- Clear browser cookies for `home-server.me` and `cloudflareaccess.com`
- Check Cloudflare Zero Trust dashboard for policy conflicts

**Service not protected:**
- Ensure the domain matches the wildcard pattern
- Bypass applications take precedence over wildcard — check for conflicting bypass rules

**Google login not appearing:**
- Verify Google OAuth credentials in `terraform.tfvars`
- Check Google Cloud Console for OAuth consent screen configuration
- Ensure redirect URI matches exactly: `https://pcrinus.cloudflareaccess.com/cdn-cgi/access/callback`

## 📜 Legislation Relay

`legislation-relay.home-server.me` lets the ssm-usor Cloudflare Workers (production and non-production, in another Cloudflare account) fetch pages of `legislatie.just.ro`. The portal refuses requests from Cloudflare's and other datacenter networks, so the Worker sends them through this home server's residential address instead.

- **Container**: `legislation-relay` (Node, no dependencies), port 8080 on `media-net`, script in `legislation-relay.mjs`
- **What it does**: forwards every request (method, path, query, body, `User-Agent`) to `https://legislatie.just.ro` and returns the response, redirects included, with `Cache-Control: no-transform` so the zone's email obfuscation can't rewrite the law's text. No caching. A request that takes over 35 seconds, or an answer cut off on the way, is a 502. `/healthz` answers locally for the container healthcheck.
- **The browser check**: since 2026-12-21 the portal sits behind a Cloudflare check that only a browser passes. When a response carries `cf-mitigated: challenge`, the relay asks `flaresolverr` (in `media-server/`) for a pass, repeats the request once with the pass's cookie and user agent, and keeps the pass in memory until the portal refuses it. Solving takes 11 to 16 seconds. When FlareSolverr fails, or the portal refuses the new pass, the relay returns the portal's own 403 and waits 5 minutes before trying again. Until the first pass, requests keep the caller's own `User-Agent`.
- **When the portal is busy**: it turns away the odd request with a 429, even at a slow pace. The relay waits (`Retry-After`, or 5 seconds, 10 at most) and asks once more.
- **No secrets on the server**: nothing in `.env`, nothing in the script. Authentication happens at Cloudflare's edge.
- **After editing the script**: `docker compose up -d` does not notice the change; `start.sh`, which every deploy runs, restarts the relay for it.
- **Logs**: `docker logs legislation-relay` shows each request with its status, and whether the check was passed.

### How the Worker authenticates

Access protects the hostname with a `non_identity` (Service Auth) policy that accepts only the `ssm-usor-legislation` (production) and `ssm-usor-legislation-non-prod` service tokens, one per environment. Each Worker sends two headers on every request:

```
CF-Access-Client-Id: <client id>
CF-Access-Client-Secret: <client secret>
```

A missing or wrong token gets a 401 from Access, never a redirect to the login page. The relay strips these headers (and Cloudflare's forwarding headers) before calling the portal.

The first WAF rule skips the country allowlist, threat score, Browser Integrity Check and Security Level for this hostname when a `CF-Access-Client-Id` header is present. A forged header gains nothing: Access still checks the secret.

### Reading the credentials

```bash
cd cloudflare-tunnel
terraform output -raw legislation_relay_client_id
terraform output -raw legislation_relay_client_secret
terraform output -raw legislation_relay_non_prod_client_id
terraform output -raw legislation_relay_non_prod_client_secret
```

The first pair is production's, the second non-production's. Store each as secrets of its own ssm-usor Worker (`LEGISLATION_RELAY_CLIENT_ID` and `LEGISLATION_RELAY_CLIENT_SECRET` in the matching GitHub environment). Each token lasts one year (`8760h`); Cloudflare lists its expiry in Zero Trust → Access → Service credentials.

### Revoking

Delete one environment's service token resource (`ssm_usor_legislation` or `ssm_usor_legislation_non_prod`), its entry in `local.ssm_usor_service_tokens` and its outputs from `access.tf` and apply; the other environment keeps working, on every relay. Delete both (and the three Access applications, `legislation_relay`, `mmuncii_relay` and `cdep_relay`) to close all three relays. To rotate instead, `terraform apply -replace=cloudflare_zero_trust_access_service_token.ssm_usor_legislation` (or `..._non_prod`) creates the new token before destroying the old one; afterwards update both places that hold the pair: the legislation Worker's secrets, and the GitHub Actions secrets `LEGISLATION_RELAY_CLIENT_ID` and `LEGISLATION_RELAY_CLIENT_SECRET` in the PCRinus/ssm-usor `production` (or `non-prod`) environment, which the mmuncii and cdep relays' callers use.

## 🏛️ mmuncii.gov.ro and www.cdep.ro Relays

`mmuncii-relay.home-server.me` and `cdep-relay.home-server.me` let ssm-usor's GitHub Actions runners read the Ministry of Labour's site (`https://mmuncii.gov.ro`) and the Chamber of Deputies' site (`https://www.cdep.ro`). Both sites refuse the runners' datacenter addresses.

- **Containers**: `mmuncii-relay` and `cdep-relay` (`nginx:1.31.10-alpine`), port 8080 on `media-net`, configs in `mmuncii-relay.conf` and `cdep-relay.conf`
- **What they do**: forward the request (method, path, query, body, `User-Agent`) to the site over https and strip the Access and Cloudflare forwarding headers, like the legislation relay. Unlike it, they **follow the site's redirects themselves** and answer with the final page, because the caller counts anything but a 200 as a failure: `mmuncii-relay/dezbateri-publice-6` gets the page at `/dezbateri-publice-6/`, and `cdep-relay/` gets `www.cdep.ro/ords/pls/dic/site2015.home?idl=1` (via `cdep.ro`). A redirect to any other host answers 502; a redirect loop stops after 10 hops with a 500. Other statuses (404 and so on) pass through untouched.
- **Access**: one application per host, each with the same `non_identity` policy as the legislation relay (`local.ssm_usor_service_tokens` in `access.tf`), so the same `CF-Access-Client-Id`/`CF-Access-Client-Secret` pairs work on all three relays. A missing or wrong token gets a 401.
- **WAF**: the first WAF rule covers these hosts too.

Example: `https://mmuncii.gov.ro/transparenta-decizionala/` is read as `https://mmuncii-relay.home-server.me/transparenta-decizionala/`. Note that www.cdep.ro serves its pages under `/ords/pls/...` now; the old `/pls/...` paths answer 404 on the site itself, and so through the relay.

## ⚠️ Important Notes

### Sensitive Files (Do NOT commit)
- `terraform.tfvars` - Contains zone/account IDs
- `tunnel-token` - Tunnel authentication token
- `.terraform/` - Provider binaries

## 🛡️ WAF (Web Application Firewall)

WAF custom rules provide an additional security layer by filtering malicious traffic before it reaches your services. Configuration is in `waf.tf`.

### Current Rules (Free Plan: 5 custom rules max)

| Rule | Action | Description |
|------|--------|-------------|
| Relay service token | Skip | Skip the rules below, Browser Integrity Check and Security Level for `legislation-relay`, `mmuncii-relay` and `cdep-relay` requests that carry `CF-Access-Client-Id` |
| Allow only allowed countries | Block | Block traffic from outside RO, GR, RS, HU |
| Challenge high threat score | Managed Challenge | Challenge IPs with threat score > 40 |
| Block bad user agents | Block | Block scanners (sqlmap, nikto, nmap, etc.) |

### Security Settings

| Setting | Value | Description |
|---------|-------|-------------|
| Security Level | Medium | Balance between security and false positives |
| Browser Integrity Check | On | Block requests with suspicious headers |
| Email Obfuscation | On | Protect email addresses from scrapers |
| Cache Level | No Query String | Required for Plex iOS Direct Play |

### Design Decisions

**Country Allowlist (not blocklist):**
- Only traffic from Romania, Greece, Serbia, and Hungary is allowed
- This is stricter than blocking specific countries
- Blocks all bots (Googlebot, Bingbot, etc.) - intentional since this is a private homelab
- Add more countries when traveling by editing `waf.tf`

**No bot exceptions:**
- Search engine bots are blocked (site won't be indexed)
- This is intentional for a private homelab

### Actions Available

| Action | Description |
|--------|-------------|
| `block` | Immediately block the request |
| `managed_challenge` | Smart challenge (JS or CAPTCHA as needed) |
| `js_challenge` | JavaScript challenge only |
| `challenge` | CAPTCHA challenge (legacy) |
| `skip` | Skip remaining rules in the ruleset |

### Expression Fields

Common fields for building rule expressions:

```
ip.src.country          # ISO country code (e.g., "US", "RO")
cf.threat_score         # Cloudflare threat score (0-100, higher = worse)
cf.client.bot           # True if verified bot (Googlebot, Bingbot, etc.)
http.user_agent         # User-Agent header
http.host               # Hostname
http.request.uri.path   # Request path
```

### Customizing Country Allowlist

Edit `waf.tf` to adjust allowed countries:

```hcl
# Current allowlist
expression = "(not ip.src.country in {\"RO\" \"GR\" \"RS\" \"HU\"})"

# Add Germany for travel
expression = "(not ip.src.country in {\"RO\" \"GR\" \"RS\" \"HU\" \"DE\"})"

# Allow specific service globally (e.g., Home Assistant)
expression = "(not ip.src.country in {\"RO\" \"GR\" \"RS\" \"HU\"}) and (not http.host eq \"ha.home-server.me\")"
```

### What WAF Does NOT Affect

| Traffic Type | Path | WAF Applies? |
|--------------|------|--------------|
| Torrent peers (seeding/leeching) | ProtonVPN tunnel | ❌ No |
| LAN access (`192.168.1.x`) | Local network | ❌ No |
| Web services via `*.home-server.me` | Cloudflare tunnel | ✅ Yes |

Your torrent seeding works globally because it goes through ProtonVPN, not Cloudflare.

### Cache Rules (For Plex Streaming)

The `waf.tf` file also includes cache bypass rules required for Plex streaming compatibility, especially for iOS Direct Play seeking. This prevents Cloudflare from caching media requests.

Reference: [How to set up free, secure, high-quality remote access for Plex](https://mythofechelon.co.uk/blog/2024/1/7/how-to-set-up-free-secure-high-quality-remote-access-for-plex)

### Monitoring WAF Activity

View blocked requests in Cloudflare Dashboard:
1. Go to [dash.cloudflare.com](https://dash.cloudflare.com)
2. Select your zone (home-server.me)
3. Navigate to **Security** → **Events**

> **Note**: `terraform.tfstate` is stored remotely in R2, not locally.

### GitHub Secrets Required
For CI/CD deployment via GitHub Actions:
- `CLOUDFLARE_API_TOKEN` - Terraform API token
- `CLOUDFLARE_TUNNEL_TOKEN` - Base64 encoded tunnel token (contents of `tunnel-token` file)
- `CLOUDFLARE_GOOGLE_OAUTH_CLIENT_SECRET` - Google OAuth client secret for Zero Trust Access
- `TS_AUTHKEY` - Tailscale auth key
- `SSH_PRIVATE_KEY` - SSH key for deployment
- `SSH_USER` - SSH username for deployment

### GitHub Variables Required
- `CLOUDFLARE_ZONE_ID` - Cloudflare zone ID
- `CLOUDFLARE_ACCOUNT_ID` - Cloudflare account ID
- `CLOUDFLARE_GOOGLE_OAUTH_CLIENT_ID` - Google OAuth client ID for Zero Trust Access

### Zone Settings Warning
Zone settings (TLS 1.3, SSL, HTTPS rewrites) cannot be destroyed via Terraform. They must be manually disabled in the Cloudflare dashboard if needed.

### State Management
- State is stored remotely in **Cloudflare R2** bucket: `homelab-terraform-state`
- State path: `cloudflare-tunnel/terraform.tfstate`
- R2 provides S3-compatible storage with automatic encryption
- No local state files needed — Terraform reads/writes directly from R2
- Requires `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` environment variables (R2 API credentials)

## 🐛 Troubleshooting

### Tunnel Not Working
1. Check if container is running: `sudo docker ps | grep cloudflared`
2. Check logs: `sudo docker compose logs cloudflared`
3. Verify tunnel status in Cloudflare dashboard
4. Ensure credentials file exists: `ls -la *.json`

### Terraform Permission Errors
- Verify API token has all required permissions and correct resource scoping
- Update token in environment: `export CLOUDFLARE_API_TOKEN="new-token"`
- Re-source your shell profile after token rotation: `source ~/.zshenv`

Common 403 mappings:
- `cloudflare_ruleset.*` 403 on `/zones/.../rulesets/...` -> missing **Zone Cache Rules (Rulesets)** permission
- `cloudflare_zero_trust_*` 401/403 -> missing **Cloudflare One** and/or **Access** account permissions
- `cloudflare_zone_setting.*` 403 -> missing **Zone Settings** permission
- `cloudflare_dns_record.*` 403 -> missing **DNS** permission

### DNS Not Resolving
- Verify DNS records in Cloudflare dashboard
- Check if zone is active
- Ensure nameservers are correctly configured

## 📚 Additional Resources

- [Cloudflare Terraform Provider Docs](https://registry.terraform.io/providers/cloudflare/cloudflare/latest/docs)
- [Cloudflare Tunnel Documentation](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/)
- [Cloudflare Zero Trust Access](https://developers.cloudflare.com/cloudflare-one/policies/access/)
- [Zero Trust Access Applications](https://developers.cloudflare.com/cloudflare-one/applications/)
- [cf-terraforming GitHub](https://github.com/cloudflare/cf-terraforming)
- [Terraform Best Practices](https://developers.cloudflare.com/terraform/advanced-topics/best-practices/)
- [Google OAuth Setup Guide](https://developers.cloudflare.com/cloudflare-one/identity/idp-integration/google/)
