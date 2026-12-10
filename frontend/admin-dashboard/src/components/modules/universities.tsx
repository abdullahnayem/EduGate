"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Archive, GraduationCap, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/components/auth-provider";
import { Button, buttonClass } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Badge, Card, Callout, DataTable, EmptyState, ErrorState, FilterSelect, PageHeader, PageSkeleton, Pagination, SearchInput, StatusBadge, Tabs, Toolbar, humanize } from "@/components/ui/data";
import type { Column } from "@/components/ui/data";
import { Checkbox, FormSection, Input, Select, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useSearchField } from "@/hooks/use-search-field";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { apiGet, apiList, apiSend, errorMessage } from "@/lib/api";
import { mediaUrl } from "@/lib/config";
import { applyServerErrors, nn, nnHtml } from "@/lib/forms";
import type { ServerErrorResult } from "@/lib/forms";
import { fmtDate, fmtMoney } from "@/lib/format";
import { intField, optionalHttpUrl, seoSchema, seoToApi, seoToForm, slugField } from "@/lib/schemas";
import { COUNTRIES, COUNTRY_LABEL, CURRENCIES, DEGREE_LEVELS, INSTITUTION_TYPES, PUBLISH_STATUSES } from "@/lib/types";
import type { Course, Country, Scholarship, UniversityDetail, UniversityListItem } from "@/lib/types";
import { FormErrorBanner, SeoFields, StickyActions } from "@/components/shared/form-bits";
import { MediaField } from "@/components/shared/media-picker";
import { ModalForm } from "@/components/shared/modal-form";
import { RichTextEditor } from "@/components/shared/rich-text-editor";

const CURRENCY_FOR: Record<Country, string> = { UK: "GBP", Australia: "AUD", Japan: "JPY" };
const TYPE_LABEL: Record<string, string> = { University: "University", JapaneseLanguageSchool: "Japanese language school", College: "College" };

/* ------------------------------ list ------------------------------ */

