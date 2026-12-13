#!/bin/bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"
source ../scripts/lib/compose-env.sh

umask 077
mkdir -p "${DOCKER_DATA:?set DOCKER_DATA}/ebooks"/{cwa,library,ingest,shelfmark,review}
homelab_compose pull
homelab_compose up -d --wait --wait-timeout 240
