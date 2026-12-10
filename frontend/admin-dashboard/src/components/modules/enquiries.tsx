"use client";

import Link from "next/link";
import { useState } from "react";
import { Download, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, DataTable, DetailList, EmptyState, ErrorState, FilterSelect, PageHeader, Pagination, SearchInput, StatusBadge, Toolbar, humanize } from "@/components/ui/data";
import type { Column } from "@/components/ui/data";
import { Select, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useSearchField } from "@/hooks/use-search-field";
import { useStaff } from "@/hooks/use-staff";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { apiDownload, apiGet, apiList, apiSend, errorMessage } from "@/lib/api";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { COUNTRIES, COUNTRY_LABEL, DEGREE_LEVELS, ENQUIRY_STATUSES } from "@/lib/types";
import type { EnquiryDetail, EnquiryListItem, EnquiryStatus, Note } from "@/lib/types";
import { AssignCard, NotesPanel } from "./leads-common";

const KEYS = ["q", "status", "country", "level", "assignee", "from", "to"] as const;

function toQuery(v: Record<(typeof KEYS)[number], string>) {
  return {
    search: v.q, status: v.status, country: v.country, level: v.level,
    assignedTo: v.assignee && v.assignee !== "none" ? v.assignee : undefined,
    unassigned: v.assignee === "none" ? true : undefined,
    from: v.from, to: v.to,
  };
}

export function EnquiriesList() {
  const toast = useToast();
  const { values, page, set, clear, activeCount } = useUrlFilters(KEYS);
  const { staff } = useStaff();
  const [text, setText] = useSearchField(values.q, (q) => set({ q }));
  const [exporting, setExporting] = useState(false);

  const q = useQuery({ ...values, page }, (signal) => apiList<EnquiryListItem>("/admin/enquiries", { ...toQuery(values), page, pageSize: 20 }, signal));

  const exportCsv = async () => {
    setExporting(true);
    try {
      const { blob, filename } = await apiDownload("/admin/enquiries/export", toQuery(values));
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast.success(`Exported ${filename}`);
    } catch (e) { toast.error(errorMessage(e)); } finally { setExporting(false); }
  };

  const columns: Column<EnquiryListItem>[] = [
    { key: "name", header: "Student", cell: (e) => <span className="block"><span className="block">{e.fullName}</span><span className="block text-xs font-normal text-slate-500">{e.referenceNumber}</span></span> },
    { key: "contact", header: "Contact", hideOnTablet: true, cell: (e) => <span className="block text-xs"><span className="block">{e.email}</span><span className="block text-slate-500">{e.phone}</span></span> },
    { key: "country", header: "Destination", cell: (e) => COUNTRY_LABEL[e.preferredCountry] ?? e.preferredCountry },
    { key: "level", header: "Level", hideOnTablet: true, cell: (e) => humanize(e.studyLevel) },
    { key: "status", header: "Status", cell: (e) => <StatusBadge status={e.status} /> },
    { key: "assignee", header: "Assigned to", cell: (e) => e.assignedToName ?? <span className="text-slate-400">Unassigned</span> },
    { key: "created", header: "Received", className: "whitespace-nowrap text-slate-600", cell: (e) => fmtDateTime(e.createdAt) },
  ];

  return (
    <>
      <PageHeader title="Enquiries" description="Student enquiries submitted through the website."
        actions={<Button variant="secondary" onClick={exportCsv} loading={exporting}><Download className="h-4 w-4" aria-hidden="true" />Export CSV</Button>} />
      <Toolbar>
        <SearchInput value={text} onChange={setText} placeholder="Name, email, phone or reference…" className="w-full sm:w-72" />
        <FilterSelect label="Filter by status" value={values.status} onChange={(v) => set({ status: v })}><option value="">All statuses</option>{ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</FilterSelect>
        <FilterSelect label="Filter by destination" value={values.country} onChange={(v) => set({ country: v })}><option value="">All destinations</option>{COUNTRIES.map((c) => <option key={c} value={c}>{COUNTRY_LABEL[c]}</option>)}</FilterSelect>
        <FilterSelect label="Filter by study level" value={values.level} onChange={(v) => set({ level: v })}><option value="">All levels</option>{DEGREE_LEVELS.map((c) => <option key={c} value={c}>{humanize(c)}</option>)}</FilterSelect>
        <FilterSelect label="Filter by assignee" value={values.assignee} onChange={(v) => set({ assignee: v })}><option value="">Anyone</option><option value="none">Unassigned</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}</FilterSelect>
        <label className="flex items-center gap-1.5 text-xs text-slate-600">From<input type="date" aria-label="Received from" value={values.from} max={values.to || undefined} onChange={(e) => set({ from: e.target.value })} className="h-9 rounded-md border border-navy-200 bg-white px-2 text-sm text-ink" /></label>
        <label className="flex items-center gap-1.5 text-xs text-slate-600">To<input type="date" aria-label="Received to" value={values.to} min={values.from || undefined} onChange={(e) => set({ to: e.target.value })} className="h-9 rounded-md border border-navy-200 bg-white px-2 text-sm text-ink" /></label>
        {(activeCount > 0 || text) && <Button variant="ghost" size="sm" onClick={() => { clear(); setText(""); }}>Clear filters</Button>}
      </Toolbar>
      <DataTable caption="Enquiries" columns={columns} rows={q.data?.items} rowKey={(e) => e.id} rowHref={(e) => `/enquiries/${e.id}`} loading={q.loading} fetching={q.loading && !!q.data} error={q.error} onRetry={q.refetch}
        empty={<EmptyState title={activeCount || values.q ? "No enquiries match these filters" : "No enquiries yet"} description={activeCount || values.q ? "Try removing a filter." : "Enquiries from the website will show up here."} />} />
      <Pagination meta={q.data?.meta} onPage={(p) => set({ page: p })} />
    </>
  );
}

