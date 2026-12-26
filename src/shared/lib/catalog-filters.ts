import {
  caseStudies,
  platforms
} from "@/widgets/cases/config/catalog";
import reviewData from "@/widgets/reviews/config/reviews.json";
import {
  resolveServiceId,
  type ServiceId
} from "@/widgets/services/config/services";

/** Keep the declared taxonomy and confirmed cross-direction uses (e.g. performance
 * on Yandex Market in the Velostrana review). Empty known platforms stay available. */
export function relevantPlatforms(
  direction: ServiceId | "all"
) {
  return platforms.filter(
    (platform) =>
      direction === "all" ||
      platform.category === direction ||
      caseStudies.some(
        (item) =>
          item.category === direction &&
          item.platform === platform.id
      ) ||
      reviewData.some(
        (item) =>
          resolveServiceId(
            item.service_slug
          ) === direction &&
          item.platform ===
            platform.name
      )
  );
}

/** Accept both existing platform IDs and the Russian names in older public links. */
export function isPlatformRelevant(
  direction: ServiceId | "all",
  value: string
) {
  return relevantPlatforms(
    direction
  ).some(
    (platform) =>
      platform.id === value ||
      platform.name === value
  );
}
