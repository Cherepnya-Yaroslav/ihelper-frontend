"use client";

import { withSiteTypography } from "@/shared/lib/typography";
import catalogPresentation from "@/shared/config/catalog-presentation.json";
import { prioritizeCatalogItems } from "@/shared/lib/catalog-presentation";
import { CatalogFilters } from "@/shared/ui/catalog-filters";
import { PlatformFilter } from "@/shared/ui/platform-filter";
import { CatalogMoreButton, CatalogRequestCta } from "@/shared/ui/catalog-actions";
import { ClientBrand } from "@/shared/ui/client-brand";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent
} from "react";
import { useSearchParams } from "next/navigation";
import {
  caseStudies,
  catalogCategories as categories,
  platforms,
  type CaseStudy,
  type PlatformId
} from "@/widgets/cases/config/catalog";
import {
  resolveServiceId,
  serviceGroups,
  type ServiceId
} from "@/widgets/services/config/services";
import {
  reviews,
  caseForReview,
  type Review
} from "../config/catalog";
import { DirectionTabs } from "@/shared/ui/direction-tabs";
import {
  readSiteFilters,
  writeSiteFilters
} from "@/shared/lib/site-filters";
import {
  isPlatformRelevant,
  relevantPlatforms
} from "@/shared/lib/catalog-filters";
import { ReviewCarousel } from "./review-carousel";
import styles from "./reviews-section.module.css";

type Filters = {
  direction: ServiceId | "all";
  platforms: PlatformId[];
};
const plainClick = (
  event: MouseEvent<HTMLAnchorElement>
) =>
  event.button === 0 &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.shiftKey &&
  !event.altKey;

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

