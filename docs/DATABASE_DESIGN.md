# EduGate International — Database Design

SQL Server (2022/2025), accessed through EF Core 10 (code-first). The schema is created by the migration
`Persistence/Migrations/*_Initial` and exported as an idempotent script at
[`database/migrations/001_initial_schema.sql`](../database/migrations/001_initial_schema.sql).

## Conventions

| Topic | Decision |
|---|---|
| Keys | `int IDENTITY` for content/lead tables; `uniqueidentifier` for Identity users and roles |
| Enums | Stored as **strings** (readable in SQL, safe against reordering) via `ConfigureConventions` |
| Timestamps | `CreatedAt`/`UpdatedAt` (UTC) and `CreatedBy`/`UpdatedBy` filled by `AuditSaveChangesInterceptor` |
| Destinations | DB `CHECK` constraints restrict country columns to `'UK','Australia','Japan'` — no other country can be stored even through direct SQL |
| Soft state | Publishing is a `Status` column (`Draft/Published/Archived`); nothing public is deleted implicitly |
| HTML | Rich text is sanitised (allow-list) **before** it is stored and again when read by the public API |
| Concurrency | Retry-on-failure execution strategy; split queries for multi-collection includes |

## Entity groups

### Identity & security
| Table | Purpose |
|---|---|
| `AspNetUsers` (`ApplicationUser`) | Staff accounts: `FullName`, `IsActive`, `LastLoginAt`, lockout fields, security stamp. There is no student login. |
| `AspNetRoles` / `AspNetUserRoles` | Roles `SuperAdmin`, `Admin`, `ContentEditor`, `Counselor` |
| `RefreshTokens` | SHA-256 **hash** of each refresh token, `FamilyId` (rotation chain), `ReplacedByTokenHash`, `RevokedAt`, expiry, IP, user-agent. Unique index on `TokenHash`. Re-use of a rotated token after the 10 s grace window revokes the whole family. |
| `AuditLogs` | Who/what/when for logins, failed logins, user changes, status changes, content edits; indexed by time, user and `(EntityType, EntityId)` |

### Content
| Table | Notes |
|---|---|
| `Destinations` (3 rows) + `DestinationSections` | One row per country (`UK`, `Australia`, `Japan`), unique on `Country` and `Slug`. Sections have `Key` (unique per destination), HTML body, `OfficialSourceUrl`, `LastVerifiedOn`, sort order, publish status |
| `Pages` + `PageSections` | Home, About, Contact, Policy. Section `Key` unique per page |
| `Services` | Slug-addressable service cards |
| `Faqs` | Category, optional destination, sort order, publish status |
| `Testimonials` | `ApprovalStatus` (`Pending/Approved/Rejected`) **and** `Status` (`Draft/Published`). Public API returns only `Approved` + `Published`. Seeded legacy testimonials start `Pending`. |
| `Statistics` | `IsVerified` + `Status`. Public API returns only verified + published rows (plus two computed facts) |
| `BlogPosts`, `BlogCategories`, `BlogTags`, `BlogPostTags`, `BlogImages` | Scheduling via `ScheduledAt` (a hosted worker publishes due posts); `LegacySlug` supports old WordPress URLs |
| `SeoMetadata` | Polymorphic `(EntityType, EntityId)` unique: title, description, canonical, OG image, robots |
| `Redirects` | Unique `FromPath`, `ToPath`, status code (301/302), active flag |
| `SiteSettings` | Key/value (`Contact.Phone`, `Company.Name`, …). Only keys flagged public are returned by `/site-settings/public` |
| `MediaFiles` | Stored name, original name, MIME, size, dimensions, SHA-256, thumbnail path, alt text, folder. Unique `StoragePath` |

### Universities
`Universities` (country, type `University | JapaneseLanguageSchool | College`, city, website, featured flag, logo/cover media) →
`UniversityCourses` (level, subject, duration, intake, fee text) and `UniversityScholarships`; `UniversityMedia` links gallery images.
Indexes: `Slug` unique, `(Country, Status)`, `IsFeatured`, `Name`; courses by `(UniversityId, Level)`, `Subject`, `Status`.

### Leads
| Table | Notes |
|---|---|
| `StudentEnquiries` | `ReferenceNumber` (`EG-ENQ-yyyyMMdd-XXXXXX`, unique), contact + study preferences, consent timestamp, `Status`, `AssignedToUserId`, `Source` (`Website`/`Consultation`/…), `DedupeHash` |
| `ConsultationBookings` | `EG-CON-…` reference, mode (`Online/Phone/Office`), preferred date/slot, scheduled time, status, optional link to the enquiry it created |
| `ContactMessages` | Name, email, subject, message, read flag, status |
| `EnquiryNotes` | Internal notes attached to exactly one parent (`CK_EnquiryNotes_OneParent`) |
| `EnquiryStatusHistories` | Immutable trail `(EnquiryId, FromStatus, ToStatus, ChangedBy, Comment, CreatedAt)` |
| `EmailOutbox` | Pending/`AcceptedBySmtp`/`Failed`/`Skipped` e-mails; a worker sends them with retry. **No row is ever labelled "Delivered"** — an SMTP accept is not delivery. |

Statuses — Enquiry: `New → Contacted → FollowUpRequired → Qualified → ApplicationStarted → Converted | Closed | Rejected`.
Booking: `Requested → Confirmed → Rescheduled → Completed | Cancelled | NoShow`.

## Integrity & privacy decisions
* `CHECK` constraints on all country columns; unique indexes on every slug/reference/hash.
* Lead tables store only a **hash** of the submitter's IP (`IpHash`, for abuse analysis) and the user agent on enquiries — never the raw IP. Raw IPs exist only in the staff `AuditLogs`.
* Duplicate protection: `DedupeHash = SHA-256(normalised email | normalised message)` within 24 h.
* Deleting media that is referenced by any entity is refused (HTTP 409) and the referencing records are listed.
* Staff passwords: ASP.NET Identity PBKDF2, 12+ characters with complexity; lockout after 5 failures for 15 minutes.

## Migrations
```bash
# create a migration after changing the model
dotnet ef migrations add <Name> --project backend/src/EduGate.Infrastructure --startup-project backend/src/EduGate.API --output-dir Persistence/Migrations
# apply (production uses the container command, never auto-migrate on web start)
dotnet EduGate.API.dll migrate
# produce a reviewable SQL script
dotnet ef migrations script --idempotent --project backend/src/EduGate.Infrastructure --startup-project backend/src/EduGate.API -o database/migrations/<file>.sql
```
`migrate` only applies pending migrations; it never drops data. `seed` is idempotent: it inserts missing verified content and never overwrites edits made in the admin dashboard.
