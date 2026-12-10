"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { ChevronLeft, ChevronRight, Inbox, Lock, RefreshCw, Search, TriangleAlert, X } from "lucide-react";
import { ApiError, errorMessage } from "@/lib/api";
import type { PageMeta } from "@/lib/types";
import { Button } from "./button";
import { cn } from "./cn";

/* ---------- Badge ---------- */
export type Tone = "gray" | "navy" | "gold" | "green" | "red" | "blue" | "amber";
const toneClass: Record<Tone, string> = {
  gray: "bg-slate-100 text-slate-700 ring-slate-200",
  navy: "bg-navy-100 text-navy-900 ring-navy-200",
  gold: "bg-gold-100 text-[#7a5200] ring-gold-400/50",
  green: "bg-green-100 text-green-800 ring-green-200",
  red: "bg-red-100 text-red-800 ring-red-200",
  blue: "bg-sky-100 text-sky-800 ring-sky-200",
  amber: "bg-amber-100 text-amber-900 ring-amber-200",
};
export function Badge({ tone = "gray", children, className, title }: { tone?: Tone; children: ReactNode; className?: string; title?: string }) {
  return <span title={title} className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", toneClass[tone], className)}>{children}</span>;
}

const STATUS_TONES: Record<string, Tone> = {
  Draft: "gray", Published: "green", Archived: "amber",
  Pending: "amber", Approved: "green", Rejected: "red",
  New: "blue", Contacted: "navy", FollowUpRequired: "amber", Qualified: "navy", ApplicationStarted: "gold", Converted: "green", Closed: "gray",
  Requested: "blue", Confirmed: "green", Rescheduled: "amber", Completed: "green", Cancelled: "red", NoShow: "red",
  Read: "gray", Replied: "green",
};
export function humanize(v: string): string {
  return v.replace(/([a-z])([A-Z])/g, "$1 $2").replace("Follow Up", "Follow-up").replace("No Show", "No-show");
}
export function StatusBadge({ status }: { status: string }) {
  return <Badge tone={STATUS_TONES[status] ?? "gray"}>{humanize(status)}</Badge>;
}

/* ---------- Skeleton / Spinner ---------- */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("eg-skeleton", className ?? "h-4")} />;
}

export function PageSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-label="Loading" className="space-y-4">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <Skeleton className="h-64 w-full" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/* ---------- Empty / error states ---------- */
export function EmptyState({ title, description, action, icon }: { title: string; description?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-navy-50 text-navy-700">{icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}</div>
      <p className="text-sm font-semibold text-navy-900">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, compact }: { error: unknown; onRetry?: () => void; compact?: boolean }) {
  const forbidden = error instanceof ApiError && error.status === 403;
  return (
    <div role="alert" className={cn("flex flex-col items-center justify-center px-4 text-center", compact ? "py-8" : "py-14")}>
      <div className={cn("mb-3 flex h-11 w-11 items-center justify-center rounded-full", forbidden ? "bg-amber-100 text-amber-800" : "bg-red-100 text-red-700")}>
        {forbidden ? <Lock className="h-5 w-5" aria-hidden="true" /> : <TriangleAlert className="h-5 w-5" aria-hidden="true" />}
      </div>
      <p className="text-sm font-semibold text-navy-900">{forbidden ? "You do not have access to this" : "Something went wrong"}</p>
      <p className="mt-1 max-w-md text-sm text-slate-500">{forbidden ? "Your role does not allow this action. Ask a SuperAdmin if you need access." : errorMessage(error)}</p>
      {onRetry && !forbidden && <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}><RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />Try again</Button>}
    </div>
  );
}

/* ---------- Layout bits ---------- */
export function Card({ children, className, padded = true }: { children: ReactNode; className?: string; padded?: boolean }) {
  return <section className={cn("rounded-lg border border-navy-100 bg-white shadow-[0_1px_2px_rgba(16,40,95,.04)]", padded && "p-4 sm:p-5", className)}>{children}</section>;
}

