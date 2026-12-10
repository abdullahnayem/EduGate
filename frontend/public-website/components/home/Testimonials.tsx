import { Quote } from "lucide-react";
import { MediaImage } from "@/components/ui/MediaImage";
import { Section, SectionHeading } from "@/components/ui/Section";
import type { PublicTestimonial } from "@/lib/api/types";
import { countryLabel } from "@/lib/constants";

export function Testimonials({ items }: { items: PublicTestimonial[] }) {
  if (items.length === 0) return null;
  return (
    <Section labelledBy="stories-title">
      <SectionHeading id="stories-title" eyebrow="Student stories" title="In their own words" />
      <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {items.map((t) => (
          <li key={t.id}>
            <figure className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-soft">
              <Quote aria-hidden className="h-8 w-8 text-gold-500" />
              <blockquote className="mt-4 flex-1 leading-8 text-slate-700">{t.feedback}</blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                {t.image && <MediaImage media={t.image} alt="" sizes="48px" className="h-12 w-12 rounded-full object-cover" />}
                <span>
                  <span className="block font-semibold text-navy-950">{t.studentName}</span>
                  <span className="block text-sm text-slate-600">{[t.universityName, t.country ? countryLabel(t.country) : null].filter(Boolean).join(" · ")}</span>
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  );
}
