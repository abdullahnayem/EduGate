import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { ButtonLink } from "@/components/ui/Button";
import { getServices } from "@/lib/api/endpoints";
import { ServiceIcon } from "@/lib/icons";
import { buildMetadata } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildMetadata({
  title: "Services: counselling, admissions, visa guidance and more",
  description: "How EduGate International supports Bangladeshi students: counselling, test preparation, admissions, visa guidance, scholarships and pre-departure help.",
  path: "/services",
});

export default async function ServicesPage() {
  const services = await getServices();
  return (
    <>
      <PageHero
        title="Services"
        description="Support from your first question to your first week abroad. We guide and prepare; admission and visa decisions always rest with institutions and governments."
        crumbs={[{ name: "Home", href: "/" }, { name: "Services", href: "/services" }]}
      />
      <section className="container-page py-14 lg:py-20" aria-label="Our services">
        {services.length === 0 ? (
          <p className="text-slate-600">Our services list is being updated. Please contact us to learn how we can help.</p>
        ) : (
          <ul className="grid gap-6 md:grid-cols-2">
            {services.map((s) => {
              return (
                <li key={s.id} className="flex flex-col rounded-3xl border border-slate-200 bg-white p-8 shadow-soft">
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-gold-400">
                    <ServiceIcon name={s.icon} className="h-7 w-7" />
                  </span>
                  <h2 className="mt-5 text-3xl">
                    <Link href={`/services/${s.slug}`} className="hover:text-navy-700">{s.title}</Link>
                  </h2>
                  {s.summary && <p className="mt-3 text-lg leading-8 text-slate-600">{s.summary}</p>}
                  {s.offerings.length > 0 && (
                    <ul className="mt-5 grid gap-2 text-slate-700 sm:grid-cols-2">
                      {s.offerings.map((o) => (
                        <li key={o} className="flex gap-2">
                          <Check aria-hidden className="mt-1 h-4 w-4 shrink-0 text-gold-700" />
                          {o}
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link href={`/services/${s.slug}`} className="mt-auto pt-6 font-semibold text-navy-800 underline decoration-gold-500 decoration-2 underline-offset-4">
                    Learn more about {s.title.toLowerCase()}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-14 rounded-3xl bg-mist p-8 text-center sm:p-12">
          <h2 className="text-3xl">Not sure where to start?</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-600">Book a free consultation and we will help you work out the next step.</p>
          <div className="mt-6 flex justify-center"><ButtonLink href="/book-consultation" variant="primary" size="lg">Book Free Consultation</ButtonLink></div>
        </div>
      </section>
    </>
  );
}
