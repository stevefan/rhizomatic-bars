#!/bin/bash
set -euo pipefail
# Run after node build.js. Leave hashed JS from previous releases available.
host=root@5.78.90.96
dir=/pds/caddy/etc/caddy
(cd dist && COPYFILE_DISABLE=1 tar -czf - index.html grove.webp game-*.js) | ssh "$host" "set -e; cd $dir; mkdir -p lantern-stage; tar -xzf - -C lantern-stage; mv lantern-stage/*.js lantern-stage/grove.webp lantern/; mv lantern-stage/index.html lantern/"
ssh "$host" 'set -e; cd /pds/caddy/etc/caddy; cp lantern.caddy ../lantern.previous; cat > lantern.next; mv lantern.next lantern.caddy; docker exec caddy caddy validate --config /etc/caddy/Caddyfile && docker exec caddy caddy reload --config /etc/caddy/Caddyfile || { cp ../lantern.previous lantern.caddy; exit 1; }' <deploy/lantern.caddy
