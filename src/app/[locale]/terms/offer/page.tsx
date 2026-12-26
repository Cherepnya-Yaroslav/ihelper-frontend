import { DocumentBody } from "../document-body";
import { DocumentHeading } from "../document-heading";
import typography from "@/shared/styles/page-typography.module.css";
import { withSiteTypography } from "@/shared/lib/typography";
import offerDocument from "@/shared/config/offer-document.json";
import styles from "./offer-document.module.css";
import { LoadingImage } from "@/shared/ui/loading-image";
import {
  LayoutContent,
  LayoutContext,
  LayoutFooter,
  LayoutHeader
} from "@/widgets/layout";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Публичная оферта",
  description:
    "Публичная оферта и условия оказания услуг IHelper."
};

export const dynamic = "force-static";

export default function TermsOfferPage() {
  const pages = Array.from({ length: 8 }, (_, index) => index + 1);
  const pageWidth = 1192;
  const pageHeight = 1684;

  return withSiteTypography(
    <LayoutContext showcase="info">
      <LayoutHeader />
      <LayoutContent>
        <section className={typography.document}>
          <div className={typography.sheet}>
            <DocumentHeading>
              Публичная оферта
            </DocumentHeading>
            <p className="text-[var(--primary-grey)]">
              Оферта на оказание услуг по тарифам.
            </p>
            <div className={styles.actions}>
              <a href={offerDocument.source} download="offer.pdf">
                Скачать PDF
              </a>
              <a href={offerDocument.source} target="_blank" rel="noopener noreferrer">
                Открыть PDF ↗
              </a>
            </div>
            <DocumentBody className={styles.body} articleLabel="Текст публичной оферты" appendix={offerDocument.appendix.heading}>
              {offerDocument.blocks.map((block, index) =>
                block.type === "heading" ? (
                  <h2 key={index}>{block.text}</h2>
                ) : (
                  <p key={index}>{block.text}</p>
                )
              )}
              <section id="work-terms" className={styles.appendix} aria-labelledby="appendix-title">
                <h2 id="appendix-title">{offerDocument.appendix.heading}</h2>
                <h3>{offerDocument.appendix.title}</h3>
                <p>{offerDocument.appendix.intro}</p>
                {offerDocument.appendix.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </section>
            </DocumentBody>
            <details className={styles.original}>
              <summary>Документ постранично — 8 страниц</summary>
              <div className="grid gap-6">
                {pages.map((page) => (
                  <LoadingImage
                    key={page}
                    src={`/legal/offer-pages/offer-${page}.png?v=${offerDocument.sourceSha256.slice(0, 12)}`}
                    alt={`Публичная оферта, страница ${page}`}
                    width={pageWidth}
                    height={pageHeight}
                    style={{ aspectRatio: `${pageWidth} / ${pageHeight}` }}
                    className="w-full h-auto rounded-lg border border-[var(--light)]"
                    sizes="(max-width: 1024px) 100vw, 1024px"
                  />
                ))}
              </div>
            </details>
          </div>
        </section>
      </LayoutContent>
      <LayoutFooter />
    </LayoutContext>
  );
}
