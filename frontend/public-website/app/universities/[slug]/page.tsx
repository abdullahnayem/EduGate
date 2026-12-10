import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink, GraduationCap, MapPin } from "lucide-react";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { Badge } from "@/components/ui/Badge";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { JsonLd } from "@/components/ui/JsonLd";
import { MediaImage } from "@/components/ui/MediaImage";
import { RichText } from "@/components/ui/RichText";
import { ButtonLink } from "@/components/ui/Button";
import { getUniversity } from "@/lib/api/endpoints";
import { mediaUrl } from "@/lib/api/shared";
import { countryLabel, DESTINATIONS, institutionTypeLabel, isCountry } from "@/lib/constants";
import { SITE_URL } from "@/lib/env";
import { buildMetadata, notFoundMetadata } from "@/lib/seo";
import { formatDate, stripHtml } from "@/lib/utils";

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return [];
}

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const u = await getUniversity(slug);
  if (!u) return notFoundMetadata();
  const place = [u.city, countryLabel(u.country)].filter(Boolean).join(", ");
  return buildMetadata({
    title: `${u.name}, ${place}`,
    description: stripHtml(u.descriptionHtml, 160) || `${u.name} (${institutionTypeLabel(u.type)}) in ${place}. Course information, entry guidance and how to enquire through EduGate International.`,
    path: `/universities/${u.slug}`,
    seo: u.seo,
    image: u.cover ?? u.logo,
  });
}

