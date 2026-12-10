import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError, errorMessage } from "./api";

export interface ServerErrorResult {
  /** every server-side validation message, "field: message", for the summary banner */
  summary: string[];
  /** message for non-validation failures (conflict, forbidden, network...) */
  general: string | null;
}

function toFieldPath(key: string): string {
  // API keys are already camelCase paths (e.g. "seo.title", "sections[0].key"); tolerate PascalCase just in case.
  return key.split(".").map((seg) => seg.charAt(0).toLowerCase() + seg.slice(1)).join(".");
}

const humanKey = (k: string) => k.replace(/\[\d+\]/g, (m) => ` ${Number(m.slice(1, -1)) + 1}`).replace(/\./g, " › ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());

/**
 * Maps the API's `validation_failed` details onto React Hook Form fields (case-insensitive path match).
 * Returns what could not be placed on a field so the caller can show it in a banner.
 */
export function applyServerErrors<T extends FieldValues>(e: unknown, setError: UseFormSetError<T>, fieldMap?: Record<string, string>): ServerErrorResult {
  if (e instanceof ApiError && e.isValidation && e.details) {
    const summary: string[] = [];
    for (const [key, messages] of Object.entries(e.details)) {
      const path = fieldMap?.[key] ?? toFieldPath(key);
      const msg = messages.join(" ");
      summary.push(`${humanKey(path)}: ${msg}`);
      setError(path as Path<T>, { type: "server", message: msg });
    }
    return { summary, general: null };
  }
  return { summary: [], general: errorMessage(e) };
}

/** Empty string -> null for optional API fields. */
export const nn = (v: string | null | undefined): string | null => (v && v.trim() !== "" ? v.trim() : null);
/** HTML editor output: treat "<p></p>" as empty. */
export const nnHtml = (v: string | null | undefined): string | null => (v && v.replace(/<[^>]*>/g, "").trim() !== "" || (v ?? "").includes("<img") || (v ?? "").includes("<table") ? v ?? null : null);
