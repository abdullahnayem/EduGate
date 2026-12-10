import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { JsonLd } from "./JsonLd";
import { RichText } from "./RichText";
import { stripHtml } from "@/lib/utils";

export interface FaqEntry {
  id: number | string;
  question: string;
  answerHtml: string;
}

/** Native <details> accordion (works without JS) + FAQPage JSON-LD built from the same API data. */
export function FaqList({ items, heading }: { items: FaqEntry[]; heading?: ReactNode }) {
  if (items.length === 0) return null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: stripHtml(f.answerHtml, 4000) },
    })),
  };
  return (
    <>
      <JsonLd data={jsonLd} />
      {heading}
      <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft">
        {items.map((f) => (
          <details key={f.id} className="group">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 px-5 py-5 text-left text-lg font-semibold text-navy-950 marker:hidden hover:bg-navy-50/60 sm:px-7 [&::-webkit-details-marker]:hidden">
              <span>{f.question}</span>
              <Plus aria-hidden className="mt-1 h-5 w-5 shrink-0 text-gold-700 transition-transform duration-200 group-open:rotate-45" />
            </summary>
            <div className="px-5 pb-6 sm:px-7">
              <RichText html={f.answerHtml} demoteHeadings={2} className="text-base leading-7" />
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
