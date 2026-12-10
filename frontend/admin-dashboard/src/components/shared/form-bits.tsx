"use client";

import { useFormContext, Controller } from "react-hook-form";
import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, FormSection, Input, Textarea } from "@/components/ui/form";
import { cn } from "@/components/ui/cn";
import type { MediaRef, SeoInput } from "@/lib/types";
import { MediaField } from "./media-picker";

export function FormErrorBanner({ summary, general }: { summary: string[]; general: string | null }) {
  if (!general && summary.length === 0) return null;
  return (
    <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
      <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4" aria-hidden="true" />{general ?? "Please fix the highlighted fields."}</p>
      {summary.length > 0 && <ul className="mt-1.5 list-disc space-y-0.5 pl-6">{summary.map((s) => <li key={s}>{s}</li>)}</ul>}
    </div>
  );
}

/** Sticky bottom bar for long forms. */
export function StickyActions({ dirty, saving, onCancel, saveLabel = "Save changes", cancelLabel = "Cancel", extra, canSave = true }: {
  dirty: boolean; saving: boolean; onCancel?: () => void; saveLabel?: string; cancelLabel?: string; extra?: ReactNode; canSave?: boolean;
}) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center gap-3 border-t border-navy-100 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
      <p className={cn("mr-auto text-xs font-medium", dirty ? "text-amber-700" : "text-slate-500")} role="status">{dirty ? "You have unsaved changes" : "All changes saved"}</p>
      {extra}
      {onCancel && <Button variant="secondary" onClick={onCancel} disabled={saving}>{cancelLabel}</Button>}
      {canSave && <Button type="submit" variant="primary" loading={saving} disabled={!dirty && saveLabel === "Save changes"}>{saveLabel}</Button>}
    </div>
  );
}

interface SeoHost { seo: SeoInput }

export function SeoFields({ ogInitial }: { ogInitial?: MediaRef | null }) {
  const { register, control, watch, formState: { errors } } = useFormContext<SeoHost>();
  const title = watch("seo.title") ?? "";
  const description = watch("seo.description") ?? "";
  return (
    <FormSection title="Search engine (SEO)" description="Optional. Leave blank to use the page title and the site defaults.">
      <Input label="SEO title" hint={`${title.length}/120 · Appears as the headline in search results.`} error={errors.seo?.title?.message} {...register("seo.title")} />
      <Textarea label="Meta description" rows={3} hint={`${description.length}/320 · A short, honest summary of the page.`} error={errors.seo?.description?.message} {...register("seo.description")} />
      <Input label="Canonical URL" placeholder="https://" error={errors.seo?.canonicalUrl?.message} hint="Only set this if the content primarily lives at a different URL." {...register("seo.canonicalUrl")} />
      <Controller control={control} name="seo.ogImageId" render={({ field }) => (
        <MediaField label="Social sharing image (Open Graph)" value={field.value} initial={ogInitial} onChange={field.onChange} error={errors.seo?.ogImageId?.message} />
      )} />
      <Checkbox label="Hide from search engines (noindex)" hint="Use for drafts or pages that should not appear in Google." {...register("seo.noIndex")} />
    </FormSection>
  );
}
