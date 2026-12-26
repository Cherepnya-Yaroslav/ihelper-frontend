"use client";

import { withTypography } from "@/shared/lib/typography";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  useGetCategoriesQuery,
  useGetPostsQuery
} from "@/lib/api";
import {
  readSiteFilters,
  sectionHref
} from "@/shared/lib/site-filters";
import UiLink from "@/shared/ui/ui-link";
import type { Post } from "@/shared/types/utils";
import {
  editorialTab,
  publicationFilterOptions,
  resolveInfohubCategory
} from "../config/filters";
import { NewsSkeletons } from "./news-skeletons";
import { InfohubPostCard } from "./infohub-post-card";
import styles from "./infohub.module.css";

/** Real WordPress posts with the same taxonomy and URL context as the complete Infоhub. */
export function InfohubPreview() {
  const query =
    useSearchParams().toString();
  const filters = readSiteFilters(
    query,
    publicationFilterOptions
  );
  const taxonomy =
    useGetCategoriesQuery();
  const selection =
    resolveInfohubCategory(
      filters,
      taxonomy.data?.categories.nodes ??
        [],
      editorialTab(query)
    );
  const taxonomyError = taxonomy.error && !taxonomy.data;
  const skip = Boolean(selection.clarification || taxonomyError);
  const {
    currentData,
    isLoading,
    isFetching,
    error,
    refetch
  } = useGetPostsQuery(
    {
      first: 3,
      categorySlug:
        selection.categorySlug,
      categoryIds: selection.categoryIds
    },
    { skip }
  );
  const warming =
    !skip &&
    !!error &&
    typeof error === "object" &&
    "status" in error &&
    error.status === 503;
  useEffect(() => {
    if (!warming) return;
    const timer = setTimeout(() => {
      void refetch();
    }, 30000);
    return () => clearTimeout(timer);
  }, [warming, refetch]);
  const taxonomyPending = Boolean(
    skip && !taxonomy.data && (taxonomy.isLoading || taxonomy.isFetching)
  );
  const loading =
    taxonomyPending ||
    (!skip && !currentData && (isLoading || isFetching));
  const posts = skip
    ? []
    : ((
        currentData as
          | {
              posts?: {
                nodes?: Post[];
              };
            }
          | undefined
      )?.posts?.nodes ?? []);
  return withTypography(
    <section
      id="infohub"
      className={styles.preview}
      aria-labelledby="infohub-preview-title"
      aria-busy={loading}
    >
      <header
        className={styles.heading}
      >
        <p className={styles.kicker}>
          Новости
        </p>
        <div
          className={
            styles.previewTitleRow
          }
        >
          <h2
            id="infohub-preview-title"
            tabIndex={-1}
            className={styles.title}
          >
            Новости и обновления по
            направлениям
          </h2>
          <UiLink
            href={sectionHref(
              "blog",
              query
            )}
            className={
              styles.secondaryLink
            }
          >
            Все статьи →
          </UiLink>
        </div>
        <p className={styles.lead}>
          Фильтры синхронизированы с
          разделами «Услуги», «Кейсы» и
          «Отзывы».
        </p>
      </header>
      {taxonomyError ? (
        <div
          className={styles.notice}
          role="alert"
        >
          <p>
            Не удалось загрузить рубрики
            раздела «Новости».
          </p>
          <button
            type="button"
            onClick={() =>
              void taxonomy.refetch()
            }
          >
            Повторить
          </button>
        </div>
      ) : loading ? (
        <NewsSkeletons count={3} />
      ) : selection.clarification ? (
        <div
          className={styles.notice}
          role="status"
        >
          <p>
            {selection.clarification}
          </p>
        </div>
      ) : error && !currentData ? (
        <div
          className={styles.notice}
          role="status"
        >
          <p>
            {warming ? "Новости обновляются. Повторим попытку через 30 секунд." : "Не удалось загрузить статьи."}
          </p>
          <button
            type="button"
            onClick={() =>
              void refetch()
            }
          >
            Повторить
          </button>
        </div>
      ) : posts.length ? (
        <div className={styles.cards}>
          {posts.map((post) => (
            <InfohubPostCard
              key={post.id}
              post={post}
              search={query}
            />
          ))}
        </div>
      ) : (
        <p
          className={styles.state}
          role="status"
        >
          В этой рубрике пока нет
          опубликованных статей.
        </p>
      )}
    </section>
  );
}
