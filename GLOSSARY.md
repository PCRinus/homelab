# Homelab

A self-hosted homelab: one home **Server** runs every **Stack** except the VPS stack, and a public **VPS** carries remote access to Plex.

## Language

### Machines

**Server**:
The home Linux machine that runs every **Stack** except the VPS stack. Its repo checkout (`/home/mircea/homeserver`) is the deployed copy.
_Avoid_: homeserver, host, box

**VPS**:
The public cloud machine that runs Pangolin, the **Tunnel** endpoint for Plex remote access.
_Avoid_: cloud server, proxy

**NAS**:
The network storage that holds the media library, mounted on the **Server** under `MEDIA_PATH`.
_Avoid_: share, media drive

### Running services

**Stack**:
One top-level directory with its own `compose.yml` (e.g. `media-server/`, `monitoring/`), deployed as a unit.
_Avoid_: project, app

**Reconcile**:
The boot-time pass that waits for the LAN address, the **NAS** and Docker, then repairs and restarts every **Stack** on the **Server**.
_Avoid_: boot script, startup

### Access

**Tunnel**:
The Pangolin WireGuard link from the **Server** to the **VPS** that carries Plex remote access. Not to be confused with the Cloudflare tunnel, which carries the other external services.
_Avoid_: VPN

**Relay**:
An nginx site in `cloudflare-tunnel/` that proxies one government website through the Cloudflare tunnel (e.g. the legislation relay).
_Avoid_: mirror, proxy

### Monitoring

**Stream watchdog**:
The service in `monitoring/` that posts Discord alerts about Plex playback problems and **Server** NIC link drops.
_Avoid_: playback monitor, alert bot
