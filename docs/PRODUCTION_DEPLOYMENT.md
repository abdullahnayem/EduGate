# EduGate International — Production Deployment

This guide deploys the whole platform on **one Linux server with Docker** (Ubuntu 22.04/24.04 recommended, ≥ 4 GB RAM, ≥ 20 GB disk).
Architecture: `nginx` → `web` (Next.js public) · `admin` (Next.js dashboard) · `api` (ASP.NET Core) → `db` (SQL Server). Only nginx is exposed.

> Status: the Docker/compose/nginx configuration is written and the API image builds; a full production rollout on a real domain has **not** been performed from this repository yet. Follow the verification steps below on your server before announcing go-live.

## 1. Prerequisites
* A domain with two DNS records pointing to the server: `example.com` (and `www`) and `admin.example.com`.
* Docker Engine ≥ 25 with the Compose plugin, `git`, `openssl`, `certbot`.
* Firewall: allow 22 (restricted), 80, 443 only. **Never open 1433.**

## 2. Get the code
```bash
git clone https://github.com/abdullahnayem/EduGate.git /opt/edugate && cd /opt/edugate
cp .env.example .env && chmod 600 .env
```
Edit `.env`: domains, `SQL_SA_PASSWORD` (`openssl rand -base64 24`), `JWT_SECRET` (`openssl rand -base64 48`), SMTP settings, `NOTIFY_ADMIN_EMAIL`.
Keep `NGINX_MODE=http` for the first boot.

## 3. First boot (HTTP) and certificates
```bash
docker compose build
docker compose up -d --wait          # db → migrator (migrate + seed) → api → web/admin → nginx
docker compose ps
curl -I http://example.com/          # expect 200
```
Issue certificates with the webroot challenge served by nginx:
```bash
sudo certbot certonly --webroot -w /var/lib/docker/volumes/edugate_certbot-www/_data \
  -d example.com -d www.example.com
sudo certbot certonly --webroot -w /var/lib/docker/volumes/edugate_certbot-www/_data -d admin.example.com
```
(The `http` profile serves `/.well-known/acme-challenge/` from that volume. If validation still fails, stop nginx briefly and use `certbot certonly --standalone`.)
Then switch to HTTPS:
```bash
sed -i 's/^NGINX_MODE=.*/NGINX_MODE=https/; s#^LETSENCRYPT_DIR=.*#LETSENCRYPT_DIR=/etc/letsencrypt#' .env
docker compose up -d nginx
```
Renewal: `certbot renew --deploy-hook "docker compose -f /opt/edugate/docker-compose.yml exec nginx nginx -s reload"` (cron/systemd timer).

## 4. Create the first administrator
```bash
./infrastructure/deployment/provision-admin.sh you@example.com "Your Name"
```
You are prompted for the password (hidden). Nothing is stored in shell history or on disk. Forgot it later? Re-run with `--reset-password`.
Then sign in at `https://admin.example.com` and create the other staff accounts from **Users**.

## 5. Verify
| Check | Command / expectation |
|---|---|
| Containers healthy | `docker compose ps` — api, db, web, admin `healthy` |
| Public API | `curl -s https://example.com/api/v1/destinations` → exactly UK, Australia, Japan |
| Readiness | `docker compose exec api bash -c 'echo > /dev/tcp/127.0.0.1/8080'` or monitor `/health/ready` internally |
| Swagger blocked | `curl -I https://example.com/swagger` → 404 |
| SQL not public | `nmap -p 1433 <server-ip>` → closed |
| HSTS / headers | `curl -I https://example.com` |
| Forms | submit a test enquiry, find it in the dashboard, then delete/close it |
| Admin login | sign in; sign out; confirm the refresh cookie is `HttpOnly; Secure` |

## 6. Operations
* **Updates:** `git pull && docker compose build && docker compose up -d --wait` (the migrator applies new migrations automatically before the API restarts). The GitHub workflow `Deploy` does the same over SSH.
* **Backups:** schedule `infrastructure/deployment/backup-db.sh` (nightly) and copy the output off the server. Test a restore quarterly:
  `docker compose cp backup.bak db:/var/opt/mssql/data/ && docker compose exec db /opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$SQL_SA_PASSWORD" -Q "RESTORE DATABASE [EduGate_restore] FROM DISK='/var/opt/mssql/data/backup.bak' WITH MOVE 'EduGate' TO '/var/opt/mssql/data/EduGate_restore.mdf', MOVE 'EduGate_log' TO '/var/opt/mssql/data/EduGate_restore_log.ldf'"` (use `RESTORE FILELISTONLY` to confirm logical names).
* **Logs:** `docker compose logs -f api` (structured JSON in production; also rolled files in the `apilogs` volume).
* **Uploads and keys** live in the `uploads` and `dpkeys` volumes. Back up both — losing `dpkeys` invalidates outstanding password-reset links.
* **E-mail:** leave `SMTP_HOST` empty to disable. Check the dashboard/`EmailOutbox` for `Failed` rows; `AcceptedBySmtp` means the relay accepted the message, not that it was delivered.
* **Scaling:** the stack is a modular monolith on a single host. To run several API replicas, move uploads to shared storage and the Data Protection keys to a shared store first.

## 7. Content you must supply (the platform does not invent it)
See `docs/EDUGATE_CONTENT_AUDIT.md` → "Missing information": Australia university partners, verified statistics, destination photography, UK partner logos, approved testimonials, final contact details/office address, privacy-policy review by a lawyer, and review of the destination pages (each section lists its official source and verification date; re-verify before launch — immigration rules change).

## 8. Rollback
`docker compose` images are tagged with `IMAGE_TAG` (default `local`). To roll back code: `git checkout <previous-tag> && docker compose build && docker compose up -d`. Database migrations are forward-only; restore from backup if a migration must be undone.
