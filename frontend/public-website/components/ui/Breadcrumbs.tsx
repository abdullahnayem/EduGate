import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { SITE_URL } from "@/lib/env";
import { JsonLd } from "./JsonLd";
import { cn } from "@/lib/utils";

export interface Crumb {
  name: string;
  href: string;
}

export function breadcrumbJsonLd(items: Crumb[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: `${SITE_URL}${c.href}`,
    })),
  };
}

/** Visible breadcrumb trail + BreadcrumbList JSON-LD. `items` must include Home first. */
export function Breadcrumbs({ items, tone = "light", className }: { items: Crumb[]; tone?: "light" | "dark"; className?: string }) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(items)} />
      <nav aria-label="Breadcrumb" className={className}>
        <ol className={cn("flex flex-wrap items-center gap-1.5 text-sm", tone === "dark" ? "text-navy-200" : "text-slate-600")}>
          {items.map((c, i) => {
            const last = i === items.length - 1;
            return (
              <li key={c.href} className="flex items-center gap-1.5">
                {last ? (
                  <span aria-current="page" className={cn("font-medium", tone === "dark" ? "text-white" : "text-navy-950")}>
                    {c.name}
                  </span>
                ) : (
                  <Link href={c.href} className="underline-offset-4 hover:underline">
                    {c.name}
                  </Link>
                )}
                {!last && <ChevronRight aria-hidden className="h-3.5 w-3.5 opacity-60" />}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
