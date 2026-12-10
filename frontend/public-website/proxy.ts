import { NextResponse, type NextRequest } from "next/server";
import { SITE_URL, internalApiUrl } from "@/lib/env";

/**
 * Legacy URL redirects. Runs only for paths that are NOT known routes (see matcher), asks the API
 * (/api/v1/redirects/resolve) whether the path has a configured redirect, and caches answers in memory.
 */
interface CacheEntry {
  to: string | null;
  status: number;
  expires: number;
}

const TTL_MS = 60_000;
const MAX_ENTRIES = 500;
const cache = new Map<string, CacheEntry>();

function remember(path: string, to: string | null, status: number) {
  if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
  cache.set(path, { to, status, expires: Date.now() + TTL_MS });
}

/** The API emits /blog/{slug}; the site serves /blogs/{slug}. Only same-site relative targets are followed. */
function normalizeTarget(to: string): string | null {
  if (!to.startsWith("/") || to.startsWith("//")) return null;
  return to === "/blog" || to.startsWith("/blog/") ? `/blogs${to.slice(5)}` : to;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();

  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  let hit = cache.get(path);
  if (hit && hit.expires < Date.now()) hit = undefined;

  if (!hit) {
    try {
      const res = await fetch(`${internalApiUrl()}/api/v1/redirects/resolve?path=${encodeURIComponent(path)}`, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(1500),
      });
      if (!res.ok) return NextResponse.next();
      const body = (await res.json()) as { data?: { redirect?: { to: string; statusCode: number } | null } };
      const r = body.data?.redirect;
      const target = r ? normalizeTarget(r.to) : null;
      remember(path, target, r?.statusCode ?? 301);
      hit = cache.get(path);
    } catch {
      // API slow or down: fall through to the normal 404 rather than blocking the request.
      return NextResponse.next();
    }
  }

  if (hit?.to) {
    const status = [301, 302, 307, 308].includes(hit.status) ? hit.status : 301;
    return NextResponse.redirect(new URL(`${hit.to}${hit.to.includes("?") ? "" : search}`, SITE_URL), status);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/|api/|study-in-uk|study-in-australia|study-in-japan|universities|blogs?|services|about|contact|book-consultation|policy-and-conditions|privacy-policy|success-stories|.*\\..*).+)",
  ],
};
