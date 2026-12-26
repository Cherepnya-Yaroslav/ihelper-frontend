"use client";
import { withSiteTypography } from "@/shared/lib/typography";
import catalogPresentation from "@/shared/config/catalog-presentation.json";
import { prioritizeCatalogItems } from "@/shared/lib/catalog-presentation";
import { PlatformFilter } from "@/shared/ui/platform-filter";
import { CatalogMoreButton, CatalogRequestCta } from "@/shared/ui/catalog-actions";
import { CatalogFilters } from "@/shared/ui/catalog-filters";
import {
  useEffect,
  useRef,
  useState
} from "react";
import { useSearchParams } from "next/navigation";
import {
  catalogCategories as categories,
  platforms,
  caseStudies,
  resolveCaseId,
  type CaseStudy,
  type PlatformId
} from "../config/catalog";
import {
  serviceGroups,
  resolveServiceId,
  type ServiceId
} from "@/widgets/services/config/services";
import { hasReviewsForDirection, reviews } from "@/widgets/reviews/config/catalog";
import { CaseIndex } from "./case-index";
import { CaseDetails } from "./case-details";
import styles from "./cases-catalog.module.css";
import { DirectionTabs } from "@/shared/ui/direction-tabs";
import {
  readSiteFilters,
  sectionHref,
  writeSiteFilters
} from "@/shared/lib/site-filters";
import {
  isPlatformRelevant,
  relevantPlatforms
} from "@/shared/lib/catalog-filters";

export interface CaseRequestContext {
  category: ServiceId;
  platform?: PlatformId;
  caseId?: string;
  caseName?: string;
}
type Filters = {
  direction: ServiceId | "all";
  platforms: PlatformId[];
};
function readFilters(
  params: URLSearchParams
): Filters {
  const shared =
    readSiteFilters(params);
  return {
    direction: shared.direction,
    platforms: shared.platforms
  };
}

function reviewsDestination(query: string, filters: Filters) {
  const matching = reviews.some((review) =>
    (filters.direction === "all" || resolveServiceId(review.service_slug) === filters.direction) &&
    platforms.some((platform) =>
      platform.name === review.platform && filters.platforms.includes(platform.id)
    )
  );
  const params = writeSiteFilters(query, {
    direction: filters.direction !== "all" && hasReviewsForDirection(filters.direction) ? filters.direction : "all",
    platforms: matching ? filters.platforms : []
  });
  params.delete("case");
  params.delete("review");
  return sectionHref("reviews", params);
}

