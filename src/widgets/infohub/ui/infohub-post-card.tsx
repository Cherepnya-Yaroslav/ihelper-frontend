import { getImageProps } from "next/image";
import { ShimmerSkeleton } from "@/shared/ui/shimmer-skeleton";
import { SpriteArt } from "@/shared/ui/loading-image";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { withTypography } from "@/shared/lib/typography";
import UiLink from "@/shared/ui/ui-link";
import type { Post } from "@/shared/types/utils";
import { sectionHref } from "@/shared/lib/site-filters";
import styles from "./infohub.module.css";

/** Excerpts are displayed as text; WordPress markup never becomes executable content. */
export function excerptText(value: string): string {
  const named: Record<string, string> = {
    amp: "&",
    quot: '"',
    apos: "'",
    nbsp: " ",
    lt: "<",
    gt: ">",
    hellip: "…",
    mdash: "—",
    ndash: "–",
    laquo: "«",
    raquo: "»"
  };
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, key: string) => {
      if (key[0] !== "#") return named[key.toLowerCase()] ?? entity;
      const code =
        key[1].toLowerCase() === "x" ? parseInt(key.slice(2), 16) : parseInt(key.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    })
    .replace(/\s+/g, " ")
    .trim();
}

function coverIndex(title: string) {
  if (/ВТБ|мультибанкинг/iu.test(title)) return 0;
  if (/Ozon.*перевоз|грузоперевоз/iu.test(title)) return 1;
  if (/Яндекс Маркет.*прямые эфиры/iu.test(title)) return 2;
  if (/подозрения|санкци|правил|правительств|организаци|предложили|не подтвердил/iu.test(title))
    return 5;
  if (/чёрной пятницы|распродаже/iu.test(title)) return 4;
  if (/склад|полки|ПВЗ/iu.test(title)) return 6;
  if (/оборот|за год|прогноз|рост|спрос/iu.test(title)) return 8;
  if (/Wildberries|WB/iu.test(title)) return 3;
  if (/Ozon/iu.test(title)) return 1;
  return 7;
}

function mobileSource(url: string, wide: boolean) {
  const match = url.match(/^\/img\/news-demo\/(\d+)\.(?:jpg|png)$/);
  if (match) return `/img/news-demo/thumbs/${match[1]}${wide ? "-wide" : ""}.webp`;
  if (url.startsWith("https://ihelper-seller.com/wp-content/uploads/")) {
    return getImageProps({ src: url, alt: "", width: wide ? 320 : 192, height: 192 }).props.srcSet;
  }
}

type CoverProps = {
  post: Post;
  mobile?: boolean;
  priority?: boolean;
};

function NewsCover({ post, mobile, priority }: CoverProps) {
  const url = post.featuredImage?.node?.sourceUrl;
  const [status, setStatus] = useState<"pending" | "loaded" | "failed">("pending");
  if (!url || !/^(https:\/\/|\/[^/])/i.test(url) || status === "failed") {
    const tile = coverIndex(post.title);
    return (
      <SpriteArt
        sheet="covers.png"
        className={styles.cover}
        data-fallback=""
        style={{ backgroundPosition: (tile % 3) * 50 + "% " + Math.floor(tile / 3) * 50 + "%" }}
      />
    );
  }
  const image = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      src={url}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      onLoad={async ({ currentTarget: image }) => {
        const source = image.currentSrc;
        if (image.decode) await image.decode().catch(() => undefined);
        if (image.currentSrc === source) setStatus("loaded");
      }}
      onError={() => setStatus("failed")}
    />
  );
  return (
    <div className={styles.cover}>
      {mobile ? (
        <picture>
          <source media="(max-width: 730px)" srcSet={mobileSource(url, false)} />
          <source media="(max-width: 991px)" srcSet={mobileSource(url, true)} />
          {image}
        </picture>
      ) : (
        image
      )}
      {status === "pending" && <ShimmerSkeleton fill />}
    </div>
  );
}

export function InfohubPostCard({
  post,
  search = "",
  mobile,
  priority
}: CoverProps & { search?: string }) {
  const context = sectionHref("blog", search).slice("/blog".length);
  const date = new Date(post.date);
  const validDate = !Number.isNaN(date.getTime());
  const tags = post.categories?.nodes?.map((category) => category.name).filter(Boolean) ?? [];
  const summary = excerptText(post.excerpt ?? "");
  return withTypography(
    <article className={styles.card}>
      <NewsCover
        key={post.featuredImage?.node?.sourceUrl}
        post={post}
        mobile={mobile}
        priority={priority}
      />
      <ArrowUpRight className={styles.read} aria-hidden />
      <div>
        {tags.length > 0 && (
          <span className={styles.pill}>
            {tags.find((tag) =>
              /wildberries|ozon|Яндекс Маркет|мегамаркет|вконтакте|Яндекс Кит/i.test(tag)
            ) ?? tags.at(-1)}
          </span>
        )}
        <h2 className={styles.cardTitle}>
          <UiLink href={`/blog/${post.slug}${context}`}>{excerptText(post.title)}</UiLink>
        </h2>
        {summary && <p className={styles.cardDescription}>{summary}</p>}
      </div>
      {(validDate || (post.readingTimeMinutes ?? 0) > 0) && (
        <div className={styles.cardMeta}>
          {validDate && (
            <time dateTime={post.date}>
              {date.toLocaleDateString("ru-RU", {
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "Europe/Moscow"
              })}
            </time>
          )}
          {(post.readingTimeMinutes ?? 0) > 0 && <span>{post.readingTimeMinutes} мин. чтения</span>}
        </div>
      )}
    </article>
  );
}
