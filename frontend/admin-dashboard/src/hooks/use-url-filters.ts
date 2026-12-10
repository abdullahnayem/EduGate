"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Filters + pagination that live in the URL query string (shareable, survives refresh, works with back/forward).
 * Changing any filter other than `page` resets `page` to 1.
 */
export function useUrlFilters<K extends string>(keys: readonly K[], defaults: Partial<Record<K, string>> = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const spString = sp.toString();

  const values = useMemo(() => {
    const out = {} as Record<K, string>;
    const params = new URLSearchParams(spString);
    for (const k of keys) out[k] = params.get(k) ?? defaults[k] ?? "";
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spString, keys]);

  const page = Math.max(1, Number(new URLSearchParams(spString).get("page")) || 1);

  const set = useCallback((patch: Partial<Record<K | "page", string | number | null>>) => {
    const params = new URLSearchParams(spString);
    let resetPage = true;
    for (const [k, v] of Object.entries(patch)) {
      if (k === "page") resetPage = false;
      if (v === null || v === undefined || v === "" || (defaults as Record<string, string>)[k] === String(v)) params.delete(k);
      else params.set(k, String(v));
    }
    if (resetPage && !("page" in patch)) params.delete("page");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spString, pathname, router]);

  const clear = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname]);
  const activeCount = keys.filter((k) => values[k] && values[k] !== (defaults[k] ?? "") && k !== ("q" as K)).length;

  return { values, page, set, clear, activeCount };
}