export function CasesCatalog({
  onClose,
  onRequest,
  onService,
  embedded = false,
  showcase = false,
  items = caseStudies
}: {
  onClose: () => void;
  onRequest: (
    context: CaseRequestContext
  ) => void;
  onService: (
    service: ServiceId
  ) => void;
  embedded?: boolean;
  showcase?: boolean;
  items?: CaseStudy[];
}) {
  const sectionRef =
    useRef<HTMLElement>(null);
  const query =
    useSearchParams().toString();
  const [targetCase, setTargetCase] = useState(() =>
    resolveCaseId(new URLSearchParams(query).get("case"))
  );
  const [filters, setFilters] =
    useState<Filters>(() =>
      readFilters(
        new URLSearchParams(query)
      )
    );
  const [moreCount, setMoreCount] =
    useState(0);
  useEffect(() => {
    let lastUrl = "";
    const sync = () => {
      if (lastUrl === window.location.href) return;
      lastUrl = window.location.href;
      const url = new URL(
        window.location.href
      );
      const next = readFilters(
        url.searchParams
      );
      const requested = url.searchParams
        .getAll("platform")
        .flatMap((value) =>
          value.split(",")
        );
      if (
        requested.some(
          (value) =>
            !isPlatformRelevant(
              next.direction,
              value
            )
        )
      ) {
        url.searchParams.delete(
          "platform"
        );
        next.platforms.forEach((id) =>
          url.searchParams.append(
            "platform",
            id
          )
        );
        window.history.replaceState(
          null,
          "",
          url.pathname +
            url.search +
            url.hash
        );
      }
      setTargetCase(
        resolveCaseId(
          new URL(
            window.location.href
          ).searchParams.get("case")
        )
      );
      setFilters(next);
      setMoreCount(0);
    };
    sync();
    window.addEventListener(
      "popstate",
      sync
    );
    return () =>
      window.removeEventListener(
        "popstate",
        sync
      );
  }, [query]);
  function update(next: Filters, mode: "pushState" | "replaceState" = "pushState") {
    next = {
      ...next,
      platforms: next.platforms.filter(
        (id) =>
          isPlatformRelevant(
            next.direction,
            id
          )
      )
    };
    const url = new URL(
      window.location.href
    );
    if (embedded) {
      url.searchParams.set(
        "modal",
        "cases"
      );
      url.hash = "cases-panel";
    }
    url.search = writeSiteFilters(url.searchParams, next).toString();
    for (const key of ["case", "review"])
      url.searchParams.delete(key);
    if (url.hash.startsWith("#case-")) url.hash = "";
    window.history[mode](
      null,
      "",
      url.pathname +
        url.search +
        url.hash
    );
    setTargetCase(undefined);
    setFilters(next);
    setMoreCount(0);
  }
  const featured = showcase
    ? ["sundays-yandex", "bbk-magnit", "aquaphor-yandex-direct"]
    : catalogPresentation.featuredCases;
  const directionItems = prioritizeCatalogItems(items, featured).filter(
    (item) =>
      filters.direction === "all" ||
      item.category ===
        filters.direction
  );
  const availablePlatforms =
    relevantPlatforms(
      filters.direction
    );
  const filtered =
    directionItems.filter(
      (item) =>
        !filters.platforms.length ||
        filters.platforms.includes(
          item.platform
        )
    );
  const selectedDirection =
    serviceGroups.find(
      (group) =>
        group.id === filters.direction
    );
  const initialLimit = Math.max(
    catalogPresentation.batchSize,
    targetCase
      ? filtered.findIndex(
          (item) =>
            item.id === targetCase
        ) + 1
      : 0
  );
  const limit = initialLimit + moreCount;
  useEffect(() => {
    if (!targetCase) return;
    if (
      embedded &&
      new URL(
        window.location.href
      ).searchParams.get("modal") !==
        "cases"
    )
      return;
    const target =
      document.getElementById(
        `case-${targetCase}`
      );
    target?.scrollIntoView?.({
      block: "center",
      behavior: "instant"
    });
    target?.focus({
      preventScroll: true
    });
  }, [
    targetCase,
    initialLimit,
    embedded,
    query
  ]);
  function reset() {
    update({
      direction: "all",
      platforms: []
    });
  }
  function applyFilters(next: Filters) {
    const section = sectionRef.current;
    if (section && section.getBoundingClientRect().top < 0 && window.matchMedia("(max-width: 991px)").matches) {
      section.scrollIntoView({ block: "start", behavior: "instant" });
    }
    update(next);
  }
  useEffect(() => {
    const section = sectionRef.current;
    const keydown = (
      event: globalThis.KeyboardEvent
    ) => {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented
      )
        return;
      event.stopPropagation();
      event.preventDefault();
      onClose();
    };
    section?.addEventListener(
      "keydown",
      keydown
    );
    return () =>
      section?.removeEventListener(
        "keydown",
        keydown
      );
  }, [onClose]);
  const SectionTitle = embedded ? "h2" : "h1";
  const hasFilters = filters.direction !== "all" || filters.platforms.length > 0;
  const extraDirection = selectedDirection && !categories.some((c) => c.id === selectedDirection.id);
  const platformFilter = (
    <PlatformFilter
      id="cases-platforms"
      value={filters.platforms}
      options={availablePlatforms}
      onChange={(platforms) => update({ ...filters, platforms })}
    />
  );
  const activePlatform = platforms.find((p) => p.id === filters.platforms[0]);
  const caseActions = { onRequest, onService, query };
  return withSiteTypography(
    <section
      id="cases-panel"
      className={styles.section}
      aria-label="Кейсы"
      ref={sectionRef}
      data-embedded={embedded || undefined}
    >
      <div className={showcase ? `showcase-page ${styles.page}` : "catalog-switch"}>
        <div className={showcase ? undefined : styles.catalog}>
          {showcase ? (
            <CatalogFilters
              section="cases"
              embedded={embedded}
              count={filtered.length}
              filters={filters}
              available={directionItems.map((item) => item.platform)}
              onChange={applyFilters}
            />
          ) : (
            <>
              <header className={styles.heading}>
                <SectionTitle id="cases-title" tabIndex={-1}>Кейсы</SectionTitle>
                <span role="status">Найдено: {filtered.length}</span>
              </header>
              <div className={styles.filtersBar}>
                <DirectionTabs
                  id="cases-tab"
                  label="Направления услуг"
                  controls="cases-results"
                  value={filters.direction}
                  options={[{ id: "all", label: "Все кейсы" }, ...categories]}
                  onChange={(direction) => update({ ...filters, direction })}
                />
                {platformFilter}
              </div>
              {extraDirection && <p className={styles.directionNote}>Направление: {selectedDirection.title}</p>}
            </>
          )}
          {!showcase && hasFilters && (
            <div className={styles.selection}>
              <button type="button" className={styles.reset} onClick={reset}>
                Сбросить фильтры
              </button>
            </div>
          )}
          <div
            id="cases-results"
            role="tabpanel"
            aria-label={selectedDirection?.title ?? "Все кейсы"}
            className={styles.results}
          >
            {!filtered.length ? (
              <div className={styles.empty}>
                <h3>По выбранным фильтрам кейсов пока нет</h3>
                <p>Обсудим вашу задачу и подходящие инструменты.</p>
                <button
                  type="button"
                  className={styles.primary}
                  onClick={() => onRequest({
                    category: filters.direction === "all" ? activePlatform?.category ?? "marketplaces" : filters.direction,
                    platform: filters.platforms.length === 1 ? activePlatform?.id : undefined
                  })}
                >
                  Оставить заявку{filters.platforms.length === 1 ? `: ${activePlatform?.name}` : ""}
                </button>
              </div>
            ) : showcase ? (
              <CaseIndex
                key={`${filters.direction}:${filters.platforms.join(",")}`}
                items={filtered}
                targetId={targetCase}
                reviewsHref={reviewsDestination(query, filters)}
                {...caseActions}
              />
            ) : (
              <>
                <div className={styles.grid}>
                  {filtered.slice(0, limit).map((item) => (
                    <article
                      className={styles.card}
                      key={item.id}
                      id={`case-${item.id}`}
                      tabIndex={-1}
                      data-highlighted={targetCase === item.id}
                    >
                      <CaseDetails item={item} {...caseActions} />
                    </article>
                  ))}
                </div>
                {filtered.length > limit && (
                  <CatalogMoreButton
                    aria-controls="cases-results"
                    onClick={() => setMoreCount((value) => value + catalogPresentation.batchSize)}
                  />
                )}
              </>
            )}
          </div>
          {!embedded && !showcase && (
            <footer className={styles.footer}>
              <CatalogRequestCta>
                <button
                  type="button"
                  onClick={() => onRequest({
                    category: filters.direction === "all" ? "marketplaces" : filters.direction
                  })}
                >
                  Оставить заявку
                </button>
              </CatalogRequestCta>
            </footer>
          )}
        </div>
      </div>
    </section>
  );
}
