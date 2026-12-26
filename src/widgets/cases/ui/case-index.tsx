"use client";

import { LoadingImage } from "@/shared/ui/loading-image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronDown, Send } from "lucide-react";
import { serviceNames } from "@/shared/lib/service-names";
import { withSiteTypography } from "@/shared/lib/typography";
import { ProductArt, type Product } from "@/shared/ui/product-art";
import { platforms, type CaseStudy } from "../config/catalog";
import { CaseResults, CaseService, CaseSummary, caseReviewLink, type CaseActions } from "./case-details";
import styles from "./case-index.module.css";

const products: Record<string, Product> = {
  Sundays: "sofa",
  "BBK Store": "screen",
  "ТД ББК": "screen",
  "«Анимал»": "bowl",
  Мебель24: "chair",
  SmileKing: "bowl",
  "Витамин Онлайн": "nutrition",
  "Твой Уют": "appliance",
  Vollwerk: "appliance",
  Bonecrusher: "appliance",
  "Bunker comp": "screen",
  "PROFI-HOBBY": "puzzle",
  inMixton: "bicycle"
};

const photos: Record<string, string> = {
  Аквафор: "filter",
  Scorpena: "mask",
  SCORPENA: "mask",
  ELLUMY: "hygiene",
  "Lite-Mobile": "phone",
  iHelper: "target"
};

function CaseProduct({ client }: { client: string }) {
  const product = products[client];
  const photo = photos[client];
  if (!product && !photo) return null;
  return (
    <div className={styles.visual} aria-hidden="true">
      {product ? (
        <ProductArt name={product} />
      ) : (
        <LoadingImage src={`/img/showcase/${photo}.webp`} alt="" fill unoptimized />
      )}
    </div>
  );
}

interface CaseIndexProps extends CaseActions {
  items: CaseStudy[];
  targetId?: string;
  reviewsHref: string;
}

function CaseCard({ item, highlighted, query, onService, onRequest }: CaseActions & {
  item: CaseStudy;
  highlighted: boolean;
}) {
  const { linkedReview, direction, href } = caseReviewLink(item, query);
  const reviewLabel = direction ? `Отзывы по направлению: ${serviceNames[item.category]}` : "Отзывы по всем направлениям";

  return withSiteTypography(
    <article
      className={styles.card}
      id={`case-${item.id}`}
      tabIndex={-1}
      data-highlighted={highlighted || undefined}
    >
      <div className={styles.client}>
        <div>
          <h2>
            {item.clientHref ? (
              <a href={item.clientHref} target="_blank" rel="noopener noreferrer">
                {item.client} <ArrowUpRight size={16} aria-hidden />
              </a>
            ) : item.client}
          </h2>
          <p>{platforms.find((entry) => entry.id === item.platform)?.name}</p>
        </div>
        <CaseProduct client={item.client} />
      </div>
      <CaseResults item={item} compact />
      <details className={styles.details}>
        <summary>Что сделали <ChevronDown size={17} aria-hidden /></summary>
        <CaseSummary item={item} />
        <CaseService item={item} onService={onService} />
      </details>
      <div className={styles.actions}>
        <Link
          href={href}
          prefetch={false}
          className={styles.review}
          aria-label={linkedReview ? `Отзыв: ${item.client}` : reviewLabel}
        >
          {linkedReview ? "Отзыв" : "Отзывы"} <ArrowRight size={16} aria-hidden />
        </Link>
        <button
          type="button"
          className="showcase-action"
          aria-haspopup="dialog"
          onClick={() => onRequest({
            category: item.category,
            platform: item.platform,
            caseId: item.id,
            caseName: item.client
          })}
        >
          Хочу так же <Send aria-hidden />
        </button>
      </div>
    </article>
  );
}

export function CaseIndex({ items, targetId, reviewsHref, ...actions }: CaseIndexProps) {
  return (
    <>
      <Link href={reviewsHref} className={styles.reviewsLink}>
        Отзывы клиентов <ArrowRight size={18} aria-hidden />
      </Link>
      <div className={styles.grid} role="group" aria-label="Карточки кейсов">
        {items.map((item) => (
          <CaseCard key={item.id} item={item} highlighted={item.id === targetId} {...actions} />
        ))}
      </div>
    </>
  );
}
