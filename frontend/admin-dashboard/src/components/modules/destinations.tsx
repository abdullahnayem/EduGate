"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ExternalLink, Pencil, ShieldCheck } from "lucide-react";
import { Controller, FormProvider, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { buttonClass } from "@/components/ui/button";
import { Badge, Callout, Card, ErrorState, PageHeader, PageSkeleton, Skeleton, StatusBadge } from "@/components/ui/data";
import { Checkbox, FormSection, Input, Select, Textarea } from "@/components/ui/form";
import { cn } from "@/components/ui/cn";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { apiGet, apiSend } from "@/lib/api";
import { applyServerErrors, nn, nnHtml } from "@/lib/forms";
import type { ServerErrorResult } from "@/lib/forms";
import { fmtDate } from "@/lib/format";
import { intField, optionalHttpUrl, seoSchema, seoToApi, seoToForm } from "@/lib/schemas";
import { COUNTRY_LABEL, PUBLISH_STATUSES } from "@/lib/types";
import type { DestinationDetail, DestinationSummary } from "@/lib/types";
import { FormErrorBanner, SeoFields, StickyActions } from "@/components/shared/form-bits";
import { MediaField } from "@/components/shared/media-picker";
import { RichTextEditor } from "@/components/shared/rich-text-editor";

export function DestinationsList() {
  const q = useQuery("destinations", (signal) => apiGet<DestinationSummary[]>("/admin/destinations", undefined, signal));
  return (
    <>
      <PageHeader title="Destinations" description="EduGate supports exactly three destinations. They cannot be added or removed, only edited." />
      {q.error && !q.data ? <ErrorState error={q.error} onRetry={q.refetch} /> : (
        <div className="grid gap-4 md:grid-cols-3">
          {!q.data ? [0, 1, 2].map((i) => <Card key={i}><Skeleton className="h-32 w-full" /></Card>) : q.data.map((d) => (
            <Card key={d.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div><p className="text-xs font-semibold uppercase tracking-wide text-gold-600">{COUNTRY_LABEL[d.country]}</p><h2 className="mt-0.5 text-lg font-bold text-navy-900">{d.name}</h2></div>
                <StatusBadge status={d.status} />
              </div>
              <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-600">{d.tagline ?? d.summary}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs text-slate-500">{d.universityCount} published institution(s)</span>
                <Link href={`/destinations/${d.id}`} className={buttonClass("primary", "sm")}><Pencil className="h-3.5 w-3.5" aria-hidden="true" />Edit</Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

const sectionSchema = z.object({
  id: z.number(),
  key: z.string(),
  title: z.string().trim().min(1, "Enter a section title.").max(200, "Use at most 200 characters."),
  contentHtml: z.string().max(100000, "Too long."),
  sortOrder: intField("Order"),
  isVisible: z.boolean(),
  officialSourceUrl: optionalHttpUrl(),
  lastVerifiedOn: z.string(),
});
const schema = z.object({
  name: z.string().trim().min(1, "Enter the destination name.").max(150, "Use at most 150 characters."),
  tagline: z.string().max(200, "Use at most 200 characters."),
  summary: z.string().max(1000, "Use at most 1000 characters."),
  themeColor: z.string().refine((v) => v === "" || /^#[0-9a-fA-F]{6}$/.test(v), "Use a hex colour like #0B1F4B"),
  heroMediaId: z.number().nullable(),
  status: z.enum(PUBLISH_STATUSES),
  sections: z.array(sectionSchema),
  seo: seoSchema,
});
type Values = z.infer<typeof schema>;

const toValues = (d: DestinationDetail): Values => ({
  name: d.name, tagline: d.tagline ?? "", summary: d.summary ?? "", themeColor: d.themeColor ?? "", heroMediaId: d.hero?.id ?? null, status: d.status,
  sections: d.sections.map((s) => ({ id: s.id, key: s.key, title: s.title, contentHtml: s.contentHtml ?? "", sortOrder: s.sortOrder, isVisible: s.isVisible, officialSourceUrl: s.officialSourceUrl ?? "", lastVerifiedOn: s.lastVerifiedOn ?? "" })),
  seo: seoToForm(d.seo),
});

function DestinationForm({ detail, onSaved }: { detail: DestinationDetail; onSaved: (d: DestinationDetail) => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const [open, setOpen] = useState<Set<number>>(new Set());
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(detail) });
  const { register, handleSubmit, control, setError, reset, watch, formState: { errors, isDirty, isSubmitting } } = form;
  const { fields } = useFieldArray({ control, name: "sections" });
  useUnsavedGuard(isDirty);
  const theme = watch("themeColor");

  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    const body = {
      name: v.name, tagline: nn(v.tagline), summary: nn(v.summary), themeColor: nn(v.themeColor), heroMediaId: v.heroMediaId, status: v.status,
      sections: v.sections.map((s) => ({ id: s.id, key: s.key, title: s.title, contentHtml: nnHtml(s.contentHtml), sortOrder: s.sortOrder, isVisible: s.isVisible, officialSourceUrl: nn(s.officialSourceUrl), lastVerifiedOn: nn(s.lastVerifiedOn) })),
      seo: seoToApi(v.seo),
    };
    try {
      const saved = await apiSend<DestinationDetail>("PUT", `/admin/destinations/${detail.id}`, body);
      toast.success("Destination saved. Public pages may take up to 30 seconds to refresh.");
      reset(toValues(saved)); onSaved(saved);
    } catch (e) { setErr(applyServerErrors(e, setError)); }
  });
  const toggle = (i: number) => setOpen((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <FormErrorBanner summary={err.summary} general={err.general} />
        <FormSection title="Overview">
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Name" required error={errors.name?.message} {...register("name")} />
            <Select label="Publish status" {...register("status")}>{PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
            <Input label="Tagline" wrapperClassName="md:col-span-2" hint="One short line under the heading." error={errors.tagline?.message} {...register("tagline")} />
            <Textarea label="Summary" rows={4} wrapperClassName="md:col-span-2" hint="Shown on cards and at the top of the page. Plain text, up to 1000 characters." error={errors.summary?.message} {...register("summary")} />
            <div className="flex items-end gap-2">
              <Input label="Theme colour" placeholder="#0B1F4B" wrapperClassName="flex-1" error={errors.themeColor?.message} {...register("themeColor")} />
              <span className="mb-1 h-8 w-8 shrink-0 rounded-md border border-navy-200" style={{ background: /^#[0-9a-fA-F]{6}$/.test(theme) ? theme : "transparent" }} aria-hidden="true" />
            </div>
            <Controller control={control} name="heroMediaId" render={({ field }) => <MediaField label="Hero image (optional)" value={field.value} initial={detail.hero} onChange={field.onChange} />} />
          </div>
        </FormSection>

        <div>
          <h2 className="text-sm font-semibold text-navy-900">Guide sections</h2>
          <p className="mb-3 mt-0.5 text-xs text-slate-500">Each section should name its official source and the date you last checked it. These show on the public page as “Source · Last verified”. Section keys are fixed.</p>
          <ul className="space-y-2">
            {fields.map((f, i) => {
              const sErr = errors.sections?.[i];
              const isOpen = open.has(i) || !!sErr;
              const verified = watch(`sections.${i}.lastVerifiedOn`);
              const url = watch(`sections.${i}.officialSourceUrl`);
              const title = watch(`sections.${i}.title`);
              const visible = watch(`sections.${i}.isVisible`);
              return (
                <li key={f.id} className={cn("rounded-lg border bg-white", sErr ? "border-red-400" : "border-navy-100")}>
                  <h3>
                    <button type="button" aria-expanded={isOpen} aria-controls={`sec-${i}`} onClick={() => toggle(i)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                      <ChevronDown className={cn("h-4 w-4 shrink-0 text-navy-700 transition-transform", isOpen ? "rotate-180" : "-rotate-90")} aria-hidden="true" />
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-navy-900">{title || f.key}</span><code className="text-[11px] text-slate-500">{f.key}</code></span>
                      {!visible && <Badge tone="gray">Hidden</Badge>}
                      {url && verified ? <Badge tone="green"><ShieldCheck className="h-3 w-3" aria-hidden="true" />Verified {fmtDate(verified)}</Badge> : <Badge tone="amber">{url ? "No verified date" : "No source"}</Badge>}
                    </button>
                  </h3>
                  {isOpen && (
                    <div id={`sec-${i}`} className="grid gap-4 border-t border-navy-100 px-4 py-4">
                      <div className="grid gap-4 md:grid-cols-4">
                        <Input label="Title" required wrapperClassName="md:col-span-3" error={sErr?.title?.message} {...register(`sections.${i}.title`)} />
                        <Input label="Order" type="number" error={sErr?.sortOrder?.message} {...register(`sections.${i}.sortOrder`, { valueAsNumber: true })} />
                      </div>
                      <Controller control={control} name={`sections.${i}.contentHtml`} render={({ field }) => <RichTextEditor label="Content" value={field.value} onChange={field.onChange} error={sErr?.contentHtml?.message} minHeight="12rem" />} />
                      <div className="grid gap-4 md:grid-cols-3">
                        <Input label="Official source URL" placeholder="https://www.gov.uk/…" wrapperClassName="md:col-span-2" error={sErr?.officialSourceUrl?.message} hint="Link to the official page this section is based on." {...register(`sections.${i}.officialSourceUrl`)} />
                        <Input label="Last verified on" type="date" error={sErr?.lastVerifiedOn?.message} hint="The date you last checked the source." {...register(`sections.${i}.lastVerifiedOn`)} />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Checkbox label="Visible on the public page" {...register(`sections.${i}.isVisible`)} />
                        {url && /^https?:\/\//.test(url) && <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:underline">Open source<ExternalLink className="h-3 w-3" aria-hidden="true" /></a>}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <SeoFields ogInitial={detail.seo?.ogImage} />
        <StickyActions dirty={isDirty} saving={isSubmitting} />
      </form>
    </FormProvider>
  );
}

export function DestinationEditor({ id }: { id: number }) {
  const q = useQuery(["destination", id], (signal) => apiGet<DestinationDetail>(`/admin/destinations/${id}`, undefined, signal));
  const d = q.data;
  if (q.error && !d) return <><PageHeader title="Destination" back={{ href: "/destinations", label: "All destinations" }} /><Card padded={false}><ErrorState error={q.error} onRetry={q.refetch} /></Card></>;
  if (!d) return <PageSkeleton />;
  return (
    <>
      <PageHeader back={{ href: "/destinations", label: "All destinations" }} title={d.name} description={<span className="flex flex-wrap items-center gap-2"><StatusBadge status={d.status} /><span>{COUNTRY_LABEL[d.country]} · /{d.slug}</span></span>} />
      <div className="mb-4"><Callout title="Official sources only">Destination guidance affects students’ decisions. Base every section on the official source, record the link and the date you last verified it, and re-check regularly.</Callout></div>
      <DestinationForm key={d.updatedAt} detail={d} onSaved={(s) => q.setData(() => s)} />
    </>
  );
}
