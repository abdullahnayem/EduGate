"use client";

import { useState } from "react";
import { BadgeCheck, Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Badge, Callout, DataTable, EmptyState, Pagination, SearchInput, StatusBadge, Toolbar, PageHeader, paginateLocal } from "@/components/ui/data";
import type { Column } from "@/components/ui/data";
import { Input, Select, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { apiGet, apiSend, errorMessage } from "@/lib/api";
import { applyServerErrors, nn } from "@/lib/forms";
import type { ServerErrorResult } from "@/lib/forms";
import { fmtDate } from "@/lib/format";
import { intField } from "@/lib/schemas";
import { PUBLISH_STATUSES } from "@/lib/types";
import type { StatisticDto } from "@/lib/types";
import { ModalForm } from "@/components/shared/modal-form";

const schema = z.object({
  label: z.string().trim().min(1, "Enter a label.").max(120, "Use at most 120 characters."),
  value: z.string().trim().min(1, "Enter the value, e.g. 95%").max(40, "Use at most 40 characters."),
  description: z.string().max(300, "Use at most 300 characters."),
  sourceNote: z.string().max(500, "Use at most 500 characters."),
  status: z.enum(PUBLISH_STATUSES),
  sortOrder: intField("Sort order"),
});
type Values = z.infer<typeof schema>;

function StatForm({ item, onClose, onSaved }: { item: StatisticDto | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const { register, handleSubmit, setError, formState: { errors, isDirty, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { label: item?.label ?? "", value: item?.value ?? "", description: item?.description ?? "", sourceNote: item?.sourceNote ?? "", status: item?.status ?? "Draft", sortOrder: item?.sortOrder ?? 0 },
  });
  const verified = item?.isVerified ?? false;
  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    const body = { label: v.label, value: v.value, description: nn(v.description), sourceNote: nn(v.sourceNote), status: v.status, sortOrder: v.sortOrder };
    try {
      if (item) await apiSend("PUT", `/admin/statistics/${item.id}`, body); else await apiSend("POST", "/admin/statistics", body);
      toast.success(item ? "Statistic saved." : "Statistic created as an unverified draft.");
      onSaved();
    } catch (e) { setErr(applyServerErrors(e, setError)); }
  });
  return (
    <ModalForm open title={item ? "Edit statistic" : "New statistic"} onClose={onClose} onSubmit={submit} saving={isSubmitting} dirty={isDirty} summary={err.summary} general={err.general}>
      <Callout tone="warning" title="Unverified statistics never show publicly">A statistic is public only when it is <strong>Verified</strong> by an Admin AND <strong>Published</strong>. {item ? "Changing the label or value resets verification and returns it to Draft." : "New statistics always start as unverified drafts."}</Callout>
      <Input label="Label" required hint="e.g. Students counselled" error={errors.label?.message} {...register("label")} />
      <Input label="Value" required hint="Shown as written, e.g. 1,200+ or 95%" error={errors.value?.message} {...register("value")} />
      <Textarea label="Description" rows={2} error={errors.description?.message} {...register("description")} />
      <Textarea label="Source / evidence note" rows={3} hint="Where does this number come from? An Admin needs this note to verify it." error={errors.sourceNote?.message} {...register("sourceNote")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Status" error={errors.status?.message} hint={verified ? undefined : "Can only be Published once verified."} {...register("status")}>
          {PUBLISH_STATUSES.map((s) => <option key={s} value={s} disabled={s === "Published" && !verified}>{s}</option>)}
        </Select>
        <Input label="Sort order" type="number" error={errors.sortOrder?.message} {...register("sortOrder", { valueAsNumber: true })} />
      </div>
    </ModalForm>
  );
}

export function StatisticsView() {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const canVerify = can("approve");
  const { values, page, set } = useUrlFilters(["q"] as const);
  const [editing, setEditing] = useState<StatisticDto | "new" | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const q = useQuery("statistics", (signal) => apiGet<StatisticDto[]>("/admin/statistics", undefined, signal));

  const needle = values.q.toLowerCase();
  const filtered = (q.data ?? []).filter((s) => !needle || s.label.toLowerCase().includes(needle) || s.value.toLowerCase().includes(needle));
  const pageData = paginateLocal(filtered, page);

  const verify = async (s: StatisticDto, verified: boolean) => {
    if (verified && !s.sourceNote?.trim()) { toast.error("Add a source / evidence note (use Edit) before verifying this statistic."); return; }
    setBusyId(s.id);
    try { await apiSend("PUT", `/admin/statistics/${s.id}/verification`, { verified }); toast.success(verified ? "Statistic verified." : "Verification removed; statistic returned to Draft."); q.refetch(); } catch (e) { toast.error(errorMessage(e)); } finally { setBusyId(null); }
  };
  const remove = async (s: StatisticDto) => {
    if (!(await confirm({ title: "Delete statistic?", message: <>Permanently delete <strong>{s.label}: {s.value}</strong>?</>, confirmLabel: "Delete", danger: true }))) return;
    try { await apiSend("DELETE", `/admin/statistics/${s.id}`); toast.success("Statistic deleted."); q.refetch(); } catch (e) { toast.error(errorMessage(e)); }
  };

  const columns: Column<StatisticDto>[] = [
    { key: "label", header: "Statistic", cell: (s) => <span className="block"><span className="block font-medium">{s.label}</span>{s.description && <span className="block text-xs text-slate-500">{s.description}</span>}</span> },
    { key: "value", header: "Value", className: "whitespace-nowrap text-base font-bold tabular-nums text-navy-900", cell: (s) => s.value },
    { key: "source", header: "Source note", hideOnTablet: true, cell: (s) => <span className="line-clamp-2 max-w-xs text-xs text-slate-600">{s.sourceNote ?? <em className="text-amber-700">No source recorded</em>}</span> },
    { key: "verified", header: "Verification", cell: (s) => s.isVerified ? <span className="block"><Badge tone="green"><BadgeCheck className="h-3 w-3" aria-hidden="true" />Verified</Badge><span className="mt-0.5 block text-[11px] text-slate-500">{fmtDate(s.verifiedAt)}{s.verifiedBy ? ` · ${s.verifiedBy}` : ""}</span></span> : <Badge tone="amber"><ShieldAlert className="h-3 w-3" aria-hidden="true" />Unverified, not public</Badge> },
    { key: "status", header: "Status", cell: (s) => <StatusBadge status={s.status} /> },
    { key: "actions", header: <span className="sr-only">Actions</span>, className: "whitespace-nowrap text-right", cell: (s) => (
      <div className="flex justify-end gap-1">
        {canVerify && (s.isVerified
          ? <Button size="sm" variant="secondary" loading={busyId === s.id} onClick={() => verify(s, false)}>Unverify</Button>
          : <Button size="sm" variant="secondary" loading={busyId === s.id} onClick={() => verify(s, true)}><BadgeCheck className="h-3.5 w-3.5 text-green-700" aria-hidden="true" />Verify</Button>)}
        <Button size="icon" variant="ghost" aria-label={`Edit ${s.label}`} onClick={() => setEditing(s)}><Pencil className="h-4 w-4" /></Button>
        <Button size="icon" variant="danger-ghost" aria-label={`Delete ${s.label}`} onClick={() => remove(s)}><Trash2 className="h-4 w-4" /></Button>
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Statistics" description="Headline numbers for the website. Every figure must be evidenced and verified before it can be published."
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" aria-hidden="true" />New statistic</Button>} />
      <div className="mb-4"><Callout tone="warning" title="Unverified statistics never appear on the public site">A statistic is shown publicly only when it is Verified AND Published. {canVerify ? "As an Admin you can verify a statistic once its source note is filled in." : "Only an Admin or SuperAdmin can verify statistics."}</Callout></div>
      <Toolbar><SearchInput value={values.q} onChange={(v) => set({ q: v })} placeholder="Search label or value…" className="w-full sm:w-72" /></Toolbar>
      <DataTable caption="Statistics" columns={columns} rows={q.data ? pageData.rows : undefined} rowKey={(s) => s.id} loading={q.loading} error={q.error} onRetry={q.refetch}
        empty={<EmptyState title="No statistics" description={values.q ? "No match for your search." : "Add a statistic and record its source."} />} />
      <Pagination meta={q.data ? pageData.meta : undefined} onPage={(p) => set({ page: p })} />
      {editing && <StatForm key={editing === "new" ? "new" : editing.id} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); q.refetch(); }} />}
    </>
  );
}