function money(amount: number | null, currency: string | null): string | null {
  if (amount === null) return null;
  try {
    return new Intl.NumberFormat("en-GB", { style: "currency", currency: currency ?? "GBP", maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency ?? ""} ${amount}`.trim();
  }
}

export default async function UniversityPage({ params }: { params: Params }) {
  const { slug } = await params;
  const u = await getUniversity(slug);
  if (!u) notFound();

  const place = [u.city, u.region, countryLabel(u.country)].filter(Boolean).join(", ");
  const destination = DESTINATIONS.find((d) => d.country === u.country);
  const hasDetail = Boolean(u.descriptionHtml || u.tuitionInfoHtml || u.admissionRequirementsHtml || u.scholarshipSummaryHtml || u.courses.length || u.scholarships.length);
  const logo = mediaUrl(u.logo);

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: u.name,
    url: `${SITE_URL}/universities/${u.slug}`,
    ...(u.websiteUrl ? { sameAs: [u.websiteUrl] } : {}),
    ...(logo ? { logo } : {}),
    ...(u.descriptionHtml ? { description: stripHtml(u.descriptionHtml, 300) } : {}),
    address: {
      "@type": "PostalAddress",
      ...(u.city ? { addressLocality: u.city } : {}),
      ...(u.region ? { addressRegion: u.region } : {}),
      addressCountry: u.country === "UK" ? "GB" : u.country === "Japan" ? "JP" : "AU",
    },
  };

  const crumbs = [
    { name: "Home", href: "/" },
    { name: "Universities", href: "/universities" },
    { name: u.name, href: `/universities/${u.slug}` },
  ];

  const facts: [string, string][] = [
    ["Type", institutionTypeLabel(u.type)],
    ["Country", countryLabel(u.country)],
    ...(u.city ? ([["City", u.city]] as [string, string][]) : []),
    ...(u.region ? ([["Region", u.region]] as [string, string][]) : []),
  ];

  return (
    <>
      <JsonLd data={jsonLd} />
      <header className="border-b border-slate-200 bg-mist">
        <div className="container-page py-10 sm:py-14">
          <Breadcrumbs items={crumbs} />
          <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-5">
              {u.logo ? (
                <div className="flex h-20 w-32 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-3 sm:w-40">
                  <MediaImage media={u.logo} alt={`${u.name} logo`} sizes="160px" className="max-h-full w-auto max-w-full object-contain" />
                </div>
              ) : (
                <span aria-hidden className="inline-flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                  <GraduationCap className="h-9 w-9" />
                </span>
              )}
              <div>
                <h1 className="text-3xl leading-tight sm:text-5xl">{u.name}</h1>
                <p className="mt-3 inline-flex items-start gap-1.5 text-slate-600">
                  <MapPin aria-hidden className="mt-1 h-4 w-4 shrink-0 text-gold-700" />
                  {place}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge>{institutionTypeLabel(u.type)}</Badge>
                  {u.isFeatured && <Badge tone="gold">Featured</Badge>}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="#enquire" variant="primary" size="lg">Enquire about this institution</ButtonLink>
              {u.websiteUrl && (
                <a href={u.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-navy-900/20 bg-white px-6 py-4 text-base font-semibold text-navy-900 hover:border-navy-900 hover:bg-navy-50">
                  Official website <ExternalLink aria-hidden className="h-4 w-4" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="container-page grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:py-16">
        <div className="min-w-0 space-y-12">
          {u.locationText && u.locationText !== place && (
            <section aria-labelledby="loc-h">
              <h2 id="loc-h" className="text-2xl">Campuses and locations</h2>
              <p className="mt-3 leading-8 text-slate-700">{u.locationText}</p>
            </section>
          )}

          {u.descriptionHtml && (
            <section aria-labelledby="about-h">
              <h2 id="about-h" className="text-3xl">About {u.name}</h2>
              <RichText html={u.descriptionHtml} demoteHeadings={1} className="mt-4" />
            </section>
          )}

          {u.courses.length > 0 && (
            <section aria-labelledby="courses-h">
              <h2 id="courses-h" className="text-3xl">Courses</h2>
              <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full min-w-[34rem] text-left text-[0.95rem]">
                  <caption className="sr-only">Courses offered by {u.name}</caption>
                  <thead className="bg-navy-50 text-navy-950">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Course</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Level</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Duration</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Tuition</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {u.courses.map((c) => (
                      <tr key={c.id} className="align-top">
                        <th scope="row" className="px-4 py-3 font-medium text-navy-950">
                          {c.name}
                          <span className="block text-sm font-normal text-slate-600">{c.subject}</span>
                        </th>
                        <td className="px-4 py-3">{c.level}</td>
                        <td className="px-4 py-3">{c.duration ?? "—"}</td>
                        <td className="px-4 py-3">
                          {money(c.tuitionFee, c.currency) ?? "—"}
                          {c.tuitionNote && <span className="block text-sm text-slate-600">{c.tuitionNote}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {u.tuitionInfoHtml && (
            <section aria-labelledby="fees-h">
              <h2 id="fees-h" className="text-3xl">Tuition and fees</h2>
              <RichText html={u.tuitionInfoHtml} demoteHeadings={1} className="mt-4" />
            </section>
          )}
          {u.admissionRequirementsHtml && (
            <section aria-labelledby="adm-h">
              <h2 id="adm-h" className="text-3xl">Admission requirements</h2>
              <RichText html={u.admissionRequirementsHtml} demoteHeadings={1} className="mt-4" />
            </section>
          )}

          {(u.scholarships.length > 0 || u.scholarshipSummaryHtml) && (
            <section aria-labelledby="sch-h">
              <h2 id="sch-h" className="text-3xl">Scholarships</h2>
              <RichText html={u.scholarshipSummaryHtml} demoteHeadings={1} className="mt-4" />
              {u.scholarships.length > 0 && (
                <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                  {u.scholarships.map((s) => (
                    <li key={s.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft">
                      <h3 className="text-xl">{s.name}</h3>
                      {money(s.amount, s.currency) && <p className="mt-1 font-semibold text-navy-800">{money(s.amount, s.currency)}</p>}
                      {s.eligibility && <p className="mt-2 text-sm leading-6 text-slate-600">{s.eligibility}</p>}
                      {s.deadline && <p className="mt-2 text-sm text-slate-600">Deadline: {formatDate(s.deadline)}</p>}
                      {s.infoUrl && (
                        <a href={s.infoUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-navy-800 underline decoration-gold-500 decoration-2 underline-offset-4">
                          Scholarship details <ExternalLink aria-hidden className="h-3.5 w-3.5" />
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {!hasDetail && (
            <section aria-labelledby="more-h" className="rounded-2xl border border-gold-200 bg-gold-50 p-7">
              <h2 id="more-h" className="text-2xl">Detailed course and fee information is being verified</h2>
              <p className="mt-3 leading-7 text-slate-700">
                We only publish details that have been checked with the institution. Until then, please use the official website
                {destination ? <> and read our <a href={destination.href} className="font-semibold text-navy-800 underline decoration-gold-500 decoration-2 underline-offset-4">{destination.label}</a> guide</> : null}, or ask our counsellors using the form.
              </p>
            </section>
          )}

          <p className="text-sm leading-6 text-slate-600">
            Information is for guidance only; always confirm with the institution and the official source.{u.partnershipSource ? ` Listing source: ${u.partnershipSource}.` : ""}
          </p>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <dl className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft">
            <h2 className="mb-4 font-display text-xl text-navy-950">Quick facts</h2>
            <div className="divide-y divide-slate-100">
              {facts.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5 text-sm">
                  <dt className="text-slate-600">{k}</dt>
                  <dd className="text-right font-medium text-navy-950">{v}</dd>
                </div>
              ))}
              {u.courses.length > 0 && (
                <div className="flex justify-between gap-4 py-2.5 text-sm">
                  <dt className="text-slate-600">Courses listed</dt>
                  <dd className="font-medium text-navy-950">{u.courses.length}</dd>
                </div>
              )}
            </div>
          </dl>
          <section id="enquire" aria-labelledby="enq-h" className="scroll-mt-28 rounded-2xl border border-navy-100 bg-mist p-6">
            <h2 id="enq-h" className="font-display text-xl text-navy-950">Enquire about {u.name}</h2>
            <EnquiryForm
              id="university-enquiry"
              compact
              defaultCountry={isCountry(u.country) ? u.country : undefined}
              universityId={u.id}
              universityName={u.name}
              className="mt-4"
            />
          </section>
        </aside>
      </div>
    </>
  );
}
