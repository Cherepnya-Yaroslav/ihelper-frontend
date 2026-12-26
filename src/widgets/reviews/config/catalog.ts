import { isSiteDemo } from "@/shared/config/demo";
import { originalReviews } from "./original-reviews";
import data from "./reviews.json";
import { resolveServiceId, serviceGroups } from "@/widgets/services/config/services";
import type { ServiceId, ServiceSlug } from "@/widgets/services/config/services";
import {
  caseStudies,
  platforms,
  type CaseStudy
} from "@/widgets/cases/config/catalog";

export interface Review {
  id: string;
  company_name: string;
  company_logo_url: string | null;
  rating: number | null;
  platform: string | null;
  service_slug: ServiceSlug | null;
  service_title: string | null;
  headline: string | null;
  quote: string;
  author_name: string | null;
  author_role: string | null;
  case_id: string | null;
  case_summary: string | null;
  clientHref?: string;
  logoSource?: string;
  sourceRow?: number;
}

/** Three previously approved reviews (Pyrus 471098125) plus all nine records from the
 * user-supplied «iHelper сайт (1).xlsx», sheet «Отзывы», rows 2–10, 04.12.2026.
 * Missing ratings/authors remain null; source manager mentions are not attributed as authors.
 */
const published: Review[] = (data as Review[]).map(item => ({
  ...item,
  company_logo_url: item.company_logo_url ?? caseStudies.find((entry) => entry.id === item.case_id)?.logoSrc ?? null,
  service_title: serviceGroups.find((group) => group.id === resolveServiceId(item.service_slug))?.title ?? item.service_title,
  author_role: item.author_role?.replace("e-commerce", "электронной торговли") ?? null
}));

// These authors are absent from the spreadsheet. Several original "position"
// fields are company names. Do not turn them into job titles or infer services.
const previewBrands: Record<string, string> = {
  "rev-karcher": "Kärcher",
  "rev-velosklad": "Велосклад",
  "rev-puls": "ФК ПУЛЬС",
  "rev-resanta": "ГК Ресанта",
  "rev-simfer": "ТБТ (Simfer, Gressel, Delfento)",
  "rev-bbk-original": "BBK",
  "rev-r-climate": "Р-климат"
};

export const additionalReviews: Review[] = originalReviews
  .filter(({ id }) => id in previewBrands)
  .map(({ id, image, name, position, text }) => ({
    id,
    company_name: previewBrands[id],
    company_logo_url: image,
    author_name: name,
    author_role: ["rev-velosklad", "rev-puls", "rev-resanta"].includes(id) ? null : position,
    quote: text,
    platform: null,
    service_slug: null,
    service_title: null,
    headline: null,
    rating: null,
    case_id: null,
    case_summary: null
  }));

export const reviews = isSiteDemo ? [...published, ...additionalReviews] : published;

export function hasReviewsForDirection(direction: ServiceId) {
  return reviews.some((review) => resolveServiceId(review.service_slug) === direction);
}

export function reviewForCase(
  caseId: string
): Review | undefined {
  const item = caseStudies.find(
    (c) => c.id === caseId
  );
  return (
    reviews.find(
      (review) =>
        review.case_id === caseId
    ) ??
    (item &&
      reviews.find((review) =>
        sameBrandPlatform(review, item)
      ))
  );
}

const normalizedBrand = (
  name: string
) =>
  name
    .toLocaleLowerCase("ru")
    .replace(/[\s«»"'_.—-]/gu, "");
function sameBrandPlatform(
  review: Review,
  item: CaseStudy
) {
  const platform = platforms.find(
    (p) => p.id === item.platform
  )?.name;
  return (
    normalizedBrand(
      review.company_name
    ) ===
      normalizedBrand(item.client) &&
    review.platform === platform
  );
}
export function caseForReview(
  review: Review,
  items: CaseStudy[] = caseStudies
): CaseStudy | undefined {
  return (
    items.find(
      (item) =>
        item.id === review.case_id
    ) ??
    items.find((item) =>
      sameBrandPlatform(review, item)
    )
  );
}
