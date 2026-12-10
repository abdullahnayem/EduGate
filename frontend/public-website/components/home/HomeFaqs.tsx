import { FaqList } from "@/components/ui/FaqList";
import { Section, SectionHeading } from "@/components/ui/Section";
import type { Faq } from "@/lib/api/types";

export function HomeFaqs({ faqs }: { faqs: Faq[] }) {
  if (faqs.length === 0) return null;
  const items = [...faqs].sort((a, b) => a.sortOrder - b.sortOrder).slice(0, 8);
  return (
    <Section labelledBy="faq-title">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.7fr]">
        <SectionHeading id="faq-title" eyebrow="Questions" title="Frequently asked questions" description="Straight answers to what students and parents ask us most." />
        <div>
          <FaqList items={items} />
        </div>
      </div>
    </Section>
  );
}
