# Destination content verification log

Seed file: `database/seed/destinations.json` (UK, Australia, Japan). Research date: 2026-12-10.
Method: pages fetched with curl, stripped to text and read this session. A section's `lastVerifiedOn` is set to 2026-12-10 only where the stated facts were read on the named official page(s). "yes (partial)" means the stated facts were read, but a related fact (named in Notes) could not be verified, so the text tells the reader to check the official source instead of stating it.

## Pages that could not be read or that did not exist

| Site | Page | Result | Effect |
|---|---|---|---|
| gov.uk | /student-visa/work (and /eligibility, /apply) | Redirects to the Student visa overview; GOV.UK has no standalone work page | Work-hour rules taken from the Home Office Student route caseworker guidance (gov.uk) |
| ucas.com | /undergraduate/applying-to-university/ucas-undergraduate-key-dates | HTTP 404 | Used /applying/applying-to-university/dates-and-deadlines-for-uni-applications |
| chevening.org | / with `-A Mozilla/5.0` | Connection failed (HTTP 000); worked without a custom user agent | Pages read OK |
| immi.homeaffairs.gov.au | /what-we-do/genuine-student-requirement | HTTP 404 | Used /visas/getting-a-visa/visa-listing/student-500/genuine-student-requirement |
| immi.homeaffairs.gov.au | Student visa work-condition page (8105 / 48 hours) | Not found on Home Affairs pages fetched; `temporary-relaxation-of-working-hours...` returned HTTP 401 | 48 hours per fortnight taken from Study Australia work-rights page |
| immi.homeaffairs.gov.au | Temporary Graduate (485) details | Page content mostly script-rendered; duration/eligibility not extracted | Only Study Australia's description is stated; reader told to check Home Affairs |
| dfat.gov.au / australiaawards.gov.au | Australia Awards pages | Connection failure (HTTP 000/INTERNAL_ERROR) | Bangladesh eligibility for Australia Awards NOT verified; text says to check |
| mofa.go.jp | Visa pages | HTTP 403 | Visa fees/forms not stated; reader told to check the embassy |
| bd.emb-japan.go.jp | Embassy of Japan in Bangladesh | HTTP 403 | MEXT openings for Bangladesh and visa procedure NOT verified |
| moj.go.jp/isa | English COE page | Not located; Japanese-language ISA page read | COE fee (none), 1-3 month standard processing from the Japanese page |
| studyaustralia.gov.au | Several guessed URLs (cost-of-living, working-while-studying, etc.) | HTTP 404 | Used URLs linked from the site's own navigation |

## Notable facts checked for Bangladeshi students

- UK TB test: Bangladesh is on the GOV.UK list of countries requiring a TB test (read).
- UK English test: Bangladesh is not on the GOV.UK exemption list; UK financial evidence: Bangladesh is not on the differential-evidence list (both read).
- Japan EJU overseas locations on Study in Japan did not include Bangladesh at the time of reading (stated carefully, with advice to check).
- Time-sensitive: UK Graduate visa lasts 2 years if applied on or before 31 Dec 2026 and 18 months from 1 Jan 2027 (GOV.UK). Home Affairs: most Student visa applications must be lodged outside Australia from 2 Oct 2026. Re-verify all figures periodically.
- Study in Japan pages disagree slightly on average private-university fees (Universities page vs Academic Fees page); the Academic Fees page figures were used.
- No rankings, popularity claims, tuition ranges for UK/Australia, or partner university names were written.

## Section log