export function EnquiryDetailView({ id }: { id: number }) {
  const toast = useToast();
  const { staff } = useStaff();
  const q = useQuery(["enquiry", id], (signal) => apiGet<EnquiryDetail>(`/admin/enquiries/${id}`, undefined, signal));
  const e = q.data;
  const [status, setStatus] = useState<EnquiryStatus | "">("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  if (q.error && !e) {
    return <><PageHeader title="Enquiry" back={{ href: "/enquiries", label: "All enquiries" }} /><Card padded={false}><ErrorState error={q.error} onRetry={q.refetch} /></Card></>;
  }
  if (!e) return <><PageHeader title="Enquiry" back={{ href: "/enquiries", label: "All enquiries" }} /><Card><div className="eg-skeleton h-72 w-full" aria-busy="true" /></Card></>;

  const apply = (next: EnquiryDetail) => q.setData(() => next);
  const changeStatus = async () => {
    if (!status) return;
    setBusy(true);
    try {
      apply(await apiSend<EnquiryDetail>("PUT", `/admin/enquiries/${id}/status`, { status, comment: comment.trim() || null }));
      setStatus(""); setComment(""); toast.success("Status updated.");
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader back={{ href: "/enquiries", label: "All enquiries" }} title={e.fullName}
        description={<span className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs">{e.referenceNumber}</span><StatusBadge status={e.status} /><span>· Received {fmtDateTime(e.createdAt)} via {e.source}</span></span>} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <h2 className="mb-3 text-sm font-semibold text-navy-900">Student</h2>
            <div className="mb-4 flex flex-wrap gap-2">
              <a href={`mailto:${e.email}`} className="inline-flex items-center gap-1.5 rounded-md border border-navy-200 px-2.5 py-1.5 text-sm text-navy-800 hover:bg-navy-50"><Mail className="h-3.5 w-3.5" aria-hidden="true" />{e.email}</a>
              <a href={`tel:${e.phone}`} className="inline-flex items-center gap-1.5 rounded-md border border-navy-200 px-2.5 py-1.5 text-sm text-navy-800 hover:bg-navy-50"><Phone className="h-3.5 w-3.5" aria-hidden="true" />{e.phone}</a>
            </div>
            <DetailList items={[
              { label: "Preferred destination", value: COUNTRY_LABEL[e.preferredCountry] ?? e.preferredCountry },
              { label: "Study level", value: humanize(e.studyLevel) },
              { label: "Preferred subject", value: e.preferredSubject },
              { label: "Preferred intake", value: e.preferredIntake },
              { label: "Academic qualification", value: e.academicQualification },
              { label: "English test", value: `${humanize(e.englishTestStatus)}${e.englishTestScore ? ` · ${e.englishTestScore}` : ""}` },
              { label: "Interested university", value: e.universityName },
              { label: "Privacy consent", value: e.privacyConsent ? `Given ${fmtDateTime(e.consentAt)}` : "Not recorded" },
            ]} />
            {e.message && <div className="mt-4"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Message</p><p className="mt-1 whitespace-pre-wrap break-words rounded-md bg-mist px-3 py-2.5 text-sm text-ink">{e.message}</p></div>}
          </Card>

          <Card>
            <h2 className="text-sm font-semibold text-navy-900">Status history</h2>
            <ol className="mt-3 space-y-0 border-l-2 border-navy-100 pl-4">
              {e.history.map((h) => (
                <li key={h.id} className="relative pb-4 last:pb-0">
                  <span className="absolute -left-[1.4rem] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-gold-500 ring-1 ring-navy-200" aria-hidden="true" />
                  <p className="flex flex-wrap items-center gap-1.5 text-sm">{h.fromStatus ? <><StatusBadge status={h.fromStatus} /><span aria-label="changed to">→</span></> : <span className="text-slate-500">Created as</span>}<StatusBadge status={h.toStatus} /></p>
                  {h.comment && <p className="mt-1 text-sm text-slate-700">{h.comment}</p>}
                  <p className="mt-0.5 text-xs text-slate-500">{h.changedByName ?? "System"} · {fmtDateTime(h.createdAt)}</p>
                </li>
              ))}
            </ol>
          </Card>

          <NotesPanel notes={e.notes} endpoint={`/admin/enquiries/${id}/notes`} onAdded={(n: Note) => q.setData((p) => p && { ...p, notes: [n, ...p.notes] })} />
        </div>

        <div className="space-y-4">
          <Card>
            <h2 className="text-sm font-semibold text-navy-900">Change status</h2>
            <div className="mt-3 grid gap-3">
              <Select aria-label="New status" value={status} onChange={(ev) => setStatus(ev.target.value as EnquiryStatus)}>
                <option value="">Select new status…</option>
                {ENQUIRY_STATUSES.filter((s) => s !== e.status).map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
              </Select>
              <Textarea aria-label="Comment (optional)" placeholder="Comment (optional) — saved in the history" rows={3} maxLength={1000} value={comment} onChange={(ev) => setComment(ev.target.value)} />
              <Button onClick={changeStatus} disabled={!status} loading={busy}>Update status</Button>
            </div>
          </Card>

          <AssignCard key={e.assignedToUserId ?? "none"} assignedToUserId={e.assignedToUserId} assignedToName={e.assignedToName} staff={staff} endpoint={`/admin/enquiries/${id}/assignment`} onAssigned={(r) => apply(r as EnquiryDetail)} />

          <Card>
            <h2 className="text-sm font-semibold text-navy-900">Consultation bookings</h2>
            {e.bookings.length === 0 ? <p className="mt-2 text-sm text-slate-500">No consultation linked to this enquiry.</p> : (
              <ul className="mt-2 divide-y divide-navy-50">
                {e.bookings.map((b) => (
                  <li key={b.id}>
                    <Link href={`/consultations/${b.id}`} className="flex items-center justify-between gap-2 py-2 hover:bg-navy-50/60">
                      <span><span className="block text-sm font-medium text-navy-900">{b.referenceNumber}</span><span className="block text-xs text-slate-500">{b.scheduledAtUtc ? `Scheduled ${fmtDateTime(b.scheduledAtUtc)}` : b.preferredDate ? `Preferred ${fmtDate(b.preferredDate)}` : "No date yet"}</span></span>
                      <StatusBadge status={b.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <p className="px-1 text-xs text-slate-500">Last updated {fmtDateTime(e.updatedAt)}</p>
        </div>
      </div>
    </>
  );
}

