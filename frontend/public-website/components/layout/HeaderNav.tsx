"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { DESTINATIONS } from "@/lib/constants";
import { buttonStyles } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/universities", label: "Universities" },
  { href: "/services", label: "Services" },
  { href: "/blogs", label: "Blogs" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function HeaderNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [destOpen, setDestOpen] = useState(false);
  const destRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const destId = useId();

  // Close menus on navigation (adjust state during render per React docs).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setMenuOpen(false);
    setDestOpen(false);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDestOpen(false);
        setMenuOpen(false);
      }
    }
    function onClick(e: MouseEvent) {
      if (destRef.current && !destRef.current.contains(e.target as Node)) setDestOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const destActive = DESTINATIONS.some((d) => isActive(pathname, d.href));
  const linkBase = "rounded-full px-3.5 py-2 text-[0.95rem] font-medium text-navy-950 transition hover:bg-navy-50";

  return (
    <>
      <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
        <div ref={destRef} className="relative">
          <button
            type="button"
            aria-expanded={destOpen}
            aria-controls={destId}
            onClick={() => setDestOpen((v) => !v)}
            className={cn(linkBase, "inline-flex items-center gap-1", destActive && "bg-navy-50")}
          >
            Destinations
            <ChevronDown aria-hidden className={cn("h-4 w-4 transition-transform", destOpen && "rotate-180")} />
          </button>
          <div
            id={destId}
            hidden={!destOpen}
            className="absolute left-0 top-full z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-lift"
          >
            {DESTINATIONS.map((d) => (
              <Link
                key={d.href}
                href={d.href}
                aria-current={isActive(pathname, d.href) ? "page" : undefined}
                className="flex items-center justify-between rounded-xl px-3.5 py-3 text-[0.95rem] font-medium text-navy-950 hover:bg-navy-50"
              >
                {d.label}
                <span aria-hidden className="text-gold-600">→</span>
              </Link>
            ))}
          </div>
        </div>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={isActive(pathname, l.href) ? "page" : undefined} className={cn(linkBase, isActive(pathname, l.href) && "bg-navy-50")}>
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="flex items-center gap-2">
        <Link href="/book-consultation" className={buttonStyles({ variant: "gold", size: "sm", className: "hidden sm:inline-flex lg:px-5 lg:py-2.5" })}>
          Book Free Consultation
        </Link>
        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls={menuId}
          onClick={() => setMenuOpen((v) => !v)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-navy-950 hover:bg-navy-50 lg:hidden"
        >
          {menuOpen ? <X aria-hidden className="h-6 w-6" /> : <Menu aria-hidden className="h-6 w-6" />}
        </button>
      </div>

      <div id={menuId} hidden={!menuOpen} className="absolute inset-x-0 top-[4.25rem] z-40 h-[calc(100dvh-4.25rem)] overflow-y-auto bg-white lg:hidden">
        <nav aria-label="Mobile" className="container-page flex flex-col gap-1 py-6">
          <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">Destinations</p>
          {DESTINATIONS.map((d) => (
            <Link key={d.href} href={d.href} className="rounded-xl px-3 py-3 text-lg font-medium text-navy-950 hover:bg-navy-50">
              {d.label}
            </Link>
          ))}
          <div className="my-3 border-t border-slate-200" />
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-xl px-3 py-3 text-lg font-medium text-navy-950 hover:bg-navy-50">
              {l.label}
            </Link>
          ))}
          <Link href="/book-consultation" className={buttonStyles({ variant: "gold", size: "lg", className: "mt-6" })}>
            Book Free Consultation
          </Link>
        </nav>
      </div>
    </>
  );
}
