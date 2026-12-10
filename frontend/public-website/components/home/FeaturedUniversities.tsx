import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Section, SectionHeading } from "@/components/ui/Section";
import { UniversityCard } from "@/components/universities/UniversityCard";
import type { UniversityListItem } from "@/lib/api/types";

export function FeaturedUniversities({ items }: { items: UniversityListItem[] }) {
  if (items.length === 0) return null;
  return (
    <Section labelledBy="featured-title">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading id="featured-title" eyebrow="Featured universities" title="Institutions you can explore with us" description="Listings are provided for guidance. Entry requirements, fees and availability are set by each institution." />
        <Link href="/universities" className="inline-flex items-center gap-2 font-semibold text-navy-800 underline decoration-gold-500 decoration-2 underline-offset-4">
          Browse all <ArrowRight aria-hidden className="h-4 w-4" />
        </Link>
      </div>
      <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((u) => (
          <li key={u.id}>
            <UniversityCard u={u} />
          </li>
        ))}
      </ul>
    </Section>
  );
}
