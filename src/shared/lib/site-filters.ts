import {
  caseStudies,
  platforms,
  resolveCaseId,
  type PlatformId
} from "@/widgets/cases/config/catalog";
import { reviews as reviewData } from "@/widgets/reviews/config/catalog";
import {
  resolveServiceId,
  type ServiceId
} from "@/widgets/services/config/services";
import { isPlatformRelevant } from "./catalog-filters";
import { readPublicationType } from "./publication-types";

type FilterOptions = {
  /** Posts may cover any platform, independently of the case/review catalog. */
  allowCrossDirectionPlatforms?: boolean;
};

export type SiteFilters = {
  direction: ServiceId | "all";
  platforms: PlatformId[];
  /** First selection for sections with a single platform selector. */
  platform: PlatformId | "all";
};

/** Canonical IDs with compatibility for previously published service/category URLs. */
export function readSiteFilters(
  search: string | URLSearchParams,
  options: FilterOptions = {}
): SiteFilters {
  const params = new URLSearchParams(
    search
  );
  const targetCase = caseStudies.find(
    (item) =>
      item.id ===
      resolveCaseId(params.get("case"))
  );
  const targetReview = reviewData.find(
    (item) =>
      item.id === params.get("review")
  );
  const selectedReview =
    targetReview &&
    (params.get("modal") ===
      "reviews" ||
      !targetCase)
      ? targetReview
      : undefined;
  if (selectedReview && !selectedReview.service_slug && !selectedReview.platform) {
    return { direction: "all", platform: "all", platforms: [] };
  }
  const targetDirection = selectedReview
    ? resolveServiceId(
        selectedReview.service_slug
      )
    : targetCase?.category;
  const targetPlatform = selectedReview
    ? platforms.find(
        (item) =>
          item.name ===
          selectedReview.platform
      )?.id
    : targetCase?.platform;
  // Published target cards take priority over incompatible filters in older links.
  const rawDirection =
    targetDirection ??
    resolveServiceId(
      params.get("direction") ??
        params.get("category") ??
        params.get("service") ??
        (params.get("tab") ===
        "Маркетплейсы"
          ? "marketplaces"
          : null)
    );
  const direction =
    rawDirection ?? "all";
  const requestedPlatforms = params
    .getAll("platform")
    .flatMap((value) =>
      value.split(",")
    );
  const rawPlatforms = targetPlatform
    ? [targetPlatform]
    : requestedPlatforms;
  if (!rawPlatforms.length) {
    const legacy = params.get(
      "Маркетплейсы"
    );
    const legacyIds: Record<
      string,
      PlatformId
    > = {
      озон: "ozon",
      вайлдберис: "wildberries",
      ямаркет: "yandex-market"
    };
    if (legacy && legacyIds[legacy])
      rawPlatforms.push(
        legacyIds[legacy]
      );
  }
  const selected = rawPlatforms
    .map(
      (value) =>
        platforms.find(
          (item) =>
            item.id === value ||
            item.name === value
        )?.id
    )
    .filter(
      (value): value is PlatformId =>
        Boolean(
          value &&
            (options.allowCrossDirectionPlatforms ||
              isPlatformRelevant(
                direction,
                value
              ))
        )
    );
  const unique = [...new Set(selected)];
  return {
    direction,
    platforms: unique,
    platform: unique[0] ?? "all"
  };
}

/** Replace the filter context while preserving campaign and unrelated query parameters. */
export function writeSiteFilters(
  search: string | URLSearchParams,
  filters: Pick<
    SiteFilters,
    "direction" | "platforms"
  >,
  options: FilterOptions = {}
): URLSearchParams {
  const params = new URLSearchParams(
    search
  );
  for (const key of [
    "direction",
    "category",
    "service",
    "platform",
    "tab",
    "Маркетплейсы"
  ])
    params.delete(key);
  if (filters.direction !== "all")
    params.set(
      "direction",
      filters.direction
    );
  for (const platform of [
    ...new Set(filters.platforms)
  ]) {
    if (
      options.allowCrossDirectionPlatforms
        ? platforms.some(
            (item) =>
              item.id === platform
          )
        : isPlatformRelevant(
            filters.direction,
            platform
          )
    )
      params.append(
        "platform",
        platform
      );
  }
  return params;
}

/** Carry selection across sections without carrying a target card or article alias. */
export function sectionHref(
  section:
    | "cases"
    | "reviews"
    | "services"
    | "about"
    | "blog",
  search: string | URLSearchParams
): string {
  const options = {
    allowCrossDirectionPlatforms:
      section === "blog"
  };
  const params = writeSiteFilters(
    search,
    readSiteFilters(search, options),
    options
  );
  for (const key of [
    "modal",
    "case",
    "review",
    "slug",
    "orig"
  ])
    params.delete(key);
  if (section !== "blog")
    params.set("modal", section);
  else {
    const type =
      readPublicationType(search);
    if (type !== "all")
      params.set("tab", type);
  }
  const path =
    section === "blog" ? "/blog" : "/";
  return `${path}${params.size ? `?${params}` : ""}`;
}
