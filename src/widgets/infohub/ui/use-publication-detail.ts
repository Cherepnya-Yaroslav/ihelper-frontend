"use client";

import {
  useGetPostBySlugQuery,
  useGetPostAuthorBySlugQuery,
  useGetPostMetricsQuery
} from "@/lib/api";

/** Never reuse the preceding article's content, author or metrics for a new slug. */
export function usePublicationDetail(
  slug: string
) {
  const post = useGetPostBySlugQuery(
    slug || "",
    { skip: !slug }
  );
  const currentPost =
    post.currentData?.post;
  const author =
    useGetPostAuthorBySlugQuery(
      currentPost?.slug || "",
      {
        skip: !currentPost?.slug
      }
    );
  const currentAuthor = currentPost
    ? author.currentData
    : undefined;
  const metrics =
    useGetPostMetricsQuery(
      { id: currentAuthor?.databaseId },
      {
        skip: !currentAuthor?.databaseId
      }
    );
  const authorPending = Boolean(
    currentPost?.slug && !author.currentData && (author.isLoading || author.isFetching)
  );
  const metricsPending = Boolean(
    currentAuthor?.databaseId && !metrics.currentData && (metrics.isLoading || metrics.isFetching)
  );
  return {
    data: {
      post: currentPost,
      author:
        currentAuthor?.author?.node,
      metrics: currentAuthor?.databaseId
        ? metrics.currentData
        : undefined
    },
    isLoading: Boolean(
      (slug && !post.currentData && (post.isLoading || post.isFetching)) ||
      authorPending || metricsPending
    ),
    authorPending,
    metricsPending: authorPending || metricsPending,
    error: post.error,
    refetch: post.refetch
  };
}
