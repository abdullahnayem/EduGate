"use client";

import { useRef, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/dialog";
import { Badge, EmptyState, ErrorState, Pagination, SearchInput, Skeleton, Tabs } from "@/components/ui/data";
import { cn } from "@/components/ui/cn";
import { useToast } from "@/components/ui/toast";
import { useDebounce } from "@/hooks/use-debounce";
import { useQuery } from "@/hooks/use-query";
import { apiGet, apiList, errorMessage } from "@/lib/api";
import { mediaUrl } from "@/lib/config";
import { ACCEPT_ATTR, uploadImage, validateImageFile } from "@/lib/media";
import type { MediaDto, MediaRef } from "@/lib/types";

/** Upload one or more images with client-side type/size checks. */
export function UploadButton({ onUploaded, multiple, label = "Upload image", variant = "primary" }: { onUploaded: (items: MediaDto[]) => void; multiple?: boolean; label?: string; variant?: "primary" | "secondary" | "accent" }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    const problems = list.map(validateImageFile).filter((p): p is string => !!p);
    if (problems.length) { toast.error(problems[0] + (problems.length > 1 ? ` (+${problems.length - 1} more)` : "")); if (input.current) input.current.value = ""; return; }
    setBusy(true);
    const done: MediaDto[] = [];
    try {
      for (const f of list) done.push(await uploadImage(f, { altText: f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") }));
      toast.success(done.length === 1 ? "Image uploaded. Remember to give it descriptive alt text." : `${done.length} images uploaded.`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
      if (done.length) onUploaded(done);
    }
  };

  return (
    <>
      <input ref={input} type="file" accept={ACCEPT_ATTR} multiple={multiple} className="sr-only" tabIndex={-1} aria-label={label} onChange={(e) => void onFiles(e.target.files)} />
      <Button variant={variant} loading={busy} onClick={() => input.current?.click()}><Upload className="h-4 w-4" aria-hidden="true" />{label}</Button>
    </>
  );
}

export function MediaGrid({ items, onSelect, selectedId, loading }: { items: MediaDto[] | undefined; onSelect: (m: MediaDto) => void; selectedId?: number | null; loading?: boolean }) {
  if (loading && !items) {
    return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-square h-auto w-full" />)}</div>;
  }
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4" aria-label="Media files">
      {items?.map((m) => (
        <li key={m.id}>
          <button type="button" onClick={() => onSelect(m)} aria-pressed={selectedId === m.id}
            className={cn("group block w-full overflow-hidden rounded-lg border bg-white text-left transition hover:border-navy-600 hover:shadow-md", selectedId === m.id ? "border-gold-500 ring-2 ring-gold-500" : "border-navy-100")}>
            <span className="block aspect-square bg-[conic-gradient(#eef1f8_25%,#fff_0_50%,#eef1f8_0_75%,#fff_0)] bg-[length:16px_16px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl(m.thumbnailUrl ?? m.url)} alt={m.altText ?? ""} loading="lazy" className="h-full w-full object-contain" />
            </span>
            <span className="block space-y-0.5 px-2 py-1.5">
              <span className="block truncate text-xs font-medium text-navy-900" title={m.originalFileName}>{m.originalFileName}</span>
              <span className="flex items-center gap-1 text-[11px] text-slate-500">{m.width && m.height ? `${m.width}×${m.height}` : ""}{!m.altText && <Badge tone="amber">No alt text</Badge>}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Modal used by every form that needs an image: browse the library or upload a new file. */
export function MediaPicker({ open, onClose, onSelect, title = "Choose an image" }: { open: boolean; onClose: () => void; onSelect: (m: MediaDto) => void; title?: string }) {
  const [tab, setTab] = useState<"library" | "upload">("library");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const list = useQuery({ q, page, open }, (signal) => apiList<MediaDto>("/admin/media", { search: q, page, pageSize: 24 }, signal), { enabled: open });

  return (
    <Modal open={open} onClose={onClose} title={title} description="Select an existing file from the media library, or upload a new one." size="xl" layer={2}>
      <div className="space-y-4">
        <Tabs label="Source" value={tab} onChange={setTab} tabs={[{ id: "library", label: "Media library" }, { id: "upload", label: "Upload new" }]} />
        {tab === "upload" ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border-2 border-dashed border-navy-200 bg-navy-50/50 px-4 py-12 text-center">
            <ImagePlus className="h-8 w-8 text-navy-700" aria-hidden="true" />
            <p className="text-sm text-slate-600">JPG, PNG, WebP or GIF, up to 8 MB. Uploaded images are re-encoded and resized by the server.</p>
            <UploadButton onUploaded={(items) => { setTab("library"); setSearch(""); setPage(1); list.refetch(); if (items[0]) onSelect(items[0]); }} />
          </div>
        ) : (
          <>
            <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by file name or alt text…" className="max-w-sm" />
            {list.error && !list.data ? <ErrorState error={list.error} onRetry={list.refetch} compact />
              : list.data && list.data.items.length === 0 ? <EmptyState title="No images found" description={q ? "Try a different search." : "Upload your first image from the Upload tab."} />
              : <MediaGrid items={list.data?.items} loading={list.loading} onSelect={onSelect} />}
            <Pagination meta={list.data?.meta} onPage={setPage} />
          </>
        )}
      </div>
    </Modal>
  );
}

/** Form control: shows the current image with Choose / Remove. Value is the media id. */
export function MediaField({ label, value, initial, onChange, hint, error, aspect = "video" }: {
  label: string; value: number | null | undefined; initial?: MediaRef | null; onChange: (id: number | null) => void; hint?: string; error?: string; aspect?: "video" | "square";
}) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<MediaDto | null>(null);
  const known = picked?.id === value || initial?.id === value;
  const fetched = useQuery(["media-one", value], (signal) => apiGet<MediaDto>(`/admin/media/${value}`, undefined, signal), { enabled: value != null && !known });
  const shown = value == null ? null : picked?.id === value ? { url: picked.url, alt: picked.altText } : initial?.id === value ? { url: initial.url, alt: initial.alt } : fetched.data ? { url: fetched.data.url, alt: fetched.data.altText } : { url: "", alt: null };
  return (
    <div>
      <p className="mb-1 text-[13px] font-medium text-navy-900">{label}</p>
      <div className="flex items-center gap-3 rounded-md border border-navy-200 bg-white p-2">
        <div className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded bg-navy-50", aspect === "square" ? "h-16 w-16" : "h-16 w-28")}>
          {shown?.url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={mediaUrl(shown.url)} alt={shown.alt ?? ""} className="h-full w-full object-contain" />
            : <ImagePlus className="h-5 w-5 text-navy-200" aria-hidden="true" />}
        </div>
        <div className="min-w-0 flex-1 text-xs text-slate-500">{value != null ? <>Media #{value}{shown?.alt ? ` · ${shown.alt}` : ""}</> : "No image selected"}</div>
        <div className="flex shrink-0 gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>{value != null ? "Change" : "Choose"}</Button>
          {value != null && <Button variant="danger-ghost" size="icon" aria-label={`Remove ${label}`} onClick={() => { onChange(null); setPicked(null); }}><Trash2 className="h-4 w-4" /></Button>}
        </div>
      </div>
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p role="alert" className="mt-1 text-xs font-medium text-red-700">{error}</p>}
      <MediaPicker open={open} onClose={() => setOpen(false)} onSelect={(m) => { setPicked(m); onChange(m.id); setOpen(false); }} />
    </div>
  );
}
