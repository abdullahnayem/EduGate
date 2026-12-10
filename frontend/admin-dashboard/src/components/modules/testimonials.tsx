"use client";

import { useState } from "react";
import { Check, Eye, EyeOff, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Badge, Callout, DataTable, EmptyState, FilterSelect, PageHeader, Pagination, SearchInput, StatusBadge, Toolbar } from "@/components/ui/data";
import type { Column } from "@/components/ui/data";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useSearchField } from "@/hooks/use-search-field";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { apiList, apiSend, errorMessage } from "@/lib/api";
import { applyServerErrors, nn } from "@/lib/forms";
import type { ServerErrorResult } from "@/lib/forms";
import { fmtDate } from "@/lib/format";
import { intField } from "@/lib/schemas";
import { APPROVAL_STATUSES, COUNTRIES, COUNTRY_LABEL, PUBLISH_STATUSES } from "@/lib/types";
import type { ApprovalStatus, TestimonialDto } from "@/lib/types";
import { MediaField } from "@/components/shared/media-picker";
import { ModalForm } from "@/components/shared/modal-form";

const schema = z.object({
  studentName: z.string().trim().min(1, "Enter the student's name.").max(120, "Use at most 120 characters."),
  universityName: z.string().max(200, "Use at most 200 characters."),
  country: z.string(),
  feedback: z.string().trim().min(1, "Enter the testimonial text.").max(3000, "Use at most 3000 characters."),
  studentImageId: z.number().nullable(),
  isFeatured: z.boolean(),
  status: z.enum(PUBLISH_STATUSES),
  sortOrder: intField("Sort order"),
});
type Values = z.infer<typeof schema>;

const toValues = (t?: TestimonialDto | null): Values => ({
  studentName: t?.studentName ?? "", universityName: t?.universityName ?? "", country: t?.country ?? "", feedback: t?.feedback ?? "",
  studentImageId: t?.image?.id ?? null, isFeatured: t?.isFeatured ?? false, status: t?.status ?? "Draft", sortOrder: t?.sortOrder ?? 0,
});

export function visibilityOf(t: TestimonialDto): { visible: boolean; reason: string } {
  if (t.approvalStatus !== "Approved" && t.status !== "Published") return { visible: false, reason: `Not approved (${t.approvalStatus}) and not published` };
  if (t.approvalStatus !== "Approved") return { visible: false, reason: `Waiting for approval (${t.approvalStatus})` };
  if (t.status !== "Published") return { visible: false, reason: `Status is ${t.status}, not Published` };
  return { visible: true, reason: "Approved and Published" };
}

function TestimonialForm({ item, onClose, onSaved }: { item: TestimonialDto | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const { register, handleSubmit, control, setError, formState: { errors, isDirty, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(item) });
  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    const body = { studentName: v.studentName, universityName: nn(v.universityName), country: v.country || null, feedback: v.feedback, studentImageId: v.studentImageId, isFeatured: v.isFeatured, status: v.status, sortOrder: v.sortOrder };
    try {
      if (item) await apiSend("PUT", `/admin/testimonials/${item.id}`, body); else await apiSend("POST", "/admin/testimonials", body);
      toast.success(item ? "Testimonial saved." : "Testimonial created. It stays hidden until an Admin approves it.");
      onSaved();
    } catch (e) { setErr(applyServerErrors(e, setError)); }
  });
  return (
    <ModalForm open title={item ? "Edit testimonial" : "New testimonial"} onClose={onClose} onSubmit={submit} saving={isSubmitting} dirty={isDirty} summary={err.summary} general={err.general} size="lg">
      <Callout tone="warning" title="Visibility rule">A testimonial appears on the public website only when its approval is <strong>Approved</strong> AND its status is <strong>Published</strong>. New testimonials always start as Pending. Editing the wording of an approved testimonial as a Content Editor sends it back to Pending.</Callout>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Student name" required error={errors.studentName?.message} {...register("studentName")} />
        <Input label="University" error={errors.universityName?.message} {...register("universityName")} />
        <Select label="Destination" error={errors.country?.message} {...register("country")}><option value="">Not specified</option>{COUNTRIES.map((c) => <option key={c} value={c}>{COUNTRY_LABEL[c]}</option>)}</Select>
        <Select label="Publish status" error={errors.status?.message} {...register("status")}>{PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
      </div>
      <Textarea label="Testimonial text" required rows={5} hint="Only use real feedback given by the student with their permission." error={errors.feedback?.message} {...register("feedback")} />
      <Controller control={control} name="studentImageId" render={({ field }) => <MediaField label="Student photo (optional)" aspect="square" value={field.value} initial={item?.image} onChange={field.onChange} />} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Sort order" type="number" error={errors.sortOrder?.message} {...register("sortOrder", { valueAsNumber: true })} />
        <Checkbox label="Featured" hint="Featured testimonials are shown first." wrapperClassName="self-end pb-2" {...register("isFeatured")} />
      </div>
    </ModalForm>
  );
}

