import { API_URL } from "./config";
import type { LoginResponse, PageMeta, Paged } from "./types";

/* ------------------------------------------------------------------ */
/* Errors                                                              */
/* ------------------------------------------------------------------ */

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, string[]> | null;
  readonly retryAfter: number | null;
  readonly traceId: string | null;

  constructor(init: { status: number; code: string; message: string; details?: Record<string, string[]> | null; retryAfter?: number | null; traceId?: string | null }) {
    super(init.message);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.details = init.details ?? null;
    this.retryAfter = init.retryAfter ?? null;
    this.traceId = init.traceId ?? null;
  }

  get isForbidden() { return this.status === 403; }
  get isNotFound() { return this.status === 404; }
  get isConflict() { return this.status === 409; }
  get isValidation() { return this.code === "validation_failed"; }
}

export function isAbortError(e: unknown): boolean {
  return (e instanceof DOMException && e.name === "AbortError") || (e instanceof Error && e.name === "AbortError");
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 403) return "You do not have permission to do this.";
    if (e.status === 429) return e.retryAfter ? `Too many requests. Please try again in ${e.retryAfter} seconds.` : "Too many requests. Please try again shortly.";
    if (e.code === "network_error") return "Cannot reach the server. Check your connection and try again.";
    if (e.isValidation && e.details) {
      const first = Object.values(e.details)[0]?.[0];
      if (first) return first;
    }
    return e.message;
  }
  if (e instanceof Error) return e.message;
  return "Something went wrong.";
}

/* ------------------------------------------------------------------ */
/* Session (access token lives in memory only)                         */
/* ------------------------------------------------------------------ */

type SessionListener = (event: { type: "refreshed"; session: LoginResponse } | { type: "lost" }) => void;

let accessToken: string | null = null;
let accessExpiresAt = 0;
let refreshPromise: Promise<LoginResponse> | null = null;
const listeners = new Set<SessionListener>();

export function onSessionEvent(l: SessionListener): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
function emit(e: Parameters<SessionListener>[0]) { listeners.forEach((l) => l(e)); }

export function setSession(res: LoginResponse | null) {
  accessToken = res?.accessToken ?? null;
  accessExpiresAt = res ? new Date(res.accessTokenExpiresAt).getTime() : 0;
}

export function hasAccessToken() { return accessToken !== null; }

const CSRF_HEADERS = { "X-EduGate-CSRF": "1" };

async function parseEnvelope(res: Response): Promise<{ data: unknown; meta: PageMeta | null }> {
  const retryHeader = res.headers.get("Retry-After");
  const retryAfter = retryHeader && /^\d+$/.test(retryHeader) ? Number(retryHeader) : null;
  if (res.status === 204) return { data: undefined, meta: null };

  let body: { success?: boolean; data?: unknown; meta?: PageMeta | null; error?: { code?: string; message?: string; details?: Record<string, string[]> | null } | null; traceId?: string } | null = null;
  try { body = await res.json(); } catch { body = null; }

  if (!res.ok || !body || body.success === false) {
    throw new ApiError({
      status: res.status,
      code: body?.error?.code ?? (res.status === 401 ? "unauthorized" : res.status === 429 ? "rate_limited" : "error"),
      message: body?.error?.message ?? (res.status === 429 ? "Too many requests." : `Request failed (${res.status}).`),
      details: body?.error?.details ?? null,
      retryAfter,
      traceId: body?.traceId ?? null,
    });
  }
  return { data: body.data, meta: body.meta ?? null };
}

async function rawFetch(input: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch (e) {
    if (isAbortError(e)) throw e;
    throw new ApiError({ status: 0, code: "network_error", message: "Cannot reach the server." });
  }
}

/** Exchanges the HttpOnly refresh cookie for a new access token. Concurrent callers share one request. */
export function refreshSession(): Promise<LoginResponse> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await rawFetch(`${API_URL}/api/v1/auth/refresh`, { method: "POST", credentials: "include", headers: CSRF_HEADERS });
        const { data } = await parseEnvelope(res);
        const session = data as LoginResponse;
        setSession(session);
        emit({ type: "refreshed", session });
        return session;
      } catch (e) {
        setSession(null);
        throw e;
      } finally {
        // keep the promise for a tick so simultaneous 401s coalesce, then allow a new refresh
        setTimeout(() => { refreshPromise = null; }, 0);
      }
    })();
  }
  return refreshPromise;
}

