"use client";

import { useEffect, useRef } from "react";
import { ArrowDown, ChevronDown } from "lucide-react";
import { NewsSkeletons } from "@/widgets/infohub/ui/news-skeletons";
import { usePublicationPages } from "@/widgets/infohub/ui/use-publication-pages";
import { usePublicationCount } from "@/widgets/infohub/ui/use-publication-count";
import { withTypography } from "@/shared/lib/typography";
import { useSearchParams, useRouter } from "next/navigation";
import { LayoutContent, LayoutContext, LayoutFooter, LayoutHeader } from "@/widgets/layout";
import { useGetCategoriesQuery } from "@/lib/api";
import { InfohubPostCard } from "@/widgets/infohub/ui/infohub-post-card";
import { PlatformFilter, ResetFilters } from "@/shared/ui/platform-filter";
import { MobileDirection } from "@/shared/ui/mobile-filter";
import { useMediaQuery } from "@/shared/lib/use-media-query";
import { DirectionTabs } from "@/shared/ui/direction-tabs";
import { categories, platforms, type PlatformId } from "@/widgets/cases/config/catalog";
import { readSiteFilters, writeSiteFilters, type SiteFilters } from "@/shared/lib/site-filters";
import {
  NEWS_BATCH_SIZE,
  editorialTab,
  publicationFilterOptions,
  resolveInfohubCategory,
  type EditorialTab
} from "@/widgets/infohub/config/filters";
import { publicationTypes } from "@/shared/lib/publication-types";
import styles from "../../../widgets/infohub/ui/infohub.module.css";

const directionOptions = [
  {
    id: "all" as const,
    label: "Все направления"
  },
  ...categories
];

