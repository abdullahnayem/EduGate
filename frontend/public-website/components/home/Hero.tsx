import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import type { DestinationCardData } from "@/lib/destinations";

const MONOGRAM: Record<string, string> = { UK: "UK", Australia: "AU", Japan: "JP" };

export const HERO_TITLE = "Your Global Education Journey Starts Here";

export function Hero({ title, subtitle, cards }: { title: string; subtitle: string | null; cards: DestinationCardData[] }) {
  return (
    <section aria-labelledby="hero-title" className="on-dark relative isolate overflow-hidden bg-navy-950 text-white">
      <div aria-hidden className="hero-grid absolute inset-0 -z-10" />
      <div aria-hidden className="absolute -right-32 -top-32 -z-10 h-[34rem] w-[34rem] rounded-full bg-gold-500/20 blur-3xl" />
      <div aria-hidden className="absolute -bottom-40 -left-24 -z-10 h-[28rem] w-[28rem] rounded-full bg-navy-500/30 blur-3xl" />

      <div className="container-page pb-16 pt-14 sm:pb-20 sm:pt-20 lg:pb-28 lg:pt-28">
        <p className="eyebrow eyebrow-light animate-fade-up">Study abroad guidance for Bangladeshi students</p>
        <h1 id="hero-title" className="animate-fade-up delay-1 mt-5 max-w-4xl text-[2.6rem] leading-[1.04] text-white sm:text-6xl lg:text-7xl">
          {title}
        </h1>
        {subtitle && <p className="animate-fade-up delay-2 mt-6 max-w-2xl text-lg leading-8 text-navy-100 sm:text-xl">{subtitle}</p>}
        <div className="animate-fade-up delay-3 mt-9 flex flex-wrap gap-3">
          <ButtonLink href="/book-consultation" variant="gold" size="lg">
            Book Free Consultation <ArrowRight aria-hidden className="h-5 w-5" />
          </ButtonLink>
          <ButtonLink href="/universities" variant="outline-light" size="lg">
            Explore universities
          </ButtonLink>
        </div>

        <ul className="mt-14 grid gap-4 sm:mt-20 md:grid-cols-3">
          {cards.map((d, i) => (
            <li key={d.slug} className="animate-fade-up" style={{ animationDelay: `${0.3 + i * 0.1}s` }}>
              <Link
                href={d.href}
                className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-white/15 bg-white/[0.06] p-6 backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-gold-400/70 hover:bg-white/[0.1] sm:p-7"
              >
                <span aria-hidden className="font-display text-6xl font-light leading-none text-gold-400/90 transition group-hover:text-gold-400">
                  {MONOGRAM[d.country]}
                </span>
                <h2 className="mt-6 font-display text-2xl text-white">{d.label}</h2>
                {d.tagline && <p className="mt-2 text-[0.95rem] leading-6 text-navy-100">{d.tagline}</p>}
                <span className="mt-6 inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-gold-400">
                  Read the guide
                  <ArrowUpRight aria-hidden className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
