# EduGate International: public website

Next.js 16 (App Router, Server Components by default), React 19, Tailwind CSS 4, TypeScript (strict).
All business content comes from the EduGate API. Nothing is hard-coded except process copy and the three
destinations (UK, Australia, Japan).

## Run locally

```bash
cp .env.example .env.local   # adjust if your API is not on :5080
npm install
npm run dev                  # http://localhost:3000
```

The API must be running (default `http://localhost:5080`). Production check: `npm run build && npm start`.

## Environment

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for metadata, sitemap, JSON-LD |
| `NEXT_PUBLIC_API_URL` | Browser API base. Empty in production (same-origin `/api` behind nginx) |
| `API_INTERNAL_URL` | Server-side API base (SSR/ISR, `proxy.ts` redirects), e.g. `http://api:8080` |
| `EDUGATE_BUILD_OFFLINE` | `1` = API not reachable during `next build`; pages render on demand instead |

## Scripts

`npm run dev | build | start | lint | typecheck`

## Structure

- `app/` routes, `loading.tsx` / `error.tsx` / `not-found.tsx`, `sitemap.ts`, `robots.ts`
- `components/` UI by area (`ui`, `layout`, `home`, `forms`, `destination`, `universities`, `blogs`)
- `lib/api/` typed API client (server `apiGet`, browser `apiPost`, shared envelope/error handling), `endpoints.ts`
- `lib/forms/` zod schemas and the shared lead-form submit hook
- `proxy.ts` legacy URL redirects via `/api/v1/redirects/resolve` (only unknown paths, cached 60s)

## Notes

- Content pages use ISR (`revalidate = 60`); API responses are also cached 60s by Next.
- Lead forms (enquiry, consultation, contact): honeypot field `website`, `formStartedAtMs`, double-submit lock,
  privacy consent, server `validation_failed` messages mapped to fields, friendly 429 handling.
- The API links blogs as `/blog/{slug}` and the legal page as `policy-and-conditions`; the site serves
  `/blogs/{slug}` and `/policy-and-conditions`, with permanent redirects from the old shapes.

## Docker

```bash
docker build -t edugate-web \
  --build-arg NEXT_PUBLIC_SITE_URL=https://example.com \
  --build-arg NEXT_PUBLIC_API_URL= .
docker run -p 3000:3000 -e API_INTERNAL_URL=http://api:8080 edugate-web
```
