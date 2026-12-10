"use client";

import Link from "next/link";
import { useState } from "react";
import { Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, DataTable, DetailList, EmptyState, ErrorState, FilterSelect, PageHeader, Pagination, SearchInput, StatusBadge, Toolbar, humanize } from "@/components/ui/data";
import type { Column } from "@/components/ui/data";
import { Input, Select, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useSearchField } from "@/hooks/use-search-field";
import { useStaff } from "@/hooks/use-staff";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { apiGet, apiList, apiSend, errorMessage } from "@/lib/api";
import { fmtDate, fmtDateTime, fromLocalInput } from "@/lib/format";
import { BOOKING_STATUSES, COUNTRIES, COUNTRY_LABEL } from "@/lib/types";
import type { BookingDetail, BookingListItem, BookingStatus, Note } from "@/lib/types";
import { AssignCard, NotesPanel } from "./leads-common";

const KEYS = ["q", "status", "country", "assignee", "from", "to"] as const;

export function ConsultationsList() {
  const { values, page, set, clear, activeCount } = useUrlFilters(KEYS);
  const { staff } = useStaff();
  const [text, setText] = useSearchField(values.q, (q) => set({ q }));
  const q = useQuery({ ...values, page }, (signal) => apiList<BookingListItem>("/admin/consultations", {
    search: values.q, status: values.status, country: values.country, assignedTo: values.assignee, from: values.from, to: values.to, page, pageSize: 20,
  }, signal));

  const columns: Column<BookingListItem>[] = [
    { key: "name", header: "Student", cell: (b) => <span className="block"><span className="block">{b.fullName}</span><span className="block text-xs font-normal text-slate-500">{b.referenceNumber}</span></span> },
    { key: "country", header: "Destination", cell: (b) => COUNTRY_LABEL[b.preferredCountry] ?? b.preferredCountry },
    { key: "mode", header: "Mode", hideOnTablet: true, cell: (b) => b.mode },
    { key: "when", header: "Preferred / scheduled", cell: (b) => b.scheduledAtUtc ? <span className="font-medium text-green-800">{fmtDateTime(b.scheduledAtUtc)}</span> : <span className="text-slate-600">{b.preferredDate ? fmtDate(b.preferredDate) : "—"}{b.preferredTimeSlot ? ` · ${b.preferredTimeSlot}` : ""}</span> },
    { key: "status", header: "Status", cell: (b) => <StatusBadge status={b.status} /> },
    { key: "assignee", header: "Assigned to", hideOnTablet: true, cell: (b) => b.assignedToName ?? <span className="text-slate-400">Unassigned</span> },
    { key: "created", header: "Requested", className: "whitespace-nowrap text-slate-600", cell: (b) => fmtDateTime(b.createdAt) },
  ];

  return (
    <>
      <PageHeader title="Consultations" description="Free consultation requests. Confirm a time, reschedule or cancel here." />
      <Toolbar>
        <SearchInput value={text} onChange={setText} placeholder="Name, email, phone or reference…" className="w-full sm:w-72" />
        <FilterSelect label="Filter by status" value={values.status} onChange={(v) => set({ status: v })}><option value="">All statuses</option>{BOOKING_STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}</FilterSelect>
        <FilterSelect label="Filter by destination" value={values.country} onChange={(v) => set({ country: v })}><option value="">All destinations</option>{COUNTRIES.map((c) => <option key={c} value={c}>{COUNTRY_LABEL[c]}</option>)}</FilterSelect>
        <FilterSelect label="Filter by assignee" value={values.assignee} onChange={(v) => set({ assignee: v })}><option value="">Anyone</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}</FilterSelect>
        <label className="flex items-center gap-1.5 text-xs text-slate-600">From<input type="date" aria-label="Requested from" value={values.from} onChange={(e) => set({ from: e.target.value })} className="h-9 rounded-md border border-navy-200 bg-white px-2 text-sm text-ink" /></label>
        <label className="flex items-center gap-1.5 text-xs text-slate-600">To<input type="date" aria-label="Requested to" value={values.to} onChange={(e) => set({ to: e.target.value })} className="h-9 rounded-md border border-navy-200 bg-white px-2 text-sm text-ink" /></label>
        {(activeCount > 0 || text) && <Button variant="ghost" size="sm" onClick={() => { clear(); setText(""); }}>Clear filters</Button>}
      </Toolbar>
      <DataTable caption="Consultation bookings" columns={columns} rows={q.data?.items} rowKey={(b) => b.id} rowHref={(b) => `/consultations/${b.id}`} loading={q.loading} fetching={q.loading && !!q.data} error={q.error} onRetry={q.refetch}
        empty={<EmptyState title={activeCount || values.q ? "No consultations match these filters" : "No consultation requests yet"} description={activeCount || values.q ? "Try removing a filter." : "Bookings made on the website will appear here."} />} />
      <Pagination meta={q.data?.meta} onPage={(p) => set({ page: p })} />
    </>
  );
}

