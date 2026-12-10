# EduGate International — API Documentation

Base path: `/api/v1`. Interactive Swagger UI is available in Development (`/swagger`) and can be enabled with `Swagger__Enabled=true`;
it is **disabled in production** by default and blocked by nginx.

## Conventions
**Envelope** — every JSON response:
```json
{ "success": true, "data": { }, "meta": { "page": 1, "pageSize": 12, "totalCount": 40, "totalPages": 4 }, "error": null, "traceId": "0HN…" }
```
Errors: `success=false`, `error = { code, message, details }`, `traceId` for log correlation. Stack traces are never returned.

| HTTP | `error.code` | Meaning |
|---|---|---|
| 400 | `validation_failed` | `details` = `{ "field": ["message", …] }` |
| 401 | `unauthorized` | missing/invalid/expired token, or deactivated account |
| 403 | `forbidden` | role not permitted, missing CSRF header, bad origin |
| 404 | `not_found` | unknown or unpublished resource |
| 409 | `conflict` | e.g. deleting media that is in use |
| 415 | `unsupported_media` | upload type/content not allowed |
| 423 | `account_locked` | too many failed logins |
| 429 | `rate_limited` | `Retry-After` header set |

* Enums are strings. Dates are ISO-8601 UTC. Media URLs are relative (`/media/…`).
* Pagination: `?page=1&pageSize=12` (`pageSize` clamped to 100). Sorting/filter parameters are listed in Swagger.
* Public `GET`s are response-cached for ~30 s and vary by query string — admin edits can take up to 30 s to appear on the public site.

## Authentication
1. `POST /auth/login` `{ email, password }` → `{ accessToken, accessTokenExpiresAt, user }`. The 15-minute JWT goes in the body; the **refresh token is only in an `HttpOnly; Secure; SameSite=Strict` cookie `eg_refresh`** scoped to `/api/v1/auth`.
2. Call admin endpoints with `Authorization: Bearer <accessToken>`.
3. `POST /auth/refresh` and `POST /auth/logout` need the header `X-EduGate-CSRF: 1` and an allow-listed `Origin`. Refresh **rotates** the token; re-using an old token revokes the entire session family.
4. `POST /auth/forgot-password` always answers the same way (no account enumeration); `POST /auth/reset-password` consumes the emailed token (1 h).
5. There is **no public registration**. The first SuperAdmin is created from the command line (see deployment guide).

### Roles and policies
| Policy | Roles |
|---|---|
| `ManageContent` | SuperAdmin, Admin, ContentEditor |
| `ManageLeads` | SuperAdmin, Admin, Counselor |
| `ManageSettings` | SuperAdmin, Admin |
| `ManageUsers` | SuperAdmin |
| `AnyStaff` | all four |
| Approve testimonials / verify statistics | SuperAdmin, Admin only |

Authorization is enforced on the server for every route; the dashboard UI only mirrors it.

## Public submission endpoints
`POST /enquiries`, `POST /consultations`, `POST /contact` → `201 { referenceNumber, message, duplicate }`.
Protections: per-IP rate limit (default 8 per 10 min), honeypot field `website`, minimum fill time (`formStartedAtMs`), 24 h duplicate hash, required privacy consent, country restricted to UK/Australia/Japan. A bot hit is answered with a normal-looking success and **not stored**. The response never claims an email was sent.

## Rate limits (configurable under `RateLimiting`)
login/refresh/forgot/reset 5 per minute per IP · public forms 8 per 10 min per IP · global 600 per minute per IP · plus nginx limits.

## Endpoint reference
Generated from the running API's OpenAPI document (119 operations). Request/response schemas: see Swagger.

### AdminBlogs

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/blogs` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/blogs` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/blogs/categories` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/blogs/categories` | Staff (Bearer JWT) |
| DELETE | `/api/v1/admin/blogs/categories/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/blogs/categories/{id}` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/blogs/tags` | Staff (Bearer JWT) |
| DELETE | `/api/v1/admin/blogs/{id}` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/blogs/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/blogs/{id}` | Staff (Bearer JWT) |

### AdminConsultations

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/consultations` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/consultations/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/consultations/{id}/assignment` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/consultations/{id}/notes` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/consultations/{id}/status` | Staff (Bearer JWT) |

### AdminContact

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/contact-messages` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/contact-messages/{id}` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/contact-messages/{id}/notes` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/contact-messages/{id}/read` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/contact-messages/{id}/status` | Staff (Bearer JWT) |

### AdminCourses

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/courses` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/courses` | Staff (Bearer JWT) |
| DELETE | `/api/v1/admin/courses/{id}` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/courses/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/courses/{id}` | Staff (Bearer JWT) |