export function ReviewsSection({
  onClose,
  onService,
  onQuote,
  embedded = false,
  showcase = false,
  items = reviews,
  cases = caseStudies
}: {
  onClose: () => void;
  onService: (
    service: ServiceId
  ) => void;
  onQuote: (
    service?: ServiceId
  ) => void;
  embedded?: boolean;
  showcase?: boolean;
  items?: Review[];
  cases?: CaseStudy[];
}) {
  const query =
    useSearchParams().toString();
  const sectionRef =
    useRef<HTMLElement>(null);
  const [filters, setFilters] =
    useState<Filters>(() =>
      readFilters(
        new URLSearchParams(query)
      )
    );
  const [moreCount, setMoreCount] = useState(0);
  const [targetReview, setTargetReview] = useState(
    () => new URLSearchParams(query).get("review") ?? undefined
  );
  const [rotationPaused, setRotationPaused] = useState<boolean>();
  const pauseForReading = useCallback(() => {
    if (showcase && window.matchMedia("(max-width: 991px)").matches) {
      setRotationPaused(true);
    }
  }, [showcase]);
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
      setFilters(next);
      setTargetReview(url.searchParams.get("review") ?? undefined);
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
  }, [query, items]);
  useEffect(() => {
    if (
      embedded &&
      new URL(
        window.location.href
      ).searchParams.get("modal") !==
        "reviews"
    )
      return;
    const id = new URL(
      window.location.href
    ).searchParams.get("review");
    const target =
      items.some(
        (item) => item.id === id
      ) && document.getElementById(id!);
    if (target) {
      if (!showcase) target.scrollIntoView?.({
        block: "center",
        behavior: "instant"
      });
      target.focus({
        preventScroll: true
      });
    }
  }, [query, filters, items, embedded, targetReview, showcase]);
  useEffect(() => {
    const section = sectionRef.current;
    const keydown = (
      event: KeyboardEvent
    ) => {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented
      )
        return;
      event.stopPropagation();
      if (
        event.target instanceof
        HTMLSelectElement
      )
        return;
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
  const priority = showcase ? catalogPresentation.reviewCarousel : catalogPresentation.featuredReviews;
  const directionItems = prioritizeCatalogItems(items, priority).filter(
    (item) => filters.direction === "all" || resolveServiceId(item.service_slug) === filters.direction
  );
  const filtered = directionItems.filter((item) =>
    !filters.platforms.length || platforms.some(
      ({ id, name }) => filters.platforms.includes(id) && name === item.platform
    )
  );
  const targetIndex = filtered.findIndex((item) => item.id === targetReview);
  const limit = Math.max(catalogPresentation.batchSize, targetIndex + 1) + moreCount;

  function leaveTarget() {
    if (!targetReview) return;
    const url = new URL(window.location.href);
    url.search = writeSiteFilters(url.searchParams, filters).toString();
    url.searchParams.delete("review");
    url.hash = "";
    window.history.replaceState(null, "", url.pathname + url.search);
    setTargetReview(undefined);
  }

  function destination(
    modal: "services" | "cases",
    params: Record<string, string>,
    hash = ""
  ) {
    const url = new URLSearchParams(
      typeof window === "undefined"
        ? query
        : window.location.search
    );
    for (const key of [
      "direction",
      "platform",
      "category",
      "case",
      "review",
      "service",
      "tab",
      "Маркетплейсы"
    ])
      url.delete(key);
    url.set("modal", modal);
    for (const [
      key,
      value
    ] of Object.entries(params))
      url.set(key, value);
    return `/?${url}${hash}`;
  }
  function caseHref(review: Review) {
    const linked = caseForReview(review, cases);
    if (!linked) return;
    return destination("cases", {
      case: linked.id,
      direction: linked.category,
      platform: linked.platform
    });
  }

  function serviceLink(item: Review) {
    const service = resolveServiceId(item.service_slug);
    if (!service || !item.service_slug) return null;
    return (
      <a
        className={styles.service}
        href={destination("services", { service: item.service_slug }, "#service-" + service)}
        onClick={(event) => {
          if (!plainClick(event)) return;
          event.preventDefault();
          onService(service);
        }}
      >
        {item.service_title}
      </a>
    );
  }

  function select(next: Filters) {
    pauseForReading();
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
    setFilters(next);
    setTargetReview(undefined);
    setMoreCount(0);
    const url = new URL(
      window.location.href
    );
    if (embedded)
      url.searchParams.set(
        "modal",
        "reviews"
      );
    url.search = writeSiteFilters(url.searchParams, next).toString();
    for (const key of ["case", "review"])
      url.searchParams.delete(key);
    if (next.direction !== "all")
      url.searchParams.set(
        "direction",
        serviceGroups.find((group) => group.id === next.direction)!.slug
      );
    url.hash = "";
    window.history.pushState(
      null,
      "",
      url.pathname + url.search
    );
  }
  const selectedService =
    filters.direction === "all"
      ? undefined
      : filters.direction;
  const serviceGroup =
    serviceGroups.find(
      (group) =>
        group.id === selectedService
    );
  const availablePlatforms =
    relevantPlatforms(
      filters.direction
    );
  const platformFilter = (
    <PlatformFilter
      id="reviews-platforms"
      value={filters.platforms}
      options={availablePlatforms}
      onChange={(platforms) => select({ ...filters, platforms })}
    />
  );
  const SectionTitle = embedded ? "h2" : "h1";
  const request = (
    <a
      aria-haspopup="dialog"
      href={destination("services", serviceGroup ? { service: serviceGroup.slug } : {}, "#services-contacts")}
      onClick={(event) => {
        if (!plainClick(event)) return;
        event.preventDefault();
        onQuote(selectedService);
      }}
    >
      Оставить заявку
    </a>
  );
  return withSiteTypography(
    <section
      ref={sectionRef}
      id="reviews-panel"
      className={styles.section}
      data-showcase-reviews={showcase || undefined}
      aria-label="Отзывы"
      data-embedded={
        embedded || undefined
      }
    >
      <div className={showcase ? styles.showcase + " " + styles.catalog : `catalog-switch ${styles.catalog}`}>
        {showcase ? (
          <CatalogFilters
            section="reviews"
            embedded={embedded}
            count={filtered.length}
            filters={filters}
            available={availablePlatforms
              .filter(({ name }) => directionItems.some((item) => item.platform === name))
              .map(({ id }) => id)}
            onChange={select}
          />
        ) : (
          <header className={styles.heading}>
            <SectionTitle id="reviews-title" tabIndex={-1}>Отзывы</SectionTitle>
            <div className={styles.results}>
              <span role="status">Найдено: {filtered.length}</span>
              {(filters.direction !== "all" || filters.platforms.length > 0) && (
                <button
                  type="button"
                  onClick={() => select({ direction: "all", platforms: [] })}
                >
                  Сбросить фильтры
                </button>
              )}
            </div>
          </header>
        )}
        {!showcase && (
          <div className={styles.filters}>
            <DirectionTabs
              id="reviews-tab"
              label="Направления отзывов"
              value={filters.direction}
              controls="reviews-results"
              options={[{ id: "all", label: "Все отзывы" }, ...categories]}
              onChange={(direction) => select({ ...filters, direction })}
            />
            {platformFilter}
          </div>
        )}
        {filtered.length > 0 ? (
          <div
            id="reviews-results"
            role="tabpanel"
            aria-label="Отзывы по выбранным фильтрам"
            className={showcase ? undefined : styles.grid}
          >
            {showcase ? (
              <ReviewCarousel
                key={filtered.map((item) => item.id).join("|")}
                items={filtered}
                initialId={targetReview}
                onLeaveTarget={leaveTarget}
                paused={rotationPaused ?? Boolean(targetReview)}
                onPauseChange={setRotationPaused}
                onRead={pauseForReading}
                serviceLink={serviceLink}
                caseHref={caseHref}
              />
            ) : filtered.slice(0, limit).map((item) => {
              const caseUrl = caseHref(item);
              return (
                <article
                  key={item.id}
                  id={item.id}
                  tabIndex={-1}
                  aria-label={`Отзыв: ${item.company_name}`}
                  className={styles.card}
                >
                  <div className={styles.brandBlock}>
                    <ClientBrand
                      name={item.company_name}
                      logoSrc={item.company_logo_url}
                      href={item.clientHref}
                    />
                  </div>
                  {(item.service_slug || item.platform) && (
                    <div className={styles.serviceMeta}>
                      {serviceLink(item)}
                      {item.service_slug && item.platform && <span aria-hidden>·</span>}
                      {item.platform && <span className={styles.platform}>{item.platform}</span>}
                    </div>
                  )}
                  <blockquote className={styles.content}><p>{item.quote}</p></blockquote>
                  {(item.author_name || item.author_role) && (
                    <div className={styles.author}>
                      {item.author_name && <strong>{item.author_name}</strong>}
                      {item.author_role && <span>{item.author_role}</span>}
                    </div>
                  )}
                  {caseUrl && (
                    <footer className={styles.cardFooter}>
                      <a className={styles.caseButton} href={caseUrl}>Смотреть кейс →</a>
                    </footer>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div
            id="reviews-results"
            role="tabpanel"
            aria-label="Отзывы по выбранным фильтрам"
            className={styles.empty}
          >
            <h2>
              {filters.platforms
                .length > 0
                ? "По выбранным фильтрам отзывов пока нет"
                : "Отзывы по направлению готовятся к публикации"}
            </h2>
            {serviceGroup && (
              <p>
                {serviceGroup.title}
              </p>
            )}
            <button
              type="button"
              onClick={() =>
                select({
                  direction: "all",
                  platforms: []
                })
              }
            >
              Посмотреть все отзывы
            </button>
          </div>
        )}
        {!showcase && filtered.length > limit && (
          <CatalogMoreButton
            aria-controls="reviews-results"
            onClick={() => setMoreCount((value) => value + catalogPresentation.batchSize)}
          />
        )}
        {!showcase && !embedded && (
          <div className={styles.footer}>
            <CatalogRequestCta>{request}</CatalogRequestCta>
          </div>
        )}
      </div>
    </section>
  );
}