export function PageHeader({ title, description, actions, back }: { title: string; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-5">
      {back && (
        <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-[13px] font-medium text-navy-700 hover:underline">
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />{back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-navy-900 sm:text-2xl">{title}</h1>
          {description && <p className="mt-1 max-w-3xl text-sm text-slate-600">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function Callout({ tone = "info", title, children }: { tone?: "info" | "warning" | "success"; title?: string; children: ReactNode }) {
  const t = { info: "border-navy-200 bg-navy-50 text-navy-900", warning: "border-amber-300 bg-amber-50 text-amber-950", success: "border-green-300 bg-green-50 text-green-900" }[tone];
  return (
    <div role="note" className={cn("rounded-lg border px-4 py-3 text-sm", t)}>
      {title && <p className="mb-0.5 font-semibold">{title}</p>}
      <div className="leading-relaxed">{children}</div>
    </div>
  );
}

/* ---------- Search ---------- */
export function SearchInput({ value, onChange, placeholder = "Search…", label = "Search", className }: { value: string; onChange: (v: string) => void; placeholder?: string; label?: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <input type="search" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="h-9 w-full rounded-md border border-navy-200 bg-white pl-8 pr-8 text-sm placeholder:text-slate-400 hover:border-navy-600/60 [&::-webkit-search-cancel-button]:hidden" />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-navy-900"><X className="h-3.5 w-3.5" /></button>
      )}
    </div>
  );
}

export function FilterSelect({ label, value, onChange, children, className }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode; className?: string }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}
      className={cn("h-9 rounded-md border border-navy-200 bg-white px-2.5 pr-7 text-sm text-ink hover:border-navy-600/60", value && "border-navy-600 bg-navy-50 font-medium", className)}>
      {children}
    </select>
  );
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="mb-3 flex flex-wrap items-center gap-2">{children}</div>;
}

/* ---------- Data table ---------- */
export interface Column<T> {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
  /** hide below the `lg` breakpoint so tablet layouts stay readable */
  hideOnTablet?: boolean;
}

export function DataTable<T>({ columns, rows, rowKey, loading, error, onRetry, empty, onRowClick, rowHref, caption, skeletonRows = 8, fetching }: {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string | number;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  empty: ReactNode;
  onRowClick?: (row: T) => void;
  rowHref?: (row: T) => string;
  caption: string;
  skeletonRows?: number;
  /** true while refreshing with stale rows visible */
  fetching?: boolean;
}) {
  const router = useRouter();
  const showSkeleton = loading && !rows;
  if (error && !rows) return <Card padded={false}><ErrorState error={error} onRetry={onRetry} /></Card>;
  if (!showSkeleton && rows && rows.length === 0) return <Card padded={false}>{empty}</Card>;

  return (
    <Card padded={false} className="overflow-hidden">
      <div className={cn("max-h-[calc(100dvh-19rem)] min-h-[12rem] overflow-auto transition-opacity", fetching && "opacity-60")} aria-busy={fetching || showSkeleton || undefined}>
        <table className="w-full min-w-[40rem] border-separate border-spacing-0 text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn("sticky top-0 z-10 whitespace-nowrap border-b border-navy-100 bg-navy-50 px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-navy-800", c.hideOnTablet && "hidden xl:table-cell", c.headerClassName)}>{c.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {showSkeleton
              ? Array.from({ length: skeletonRows }, (_, i) => (
                  <tr key={i}>{columns.map((c) => <td key={c.key} className={cn("border-b border-navy-50 px-3 py-3", c.hideOnTablet && "hidden xl:table-cell")}><Skeleton className="h-4 w-full max-w-[10rem]" /></td>)}</tr>
                ))
              : rows?.map((row) => {
                  const href = rowHref?.(row);
                  return (
                    <tr key={rowKey(row)} className={cn("group", (onRowClick || href) && "cursor-pointer hover:bg-navy-50/60")}
                      onClick={onRowClick ? () => onRowClick(row) : href ? () => router.push(href) : undefined}>
                      {columns.map((c, i) => (
                        <td key={c.key} className={cn("border-b border-navy-50 px-3 py-2.5 align-middle", c.hideOnTablet && "hidden xl:table-cell", c.className)}>
                          {href && i === 0 ? <Link href={href} className="font-medium text-navy-900 hover:underline" onClick={(e) => e.stopPropagation()}>{c.cell(row)}</Link> : c.cell(row)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/* ---------- Pagination ---------- */
export function Pagination({ meta, onPage, className }: { meta: PageMeta | undefined; onPage: (p: number) => void; className?: string }) {
  if (!meta || meta.totalCount === 0) return null;
  const { page, pageSize, totalCount, totalPages } = meta;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalCount);
  const pages: (number | "gap")[] = [];
  const add = (p: number) => { if (p >= 1 && p <= totalPages && !pages.includes(p)) pages.push(p); };
  add(1); if (page > 3) pages.push("gap"); for (let p = page - 1; p <= page + 1; p++) add(p); if (page < totalPages - 2) pages.push("gap"); add(totalPages);
  return (
    <nav aria-label="Pagination" className={cn("mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600", className)}>
      <p aria-live="polite">Showing <strong className="text-ink">{from}–{to}</strong> of <strong className="text-ink">{totalCount}</strong></p>
      {totalPages > 1 && (
        <ul className="flex items-center gap-1">
          <li><Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft className="h-3.5 w-3.5" /></Button></li>
          {pages.map((p, i) => p === "gap"
            ? <li key={`g${i}`} aria-hidden="true" className="px-1 text-slate-400">…</li>
            : <li key={p}><button type="button" onClick={() => onPage(p)} aria-label={`Page ${p}`} aria-current={p === page ? "page" : undefined}
                className={cn("h-8 min-w-8 rounded-md px-2 text-[13px] font-medium", p === page ? "bg-navy-900 text-white" : "text-navy-800 hover:bg-navy-100")}>{p}</button></li>)}
          <li><Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight className="h-3.5 w-3.5" /></Button></li>
        </ul>
      )}
    </nav>
  );
}

/** Client-side pagination for endpoints that return everything (services, pages, redirects, ...). */
export function paginateLocal<T>(items: T[], page: number, pageSize = 20): { rows: T[]; meta: PageMeta } {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const p = Math.min(Math.max(1, page), totalPages);
  return { rows: items.slice((p - 1) * pageSize, p * pageSize), meta: { page: p, pageSize, totalCount: items.length, totalPages } };
}

/* ---------- Tabs ---------- */
export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: { id: T; label: ReactNode; count?: number }[]; value: T; onChange: (v: T) => void; label: string }) {
  const baseId = useId();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const onKey = (e: KeyboardEvent) => {
    const idx = tabs.findIndex((t) => t.id === value);
    let next = idx;
    if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    onChange(tabs[next].id);
    refs.current[tabs[next].id]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={onKey} className="flex gap-1 overflow-x-auto border-b border-navy-100 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {tabs.map((t) => {
        const active = t.id === value;
        return (
          <button key={t.id} ref={(el) => { refs.current[t.id] = el; }} role="tab" type="button" id={`${baseId}-${t.id}`} aria-selected={active} aria-controls={`${baseId}-panel-${t.id}`} tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={cn("-mb-px whitespace-nowrap border-b-2 px-3.5 py-2 text-sm font-medium transition-colors", active ? "border-gold-500 text-navy-900" : "border-transparent text-slate-500 hover:text-navy-900")}>
            {t.label}{typeof t.count === "number" && <span className="ml-1.5 rounded-full bg-navy-100 px-1.5 py-0.5 text-[11px] text-navy-800">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
export function tabPanelProps(baseTabs: string, id: string) { return { role: "tabpanel" as const, id: `${baseTabs}-panel-${id}` }; }

/* ---------- Definition list ---------- */
export function DetailList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map((it) => (
        <div key={it.label} className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{it.label}</dt>
          <dd className="mt-0.5 break-words text-sm text-ink">{it.value || <span className="text-slate-400">—</span>}</dd>
        </div>
      ))}
    </dl>
  );
}