### AdminDashboard

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/dashboard` | Staff (Bearer JWT) |

### AdminDestinations

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/destinations` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/destinations/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/destinations/{id}` | Staff (Bearer JWT) |

### AdminEnquiries

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/enquiries` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/enquiries/export` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/enquiries/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/enquiries/{id}/assignment` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/enquiries/{id}/notes` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/enquiries/{id}/status` | Staff (Bearer JWT) |

### AdminFaqs

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/faqs` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/faqs` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/faqs/reorder` | Staff (Bearer JWT) |
| DELETE | `/api/v1/admin/faqs/{id}` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/faqs/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/faqs/{id}` | Staff (Bearer JWT) |

### AdminMedia

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/media` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/media` | Staff (Bearer JWT) |
| DELETE | `/api/v1/admin/media/{id}` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/media/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/media/{id}` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/media/{id}/usage` | Staff (Bearer JWT) |

### AdminPages

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/pages` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/pages/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/pages/{id}` | Staff (Bearer JWT) |

### AdminRedirects

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/redirects` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/redirects` | Staff (Bearer JWT) |
| DELETE | `/api/v1/admin/redirects/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/redirects/{id}` | Staff (Bearer JWT) |

### AdminScholarships

| Method | Path | Access |
|---|---|---|
| POST | `/api/v1/admin/scholarships` | Staff (Bearer JWT) |
| DELETE | `/api/v1/admin/scholarships/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/scholarships/{id}` | Staff (Bearer JWT) |

### AdminServices

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/services` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/services` | Staff (Bearer JWT) |
| DELETE | `/api/v1/admin/services/{id}` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/services/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/services/{id}` | Staff (Bearer JWT) |

### AdminSettings

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/settings` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/settings` | Staff (Bearer JWT) |

### AdminStaff

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/staff/assignable` | Staff (Bearer JWT) |

### AdminStatistics

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/statistics` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/statistics` | Staff (Bearer JWT) |
| DELETE | `/api/v1/admin/statistics/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/statistics/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/statistics/{id}/verification` | Staff (Bearer JWT) |

### AdminTestimonials

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/testimonials` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/testimonials` | Staff (Bearer JWT) |
| DELETE | `/api/v1/admin/testimonials/{id}` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/testimonials/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/testimonials/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/testimonials/{id}/approval` | Staff (Bearer JWT) |

### AdminUniversities

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/universities` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/universities` | Staff (Bearer JWT) |
| DELETE | `/api/v1/admin/universities/{id}` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/universities/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/universities/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/universities/{id}/media` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/universities/{id}/scholarships` | Staff (Bearer JWT) |
| PATCH | `/api/v1/admin/universities/{id}/status` | Staff (Bearer JWT) |

### AdminUsers

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/admin/users` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/users` | Staff (Bearer JWT) |
| GET | `/api/v1/admin/users/{id}` | Staff (Bearer JWT) |
| PUT | `/api/v1/admin/users/{id}` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/users/{id}/reset-access` | Staff (Bearer JWT) |
| POST | `/api/v1/admin/users/{id}/unlock` | Staff (Bearer JWT) |

### Auth

| Method | Path | Access |
|---|---|---|
| POST | `/api/v1/auth/forgot-password` | Public |
| POST | `/api/v1/auth/login` | Public |
| POST | `/api/v1/auth/logout` | Public |
| GET | `/api/v1/auth/me` | Any signed-in user |
| POST | `/api/v1/auth/refresh` | Public |
| POST | `/api/v1/auth/reset-password` | Public |

### Blogs

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/blog-categories` | Public |
| GET | `/api/v1/blogs` | Public |
| GET | `/api/v1/blogs/{slug}` | Public |

### Consultations

| Method | Path | Access |
|---|---|---|
| POST | `/api/v1/consultations` | Public |

### Contact

| Method | Path | Access |
|---|---|---|
| POST | `/api/v1/contact` | Public |

### Destinations

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/destinations` | Public |
| GET | `/api/v1/destinations/{slug}` | Public |

### EduGate.API

| Method | Path | Access |
|---|---|---|
| GET | `/` | Public |

### Enquiries

| Method | Path | Access |
|---|---|---|
| POST | `/api/v1/enquiries` | Public |

### Faqs

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/faqs` | Public |

### Pages

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/pages/{slug}` | Public |

### Seo

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/redirects/resolve` | Public |
| GET | `/api/v1/seo/sitemap` | Public |

### Services

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/services` | Public |
| GET | `/api/v1/services/{slug}` | Public |

### SiteSettings

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/site-settings/public` | Public |

### Statistics

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/statistics` | Public |

### Testimonials

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/testimonials` | Public |

### Universities

| Method | Path | Access |
|---|---|---|
| GET | `/api/v1/universities` | Public |
| GET | `/api/v1/universities/featured` | Public |
| GET | `/api/v1/universities/filters` | Public |
| GET | `/api/v1/universities/slug/{slug}` | Public |
| GET | `/api/v1/universities/{id}` | Public |
