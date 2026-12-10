import { z } from "zod";
import type { SeoDto, SeoInput } from "./types";
import { nn } from "./forms";

export const optionalHttpUrl = (max = 500) =>
  z.string().max(max, `Use at most ${max} characters.`).refine((v) => {
    if (!v.trim()) return true;
    try { const u = new URL(v.trim()); return u.protocol === "http:" || u.protocol === "https:"; } catch { return false; }
  }, "Enter a full http(s) URL, for example https://example.com");

export const seoSchema = z.object({
  title: z.string().max(120, "Use at most 120 characters."),
  description: z.string().max(320, "Use at most 320 characters."),
  canonicalUrl: optionalHttpUrl(),
  ogImageId: z.number().nullable(),
  noIndex: z.boolean(),
});

export const emptySeo: SeoInput = { title: "", description: "", canonicalUrl: "", ogImageId: null, noIndex: false };
export const seoToForm = (s: SeoDto | null | undefined): SeoInput => s ? { title: s.title ?? "", description: s.description ?? "", canonicalUrl: s.canonicalUrl ?? "", ogImageId: s.ogImage?.id ?? null, noIndex: s.noIndex } : emptySeo;
export const seoToApi = (s: SeoInput) => ({ title: nn(s.title), description: nn(s.description), canonicalUrl: nn(s.canonicalUrl), ogImageId: s.ogImageId, noIndex: s.noIndex });

export const slugField = (max = 200) =>
  z.string().max(max, `Use at most ${max} characters.`).regex(/^[a-z0-9-]*$/, "Use lowercase letters, numbers and hyphens only.");

export const intField = (label = "Value", min = 0) =>
  z.number({ error: `${label} must be a number.` }).int(`${label} must be a whole number.`).min(min, `${label} must be at least ${min}.`);
