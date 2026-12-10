# EduGate International — Content Audit

Audit date: 2026-12-10  
Source: https://edugateinternational.com/ (WordPress + Elementor, PHP 8.2)  
Method: public pages, `wp-sitemap.xml`, and the public WordPress REST API (`/wp-json/wp/v2/*`). No logins, no private data.

Machine-readable output of this audit lives in `database/seed/*.json` and `database/seed/media/`.
The backend seeder (`EduGate.Infrastructure/Seeding`) loads those files — they are the **only**
content source for the seed; nothing is hard-coded or invented.

---

## 1. Page / URL inventory (legacy site)

| Legacy URL | Type | Notes | New URL |
|---|---|---|---|
| `/` | Page | Hero, university tie-ups search, stats strip, testimonials | `/` |
| `/about/` | Page | Vision, mission, approach, leadership, timeline, partner CTAs, FAQ | `/about` |
| `/services/` | Page | 6 services + "Why EGI" | `/services` |
| `/contact/` | Page | Head office, hours, contact form (CF7) | `/contact` |
| `/blog/` | Page | Blog listing | `/blog` |
| `/university/` | CPT archive | 47 entries (35 UK, 7 Denmark, 5 Japan) | `/universities` |
| `/university/{slug}/` | CPT | Name, location text, website link, (Japan only) logo | `/universities/{slug}` (301) |
| `/country/uk/`, `/country/japan/` | Taxonomy | University filter | `/study-in-uk`, `/study-in-japan` (301) |
| `/country/europe/` | Taxonomy | Denmark only — **out of scope (see §6)** | 301 → `/` |
| `/country/china/` | Taxonomy | Empty — **out of scope** | 301 → `/` |
| `/{emoji-slug}/` (5 blog posts) | Post | Real blog articles | `/blog/{clean-slug}` (301) |
| `/policy-and-conditions/` | Post | Legal text | `/policy-and-conditions` |
| `/terms-and-conditions` | Link | Same legal content as policy page | `/terms-and-conditions` → policy |
| `/wpt-testimonial/*` | CPT | 18 testimonials (17 in scope) | shown on Success Stories |
| `/hello-world/`, `/testfooter2/` | WP defaults / demo | Not migrated | — |

Redirect map is seeded into the `Redirects` table (`database/seed/` → `RedirectSeeder`).

## 2. Company information (verbatim from legacy site)

- **Name:** EduGate International (abbreviated "EGI" on the legacy site)
- **Legacy title:** "EduGate International – Building Pathways to International Success"
- **Legacy hero:** "One of the largest Universities' representative — We bring international education within everyone's reach by helping international students and recruitment partners choose the best global universities"
- **Positioning:** "We are a fast-growing Education Consultancy. We provide innovative, personalized student consultancy services that transform goals into achievements."
- **Vision / Mission / Approach:** see `database/seed/company.json` (verbatim).
- **Team claim:** "every member of our administrative team has been an international student", "all our counselors currently live in the countries they guide students for".

### Leadership panel
| Name | Role |
|---|---|
| Md Tanvir Hossain | Director & CEO |
| Iftikhar Alam Shad | Co-founder & Head of Operation |
| Raihan Nadim Reza | Co-founder & Head of Business Development |

### Company timeline (as published)
| Date | Event |
|---|---|
| March 2017 — London, UK | Company founded |
| May 2020 — Tokyo, Japan | New office launched |
| September 2020 | Workshops & seminars |
| June 2022 | Strategic rebranding |

## 3. Services (6, verbatim)

Counselling · Test Preparation · Admissions · Visa & Beyond · Scholarships · Allied Services — each with four bullet "offerings".
See `database/seed/services.json`.

## 4. Contact information (published)

| Item | Value | Source |
|---|---|---|
| Head office | 113 St. Stephens Road, London E6 1AX, UK | `/contact/`, `/about/` |
| Phone (UK) | +44 7763 351383 (also shown as +44 077 633 51383) | contact page / popup |
| Phone (BD) | +880 167 679 3100 | contact popup |
| WhatsApp | https://wa.me/8801515670700 | header button |
| Email | info@edugateinternational.com, admin@edugateinternational.com | contact page |
| Hours | Mon–Sat 10:00–18:30, Sun closed | contact page |
| Facebook | https://www.facebook.com/profile.php?id=61574996021594 | footer |
| Messenger | https://m.me/61574996021594 (a second ID `61574796021594` also appears — likely a typo) | footer |

The legacy contact page also contains template placeholder text (`xxx@xx.xx`, `+xx xxxxxxxxxxx`,
"Google Plus / Dribbble / Behance" icons) and an error ("Contact form not found"). These were **not** migrated.

## 5. University partners (verified from legacy site)

- **UK — 35 listed.** Each has: name, location text, official website. **No logos uploaded** for any UK entry.
- **Japan — 5 Japanese language schools** (not universities), each with a logo and website:
  Kobe International Language School · Kobe Shinnagata Japanese Language Academy · Osaka Tourism & Business Japanese Language School · Japan–China Language Academy · Asian International Japanese Language School.
- **Australia — 0 listed.** The legacy site has no Australian content (see §7).
- Full list: `database/seed/universities.json`.

Seeded as `Type = University | JapaneseLanguageSchool`. Whether each is an *official* partnership is the
business's own claim on its website; the seed stores `PartnershipSource = "Legacy website"`.
The admin should confirm partnership agreements and add logos. Nothing else (rankings, tuition, courses)
was invented — those fields are empty until entered in the admin dashboard.

## 6. Out-of-scope content (excluded by the 3-country rule)

Per the strict business rule (UK, Australia, Japan only), the following legacy content is **not** migrated
and is not shown anywhere on the new site:

- 7 Danish universities (DTU, Copenhagen Business School, Roskilde, Aarhus, Aalborg, University of Copenhagen, University of Southern Denmark) — kept in `database/seed/_excluded_universities.json` for reference only.
- "China" and "Europe" destination filters, the Denmark testimonial (Al-amin Ahmmed, Roskilde University).
- Legacy FAQ answer "UK, Japan, China, and across Europe" was rewritten to "UK, Australia and Japan".

## 7. Testimonials

17 in-scope testimonials (16 UK, 1 Japan) are real quotes from the legacy site (`database/seed/testimonials.json`).
Six have no university shown. **They are seeded as `PendingApproval`** — the requirement is that no testimonial is
published without explicit admin approval, so the site owner must approve them in
*Admin → Testimonials*. Student photos were not migrated (not reliably attributable per student).

## 8. Statistics / claims found on the legacy site — NOT verified

| Claim | Where | Treatment |
|---|---|---|
| "95% Student Satisfaction" | home | Seeded as **unverified, hidden** |
| "3000+ Successful Test Takers" | home | Seeded as **unverified, hidden** |
| "300+ University Offers Secured" | home | Seeded as **unverified, hidden** |
| "98% Visa Success Rate" | home | Seeded as **unverified, hidden** — visa-success claims are also against the "no guaranteed visa claims" rule |
| "300+ University Partnerships" / "69 of the World's Top 300 Universities (QS 2025)" | services / home | Seeded as **unverified, hidden** — only 40 partner institutions are actually listed on the legacy site |

The public site's "Verified Statistics" section only renders rows an admin has marked **Verified + Published**.
Until the owner supplies evidence, that section shows the only provable numbers: the number of partner
institutions actually in the database, and the founding year (2017, from the company timeline).

## 9. Blog articles (5, authentic)

| Title | Date |
|---|---|
| Why Bangladeshi Students Are Choosing Japan to Study and Settle Abroad | 2021-09-18 |
| Top Universities in London: Where Global Dreams Meet World-Class Education | 2022-04-23 |
| Accelerate Your Career with a 1-Year Master's in the UK | 2023-01-29 |
| Post-Study Work Visa in the UK: A Gateway to Global Careers | 2024-08-26 |
| Top 6 UK Universities for Bangladeshi Students in 2025 | 2025-07-26 |

HTML was cleaned (Elementor inline styles removed) and re-sanitised; featured images were downloaded.
**Editorial warning:** these articles quote immigration facts that were current when written (e.g. Graduate Route
length, part-time work hours). UK policy changes regularly — the owner must re-verify against
https://www.gov.uk/ before relying on them. They are seeded as *Published* because they are already public.

## 10. Legal pages

`/policy-and-conditions/` (generic website terms, mentions India's IT Intermediary Rules 2011 — owner should have
this reviewed for a UK/Bangladesh business). Seeded as-is into the `Pages` table.

## 11. Existing SEO metadata

- `<title>`: "EduGate International – Building Pathways to International Success"
- No meta description, no Open Graph tags emitted by the theme on the homepage (Elementor defaults only).
- `robots.txt`: disallows `/wp-admin/` only; sitemap at `/wp-sitemap.xml`.
- Slugs for blog posts contain emoji (percent-encoded) — replaced with clean slugs, with 301 redirects.

## 12. Existing forms

- Contact Form 7 on `/contact/` (name, phone, email, "Other social account", message) — currently broken ("Contact form not found").
- "Book Online Counselling" button (no form data discoverable).
- Replaced by the new `/api/v1/contact`, `/api/v1/consultations`, `/api/v1/enquiries` endpoints.

## 13. Assets

Downloaded to `database/seed/media/`: EduGate logo (`Logo9.webp`), favicon, 3 leadership photos, 5 Japanese school logos, 5 blog
featured images. The rest of the legacy media library (≈70 files) is Elementor template stock artwork and was not reused.
**No professional photography of destinations exists in the legacy library.** The new design therefore uses
typography, brand colours and original SVG illustration, and provides a Media Library so the owner can upload licensed photos.

## 14. Missing information (owner action required)

1. **Australia**: partner universities, content, testimonials — none exist. Admin must add them (UK/Japan structure is ready).
2. University **logos** for all 35 UK partners (only Japan has logos).
3. Courses, tuition, scholarships, intakes per university (not published anywhere).
4. Evidence for the statistics in §8, or approval to drop them.
5. Bangladesh office address (only a phone number is published) and Tokyo office address.
6. Social links other than Facebook (Instagram/LinkedIn/YouTube/TikTok).
7. Student photos/consent for testimonials; university names for the six testimonials without one.
8. Any official accreditations/memberships (e.g. British Council agent status, UK/AU agent registrations) — **none are published on the legacy site and none were added**.
9. Verified policy content for the destination pages (see `docs/EDUGATE_IMPLEMENTATION_REPORT.md` §Content verification).

---

## Appendix — Reference website analysis (studies-overseas.com — design inspiration only)

Observed structure (no code, copy or assets reused):

- **Navigation:** Study Destinations (mega menu), Services, Upcoming Events, Contact, Company; persistent "Book Online Counselling" CTA and a "Student Login".
- **Hero:** one clear promise + "Start Your Journey" CTA.
- **Proof strip:** three large numeric "core strengths" with one-line explanations.
- **Audience tabs:** For Students / Partners / Franchisees / Universities — each with a short offerings list.
- **Discovery:** destination → university search, with filters.
- **Conversion:** repeated consultation CTA, sticky header CTA, short forms.

How EduGate differs (original design): a calmer navy/gold identity taken from the EduGate logo, destination-first
storytelling for three countries only, evidence-led proof (only verified numbers), a guided "student journey" section,
and a consultation form that restricts country choice to UK / Australia / Japan.