export function UniversitiesList() {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const { values, page, set, clear, activeCount } = useUrlFilters(["q", "country", "type", "status", "featured"] as const);
  const [text, setText] = useSearchField(values.q, (q) => set({ q }));
  const q = useQuery({ ...values, page }, (signal) => apiList<UniversityListItem>("/admin/universities", {
    search: values.q, country: values.country, type: values.type, status: values.status, featured: values.featured === "true" ? true : undefined, page, pageSize: 20, sort: "name",
  }, signal));
  const canDeleteForever = can("approve");

  const toggleFeatured = async (u: UniversityListItem) => {
    try { await apiSend("PATCH", `/admin/universities/${u.id}/status`, { status: u.status, featured: !u.isFeatured }); toast.success(u.isFeatured ? "Removed from featured." : "Marked as featured."); q.refetch(); } catch (e) { toast.error(errorMessage(e)); }
  };
  const archive = async (u: UniversityListItem, permanent: boolean) => {
    const ok = await confirm(permanent
      ? { title: "Permanently delete university?", message: <><strong>{u.name}</strong> and all its courses and scholarships will be deleted forever. This cannot be undone. Consider archiving instead.</>, confirmLabel: "Delete forever", danger: true }
      : { title: "Archive university?", message: <><strong>{u.name}</strong> will be hidden from the public site. You can restore it later by setting its status back to Published.</>, confirmLabel: "Archive", danger: true });
    if (!ok) return;
    try { await apiSend("DELETE", `/admin/universities/${u.id}`, undefined, permanent ? { permanent: true } : undefined); toast.success(permanent ? "University deleted." : "University archived."); q.refetch(); } catch (e) { toast.error(errorMessage(e)); }
  };

  const columns: Column<UniversityListItem>[] = [
    { key: "name", header: "Institution", cell: (u) => (
      <span className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded bg-navy-50">
          {u.logo
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={mediaUrl(u.logo.url)} alt="" className="h-full w-full object-contain" />
            : <GraduationCap className="h-4 w-4 text-navy-200" aria-hidden="true" />}
        </span>
        <span className="min-w-0">{u.name}</span>
      </span>
    ) },
    { key: "country", header: "Destination", cell: (u) => COUNTRY_LABEL[u.country] },
    { key: "type", header: "Type", hideOnTablet: true, cell: (u) => TYPE_LABEL[u.type] ?? u.type },
    { key: "city", header: "Location", hideOnTablet: true, cell: (u) => u.city ?? u.locationText ?? "—" },
    { key: "courses", header: "Courses", className: "tabular-nums", cell: (u) => u.courseCount },
    { key: "status", header: "Status", cell: (u) => <StatusBadge status={u.status} /> },
    { key: "actions", header: <span className="sr-only">Actions</span>, className: "whitespace-nowrap text-right", cell: (u) => (
      <div className="flex justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
        <Button size="icon" variant="ghost" aria-pressed={u.isFeatured} aria-label={u.isFeatured ? `Unfeature ${u.name}` : `Feature ${u.name}`} onClick={() => toggleFeatured(u)}><Star className={u.isFeatured ? "h-4 w-4 fill-gold-500 text-gold-600" : "h-4 w-4 text-slate-400"} /></Button>
        <Link href={`/universities/${u.id}`} className={buttonClass("ghost", "icon")} aria-label={`Edit ${u.name}`}><Pencil className="h-4 w-4" /></Link>
        {u.status !== "Archived" && <Button size="icon" variant="danger-ghost" aria-label={`Archive ${u.name}`} onClick={() => archive(u, false)}><Archive className="h-4 w-4" /></Button>}
        {canDeleteForever && <Button size="icon" variant="danger-ghost" aria-label={`Delete ${u.name} permanently`} onClick={() => archive(u, true)}><Trash2 className="h-4 w-4" /></Button>}
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Universities" description="Institutions in the United Kingdom, Australia and Japan."
        actions={<Link href="/universities/new" className={buttonClass("primary")}><Plus className="h-4 w-4" aria-hidden="true" />New university</Link>} />
      <Toolbar>
        <SearchInput value={text} onChange={setText} placeholder="Search name or city…" className="w-full sm:w-72" />
        <FilterSelect label="Filter by destination" value={values.country} onChange={(v) => set({ country: v })}><option value="">All destinations</option>{COUNTRIES.map((c) => <option key={c} value={c}>{COUNTRY_LABEL[c]}</option>)}</FilterSelect>
        <FilterSelect label="Filter by type" value={values.type} onChange={(v) => set({ type: v })}><option value="">All types</option>{INSTITUTION_TYPES.map((c) => <option key={c} value={c}>{TYPE_LABEL[c]}</option>)}</FilterSelect>
        <FilterSelect label="Filter by status" value={values.status} onChange={(v) => set({ status: v })}><option value="">All statuses</option>{PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</FilterSelect>
        <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-navy-200 bg-white px-3 text-sm"><input type="checkbox" className="accent-navy-900" checked={values.featured === "true"} onChange={(e) => set({ featured: e.target.checked ? "true" : "" })} />Featured only</label>
        {(activeCount > 0 || text) && <Button variant="ghost" size="sm" onClick={() => { clear(); setText(""); }}>Clear filters</Button>}
      </Toolbar>
      <DataTable caption="Universities" columns={columns} rows={q.data?.items} rowKey={(u) => u.id} rowHref={(u) => `/universities/${u.id}`} loading={q.loading} fetching={q.loading && !!q.data} error={q.error} onRetry={q.refetch}
        empty={<EmptyState title="No universities found" description={activeCount || values.q ? "Try removing a filter." : "Add your first institution."} />} />
      <Pagination meta={q.data?.meta} onPage={(p) => set({ page: p })} />
    </>
  );
}

/* ------------------------------ editor ------------------------------ */

const schema = z.object({
  name: z.string().trim().min(1, "Enter the institution name.").max(200, "Use at most 200 characters."),
  slug: slugField(200),
  country: z.enum(COUNTRIES, { error: "Choose UK, Australia or Japan." }),
  type: z.enum(INSTITUTION_TYPES),
  city: z.string().max(100, "Use at most 100 characters."),
  region: z.string().max(100, "Use at most 100 characters."),
  locationText: z.string().max(1000, "Use at most 1000 characters."),
  websiteUrl: optionalHttpUrl(),
  descriptionHtml: z.string().max(100000, "Too long."),
  tuitionInfoHtml: z.string().max(50000, "Too long."),
  admissionRequirementsHtml: z.string().max(50000, "Too long."),
  scholarshipSummaryHtml: z.string().max(50000, "Too long."),
  logoMediaId: z.number().nullable(),
  coverMediaId: z.number().nullable(),
  status: z.enum(PUBLISH_STATUSES),
  isFeatured: z.boolean(),
  sortOrder: intField("Sort order"),
  partnershipSource: z.string().max(200, "Use at most 200 characters."),
  seo: seoSchema,
});
type Values = z.infer<typeof schema>;

const toValues = (u: UniversityDetail | null): Values => ({
  name: u?.name ?? "", slug: u?.slug ?? "", country: u?.country ?? "UK", type: u?.type ?? "University", city: u?.city ?? "", region: u?.region ?? "", locationText: u?.locationText ?? "",
  websiteUrl: u?.websiteUrl ?? "", descriptionHtml: u?.descriptionHtml ?? "", tuitionInfoHtml: u?.tuitionInfoHtml ?? "", admissionRequirementsHtml: u?.admissionRequirementsHtml ?? "",
  scholarshipSummaryHtml: u?.scholarshipSummaryHtml ?? "", logoMediaId: u?.logoMediaId ?? null, coverMediaId: u?.coverMediaId ?? null, status: u?.status ?? "Draft", isFeatured: u?.isFeatured ?? false,
  sortOrder: u?.sortOrder ?? 0, partnershipSource: u?.partnershipSource ?? "", seo: seoToForm(u?.seo),
});

function UniversityForm({ detail, onSaved }: { detail: UniversityDetail | null; onSaved: (d: UniversityDetail) => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(detail) });
  const { register, handleSubmit, control, setError, reset, formState: { errors, isDirty, isSubmitting } } = form;
  useUnsavedGuard(isDirty);

  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    const body = {
      name: v.name, slug: nn(v.slug), country: v.country, type: v.type, city: nn(v.city), region: nn(v.region), locationText: nn(v.locationText), websiteUrl: nn(v.websiteUrl),
      descriptionHtml: nnHtml(v.descriptionHtml), tuitionInfoHtml: nnHtml(v.tuitionInfoHtml), admissionRequirementsHtml: nnHtml(v.admissionRequirementsHtml), scholarshipSummaryHtml: nnHtml(v.scholarshipSummaryHtml),
      logoMediaId: v.logoMediaId, coverMediaId: v.coverMediaId, status: v.status, isFeatured: v.isFeatured, sortOrder: v.sortOrder, partnershipSource: nn(v.partnershipSource), seo: seoToApi(v.seo),
    };
    try {
      const saved = detail ? await apiSend<UniversityDetail>("PUT", `/admin/universities/${detail.id}`, body) : await apiSend<UniversityDetail>("POST", "/admin/universities", body);
      toast.success(detail ? "University saved." : "University created. You can now add courses and scholarships.");
      reset(toValues(saved));
      onSaved(saved);
    } catch (e) { setErr(applyServerErrors(e, setError)); }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <FormErrorBanner summary={err.summary} general={err.general} />
        <FormSection title="Basics">
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Name" required wrapperClassName="md:col-span-2" error={errors.name?.message} {...register("name")} />
            <Select label="Destination" required hint="Only the three supported destinations are available." error={errors.country?.message} {...register("country")}>{COUNTRIES.map((c) => <option key={c} value={c}>{COUNTRY_LABEL[c]}</option>)}</Select>
            <Select label="Institution type" required error={errors.type?.message} {...register("type")}>{INSTITUTION_TYPES.map((c) => <option key={c} value={c}>{TYPE_LABEL[c]}</option>)}</Select>
            <Input label="City" error={errors.city?.message} {...register("city")} />
            <Input label="Region / county" error={errors.region?.message} {...register("region")} />
            <Input label="Location text" wrapperClassName="md:col-span-2" hint="Short description of where it is, e.g. “Scotland, UK”." error={errors.locationText?.message} {...register("locationText")} />
            <Input label="Official website" placeholder="https://" error={errors.websiteUrl?.message} {...register("websiteUrl")} />
            <Input label="URL slug" hint="Leave empty to generate from the name. Lowercase letters, numbers, hyphens." error={errors.slug?.message} {...register("slug")} />
            <Select label="Publish status" error={errors.status?.message} {...register("status")}>{PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
            <Input label="Sort order" type="number" error={errors.sortOrder?.message} {...register("sortOrder", { valueAsNumber: true })} />
            <Checkbox label="Featured on the website" {...register("isFeatured")} />
            <Input label="Partnership source / evidence" hint="Record where any partnership claim comes from. Do not claim partnerships you cannot evidence." error={errors.partnershipSource?.message} {...register("partnershipSource")} />
          </div>
        </FormSection>
        <FormSection title="Images">
          <div className="grid gap-4 md:grid-cols-2">
            <Controller control={control} name="logoMediaId" render={({ field }) => <MediaField label="Logo" aspect="square" value={field.value} initial={detail?.logo} onChange={field.onChange} />} />
            <Controller control={control} name="coverMediaId" render={({ field }) => <MediaField label="Cover image" value={field.value} initial={detail?.cover} onChange={field.onChange} />} />
          </div>
        </FormSection>
        <FormSection title="Content" description="Shown on the university page. Keep it factual and sourced from the institution.">
          <Controller control={control} name="descriptionHtml" render={({ field }) => <RichTextEditor label="About" value={field.value} onChange={field.onChange} error={errors.descriptionHtml?.message} />} />
          <Controller control={control} name="tuitionInfoHtml" render={({ field }) => <RichTextEditor label="Tuition and fees" value={field.value} onChange={field.onChange} error={errors.tuitionInfoHtml?.message} minHeight="9rem" />} />
          <Controller control={control} name="admissionRequirementsHtml" render={({ field }) => <RichTextEditor label="Admission requirements" value={field.value} onChange={field.onChange} error={errors.admissionRequirementsHtml?.message} minHeight="9rem" />} />
          <Controller control={control} name="scholarshipSummaryHtml" render={({ field }) => <RichTextEditor label="Scholarship summary" value={field.value} onChange={field.onChange} error={errors.scholarshipSummaryHtml?.message} minHeight="9rem" />} />
        </FormSection>
        <SeoFields ogInitial={detail?.seo?.ogImage} />
        <StickyActions dirty={isDirty} saving={isSubmitting} saveLabel={detail ? "Save changes" : "Create university"} />
      </form>
    </FormProvider>
  );
}

/* ------------------------------ courses ------------------------------ */

const courseSchema = z.object({
  name: z.string().trim().min(1, "Enter the course name.").max(250, "Use at most 250 characters."),
  level: z.enum(DEGREE_LEVELS),
  subject: z.string().trim().min(1, "Enter the subject area.").max(120, "Use at most 120 characters."),
  duration: z.string().max(80, "Use at most 80 characters."),
  tuitionFee: z.string().refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) < 100_000_000), "Enter a positive amount, e.g. 14500"),
  currency: z.string(),
  tuitionNote: z.string().max(500, "Use at most 500 characters."),
  entryRequirements: z.string().max(4000, "Use at most 4000 characters."),
  englishRequirements: z.string().max(2000, "Use at most 2000 characters."),
  applicationInfo: z.string().max(4000, "Use at most 4000 characters."),
  intakes: z.string().max(200, "Use at most 200 characters."),
  status: z.enum(PUBLISH_STATUSES),
}).refine((v) => v.tuitionFee === "" || v.currency !== "", { path: ["currency"], message: "Choose a currency when a fee is set." });
type CourseValues = z.infer<typeof courseSchema>;

