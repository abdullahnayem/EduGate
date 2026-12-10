import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";

/** Compact navy header used by inner pages. */
export function PageHero({ title, description, crumbs, eyebrow, children }: { title: string; description?: string; crumbs: Crumb[]; eyebrow?: string; children?: ReactNode }) {
  return (
    <header className="on-dark relative overflow-hidden bg-navy-950 text-white">
      <div aria-hidden className="hero-grid absolute inset-0" />
      <div aria-hidden className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold-500/20 blur-3xl" />
      <div className="container-page relative py-12 sm:py-16 lg:py-20">
        <Breadcrumbs items={crumbs} tone="dark" />
        {eyebrow && <p className="eyebrow eyebrow-light mt-8">{eyebrow}</p>}
        <h1 className="mt-4 max-w-4xl text-4xl leading-[1.08] text-white sm:text-5xl lg:text-6xl">{title}</h1>
        {description && <p className="mt-5 max-w-2xl text-lg leading-8 text-navy-100">{description}</p>}
        {children}
      </div>
    </header>
  );
}
