import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getCompany } from "@/lib/data";
import { DESTINATIONS } from "@/lib/constants";
import { telHref, whatsAppHref } from "@/lib/seo";
import { Logo } from "./Logo";

export async function Footer() {
  const c = await getCompany();
  const year = new Date().getFullYear();
  const linkCls = "text-navy-100 underline-offset-4 transition hover:text-white hover:underline";
  return (
    <footer className="on-dark bg-navy-950 text-navy-100">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
        <div>
          <Logo logo={c.logo} name={c.name} onDark />
          {c.footerAbout && <p className="mt-5 max-w-sm leading-7">{c.footerAbout}</p>}
          {c.social.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-3">
              {c.social.map((s) => (
                <li key={s.label}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-white transition hover:border-gold-400 hover:text-gold-400">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-label="Destinations">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-[0.16em] text-gold-400">Destinations</h2>
          <ul className="mt-5 space-y-3">
            {DESTINATIONS.map((d) => (
              <li key={d.href}>
                <Link href={d.href} className={linkCls}>{d.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Explore">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-[0.16em] text-gold-400">Explore</h2>
          <ul className="mt-5 space-y-3">
            <li><Link href="/universities" className={linkCls}>Universities</Link></li>
            <li><Link href="/services" className={linkCls}>Services</Link></li>
            <li><Link href="/blogs" className={linkCls}>Blogs</Link></li>
            <li><Link href="/about" className={linkCls}>About</Link></li>
            <li><Link href="/contact" className={linkCls}>Contact</Link></li>
            <li><Link href="/book-consultation" className={linkCls}>Book Free Consultation</Link></li>
            <li><Link href="/policy-and-conditions" className={linkCls}>Policy and Conditions</Link></li>
          </ul>
        </nav>

        <div>
          <h2 className="font-sans text-sm font-semibold uppercase tracking-[0.16em] text-gold-400">Contact</h2>
          <ul className="mt-5 space-y-4 text-[0.95rem]">
            {c.phoneBd && (
              <li className="flex gap-3">
                <Phone aria-hidden className="mt-1 h-4 w-4 shrink-0 text-gold-400" />
                <span><span className="block text-xs uppercase tracking-wider text-navy-300">Bangladesh</span><a href={telHref(c.phoneBd)} className={linkCls}>{c.phoneBd}</a></span>
              </li>
            )}
            {c.phoneUk && (
              <li className="flex gap-3">
                <Phone aria-hidden className="mt-1 h-4 w-4 shrink-0 text-gold-400" />
                <span><span className="block text-xs uppercase tracking-wider text-navy-300">United Kingdom</span><a href={telHref(c.phoneUk)} className={linkCls}>{c.phoneUk}</a></span>
              </li>
            )}
            {c.whatsApp && (
              <li className="flex gap-3">
                <MessageCircle aria-hidden className="mt-1 h-4 w-4 shrink-0 text-gold-400" />
                <a href={whatsAppHref(c.whatsApp)} target="_blank" rel="noopener noreferrer" className={linkCls}>WhatsApp us</a>
              </li>
            )}
            {c.email && (
              <li className="flex gap-3">
                <Mail aria-hidden className="mt-1 h-4 w-4 shrink-0 text-gold-400" />
                <a href={`mailto:${c.email}`} className={`${linkCls} break-all`}>{c.email}</a>
              </li>
            )}
            {c.addressUk && (
              <li className="flex gap-3">
                <MapPin aria-hidden className="mt-1 h-4 w-4 shrink-0 text-gold-400" />
                <span>{c.addressUk}</span>
              </li>
            )}
            {c.hours && (
              <li className="flex gap-3">
                <Clock aria-hidden className="mt-1 h-4 w-4 shrink-0 text-gold-400" />
                <span>{c.hours}</span>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-sm text-navy-300 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {c.copyright ?? `${c.name}. All rights reserved.`}</p>
          <p>Information on this site is for guidance only. Always confirm with the official source.</p>
        </div>
      </div>
    </footer>
  );
}