function CourseForm({ universityId, country, item, onClose, onSaved }: { universityId: number; country: Country; item: Course | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const { register, handleSubmit, setError, formState: { errors, isDirty, isSubmitting } } = useForm<CourseValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      name: item?.name ?? "", level: item?.level ?? "Undergraduate", subject: item?.subject ?? "", duration: item?.duration ?? "", tuitionFee: item?.tuitionFee != null ? String(item.tuitionFee) : "",
      currency: item?.currency ?? CURRENCY_FOR[country], tuitionNote: item?.tuitionNote ?? "", entryRequirements: item?.entryRequirements ?? "", englishRequirements: item?.englishRequirements ?? "",
      applicationInfo: item?.applicationInfo ?? "", intakes: item?.intakes ?? "", status: item?.status ?? "Draft",
    },
  });
  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    const body = { universityId, name: v.name, level: v.level, subject: v.subject, duration: nn(v.duration), tuitionFee: v.tuitionFee === "" ? null : Number(v.tuitionFee), currency: v.tuitionFee === "" ? nn(v.currency) : v.currency,
      tuitionNote: nn(v.tuitionNote), entryRequirements: nn(v.entryRequirements), englishRequirements: nn(v.englishRequirements), applicationInfo: nn(v.applicationInfo), intakes: nn(v.intakes), status: v.status };
    try {
      if (item) await apiSend("PUT", `/admin/courses/${item.id}`, body); else await apiSend("POST", "/admin/courses", body);
      toast.success(item ? "Course saved." : "Course added."); onSaved();
    } catch (e) { setErr(applyServerErrors(e, setError)); }
  });
  return (
    <ModalForm open title={item ? "Edit course" : "Add course"} onClose={onClose} onSubmit={submit} saving={isSubmitting} dirty={isDirty} summary={err.summary} general={err.general} size="lg">
      <Input label="Course name" required error={errors.name?.message} {...register("name")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Level" required error={errors.level?.message} {...register("level")}>{DEGREE_LEVELS.map((l) => <option key={l} value={l}>{humanize(l)}</option>)}</Select>
        <Input label="Subject area" required error={errors.subject?.message} {...register("subject")} />
        <Input label="Duration" placeholder="e.g. 3 years" error={errors.duration?.message} {...register("duration")} />
        <Input label="Intakes" placeholder="e.g. September, January" error={errors.intakes?.message} {...register("intakes")} />
        <Input label="Tuition fee (per year)" inputMode="decimal" error={errors.tuitionFee?.message} {...register("tuitionFee")} />
        <Select label="Currency" error={errors.currency?.message} {...register("currency")}><option value="">—</option>{CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select>
      </div>
      <Input label="Fee note" hint="e.g. “Indicative; confirm with the university”." error={errors.tuitionNote?.message} {...register("tuitionNote")} />
      <Textarea label="Entry requirements" rows={3} error={errors.entryRequirements?.message} {...register("entryRequirements")} />
      <Textarea label="English language requirements" rows={2} error={errors.englishRequirements?.message} {...register("englishRequirements")} />
      <Textarea label="Application information" rows={3} error={errors.applicationInfo?.message} {...register("applicationInfo")} />
      <Select label="Status" {...register("status")}>{PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
    </ModalForm>
  );
}

function CoursesTab({ detail, onChanged }: { detail: UniversityDetail; onChanged: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Course | "new" | null>(null);
  const remove = async (c: Course) => {
    if (!(await confirm({ title: "Delete course?", message: <>Delete <strong>{c.name}</strong>? This cannot be undone.</>, confirmLabel: "Delete", danger: true }))) return;
    try { await apiSend("DELETE", `/admin/courses/${c.id}`); toast.success("Course deleted."); onChanged(); } catch (e) { toast.error(errorMessage(e)); }
  };
  const columns: Column<Course>[] = [
    { key: "name", header: "Course", cell: (c) => <span className="block max-w-md font-medium">{c.name}</span> },
    { key: "level", header: "Level", cell: (c) => humanize(c.level) },
    { key: "subject", header: "Subject", hideOnTablet: true, cell: (c) => c.subject },
    { key: "fee", header: "Fee", className: "whitespace-nowrap", cell: (c) => fmtMoney(c.tuitionFee, c.currency) },
    { key: "status", header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
    { key: "actions", header: <span className="sr-only">Actions</span>, className: "text-right whitespace-nowrap", cell: (c) => (
      <div className="flex justify-end gap-1">
        <Button size="icon" variant="ghost" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)}><Pencil className="h-4 w-4" /></Button>
        <Button size="icon" variant="danger-ghost" aria-label={`Delete ${c.name}`} onClick={() => remove(c)}><Trash2 className="h-4 w-4" /></Button>
      </div>
    ) },
  ];
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2"><p className="text-sm text-slate-600">{detail.courses.length} course(s). Only Published courses are public.</p><Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" aria-hidden="true" />Add course</Button></div>
      <DataTable caption="Courses" columns={columns} rows={detail.courses} rowKey={(c) => c.id} empty={<EmptyState title="No courses yet" description="Add the courses this institution offers." />} />
      {editing && <CourseForm key={editing === "new" ? "new" : editing.id} universityId={detail.id} country={detail.country} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); onChanged(); }} />}
    </div>
  );
}

