import { PUBLIC_API_URL, SITE_URL } from "@/lib/env";
import type { ApiEnvelope, MediaRef } from "./types";

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, string[]> | null;
  readonly retryAfterSeconds: number | null;

  constructor(
    status: number,
    code: string,
    message: string,
    details: Record<string, string[]> | null = null,
    retryAfterSeconds: number | null = null,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  get isNotFound(): boolean {
    return this.status === 404 || this.code === "not_found";
  }
}

/** Parses an API response (envelope or not) into data/meta, throwing ApiError on failure. */
export async function parseEnvelope<T>(res: Response): Promise<{ data: T; meta: ApiEnvelope<T>["meta"] }> {
  const retryHeader = res.headers.get("Retry-After");
  const retryAfter = retryHeader && Number.isFinite(Number(retryHeader)) ? Number(retryHeader) : null;

  let body: ApiEnvelope<T> | null = null;
  try {
    body = (await res.json()) as ApiEnvelope<T>;
  } catch {
    body = null;
  }

  if (!res.ok || !body || body.success === false) {
    const code = body?.error?.code ?? (res.status === 429 ? "rate_limited" : res.status === 404 ? "not_found" : "server_error");
    const message = body?.error?.message ?? (res.status === 429 ? "Too many requests. Please try again shortly." : "Something went wrong. Please try again later.");
    throw new ApiError(res.status, code, message, body?.error?.details ?? null, retryAfter);
  }
  return { data: body.data as T, meta: body.meta };
}

export function buildQuery(params?: Record<string, string | number | boolean | null | undefined>): string {
  if (!params) return "";
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/** Media URLs from the API are relative (/media/...). Make them absolute for next/image. */
export function mediaUrl(media: MediaRef | string | null | undefined): string | null {
  const raw = typeof media === "string" ? media : media?.url;
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return raw;
  const base = PUBLIC_API_URL || SITE_URL;
  return `${base}${raw.startsWith("/") ? raw : `/${raw}`}`;
}
