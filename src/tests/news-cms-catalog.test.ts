import catalog from "../../wordpress/content/plugins/external-news-manager/config/news-catalog.json";
import { serviceNames } from "@/shared/lib/service-names";
import { platforms } from "@/widgets/cases/config/catalog";
import { resolveInfohubCategory } from "@/widgets/infohub/config/filters";
import { readSiteFilters } from "@/shared/lib/site-filters";

test("CMS and public filters share direction and platform dictionaries", () => {
  expect(catalog.directions).toEqual(
    Object.entries(serviceNames).map(
      ([id, label]) => ({ id, label })
    )
  );
  expect(catalog.platforms).toEqual(
    platforms.map(
      ({ id, name, category }) => ({
        id,
        label: name,
        direction: category
      })
    )
  );
});

test("new CMS categories work in combined direction, type and platform queries", () => {
  const taxonomy = Object.values(
    catalog
  )
    .flat()
    .map((item, index) => ({
      id: String(index + 1),
      databaseId: index + 1,
      name: item.label,
      slug: item.id
    }));
  for (const platform of catalog.platforms) {
    const filters = readSiteFilters(
      `direction=${platform.direction}&platform=${platform.id}`
    );
    const result =
      resolveInfohubCategory(
        filters,
        taxonomy,
        "Новости"
      );
    expect(
      result.clarification
    ).toBeUndefined();
    expect(result.categorySlug).toBe(
      `${platform.direction}+news`
    );
    expect(result.categoryIds).toEqual([
      String(
        taxonomy.find(
          (term) =>
            term.slug === platform.id
        )?.databaseId
      )
    ]);
  }
});
