# EduGate International: Admin Dashboard

Internal staff tool for managing the EduGate International website content and student leads.
Built with Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, React Hook Form + Zod and Tiptap.

The dashboard is a pure client of the EduGate REST API (`/api/v1/...`). It is **noindex everywhere**
(`robots` metadata, `robots.txt` and an `X-Robots-Tag` header) and ships security headers
(`frame-ancestors 'none'`, `nosniff`, `no-referrer`, CSP).

## Quick start

```bash
cd frontend/admin-dashboard
cp .env.example .env.local      # adjust if the API is not on http://localhost:5080
npm install
npm run dev                     # http://localhost:3001
```

Other scripts: `npm run build`, `npm start`, `npm run lint`, `npm run typecheck`.

## Environment

| Variable | Used by | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Browser | Base URL of the API, for example `http://localhost:5080`. Leave **empty** in production to call the same origin (`/api/...` behind the reverse proxy). Baked in at build time. |
| `API_INTERNAL_URL` | Next.js server | Server-side API URL (for example `http://api:8080` inside Docker). |

## Docker

```bash
docker build --build-arg NEXT_PUBLIC_API_URL= -t edugate-admin .
docker run -p 3001:3001 edugate-admin
```

Multi-stage build on `node:24-alpine`, `output: "standalone"`, runs as a non-root user and exposes a
health check at `/healthz`.

## Authentication

* Staff sign in at `/login`. There is **no public registration**; a SuperAdmin creates users in **Users**.
* The access token (15 minutes) is kept **in memory only**. The session is restored from the HttpOnly
  refresh cookie via `POST /api/v1/auth/refresh` (with `credentials: "include"` and the `X-EduGate-CSRF: 1`
  header). Refreshes are coalesced and the token is renewed shortly before it expires.
* Password reset: `/forgot-password` and `/reset-password?token=...&email=...` (the link emailed by the API).
* Account lockout (423) and rate limiting (429) are shown with clear messages.

## Roles

| Role | Can use |
| --- | --- |
| SuperAdmin | Everything, including Users |
| Admin | Everything except Users; approves testimonials, verifies statistics, permanent deletes |
| ContentEditor | Universities, Destinations, Pages, Services, FAQs, Blogs, Testimonials (no approval), Statistics (no verification), Media |
| Counselor | Enquiries, Consultations, Contact messages |

The sidebar is filtered by role, direct URLs show an access-denied screen, and the API enforces the same policies.

## Modules

Dashboard, Enquiries (status workflow, notes, assignment, history, CSV export), Consultations, Contact messages,
Universities (with courses and scholarships), Destinations (UK, Australia, Japan only; sections with official source
and last-verified date), Pages, Services, FAQs, Blog posts (categories, tags, scheduling, rich text, sanitised preview),
Testimonials (shown publicly only when **Approved and Published**), Statistics (shown publicly only when
**Verified and Published**), Media library (upload, alt text, usage, safe delete), Redirects, Site settings, Users.

An audit-log screen is intentionally absent because the API exposes no audit-log endpoint.

## Project layout

```
src/app            routes: (auth) login/forgot/reset, (admin) all modules
src/components     ui/ primitives, shared/ (rich text editor, media picker, forms), modules/ (one file per area)
src/hooks          useDebounce, useQuery, URL-synced filters, unsaved-changes guard
src/lib            typed API client, types, schemas, sanitiser, navigation and permissions
```
