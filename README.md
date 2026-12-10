# EduGate International — Study Abroad Platform

Full-stack platform for **EduGate International**, a consultancy that helps **Bangladeshi students** study in **exactly three destinations: the United Kingdom, Australia and Japan**.

| Part | Tech | Folder |
|---|---|---|
| Public website | Next.js (App Router), React, TypeScript, Tailwind CSS, React Hook Form + Zod, Framer Motion, Lucide | [`frontend/public-website`](frontend/public-website) |
| Admin dashboard | Next.js, React, TypeScript, Tailwind CSS | [`frontend/admin-dashboard`](frontend/admin-dashboard) |
| API | ASP.NET Core 10, EF Core 10, SQL Server, ASP.NET Identity, FluentValidation, Serilog, Swagger, health checks | [`backend`](backend) |
| Tests | xUnit (API integration, real SQL Server), Playwright (E2E) | [`backend/tests`](backend/tests), [`e2e`](e2e) |
| Delivery | Docker, Docker Compose, nginx, GitHub Actions | [`docker-compose.yml`](docker-compose.yml), [`infrastructure`](infrastructure), [`.github`](.github) |

It is a **modular layered monolith** (Domain → Application → Infrastructure → API), not microservices.

## Content integrity
* Content was extracted from the legacy site and is documented in [`docs/EDUGATE_CONTENT_AUDIT.md`](docs/EDUGATE_CONTENT_AUDIT.md). Only verified content is seeded.
* **Nothing is invented**: no fake partnerships, statistics, testimonials or visa success rates. Legacy testimonials are seeded as *Pending* and statistics as *unverified*; neither is public until a staff member approves/verifies it.
* Destination pages are written from official sources (gov.uk, UCAS, Home Affairs, Study Australia, Study in Japan, ISA). Each section stores its source URL and verification date — see [`docs/DESTINATION_CONTENT_VERIFICATION.md`](docs/DESTINATION_CONTENT_VERIFICATION.md). Nothing promises admission, a visa or a scholarship.

## Repository layout
```
backend/            ASP.NET Core solution (src/ + tests/), Dockerfile
frontend/
  public-website/   Next.js public site
  admin-dashboard/  Next.js staff dashboard
database/
  migrations/       idempotent SQL script exported from EF Core migrations
  seed/             verified content imported by `seed` (JSON + media)
infrastructure/     nginx configs, deployment/backup scripts
e2e/                Playwright tests
docs/               audit, design, API, admin guide, deployment, security, testing, report
docker-compose.yml  production-style stack
.env.example        placeholders only
```

## Quick start (local development)
Prerequisites: .NET SDK 10, Node 24, Docker.
```bash
# 1. SQL Server (dev only) — pick your own password
export SA_PW='Choose-A-Str0ng-Dev-Password!'
docker run -d --name edugate-sql -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD="$SA_PW" -p 14330:1433 mcr.microsoft.com/mssql/server:2022-latest

# 2. API
cd backend/src/EduGate.API
export ConnectionStrings__DefaultConnection="Server=localhost,14330;Database=EduGate;User Id=sa;Password=$SA_PW;TrustServerCertificate=True"
export Jwt__Secret="$(openssl rand -base64 48)"
dotnet run -- migrate          # create schema
dotnet run -- seed             # import verified content (idempotent)
EDUGATE_ADMIN_PASSWORD='<a strong 12+ char password>' dotnet run -- provision-admin --email you@example.com --name "Your Name"
dotnet run --urls http://localhost:5080     # Swagger: http://localhost:5080/swagger

# 3. Public website (http://localhost:3000)
cd frontend/public-website && cp .env.example .env.local && npm ci && npm run dev

# 4. Admin dashboard (http://localhost:3001)
cd frontend/admin-dashboard && cp .env.example .env.local && npm ci && npm run dev -- -p 3001
```
Never use real production secrets locally, and never commit `.env*` files.

## Tests
```bash
# Backend (needs a SQL Server; set the connection to a server WITHOUT a database name, or let Testcontainers start one)
export EDUGATE_TEST_SQL="Server=localhost,14330;User Id=sa;Password=$SA_PW;TrustServerCertificate=True"
dotnet test backend/tests/EduGate.Tests

# Frontends
(cd frontend/public-website && npm run lint && npx tsc --noEmit && npm run build)
(cd frontend/admin-dashboard && npm run lint && npx tsc --noEmit && npm run build)

# E2E (stack must be running; credentials of a SuperAdmin you created)
cd e2e && npm ci && npx playwright install chromium
E2E_ADMIN_EMAIL=you@example.com E2E_ADMIN_PASSWORD='…' npx playwright test
```
Results and coverage: [`docs/TESTING_REPORT.md`](docs/TESTING_REPORT.md).

## Deploy
```bash
cp .env.example .env     # fill in real values on the server
docker compose build && docker compose up -d --wait
./infrastructure/deployment/provision-admin.sh you@example.com "Your Name"
```
Full guide (DNS, Let's Encrypt, backups, rollback): [`docs/PRODUCTION_DEPLOYMENT.md`](docs/PRODUCTION_DEPLOYMENT.md).
There is **no default admin account** and **no public admin registration** — the first SuperAdmin is created from the command line.

## Documentation
| Document | Purpose |
|---|---|
| [EDUGATE_CONTENT_AUDIT](docs/EDUGATE_CONTENT_AUDIT.md) | What the legacy site contained, what was kept/excluded, what is missing |
| [DESTINATION_CONTENT_VERIFICATION](docs/DESTINATION_CONTENT_VERIFICATION.md) | Per-section official sources for UK/Australia/Japan |
| [DATABASE_DESIGN](docs/DATABASE_DESIGN.md) | Schema, constraints, migrations |
| [API_DOCUMENTATION](docs/API_DOCUMENTATION.md) | Conventions, auth, endpoints |
| [ADMIN_GUIDE](docs/ADMIN_GUIDE.md) | How staff use the dashboard |
| [PRODUCTION_DEPLOYMENT](docs/PRODUCTION_DEPLOYMENT.md) | Server setup and operations |
| [SECURITY_CHECKLIST](docs/SECURITY_CHECKLIST.md) | Controls and open items |
| [TESTING_REPORT](docs/TESTING_REPORT.md) | What was tested and the results |
| [EDUGATE_IMPLEMENTATION_REPORT](docs/EDUGATE_IMPLEMENTATION_REPORT.md) | What was built, what is pending, GitHub status |

## Licence
No licence has been chosen yet — the owner must decide before others reuse the code. (The GitHub repository is currently public; the seed content and brand assets belong to EduGate International.)
