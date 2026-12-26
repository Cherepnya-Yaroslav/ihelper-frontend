import { ShimmerSkeleton } from "@/shared/ui/shimmer-skeleton";
import { LayoutContent, LayoutContext, LayoutFooter, LayoutHeader } from "@/widgets/layout";

export default function ArticleLoading() {
  return (
    <LayoutContext showcase="news">
      <LayoutHeader newsActive />
      <LayoutContent>
        <span className="sr-only" role="status">Загружаем статью…</span>
        <div className="blog-container min-h-svh py-8" aria-busy="true">
          <div className="article-heading">
            <ShimmerSkeleton style={{ width: "min(70%, 17rem)" }} />
            <div className="grid gap-3" style={{ fontSize: "clamp(28px, 4.1vw, 56px)" }}>
              <ShimmerSkeleton style={{ width: "90%" }} />
              <ShimmerSkeleton className="md:hidden" style={{ width: "78%" }} />
              <ShimmerSkeleton style={{ width: "62%" }} />
            </div>
          </div>
          <div className="mb-4 flex items-center gap-3">
            <ShimmerSkeleton className="md:hidden" style={{ width: 48, height: 48, borderRadius: "50%" }} />
            <ShimmerSkeleton style={{ width: "min(62%, 14rem)" }} />
          </div>
          <div className="flex gap-10">
            <div className="article-content grid flex-1 gap-8">
              {[[98, 88, 96, 85, 52], [64, 95, 86, 99, 74], [97, 82, 91, 68]].map((lines, i) => (
                <div key={i} className="grid gap-3">
                  {lines.map((width) => (
                    <ShimmerSkeleton key={width} style={{ width: width + "%" }} />
                  ))}
                </div>
              ))}
            </div>
            <div className="hidden w-72 flex-col gap-4 md:flex">
              <div className="flex items-center gap-3">
                <ShimmerSkeleton style={{ width: 48, height: 48, borderRadius: "50%" }} />
                <ShimmerSkeleton style={{ width: "55%" }} />
              </div>
              <ShimmerSkeleton style={{ height: "15rem", borderRadius: 24 }} />
            </div>
          </div>
        </div>
      </LayoutContent>
      <LayoutFooter />
    </LayoutContext>
  );
}
