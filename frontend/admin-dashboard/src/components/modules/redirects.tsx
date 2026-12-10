"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Badge, DataTable, EmptyState, FilterSelect, PageHeader, Pagination, SearchInput, Toolbar, paginateLocal } from "@/components/ui/data";
import type { Column } from "@/components/ui/data";
import { Checkbox, Input, Select } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { apiGet, apiSend, errorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/forms";
import type { ServerErrorResult } from "@/lib/forms";
import type { RedirectDto } from "@/lib/types";
import { ModalForm } from "@/components/shared/modal-form";

const schema = z.object({
  fromPath: z.string().trim().min(1, "Enter the old path.").max(400, "Use at most 400 characters.").refine((v) => v.startsWith("/"), "Must start with “/”."),
  toPath: z.string().trim().min(1, "Enter the new path or URL.").max(500, "Use at most 500 characters.").refine((v) => v.startsWith("/") || v.startsWith("https://"), "Must be a site path starting with “/” or an https:// URL."),
  statusCode: z.number(),
  isActive: z.boolean(),
}).refine((v) => v.fromPath.toLowerCase() !== v.toPath.toLowerCase(), { path: ["toPath"], message: "From and To must differ." });
type Values = z.infer<typeof schema>;

function RedirectForm({ item, onClose, onSaved }: { item: RedirectDto | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const { register, handleSubmit, setError, formState: { errors, isDirty, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema), defaultValues: { fromPath: item?.fromPath ?? "", toPath: item?.toPath ?? "", statusCode: item?.statusCode ?? 301, isActive: item?.isActive ?? true },
  });
  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    try {
      if (item) await apiSend("PUT", `/admin/redirects/${item.id}`, v); else await apiSend("POST", "/admin/redirects", v);
      toast.success(item ? "Redirect saved." : "Redirect created."); onSaved();
    } catch (e) { setErr(applyServerErrors(e, setError)); }
  });
  return (
    <ModalForm open title={item ? "Edit redirect" : "New redirect"} onClose={onClose} onSubmit={submit} saving={isSubmitting} dirty={isDirty} summary={err.summary} general={err.general}>
      <Input label="From path" required placeholder="/old-page" hint="The old public path, starting with /" error={errors.fromPath?.message} {...register("fromPath")} />
      <Input label="To" required placeholder="/new-page" hint="A site path (/…) or a full https:// URL" error={errors.toPath?.message} {...register("toPath")} />
      <Select label="Type" error={errors.statusCode?.message} {...register("statusCode", { valueAsNumber: true })}>
        <option value={301}>301 · Permanent</option><option value={308}>308 · Permanent (keeps method)</option><option value={302}>302 · Temporary</option><option value={307}>307 · Temporary (keeps method)</option>
      </Select>
      <Checkbox label="Active" {...register("isActive")} />
    </ModalForm>
  );
}

export function RedirectsView() {
  const toast = useToast();
  const confirm = useConfirm();
  const { values, page, set } = useUrlFilters(["q", "active"] as const);
  const [editing, setEditing] = useState<RedirectDto | "new" | null>(null);
  const q = useQuery("redirects", (signal) => apiGet<RedirectDto[]>("/admin/redirects", undefined, signal));
  const needle = values.q.toLowerCase();
  const filtered = (q.data ?? []).filter((r) => (!needle || r.fromPath.toLowerCase().includes(needle) || r.toPath.toLowerCase().includes(needle)) && (!values.active || String(r.isActive) === values.active));
  const pageData = paginateLocal(filtered, page, 25);

  const remove = async (r: RedirectDto) => {
    if (!(await confirm({ title: "Delete redirect?", message: <>Visitors to <code className="break-all">{r.fromPath}</code> will no longer be redirected.</>, confirmLabel: "Delete", danger: true }))) return;
    try { await apiSend("DELETE", `/admin/redirects/${r.id}`); toast.success("Redirect deleted."); q.refetch(); } catch (e) { toast.error(errorMessage(e)); }
  };

  const columns: Column<RedirectDto>[] = [
    { key: "from", header: "From", cell: (r) => <code className="block max-w-sm break-all text-xs">{r.fromPath}</code> },
    { key: "to", header: "To", cell: (r) => <code className="block max-w-sm break-all text-xs">{r.toPath}</code> },
    { key: "code", header: "Type", cell: (r) => <Badge tone={r.statusCode === 301 || r.statusCode === 308 ? "navy" : "amber"}>{r.statusCode}</Badge> },
    { key: "active", header: "Active", cell: (r) => <Badge tone={r.isActive ? "green" : "gray"}>{r.isActive ? "Active" : "Disabled"}</Badge> },
    { key: "actions", header: <span className="sr-only">Actions</span>, className: "whitespace-nowrap text-right", cell: (r) => (
      <div className="flex justify-end gap-1">
        <Button size="icon" variant="ghost" aria-label={`Edit redirect from ${r.fromPath}`} onClick={() => setEditing(r)}><Pencil className="h-4 w-4" /></Button>
        <Button size="icon" variant="danger-ghost" aria-label={`Delete redirect from ${r.fromPath}`} onClick={() => remove(r)}><Trash2 className="h-4 w-4" /></Button>
      </div>
    ) },
  ];
  return (
    <>
      <PageHeader title="Redirects" description="Send visitors from old URLs to the right page. The public website applies these automatically."
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" aria-hidden="true" />New redirect</Button>} />
      <Toolbar>
        <SearchInput value={values.q} onChange={(v) => set({ q: v })} placeholder="Search paths…" className="w-full sm:w-72" />
        <FilterSelect label="Filter by state" value={values.active} onChange={(v) => set({ active: v })}><option value="">All</option><option value="true">Active</option><option value="false">Disabled</option></FilterSelect>
      </Toolbar>
      <DataTable caption="Redirects" columns={columns} rows={q.data ? pageData.rows : undefined} rowKey={(r) => r.id} loading={q.loading} error={q.error} onRetry={q.refetch} empty={<EmptyState title="No redirects found" />} />
      <Pagination meta={q.data ? pageData.meta : undefined} onPage={(p) => set({ page: p })} />
      {editing && <RedirectForm key={editing === "new" ? "new" : editing.id} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); q.refetch(); }} />}
    </>
  );
}
