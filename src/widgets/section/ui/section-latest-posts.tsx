import { BlogPostPanel } from "@/entities/blog/post";
import { PostMetrics } from "@/shared/types/utils";

const mockMetrics: PostMetrics = {
  databaseId: 0,
  title: "",
  viewsCount: 0,
  readingTimeMinutes: 5,
  shareTotal: 0,
  shareByChannel: [],
  tags: { nodes: [] },
  categories: { nodes: [] },
  author: { node: { name: "" } }
};

export function SectionLatestPosts() {
  return (
    <section className="my-6">
      <div className="py-6 heading">
        <h3 className="text-[var(--primary-black)] text-[28px] leading-[38px] font-ruberoid font-extrabold">
          Другие статьи
        </h3>
      </div>
      <div className="grid xs:grid-cols-2 md:grid-cols-4 gap-4 xl:gap-8">
        <BlogPostPanel
          uuid="0"
          title="Что делать, если товар не продается на маркетплейсе"
          thumbnail="/img/blog-post-thumbnail-1.png"
          date="2024-01-15"
          tag="Маркетплейсы"
          metrics={{ ...mockMetrics, readingTimeMinutes: 7 }}
        />
        <BlogPostPanel
          uuid="1"
          title="Особенности применения онлайн-касс в новых регионах"
          thumbnail="/img/blog-post-thumbnail-2.png"
          date="2024-01-10"
          tag="Онлайн-кассы"
          metrics={{ ...mockMetrics, readingTimeMinutes: 5 }}
        />
        <BlogPostPanel
          uuid="2"
          title="Реклама на бумажных и электронных чеках: что написать и как настроить"
          thumbnail="/img/blog-post-thumbnail-3.png"
          date="2024-01-05"
          tag="Чеки"
          metrics={{ ...mockMetrics, readingTimeMinutes: 6 }}
        />
        <BlogPostPanel
          uuid="3"
          title="Что делать, если товар не продается на маркетплейсе"
          thumbnail="/img/blog-post-thumbnail-1.png"
          date="2024-01-01"
          tag="Продажи"
          metrics={{ ...mockMetrics, readingTimeMinutes: 7 }}
        />
      </div>
    </section>
  );
}
