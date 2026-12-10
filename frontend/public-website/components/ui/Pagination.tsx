import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  basePath: string;
  /** Other query params to preserve (page is managed here). */
  query?: Record<string, string | undefined>;
}

function href(basePath: string, query: Record<string, string | undefined> | undefined, page: number): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v) sp.set(k, v);
  if (page > 1) sp.set("page", String(page));
  const s = sp.toString();
  return s ? `${basePath}?${s}` : basePath;
}

function range(page: number, total: number): (number | "gap")[] {
  const pages = new Set<number>([1, total, page, page - 1, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1];
    if (i > 0 && prev !== undefined && p - prev > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export function Pagination({ page, totalPages, basePath, query }: PaginationProps) {
  if (totalPages <= 1) return null;
  const item = "inline-flex h-11 min-w-11 items-center justify-center rounded-full px-3 text-sm font-semibold transition";
  return (
    <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={href(basePath, query, page - 1)} rel="prev" className={cn(item, "text-navy-900 hover:bg-navy-50")}>
          <ChevronLeft aria-hidden className="h-4 w-4" />
          <span className="sr-only sm:not-sr-only sm:ml-1">Previous</span>
        </Link>
      ) : null}
      {range(page, totalPages).map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} aria-hidden className="px-1 text-slate-400">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={href(basePath, query, p)}
            aria-current={p === page ? "page" : undefined}
            aria-label={`Page ${p}`}
            className={cn(item, p === page ? "bg-navy-900 text-white" : "text-navy-900 hover:bg-navy-50")}
          >
            {p}
          </Link>
        ),
      )}
      {page < totalPages ? (
        <Link href={href(basePath, query, page + 1)} rel="next" className={cn(item, "text-navy-900 hover:bg-navy-50")}>
          <span className="sr-only sm:not-sr-only sm:mr-1">Next</span>
          <ChevronRight aria-hidden className="h-4 w-4" />
        </Link>
      ) : null}
    </nav>
  );
}
