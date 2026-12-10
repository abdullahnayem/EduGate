# EduGate International — Testing Report

Date of run: 2026-12-10. Environment: macOS (arm64), .NET SDK 10.0.401, Node 24, SQL Server 2025 container (`mcr.microsoft.com/mssql/server:2025-latest`), Chromium via Playwright 1.65.

## Summary
| Suite | Result |
|---|---|
| Backend xUnit integration tests (real SQL Server, full HTTP pipeline) | **58 passed, 0 failed** |
| Playwright E2E (desktop + mobile projects; public site, admin, API) | **34 passed, 1 skipped, 0 failed** (two consecutive runs) |
| Public website: `tsc --noEmit`, `eslint`, `next build`, `npm audit --omit=dev` | 0 errors, 0 warnings, 0 vulnerabilities |
| Admin dashboard: `tsc --noEmit`, `eslint`, `next build`, `npm audit --omit=dev` | 0 errors, 0 warnings, 0 vulnerabilities |
| `dotnet build` | 0 errors; NuGet vulnerability warnings removed by pinning patched `System.Text.Json` / `Microsoft.Bcl.Cryptography` |
| Docker image builds, `docker compose up` | **Not run** (see "Not verified") |

The one skipped E2E test is the "Swagger not exposed" check, which only applies to a production-like URL (the dev API enables Swagger by design).

## Backend tests (`backend/tests/EduGate.Tests`)
Each test class boots the real API in-process against a fresh SQL Server database (migrations + seed applied). Set `EDUGATE_TEST_SQL` to reuse a server, or Testcontainers starts one.

| Area | What is asserted |
|---|---|
| Public API | health endpoints; exactly UK/Australia/Japan destinations; universities limited to the three countries, paginated, page size clamped; unsupported country filter rejected; unapproved testimonials and unverified statistics hidden; no secrets in public settings; 404 envelope; security headers; sitemap contents; blog-category endpoint; cache varies by query string |
| Authentication | admin routes need a token; garbage token rejected; wrong password/unknown user give identical errors; login returns token + HttpOnly cookie and **no refresh token in the body**; lockout after 5 failures (423); refresh requires CSRF header and an allowed Origin; refresh rotation and **reuse detection revokes the family**; logout revokes; deactivated user loses access immediately; forgot-password does not reveal accounts |
| Authorization | role matrix for ContentEditor / Counselor / Admin / SuperAdmin; weak password and unknown role rejected; testimonial approval restricted to Admin+; approve → publish → unpublish round trip; statistic verification restricted; dashboard hides lead data from ContentEditor |
| Leads | valid enquiry stored with reference, status history, notes, assignment; consent and field validation (field errors); unsupported country rejected; honeypot and instant submissions silently dropped and **not stored**; 24 h de-duplication; consultation creates linked enquiry and can be confirmed; contact flow; CSV export neutralises formula injection |
| Content & media | HTML sanitisation (script, event handlers, `javascript:`); drafts not public; slug uniqueness; role restrictions; real image upload served with `nosniff`; fake image, SVG and `.exe` rejected; path traversal contained; media in use cannot be deleted (409); malformed JSON gives a clean 400 without stack traces |
| Rate limiting | login and public forms return 429 after the configured limit |

## E2E tests (`e2e/`)
Run against the production builds of both Next.js apps and the real API.
* **Public site (desktop + mobile):** hero text; only the three destinations in navigation/hero/footer; each destination page renders, has structured data and contains no guarantee language; universities filters list no other country; legacy `/country/china` redirects to `/universities`; custom 404; sitemap and robots; client-side validation; honeypot hidden from users/assistive tech; **student submits an enquiry** and receives a reference with no false "email sent" claim; contact form; no horizontal scrolling on key pages.
* **Full journey:** student submits an enquiry from `/study-in-uk` → staff signs in to the dashboard → finds it by reference → changes status with a comment → adds an internal note → the change survives a reload.
* **Session:** refresh cookie keeps staff signed in across reloads; sign-out ends it; unauthenticated visitors are redirected to `/login`; the admin site is `noindex`.
* **API (black box):** three destinations only; unsupported country rejected; admin closed without token.

Manual verification performed by the build agents in a real browser (desktop, 768 px and 375 px): every admin module create/edit/delete round trip, media upload and in-use protection, role gating for ContentEditor and Counselor, CSV export download, forgot/reset password pages, mobile navigation.

## Defects found and fixed during testing
| # | Defect | Fix |
|---|---|---|
| 1 | `[ResponseCache]` ignored the query string, so cached list pages could return the wrong page/filter | `VaryByQueryKeys = *` on all public caches + regression test |
| 2 | `GET /blog-categories` returned 500 (EF could not translate a filter on a projected count) | rewritten query + test |
| 3 | Sitemap and seeded redirects pointed to `/blog/{slug}` but the site serves `/blogs/{slug}`; one redirect targeted a non-existent page | corrected; seeder repairs existing rows; test |
| 4 | Login, refresh, forgot and reset shared one 5/min limiter, so reloading the dashboard could strand a valid session | separate `refresh` policy (30/min) |
| 5 | Dashboard returned enquiry counts/recent enquiries to ContentEditors | lead data returned only to SuperAdmin/Admin/Counselor + test |
| 6 | `Retry-After` not readable from the browser (CORS) | exposed header |
| 7 | nginx upstream used the wrong port for the admin container | corrected |
| 8 | Test-found: approved testimonials stayed hidden until also set to Published | by design (two gates); admin UI now explains it |

A single E2E failure (note not visible after reload) occurred twice immediately after an API restart and did not recur in 5 later runs; its root cause was not isolated (suspected cold-start timing). Treat the journey test as potentially flaky on a cold API.

## Not verified (be honest before go-live)
* **Docker:** `docker compose config` validates, but the images were **not built** and the stack was **not started** in this environment (the machine's connection to Docker Hub was too slow to pull base images). The Dockerfiles, compose file and nginx configs are therefore untested. Run `docker compose build && docker compose up -d --wait` and the CI `e2e` job on a normal connection.
* **nginx** configuration syntax has not been checked with `nginx -t`.
* **GitHub Actions** workflows have not been executed.
* **SMTP**: no real mail server was used; e-mail sending is covered only up to the outbox (`Skipped` when SMTP is unset).
* **Load/performance, accessibility audit (axe/Lighthouse), cross-browser (Firefox/Safari) and real-device testing** were not performed.
* **Penetration test** not performed.