/* ------------------------------ scholarships ------------------------------ */

const schSchema = z.object({
  name: z.string().trim().min(1, "Enter the scholarship name.").max(250, "Use at most 250 characters."),
  descriptionHtml: z.string().max(20000, "Too long."),
  amount: z.string().refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) < 100_000_000), "Enter a positive amount"),
  currency: z.string(),
  eligibility: z.string().max(2000, "Use at most 2000 characters."),
  deadline: z.string(),
  infoUrl: optionalHttpUrl(),
  status: z.enum(PUBLISH_STATUSES),
});
type SchValues = z.infer<typeof schSchema>;

function ScholarshipForm({ universityId, country, item, onClose, onSaved }: { universityId: number; country: Country; item: Scholarship | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const { register, handleSubmit, control, setError, formState: { errors, isDirty, isSubmitting } } = useForm<SchValues>({
    resolver: zodResolver(schSchema),
    defaultValues: { name: item?.name ?? "", descriptionHtml: item?.descriptionHtml ?? "", amount: item?.amount != null ? String(item.amount) : "", currency: item?.currency ?? CURRENCY_FOR[country], eligibility: item?.eligibility ?? "", deadline: item?.deadline ?? "", infoUrl: item?.infoUrl ?? "", status: item?.status ?? "Draft" },
  });
  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    const body = { universityId, name: v.name, descriptionHtml: nnHtml(v.descriptionHtml), amount: v.amount === "" ? null : Number(v.amount), currency: nn(v.currency), eligibility: nn(v.eligibility), deadline: nn(v.deadline), infoUrl: nn(v.infoUrl), status: v.status };
    try {
      if (item) await apiSend("PUT", `/admin/scholarships/${item.id}`, body); else await apiSend("POST", "/admin/scholarships", body);
      toast.success(item ? "Scholarship saved." : "Scholarship added."); onSaved();
    } catch (e) { setErr(applyServerErrors(e, setError)); }
  });
  return (
    <ModalForm open title={item ? "Edit scholarship" : "Add scholarship"} onClose={onClose} onSubmit={submit} saving={isSubmitting} dirty={isDirty} summary={err.summary} general={err.general} size="lg">
      <Input label="Name" required error={errors.name?.message} {...register("name")} />
      <Controller control={control} name="descriptionHtml" render={({ field }) => <RichTextEditor label="Description" value={field.value} onChange={field.onChange} error={errors.descriptionHtml?.message} minHeight="8rem" />} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label="Amount" inputMode="decimal" error={errors.amount?.message} {...register("amount")} />
        <Select label="Currency" {...register("currency")}><option value="">—</option>{CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select>
        <Input label="Application deadline" type="date" error={errors.deadline?.message} {...register("deadline")} />
      </div>
      <Textarea label="Eligibility" rows={3} error={errors.eligibility?.message} {...register("eligibility")} />
      <Input label="Official information link" placeholder="https://" error={errors.infoUrl?.message} {...register("infoUrl")} />
      <Select label="Status" {...register("status")}>{PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
    </ModalForm>
  );
}

function ScholarshipsTab({ detail, onChanged }: { detail: UniversityDetail; onChanged: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Scholarship | "new" | null>(null);
  const remove = async (s: Scholarship) => {
    if (!(await confirm({ title: "Delete scholarship?", message: <>Delete <strong>{s.name}</strong>? This cannot be undone.</>, confirmLabel: "Delete", danger: true }))) return;
    try { await apiSend("DELETE", `/admin/scholarships/${s.id}`); toast.success("Scholarship deleted."); onChanged(); } catch (e) { toast.error(errorMessage(e)); }
  };
  const columns: Column<Scholarship>[] = [
    { key: "name", header: "Scholarship", cell: (s) => <span className="block max-w-md font-medium">{s.name}</span> },
    { key: "amount", header: "Amount", className: "whitespace-nowrap", cell: (s) => fmtMoney(s.amount, s.currency) },
    { key: "deadline", header: "Deadline", className: "whitespace-nowrap", cell: (s) => s.deadline ? fmtDate(s.deadline) : "—" },
    { key: "status", header: "Status", cell: (s) => <StatusBadge status={s.status} /> },
    { key: "actions", header: <span className="sr-only">Actions</span>, className: "text-right whitespace-nowrap", cell: (s) => (
      <div className="flex justify-end gap-1">
        <Button size="icon" variant="ghost" aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}><Pencil className="h-4 w-4" /></Button>
        <Button size="icon" variant="danger-ghost" aria-label={`Delete ${s.name}`} onClick={() => remove(s)}><Trash2 className="h-4 w-4" /></Button>
      </div>
    ) },
  ];
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2"><p className="text-sm text-slate-600">{detail.scholarships.length} scholarship(s). Only list scholarships confirmed by the institution.</p><Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" aria-hidden="true" />Add scholarship</Button></div>
      <DataTable caption="Scholarships" columns={columns} rows={detail.scholarships} rowKey={(s) => s.id} empty={<EmptyState title="No scholarships yet" />} />
      {editing && <ScholarshipForm key={editing === "new" ? "new" : editing.id} universityId={detail.id} country={detail.country} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); onChanged(); }} />}
    </div>
  );
}

