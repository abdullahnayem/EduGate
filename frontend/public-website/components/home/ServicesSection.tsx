import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Section, SectionHeading } from "@/components/ui/Section";
import type { ServiceItem } from "@/lib/api/types";
import { ServiceIcon } from "@/lib/icons";

export function ServicesSection({ services }: { services: ServiceItem[] }) {
  if (services.length === 0) return null;
  return (
    <Section tone="mist" labelledBy="services-title">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading id="services-title" eyebrow="Our services" title="Support at every step" description="From choosing a course to preparing to fly, we help you understand each stage clearly." />
        <Link href="/services" className="inline-flex items-center gap-2 font-semibold text-navy-800 underline decoration-gold-500 decoration-2 underline-offset-4">
          All services <ArrowRight aria-hidden className="h-4 w-4" />
        </Link>
      </div>
      <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => {
          return (
            <li key={s.id}>
              <Link href={`/services/${s.slug}`} className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-7 shadow-soft transition hover:-translate-y-0.5 hover:border-navy-300 hover:shadow-lift">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gold-100 text-navy-900">
                  <ServiceIcon name={s.icon} className="h-6 w-6" />
                </span>
                <h3 className="mt-5 text-2xl">{s.title}</h3>
                {s.summary && <p className="mt-2 leading-7 text-slate-600">{s.summary}</p>}
                {s.offerings.length > 0 && (
                  <ul className="mt-4 space-y-1.5 text-sm text-slate-700">
                    {s.offerings.slice(0, 4).map((o) => (
                      <li key={o} className="flex gap-2">
                        <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-gold-700" />
                        {o}
                      </li>
                    ))}
                  </ul>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
