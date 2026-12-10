"use client";

import { useEffect, useRef, useState } from "react";
import { Mail, MailOpen, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Card, DataTable, DetailList, EmptyState, ErrorState, FilterSelect, PageHeader, Pagination, SearchInput, StatusBadge, Toolbar } from "@/components/ui/data";
import type { Column } from "@/components/ui/data";
import { Select } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useSearchField } from "@/hooks/use-search-field";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { apiGet, apiList, apiSend, errorMessage } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import { CONTACT_STATUSES } from "@/lib/types";
import type { ContactDetail, ContactListItem, ContactStatus, Note } from "@/lib/types";
import { NotesPanel } from "./leads-common";

const KEYS = ["q", "status", "unread"] as const;

export function MessagesList() {
  const { values, page, set, clear, activeCount } = useUrlFilters(KEYS);
  const [text, setText] = useSearchField(values.q, (q) => set({ q }));
  const q = useQuery({ ...values, page }, (signal) => apiList<ContactListItem>("/admin/contact-messages", {
    search: values.q, status: values.status, unread: values.unread === "true" ? true : undefined, page, pageSize: 20,
  }, signal));

  const columns: Column<ContactListItem>[] = [
    { key: "from", header: "From", cell: (m) => <span className="flex items-center gap-2">{!m.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-gold-500" title="Unread" aria-label="Unread" />}<span className={m.isRead ? "" : "font-bold"}>{m.name}</span></span> },
    { key: "subject", header: "Message", cell: (m) => <span className="block max-w-md"><span className={`block truncate ${m.isRead ? "" : "font-semibold"}`}>{m.subject || "(no subject)"}</span><span className="block truncate text-xs font-normal text-slate-500">{m.preview}</span></span> },
    { key: "email", header: "Email", hideOnTablet: true, cell: (m) => m.email },
    { key: "status", header: "Status", cell: (m) => <StatusBadge status={m.status} /> },
    { key: "date", header: "Received", className: "whitespace-nowrap text-slate-600", cell: (m) => fmtDateTime(m.createdAt) },
  ];

  return (
    <>
      <PageHeader title="Contact messages" description="Messages sent through the website contact form. Archived messages are hidden unless you filter for them." />
      <Toolbar>
        <SearchInput value={text} onChange={setText} placeholder="Name, email, subject or text…" className="w-full sm:w-72" />
        <FilterSelect label="Filter by status" value={values.status} onChange={(v) => set({ status: v })}><option value="">Active (not archived)</option>{CONTACT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</FilterSelect>
        <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-navy-200 bg-white px-3 text-sm"><input type="checkbox" className="accent-navy-900" checked={values.unread === "true"} onChange={(e) => set({ unread: e.target.checked ? "true" : "" })} />Unread only</label>
        {(activeCount > 0 || text) && <Button variant="ghost" size="sm" onClick={() => { clear(); setText(""); }}>Clear filters</Button>}
      </Toolbar>
      <DataTable caption="Contact messages" columns={columns} rows={q.data?.items} rowKey={(m) => m.id} rowHref={(m) => `/messages/${m.id}`} loading={q.loading} fetching={q.loading && !!q.data} error={q.error} onRetry={q.refetch}
        empty={<EmptyState title={activeCount || values.q ? "No messages match these filters" : "No messages yet"} description="Messages from the website contact form will appear here." />} />
      <Pagination meta={q.data?.meta} onPage={(p) => set({ page: p })} />
    </>
  );
}

export function MessageDetailView({ id }: { id: number }) {
  const toast = useToast();
  const q = useQuery(["message", id], (signal) => apiGet<ContactDetail>(`/admin/contact-messages/${id}`, undefined, signal));
  const m = q.data;
  const [busy, setBusy] = useState(false);
  const autoRead = useRef<number | null>(null);

  // Opening an unread message marks it as read (once).
  const { setData } = q;
  useEffect(() => {
    if (!m || m.isRead || autoRead.current === m.id) return;
    autoRead.current = m.id;
    apiSend<ContactDetail>("PUT", `/admin/contact-messages/${m.id}/read`, { read: true }).then((res) => setData(() => res), () => { /* non-fatal */ });
  }, [m, setData]);

  if (q.error && !m) return <><PageHeader title="Message" back={{ href: "/messages", label: "All messages" }} /><Card padded={false}><ErrorState error={q.error} onRetry={q.refetch} /></Card></>;
  if (!m) return <><PageHeader title="Message" back={{ href: "/messages", label: "All messages" }} /><Card><div className="eg-skeleton h-56 w-full" aria-busy="true" /></Card></>;

  const run = async (fn: () => Promise<ContactDetail>, ok: string) => {
    setBusy(true);
    try { const res = await fn(); q.setData(() => res); toast.success(ok); } catch (e) { toast.error(errorMessage(e)); q.refetch(); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader back={{ href: "/messages", label: "All messages" }} title={m.subject || "(no subject)"}
        description={<span className="flex flex-wrap items-center gap-2"><StatusBadge status={m.status} />{!m.isRead && <Badge tone="gold">Unread</Badge>}<span>· Received {fmtDateTime(m.createdAt)}</span></span>}
        actions={<Button variant="secondary" loading={busy} onClick={() => run(() => apiSend<ContactDetail>("PUT", `/admin/contact-messages/${id}/read`, { read: !m.isRead }), m.isRead ? "Marked as unread." : "Marked as read.")}>{m.isRead ? <><Mail className="h-4 w-4" aria-hidden="true" />Mark unread</> : <><MailOpen className="h-4 w-4" aria-hidden="true" />Mark read</>}</Button>} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <div className="mb-4 flex flex-wrap gap-2">
              <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1.5 rounded-md border border-navy-200 px-2.5 py-1.5 text-sm text-navy-800 hover:bg-navy-50"><Mail className="h-3.5 w-3.5" aria-hidden="true" />{m.email}</a>
              {m.phone && <a href={`tel:${m.phone}`} className="inline-flex items-center gap-1.5 rounded-md border border-navy-200 px-2.5 py-1.5 text-sm text-navy-800 hover:bg-navy-50"><Phone className="h-3.5 w-3.5" aria-hidden="true" />{m.phone}</a>}
            </div>
            <DetailList items={[{ label: "From", value: m.name }, { label: "Replied", value: m.isReplied ? `${fmtDateTime(m.repliedAt)}${m.repliedBy ? ` by ${m.repliedBy}` : ""}` : null }]} />
            <p className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">Message</p>
            <p className="mt-1 whitespace-pre-wrap break-words rounded-md bg-mist px-3 py-3 text-sm leading-relaxed">{m.message}</p>
          </Card>
          <NotesPanel notes={m.notes} endpoint={`/admin/contact-messages/${id}/notes`} onAdded={(n: Note) => q.setData((p) => p && { ...p, notes: [n, ...p.notes] })} />
        </div>
        <Card className="h-fit">
          <h2 className="text-sm font-semibold text-navy-900">Status</h2>
          <p className="mt-0.5 text-xs text-slate-500">Setting “Replied” records who replied and when. Replies are sent from your own email client.</p>
          <div className="mt-3 grid gap-2">
            <Select aria-label="Message status" value={m.status} disabled={busy} onChange={(e) => run(() => apiSend<ContactDetail>("PUT", `/admin/contact-messages/${id}/status`, { status: e.target.value as ContactStatus }), "Status updated.")}>
              {CONTACT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
        </Card>
      </div>
    </>
  );
}
