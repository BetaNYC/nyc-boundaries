#!/bin/bash
# Deploys one commit on the server
# Run as root: sudo in an SSM session (SSM send-command already runs as root)
# Check out /opt/boundaries at that commit first:
#
#   git -C /opt/boundaries fetch && git -C /opt/boundaries checkout <sha>
#   /opt/boundaries/infra/compose/deploy.sh <sha>
#
# The checkout stays outside this script
# bash reads a script while running it
# Checking out a new version mid-run could execute a mix of old and new lines
set -euo pipefail

sha=${1:?usage: deploy.sh <git-sha>}
cd "$(dirname "$0")"

# Check full SHA
sha=$(git rev-parse "$sha^{commit}")

# The images must match the compose files on disk
if [ "$(git rev-parse HEAD)" != "$sha" ]; then
  echo "deploy.sh: checked-out commit is $(git rev-parse --short HEAD), not $sha" >&2
  exit 1
fi

# Every /boundaries/NAME parameter becomes NAME='value'
# Single quotes make Compose read the value literally, $ and # intact
# A value must not contain a single quote
# umask 077: root-only file
umask 077
aws ssm get-parameters-by-path --region us-east-1 --path /boundaries --with-decryption \
  --query 'Parameters[].[Name,Value]' --output text |
  sed "s|^/boundaries/||; s|\t|='|; s|\$|'|" > .env.new
# In .env, not just this shell
# A later hand-run `docker compose` then uses the same image
echo "IMAGE_TAG=$sha" >> .env.new
# The monitoring services need a Linux host
# Locally, on Docker Desktop, they stay off
echo "COMPOSE_PROFILES=monitoring" >> .env.new

# Pull with the new values before switching to them
# A missing required value (the :? checks in compose.yaml) or a missing image fails here
# The current .env and the running stack stay untouched
docker compose --env-file .env.new pull
mv .env.new .env

# --no-build: never build on the server
docker compose up -d --no-build

# `up` doesn't notice an edited config file
# A restart re-attaches the mount
docker compose restart prometheus loki alloy grafana

# Caddy serves production
# It reloads instead of restarting
# An invalid Caddyfile fails the deploy while Caddy keeps the old config
docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile

# Each deploy leaves the previous images behind
# GHCR still has every old one
docker image prune -af
