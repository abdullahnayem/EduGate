"use client";

import { useMemo } from "react";
import { sanitizeHtml } from "@/lib/sanitize";
import { cn } from "@/components/ui/cn";

/** The single place API-provided HTML is rendered. Always passes through the allow-list sanitiser. */
export function RichText({ html, className }: { html: string | null | undefined; className?: string }) {
  const safe = useMemo(() => sanitizeHtml(html), [html]);
  if (!safe) return <p className="text-sm text-slate-400">Nothing to preview yet.</p>;
  return <div className={cn("eg-prose", className)} dangerouslySetInnerHTML={{ __html: safe }} />;
}
