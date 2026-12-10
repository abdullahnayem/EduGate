"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Archive, CalendarClock, Pencil, Plus, Star, Tags, Trash2, X } from "lucide-react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/components/auth-provider";
import { Button, buttonClass } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Dialog } from "@/components/ui/dialog";
import { Badge, Callout, Card, DataTable, EmptyState, ErrorState, FilterSelect, PageHeader, PageSkeleton, Pagination, SearchInput, StatusBadge, Tabs, Toolbar } from "@/components/ui/data";
import type { Column } from "@/components/ui/data";
import { Checkbox, FormSection, Input, Select, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useSearchField } from "@/hooks/use-search-field";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { apiGet, apiList, apiSend, errorMessage } from "@/lib/api";
import { mediaUrl } from "@/lib/config";
import { applyServerErrors, nn } from "@/lib/forms";
import type { ServerErrorResult } from "@/lib/forms";
import { fmtDate, fmtDateTime, fromLocalInput, toLocalInput } from "@/lib/format";
import { seoSchema, seoToApi, seoToForm, slugField } from "@/lib/schemas";
import { COUNTRIES, COUNTRY_LABEL, PUBLISH_STATUSES } from "@/lib/types";
import type { BlogCategory, BlogDetail, BlogListItem, BlogTag } from "@/lib/types";
import { FormErrorBanner, SeoFields, StickyActions } from "@/components/shared/form-bits";
import { MediaField } from "@/components/shared/media-picker";
import { ModalForm } from "@/components/shared/modal-form";
import { RichText } from "@/components/shared/rich-text";
import { RichTextEditor } from "@/components/shared/rich-text-editor";

/* ------------------------------ categories ------------------------------ */

function CategoryEditForm({ item, onClose, onSaved }: { item: BlogCategory | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const { register, handleSubmit, setError, formState: { errors, isDirty, isSubmitting } } = useForm<{ name: string; description: string }>({
    resolver: zodResolver(z.object({ name: z.string().trim().min(1, "Enter a name.").max(80, "Use at most 80 characters."), description: z.string().max(400, "Use at most 400 characters.") })),
    defaultValues: { name: item?.name ?? "", description: item?.description ?? "" },
  });
  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    try {
      const body = { name: v.name, description: nn(v.description) };
      if (item) await apiSend("PUT", `/admin/blogs/categories/${item.id}`, body); else await apiSend("POST", "/admin/blogs/categories", body);
      toast.success("Category saved."); onSaved();
    } catch (e) { setErr(applyServerErrors(e, setError)); }
  });
  return (
    <ModalForm open title={item ? "Edit category" : "New category"} onClose={onClose} onSubmit={submit} saving={isSubmitting} dirty={isDirty} summary={err.summary} general={err.general} size="sm">
      <Input label="Name" required error={errors.name?.message} {...register("name")} />
      <Textarea label="Description" rows={3} error={errors.description?.message} {...register("description")} />
    </ModalForm>
  );
}

function CategoriesManager({ open, onClose, onChanged }: { open: boolean; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<BlogCategory | "new" | null>(null);
  const q = useQuery("blog-categories-manage", (signal) => apiGet<BlogCategory[]>("/admin/blogs/categories", undefined, signal), { enabled: open });
  const remove = async (c: BlogCategory) => {
    if (!(await confirm({ title: "Delete category?", message: <>Delete <strong>{c.name}</strong>? The server refuses if posts still use it.</>, confirmLabel: "Delete", danger: true }))) return;
    try { await apiSend("DELETE", `/admin/blogs/categories/${c.id}`); toast.success("Category deleted."); q.refetch(); onChanged(); } catch (e) { toast.error(errorMessage(e)); }
  };
  return (
    <Dialog open={open} onClose={onClose} title="Blog categories" description="Group posts by topic." size="md" footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      <div className="mb-3 flex justify-end"><Button size="sm" onClick={() => setEditing("new")}><Plus className="h-3.5 w-3.5" aria-hidden="true" />New category</Button></div>
      {q.error && !q.data ? <ErrorState compact error={q.error} onRetry={q.refetch} /> : q.data?.length === 0 ? <EmptyState title="No categories yet" /> : (
        <ul className="divide-y divide-navy-50 rounded-md border border-navy-100">
          {(q.data ?? []).map((c) => (
            <li key={c.id} className="flex items-center gap-2 px-3 py-2">
              <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{c.name}</span><span className="block text-xs text-slate-500">/{c.slug} · {c.postCount} post(s)</span></span>
              <Button size="icon" variant="ghost" aria-label={`Edit category ${c.name}`} onClick={() => setEditing(c)}><Pencil className="h-4 w-4" /></Button>
              <Button size="icon" variant="danger-ghost" aria-label={`Delete category ${c.name}`} onClick={() => remove(c)}><Trash2 className="h-4 w-4" /></Button>
            </li>
          ))}
        </ul>
      )}
      {editing && <CategoryEditForm key={editing === "new" ? "new" : editing.id} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); q.refetch(); onChanged(); }} />}
    </Dialog>
  );
}

