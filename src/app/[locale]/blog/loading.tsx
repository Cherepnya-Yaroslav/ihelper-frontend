import { ShimmerSkeleton } from "@/shared/ui/shimmer-skeleton";
import { LayoutContent, LayoutContext, LayoutFooter, LayoutHeader } from "@/widgets/layout";
import { NewsSkeletons } from "@/widgets/infohub/ui/news-skeletons";
import styles from "@/widgets/infohub/ui/infohub.module.css";

export default function NewsLoading() {
  return (
    <LayoutContext showcase="news">
      <LayoutHeader newsActive />
      <LayoutContent>
        <div className={styles.page} aria-busy="true">
          <div className={styles.container}>
            <header className={styles.catalogHeading}>
              <h1 className="showcase-title">Новости и лайфхаки</h1>
            </header>
            <div className={styles.filters}>
              <ShimmerSkeleton style={{ height: 52, width: "min(100%, 22rem)", borderRadius: 16 }} />
              <ShimmerSkeleton style={{ height: 44, width: "min(100%, 21rem)", borderRadius: 16 }} />
            </div>
            <NewsSkeletons />
          </div>
        </div>
      </LayoutContent>
      <LayoutFooter />
    </LayoutContext>
  );
}
