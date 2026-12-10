"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { ApiError, apiPost } from "@/lib/api/browser";
import type { SubmissionResult } from "@/lib/api/types";

export interface LeadSubmitState {
  status: "idle" | "submitting" | "success";
  result: SubmissionResult | null;
  formError: string | null;
  fieldSummary: string[];
}

/**
 * Shared submit logic for the three lead forms: double-submit lock, formStartedAtMs, honeypot passthrough,
 * server `validation_failed` mapping to fields, and friendly 429 handling.
 */
export function useLeadForm<T extends FieldValues>(endpoint: string, form: UseFormReturn<T>, toPayload: (values: T, startedAt: number) => Record<string, unknown>) {
  const startedAt = useRef<number>(0);
  const lock = useRef(false);
  const [state, setState] = useState<LeadSubmitState>({ status: "idle", result: null, formError: null, fieldSummary: [] });

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const submit = useCallback(
    async (values: T) => {
      if (lock.current) return;
      lock.current = true;
      setState({ status: "submitting", result: null, formError: null, fieldSummary: [] });
      try {
        const { data } = await apiPost<SubmissionResult>(endpoint, toPayload(values, startedAt.current));
        setState({ status: "success", result: data, formError: null, fieldSummary: [] });
      } catch (e) {
        const err = e instanceof ApiError ? e : new ApiError(0, "unknown", "Something went wrong. Please try again.");
        const known = new Map((Object.keys(form.getValues()) as string[]).map((k) => [k.toLowerCase(), k]));
        const unmatched: string[] = [];
        let firstField: string | null = null;
        if (err.code === "validation_failed" && err.details) {
          for (const [key, messages] of Object.entries(err.details)) {
            const field = known.get(key.replace(/^\$\./, "").toLowerCase());
            const text = messages.join(" ");
            if (field) {
              form.setError(field as Path<T>, { type: "server", message: text });
              firstField ??= field;
            } else {
              unmatched.push(text);
            }
          }
        }
        let formError: string | null = null;
        if (err.code === "rate_limited" || err.status === 429) {
          const wait = err.retryAfterSeconds;
          formError = `You have sent several requests in a short time. Please wait ${wait ? `about ${wait < 90 ? `${Math.max(1, Math.round(wait))} seconds` : `${Math.ceil(wait / 60)} minutes`}` : "a minute"} and try again.`;
        } else if (err.code === "validation_failed") {
          formError = firstField || unmatched.length ? "Please check the highlighted fields and try again." : err.message;
        } else {
          formError = err.message;
        }
        setState({ status: "idle", result: null, formError, fieldSummary: unmatched });
        if (firstField) form.setFocus(firstField as Path<T>);
      } finally {
        lock.current = false;
      }
    },
    [endpoint, form, toPayload],
  );

  return { state, submit };
}