/* ------------------------------ list ------------------------------ */

export function BlogsList() {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const { values, page, set, clear, activeCount } = useUrlFilters(["q", "status", "category"] as const);
  const [text, setText] = useSearchField(values.q, (q) => set({ q }));
  const [managing, setManaging] = useState(false);
  const cats = useQuery("blog-categories", (signal) => apiGet<BlogCategory[]>("/admin/blogs/categories", undefined, signal));
  const q = useQuery({ ...values, page }, (signal) => apiList<BlogListItem>("/admin/blogs", { search: values.q, status: values.status, category: values.category, page, pageSize: 20 }, signal));

  const remove = async (b: BlogListItem, permanent: boolean) => {
    const ok = await confirm(permanent
      ? { title: "Permanently delete post?", message: <>“{b.title}” will be deleted forever. This cannot be undone. Consider archiving instead.</>, confirmLabel: "Delete forever", danger: true }
      : { title: "Archive post?", message: <>“{b.title}” will be hidden from the public blog. You can restore it by setting the status back to Published.</>, confirmLabel: "Archive", danger: true });
    if (!ok) return;
    try { await apiSend("DELETE", `/admin/blogs/${b.id}`, undefined, permanent ? { permanent: true } : undefined); toast.success(permanent ? "Post deleted." : "Post archived."); q.refetch(); } catch (e) { toast.error(errorMessage(e)); }
  };

  const columns: Column<BlogListItem>[] = [
    { key: "title", header: "Post", cell: (b) => <span className="flex max-w-lg items-center gap-1.5"><span className="truncate">{b.title}</span>{b.isFeatured && <Star className="h-3.5 w-3.5 shrink-0 fill-gold-500 text-gold-500" aria-label="Featured" />}</span> },
    { key: "cat", header: "Category", hideOnTablet: true, cell: (b) => b.categoryName ?? <span className="text-slate-400">—</span> },
    { key: "status", header: "Status", cell: (b) => <span className="flex flex-wrap items-center gap-1"><StatusBadge status={b.status} />{b.status === "Draft" && b.scheduledAt && <Badge tone="blue" title={`Scheduled for ${fmtDateTime(b.scheduledAt)}`}><CalendarClock className="h-3 w-3" aria-hidden="true" />{fmtDate(b.scheduledAt)}</Badge>}</span> },
    { key: "published", header: "Published", hideOnTablet: true, className: "whitespace-nowrap text-slate-600", cell: (b) => (b.publishedAt ? fmtDate(b.publishedAt) : "—") },
    { key: "updated", header: "Updated", className: "whitespace-nowrap text-slate-600", cell: (b) => fmtDateTime(b.updatedAt) },
    { key: "actions", header: <span className="sr-only">Actions</span>, className: "whitespace-nowrap text-right", cell: (b) => (
      <div className="flex justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
        <Link href={`/blogs/${b.id}`} className={buttonClass("ghost", "icon")} aria-label={`Edit ${b.title}`}><Pencil className="h-4 w-4" /></Link>
        {b.status !== "Archived" && <Button size="icon" variant="danger-ghost" aria-label={`Archive ${b.title}`} onClick={() => remove(b, false)}><Archive className="h-4 w-4" /></Button>}
        {can("approve") && <Button size="icon" variant="danger-ghost" aria-label={`Delete ${b.title} permanently`} onClick={() => remove(b, true)}><Trash2 className="h-4 w-4" /></Button>}
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Blog posts" description="Articles for students and parents. Drafts can be scheduled to publish automatically."
        actions={<><Button variant="secondary" onClick={() => setManaging(true)}><Tags className="h-4 w-4" aria-hidden="true" />Categories</Button><Link href="/blogs/new" className={buttonClass("primary")}><Plus className="h-4 w-4" aria-hidden="true" />New post</Link></>} />
      <Toolbar>
        <SearchInput value={text} onChange={setText} placeholder="Search title or slug…" className="w-full sm:w-72" />
        <FilterSelect label="Filter by status" value={values.status} onChange={(v) => set({ status: v })}><option value="">All statuses</option>{PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</FilterSelect>
        <FilterSelect label="Filter by category" value={values.category} onChange={(v) => set({ category: v })}><option value="">All categories</option>{(cats.data ?? []).map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}</FilterSelect>
        {(activeCount > 0 || text) && <Button variant="ghost" size="sm" onClick={() => { clear(); setText(""); }}>Clear filters</Button>}
      </Toolbar>
      <DataTable caption="Blog posts" columns={columns} rows={q.data?.items} rowKey={(b) => b.id} rowHref={(b) => `/blogs/${b.id}`} loading={q.loading} fetching={q.loading && !!q.data} error={q.error} onRetry={q.refetch}
        empty={<EmptyState title="No posts found" description={activeCount || values.q ? "Try removing a filter." : "Write your first post."} />} />
      <Pagination meta={q.data?.meta} onPage={(p) => set({ page: p })} />
      <CategoriesManager open={managing} onClose={() => setManaging(false)} onChanged={cats.refetch} />
    </>
  );
}

/* ------------------------------ editor ------------------------------ */

const schema = z.object({
  title: z.string().trim().min(1, "Enter the post title.").max(250, "Use at most 250 characters."),
  slug: slugField(200),
  excerpt: z.string().max(600, "Use at most 600 characters."),
  contentHtml: z.string().min(1, "Write the post content.").max(400000, "The post is too long."),
  featuredImageId: z.number().nullable(),
  categoryId: z.string(),
  country: z.string(),
  authorName: z.string().max(120, "Use at most 120 characters."),
  status: z.enum(PUBLISH_STATUSES),
  publishedAt: z.string(),
  scheduledAt: z.string(),
  isFeatured: z.boolean(),
  tags: z.array(z.string().trim().min(1).max(40, "Tags are limited to 40 characters.")).max(15, "At most 15 tags."),
  seo: seoSchema,
}).refine((v) => !(v.status === "Draft" && v.scheduledAt && new Date(v.scheduledAt).getTime() <= Date.now()), { path: ["scheduledAt"], message: "The scheduled time must be in the future." });
type Values = z.infer<typeof schema>;

const toValues = (b: BlogDetail | null): Values => ({
  title: b?.title ?? "", slug: b?.slug ?? "", excerpt: b?.excerpt ?? "", contentHtml: b?.contentHtml ?? "", featuredImageId: b?.featuredImageId ?? null, categoryId: b?.categoryId ? String(b.categoryId) : "",
  country: b?.country ?? "", authorName: b?.authorName ?? "", status: b?.status ?? "Draft", publishedAt: toLocalInput(b?.publishedAt), scheduledAt: toLocalInput(b?.scheduledAt), isFeatured: b?.isFeatured ?? false,
  tags: b?.tags ?? [], seo: seoToForm(b?.seo),
});

function TagInput({ value, onChange, suggestions, error }: { value: string[]; onChange: (v: string[]) => void; suggestions: string[]; error?: string }) {
  const [text, setText] = useState("");
  const add = (raw: string) => {
    const parts = raw.split(",").map((t) => t.trim()).filter(Boolean);
    const next = [...value];
    for (const p of parts) if (!next.some((n) => n.toLowerCase() === p.toLowerCase())) next.push(p.slice(0, 40));
    onChange(next.slice(0, 15)); setText("");
  };
  return (
    <div>
      <label htmlFor="tag-input" className="mb-1 block text-[13px] font-medium text-navy-900">Tags</label>
      <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-navy-200 bg-white p-1.5">
        {value.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-full bg-navy-100 py-0.5 pl-2.5 pr-1 text-xs font-medium text-navy-900">{t}
            <button type="button" aria-label={`Remove tag ${t}`} onClick={() => onChange(value.filter((x) => x !== t))} className="rounded-full p-0.5 hover:bg-navy-200"><X className="h-3 w-3" /></button>
          </span>
        ))}
        <input id="tag-input" list="tag-suggestions" value={text} onChange={(e) => { if (e.target.value.endsWith(",")) add(e.target.value); else setText(e.target.value); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (text.trim()) add(text); } else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1)); }}
          onBlur={() => text.trim() && add(text)} placeholder={value.length ? "" : "Type a tag and press Enter"} className="min-w-[8rem] flex-1 border-0 bg-transparent px-1 py-1 text-sm outline-none focus-visible:outline-none" />
        <datalist id="tag-suggestions">{suggestions.map((s) => <option key={s} value={s} />)}</datalist>
      </div>
      <p className="mt-1 text-xs text-slate-500">{value.length}/15 · Press Enter or comma to add.</p>
      {error && <p role="alert" className="mt-1 text-xs font-medium text-red-700">{error}</p>}
    </div>
  );
}

