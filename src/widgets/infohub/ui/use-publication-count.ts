"use client";
import {
  useEffect,
  useState
} from "react";

/** A complete page is already an exact count; otherwise fetch the complete matching total. */
export function usePublicationCount({
  categorySlug,
  categoryIds,
  enabled,
  hasNextPage,
  loadedCount
}: {
  categorySlug?: string;
  categoryIds?: string[];
  enabled: boolean;
  hasNextPage: boolean;
  loadedCount: number;
}) {
  const params = new URLSearchParams();
  if (categorySlug)
    params.set(
      "categorySlug",
      categorySlug
    );
  categoryIds?.forEach((id) =>
    params.append("categoryId", id)
  );
  const key = params.toString();
  const [result, setResult] = useState<{
    key: string;
    total?: number;
    failed?: boolean;
  }>();
  useEffect(() => {
    if (!enabled || !hasNextPage)
      return;
    const controller =
      new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    let active = true;
    void (async () => {
      try {
        const response = await fetch(
          `/api/public/publication-count${key ? `?${key}` : ""}`,
          { signal: controller.signal }
        );
        if (!response.ok)
          throw new Error(
            "Publication count unavailable"
          );
        const data =
          (await response.json()) as {
            total?: unknown;
          };
        if (
          typeof data.total !==
            "number" ||
          !Number.isSafeInteger(
            data.total
          ) ||
          data.total < 0
        )
          throw new Error(
            "Invalid publication count"
          );
        if (active)
          setResult({
            key,
            total: data.total
          });
      } catch {
        if (active)
          setResult({
            key,
            failed: true
          });
      } finally {
        clearTimeout(timeout);
      }
    })();
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [key, enabled, hasNextPage]);
  if (!enabled)
    return {
      total: undefined,
      failed: false
    };
  if (!hasNextPage)
    return {
      total: loadedCount,
      failed: false
    };
  return {
    total:
      result?.key === key
        ? result.total
        : undefined,
    failed:
      result?.key === key &&
      Boolean(result.failed)
  };
}
