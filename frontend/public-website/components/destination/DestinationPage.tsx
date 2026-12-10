import Link from "next/link";
import type { Metadata } from "next";
import { ExternalLink, ShieldAlert } from "lucide-react";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { ButtonLink } from "@/components/ui/Button";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { FaqList } from "@/components/ui/FaqList";
import { RichText } from "@/components/ui/RichText";
import { getDestination } from "@/lib/api/endpoints";
import { DESTINATIONS } from "@/lib/constants";
import { buildMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/utils";
import { TableOfContents } from "./TableOfContents";

function linkFor(slug: string) {
  const d = DESTINATIONS.find((x) => x.slug === slug);
  if (!d) throw new Error(`Unknown destination ${slug}`);
  return d;
}

export async function destinationMetadata(slug: string): Promise<Metadata> {
  const d = linkFor(slug);
  const dest = await getDestination(slug);
  const hasContent = Boolean(dest && dest.sections.some((s) => s.isVisible));
  return buildMetadata({
    title: dest?.name ?? d.label,
    description: dest?.summary,
    path: d.href,
    seo: dest?.seo,
    image: dest?.hero,
    noIndex: !hasContent,
  });
}

export async function DestinationPage({ slug }: { slug: string }) {
  const d = linkFor(slug);
  const dest = await getDestination(slug);
  const sections = (dest?.sections ?? []).filter((s) => s.isVisible && s.contentHtml?.trim()).sort((a, b) => a.sortOrder - b.sortOrder);
  const faqs = [...(dest?.faqs ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const crumbs = [{ name: "Home", href: "/" }, { name: dest?.name ?? d.label, href: d.href }];

  if (!dest || sections.length === 0) {
    return (
      <>
        <header className="on-dark relative overflow-hidden bg-navy-950 text-white">
          <div aria-hidden className="hero-grid absolute inset-0" />
          <div className="container-page relative py-16 sm:py-20">
            <Breadcrumbs items={crumbs} tone="dark" />
            <h1 className="mt-8 max-w-3xl text-4xl text-white sm:text-5xl">{d.label}</h1>
          </div>
        </header>
        <section className="container-page py-16" aria-labelledby="verifying-title">
          <div className="max-w-2xl rounded-2xl border border-gold-200 bg-gold-50 p-8">
            <ShieldAlert aria-hidden className="h-9 w-9 text-gold-700" />
            <h2 id="verifying-title" className="mt-4 text-2xl">Our {d.short} guide is being verified</h2>
            <p className="mt-3 leading-7 text-slate-700">
              We only publish destination information that has been checked against official sources. This guide is not ready yet. In the meantime, our counsellors can answer your questions directly.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href={`/book-consultation?country=${d.country}`} variant="primary">Book Free Consultation</ButtonLink>
              <ButtonLink href="/contact" variant="outline">Contact us</ButtonLink>
            </div>
          </div>
          <div className="mt-12 max-w-2xl">
            <h2 className="text-2xl">Ask us about {d.short}</h2>
            <EnquiryForm id={`${slug}-enquiry`} defaultCountry={d.country} compact className="mt-5" />
          </div>
        </section>
      </>
    );
  }

  const toc = [...sections.map((s) => ({ id: s.key, title: s.title })), ...(faqs.length ? [{ id: "faqs", title: "Frequently asked questions" }] : []), { id: "enquire", title: `Ask about ${d.short}` }];

  return (
    <>
      <header className="on-dark relative isolate overflow-hidden bg-navy-950 text-white">
        <div aria-hidden className="hero-grid absolute inset-0 -z-10" />
        <div aria-hidden className="absolute -right-24 -top-24 -z-10 h-96 w-96 rounded-full blur-3xl" style={{ background: `${dest.themeColor ?? "#f5b21b"}55` }} />
        <div className="container-page py-14 sm:py-20 lg:py-24">
          <Breadcrumbs items={crumbs} tone="dark" />
          <p className="eyebrow eyebrow-light mt-8">Destination guide</p>
          <h1 className="mt-4 max-w-4xl text-4xl leading-[1.06] text-white sm:text-6xl">{dest.name}</h1>
          {dest.tagline && <p className="mt-5 max-w-3xl font-display text-xl italic leading-8 text-gold-300 sm:text-2xl">{dest.tagline}</p>}
          {dest.summary && <p className="mt-5 max-w-3xl text-lg leading-8 text-navy-100">{dest.summary}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={`/book-consultation?country=${d.country}`} variant="gold" size="lg">Book Free Consultation</ButtonLink>
            {dest.universityCount > 0 && (
              <ButtonLink href={`/universities?country=${d.country}`} variant="outline-light" size="lg">
                Explore {dest.universityCount} institutions
              </ButtonLink>
            )}
          </div>
        </div>
      </header>

      <div className="container-page grid gap-10 py-12 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-14 lg:py-16">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <TableOfContents items={toc} />
        </aside>

        <div className="min-w-0">
          <p role="note" className="flex gap-3 rounded-xl border border-gold-200 bg-gold-50 px-5 py-4 text-[0.95rem] leading-6 text-navy-900">
            <ShieldAlert aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />
            <span>Information is for guidance only; always confirm with the official source. Rules, fees and requirements change, and decisions on admission and visas are made by institutions and governments, not by EduGate.</span>
          </p>

          <div className="mt-10 space-y-14">
            {sections.map((s) => {
              const verified = formatDate(s.lastVerifiedOn);
              return (
                <section key={s.id} id={s.key} aria-labelledby={`${s.key}-h`} className="scroll-mt-28">
                  <h2 id={`${s.key}-h`} className="text-3xl leading-tight sm:text-4xl">{s.title}</h2>
                  <RichText html={s.contentHtml} demoteHeadings={1} className="mt-5" />
                  {(s.officialSourceUrl || verified) && (
                    <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-slate-200 pt-4 text-sm text-slate-600">
                      {s.officialSourceUrl ? (
                        <a href={s.officialSourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-navy-800 underline decoration-gold-500 decoration-2 underline-offset-4">
                          Source: official site <ExternalLink aria-hidden className="h-3.5 w-3.5" />
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      ) : (
                        <span className="font-semibold">Source: official site</span>
                      )}
                      {verified && (
                        <>
                          <span aria-hidden>·</span>
                          <span>Last verified <time dateTime={s.lastVerifiedOn ?? undefined}>{verified}</time></span>
                        </>
                      )}
                    </p>
                  )}
                </section>
              );
            })}
          </div>

          {faqs.length > 0 && (
            <section id="faqs" aria-labelledby="faqs-h" className="mt-16 scroll-mt-28">
              <h2 id="faqs-h" className="mb-6 text-3xl sm:text-4xl">Frequently asked questions</h2>
              <FaqList items={faqs.map((f) => ({ id: f.id, question: f.question, answerHtml: f.answerHtml }))} />
            </section>
          )}

          <section id="enquire" aria-labelledby="enquire-h" className="mt-16 scroll-mt-28 rounded-3xl border border-navy-100 bg-mist p-6 sm:p-10">
            <h2 id="enquire-h" className="text-3xl">Ask us about {d.short}</h2>
            <p className="mt-3 max-w-2xl leading-7 text-slate-600">
              Tell us what you are planning and a counsellor will review your request. You can also{" "}
              <Link href={`/book-consultation?country=${d.country}`} className="font-semibold text-navy-800 underline decoration-gold-500 decoration-2 underline-offset-4">book a free consultation</Link>.
            </p>
            <EnquiryForm id={`${slug}-enquiry`} defaultCountry={d.country} compact className="mt-6" />
          </section>
        </div>
      </div>
    </>
  );
}
