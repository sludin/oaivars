#!/bin/bash
# Runs the finished container the way a server does, with made-up accounts, and uses it. Needs podman.
# Usage: tests/container/run.sh IMAGE
set -euo pipefail
image=$1; here=$(cd "$(dirname "$0")" && pwd); dir=$(mktemp -d); name=oaivars-test-$$
trap 'podman logs "$name" 2>&1 | tail -20; podman rm -f "$name" > /dev/null 2>&1; sudo rm -rf "$dir"' EXIT
podman() { sudo podman "$@"; }
mkdir "$dir/data" "$dir/check"; cp "$here"/*.js "$dir/check/"
openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes -days 2 -subj /CN=host.containers.internal \
  -addext subjectAltName=DNS:host.containers.internal -keyout "$dir/check/tls.key" -out "$dir/check/tls.pem" 2> /dev/null
chmod -R a+rX "$dir"; sudo chown 3003:3003 "$dir/data"
r() { openssl rand -hex 32; }
cat > "$dir/env" <<ENV
HOST_NAME=oaivars.com
SESSION_KEY=$(r)
SESSION_COOKIE_NAME=s
EMAIL_RESET_SECRET=$(r)
ALTCHA_HMAC_KEY=$(r)
USE_AUTH=1
REVIEW_EMAIL=review@example.com
SMTP_HOST=host.containers.internal
SMTP_PORT=3465
SMTP_USER=test@example.com
SMTP_PASSWORD=test
NODE_EXTRA_CA_CERTS=/check/tls.pem
ENV
podman run --rm -v "$dir/data:/data" -v "$dir/check:/check:ro" "$image" node /check/accounts.js
podman run -d --name "$name" --read-only --cap-drop all --security-opt no-new-privileges --env-file "$dir/env" \
  -p 127.0.0.1:3013:3003 -v "$dir/data:/data" -v "$dir/check:/check:ro" "$image" > /dev/null
podman run --rm --network host -v "$dir/check:/check:ro" "$image" node /check/check.js http://127.0.0.1:3013 3465
trap 'podman rm -f "$name" > /dev/null; sudo rm -rf "$dir"' EXIT
echo "the container works"
