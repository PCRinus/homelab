# Homelab Docker Compose

Self-hosted homelab running Docker on Linux. Services are organized into stacks, each with its own `compose.yml`.

Background docs: [`GLOSSARY.md`](GLOSSARY.md) defines the terms used across the repo, and [`docs/adr/`](docs/adr/) records the decisions that would otherwise look odd (start at [`docs/agents/domain.md`](docs/agents/domain.md)).

## Prerequisites

- **Linux server** (tested on Ubuntu)
- **zsh** — required shell environment (the init script writes to `~/.zshenv` and this repo’s VS Code workspace defaults integrated terminals to zsh)
- **Docker Engine** with Docker Compose v2 plugin
- **Git** — to clone and manage this repo
- **NAS mount** — media storage mounted at a local path (e.g., `/mnt/unas/media`)
- **Optional backup NAS mount** — container backup storage (e.g., `/mnt/unas/container-backups`)
- **sops** — secrets encryption ([install](https://github.com/getsops/sops/releases))
- **age** — encryption backend (`sudo apt install age` or [releases](https://github.com/FiloSottile/age/releases))

### Installing Docker

```bash
# Install Docker Engine (standard, rootful mode)
# https://docs.docker.com/engine/install/ubuntu/
curl -fsSL https://get.docker.com | sh

# Add your user to the docker group (logout/login after)
sudo usermod -aG docker $USER
```

### Installing zsh

```bash
# Ubuntu/Debian
sudo apt install -y zsh

# Set as default shell
chsh -s $(which zsh)
```

## Quick Start

```bash
# 1. Clone the repo
git clone <repo-url> ~/homeserver
cd ~/homeserver

# 2. Copy your age key (from old machine or password manager)
mkdir -p ~/.config/sops/age
cp /path/to/keys.txt ~/.config/sops/age/keys.txt

# 3. Run the setup script (configures paths and host settings)
./scripts/init.sh

# 4. Load the new environment
source ~/.zshenv

# 5. Create the shared Docker network
docker network create media-net

# 6. Start all services
./scripts/start.sh

# 7. Install boot-time mount/container recovery
./scripts/install-systemd-units.sh
```

For a **fresh setup** with no existing secrets, skip step 2 and create secrets manually from examples (see Secrets section).

## What `scripts/init.sh` Does

The setup script interactively configures machine-specific paths and writes them to `~/.zshenv`:

| Variable | Purpose | Default |
|----------|---------|---------|
| `DOCKER_DATA` | Container persistent data (configs, databases) | `~/docker` |
| `MEDIA_PATH` | NAS media storage mount point | `/mnt/unas/media` |
| `ADGUARD_LAN_IP` | Static host address used for AdGuard DNS port 53 | `192.168.1.166` |
| `QBITTORRENT_INCOMPLETE_PATH` | Local staging path for active qBittorrent downloads | `~/docker/qbittorrent/incomplete` |
| `DOCKER_SOCK` | Docker socket path (auto-detected) | `/var/run/docker.sock` |

These are used by all `compose.yml` files via `${VARIABLE}` interpolation. Docker Compose reads them from the shell environment automatically.
`QBITTORRENT_INCOMPLETE_PATH` is intentionally local so active torrent writes do not fail when the NAS mount stalls.

Re-running `scripts/init.sh` is safe — it replaces the existing block in `~/.zshenv`.

## Boot Recovery

The interactive `scripts/start.sh` command verifies that the LAN address and the
real NAS filesystem are available before starting containers. It fails closed
instead of letting Docker bind the empty directory underneath a failed mount.

For automatic recovery after a reboot, install the tracked systemd integration:

```bash
source ~/.zshenv
./scripts/install-systemd-units.sh
```

Run the installer as your normal homelab user (not via `sudo`); it requests
privilege only for the files and systemd operations that need it.

The installer writes only machine-specific paths to
`/etc/homelab/homelab-reconcile.env`, installs the tracked unit, drop-in and
netplan files, and enables `homelab-reconcile.service` and `homelab-nic-tuning@<nic>.service`
(see [Server NIC](#server-nic)). The reconcile service waits for the host LAN IP
and Docker, recovers a failed NAS automount, selectively recreates containers
with stale NAS bind mounts, repairs AdGuard's port/network wiring, and then
reconciles the remaining stacks. It uses existing images and never pulls or
upgrades containers during boot. On a transient failure, systemd retries it
after 30 seconds. It is also rerun when `docker.service` is explicitly
restarted, covering package upgrades that restart Docker after the machine has
already booted.

Useful commands:

```bash
sudo systemctl status homelab-reconcile.service
sudo journalctl -u homelab-reconcile.service -f
sudo systemctl restart homelab-reconcile.service
```

## Container Backups (Pulsarr)

Set up a dedicated NAS mount for backups:

```bash
./scripts/setup-container-backups-mount.sh
```

This is a preset wrapper around `scripts/setup-nas-mount.sh` with:
- mount point default: `/mnt/unas/container-backups`
- share default: `ContainerBackups`

Create a backup manually:

```bash
./scripts/backup-pulsarr.sh
```

Defaults:
- Pulsarr backup target: `/mnt/unas/container-backups/pulsarr`
- retention: `30` days

Override defaults when needed:

```bash
BACKUP_MOUNT_PATH=/mnt/unas/container-backups BACKUP_RETENTION_DAYS=14 ./scripts/backup-pulsarr.sh
```

Automated backups run via the GitHub Actions workflow `.github/workflows/backup-pulsarr.yml` every 3 days.
You can override the remote backup path and retention with repository variables:
- `HOMELAB_BACKUP_PATH`
- `HOMELAB_BACKUP_RETENTION_DAYS`

## Migration

Host-to-host migration is documented as a runbook rather than an automation script.
See [specs/migration-runbook.md](specs/migration-runbook.md) for the recommended backup/restore and `rsync`-based approaches.

## Service Stacks

| Directory | Services | Description |
|-----------|----------|-------------|
| `media-server/` | Plex, Sonarr, Radarr, Prowlarr, qBittorrent, Pulsarr, Bazarr, Tautulli, FlareSolverr | Media management and streaming |
| [`ebooks/`](ebooks/README.md) | Calibre-Web Automated, Shelfmark | Romanian EPUB library and requests via Cloudflare Access, private OPDS |
| `cloudflare-tunnel/` | Cloudflared + watchdog, legislation relay | Zero Trust tunnel for external access |
| `homepage/` | Homepage dashboard | Service dashboard with widgets |
| `home-assistant/` | Home Assistant | Smart home automation |
| `monitoring/` | Dozzle, Gatus, stream-watchdog | Log viewer, uptime monitoring, Plex playback alerts |
| `minecraft-servers/` | Fabric Minecraft servers | Game servers with shared mod configs |

## Secrets & Configuration

Secrets are encrypted in the repo using [sops](https://github.com/getsops/sops) + [age](https://github.com/FiloSottile/age). Plaintext files are gitignored; encrypted `.enc` variants are tracked.
Runtime now prefers `.env.enc` and decrypts it to a temporary file for Compose when available. Plaintext `.env` is still useful for editing and bootstrap, but it is no longer the preferred runtime source.

| Plaintext (gitignored) | Encrypted (tracked) | Method |
|------------------------|---------------------|--------|
| `.env` | `.env.enc` | sops |
| `cloudflare-tunnel/terraform.tfvars` | `...tfvars.enc` | sops |
| `home-assistant/secrets.yaml` | `...yaml.enc` | sops |
| `media-server/configarr/secrets.yml` | `...yml.enc` | sops |
| `cloudflare-tunnel/tunnel-token` | `...token.enc` | age |
| `media-server/wg0.conf` | `...conf.enc` | age |

### Decrypt (only when you need plaintext for editing or inspection)

```bash
./scripts/secrets.sh decrypt
```

Runtime does not require decrypting `.env.enc` first. The Compose wrapper decrypts it to a temporary file when needed.

### Encrypt (after editing a secret)

```bash
./scripts/secrets.sh encrypt
git add -A '*.enc'
git commit -m "Update secrets"
```

### Check status

```bash
./scripts/secrets.sh status
```

### First-time setup (no existing secrets)

Generate an age keypair and create secrets from examples:

```bash
age-keygen -o ~/.config/sops/age/keys.txt
cp .env.example .env
cp media-server/configarr/secrets.yml.example media-server/configarr/secrets.yml
cp home-assistant/secrets.yaml.example home-assistant/secrets.yaml
# Fill in values, then encrypt:
./scripts/secrets.sh encrypt
```

> **Back up your age key** (`~/.config/sops/age/keys.txt`) — it's the one secret needed to unlock everything.

## Plex Integration Setup

For the fully automatic media pipeline to work (watchlist addition → download → import → Plex library update), the service web UIs need a small amount of post-deploy configuration.

### 1. Sonarr / Radarr → Plex (Library Scan on Import)

Each *arr instance needs a **Plex Media Server** connection so that when a download finishes and gets imported, it tells Plex to scan the relevant library. Without this, files land on disk but Plex never knows they're there.

Configure in **each** of Sonarr (`localhost:8989`), Sonarr Anime (`localhost:8990`), and Radarr (`localhost:7878`):

1. Go to **Settings → Connect → +** → select **Plex Media Server**
2. Fill in:
   - **Host:** `plex` (Plex uses host networking; the *arr containers resolve `plex` to the host through `extra_hosts: plex:host-gateway`)
   - **Port:** `32400`
   - **Auth Token:** your Plex token (see below)
   - **Update Library:** enabled
3. Under **Notification Triggers**, enable:
   - **On Import** (fires when a download is moved to the media folder)
   - **On Upgrade** (fires when a higher-quality version replaces an existing file)
4. Click **Test** to verify the connection, then **Save**

> **Getting your Plex token:** Open Plex web → navigate to any media item → click `⋮` → Get Info → View XML. The `X-Plex-Token` parameter in the URL is your token. Alternatively, extract it from:
> ```bash
> grep -oP 'PlexOnlineToken="\K[^"]+' "$DOCKER_DATA/plex/config/Library/Application Support/Plex Media Server/Preferences.xml"
> ```

### 2. Pulsarr (Watchlist Automation and Routing)

Pulsarr watches Plex watchlists and routes each addition to the right *arr instance and quality profile.

1. Finish the Pulsarr bootstrap in the web UI:
   - local URL: `http://homelab:3003`
   - public URL: `https://pulsarr.home-server.me`
2. In Pulsarr, create the admin account and configure:
   - **Plex** user sync
   - **Radarr** at `http://radarr:7878`
   - **Sonarr TV** at `http://sonarr:8989`
   - **Sonarr Anime** at `http://sonarr-anime:8989`
3. Configure routing rules:
   - Sonarr fallback/default route → `sonarr`
   - Anime route with higher priority → `sonarr-anime`
   - Radarr fallback/default route → `radarr`
4. Set Pulsarr's default approval behavior to auto-approve for the synced users.

Pulsarr uses a hybrid configuration model:
- container/runtime settings are file-driven through Docker Compose environment variables
- application state such as Plex, Sonarr, Radarr, routing, and approvals is configured in the Pulsarr UI and persisted in `/app/data`
- if stronger automation is needed later, Pulsarr also exposes a REST API at `/api/docs`

### End-to-End Flow

```
User adds media to a Plex watchlist
  → Pulsarr syncs the watchlist and applies routing rules
    → Pulsarr sends request to Sonarr/Radarr
    → Sonarr/Radarr searches via Prowlarr and sends to qBittorrent
      → qBittorrent downloads, Sonarr/Radarr imports to media folder
        → Sonarr/Radarr notifies Plex via Connect (step 1)
          → Plex scans library and picks up new file
```

## CI/CD

GitHub Actions deploy home-server services via SSH over Tailscale when compose files change on `main`. The VPS stack deploys via direct SSH to the VPS public address.

Set the `HOMELAB_REPO_DIR` repository variable in GitHub to the absolute path of the repo on the server (e.g., `/home/mircea/homeserver`).
Set the `HOMELAB_SSH_HOST` repository variable to the SSH host (or alias) of the target server.

For the VPS deploy workflow, configure `VPS_SSH_HOST`, `VPS_SSH_USER`, `VPS_REPO_DIR`, and the `VPS_SSH_PRIVATE_KEY` secret. See [vps/README.md](vps/README.md).

## GPU Transcoding (Optional)

For hardware-accelerated transcoding in Plex, the compose file passes through `/dev/dri`. You need:

```bash
# Check for a GPU
ls /dev/dri/

# Find the render group GID (used in compose.yml group_add)
getent group render
```

Update the `group_add` GID in `media-server/compose.yml` if it differs from `993`.

## Network

Services that communicate across media Stacks use the `media-net` external network.

```bash
docker network create media-net
```

For a new web dashboard, add a protected Cloudflare hostname and a [Homepage card](homepage/services.yaml). The ebooks Stack shares its own bridge with cloudflared and keeps direct ports on loopback for local access.

### Server NIC

The onboard Realtek RTL8125B (`enp46s0`) keeps dropping link, so the server
connects through a USB 3 gigabit adapter instead, which shows up as `lan-usb0`.
See [ADR-0002](docs/adr/0002-connect-server-through-usb-network-adapter.md) for
why. It must use the `r8152` driver (Realtek RTL8153, e.g. TP-Link UE300; the
UE306 has a different chip).

To switch to the adapter:

1. In UniFi, check that the server has the fixed IP `192.168.1.166`, and leave it
   on the onboard NIC. The adapter uses the same address on its own.
2. Run `./scripts/install-systemd-units.sh`. Nothing changes until the next boot.
3. Run `sudo poweroff`. Plug the adapter into a USB 3 port, move the network
   cable from the server to the adapter, and power on.
4. Check it:

```bash
ip -br addr show lan-usb0                    # expect UP and 192.168.1.166/24
cat /sys/class/net/lan-usb0/speed            # expect 1000
ip route show default                        # expect dev lan-usb0
```

To go back, power off, move the cable to the onboard port and unplug the
adapter. Never connect both ports at once: they use the same address.

Link drop history, across reboots (`journalctl -k` only shows the current boot):

```bash
journalctl _TRANSPORT=kernel | grep -E 'enp46s0: Link is|lan-usb0: carrier|r8152'
```

The onboard NIC stays pinned to 1 Gbps with Energy-Efficient Ethernet off, as a
fallback. `homelab-nic-tuning@<nic>.service` reapplies this at boot. The installer
finds the onboard NIC by its driver; set `HOMELAB_NIC_INTERFACE` to choose
another one, or `none` to skip it. Either way it disables the unit for any other
interface. Disabling takes effect at the next boot; the undo commands in the ADR
revert the running NIC.
