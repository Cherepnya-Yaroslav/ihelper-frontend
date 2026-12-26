import {
  readSiteFilters,
  sectionHref,
  writeSiteFilters,
  type SiteFilters
} from "@/shared/lib/site-filters";
import {
  readPublicationType,
  type PublicationType
} from "@/shared/lib/publication-types";
import { platforms } from "@/widgets/cases/config/catalog";
import { serviceGroups } from "@/widgets/services/config/services";

export const NEWS_BATCH_SIZE = 6;

export type InfohubCategory = {
  id: string;
  databaseId?: number;
  name: string;
  slug: string;
  count?: number;
};
export type EditorialTab =
  PublicationType;
export const editorialTab =
  readPublicationType;
export const publicationFilterOptions =
  {
    allowCrossDirectionPlatforms: true
  } as const;

const directionAliases: Record<
  string,
  string[]
> = {
  marketplaces: [
    "Маркетплейсы",
    "Ведение магазина на маркетплейсе"
  ],
  performance: [
    "Перформанс-маркетинг",
    "Реклама и аналитика"
  ],
  smm: [
    "Соцсети",
    "SMM и соцсети",
    "SMM и продвижение в соцсетях",
    "Соцсети и продвижение"
  ],
  it: [
    "IT и запуск",
    "IT-настройки и консультации",
    "Технические настройки и запуск"
  ]
};
const platformSlugs: Record<
  string,
  string
> = {
  ozon: "озон",
  wildberries: "вайлдберис",
  "yandex-market": "ямаркет"
};
const normalize = (value: string) =>
  value.trim().toLocaleLowerCase("ru");

/** Category breadcrumbs use the same combined filters as the publication list. */
export function infohubCategoryHref(
  name: string | undefined,
  search: string | URLSearchParams
): string {
  if (!name)
    return sectionHref("blog", search);
  const filters = readSiteFilters(
    search,
    publicationFilterOptions
  );
  const value = normalize(name);
  const type = editorialTab(
    new URLSearchParams({ tab: name })
  );
  const platform = platforms.find(
    (item) =>
      [
        item.id,
        item.name,
        platformSlugs[item.id]
      ].some(
        (label) =>
          label &&
          normalize(label) === value
      )
  );
  const direction = Object.entries(
    directionAliases
  ).find(([id, labels]) =>
    [id, ...labels].some(
      (label) =>
        normalize(label) === value
    )
  )?.[0] as
    | SiteFilters["direction"]
    | undefined;
  if (
    !platform &&
    !direction &&
    type === "all"
  )
    return sectionHref("blog", search);
  const params = writeSiteFilters(
    search,
    {
      direction:
        direction ?? filters.direction,
      platforms: platform
        ? [platform.id]
        : filters.platforms
    },
    publicationFilterOptions
  );
  const selectedType =
    type === "all"
      ? editorialTab(search)
      : type;
  if (selectedType !== "all")
    params.set("tab", selectedType);
  return sectionHref("blog", params);
}

/** Directions and editorial type are intersected; selected platforms are an OR group.
 * Uses WordPress category_name (+ means AND) and category__in, verified against the
 * installed WPGraphQL schema. Missing taxonomy gives an honest empty result. */
export function resolveInfohubCategory(
  filters: SiteFilters,
  taxonomy: readonly InfohubCategory[],
  editorial: EditorialTab = "all"
): {
  categorySlug?: string;
  categoryIds?: string[];
  clarification?: string;
} {
  const find = (labels: string[]) =>
    taxonomy.find(
      (term) =>
        labels
          .map(normalize)
          .includes(
            normalize(term.name)
          ) ||
        labels
          .map(normalize)
          .includes(
            normalize(term.slug)
          )
    );
  const required: string[] = [];
  const empty = () => ({
    clarification:
      "По выбранному сочетанию направления, площадок и типа публикации пока нет опубликованных статей."
  });
  if (filters.direction !== "all") {
    const service = serviceGroups.find(
      (group) =>
        group.id === filters.direction
    );
    const category = find([
      filters.direction,
      service?.title ?? "",
      ...(directionAliases[
        filters.direction
      ] ?? [])
    ]);
    if (!category) return empty();
    required.push(category.slug);
  }
  if (editorial !== "all") {
    const category = find([editorial]);
    if (!category) return empty();
    required.push(category.slug);
  }
  const selected = filters.platforms
    .length
    ? filters.platforms
    : filters.platform === "all"
      ? []
      : [filters.platform];
  const categoryIds = selected.flatMap(
    (id) => {
      const platform = platforms.find(
        (item) => item.id === id
      );
      const category = find([
        id,
        platform?.name ?? "",
        platformSlugs[id] ?? ""
      ]);
      return category
        ? [
            String(
              category.databaseId ??
                category.id
            )
          ]
        : [];
    }
  );
  if (
    selected.length &&
    !categoryIds.length
  )
    return empty();
  return {
    ...(required.length
      ? {
          categorySlug: [
            ...new Set(required)
          ].join("+")
        }
      : {}),
    ...(categoryIds.length
      ? {
          categoryIds: [
            ...new Set(categoryIds)
          ]
        }
      : {})
  };
}
