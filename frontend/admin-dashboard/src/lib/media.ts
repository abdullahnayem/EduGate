import { apiUpload } from "./api";
import type { MediaDto } from "./types";

/** Mirrors the server rules in MediaService: JPG/PNG/WebP/GIF only, 8 MB max (server also verifies the real bytes). */
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
export const ALLOWED_IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif"] as const;
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const ACCEPT_ATTR = ALLOWED_IMAGE_EXTENSIONS.join(",");

export function validateImageFile(file: File): string | null {
  const ext = file.name.includes(".") ? `.${file.name.split(".").pop()?.toLowerCase()}` : "";
  if (!(ALLOWED_IMAGE_EXTENSIONS as readonly string[]).includes(ext)) return `"${file.name}": only JPG, PNG, WebP and GIF images are allowed.`;
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) return `"${file.name}": the file type ${file.type || "(unknown)"} is not an allowed image type.`;
  if (file.size === 0) return `"${file.name}" is empty.`;
  if (file.size > MAX_UPLOAD_BYTES) return `"${file.name}" is larger than 8 MB.`;
  return null;
}

export function uploadImage(file: File, opts: { altText?: string; folder?: string } = {}, signal?: AbortSignal): Promise<MediaDto> {
  const form = new FormData();
  form.append("file", file);
  if (opts.altText) form.append("altText", opts.altText);
  if (opts.folder) form.append("folder", opts.folder);
  return apiUpload<MediaDto>("/admin/media", form, signal);
}
