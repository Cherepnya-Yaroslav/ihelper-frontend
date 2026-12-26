import { ShimmerSkeleton } from "@/shared/ui/shimmer-skeleton";
import { NEWS_BATCH_SIZE } from "../config/filters";
import styles from "./infohub.module.css";

export function NewsSkeletons({ count = NEWS_BATCH_SIZE, append = false }: { count?: number; append?: boolean }) {
  const cards = Array.from({ length: count }, (_, index) => (
    <div className={styles.card} data-news-placeholder="" aria-hidden="true" key={index}>
      <div className={styles.cover}>
        <ShimmerSkeleton fill />
      </div>
      <div className={styles.placeholderText}>
        <ShimmerSkeleton style={{ width: "37%", height: "0.8em" }} />
        <ShimmerSkeleton style={{ width: "97%" }} />
        <ShimmerSkeleton style={{ width: "82%" }} />
        <ShimmerSkeleton style={{ width: "54%" }} />
      </div>
      <div className={styles.cardMeta}>
        <ShimmerSkeleton style={{ width: "8em", height: "1.45em" }} />
        <ShimmerSkeleton style={{ width: "5em", height: "1.45em" }} />
      </div>
    </div>
  ));
  return (
    <>
      <span className="sr-only" role="status">
        {append ? "Загружаем следующие публикации…" : "Загрузка статей…"}
      </span>
      {append ? cards : <div className={styles.cards}>{cards}</div>}
    </>
  );
}
