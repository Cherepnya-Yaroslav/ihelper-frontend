"use client";
import {
  useEffect,
  useState
} from "react";
import { useGetPostsQuery } from "@/lib/api";
import type {
  Post,
  PostsQueryResponse
} from "@/shared/types/utils";
import { NEWS_BATCH_SIZE } from "../config/filters";

type PageState = {
  key: string;
  previous: Post[];
  after?: string;
};

/** Append cursor pages so the archive stays reachable beyond WordPress's page-size cap. */
export function usePublicationPages({
  filterKey,
  categorySlug,
  categoryIds,
  skip
}: {
  filterKey: string;
  categorySlug?: string;
  categoryIds?: string[];
  skip: boolean;
}) {
  const key = JSON.stringify([
    filterKey,
    categorySlug,
    categoryIds,
    skip
  ]);
  const [state, setState] =
    useState<PageState>({
      key,
      previous: []
    });
  const page =
    state.key === key
      ? state
      : { key, previous: [] };
  useEffect(() => {
    setState((current) =>
      current.key === key
        ? current
        : { key, previous: [] }
    );
  }, [key]);
  const {
    currentData,
    isLoading,
    isFetching,
    error,
    refetch
  } = useGetPostsQuery(
    {
      first: NEWS_BATCH_SIZE,
      categorySlug,
      categoryIds,
      ...(page.after
        ? { after: page.after }
        : {})
    },
    { skip }
  );
  const connection = (
    currentData as
      | PostsQueryResponse
      | undefined
  )?.posts;
  const seen = new Set<string>();
  const posts = skip
    ? []
    : [
        ...page.previous,
        ...(connection?.nodes ?? [])
      ].filter((post) => {
        if (seen.has(post.id))
          return false;
        seen.add(post.id);
        return true;
      });
  const hasNextPage =
    !skip &&
    (connection
      ? Boolean(
          connection.pageInfo
            ?.hasNextPage
        )
      : page.previous.length > 0);
  const cursor =
    connection?.pageInfo?.endCursor;
  const invalidCursor = Boolean(
    connection?.pageInfo?.hasNextPage &&
      (!cursor || cursor === page.after)
  );
  const isCacheWarming =
    !skip &&
    Boolean(
      error &&
        typeof error === "object" &&
        "status" in error &&
        error.status === 503
    );
  useEffect(() => {
    if (!isCacheWarming) return;
    const timer = setTimeout(() => {
      void refetch();
    }, 30000);
    return () => clearTimeout(timer);
  }, [isCacheWarming, refetch]);
  const pending = !skip && !currentData && Boolean(isLoading || isFetching);
  const loading = pending && !page.previous.length;
  const loadingMore = pending && page.previous.length > 0;
  const initialError = !posts.length
    ? error
    : undefined;
  const moreError =
    posts.length > 0 &&
    Boolean(error || invalidCursor);
  function loadMore() {
    if (isFetching) return;
    if (error || invalidCursor) {
      void refetch();
      return;
    }
    if (!hasNextPage || !cursor) return;
    setState((current) =>
      current.key === key &&
      current.after === cursor
        ? current
        : {
            key,
            previous: posts,
            after: cursor
          }
    );
  }
  return {
    posts,
    hasNextPage,
    loading,
    loadingMore,
    error: initialError,
    moreError,
    isFetching,
    refetch,
    isCacheWarming,
    loadMore
  };
}
