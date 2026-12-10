#!/usr/bin/env bash
# Full SQL Server backup + uploads archive. Run from cron; copy the output OFF the server.
# Backups contain personal data (student enquiries): encrypt and restrict access. They are git-ignored (*.bak).
set -euo pipefail
cd "$(dirname "$0")/../.."
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="${BACKUP_DIR:-./backups}"; mkdir -p "$OUT"; chmod 700 "$OUT"
docker compose exec -T db bash -c '/opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$MSSQL_SA_PASSWORD" -b -Q "BACKUP DATABASE [EduGate] TO DISK = N'"'"'/var/opt/mssql/data/EduGate-'"$STAMP"'.bak'"'"' WITH COMPRESSION, CHECKSUM, INIT"'
docker compose cp "db:/var/opt/mssql/data/EduGate-$STAMP.bak" "$OUT/EduGate-$STAMP.bak"
docker compose exec -T db rm -f "/var/opt/mssql/data/EduGate-$STAMP.bak"
docker compose exec -T api tar -C /app -czf - storage > "$OUT/uploads-$STAMP.tar.gz"
echo "Backup written to $OUT ($STAMP)"
