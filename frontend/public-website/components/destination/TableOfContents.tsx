"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export interface TocItem {
  id: string;
  title: string;
}

/** Sticky in-page table of contents with scroll-spy. Falls back to plain anchor links without JS. */
export function TableOfContents({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => e !== null);
    if (els.length === 0) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const first = visible[0];
        if (first) setActive(first.target.id);
      },
      { rootMargin: "-100px 0px -65% 0px", threshold: 0 },
    );
    els.forEach((e) => obs.observe(e));
    return () => obs.disconnect();
  }, [items]);

  const list = (
    <ol className="space-y-0.5 text-sm">
      {items.map((i) => (
        <li key={i.id}>
          <a
            href={`#${i.id}`}
            aria-current={active === i.id ? "location" : undefined}
            className={cn(
              "block rounded-lg border-l-2 py-1.5 pl-3 pr-2 leading-5 transition",
              active === i.id ? "border-gold-500 bg-gold-50 font-semibold text-navy-950" : "border-transparent text-slate-600 hover:border-navy-300 hover:text-navy-950",
            )}
          >
            {i.title}
          </a>
        </li>
      ))}
    </ol>
  );

  return (
    <>
      <details className="rounded-2xl border border-slate-200 bg-white lg:hidden">
        <summary className="cursor-pointer px-5 py-4 font-semibold text-navy-950">On this page</summary>
        <nav aria-label="On this page" className="max-h-80 overflow-y-auto px-3 pb-4">{list}</nav>
      </details>
      <nav aria-label="On this page" className="hidden max-h-[calc(100vh-9rem)] overflow-y-auto pr-2 lg:block">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">On this page</p>
        {list}
      </nav>
    </>
  );
}
