"use client";

import Link from "next/link";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Callout, EmptyState, ErrorState, PageHeader, Pagination, SearchInput, Skeleton, Toolbar, DetailList, Badge } from "@/components/ui/data";
import { Drawer } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { useQuery } from "@/hooks/use-query";
import { useSearchField } from "@/hooks/use-search-field";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { ApiError, apiGet, apiList, apiSend, errorMessage } from "@/lib/api";
import { mediaUrl } from "@/lib/config";
import { fmtBytes, fmtDateTime } from "@/lib/format";
import type { MediaDto, MediaUsage } from "@/lib/types";
import { MediaGrid, UploadButton } from "@/components/shared/media-picker";

const USAGE_LINKS: Record<string, (u: MediaUsage) => string | null> = {
  University: (u) => `/universities/${u.id}`, Blog: (u) => `/blogs/${u.id}`, Service: (u) => `/services/${u.id}`, Page: (u) => `/pages/${u.id}`,
  Destination: (u) => `/destinations/${u.id}`, Testimonial: () => "/testimonials", Setting: () => "/settings", SEO: () => null,
};

function UsageList({ usage }: { usage: MediaUsage[] }) {
  return (
    <ul className="divide-y divide-navy-50 rounded-md border border-navy-100">
      {usage.map((u, i) => {
        const href = USAGE_LINKS[u.entity]?.(u);
        return (
          <li key={`${u.entity}-${u.id}-${u.field}-${i}`} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
            <span className="min-w-0"><Badge tone="navy">{u.entity}</Badge> <span className="ml-1 font-medium">{u.name}</span><span className="block text-xs text-slate-500">{u.field}</span></span>
            {href && <Link href={href} className="shrink-0 text-xs font-semibold text-navy-700 hover:underline">Open</Link>}
          </li>
        );
      })}
    </ul>
  );
}

function MediaDetail({ media, onClose, onChanged }: { media: MediaDto; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [alt, setAlt] = useState(media.altText ?? "");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [blockedUsage, setBlockedUsage] = useState<MediaUsage[] | null>(null);
  const usage = useQuery(["media-usage", media.id], (signal) => apiGet<MediaUsage[]>(`/admin/media/${media.id}/usage`, undefined, signal));
  const dirty = alt !== (media.altText ?? "");

  const save = async () => {
    if (alt.length > 300) { toast.error("Alt text is limited to 300 characters."); return; }
    setSaving(true);
    try { await apiSend("PUT", `/admin/media/${media.id}`, { altText: alt.trim() || null, folder: media.folder }); toast.success("Alt text saved."); onChanged(); } catch (e) { toast.error(errorMessage(e)); } finally { setSaving(false); }
  };
  const remove = async () => {
    if (!(await confirm({ title: "Delete this file?", message: <>“{media.originalFileName}” will be deleted permanently. The server refuses if it is still used somewhere.</>, confirmLabel: "Delete file", danger: true }))) return;
    setDeleting(true);
    try { await apiSend("DELETE", `/admin/media/${media.id}`); toast.success("File deleted."); onChanged(); onClose(); }
    catch (e) {
      if (e instanceof ApiError && e.isConflict) {
        try { setBlockedUsage(await apiGet<MediaUsage[]>(`/admin/media/${media.id}/usage`)); } catch { setBlockedUsage([]); }
        toast.error("This file is in use and cannot be deleted.");
      } else toast.error(errorMessage(e));
    } finally { setDeleting(false); }
  };

  return (
    <Drawer open onClose={onClose} title={media.originalFileName} description={`Media #${media.id}`} size="md"
      footer={<><Button variant="danger-ghost" className="mr-auto" loading={deleting} onClick={remove}><Trash2 className="h-4 w-4" aria-hidden="true" />Delete</Button><Button variant="secondary" onClick={onClose}>Close</Button><Button onClick={save} loading={saving} disabled={!dirty}>Save alt text</Button></>}>
      <div className="space-y-5">
        <div className="flex max-h-72 items-center justify-center overflow-hidden rounded-lg bg-[conic-gradient(#eef1f8_25%,#fff_0_50%,#eef1f8_0_75%,#fff_0)] bg-[length:16px_16px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mediaUrl(media.url)} alt={media.altText ?? ""} className="max-h-72 w-auto max-w-full object-contain" />
        </div>
        <Textarea label="Alt text" rows={3} maxLength={300} value={alt} onChange={(e) => setAlt(e.target.value)} hint={`${alt.length}/300 · Describe the image for people using screen readers. Leave empty only for purely decorative images.`} />
        <DetailList items={[
          { label: "Dimensions", value: media.width && media.height ? `${media.width} × ${media.height}px` : null },
          { label: "Size", value: fmtBytes(media.sizeBytes) }, { label: "Type", value: media.contentType }, { label: "Uploaded", value: fmtDateTime(media.createdAt) },
          { label: "Folder", value: media.folder }, { label: "URL", value: <code className="break-all text-xs">{media.url}</code> },
        ]} />
        <div>
          <h3 className="mb-2 text-sm font-semibold text-navy-900">Where this file is used</h3>
          {blockedUsage && <div className="mb-3"><Callout tone="warning" title="Cannot delete: file is in use">Remove or replace it in the places below, then try again.</Callout></div>}
          {usage.loading ? <Skeleton className="h-16 w-full" /> : usage.error ? <ErrorState compact error={usage.error} onRetry={usage.refetch} />
            : (blockedUsage ?? usage.data)?.length === 0 ? <p className="text-sm text-slate-500">Not used anywhere. Safe to delete.</p>
            : <UsageList usage={blockedUsage ?? usage.data ?? []} />}
        </div>
      </div>
    </Drawer>
  );
}

export function MediaLibrary() {
  const { values, page, set } = useUrlFilters(["q"] as const);
  const [text, setText] = useSearchField(values.q, (q) => set({ q }));
  const [selected, setSelected] = useState<MediaDto | null>(null);
  const q = useQuery({ ...values, page }, (signal) => apiList<MediaDto>("/admin/media", { search: values.q, page, pageSize: 36 }, signal));

  return (
    <>
      <PageHeader title="Media library" description="Images used across the site. JPG, PNG, WebP or GIF up to 8 MB. Every image should have alt text."
        actions={<UploadButton multiple label="Upload images" onUploaded={() => { set({ q: "" }); q.refetch(); }} />} />
      <Toolbar><SearchInput value={text} onChange={setText} placeholder="Search file name or alt text…" className="w-full sm:w-80" /></Toolbar>
      {q.error && !q.data ? <ErrorState error={q.error} onRetry={q.refetch} />
        : q.data && q.data.items.length === 0 ? <EmptyState title={values.q ? "No images match your search" : "No images uploaded yet"} description="Use “Upload images” to add your first file." />
        : <div className={q.loading && q.data ? "opacity-60 transition-opacity" : ""}><MediaGrid items={q.data?.items} loading={q.loading} selectedId={selected?.id} onSelect={setSelected} /></div>}
      <Pagination meta={q.data?.meta} onPage={(p) => set({ page: p })} />
      {selected && <MediaDetail key={selected.id} media={selected} onClose={() => setSelected(null)} onChanged={() => { q.refetch(); setSelected(null); }} />}
    </>
  );
}
