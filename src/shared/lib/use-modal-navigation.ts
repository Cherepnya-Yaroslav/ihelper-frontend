"use client";

import { useCallback, useEffect, useRef, useState, type SetStateAction } from "react";
import { useSearchParams } from "next/navigation";

/** Keep landing sections in browser history, including Back/Forward and direct links. */
export function useModalNavigation<T extends string>(allowed: ReadonlySet<string>) {
  const query = useSearchParams().get("modal");
  const parse = useCallback((value: string | null): T | null =>
    value && allowed.has(value) ? value as T : null, [allowed]);
  const [activeModal, setModal] = useState<T | null>(() => parse(query));
  const current = useRef(activeModal);

  useEffect(() => {
    current.current = parse(query);
    setModal(current.current);
  }, [query, parse]);

  useEffect(() => {
    const onPopState = () => {
      current.current = parse(new URL(window.location.href).searchParams.get("modal"));
      setModal(current.current);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [parse]);

  const setActiveModal = useCallback((
    update: SetStateAction<T | null>,
    historyMode?: "push" | "replace"
  ) => {
    const next = typeof update === "function" ? update(current.current) : update;
    current.current = next;
    setModal(next);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("modal", next);
    else url.searchParams.delete("modal");
    if (url.href !== window.location.href) {
      const method = (historyMode ?? (next ? "push" : "replace")) === "push"
        ? "pushState" : "replaceState";
      window.history[method](null, "", url.pathname + url.search + url.hash);
    }
  }, []);

  return [activeModal, setActiveModal] as const;
}
