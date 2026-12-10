import type { ReactNode } from "react";

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-navy-950 p-4">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-gold-500/15 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-24 h-[28rem] w-[28rem] rounded-full bg-navy-600/30 blur-3xl" />
      <main className="relative w-full max-w-[26rem]">
        <div className="mb-6 flex items-center justify-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500 text-lg font-extrabold text-navy-950" aria-hidden="true">E</span>
          <span className="leading-tight">
            <span className="block text-lg font-bold tracking-tight text-white">EduGate International</span>
            <span className="block text-[11px] font-medium uppercase tracking-[0.16em] text-gold-400">Admin dashboard</span>
          </span>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
          <h1 className="text-xl font-bold text-navy-900">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
          <div className="mt-5">{children}</div>
        </div>
        <p className="mt-4 text-center text-xs text-navy-200/70">Authorised staff only. Activity is logged.</p>
      </main>
    </div>
  );
}
