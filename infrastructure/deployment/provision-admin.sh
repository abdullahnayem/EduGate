#!/usr/bin/env bash
# Create (or reset) the first SuperAdmin on a running stack. The password is read from a hidden prompt
# (or from EDUGATE_ADMIN_PASSWORD) and is never passed on a command line or written to disk.
set -euo pipefail
cd "$(dirname "$0")/../.."
EMAIL="${1:?usage: provision-admin.sh admin@yourdomain.com \"Full Name\" [--reset-password]}"
NAME="${2:-Super Admin}"
shift 2 || true
exec docker compose run --rm -T -e EDUGATE_ADMIN_PASSWORD="${EDUGATE_ADMIN_PASSWORD:-}" migrator \
  dotnet EduGate.API.dll provision-admin --email "$EMAIL" --name "$NAME" "$@"
