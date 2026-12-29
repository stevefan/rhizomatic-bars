#!/bin/bash
set -euo pipefail
# Requires /etc/lantern/rooms.env on the target, never part of the build.
host=root@5.78.90.96
ssh "$host" 'test -s /etc/lantern/rooms.env && mkdir -p /opt/lantern'
scp deploy/compose.yaml dist/server.mjs "$host:/opt/lantern/"
ssh "$host" 'cd /opt/lantern && chmod 644 server.mjs && docker compose up -d --force-recreate && docker compose ps'
