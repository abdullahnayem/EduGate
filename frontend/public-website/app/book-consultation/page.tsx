import type { Metadata } from "next";
import { CalendarCheck, MessageSquareText, UserRoundCheck } from "lucide-react";
import { ConsultationForm } from "@/components/forms/EnquiryForm";
import { PageHero } from "@/components/ui/PageHero";
import { getUniversityById } from "@/lib/api/endpoints";
import { normalizeCountry } from "@/lib/constants";
import { safe } from "@/lib/safe";
import { buildMetadata } from "@/lib/seo";
import { firstParam } from "@/lib/utils";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const metadata: Metadata = buildMetadata({
  title: "Book a free consultation",
  description: "Book a free study-abroad consultation with EduGate International for the UK, Australia or Japan. Online, by phone or in person.",
  path: "/book-consultation",
});

export default async function BookConsultationPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const country = normalizeCountry(firstParam(sp.country));
  const idRaw = firstParam(sp.universityId);
  const id = idRaw && /^\d{1,9}$/.test(idRaw) ? Number(idRaw) : undefined;
  const uni = id ? await safe(getUniversityById(id), null) : null;

  const steps = [
    { icon: MessageSquareText, title: "Tell us about you", text: "Share your goals, level of study and preferred country." },
    { icon: UserRoundCheck, title: "We review your request", text: "A counsellor looks at your details and contacts you." },
    { icon: CalendarCheck, title: "Talk it through", text: "Discuss your options. The consultation is free and carries no obligation." },
  ];

  return (
    <>
      <PageHero
        title="Book a free consultation"
        description="Tell us where you would like to study and how you would like to talk. A counsellor will review your request."
        crumbs={[{ name: "Home", href: "/" }, { name: "Book Free Consultation", href: "/book-consultation" }]}
      />
      <section className="container-page grid gap-12 py-14 lg:grid-cols-[1.5fr_1fr] lg:py-20" aria-label="Consultation request">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-9">
          <ConsultationForm
            id="consultation-form"
            defaultCountry={country ?? (uni && (uni.country === "UK" || uni.country === "Australia" || uni.country === "Japan") ? uni.country : undefined)}
            universityId={uni?.id}
            universityName={uni?.name}
          />
        </div>
        <aside>
          <h2 className="text-2xl">What happens next</h2>
          <ol className="mt-6 space-y-6">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-100 text-navy-900">
                  <s.icon aria-hidden className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-lg"><span className="sr-only">Step {i + 1}: </span>{s.title}</h3>
                  <p className="mt-1 leading-7 text-slate-600">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-8 rounded-xl bg-mist p-5 text-sm leading-6 text-slate-600">
            A consultation helps you understand your options. It does not guarantee admission, a scholarship or a visa; those decisions are made by institutions and governments.
          </p>
        </aside>
      </section>
    </>
  );
}
