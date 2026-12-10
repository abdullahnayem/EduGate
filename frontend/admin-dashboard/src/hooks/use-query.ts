"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, isAbortError } from "@/lib/api";

interface State<T> { key: string; data?: T; error?: ApiError | Error }

export interface QueryResult<T> {
  data: T | undefined;
  error: ApiError | Error | undefined;
  /** true while there is no result yet for the current key (initial load or key change) */
  loading: boolean;
  refetch: () => void;
  setData: (updater: (prev: T | undefined) => T | undefined) => void;
}

/**
 * Small fetch hook: aborts stale requests, keeps the previous data visible while a new key loads,
 * and never calls setState synchronously inside an effect.
 */
export function useQuery<T>(key: unknown, fetcher: (signal: AbortSignal) => Promise<T>, options: { enabled?: boolean } = {}): QueryResult<T> {
  const enabled = options.enabled ?? true;
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<State<T> | null>(null);
  const fetcherRef = useRef(fetcher);
  useEffect(() => { fetcherRef.current = fetcher; });

  const fullKey = `${JSON.stringify(key)}#${nonce}`;

  useEffect(() => {
    if (!enabled) return;
    const ac = new AbortController();
    fetcherRef.current(ac.signal).then(
      (data) => { if (!ac.signal.aborted) setState({ key: fullKey, data }); },
      (error: unknown) => {
        if (ac.signal.aborted || isAbortError(error)) return;
        setState({ key: fullKey, error: error instanceof Error ? error : new Error(String(error)) });
      },
    );
    return () => ac.abort();
  }, [fullKey, enabled]);

  const refetch = useCallback(() => setNonce((n) => n + 1), []);
  const setData = useCallback((updater: (prev: T | undefined) => T | undefined) => {
    setState((s) => (s ? { ...s, data: updater(s.data) } : s));
  }, []);

  const current = state?.key === fullKey;
  return {
    data: state?.data,
    error: current ? state?.error : undefined,
    loading: enabled && !current,
    refetch,
    setData,
  };
}
