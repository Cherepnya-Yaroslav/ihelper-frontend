import "server-only";
import { z } from "zod";
import { toReadableSlug } from "@/shared/utils/slug";
import type { PublicationSelection } from "./publication-count";
import articles from "./data/news-demo.json";

const categories = Array.from(new Map(
  articles.flatMap((post) => post.categories.nodes.map((term) => [term.id, term] as const))
).values());

const archiveVariables = z.object({
  first: z.number().int().min(1).max(100).optional(),
  after: z.string().regex(/^\d{1,6}$/).nullish(),
  slug: z.string().max(1024).optional(),
  id: z.number().int().positive().optional(),
  categorySlug: z.string().max(1000).optional(),
  categoryIds: z.array(z.string().max(128)).max(17).optional()
});

export function selectArticles({ categorySlug, categoryIds }: PublicationSelection) {
  const required = categorySlug?.split("+") ?? [];
  return articles.filter(({ categories: { nodes } }) =>
    required.every((slug) => nodes.some((term) => term.slug === slug)) &&
    (!categoryIds?.length || nodes.some((term) => categoryIds.includes(term.id)))
  );
}

export function archivedArticle(slug: string) {
  return articles.find((post) => post.slug === slug || toReadableSlug(post.slug) === slug) ?? null;
}

export function readArchive(query: string, variables: Record<string, unknown> = {}) {
  const operation = query.match(/^\s*(?:query|mutation)\s+(\w+)/)?.[1];
  const input = archiveVariables.parse(variables);
  switch (operation) {
    case "GetCategories":
      return { categories: { nodes: categories } };
    case "GetPosts": {
      const matches = selectArticles(input);
      const start = Number(input.after ?? 0);
      const page = matches.slice(start, start + (input.first ?? 6));
      const end = start + page.length;
      const nodes = page.map(({ content: _content, ...summary }) => summary);
      return { posts: { nodes, pageInfo: { endCursor: String(end), hasNextPage: end < matches.length } } };
    }
    case "GetPost":
      return { post: archivedArticle(input.slug ?? "") };
    case "PostAuthorAvatar": {
      const post = archivedArticle(input.slug ?? "");
      return { post: post && { databaseId: post.databaseId, author: post.author } };
    }
    case "PostMetrics":
    case "TrackView":
    case "Share": {
      const post = articles.find((item) => item.databaseId === input.id);
      if (operation === "TrackView") return { trackView: { views: post?.viewsCount ?? 0 } };
      if (operation === "Share") return { trackShare: { total: post?.shareTotal ?? 0, channelCount: 0 } };
      return { post: post && {
        databaseId: post.databaseId,
        viewsCount: post.viewsCount,
        readingTimeMinutes: post.readingTimeMinutes,
        shareTotal: post.shareTotal,
        shareByChannel: post.shareByChannel
      } };
    }
    default:
      return null;
  }
}
