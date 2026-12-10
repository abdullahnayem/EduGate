# EduGate International — Security Checklist

Legend: ✅ implemented and covered by an automated test · 🟢 implemented (verified manually / by configuration) · 🔶 operator action required · ⛔ not done.
Status reflects the repository at the time of writing; re-verify after any change.

## Authentication & sessions
| Control | Status | Notes |
|---|---|---|
| No public registration; first admin via CLI only | ✅ | `provision-admin` reads the password from a hidden prompt or `EDUGATE_ADMIN_PASSWORD`, never from arguments; no default credentials exist anywhere |
| Strong password policy (12+, upper/lower/digit/symbol) | ✅ | Admin user creation rejects weak passwords |
| Lockout after 5 failures / 15 min | ✅ | HTTP 423 `account_locked` |
| Generic login errors | ✅ | Unknown e-mail and wrong password return the same message |
| Short-lived JWT (15 min, HS256 pinned, issuer/audience validated) | 🟢 | Secret must be ≥ 32 chars; startup fails otherwise |
| Refresh-token rotation, hashed storage, reuse detection | ✅ | SHA-256 hashes only; family revoked on replay after 10 s grace |
| Refresh cookie `HttpOnly; Secure; SameSite=Strict`, path-scoped | ✅ | Access token is kept in memory by the dashboard — never localStorage |
| CSRF protection on cookie-authenticated endpoints | ✅ | Required `X-EduGate-CSRF` header + Origin allow-list |
| Deactivation/role change effective immediately | ✅ | Token validation re-checks the user and security stamp on every request |
| Password reset without account enumeration | ✅ | Tokens valid 1 h; Data Protection keys persisted in a volume |

## Authorization
| Control | Status | Notes |
|---|---|---|
| Role policies enforced server-side on every admin route | ✅ | SuperAdmin / Admin / ContentEditor / Counselor matrix tested |
| Testimonial approval and statistic verification limited to Admin+ | ✅ | |
| Editors cannot keep an approval after changing the words | 🟢 | Approval reset on content edit by non-admins |
| Audit log of logins and data changes | 🟢 | `AuditLogs`; secrets never logged |

## Input handling
| Control | Status | Notes |
|---|---|---|
| Server-side validation (FluentValidation) on all inputs | ✅ | Field-level `validation_failed` responses |
| HTML sanitised with an allow-list on write and read | ✅ | Script/handler/`javascript:` removal tested |
| EF Core parameterised queries only (no raw SQL with user input) | 🟢 | |
| CSV export neutralises formula injection | ✅ | Cells starting `= + - @` are prefixed |
| Honeypot, minimum fill time, 24 h duplicate guard, rate limits | ✅ | |
| Request size limits | 🟢 | Kestrel 12 MB, nginx 12 MB, media 8 MB |
| Malformed JSON never leaks stack traces | ✅ | |

## File uploads
| Control | Status |
|---|---|
| Content inspected by decoding the real bytes (extension and MIME are not trusted) | ✅ |
| Allow-list of image types; SVG/executables rejected | ✅ |
| Image re-encoded (metadata/EXIF stripped, GIF → PNG), dimensions capped | 🟢 |
| Random server-side file names; path traversal guarded | ✅ |
| Served with `nosniff` and immutable caching from a dedicated folder; no directory listing | ✅ |
| Media in use cannot be deleted | ✅ |

## Transport & headers
| Control | Status | Notes |
|---|---|---|
| HTTPS + HSTS | 🔶 | nginx `https` profile; certificates are the operator's responsibility |
| Security headers (nosniff, Referrer-Policy, frame protection, COOP/CORP, Permissions-Policy) | ✅ | API and Next.js apps; no `Server` header |
| CORS allow-list with credentials | 🟢 | Origins from configuration; empty list = no cross-origin access |
| Forwarded headers trusted only from the Docker network | 🟢 | `ForwardedHeaders__KnownNetworks__0=172.28.0.0/16` |
| Admin dashboard `noindex` | 🟢 | Meta, header and robots |
| Swagger disabled in production and blocked at nginx | 🟢 | |

## Secrets & configuration
| Control | Status | Notes |
|---|---|---|
| No secrets in git (`.env`, keys, certificates, backups ignored) | 🟢 | `.env.example` contains placeholders only; CI runs gitleaks |
| JWT secret / SQL password / SMTP credentials supplied via environment | 🟢 | Compose refuses to start when they are unset |
| SQL Server not published on the host | 🟢 | Internal Docker network only |
| API container runs as non-root | 🟢 | |
| Dependency vulnerability scan | 🟢 | CI fails on vulnerable NuGet packages and `npm audit --audit-level=high` |

## Privacy
* Leads store a hash of the IP, not the raw address. Enquiries require explicit consent (stored with a timestamp).
* No analytics or third-party trackers are included. If you add any, add a consent banner first.
* Backups contain personal data: encrypt them and keep them off the web server.

## Open items (honest list)
1. 🔶 **Application database login** — the stack connects as `sa` inside the private network for simplicity. For stronger isolation create a dedicated `edugate_app` login (db_datareader/db_datawriter) for the API and keep DDL rights for the migrator only.
2. 🔶 **E-mail deliverability** — configure SPF/DKIM/DMARC for the sending domain. The platform records `AcceptedBySmtp` only; it cannot prove inbox delivery.
3. 🔶 **MFA for staff** is not implemented; mitigate with a strong password policy, IP-restricting the admin host in nginx, or placing it behind a VPN.
4. 🔶 **Penetration test / external review** has not been performed.
5. 🔶 **Log shipping and alerting** (uptime monitor on `/health/ready`, error alerts) must be set up by the operator.
