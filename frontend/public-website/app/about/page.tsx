import type { Metadata } from "next";
import { PageHero } from "@/components/ui/PageHero";
import { ButtonLink } from "@/components/ui/Button";
import { MediaImage } from "@/components/ui/MediaImage";
import { RichText } from "@/components/ui/RichText";
import { Section, SectionHeading } from "@/components/ui/Section";
import { getPage } from "@/lib/api/endpoints";
import { sectionByKey, sectionsWithPrefix } from "@/lib/page-sections";
import { buildMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("about");
  return buildMetadata({
    title: page?.title ?? "About EduGate International",
    description: page?.summary ?? "EduGate International is an education consultancy guiding students from Bangladesh to study in the UK, Australia and Japan.",
    path: "/about",
    seo: page?.seo,
  });
}

export default async function AboutPage() {
  const page = await getPage("about");
  const intro = sectionByKey(page, "intro");
  const vision = sectionByKey(page, "vision");
  const mission = sectionByKey(page, "mission");
  const approach = sectionByKey(page, "approach");
  const leadership = sectionByKey(page, "leadership-note");
  const team = sectionsWithPrefix(page, "team-");
  const timeline = sectionsWithPrefix(page, "timeline-");
  const pillars = [vision, mission, approach].filter((s): s is NonNullable<typeof s> => Boolean(s));

  return (
    <>
      <PageHero
        title={intro?.title ?? page?.title ?? "About EduGate International"}
        description={page?.summary ?? undefined}
        crumbs={[{ name: "Home", href: "/" }, { name: "About", href: "/about" }]}
      />

      {intro?.bodyHtml && (
        <Section>
          <RichText html={intro.bodyHtml} className="max-w-3xl font-display text-2xl leading-10 text-navy-950 [&_p]:text-navy-950" />
        </Section>
      )}

      {pillars.length > 0 && (
        <Section tone="mist" labelledBy="pillars-h">
          <h2 id="pillars-h" className="sr-only">Vision, mission and approach</h2>
          <div className="grid gap-6 lg:grid-cols-3">
            {pillars.map((s, i) => (
              <article key={s.id} className="rounded-3xl border border-slate-200 bg-white p-8 shadow-soft">
                <span aria-hidden className="font-display text-5xl font-light text-gold-500">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-4 text-2xl">{s.title}</h3>
                <RichText html={s.bodyHtml} className="mt-3 text-base leading-7" />
              </article>
            ))}
          </div>
        </Section>
      )}

      {(team.length > 0 || leadership) && (
        <Section labelledBy="team-h">
          <SectionHeading id="team-h" eyebrow="Leadership" title={leadership?.title ?? "Our team"} description={leadership?.bodyHtml ? undefined : undefined} />
          {leadership?.bodyHtml && <RichText html={leadership.bodyHtml} className="mt-4 max-w-2xl" />}
          {team.length > 0 && (
            <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {team.map((m) => (
                <li key={m.id} className="text-center sm:text-left">
                  {m.media ? (
                    <div className="relative mx-auto aspect-square w-full max-w-xs overflow-hidden rounded-3xl bg-navy-100 sm:mx-0">
                      <MediaImage media={m.media} alt={m.title ?? ""} fill sizes="(min-width:1024px) 320px, 80vw" className="object-cover" />
                    </div>
                  ) : null}
                  <h3 className="mt-5 text-2xl">{m.title}</h3>
                  {m.subtitle && <p className="mt-1 font-medium text-gold-700">{m.subtitle}</p>}
                  <RichText html={m.bodyHtml} className="mt-2 text-base leading-7" />
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      {timeline.length > 0 && (
        <Section tone="navy" labelledBy="timeline-h">
          <div className="relative">
            <SectionHeading id="timeline-h" tone="dark" eyebrow="Our journey" title="How we got here" />
            <ol className="mt-12 grid gap-6 md:grid-cols-2">
              {timeline.map((t) => (
                <li key={t.id} className="rounded-2xl border border-white/15 bg-white/[0.06] p-7">
                  {t.subtitle && <p className="text-sm font-semibold uppercase tracking-wider text-gold-400">{t.subtitle}</p>}
                  <h3 className="mt-2 text-2xl text-white">{t.title}</h3>
                  <RichText html={t.bodyHtml} className="mt-2 text-base leading-7 text-navy-100 [&_p]:text-navy-100" />
                </li>
              ))}
            </ol>
          </div>
        </Section>
      )}

      <Section>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl sm:text-4xl">Talk to someone who has been there</h2>
          <p className="mt-3 text-lg text-slate-600">Book a free consultation and tell us where you want to study.</p>
          <div className="mt-7 flex justify-center"><ButtonLink href="/book-consultation" variant="primary" size="lg">Book Free Consultation</ButtonLink></div>
        </div>
      </Section>
    </>
  );
}
