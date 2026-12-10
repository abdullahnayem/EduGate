# EduGate International — Admin Guide

For staff who run the website. The dashboard lives on its own address (for example `https://admin.example.com`) and is **not indexed by search engines**.

## Signing in
* Go to `/login` and use the account a SuperAdmin created for you. There is no self-registration.
* Five wrong passwords lock the account for 15 minutes. Use **Forgot password** to receive a reset link (it works only if e-mail sending is configured).
* Sessions last while you are active; closing the browser tab and returning keeps you signed in until the refresh cookie expires (14 days) or you click **Sign out**.

## Roles — who can do what
| Role | Typical person | Access |
|---|---|---|
| **SuperAdmin** | Owner / IT | Everything, including **Users** |
| **Admin** | Operations manager | Everything except Users; **approves testimonials**, **verifies statistics**, permanent deletes |
| **ContentEditor** | Marketing | Universities, Destinations, Pages, Services, FAQs, Blogs, Testimonials (cannot approve), Statistics (cannot verify), Media. Sees no student data |
| **Counselor** | Student counsellor | Enquiries, Consultations, Contact messages |

Buttons you may not use are hidden; if you open a forbidden address you see an access-denied page. The server enforces the same rules.

## Handling student leads (Counselor / Admin)
1. **Dashboard** shows new enquiries, pending consultations, unread messages and recent activity.
2. **Enquiries** → search by name, e-mail, phone or reference (`EG-ENQ-…`), filter by status, destination, level, assignee or date.
3. Open an enquiry to see the student's details and consent record.
   * **Change status** (New → Contacted → Follow-up required → Qualified → Application started → Converted / Closed / Rejected) and optionally leave a comment. Every change is stored in the **status history** with your name and time.
   * **Assigned to** — give it to a counsellor.
   * **Internal notes** — visible to staff only, never to the student.
   * A consultation request creates a linked enquiry automatically (Source = Consultation).
4. **Consultations** — confirm a booking (pick the scheduled time), reschedule, complete, mark no-show, or cancel with a reason.
5. **Contact messages** — read, mark status (New/Read/Replied/Archived), add notes. Archived messages are hidden until you choose the Archived filter.
6. **Export CSV** (Enquiries) downloads the filtered list. The file contains personal data: store it securely and delete it when finished.

> The system shows **"received"**, never "delivered". An e-mail marked *Accepted by SMTP* means the mail server took it, not that the student read it. Contact students directly for anything urgent.

## Managing content (ContentEditor / Admin)
* **Destinations** — only UK, Australia and Japan exist; you edit them, you cannot add or remove them. Each section has a body, an **official source URL** and **last verified date**. Update the date only after you have actually re-checked the source. Immigration rules change — never publish claims you cannot source. *Saving replaces the whole section list, so keep sections you want to keep.*
* **Universities** — name, country (UK/Australia/Japan), type, city, website, description, logo/cover, courses, scholarships. Use **Draft** until the details are verified. Only add partners EduGate really works with.
* **Blog posts** — rich-text editor, categories, tags, featured image, SEO fields. Status **Draft** (hidden), **Published**, or set a **scheduled** date/time (published automatically). Pasted HTML is sanitised.
* **Services, FAQs, Pages** — edit wording; set Draft to hide.
* **Media library** — upload JPG, PNG, WebP or GIF (≤ 8 MB; GIFs are converted to PNG). Files are inspected and re-encoded; fake images are rejected. Always add **alt text**. A file used anywhere cannot be deleted: open **Usage** to see where.
* **Redirects** — map an old address to a new one (301). Removed destinations already redirect to `/universities`.
* **Site settings** — contact details, social links, company info, default SEO. Only keys marked public appear on the website. Never type passwords here; SMTP and secrets are server configuration.

### Two-gate rules (nothing appears by accident)
| Item | Appears publicly only when |
|---|---|
| Testimonial | **Approved** (Admin/SuperAdmin) **and** status **Published**. Editing the wording as a ContentEditor resets approval to Pending |
| Statistic | **Verified** (Admin/SuperAdmin) **and** Published. Never enter a number you cannot evidence |
| Blog post | Status Published with a publish date in the past |
| University / service / FAQ | Status Published |

Public pages are cached for up to ~30 seconds, so edits may take half a minute to appear.

## Users (SuperAdmin)
Create staff with a role and an initial password (12+ characters with upper, lower, digit, symbol) or let the person use **Forgot password**. You can change a role, deactivate an account (takes effect immediately), **unlock** a locked account, and trigger **reset access**. Create the minimum privilege each person needs. Remove access the day someone leaves.

## Things the dashboard cannot do (yet)
* Delete individual enquiries/messages (needed for data-erasure requests — currently a database operation by an administrator).
* Show the audit log (it is recorded in the database; no screen yet).
* Two-factor authentication.