function BlogForm({ detail, categories, tagSuggestions, onSaved, onManageCategories }: { detail: BlogDetail | null; categories: BlogCategory[]; tagSuggestions: string[]; onSaved: (b: BlogDetail) => void; onManageCategories: () => void }) {
  const toast = useToast();
  const [err, setErr] = useState<ServerErrorResult>({ summary: [], general: null });
  const [view, setView] = useState<"edit" | "preview">("edit");
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(detail) });
  const { register, handleSubmit, control, setError, reset, watch, formState: { errors, isDirty, isSubmitting } } = form;
  useUnsavedGuard(isDirty);
  const status = watch("status");
  const scheduledAt = watch("scheduledAt");

  const submit = handleSubmit(async (v) => {
    setErr({ summary: [], general: null });
    const body = {
      title: v.title, slug: nn(v.slug), excerpt: nn(v.excerpt), contentHtml: v.contentHtml, featuredImageId: v.featuredImageId, categoryId: v.categoryId ? Number(v.categoryId) : null,
      country: v.country || null, authorName: nn(v.authorName), status: v.status,
      publishedAt: v.status === "Published" ? fromLocalInput(v.publishedAt) : null, scheduledAt: v.status === "Draft" ? fromLocalInput(v.scheduledAt) : null,
      isFeatured: v.isFeatured, tags: v.tags, seo: seoToApi(v.seo),
    };
    try {
      const saved = detail ? await apiSend<BlogDetail>("PUT", `/admin/blogs/${detail.id}`, body) : await apiSend<BlogDetail>("POST", "/admin/blogs", body);
      toast.success(detail ? "Post saved." : "Post created."); reset(toValues(saved)); onSaved(saved);
    } catch (e) { setErr(applyServerErrors(e, setError)); }
  });

  const v = watch();
  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="grid gap-5">
        <FormErrorBanner summary={err.summary} general={err.general} />
        <Tabs label="Editor view" value={view} onChange={setView} tabs={[{ id: "edit", label: "Edit" }, { id: "preview", label: "Preview" }]} />
        {view === "preview" && (
          <Card>
            <p className="mb-4 text-xs text-slate-500">Preview of the content as it will be rendered after sanitising. Layout on the public site may differ.</p>
            <article className="mx-auto max-w-3xl">
              {v.featuredImageId !== null && detail?.featuredImage?.id === v.featuredImageId && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl(detail.featuredImage.url)} alt={detail.featuredImage.alt ?? ""} className="mb-4 max-h-80 w-full rounded-lg object-cover" />
              )}
              <h1 className="text-3xl font-bold leading-tight text-navy-900">{v.title || "Untitled post"}</h1>
              {v.excerpt && <p className="mt-2 text-base text-slate-600">{v.excerpt}</p>}
              <div className="mt-5"><RichText html={v.contentHtml} /></div>
            </article>
          </Card>
        )}
        <div className={view === "edit" ? "grid gap-5" : "hidden"}>
          <FormSection title="Post">
            <Input label="Title" required error={errors.title?.message} {...register("title")} />
            <Controller control={control} name="contentHtml" render={({ field }) => <RichTextEditor label="Content" required value={field.value} onChange={field.onChange} error={errors.contentHtml?.message} minHeight="22rem" />} />
            <Textarea label="Excerpt" rows={3} hint="Short summary for cards and search results. Leave empty to generate from the content." error={errors.excerpt?.message} {...register("excerpt")} />
          </FormSection>
          <FormSection title="Publishing">
            <div className="grid gap-4 md:grid-cols-2">
              <Select label="Status" hint={status === "Draft" ? "Drafts are private. Set a date below to publish automatically." : status === "Archived" ? "Archived posts are hidden from the public blog." : "Published posts are public once their publish date has passed."} {...register("status")}>
                {PUBLISH_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
              {status === "Draft" && <Input label="Scheduled publish date" type="datetime-local" hint={scheduledAt ? "Will publish automatically at this time (your local time)." : "Optional."} error={errors.scheduledAt?.message} {...register("scheduledAt")} />}
              {status === "Published" && <Input label="Published on" type="datetime-local" hint="Leave empty to use now. A future date keeps it hidden until then." error={errors.publishedAt?.message} {...register("publishedAt")} />}
              <Input label="URL slug" hint="Leave empty to generate from the title." error={errors.slug?.message} {...register("slug")} />
              <Input label="Author name" error={errors.authorName?.message} {...register("authorName")} />
              <div>
                <Select label="Category" {...register("categoryId")}><option value="">Uncategorised</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
                <button type="button" onClick={onManageCategories} className="mt-1 text-xs font-medium text-navy-700 hover:underline">Manage categories</button>
              </div>
              <Select label="Related destination" hint="Optional." {...register("country")}><option value="">Not specific</option>{COUNTRIES.map((c) => <option key={c} value={c}>{COUNTRY_LABEL[c]}</option>)}</Select>
              <Checkbox label="Featured post" {...register("isFeatured")} />
            </div>
            <Controller control={control} name="featuredImageId" render={({ field }) => <MediaField label="Featured image" value={field.value} initial={detail?.featuredImage} onChange={field.onChange} hint="Choose an image from the media library and make sure it has alt text." />} />
            <Controller control={control} name="tags" render={({ field }) => <TagInput value={field.value} onChange={field.onChange} suggestions={tagSuggestions} error={errors.tags?.message} />} />
          </FormSection>
          <SeoFields ogInitial={detail?.seo?.ogImage} />
        </div>
        <StickyActions dirty={isDirty} saving={isSubmitting} saveLabel={detail ? "Save changes" : "Create post"} />
      </form>
    </FormProvider>
  );
}