export function ConsultationDetailView({ id }: { id: number }) {
  const toast = useToast();
  const { staff } = useStaff();
  const q = useQuery(["consultation", id], (signal) => apiGet<BookingDetail>(`/admin/consultations/${id}`, undefined, signal));
  const b = q.data;
  const [status, setStatus] = useState<BookingStatus | "">("");
  const [when, setWhen] = useState("");
  const [reason, setReason] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<{ when?: string; reason?: string }>({});

  if (q.error && !b) return <><PageHeader title="Consultation" back={{ href: "/consultations", label: "All consultations" }} /><Card padded={false}><ErrorState error={q.error} onRetry={q.refetch} /></Card></>;
  if (!b) return <><PageHeader title="Consultation" back={{ href: "/consultations", label: "All consultations" }} /><Card><div className="eg-skeleton h-72 w-full" aria-busy="true" /></Card></>;

  const needsTime = status === "Confirmed" || status === "Rescheduled";
  const needsReason = status === "Cancelled";

  const submit = async () => {
    if (!status) return;
    const errs: typeof fieldError = {};
    if (needsTime) {
      if (!when) errs.when = "Choose the date and time of the consultation.";
      else if (new Date(when).getTime() <= Date.now()) errs.when = "The scheduled time must be in the future.";
    }
    if (needsReason && !reason.trim()) errs.reason = "Give a short reason for cancelling.";
    setFieldError(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const res = await apiSend<BookingDetail>("PUT", `/admin/consultations/${id}/status`, {
        status, scheduledAtUtc: needsTime ? fromLocalInput(when) : null, reason: needsReason ? reason.trim() : null, comment: comment.trim() || null,
      });
      q.setData(() => res); setStatus(""); setWhen(""); setReason(""); setComment(""); toast.success("Consultation updated.");
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader back={{ href: "/consultations", label: "All consultations" }} title={b.fullName}
        description={<span className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs">{b.referenceNumber}</span><StatusBadge status={b.status} /><span>· Requested {fmtDateTime(b.createdAt)}</span></span>} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <h2 className="mb-3 text-sm font-semibold text-navy-900">Booking</h2>
            <div className="mb-4 flex flex-wrap gap-2">
              <a href={`mailto:${b.email}`} className="inline-flex items-center gap-1.5 rounded-md border border-navy-200 px-2.5 py-1.5 text-sm text-navy-800 hover:bg-navy-50"><Mail className="h-3.5 w-3.5" aria-hidden="true" />{b.email}</a>
              <a href={`tel:${b.phone}`} className="inline-flex items-center gap-1.5 rounded-md border border-navy-200 px-2.5 py-1.5 text-sm text-navy-800 hover:bg-navy-50"><Phone className="h-3.5 w-3.5" aria-hidden="true" />{b.phone}</a>
            </div>
            <DetailList items={[
              { label: "Destination", value: COUNTRY_LABEL[b.preferredCountry] ?? b.preferredCountry },
              { label: "Mode", value: b.mode },
              { label: "Preferred date", value: b.preferredDate ? fmtDate(b.preferredDate) : null },
              { label: "Preferred time slot", value: b.preferredTimeSlot },
              { label: "Scheduled for", value: b.scheduledAtUtc ? fmtDateTime(b.scheduledAtUtc) : null },
              { label: "Cancellation reason", value: b.cancellationReason },
              { label: "Linked enquiry", value: b.enquiryId ? <Link href={`/enquiries/${b.enquiryId}`} className="font-medium text-navy-700 hover:underline">{b.enquiryReference ?? `#${b.enquiryId}`}</Link> : null },
            ]} />
            {b.message && <div className="mt-4"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Message</p><p className="mt-1 whitespace-pre-wrap break-words rounded-md bg-mist px-3 py-2.5 text-sm">{b.message}</p></div>}
          </Card>
          <NotesPanel title="Notes & activity" notes={b.notes} endpoint={`/admin/consultations/${id}/notes`} onAdded={(n: Note) => q.setData((p) => p && { ...p, notes: [n, ...p.notes] })} />
        </div>
        <div className="space-y-4">
          <Card>
            <h2 className="text-sm font-semibold text-navy-900">Update status</h2>
            <div className="mt-3 grid gap-3">
              <Select aria-label="New status" value={status} onChange={(e) => { setStatus(e.target.value as BookingStatus); setFieldError({}); }}>
                <option value="">Select new status…</option>
                {BOOKING_STATUSES.filter((s) => s !== b.status).map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
              </Select>
              {needsTime && <Input label="Scheduled date and time" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} error={fieldError.when} hint="Shown in your local time zone; stored as UTC." required />}
              {needsReason && <Textarea label="Cancellation reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} error={fieldError.reason} maxLength={500} required />}
              <Textarea aria-label="Comment (optional)" placeholder="Comment (optional)" rows={2} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
              <Button onClick={submit} disabled={!status} loading={busy}>Update status</Button>
            </div>
          </Card>
          <AssignCard key={b.assignedToUserId ?? "none"} assignedToUserId={b.assignedToUserId} assignedToName={b.assignedToName} staff={staff} endpoint={`/admin/consultations/${id}/assignment`} onAssigned={(r) => q.setData(() => r as BookingDetail)} />
        </div>
      </div>
    </>
  );
}
