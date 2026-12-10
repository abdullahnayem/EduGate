import "server-only";
import { connection } from "next/server";
import { BUILD_OFFLINE, DEFAULT_REVALIDATE, internalApiUrl } from "@/lib/env";
import { ApiError, buildQuery, parseEnvelope } from "./shared";
import type { PageMeta } from "./types";

export interface GetOptions {
  params?: Record<string, string | number | boolean | null | undefined>;
  revalidate?: number | false;
  tags?: string[];
}

/** GET from the API on the server, with Next data-cache revalidation. Throws ApiError. */
export async function apiGet<T>(path: string, opts: GetOptions = {}): Promise<{ data: T; meta: PageMeta | null }> {
  // When the API is unreachable during `next build`, defer rendering to request time.
  if (BUILD_OFFLINE) await connection();

  const url = `${internalApiUrl()}/api/v1${path}${buildQuery(opts.params)}`;
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: opts.revalidate ?? DEFAULT_REVALIDATE, tags: opts.tags },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new ApiError(503, "api_unreachable", "The content service is temporarily unavailable.");
  }
  return parseEnvelope<T>(res);
}

/** Like apiGet, but resolves to null on 404 instead of throwing. */
export async function apiGetOrNull<T>(path: string, opts: GetOptions = {}): Promise<{ data: T; meta: PageMeta | null } | null> {
  try {
    return await apiGet<T>(path, opts);
  } catch (e) {
    if (e instanceof ApiError && e.isNotFound) return null;
    throw e;
  }
}
