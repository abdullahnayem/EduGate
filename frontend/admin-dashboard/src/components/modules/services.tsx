"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { Controller, FormProvider, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, buttonClass } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Card, DataTable, EmptyState, ErrorState, FilterSelect, PageHeader, PageSkeleton, Pagination, SearchInput, StatusBadge, Toolbar, paginateLocal } from "@/components/ui/data";
import type { Column } from "@/components/ui/data";
import { FormSection, Input, Select, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { apiGet, apiSend, errorMessage } from "@/lib/api";
import { applyServerErrors, nn, nnHtml } from "@/lib/forms";
import type { ServerErrorResult } from "@/lib/forms";
import { intField, seoSchema, seoToApi, seoToForm, slugField } from "@/lib/schemas";
import { PUBLISH_STATUSES } from "@/lib/types";
import type { ServiceDto } from "@/lib/types";
import { FormErrorBanner, SeoFields, StickyActions } from "@/components/shared/form-bits";
import { MediaField } from "@/components/shared/media-picker";
import { RichTextEditor } from "@/components/shared/rich-text-editor";

export function ServicesList() {
  const toast = useToast();
  const confirm = useConfirm();
  const { values, page, set } = useUrlFilters(["q", "status"] as const);
  const q = useQuery("services", (signal) => apiGet<ServiceDto[]>("/admin/services", undefined, signal));
  const needle = values.q.toLowerCase();
  const filtered = (q.data ?? []).filter((s) => (!needle || s.title.toLowerCase().includes(needle) || (s.summary ?? "").toLowerCase().includes(needle)) && (!values.status || s.status === values.status));
  const pageData = paginateLocal(filtered, page);

  const remove = async (s: ServiceDto) => {
    if (!(await confirm({ title: "Delete service?", message: <>Permanently delete <strong>{s.title}</strong>? Set it to Draft instead if you only want to hide it.</>, confirmLabel: "Delete", danger: true }))) return;
    try { await apiSend("DELETE", `/admin/services/${s.id}`); toast.success("Service deleted."); q.refetch(); } catch (e) { toast.error(errorMessage(e)); }
  };
  const columns: Column<ServiceDto>[] = [
    { key: "title", header: "Service", cell: (s) => s.title },
    { key: "summary", header: "Summary", hideOnTablet: true, cell: (s) => <span className="line-clamp-2 max-w-md text-slate-600">{s.summary}</span> },
    { key: "offer", header: "Offerings", className: "tabular-nums", cell: (s) => s.offerings.length },
    { key: "sort", header: "Order", className: "tabular-nums", cell: (s) => s.sortOrder },
    { key: "status", header: "Status", cell: (s) => <StatusBadge status={s.status} /> },
    { key: "actions", header: <span className="sr-only">Actions</span>, className: "whitespace-nowrap text-right", cell: (s) => (
      <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
        <Link href={`/services/${s.id}`} className={buttonClass("ghost", "icon")} aria-label={`Edit ${s.title}`}><Pencil className="h-4 w-4" /></Link>
        <Button size="icon" variant="danger-ghost" aria-label={`Delete ${s.title}`} onClick={() => remove(s)}><Trash2 className="h-4 w-4" /></Button>
      </div>
    ) },
  ];
  return (
    <>
      <PageHeader title="Services" description="What EduGate offers students."
        actions={<Link href="/services/new" className={buttonClass("primary")}><Plus className="h-4 w-4" aria-hidden="true" />New service</Link>} />
      <Toolbar>
        <SearchInput value={values.q} onChange={(v) => set({ q: v })} placeholder="Search services…" className="w-full sm:w-72" />
        <FilterSelect label="Filter by status" value={values.status} onChange={(v) => set({ status: v })}><option value="">All statuses</option>{PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</FilterSelect>
      </Toolbar>
      <DataTable caption="Services" columns={columns} rows={q.data ? pageData.rows : undefined} rowKey={(s) => s.id} rowHref={(s) => `/services/${s.id}`} loading={q.loading} error={q.error} onRetry={q.refetch} empty={<EmptyState title="No services found" />} />
      <Pagination meta={q.data ? pageData.meta : undefined} onPage={(p) => set({ page: p })} />
    </>
  );
}

const schema = z.object({
  title: z.string().trim().min(1, "Enter the service title.").max(150, "Use at most 150 characters."),
  slug: slugField(150),
  summary: z.string().max(600, "Use at most 600 characters."),
  descriptionHtml: z.string().max(100000, "Too long."),
  icon: z.string().max(40, "Use at most 40 characters."),
  offerings: z.array(z.object({ value: z.string().max(200, "Use at most 200 characters.") })).max(20, "At most 20 offerings."),
  imageMediaId: z.number().nullable(),
  sortOrder: intField("Sort order"),
  status: z.enum(PUBLISH_STATUSES),
  seo: seoSchema,
});
type Values = z.infer<typeof schema>;
const toValues = (s: ServiceDto | null): Values => ({
  title: s?.title ?? "", slug: s?.slug ?? "", summary: s?.summary ?? "", descriptionHtml: s?.descriptionHtml ?? "", icon: s?.icon ?? "", offerings: (s?.offerings ?? []).map((value) => ({ value })),
  imageMediaId: s?.image?.id ?? null, sortOrder: s?.sortOrder ?? 0, status: s?.status ?? "Draft", seo: seoToForm(s?.seo),
});

function ServiceForm({ detail, onSaved }: { detail: ServiceDto | null; onSaved: (s: ServiceDto) => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(detail) });
  const { register, handleSubmit, control, setError, reset, formState: { errors, isDirty, isSubmitting } } = form;
  const { fields, append, remove } = useFieldArray({ control, name: "offerings" });
  useUnsavedGuard(isDirty);
  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    const body = { title: v.title, slug: nn(v.slug), summary: nn(v.summary), descriptionHtml: nnHtml(v.descriptionHtml), icon: nn(v.icon), offerings: v.offerings.map((o) => o.value.trim()).filter(Boolean), imageMediaId: v.imageMediaId, sortOrder: v.sortOrder, status: v.status, seo: seoToApi(v.seo) };
    try {
      const saved = detail ? await apiSend<ServiceDto>("PUT", `/admin/services/${detail.id}`, body) : await apiSend<ServiceDto>("POST", "/admin/services", body);
      toast.success(detail ? "Service saved." : "Service created."); reset(toValues(saved)); onSaved(saved);
    } catch (e) { setErr(applyServerErrors(e, setError)); }
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <FormErrorBanner summary={err.summary} general={err.general} />
        <FormSection title="Service">
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Title" required error={errors.title?.message} {...register("title")} />
            <Input label="URL slug" hint="Leave empty to generate from the title." error={errors.slug?.message} {...register("slug")} />
            <Textarea label="Summary" rows={3} wrapperClassName="md:col-span-2" error={errors.summary?.message} {...register("summary")} />
            <Input label="Icon name" hint="A Lucide icon name such as compass or graduation-cap." error={errors.icon?.message} {...register("icon")} />
            <Select label="Publish status" {...register("status")}>{PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
            <Input label="Sort order" type="number" error={errors.sortOrder?.message} {...register("sortOrder", { valueAsNumber: true })} />
            <Controller control={control} name="imageMediaId" render={({ field }) => <MediaField label="Image (optional)" value={field.value} initial={detail?.image} onChange={field.onChange} />} />
          </div>
          <Controller control={control} name="descriptionHtml" render={({ field }) => <RichTextEditor label="Description" value={field.value} onChange={field.onChange} error={errors.descriptionHtml?.message} />} />
        </FormSection>
        <FormSection title="Offerings" description="Short bullet points shown with the service (up to 20).">
          <ul className="grid gap-2">
            {fields.map((f, i) => (
              <li key={f.id} className="flex items-start gap-2">
                <Input aria-label={`Offering ${i + 1}`} wrapperClassName="flex-1" error={errors.offerings?.[i]?.value?.message} {...register(`offerings.${i}.value`)} />
                <Button size="icon" variant="danger-ghost" className="mt-0.5" aria-label={`Remove offering ${i + 1}`} onClick={() => remove(i)}><X className="h-4 w-4" /></Button>
              </li>
            ))}
          </ul>
          <div><Button variant="secondary" size="sm" disabled={fields.length >= 20} onClick={() => append({ value: "" })}><Plus className="h-3.5 w-3.5" aria-hidden="true" />Add offering</Button></div>
        </FormSection>
        <SeoFields ogInitial={detail?.seo?.ogImage} />
        <StickyActions dirty={isDirty} saving={isSubmitting} saveLabel={detail ? "Save changes" : "Create service"} />
      </form>
    </FormProvider>
  );
}

export function ServiceEditor({ id }: { id: number | null }) {
  const router = useRouter();
  const q = useQuery(["service", id], (signal) => apiGet<ServiceDto>(`/admin/services/${id}`, undefined, signal), { enabled: id !== null });
  const d = q.data ?? null;
  if (id !== null && q.error && !d) return <><PageHeader title="Service" back={{ href: "/services", label: "All services" }} /><Card padded={false}><ErrorState error={q.error} onRetry={q.refetch} /></Card></>;
  if (id !== null && !d) return <PageSkeleton />;
  return (
    <>
      <PageHeader back={{ href: "/services", label: "All services" }} title={d ? d.title : "New service"} />
      <ServiceForm key={d ? `${d.id}-${d.title}-${d.status}-${d.sortOrder}` : "new"} detail={d} onSaved={(s) => { if (id === null) router.replace(`/services/${s.id}`); else q.setData(() => s); }} />
    </>
  );
}
