/** Canonical public origin, no trailing slash. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

/** Browser-side API base. Empty string = same origin (production, behind nginx). */
export const PUBLIC_API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

/** Server-side API base (SSR/ISR/proxy). Falls back to the public base, then local dev. */
export function internalApiUrl(): string {
  return (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5080").replace(/\/+$/, "");
}

/** Build-time escape hatch: when the API is not reachable during `next build`. */
export const BUILD_OFFLINE = process.env.EDUGATE_BUILD_OFFLINE === "1";

export const DEFAULT_REVALIDATE = 60;