export default function BlogPage() {
  const mobile = useMediaQuery("(max-width: 991px)");
  const menu = useRef<HTMLDetailsElement>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  useEffect(() => {
    document.title = "Новости и лайфхаки | Айхелпер";
  }, []);
  useEffect(() => {
    function dismiss(e: Event) {
      if (menu.current && !menu.current.contains(e.target as Node)) menu.current.open = false;
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && menu.current?.open) {
        menu.current.open = false;
        menu.current.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("keydown", escape);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("pointerdown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);
  const filters = readSiteFilters(query, publicationFilterOptions);
  const archive = editorialTab(query);
  const selectedPlatformKey = filters.platforms.join(",");
  const hasDirectionTab = directionOptions.some((item) => item.id === filters.direction);
  const taxonomy = useGetCategoriesQuery();
  const selection = resolveInfohubCategory(filters, taxonomy.data?.categories.nodes ?? [], archive);
  const taxonomyPending = Boolean(
    selection.clarification && !taxonomy.data && (taxonomy.isLoading || taxonomy.isFetching)
  );
  const taxonomyError = taxonomy.error && !taxonomy.data;
  const skip = Boolean(selection.clarification || taxonomyError);
  const {
    posts,
    hasNextPage,
    loading,
    loadingMore,
    error,
    moreError,
    isFetching,
    refetch,
    isCacheWarming,
    loadMore
  } = usePublicationPages({
    filterKey: JSON.stringify([filters.direction, selectedPlatformKey, archive]),
    categorySlug: selection.categorySlug,
    categoryIds: selection.categoryIds,
    skip
  });

  function navigate(
    direction: SiteFilters["direction"],
    selectedPlatforms: PlatformId[],
    tab: EditorialTab = archive
  ) {
    const params = writeSiteFilters(
      query,
      {
        direction,
        platforms: selectedPlatforms
      },
      publicationFilterOptions
    );
    for (const key of ["modal", "case", "review"]) params.delete(key);
    params.delete("tab");
    if (tab !== "all") params.set("tab", tab);
    router.push(`/blog${params.size ? `?${params}` : ""}`, { scroll: false });
  }

  const countEnabled =
    !taxonomyPending && !loading && !taxonomyError && !error && !selection.clarification;
  const publicationCount = usePublicationCount({
    categorySlug: selection.categorySlug,
    categoryIds: selection.categoryIds,
    enabled: countEnabled,
    hasNextPage,
    loadedCount: posts.length
  });
  const countUnavailable =
    !loading &&
    !taxonomyPending &&
    Boolean(taxonomyError || (!selection.clarification && (error || publicationCount.failed)));
  const foundCount =
    selection.clarification && !taxonomyPending && !taxonomyError ? 0 : publicationCount.total;

  const nextBatchSize = foundCount == null
    ? NEWS_BATCH_SIZE
    : Math.min(NEWS_BATCH_SIZE, Math.max(1, foundCount - posts.length));

  return withTypography(
    <LayoutContext showcase="news">
      <LayoutHeader newsActive />
      <LayoutContent>
        <div className={styles.page}>
          <div className={styles.container}>
            <header className={styles.catalogHeading}>
              <h1 className="showcase-title">Новости и лайфхаки</h1>
              <span
                aria-live="polite"
                aria-atomic="true"
                title={countUnavailable ? "Не удалось подсчитать публикации" : undefined}
              >
                Найдено: {countUnavailable ? "—" : (foundCount ?? "…")}
              </span>
            </header>
            <div className={styles.filters}>
              <div className={styles.archive} role="group" aria-label="Тип публикации">
                {publicationTypes.map(({ id: tab, label }) => (
                  <button
                    type="button"
                    key={tab}
                    aria-label={label}
                    aria-pressed={archive === tab}
                    onClick={() => navigate(filters.direction, filters.platforms, tab)}
                  >
                    {tab === "all" ? "Все" : label}
                  </button>
                ))}
              </div>
              <div className={styles.filterBar}>
                {(filters.direction !== "all" || filters.platforms.length > 0 || archive !== "all") && (
                  <ResetFilters onReset={() => navigate("all", [], "all")} />
                )}
                {mobile ? (
                  <MobileDirection
                    id="infohub-direction"
                    label="Направления"
                    value={filters.direction}
                    options={directionOptions}
                    onChange={(direction) => navigate(direction, filters.platforms)}
                  />
                ) : (
                  <details className={styles.direction} ref={menu}>
                    <summary>
                      <span>
                        {filters.direction === "all"
                          ? "Направления"
                          : (directionOptions.find((d) => d.id === filters.direction)?.label ??
                            "Направления")}
                      </span>
                      <ChevronDown size={20} />
                    </summary>
                    <DirectionTabs
                      id="infohub-direction"
                      label="Направление / тариф"
                      value={filters.direction}
                      options={directionOptions}
                      onChange={(direction) => {
                        if (menu.current) {
                          menu.current.open = false;
                          menu.current.querySelector("summary")?.focus();
                        }
                        navigate(direction, filters.platforms);
                      }}
                      controls="infohub-results"
                    />
                  </details>
                )}
                <PlatformFilter
                  id="infohub-platforms"
                  value={filters.platforms}
                  options={platforms}
                  onChange={(selected) => navigate(filters.direction, selected)}
                />
              </div>
            </div>
            <section
              id="infohub-results"
              role="tabpanel"
              aria-labelledby={
                !mobile && hasDirectionTab ? `infohub-direction-${filters.direction}` : undefined
              }
              aria-label={!mobile && hasDirectionTab ? undefined : "Статьи по выбранной услуге"}
              aria-busy={loading || taxonomyPending || isFetching}
              className={styles.results}
            >
              {taxonomyError ? (
                <div className={styles.notice} role="alert">
                  <p>Не удалось загрузить рубрики раздела «Новости».</p>
                  <button type="button" onClick={() => void taxonomy.refetch()}>
                    Повторить
                  </button>
                </div>
              ) : taxonomyPending || loading ? (
                <NewsSkeletons />
              ) : selection.clarification ? (
                <p className={styles.state} role="status">
                  {selection.clarification}
                </p>
              ) : error ? (
                <div className={styles.notice} role="alert">
                  <p>{isCacheWarming ? "Новости обновляются. Повторим попытку через 30 секунд." : "Не удалось загрузить статьи."}</p>
                  <button type="button" onClick={() => void refetch()}>
                    Повторить
                  </button>
                </div>
              ) : posts.length ? (
                <div className={styles.cards}>
                  {posts.map((post, index) => (
                    <InfohubPostCard
                      key={post.id}
                      mobile={mobile}
                      priority={index < (mobile ? 4 : 3)}
                      post={post}
                      search={query}
                    />
                  ))}
                  {loadingMore && <NewsSkeletons append count={nextBatchSize} />}
                </div>
              ) : (
                <p className={styles.state} role="status">
                  В этой рубрике пока нет опубликованных статей.
                </p>
              )}
              {moreError && (
                <p role="alert" className={styles.notice}>
                  Не удалось загрузить следующие публикации. Уже открытые статьи сохранены.
                </p>
              )}
              {(hasNextPage || moreError) && !loading && !error && !taxonomyError && (
                <div className={styles.more}>
                  <button
                    type="button"
                    className="showcase-action"
                    data-variant="outline"
                    onClick={loadMore}
                    disabled={isFetching}
                    aria-controls="infohub-results"
                  >
                    {isFetching ? "Загружаем…" : moreError ? "Повторить загрузку" : "Показать ещё"}
                    <ArrowDown aria-hidden />
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
      </LayoutContent>
      <LayoutFooter />
    </LayoutContext>
  );
}
