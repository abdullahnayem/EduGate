import { RichText } from "@/components/ui/RichText";
import { Section, SectionHeading } from "@/components/ui/Section";
import type { PageSection } from "@/lib/api/types";

interface Step {
  title: string;
  body: string | null;
  html: string | null;
}

// Generic process copy (no promises). Used only if the CMS home page has no "how-*" steps.
const FALLBACK: Step[] = [
  { title: "Counselling", body: "Talk through your goals, budget and background with a counsellor.", html: null },
  { title: "Shortlist", body: "Compare courses and institutions that fit your profile.", html: null },
  { title: "Application", body: "Prepare and submit your applications with careful document checks.", html: null },
  { title: "Visa / COE guidance", body: "Understand the official visa or Certificate of Eligibility steps.", html: null },
  { title: "Pre-departure", body: "Get ready for travel, accommodation and your first weeks abroad.", html: null },
];

export function HowItWorks({ steps }: { steps: PageSection[] }) {
  const items: Step[] = steps.length >= 3 ? steps.map((s) => ({ title: s.title ?? "", body: null, html: s.bodyHtml })) : FALLBACK;
  return (
    <Section tone="navy" labelledBy="how-title">
      <div aria-hidden className="hero-grid absolute inset-0 opacity-60" />
      <div className="relative">
        <SectionHeading id="how-title" tone="dark" eyebrow="How it works" title="A clear path in five steps" description="Every journey is different, and decisions about admission and visas are made by institutions and governments, not by us." />
        <ol className="mt-14 grid gap-5 md:grid-cols-5">
          {items.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border border-white/15 bg-white/[0.06] p-6">
              <span aria-hidden className="font-display text-5xl font-light leading-none text-gold-400">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-5 text-xl leading-snug text-white">{s.title}</h3>
              {s.body && <p className="mt-2 text-[0.95rem] leading-6 text-navy-100">{s.body}</p>}
              <RichText html={s.html} className="mt-2 text-[0.95rem] leading-6 text-navy-100 [&_p]:text-navy-100 [&_strong]:text-white" />
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
