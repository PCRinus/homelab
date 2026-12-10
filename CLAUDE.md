# Homelab

Docker Compose stacks for a self-hosted homelab. Start with `README.md` for setup, and `GLOSSARY.md` for what the terms mean.

## Working in this repo

- The **Server**'s checkout (`/home/mircea/homeserver`) is the deployed copy, and GitHub Actions deploy from `main`. Don't switch branches or commit there: make changes in a `git worktree` on a new branch and open a PR.
- Secrets are sops/age-encrypted (`*.enc`). Never commit the plaintext files; see "Secrets & Configuration" in `README.md`.
- Host-level changes (systemd units, NIC settings, mounts) go in `systemd/` and get installed by `scripts/install-systemd-units.sh`, so a rebuilt **Server** gets them back.

## Agent skills

### Domain docs

Single-context: `GLOSSARY.md` plus ADRs in `docs/adr/`. See `docs/agents/domain.md`.