| Country | Section key | Source URL | Verified | Notes |
|---|---|---|---|---|
| UK | introduction | https://www.gov.uk/student-visa | yes | Student visa overview read in full. |
| UK | benefits | https://www.ucas.com/international | yes | UCAS /international (380+ providers) and /postgraduate/international-students (430,000 students, 180 countries) read. |
| UK | education-system | https://www.gov.uk/student-visa/course | yes | Course page content read via the printable full guide (same text). |
| UK | popular-courses | https://www.ucas.com/international/international-students/studying-in-the-uk | yes | General guidance only; no popularity or ranking claims made. |
| UK | undergraduate | https://www.ucas.com/applying/applying-to-university/dates-and-deadlines-for-uni-applications | yes | 2027-entry dates read from UCAS. |
| UK | postgraduate | https://www.ucas.com/postgraduate/international-students | yes | Application route is stated generally (university-specific); not asserted as a UCAS rule. |
| UK | admission-requirements | https://www.ucas.com/international/international-students/studying-in-the-uk | yes | UCAS entry-requirements/interview wording and GOV.UK documents list read. |
| UK | english-requirements | https://www.gov.uk/student-visa/knowledge-of-english | yes | Exemption list checked: Bangladesh not listed. |
| UK | tuition-fees | https://www.gov.uk/student-visa/money | yes | No tuition figures given by design; course-fee-on-CAS rule read. |
| UK | scholarships | https://www.chevening.org/scholarship/bangladesh/ | yes (partial) | Chevening Bangladesh page and eligibility page read. Other scholarships not named (not verified for Bangladesh). |
| UK | application-process | https://www.gov.uk/student-visa/apply-online | yes | Steps and timings read on GOV.UK (apply-online, course, overview). |
| UK | visa-guidance | https://www.gov.uk/student-visa | yes | Fee, timing, stay length, appointment fee read. |
| UK | financial-requirements | https://www.gov.uk/student-visa/money | yes | Amounts and 28-day rule read; Bangladesh checked against exemption list. |
| UK | accommodation | https://www.ucas.com/international/international-students/studying-in-the-uk | yes | UCAS accommodation guide summary read; no price figures given. |
| UK | student-life | https://www.gov.uk/government/publications/student-route-caseworker-guidance/student-and-child-student | yes | Work-hour rules read in the Home Office Student route caseworker guidance (no standalone GOV.UK student-visa work page exists). |
| UK | post-study-opportunities | https://www.gov.uk/graduate-visa | yes | Graduate visa and student-visa extend/switch pages read. |
| UK | graduate-route | https://www.gov.uk/graduate-visa | yes | Graduate visa overview and eligibility read (printable guide). |
| UK | health-surcharge-and-tb-test | https://www.gov.uk/healthcare-immigration-application/how-much-pay | yes | IHS rates and TB rules read; Bangladesh confirmed on GOV.UK TB country list. |
| Australia | introduction | https://www.studyaustralia.gov.au/en/plan-your-studies/australias-education-system | yes | Study Australia education-system page and Home Affairs subclass 500 page read. |
| Australia | benefits | https://www.studyaustralia.gov.au/en/why-australia | yes | Why Australia, student-support and work-after-graduating pages read; rankings deliberately omitted. |
| Australia | education-system | https://www.studyaustralia.gov.au/en/plan-your-studies/australias-education-system | yes | Durations and intakes read on Study Australia; CRICOS requirement read on Home Affairs. |
| Australia | popular-courses | https://www.studyaustralia.gov.au/en/plan-your-studies/areas-of-study | yes | Study-area list copied in meaning from Study Australia; no popularity claims. |
| Australia | undergraduate | https://www.studyaustralia.gov.au/en/plan-your-studies/how-to-apply-to-study | yes | Entry rule and durations read. |
| Australia | postgraduate | https://www.studyaustralia.gov.au/en/plan-your-studies/australias-education-system | yes | Entry rule, durations, RTP read. |
| Australia | admission-requirements | https://www.studyaustralia.gov.au/en/plan-your-studies/how-to-apply-to-study | yes | Entry examples and CoE rules read. |
| Australia | english-requirements | https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500 | yes | IELTS scores for tests on/after 7 Aug 2025 read in Home Affairs table; other tests not quoted. |
| Australia | tuition-fees | https://www.studyaustralia.gov.au/en/life-in-australia/living-and-education-costs | yes | No fee figures given by design. |
| Australia | scholarships | https://www.studyaustralia.gov.au/en/plan-your-studies/scholarships | yes (partial) | Programmes listed as on Study Australia. Bangladesh eligibility for Australia Awards NOT verified (DFAT site unreachable). |
| Australia | application-process | https://www.studyaustralia.gov.au/en/plan-your-studies/how-to-apply-to-study | yes | Steps read on Study Australia how-to-apply and visa-application-process pages. |
| Australia | visa-guidance | https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500 | yes | Requirements, GS questions (genuine-student-requirement page), charge, 2 Oct 2026 rule read. |
| Australia | financial-requirements | https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500 | yes | Figures read on Home Affairs page (living costs, partner/child, income alternative, travel, schooling). |
| Australia | oshc | https://www.studyaustralia.gov.au/en/plan-your-move/overseas-student-health-cover-oshc | yes | Study Australia OSHC page and Home Affairs health-insurance requirement read. |
| Australia | accommodation | https://www.studyaustralia.gov.au/en/life-in-australia/accommodation | yes | Options and checklist read; no rents quoted. |
| Australia | student-life | https://www.studyaustralia.gov.au/en/work-in-australia/work-rights-and-responsibilities/your-work-rights-explained | yes | 48 hours per fortnight rule read on Study Australia; Home Affairs 'do not rely on work' read. |
| Australia | post-study-opportunities | https://www.studyaustralia.gov.au/en/work-in-australia/work-after-graduating | yes (partial) | Options as listed on Study Australia. Subclass 485 duration/eligibility details not verified. |
| Japan | introduction | https://www.studyinjapan.go.jp/en/why/why-japan/ | yes | Why Japan, educational-system and universities pages read. |
| Japan | benefits | https://www.studyinjapan.go.jp/en/why/why-japan/ | yes | Why Japan, insurance and academic fees pages read. |
| Japan | education-system | https://www.studyinjapan.go.jp/en/planning/educational-system/ | yes | Study periods and institution types read. |
| Japan | popular-courses | https://www.studyinjapan.go.jp/en/planning/learn-about-schools/universities/ | yes | Search tool and guidance read; no popularity claims. |
| Japan | undergraduate | https://www.studyinjapan.go.jp/en/planning/learn-about-schools/universities/ | yes | Admission requirements and materials read. |
| Japan | postgraduate | https://www.studyinjapan.go.jp/en/planning/learn-about-schools/graduate-schools/ | yes | Durations, admission routes and English guideline read. |
| Japan | admission-requirements | https://www.studyinjapan.go.jp/en/planning/examination/ | yes | Exam page and immigration page read. |
| Japan | english-requirements | https://www.studyinjapan.go.jp/en/planning/learn-about-schools/universities/ | yes | Guideline scores read (undergraduate and graduate pages). |
| Japan | japanese-language-schools | https://www.studyinjapan.go.jp/en/planning/learn-about-schools/japanese-language-schools/ | yes | School numbers, designation rule and checklist read; fee range from the Academic Fees page. |
| Japan | japanese-language-requirements | https://www.studyinjapan.go.jp/en/planning/examination/ | yes | N1/N2 + EJU 250 rule on universities page; JLPT/EJU details on examinations page; Bangladesh not among listed EJU locations. |
| Japan | english-taught-programs | https://www.studyinjapan.go.jp/en/planning/learn-about-schools/english-programs/ | yes | English-program statements and student comment read. |
| Japan | certificate-of-eligibility | https://www.moj.go.jp/isa/applications/procedures/16-1.html | yes (partial) | ISA COE page read in Japanese (fee none, 1-3 months standard processing). Applicant/proxy details from Study in Japan immigration page. MOFA visa page unreachable (HTTP 403). |
| Japan | part-time-work | https://www.studyinjapan.go.jp/en/work-in-japan/part-time-jobs/ | yes | 28 hours/week, 8 hours/day in long holidays, adult entertainment ban and permission rule read on Study in Japan (also status-of-residence page). |
| Japan | tuition-fees | https://www.studyinjapan.go.jp/en/planning/academic-fees/ | yes | Averages read from the Academic Fees table. Pages disagree slightly on some averages; the dedicated fees page is used. |
| Japan | scholarships | https://www.studyinjapan.go.jp/en/planning/scholarships/about-scholarships/ | yes (partial) | MEXT and JASSO pages read. Whether Bangladesh embassy recruitment is open NOT verified (embassy site returned HTTP 403). |
| Japan | application-process | https://www.studyinjapan.go.jp/en/planning/flow-chart/ | yes | Seven-step flowchart and broker warning read. |
| Japan | visa-guidance | https://www.studyinjapan.go.jp/en/planning/immigration-procedures/ | yes (partial) | Status of residence, 4y3m limit, COE/visa order, residence card read. Visa fees and Bangladesh embassy procedures NOT verified (MOFA/embassy pages returned HTTP 403). |
| Japan | financial-requirements | https://www.studyinjapan.go.jp/en/life/cost-of-living/ | yes | Average spending and rent figures read (JASSO 2023 survey as cited); COE financial-proof documents read. |
| Japan | accommodation | https://www.studyinjapan.go.jp/en/life/accomodation/ | yes | Accommodation options, rent figures and guarantor system read. |
| Japan | student-life | https://www.studyinjapan.go.jp/en/life/insurance/ | yes | NHI, Gakkensai, municipal support and accommodation notes read. |
| Japan | post-study-opportunities | https://www.studyinjapan.go.jp/en/work-in-japan/immigration-procedures/ | yes | Status change and one-year job-hunting status read; employment service centers read. |