export async function loginRequest(email: string, password: string, signal?: AbortSignal): Promise<LoginResponse> {
  const res = await rawFetch(`${API_URL}/api/v1/auth/login`, {
    method: "POST", credentials: "include", signal,
    headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }),
  });
  const { data } = await parseEnvelope(res);
  const session = data as LoginResponse;
  setSession(session);
  return session;
}

export async function logoutRequest(): Promise<void> {
  try {
    await rawFetch(`${API_URL}/api/v1/auth/logout`, { method: "POST", credentials: "include", headers: CSRF_HEADERS });
  } catch { /* the local session is cleared regardless */ }
  setSession(null);
}

/* ------------------------------------------------------------------ */
/* Requests                                                            */
/* ------------------------------------------------------------------ */

export type Query = Record<string, string | number | boolean | null | undefined>;

export function buildQuery(params?: Query): string {
  if (!params) return "";
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  query?: Query;
  body?: unknown;
  form?: FormData;
  signal?: AbortSignal;
  /** Skip the Authorization header and 401 refresh handling (auth endpoints). */
  anonymous?: boolean;
}

async function authedFetch(path: string, opts: RequestOptions, headers: Record<string, string>): Promise<Response> {
  const url = `${API_URL}/api/v1${path}${buildQuery(opts.query)}`;
  const run = () => rawFetch(url, {
    method: opts.method ?? "GET",
    signal: opts.signal,
    headers: { ...headers, ...(accessToken && !opts.anonymous ? { Authorization: `Bearer ${accessToken}` } : {}) },
    body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    cache: "no-store",
  });

  if (!opts.anonymous && (!accessToken || accessExpiresAt - Date.now() < 15_000)) {
    try { await refreshSession(); } catch { /* fall through; the request below decides */ }
  }
  let res = await run();
  if (res.status === 401 && !opts.anonymous) {
    try {
      await refreshSession();
    } catch (e) {
      // Only an explicit rejection ends the session; network errors / rate limiting must not log the user out.
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) emit({ type: "lost" });
      return res;
    }
    res = await run();
    if (res.status === 401) emit({ type: "lost" });
  }
  return res;
}

async function request(path: string, opts: RequestOptions = {}): Promise<{ data: unknown; meta: PageMeta | null }> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  const res = await authedFetch(path, opts, headers);
  return parseEnvelope(res);
}

export async function apiGet<T>(path: string, query?: Query, signal?: AbortSignal): Promise<T> {
  return (await request(path, { query, signal })).data as T;
}

export async function apiList<T>(path: string, query?: Query, signal?: AbortSignal): Promise<Paged<T>> {
  const { data, meta } = await request(path, { query, signal });
  const items = (data as T[]) ?? [];
  return { items, meta: meta ?? { page: 1, pageSize: items.length, totalCount: items.length, totalPages: 1 } };
}

export async function apiSend<T = void>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown, query?: Query, signal?: AbortSignal): Promise<T> {
  return (await request(path, { method, body, query, signal })).data as T;
}

export async function apiUpload<T>(path: string, form: FormData, signal?: AbortSignal): Promise<T> {
  return (await request(path, { method: "POST", form, signal })).data as T;
}

/** Downloads a file with the Authorization header attached (a plain <a href> cannot send it). */
export async function apiDownload(path: string, query?: Query, signal?: AbortSignal): Promise<{ blob: Blob; filename: string }> {
  const res = await authedFetch(path, { query, signal }, { Accept: "text/csv,*/*" });
  if (!res.ok) {
    let message = `Download failed (${res.status}).`;
    try { const j = await res.json(); message = j?.error?.message ?? message; } catch { /* not JSON */ }
    throw new ApiError({ status: res.status, code: res.status === 403 ? "forbidden" : "error", message });
  }
  const cd = res.headers.get("Content-Disposition") ?? "";
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
  return { blob: await res.blob(), filename: match?.[1] ? decodeURIComponent(match[1]) : "download.csv" };
}

/* ------------------------------------------------------------------ */
/* Unauthenticated auth endpoints                                      */
/* ------------------------------------------------------------------ */

export async function forgotPassword(email: string): Promise<string> {
  const res = await rawFetch(`${API_URL}/api/v1/auth/forgot-password`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
  const { data } = await parseEnvelope(res);
  return (data as { message: string }).message;
}

export async function resetPassword(input: { email: string; token: string; newPassword: string }): Promise<string> {
  const res = await rawFetch(`${API_URL}/api/v1/auth/reset-password`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
  const { data } = await parseEnvelope(res);
  return (data as { message: string }).message;
}
