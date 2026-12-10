import { Section, SectionHeading } from "@/components/ui/Section";
import type { PublicStatistic } from "@/lib/api/types";

export function Statistics({ items }: { items: PublicStatistic[] }) {
  if (items.length === 0) return null;
  return (
    <Section tone="mist" labelledBy="stats-title">
      <SectionHeading id="stats-title" eyebrow="Verified statistics" title="EduGate in numbers" align="center" />
      <dl className="mt-12 flex flex-wrap justify-center gap-5">
        {items.map((s) => (
          <div key={s.id} className="flex w-full flex-col-reverse rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-soft sm:w-72">
            <div>
              <dt className="mt-2 font-semibold text-navy-950">{s.label}</dt>
              {s.description && <dd className="mt-1 text-sm leading-6 text-slate-600">{s.description}</dd>}
            </div>
            <dd className="font-display text-5xl font-semibold text-navy-900">{s.value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
