"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Controller } from "react-hook-form";
import { Badge, Callout, ErrorState, PageHeader, PageSkeleton } from "@/components/ui/data";
import { FormSection, Input, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { apiGet, apiSend } from "@/lib/api";
import { applyServerErrors } from "@/lib/forms";
import type { ServerErrorResult } from "@/lib/forms";
import type { SettingDto } from "@/lib/types";
import { FormErrorBanner, StickyActions } from "@/components/shared/form-bits";
import { MediaField } from "@/components/shared/media-picker";

const MEDIA_KEYS = new Set(["Company.LogoMediaId", "Seo.DefaultOgImageId"]);
const LONG_KEYS = new Set(["Footer.About", "Contact.AddressUk", "Contact.AddressBd", "Contact.AddressJp", "Contact.Hours", "Seo.DefaultDescription", "Notifications.AdminEmails"]);
const GROUP_ORDER = ["Company", "Contact", "Social", "Footer", "SEO", "Notifications"];
const GROUP_HELP: Record<string, string> = {
  Company: "Name and logo shown in the header and footer.",
  Contact: "Public contact details. Only enter real, verified details; blank fields are hidden on the site.",
  Social: "Full https:// links. Blank links are hidden.",
  Footer: "Footer text.", SEO: "Defaults used when a page has no SEO of its own.",
  Notifications: "Internal only. These are never shown on the public site.",
};

// RHF treats dots as nested paths, so we keep flat keys by encoding them.
const enc = (k: string) => k.replaceAll(".", "__");
type Values = Record<string, string>;

function SettingsForm({ settings, onSaved }: { settings: SettingDto[]; onSaved: (s: SettingDto[]) => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const defaults: Values = Object.fromEntries(settings.map((s) => [enc(s.key), s.value ?? ""]));
  const { register, handleSubmit, control, setError, reset, formState: { errors, isDirty, isSubmitting } } = useForm<Values>({ defaultValues: defaults });
  useUnsavedGuard(isDirty);

  const groups = GROUP_ORDER.map((g) => ({ group: g, items: settings.filter((s) => s.group === g) })).concat(
    [...new Set(settings.map((s) => s.group))].filter((g) => !GROUP_ORDER.includes(g)).map((g) => ({ group: g, items: settings.filter((s) => s.group === g) })),
  ).filter((g) => g.items.length > 0);

  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    const changed = settings.filter((s) => (v[enc(s.key)] ?? "") !== (s.value ?? ""));
    const body = { settings: changed.map((s) => ({ key: s.key, value: (v[enc(s.key)] ?? "").trim() || null })) };
    if (body.settings.length === 0) return;
    // server errors are reported as plain messages (the API does not key them by setting)
    try {
      const res = await apiSend<SettingDto[]>("PUT", "/admin/settings", body);
      toast.success("Settings saved. Public pages may take up to 30 seconds to refresh.");
      reset(Object.fromEntries(res.map((s) => [enc(s.key), s.value ?? ""])));
      onSaved(res);
    } catch (e) { setErr(applyServerErrors(e, setError)); }
  });

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <FormErrorBanner summary={err.summary} general={err.general} />
      {groups.map(({ group, items }) => (
        <FormSection key={group} title={group} description={GROUP_HELP[group]}>
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((s) => {
              const name = enc(s.key);
              const label = s.description ?? s.key;
              const hint = <span className="inline-flex flex-wrap items-center gap-1.5"><code className="text-[11px]">{s.key}</code>{!s.isPublic && <Badge tone="gray">Internal</Badge>}</span>;
              if (MEDIA_KEYS.has(s.key)) {
                return (
                  <div key={s.key} className="md:col-span-2">
                    <Controller control={control} name={name} render={({ field }) => (
                      <MediaField label={label} value={field.value ? Number(field.value) : null} onChange={(id) => field.onChange(id === null ? "" : String(id))} hint={s.key} error={errors[name]?.message} />
                    )} />
                  </div>
                );
              }
              return LONG_KEYS.has(s.key)
                ? <Textarea key={s.key} label={label} rows={3} hint={hint} error={errors[name]?.message} wrapperClassName="md:col-span-2" {...register(name)} />
                : <Input key={s.key} label={label} hint={hint} error={errors[name]?.message} {...register(name)} />;
            })}
          </div>
        </FormSection>
      ))}
      <StickyActions dirty={isDirty} saving={isSubmitting} onCancel={isDirty ? () => reset(defaults) : undefined} cancelLabel="Discard changes" />
    </form>
  );
}

export function SettingsView() {
  const q = useQuery("settings", (signal) => apiGet<SettingDto[]>("/admin/settings", undefined, signal));
  return (
    <>
      <PageHeader title="Site settings" description="Company details, contact information and defaults used across the public website." />
      <div className="mb-4"><Callout title="No secrets here">This page only holds public site details and notification addresses. Passwords and API keys (for example email credentials) are configured on the server, never in this dashboard.</Callout></div>
      {q.error && !q.data ? <ErrorState error={q.error} onRetry={q.refetch} /> : !q.data ? <PageSkeleton /> : <SettingsForm settings={q.data} onSaved={(s) => q.setData(() => s)} />}
    </>
  );
}
