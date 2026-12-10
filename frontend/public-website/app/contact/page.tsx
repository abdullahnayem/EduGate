import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Clock, Mail, MapPin, MessageCircle, Phone, type LucideIcon } from "lucide-react";
import { ContactForm } from "@/components/forms/ContactForm";
import { PageHero } from "@/components/ui/PageHero";
import { getCompany } from "@/lib/data";
import { buildMetadata, telHref, whatsAppHref } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildMetadata({
  title: "Contact us",
  description: "Get in touch with EduGate International: phone, WhatsApp, email and office address, or send us a message.",
  path: "/contact",
});

export default async function ContactPage() {
  const c = await getCompany();
  const link = "font-medium text-navy-800 underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-navy-950";
  type Row = { icon: LucideIcon; label: string; node: ReactNode };
  const rows = ([
    c.phoneBd && { icon: Phone, label: "Phone (Bangladesh)", node: <a href={telHref(c.phoneBd)} className={link}>{c.phoneBd}</a> },
    c.phoneUk && { icon: Phone, label: "Phone (United Kingdom)", node: <a href={telHref(c.phoneUk)} className={link}>{c.phoneUk}</a> },
    c.whatsApp && { icon: MessageCircle, label: "WhatsApp", node: <a href={whatsAppHref(c.whatsApp)} target="_blank" rel="noopener noreferrer" className={link}>Chat on WhatsApp</a> },
    c.email && { icon: Mail, label: "Email", node: <a href={`mailto:${c.email}`} className={`${link} break-all`}>{c.email}</a> },
    c.addressUk && { icon: MapPin, label: "Office (United Kingdom)", node: <span>{c.addressUk}</span> },
    c.addressBd && { icon: MapPin, label: "Office (Bangladesh)", node: <span>{c.addressBd}</span> },
    c.addressJp && { icon: MapPin, label: "Office (Japan)", node: <span>{c.addressJp}</span> },
    c.hours && { icon: Clock, label: "Opening hours", node: <span>{c.hours}</span> },
  ] as (Row | null | "")[]).filter((r): r is Row => typeof r === "object" && r !== null);

  return (
    <>
      <PageHero
        title="Contact us"
        description="Questions about studying abroad? Send us a message or reach us directly."
        crumbs={[{ name: "Home", href: "/" }, { name: "Contact", href: "/contact" }]}
      />
      <section className="container-page grid gap-12 py-14 lg:grid-cols-[1fr_1.3fr] lg:py-20" aria-label="Contact">
        <div>
          <h2 className="text-3xl">Reach us directly</h2>
          {rows.length > 0 ? (
            <ul className="mt-8 space-y-6">
              {rows.map((r) => (
                <li key={r.label} className="flex gap-4">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                    <r.icon aria-hidden className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold uppercase tracking-wider text-slate-500">{r.label}</p>
                    <p className="mt-0.5 text-lg text-navy-950">{r.node}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-slate-600">Contact details are being updated. Please use the form to reach us.</p>
          )}
          {c.social.length > 0 && (
            <ul className="mt-8 flex flex-wrap gap-3">
              {c.social.map((s) => (
                <li key={s.label}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-navy-900/20 px-4 py-2 text-sm font-semibold text-navy-900 hover:border-navy-900 hover:bg-navy-50">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-9">
          <h2 className="text-3xl">Send us a message</h2>
          <p className="mt-2 text-slate-600">We will review your message and reply using the details you provide.</p>
          <div className="mt-7"><ContactForm /></div>
        </div>
      </section>
    </>
  );
}
