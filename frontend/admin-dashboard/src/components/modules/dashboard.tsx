"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, CalendarClock, GraduationCap, Inbox, MailOpen, Newspaper, Quote } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Badge, Card, EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge } from "@/components/ui/data";
import { useQuery } from "@/hooks/use-query";
import { apiGet } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import type { CountItem, Dashboard } from "@/lib/types";
import { COUNTRY_LABEL } from "@/lib/types";
import type { Country } from "@/lib/types";
import { humanize } from "@/components/ui/data";

function Tile({ label, value, href, icon, note, tone = "navy" }: { label: string; value: number | undefined; href?: string; icon: ReactNode; note?: string; tone?: "navy" | "gold" }) {
  const body = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <div className="mt-1.5 text-3xl font-bold tabular-nums tracking-tight text-navy-900">{value === undefined ? <Skeleton className="h-8 w-16" /> : value.toLocaleString("en-GB")}</div>
        {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
      </div>
      <span className={tone === "gold" ? "rounded-lg bg-gold-100 p-2 text-[#8a5d00]" : "rounded-lg bg-navy-50 p-2 text-navy-700"} aria-hidden="true">{icon}</span>
    </div>
  );
  return href ? (
    <Link href={href} className="group block rounded-lg border border-navy-100 bg-white p-4 shadow-[0_1px_2px_rgba(16,40,95,.04)] transition hover:border-navy-600/40 hover:shadow-md">
      {body}
      <span className="mt-2 inline-flex items-center gap-0.5 text-xs font-medium text-navy-700 group-hover:underline">View <ArrowUpRight className="h-3 w-3" aria-hidden="true" /></span>
    </Link>
  ) : <Card>{body}</Card>;
}

function BarList({ title, items, empty, labelOf, hrefOf }: { title: string; items: CountItem[] | undefined; empty: string; labelOf?: (l: string) => string; hrefOf?: (l: string) => string }) {
  const max = Math.max(1, ...(items?.map((i) => i.count) ?? [1]));
  return (
    <Card>
      <h2 className="text-sm font-semibold text-navy-900">{title}</h2>
      {!items ? <div className="mt-3 space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-5 w-full" />)}</div>
        : items.length === 0 ? <p className="mt-3 text-sm text-slate-500">{empty}</p>
        : (
          <ul className="mt-3 space-y-2.5">
            {items.map((i) => {
              const content = (
                <>
                  <div className="mb-1 flex justify-between text-[13px]"><span className="font-medium text-ink">{labelOf ? labelOf(i.label) : humanize(i.label)}</span><span className="tabular-nums text-slate-600">{i.count}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-navy-50" role="presentation"><div className="h-full rounded-full bg-gradient-to-r from-navy-900 to-navy-600" style={{ width: `${Math.max(4, (i.count / max) * 100)}%` }} /></div>
                </>
              );
              const href = hrefOf?.(i.label);
              return <li key={i.label}>{href ? <Link href={href} className="block rounded hover:bg-navy-50/60">{content}</Link> : content}</li>;
            })}
          </ul>
        )}
    </Card>
  );
}

export function DashboardView() {
  const { user, can } = useAuth();
  const q = useQuery("dashboard", (signal) => apiGet<Dashboard>("/admin/dashboard", undefined, signal));
  const d = q.data;
  const leads = can("leads");
  const content = can("content");
  const first = user?.fullName.split(" ")[0] ?? "";

  if (q.error && !d) return <ErrorState error={q.error} onRetry={q.refetch} />;

  return (
    <>
      <PageHeader title={`Welcome${first ? `, ${first}` : ""}`} description="A quick look at what needs attention across EduGate." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {leads && (
          <>
            <Tile label="New enquiries" value={d?.newEnquiries} href="/enquiries?status=New" icon={<Inbox className="h-5 w-5" />} note={d ? `${d.totalEnquiries} total · ${d.pendingEnquiries} open` : undefined} tone="gold" />
            <Tile label="Unread messages" value={d?.unreadContactMessages} href="/messages?unread=true" icon={<MailOpen className="h-5 w-5" />} note={d ? `${d.totalContactMessages} total` : undefined} />
            <Tile label="Pending consultations" value={d?.pendingConsultations} href="/consultations?status=Requested" icon={<CalendarClock className="h-5 w-5" />} note={d ? `${d.totalConsultations} total` : undefined} />
          </>
        )}
        {content && (
          <>
            <Tile label="Universities" value={d?.totalUniversities} href="/universities" icon={<GraduationCap className="h-5 w-5" />} note="Not archived" />
            <Tile label="Published blog posts" value={d?.publishedBlogs} href="/blogs?status=Published" icon={<Newspaper className="h-5 w-5" />} />
            <Tile label="Testimonials awaiting approval" value={d?.pendingTestimonials} href="/testimonials?approval=Pending" icon={<Quote className="h-5 w-5" />} note="Never public until approved" tone="gold" />
          </>
        )}
      </div>

      {leads && (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <BarList title="Enquiries by status" items={d?.enquiriesByStatus} empty="No enquiries yet." hrefOf={(l) => `/enquiries?status=${l}`} />
          <BarList title="Enquiries by destination" items={d?.enquiriesByCountry} empty="No enquiries yet." labelOf={(l) => COUNTRY_LABEL[l as Country] ?? l} hrefOf={(l) => `/enquiries?country=${l}`} />
        </div>
      )}

      <div className={`mt-5 grid gap-4 ${leads && d && d.recentActivity.length > 0 ? "xl:grid-cols-5" : ""}`}>
        {leads && (
          <Card padded={false} className="xl:col-span-3">
            <div className="flex items-center justify-between border-b border-navy-100 px-4 py-3">
              <h2 className="text-sm font-semibold text-navy-900">Recent enquiries</h2>
              <Link href="/enquiries" className="text-xs font-medium text-navy-700 hover:underline">All enquiries</Link>
            </div>
            {!d ? <div className="space-y-2 p-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-5 w-full" />)}</div>
              : d.recentEnquiries.length === 0 ? <EmptyState title="No enquiries yet" description="New student enquiries from the website will appear here." />
              : (
                <ul className="divide-y divide-navy-50">
                  {d.recentEnquiries.map((e) => (
                    <li key={e.id}>
                      <Link href={`/enquiries/${e.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 hover:bg-navy-50/60">
                        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-navy-900">{e.fullName}</span><span className="block text-xs text-slate-500">{e.referenceNumber} · {COUNTRY_LABEL[e.country] ?? e.country}</span></span>
                        <StatusBadge status={e.status} />
                        <time className="w-32 text-right text-xs text-slate-500" dateTime={e.createdAt}>{fmtDateTime(e.createdAt)}</time>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
          </Card>
        )}
        {d && d.recentActivity.length > 0 && (
          <Card padded={false} className={leads ? "xl:col-span-2" : ""}>
            <div className="border-b border-navy-100 px-4 py-3"><h2 className="text-sm font-semibold text-navy-900">Recent activity</h2></div>
            <ul className="divide-y divide-navy-50">
              {d.recentActivity.map((a) => (
                <li key={a.id} className="flex items-start gap-3 px-4 py-2.5">
                  <Badge tone={a.action.includes("Failed") || a.action.includes("Blocked") ? "red" : "navy"}>{humanize(a.action)}</Badge>
                  <span className="min-w-0 flex-1 text-xs text-slate-600"><span className="block truncate">{a.entityType}{a.entityId ? ` #${a.entityId}` : ""}{a.userEmail ? ` · ${a.userEmail}` : ""}</span><time className="text-slate-400" dateTime={a.at}>{fmtDateTime(a.at)}</time></span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
