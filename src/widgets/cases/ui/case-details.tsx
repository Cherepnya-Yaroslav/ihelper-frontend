import { withSiteTypography } from "@/shared/lib/typography";
import { ClientBrand } from "@/shared/ui/client-brand";
import { hasReviewsForDirection, reviewForCase } from "@/widgets/reviews/config/catalog";
import { resolveServiceId, type ServiceId } from "@/widgets/services/config/services";
import { catalogCategories, platforms, type CaseStudy } from "../config/catalog";
import type { CaseRequestContext } from "./cases-catalog";
import styles from "./cases-catalog.module.css";

export interface CaseActions {
  onService: (service: ServiceId) => void;
  onRequest: (context: CaseRequestContext) => void;
  query: string;
}

type CaseDetailsProps = CaseActions & { item: CaseStudy };

export function caseReviewLink(item: CaseStudy, query: string) {
  const linkedReview = reviewForCase(item.id);
  const params = new URLSearchParams(query);
  for (const key of ["direction", "category", "platform", "case", "service", "review", "tab", "Маркетплейсы"])
    params.delete(key);
  params.set("modal", "reviews");
  const direction = linkedReview ? resolveServiceId(linkedReview.service_slug) : item.category;
  if (direction && hasReviewsForDirection(direction)) {
    params.set("direction", direction);
  }
  if (linkedReview) {
    params.set("review", linkedReview.id);
    const platform = platforms.find((entry) => entry.name === linkedReview.platform);
    if (platform) params.set("platform", platform.id);
  }
  return { linkedReview, direction: params.get("direction"), href: `/?${params}` };
}

export function CaseResults({ item, compact = false }: { item: CaseStudy; compact?: boolean }) {
  return withSiteTypography(
    <>
      <div className={compact ? styles.compactHeading : styles.cardHeading}>
        <h3>
          {item.metrics.some((metric) => metric.label === "Целевой ДРР")
            ? item.title.replace("при ДРР", "при целевом ДРР")
            : item.title}
        </h3>
        <p className={compact ? undefined : styles.meta}>{[item.niche, item.period].filter(Boolean).join(" · ")}</p>
      </div>
      <dl className={compact ? styles.compactMetrics : styles.metrics}>
        {item.metrics.map((metric) => (
          <div key={metric.label}>
            <dt>{metric.label}</dt>
            <dd>{metric.value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function CaseService({ item, onService }: Pick<CaseDetailsProps, "item" | "onService">) {
  const category = catalogCategories.find((entry) => entry.id === item.category)!;
  return (
    <a
      className={styles.service}
      href={`/?modal=services&service=${category.serviceId}#service-${category.serviceId}`}
      onClick={(event) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onService(category.serviceId);
      }}
    >
      {category.serviceName}
    </a>
  );
}

export function CaseSummary({ item }: { item: CaseStudy }) {
  return withSiteTypography(
    <div className={styles.summary}>
      <p>{item.summary}</p>
      {item.metricNotes?.map((note) => (
        <p key={note}>
          {item.id === "lite-mobile-yandex-kit"
            ? note.replace("верства", "вёрстка").replace("товраа", "товара")
            : note}
        </p>
      ))}
    </div>
  );
}

export function CaseDetails({
  item,
  query,
  onService,
  onRequest
}: CaseDetailsProps) {
  const category = catalogCategories.find((entry) => entry.id === item.category)!;
  const { linkedReview, direction, href } = caseReviewLink(item, query);

  return withSiteTypography(
    <>
      <div className={styles.cardTop}>
        <ClientBrand name={item.client} logoSrc={item.logoSrc} href={item.clientHref} />
      </div>
      <div className={styles.serviceMeta}>
        <CaseService item={item} onService={onService} />
        <span aria-hidden="true">·</span>
        <span className={styles.platformLabel}>{platforms.find((p) => p.id === item.platform)?.name}</span>
      </div>
      <CaseResults item={item} />
      <CaseSummary item={item} />
      <div className={styles.actions}>
        <a
          className={styles.secondary}
          href={href}
          aria-label={linkedReview ? `Отзыв: ${item.client}` : direction ? `Отзывы по направлению: ${category.label}` : "Отзывы клиентов"}
        >
          {linkedReview ? "Читать отзыв" : direction ? "Отзывы по направлению" : "Отзывы клиентов"}
        </a>
        <button
          type="button"
          className={styles.primary}
          onClick={() =>
            onRequest({
              category: item.category,
              platform: item.platform,
              caseId: item.id,
              caseName: item.client
            })
          }
        >
          Хочу так же
        </button>
      </div>
    </>
  );
}
