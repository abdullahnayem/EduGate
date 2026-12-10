import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { DESTINATIONS } from "@/lib/constants";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <section className="container-page py-24 sm:py-32">
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-4 max-w-2xl text-5xl leading-[1.05] sm:text-6xl">We couldn&rsquo;t find that page.</h1>
      <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">
        The link may be old, or the page may have moved. Try one of these instead.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/" variant="primary">Back to home</ButtonLink>
        <ButtonLink href="/universities" variant="outline">Browse universities</ButtonLink>
        <ButtonLink href="/contact" variant="outline">Contact us</ButtonLink>
      </div>
      <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-navy-800">
        {DESTINATIONS.map((d) => (
          <li key={d.href}>
            <Link href={d.href} className="font-medium underline decoration-gold-500 decoration-2 underline-offset-4">{d.label}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
