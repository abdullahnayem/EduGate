"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { DataTable, EmptyState, FilterSelect, PageHeader, Pagination, SearchInput, StatusBadge, Toolbar } from "@/components/ui/data";
import type { Column } from "@/components/ui/data";
import { Input, Select } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useSearchField } from "@/hooks/use-search-field";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { apiGet, apiList, apiSend, errorMessage } from "@/lib/api";
import { applyServerErrors } from "@/lib/forms";
import type { ServerErrorResult } from "@/lib/forms";
import { PUBLISH_STATUSES } from "@/lib/types";
import type { DestinationSummary, FaqDto } from "@/lib/types";
import { RichTextEditor } from "@/components/shared/rich-text-editor";
import { ModalForm } from "@/components/shared/modal-form";
import { Controller } from "react-hook-form";

const schema = z.object({
  category: z.string().trim().min(1, "Enter a category.").max(80, "Use at most 80 characters."),
  question: z.string().trim().min(1, "Enter the question.").max(400, "Use at most 400 characters."),
  answerHtml: z.string().min(1, "Enter the answer.").max(20000, "The answer is too long."),
  destinationId: z.string(),
  sortOrder: z.string().refine((v) => v === "" || /^-?\d+$/.test(v), "Sort order must be a whole number."),
  status: z.enum(PUBLISH_STATUSES),
});
type Values = z.infer<typeof schema>;

function FaqForm({ item, destinations, categories, onClose, onSaved }: { item: FaqDto | null; destinations: DestinationSummary[]; categories: string[]; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const { register, handleSubmit, control, setError, formState: { errors, isDirty, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { category: item?.category ?? "General", question: item?.question ?? "", answerHtml: item?.answerHtml ?? "", destinationId: item?.destinationId ? String(item.destinationId) : "", sortOrder: item ? String(item.sortOrder) : "", status: item?.status ?? "Draft" },
  });
  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    const body = { category: v.category, question: v.question, answerHtml: v.answerHtml, destinationId: v.destinationId ? Number(v.destinationId) : null, sortOrder: v.sortOrder === "" ? null : Number(v.sortOrder), status: v.status };
    try {
      if (item) await apiSend("PUT", `/admin/faqs/${item.id}`, body); else await apiSend("POST", "/admin/faqs", body);
      toast.success(item ? "FAQ saved." : "FAQ created."); onSaved();
    } catch (e) { setErr(applyServerErrors(e, setError)); }
  });
  return (
    <ModalForm open title={item ? "Edit FAQ" : "New FAQ"} onClose={onClose} onSubmit={submit} saving={isSubmitting} dirty={isDirty} summary={err.summary} general={err.general} size="lg">
      <Input label="Question" required error={errors.question?.message} {...register("question")} />
      <Controller control={control} name="answerHtml" render={({ field }) => <RichTextEditor label="Answer" required value={field.value} onChange={field.onChange} error={errors.answerHtml?.message} minHeight="9rem" />} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Input label="Category" required list="faq-categories" error={errors.category?.message} {...register("category")} />
          <datalist id="faq-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <Select label="Destination (optional)" hint="Leave empty for a general FAQ." {...register("destinationId")}><option value="">General (all destinations)</option>{destinations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select>
        <Input label="Sort order" type="number" hint="Leave empty to add at the end." error={errors.sortOrder?.message} {...register("sortOrder")} />
        <Select label="Status" {...register("status")}>{PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
      </div>
    </ModalForm>
  );
}

