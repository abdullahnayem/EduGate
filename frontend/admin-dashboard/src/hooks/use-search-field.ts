"use client";

import { useEffect, useRef, useState } from "react";
import { useDebounce } from "./use-debounce";

/**
 * Text input that writes to the URL after a debounce, and follows external URL changes
 * (e.g. "Clear filters") without fighting the user while they type.
 */
export function useSearchField(urlValue: string, commit: (v: string) => void, delay = 350): [string, (v: string) => void] {
  const [text, setText] = useState(urlValue);
  const [seen, setSeen] = useState(urlValue);
  const debounced = useDebounce(text, delay);
  const commitRef = useRef(commit);
  const lastCommitted = useRef(urlValue);
  useEffect(() => { commitRef.current = commit; });

  if (urlValue !== seen) {
    setSeen(urlValue);
    if (urlValue !== debounced && urlValue !== text) setText(urlValue);
  }

  useEffect(() => { lastCommitted.current = urlValue; }, [urlValue]);
  useEffect(() => {
    if (debounced !== lastCommitted.current) {
      lastCommitted.current = debounced;
      commitRef.current(debounced);
    }
  }, [debounced]);

  return [text, setText];
}
