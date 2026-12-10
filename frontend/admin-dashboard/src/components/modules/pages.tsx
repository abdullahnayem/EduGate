"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Pencil } from "lucide-react";
import { Controller, FormProvider, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { buttonClass } from "@/components/ui/button";
import { Badge, Card, DataTable, EmptyState, ErrorState, PageHeader, PageSkeleton, StatusBadge } from "@/components/ui/data";
import type { Column } from "@/components/ui/data";
import { Checkbox, FormSection, Input, Select, Textarea } from "@/components/ui/form";
import { cn } from "@/components/ui/cn";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { apiGet, apiSend } from "@/lib/api";
import { applyServerErrors, nn, nnHtml } from "@/lib/forms";
import type { ServerErrorResult } from "@/lib/forms";
import { fmtDateTime } from "@/lib/format";
import { intField, seoSchema, seoToApi, seoToForm } from "@/lib/schemas";
import { PUBLISH_STATUSES } from "@/lib/types";
import type { PageDetail, PageListItem } from "@/lib/types";
import { FormErrorBanner, SeoFields, StickyActions } from "@/components/shared/form-bits";
import { MediaField } from "@/components/shared/media-picker";
import { RichTextEditor } from "@/components/shared/rich-text-editor";

export function PagesList() {
  const q = useQuery("pages", (signal) => apiGet<PageListItem[]>("/admin/pages", undefined, signal));
  const columns: Column<PageListItem>[] = [
    { key: "title", header: "Page", cell: (p) => p.title },
    { key: "slug", header: "Path", cell: (p) => <code className="text-xs">{p.slug === "home" ? "/" : `/${p.slug}`}</code> },
    { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
    { key: "updated", header: "Last updated", className: "text-slate-600", cell: (p) => fmtDateTime(p.updatedAt) },
    { key: "edit", header: <span className="sr-only">Edit</span>, className: "text-right", cell: (p) => <Link href={`/pages/${p.id}`} className={buttonClass("ghost", "sm")} aria-label={`Edit ${p.title}`}><Pencil className="h-3.5 w-3.5" aria-hidden="true" />Edit</Link> },
  ];
  return (
    <>
      <PageHeader title="Pages" description="Home, About, Contact and policy pages. You can edit their content and sections; page addresses are fixed." />
      <DataTable caption="Pages" columns={columns} rows={q.data} rowKey={(p) => p.id} rowHref={(p) => `/pages/${p.id}`} loading={q.loading} error={q.error} onRetry={q.refetch} empty={<EmptyState title="No pages" />} />
    </>
  );
}

const sectionSchema = z.object({
  id: z.number(), key: z.string(),
  title: z.string().max(200, "Use at most 200 characters."),
  subtitle: z.string().max(500, "Use at most 500 characters."),
  bodyHtml: z.string().max(100000, "Too long."),
  dataJson: z.string().max(50000, "Too long.").refine((v) => { if (!v.trim()) return true; try { JSON.parse(v); return true; } catch { return false; } }, "Must be valid JSON."),
  mediaFileId: z.number().nullable(),
  sortOrder: intField("Order"),
  isVisible: z.boolean(),
});
const schema = z.object({
  title: z.string().trim().min(1, "Enter the page title.").max(200, "Use at most 200 characters."),
  summary: z.string().max(1000, "Use at most 1000 characters."),
  htmlContent: z.string().max(200000, "Too long."),
  status: z.enum(PUBLISH_STATUSES),
  sections: z.array(sectionSchema),
  seo: seoSchema,
});
type Values = z.infer<typeof schema>;

const toValues = (p: PageDetail): Values => ({
  title: p.title, summary: p.summary ?? "", htmlContent: p.htmlContent ?? "", status: p.status,
  sections: p.sections.map((s) => ({ id: s.id, key: s.key, title: s.title ?? "", subtitle: s.subtitle ?? "", bodyHtml: s.bodyHtml ?? "", dataJson: s.dataJson ?? "", mediaFileId: s.media?.id ?? null, sortOrder: s.sortOrder, isVisible: s.isVisible })),
  seo: seoToForm(p.seo),
});

function PageForm({ detail, onSaved }: { detail: PageDetail; onSaved: (p: PageDetail) => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const [open, setOpen] = useState<Set<number>>(new Set());
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(detail) });
  const { register, handleSubmit, control, setError, reset, watch, formState: { errors, isDirty, isSubmitting } } = form;
  const { fields } = useFieldArray({ control, name: "sections" });
  useUnsavedGuard(isDirty);

  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    const body = {
      title: v.title, summary: nn(v.summary), htmlContent: nnHtml(v.htmlContent), status: v.status,
      sections: v.sections.map((s) => ({ id: s.id, key: s.key, title: nn(s.title), subtitle: nn(s.subtitle), bodyHtml: nnHtml(s.bodyHtml), dataJson: nn(s.dataJson), mediaFileId: s.mediaFileId, sortOrder: s.sortOrder, isVisible: s.isVisible })),
      seo: seoToApi(v.seo),
    };
    try {
      const saved = await apiSend<PageDetail>("PUT", `/admin/pages/${detail.id}`, body);
      toast.success("Page saved. Public pages may take up to 30 seconds to refresh.");
      reset(toValues(saved)); onSaved(saved);
    } catch (e) { setErr(applyServerErrors(e, setError)); }
  });
  const toggle = (i: number) => setOpen((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  const initialMedia = (i: number) => detail.sections[i]?.media ?? null;

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <FormErrorBanner summary={err.summary} general={err.general} />
        <FormSection title="Page">
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Title" required error={errors.title?.message} {...register("title")} />
            <Select label="Publish status" {...register("status")}>{PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
            <Textarea label="Summary" rows={3} wrapperClassName="md:col-span-2" error={errors.summary?.message} {...register("summary")} />
          </div>
          {(detail.htmlContent !== null || detail.slug.includes("policy")) && (
            <Controller control={control} name="htmlContent" render={({ field }) => <RichTextEditor label="Main content" value={field.value} onChange={field.onChange} error={errors.htmlContent?.message} minHeight="16rem" />} />
          )}
        </FormSection>

        {fields.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-navy-900">Sections</h2>
            <p className="mb-3 mt-0.5 text-xs text-slate-500">Each section feeds a block on the page. Section keys are fixed by the website design.</p>
            <ul className="space-y-2">
              {fields.map((f, i) => {
                const sErr = errors.sections?.[i];
                const isOpen = open.has(i) || !!sErr;
                const title = watch(`sections.${i}.title`);
                const visible = watch(`sections.${i}.isVisible`);
                return (
                  <li key={f.id} className={cn("rounded-lg border bg-white", sErr ? "border-red-400" : "border-navy-100")}>
                    <h3>
                      <button type="button" aria-expanded={isOpen} aria-controls={`psec-${i}`} onClick={() => toggle(i)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                        <ChevronDown className={cn("h-4 w-4 shrink-0 text-navy-700 transition-transform", isOpen ? "rotate-180" : "-rotate-90")} aria-hidden="true" />
                        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-navy-900">{title || f.key}</span><code className="text-[11px] text-slate-500">{f.key}</code></span>
                        {!visible && <Badge tone="gray">Hidden</Badge>}
                      </button>
                    </h3>
                    {isOpen && (
                      <div id={`psec-${i}`} className="grid gap-4 border-t border-navy-100 px-4 py-4">
                        <div className="grid gap-4 md:grid-cols-4">
                          <Input label="Title" wrapperClassName="md:col-span-3" error={sErr?.title?.message} {...register(`sections.${i}.title`)} />
                          <Input label="Order" type="number" error={sErr?.sortOrder?.message} {...register(`sections.${i}.sortOrder`, { valueAsNumber: true })} />
                        </div>
                        <Input label="Subtitle" error={sErr?.subtitle?.message} {...register(`sections.${i}.subtitle`)} />
                        <Controller control={control} name={`sections.${i}.bodyHtml`} render={({ field }) => <RichTextEditor label="Body" value={field.value} onChange={field.onChange} error={sErr?.bodyHtml?.message} minHeight="9rem" />} />
                        <Controller control={control} name={`sections.${i}.mediaFileId`} render={({ field }) => <MediaField label="Image" value={field.value} initial={initialMedia(i)} onChange={field.onChange} />} />
                        <Textarea label="Structured data (JSON)" rows={4} className="font-mono text-xs" hint="Advanced: used by some blocks (lists, links). Leave as is unless you know the format." error={sErr?.dataJson?.message} {...register(`sections.${i}.dataJson`)} />
                        <Checkbox label="Visible on the public page" {...register(`sections.${i}.isVisible`)} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <SeoFields ogInitial={detail.seo?.ogImage} />
        <StickyActions dirty={isDirty} saving={isSubmitting} />
      </form>
    </FormProvider>
  );
}

export function PageEditor({ id }: { id: number }) {
  const q = useQuery(["page", id], (signal) => apiGet<PageDetail>(`/admin/pages/${id}`, undefined, signal));
  const d = q.data;
  if (q.error && !d) return <><PageHeader title="Page" back={{ href: "/pages", label: "All pages" }} /><Card padded={false}><ErrorState error={q.error} onRetry={q.refetch} /></Card></>;
  if (!d) return <PageSkeleton />;
  return (
    <>
      <PageHeader back={{ href: "/pages", label: "All pages" }} title={d.title} description={<span className="flex flex-wrap items-center gap-2"><StatusBadge status={d.status} /><code className="text-xs">{d.slug === "home" ? "/" : `/${d.slug}`}</code></span>} />
      <PageForm key={d.updatedAt} detail={d} onSaved={(s) => q.setData(() => s)} />
    </>
  );
}