/* ------------------------------ page ------------------------------ */

export function UniversityEditor({ id }: { id: number | null }) {
  const router = useRouter();
  const [tab, setTab] = useState<"details" | "courses" | "scholarships">("details");
  const q = useQuery(["university", id], (signal) => apiGet<UniversityDetail>(`/admin/universities/${id}`, undefined, signal), { enabled: id !== null });
  const d = q.data ?? null;

  if (id !== null && q.error && !d) return <><PageHeader title="University" back={{ href: "/universities", label: "All universities" }} /><Card padded={false}><ErrorState error={q.error} onRetry={q.refetch} /></Card></>;
  if (id !== null && !d) return <PageSkeleton />;

  return (
    <>
      <PageHeader back={{ href: "/universities", label: "All universities" }} title={d ? d.name : "New university"}
        description={d ? <span className="flex flex-wrap items-center gap-2"><StatusBadge status={d.status} />{d.isFeatured && <Badge tone="gold">Featured</Badge>}<span>{COUNTRY_LABEL[d.country]} · /{d.slug}</span></span> : "Add an institution in the UK, Australia or Japan."} />
      {d && (
        <div className="mb-4">
          <Tabs label="University sections" value={tab} onChange={setTab} tabs={[{ id: "details", label: "Details" }, { id: "courses", label: "Courses", count: d.courses.length }, { id: "scholarships", label: "Scholarships", count: d.scholarships.length }]} />
        </div>
      )}
      <div hidden={tab !== "details"}>
        <UniversityForm key={d?.updatedAt ?? "new"} detail={d} onSaved={(saved) => { if (id === null) router.replace(`/universities/${saved.id}`); else q.setData(() => saved); }} />
      </div>
      {d && tab === "courses" && <CoursesTab detail={d} onChanged={q.refetch} />}
      {d && tab === "scholarships" && <ScholarshipsTab detail={d} onChanged={q.refetch} />}
      {!d && <div className="mt-4"><Callout>Save the university first, then you can add courses and scholarships.</Callout></div>}
    </>
  );
}