export function BlogEditor({ id }: { id: number | null }) {
  const router = useRouter();
  const [managing, setManaging] = useState(false);
  const q = useQuery(["blog", id], (signal) => apiGet<BlogDetail>(`/admin/blogs/${id}`, undefined, signal), { enabled: id !== null });
  const cats = useQuery("blog-categories", (signal) => apiGet<BlogCategory[]>("/admin/blogs/categories", undefined, signal));
  const tags = useQuery("blog-tags", (signal) => apiGet<BlogTag[]>("/admin/blogs/tags", undefined, signal));
  const d = q.data ?? null;
  if (id !== null && q.error && !d) return <><PageHeader title="Blog post" back={{ href: "/blogs", label: "All posts" }} /><Card padded={false}><ErrorState error={q.error} onRetry={q.refetch} /></Card></>;
  if ((id !== null && !d) || !cats.data) return cats.error ? <ErrorState error={cats.error} onRetry={cats.refetch} /> : <PageSkeleton />;
  return (
    <>
      <PageHeader back={{ href: "/blogs", label: "All posts" }} title={d ? d.title : "New post"}
        description={d ? <span className="flex flex-wrap items-center gap-2"><StatusBadge status={d.status} /><span>/{d.slug}</span></span> : undefined} />
      {d?.status === "Draft" && d.scheduledAt && <div className="mb-4"><Callout tone="info" title="Scheduled">This post will publish automatically on {fmtDateTime(d.scheduledAt)}.</Callout></div>}
      <BlogForm key={d?.updatedAt ?? "new"} detail={d} categories={cats.data} tagSuggestions={(tags.data ?? []).map((t) => t.name)} onManageCategories={() => setManaging(true)}
        onSaved={(b) => { if (id === null) router.replace(`/blogs/${b.id}`); else q.setData(() => b); }} />
      <CategoriesManager open={managing} onClose={() => setManaging(false)} onChanged={cats.refetch} />
    </>
  );
}
