#!/bin/bash
# Cloudflared deployment script for tunnel management

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Check if required files exist
if [ ! -f "tunnel-token" ]; then
    echo "Error: tunnel-token file not found!"
    echo "Create it with: echo 'YOUR_TUNNEL_TOKEN' > tunnel-token"
    exit 1
fi

# Fix permissions - cloudflared container runs as non-root and needs to read the token
# This often gets reset by editors, git, or terraform operations
chmod 644 tunnel-token

echo "✓ Tunnel token file found and permissions set"

# Reconcile changed services without taking down unrelated relays or pruning volumes.
echo "Starting cloudflared container..."
docker compose up -d

# Its script is bind-mounted, not baked in: up -d doesn't notice when only the script changed.
echo "Restarting legislation-relay to pick up script changes..."
docker compose restart legislation-relay

# Wait a moment for the container to start
sleep 3

# Check container status
echo ""
echo "Container status:"
docker ps --filter "name=cloudflared" --filter "name=legislation-relay" --format "table {{.Names}}\t{{.Status}}\t{{.State}}"

# Show recent logs
echo ""
echo "Recent logs:"
docker logs cloudflared --tail 10
docker logs legislation-relay --tail 3

echo ""
echo "✓ Cloudflared started successfully!"