export function TestimonialsView() {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const canApprove = can("approve");
  const { values, page, set, clear, activeCount } = useUrlFilters(["q", "approval", "country"] as const);
  const [text, setText] = useSearchField(values.q, (q) => set({ q }));
  const [editing, setEditing] = useState<TestimonialDto | "new" | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const q = useQuery({ ...values, page }, (signal) => apiList<TestimonialDto>("/admin/testimonials", { search: values.q, approval: values.approval, country: values.country, page, pageSize: 20 }, signal));

  const setApproval = async (t: TestimonialDto, status: ApprovalStatus) => {
    setBusyId(t.id);
    try { await apiSend("PUT", `/admin/testimonials/${t.id}/approval`, { status }); toast.success(`Testimonial ${status.toLowerCase()}.`); q.refetch(); } catch (e) { toast.error(errorMessage(e)); } finally { setBusyId(null); }
  };
  const remove = async (t: TestimonialDto) => {
    if (!(await confirm({ title: "Delete testimonial?", message: <>This permanently deletes the testimonial from <strong>{t.studentName}</strong>. This cannot be undone.</>, confirmLabel: "Delete", danger: true }))) return;
    try { await apiSend("DELETE", `/admin/testimonials/${t.id}`); toast.success("Testimonial deleted."); q.refetch(); } catch (e) { toast.error(errorMessage(e)); }
  };

  const columns: Column<TestimonialDto>[] = [
    { key: "student", header: "Student", cell: (t) => <span className="flex items-center gap-1.5"><span className="font-medium">{t.studentName}</span>{t.isFeatured && <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" aria-label="Featured" />}</span> },
    { key: "feedback", header: "Testimonial", hideOnTablet: true, cell: (t) => <span className="line-clamp-2 max-w-sm text-slate-600">{t.feedback}</span> },
    { key: "uni", header: "University / destination", cell: (t) => <span className="block text-xs"><span className="block text-sm">{t.universityName ?? "—"}</span><span className="text-slate-500">{t.country ? COUNTRY_LABEL[t.country] : ""}</span></span> },
    { key: "approval", header: "Approval", cell: (t) => <span className="block"><StatusBadge status={t.approvalStatus} />{t.approvedAt && <span className="mt-0.5 block text-[11px] text-slate-500">{fmtDate(t.approvedAt)}{t.approvedBy ? ` · ${t.approvedBy}` : ""}</span>}</span> },
    { key: "status", header: "Status", hideOnTablet: true, cell: (t) => <StatusBadge status={t.status} /> },
    { key: "public", header: "On public site?", cell: (t) => { const v = visibilityOf(t); return <Badge tone={v.visible ? "green" : "gray"} title={v.reason}>{v.visible ? <><Eye className="h-3 w-3" aria-hidden="true" />Visible</> : <><EyeOff className="h-3 w-3" aria-hidden="true" />Hidden</>}</Badge>; } },
    { key: "actions", header: <span className="sr-only">Actions</span>, className: "whitespace-nowrap text-right", cell: (t) => (
      <div className="flex justify-end gap-1">
        {canApprove && t.approvalStatus !== "Approved" && <Button size="sm" variant="secondary" title="Approve" loading={busyId === t.id} onClick={() => setApproval(t, "Approved")} aria-label={`Approve testimonial from ${t.studentName}`}><Check className="h-3.5 w-3.5 text-green-700" aria-hidden="true" /><span className="hidden 2xl:inline">Approve</span></Button>}
        {canApprove && t.approvalStatus !== "Rejected" && <Button size="sm" variant="secondary" title="Reject" loading={busyId === t.id} onClick={() => setApproval(t, "Rejected")} aria-label={`Reject testimonial from ${t.studentName}`}><X className="h-3.5 w-3.5 text-red-700" aria-hidden="true" /><span className="hidden 2xl:inline">Reject</span></Button>}
        <Button size="icon" variant="ghost" aria-label={`Edit testimonial from ${t.studentName}`} onClick={() => setEditing(t)}><Pencil className="h-4 w-4" /></Button>
        <Button size="icon" variant="danger-ghost" aria-label={`Delete testimonial from ${t.studentName}`} onClick={() => remove(t)}><Trash2 className="h-4 w-4" /></Button>
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Testimonials" description="Real student feedback. Nothing is shown publicly until it is approved and published."
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" aria-hidden="true" />New testimonial</Button>} />
      <div className="mb-4"><Callout tone="warning" title="Both conditions are required">A testimonial is shown on the website only when <strong>Approval = Approved</strong> AND <strong>Status = Published</strong>.{!canApprove && " Only an Admin or SuperAdmin can approve or reject testimonials."}</Callout></div>
      <Toolbar>
        <SearchInput value={text} onChange={setText} placeholder="Name, university or text…" className="w-full sm:w-72" />
        <FilterSelect label="Filter by approval" value={values.approval} onChange={(v) => set({ approval: v })}><option value="">All approvals</option>{APPROVAL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</FilterSelect>
        <FilterSelect label="Filter by destination" value={values.country} onChange={(v) => set({ country: v })}><option value="">All destinations</option>{COUNTRIES.map((c) => <option key={c} value={c}>{COUNTRY_LABEL[c]}</option>)}</FilterSelect>
        {(activeCount > 0 || text) && <Button variant="ghost" size="sm" onClick={() => { clear(); setText(""); }}>Clear filters</Button>}
      </Toolbar>
      <DataTable caption="Testimonials" columns={columns} rows={q.data?.items} rowKey={(t) => t.id} loading={q.loading} fetching={q.loading && !!q.data} error={q.error} onRetry={q.refetch}
        empty={<EmptyState title="No testimonials found" description={activeCount || values.q ? "Try removing a filter." : "Add a real student testimonial to get started."} />} />
      <Pagination meta={q.data?.meta} onPage={(p) => set({ page: p })} />
      {editing && <TestimonialForm key={editing === "new" ? "new" : editing.id} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); q.refetch(); }} />}
    </>
  );
}