export function FaqsView() {
  const toast = useToast();
  const confirm = useConfirm();
  const { values, page, set, clear, activeCount } = useUrlFilters(["q", "category", "destination", "status"] as const);
  const [text, setText] = useSearchField(values.q, (q) => set({ q }));
  const [editing, setEditing] = useState<FaqDto | "new" | null>(null);
  const dest = useQuery("destinations", (signal) => apiGet<DestinationSummary[]>("/admin/destinations", undefined, signal));
  const cats = useQuery("faq-categories", async (signal) => { const r = await apiList<FaqDto>("/admin/faqs", { pageSize: 100 }, signal); return [...new Set(r.items.map((f) => f.category))].sort(); });
  const q = useQuery({ ...values, page }, (signal) => apiList<FaqDto>("/admin/faqs", { search: values.q, category: values.category, destinationId: values.destination, status: values.status, page, pageSize: 20 }, signal));
  const destName = (id: number | null) => (id ? dest.data?.find((d) => d.id === id)?.name ?? `#${id}` : "General");

  const remove = async (f: FaqDto) => {
    if (!(await confirm({ title: "Delete FAQ?", message: <>Permanently delete “{f.question}”?</>, confirmLabel: "Delete", danger: true }))) return;
    try { await apiSend("DELETE", `/admin/faqs/${f.id}`); toast.success("FAQ deleted."); q.refetch(); } catch (e) { toast.error(errorMessage(e)); }
  };

  const columns: Column<FaqDto>[] = [
    { key: "q", header: "Question", cell: (f) => <span className="block max-w-xl font-medium">{f.question}</span> },
    { key: "cat", header: "Category", cell: (f) => f.category },
    { key: "dest", header: "Destination", hideOnTablet: true, cell: (f) => destName(f.destinationId) },
    { key: "sort", header: "Order", className: "tabular-nums", cell: (f) => f.sortOrder },
    { key: "status", header: "Status", cell: (f) => <StatusBadge status={f.status} /> },
    { key: "actions", header: <span className="sr-only">Actions</span>, className: "whitespace-nowrap text-right", cell: (f) => (
      <div className="flex justify-end gap-1">
        <Button size="icon" variant="ghost" aria-label={`Edit FAQ: ${f.question}`} onClick={() => setEditing(f)}><Pencil className="h-4 w-4" /></Button>
        <Button size="icon" variant="danger-ghost" aria-label={`Delete FAQ: ${f.question}`} onClick={() => remove(f)}><Trash2 className="h-4 w-4" /></Button>
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="FAQs" description="Frequently asked questions shown on the site. General FAQs apply to all destinations; destination FAQs appear on that destination page."
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" aria-hidden="true" />New FAQ</Button>} />
      <Toolbar>
        <SearchInput value={text} onChange={setText} placeholder="Search questions and answers…" className="w-full sm:w-72" />
        <FilterSelect label="Filter by category" value={values.category} onChange={(v) => set({ category: v })}><option value="">All categories</option>{(cats.data ?? []).map((c) => <option key={c} value={c}>{c}</option>)}</FilterSelect>
        <FilterSelect label="Filter by destination" value={values.destination} onChange={(v) => set({ destination: v })}><option value="">All destinations</option>{(dest.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</FilterSelect>
        <FilterSelect label="Filter by status" value={values.status} onChange={(v) => set({ status: v })}><option value="">All statuses</option>{PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</FilterSelect>
        {(activeCount > 0 || text) && <Button variant="ghost" size="sm" onClick={() => { clear(); setText(""); }}>Clear filters</Button>}
      </Toolbar>
      <DataTable caption="FAQs" columns={columns} rows={q.data?.items} rowKey={(f) => f.id} loading={q.loading} fetching={q.loading && !!q.data} error={q.error} onRetry={q.refetch}
        empty={<EmptyState title="No FAQs found" description={activeCount || values.q ? "Try removing a filter." : "Add your first FAQ."} />} />
      <Pagination meta={q.data?.meta} onPage={(p) => set({ page: p })} />
      {editing && <FaqForm key={editing === "new" ? "new" : editing.id} item={editing === "new" ? null : editing} destinations={dest.data ?? []} categories={cats.data ?? []} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); q.refetch(); cats.refetch(); }} />}
    </>
  );
}
