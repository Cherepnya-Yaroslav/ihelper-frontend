jest.mock("server-only", () => ({}), { virtual: true });
import { existsSync } from "node:fs";
import { join } from "node:path";
import { archivedArticle, readArchive, selectArticles } from "@/shared/server/news-archive";
import { toReadableSlug } from "@/shared/utils/slug";

it("supplies complete demo stories with local covers and author images", () => {
  const stories = selectArticles({});
  expect(new Set(stories.map((story) => story.slug)).size).toBe(20);
  for (const story of stories) {
    expect(story.content.length).toBeGreaterThan(500);
    expect(archivedArticle(toReadableSlug(story.slug))?.id).toBe(story.id);
    expect(story.content).not.toMatch(/<script|\son\w+=|javascript:/i);
    for (const url of [story.featuredImage.node.sourceUrl, story.author.node.avatar.url]) {
      expect(existsSync(join(process.cwd(), "public", url))).toBe(true);
    }
  }
});

it("combines editorial tabs, direction and platform with consistent page cursors", () => {
  const ozon = selectArticles({ categorySlug: "новости+маркетплейсы", categoryIds: ["22"] });
  expect(ozon.length).toBeGreaterThan(1);
  expect(ozon.every((post) => post.categories.nodes.some((term) => term.name === "OZON"))).toBe(true);
  expect(selectArticles({ categorySlug: "лайфхак" })).toHaveLength(2);
  const page = readArchive("query GetPosts", { first: 6, after: "18" });
  expect(page).toMatchObject({
    posts: {
      nodes: selectArticles({}).slice(18).map(({ id }) => ({ id })),
      pageInfo: { endCursor: "20", hasNextPage: false }
    }
  });
  expect(readArchive("mutation SubscribeNewsletter")).toBeNull();
});
