"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { LogOut, Menu, ShieldAlert, X } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Badge, PageSkeleton } from "@/components/ui/data";
import { cn } from "@/components/ui/cn";
import { NAV, permissionForPath } from "@/lib/nav";
import { useToast } from "@/components/ui/toast";

function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-md px-1 py-0.5" aria-label="EduGate admin home">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-500 text-[15px] font-extrabold text-navy-950" aria-hidden="true">E</span>
      <span className="leading-tight">
        <span className="block text-[15px] font-bold tracking-tight text-white">EduGate</span>
        <span className="block text-[10px] font-medium uppercase tracking-[0.14em] text-gold-400">Admin</span>
      </span>
    </Link>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { can } = useAuth();
  return (
    <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4">
      {NAV.map((group) => {
        const items = group.items.filter((i) => can(i.perm));
        if (items.length === 0) return null;
        return (
          <div key={group.label} className="mt-4 first:mt-1">
            <p className="px-2 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-navy-200/60">{group.label}</p>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link href={item.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
                      className={cn("flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13.5px] font-medium transition-colors",
                        active ? "bg-white/12 text-white ring-1 ring-inset ring-white/10" : "text-navy-100/80 hover:bg-white/8 hover:text-white")}>
                      <Icon className={cn("h-4 w-4 shrink-0", active ? "text-gold-400" : "text-navy-200/70")} aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function FullScreenMessage({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh items-center justify-center bg-mist p-6">{children}</div>;
}

export function AccessDenied() {
  const { user } = useAuth();
  return (
    <div role="alert" className="mx-auto mt-16 max-w-md rounded-xl border border-amber-300 bg-amber-50 p-8 text-center">
      <ShieldAlert className="mx-auto h-8 w-8 text-amber-700" aria-hidden="true" />
      <h1 className="mt-3 text-lg font-bold text-amber-950">You do not have access to this section</h1>
      <p className="mt-1 text-sm text-amber-900">Your role ({user?.roles.join(", ") || "none"}) cannot use this area. Ask a SuperAdmin if you need it.</p>
      <Link href="/" className="mt-4 inline-block text-sm font-semibold text-navy-800 underline">Back to dashboard</Link>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const { status, user, logout, retry, can, problem } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const signingOut = useRef(false);

  useEffect(() => {
    if (status === "anonymous") {
      const next = !signingOut.current && pathname && pathname !== "/" ? `?next=${encodeURIComponent(pathname + window.location.search)}` : "";
      router.replace(`/login${next}`);
    }
  }, [status, pathname, router]);

  if (status === "unreachable") {
    return (
      <FullScreenMessage>
        <div role="alert" className="max-w-sm rounded-xl border border-navy-100 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-bold text-navy-900">Could not restore your session</h1>
          <p className="mt-1 text-sm text-slate-600">{problem ?? "The EduGate API did not respond. Check your connection and try again."}</p>
          <Button className="mt-4" onClick={retry}>Try again</Button>
        </div>
      </FullScreenMessage>
    );
  }
  if (status !== "authenticated" || !user) {
    return <FullScreenMessage><div className="w-full max-w-sm"><PageSkeleton /></div></FullScreenMessage>;
  }

  const allowed = can(permissionForPath(pathname));
  const signOut = async () => {
    signingOut.current = true;
    await logout();
    toast.info("You have been signed out.");
    router.replace("/login");
  };

  return (
    <div className="flex h-dvh overflow-hidden">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-md focus:bg-gold-500 focus:px-3 focus:py-2 focus:font-semibold focus:text-navy-950">Skip to content</a>

      <aside className="hidden w-60 shrink-0 flex-col bg-navy-950 lg:flex">
        <div className="px-4 py-4"><Wordmark /></div>
        <SidebarNav />
        <p className="border-t border-white/10 px-4 py-3 text-[11px] leading-snug text-navy-200/60">Internal tool. Not indexed by search engines.</p>
      </aside>

      <Dialog open={mobileOpen} onClose={() => setMobileOpen(false)} title="Navigation" variant="drawer" side="left" size="sm" bare panelClassName="!max-w-[17rem] bg-navy-950">
        <div className="flex items-center justify-between px-4 py-4">
          <Wordmark />
          <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="rounded-md p-1.5 text-navy-100 hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        <SidebarNav onNavigate={() => setMobileOpen(false)} />
      </Dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-navy-100 bg-white px-4 sm:px-6">
          <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open menu" className="-ml-1.5 rounded-md p-2 text-navy-900 hover:bg-navy-50 lg:hidden"><Menu className="h-5 w-5" /></button>
          <span className="text-sm font-semibold text-navy-900 lg:hidden">EduGate Admin</span>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-[13px] font-semibold leading-tight text-navy-900">{user.fullName}</p>
              <p className="text-[11px] leading-tight text-slate-500">{user.email}</p>
            </div>
            <div className="hidden gap-1 md:flex">{user.roles.map((r) => <Badge key={r} tone="gold">{r}</Badge>)}</div>
            <Button variant="secondary" size="sm" onClick={signOut}><LogOut className="h-3.5 w-3.5" aria-hidden="true" />Sign out</Button>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto p-4 outline-none sm:p-6">
          <div className="mx-auto max-w-[88rem]">
            {allowed ? <Suspense fallback={<PageSkeleton />}>{children}</Suspense> : <AccessDenied />}
          </div>
        </main>
      </div>
    </div>
  );
}
