#!/usr/bin/env bash
# Deploys the committed state of the business card: ./businesscard/deploy/ship.sh
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
ssh colony 'rm -rf ~/services/businesscard/new && mkdir -p ~/services/businesscard/new'
git archive HEAD:businesscard | ssh colony 'tar -x -C ~/services/businesscard/new public deploy'
ssh colony 'cd ~/services/businesscard && mkdir -p public && rm -rf public/* && cp -r new/public/. public/ && cp new/deploy/Caddyfile new/deploy/docker-compose.yml . && rm -rf new && sudo -n docker compose up -d --force-recreate'
for i in $(seq 1 20); do
  st=$(ssh colony "sudo -n docker inspect -f '{{.State.Health.Status}}' businesscard-web-1" || true)
  [ "$st" = healthy ] && break; sleep 3
done
echo "container health: ${st:-unknown}"
[ "${st:-}" = healthy ]
