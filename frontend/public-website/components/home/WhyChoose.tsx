import { Compass, HeartHandshake, MapPinned, Users } from "lucide-react";
import { RichText } from "@/components/ui/RichText";
import { Section, SectionHeading } from "@/components/ui/Section";
import type { PageSection } from "@/lib/api/types";

const ICONS = [Users, MapPinned, HeartHandshake, Compass];

export function WhyChoose({ reasons, vision, mission }: { reasons: PageSection[]; vision?: PageSection; mission?: PageSection }) {
  if (reasons.length === 0 && !vision && !mission) return null;
  return (
    <Section labelledBy="why-title">
      <SectionHeading id="why-title" eyebrow="Why choose EduGate" title="Guidance from people who have walked the path" description="Practical, honest support from first conversation to first day on campus." />
      {reasons.length > 0 && (
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {reasons.map((r, i) => {
            const Icon = ICONS[i % ICONS.length] ?? Users;
            return (
              <li key={r.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                  <Icon aria-hidden className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-xl leading-snug">{r.title}</h3>
                <RichText html={r.bodyHtml} className="mt-3 text-[0.95rem] leading-7" />
              </li>
            );
          })}
        </ul>
      )}
      {(vision || mission) && (
        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {[vision, mission].map(
            (s) =>
              s && (
                <figure key={s.id} className="on-dark relative overflow-hidden rounded-3xl bg-navy-900 p-8 text-white sm:p-10">
                  <figcaption className="eyebrow eyebrow-light">{s.title}</figcaption>
                  <RichText html={s.bodyHtml} className="mt-4 font-display text-xl leading-9 text-white [&_p]:text-white [&_strong]:text-white sm:text-2xl sm:leading-10" />
                </figure>
              ),
          )}
        </div>
      )}
    </Section>
  );
}
