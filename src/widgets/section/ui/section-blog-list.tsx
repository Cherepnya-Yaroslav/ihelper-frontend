import { BlogPostPanel } from "@/entities/blog/post/ui/blog-post-panel";
import {
  Post,
  PostMetrics
} from "@/shared/types/utils";

interface SectionBlogListProps {
  posts: Post[];
  metrics: PostMetrics[];
}

export function SectionBlogList({
  posts,
  metrics
}: SectionBlogListProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 md:gap-x-5 gap-y-8 md:gap-y-6">
      {posts.map((post, index) => (
        <BlogPostPanel
          key={post.id}
          uuid={post.slug}
          title={post.title}
          thumbnail={
            post.featuredImage?.node
              .sourceUrl ||
            "/img/blog-post-thumbnail-1.png" /*universal image for post without image*/
          }
          tag={
            post.categories?.nodes?.[0]
              ?.name || "Без категории"
          }
          date={post.date}
          metrics={metrics[index]}
        />
      ))}
    </div>
  );
}
