import { PostBySlug } from "@/shared/types/utils";

export const wpQuery = async (query: string, variables?: { slug: string }) => {
    if (typeof query === "string" && query.includes("GetPosts")) {
      return {
        posts: {
          nodes: [
            {
              id: "1",
              title:
                "Заголовок статьи 1",
              slug: "post-1",
              date: "2023-10-01",
              time: 7,
              excerpt:
                "Это краткое описание статьи 1.",
              featuredImage: {
                node: {
                  sourceUrl: null
                }
              },
              category: {
                name: "Маркетплейсы",
                slug: "marketplaces"
              },
              marketplaceCategory: {
                name: "OZON",
                slug: "ozon"
              }
            },
            {
              id: "2",
              title:
                "Заголовок статьи 2",
              slug: "post-2",
              date: "2023-10-02",
              time: 7,
              excerpt:
                "Это краткое описание статьи 2.",
              featuredImage: {
                node: {
                  sourceUrl: null
                }
              },
              category: {
                name: "Лайфхаки",
                slug: "lifehacks"
              },
              marketplaceCategory: null
            },
            {
              id: "3",
              title:
                "Заголовок статьи 3",
              slug: "post-2",
              date: "2023-10-02",
              time: 7,
              excerpt:
                "Это краткое описание статьи 3.",
              featuredImage: {
                node: {
                  sourceUrl: null
                }
              },
              category: {
                name: "Лайфхаки",
                slug: "lifehacks"
              },
              marketplaceCategory: null
            }
          ]
        }
      };
    }

  if (typeof query === "string" && query.includes("GetPostBySlug")) {
    const { slug } = variables || {};

    const mockPosts: Record<string, PostBySlug> = {
      "1": {
        id: "1",
        title: "Заголовок статьи 1",
        content:
          "<p>Это основной контент статьи 1. Он может содержать HTML-разметку.</p>",
        date: "2023-10-01",
        slug: "post-1",
        featuredImage: {
          node: {
            sourceUrl: null
          },
        },
        author: {
          node: {
            name: "Автор 1",
          },
        },
        categories: {
          nodes: [
            {
              name: "Маркетплейсы",
              slug: "marketplaces",
            },
          ],
        },
      },
      "2": {
        id: "2",
        title: "Заголовок статьи 2",
        content:
          "<p>Это основной контент статьи 2. Он может содержать HTML-разметку.</p>",
        date: "2023-10-02",
        slug: "post-2",
        featuredImage: {
          node: {
            sourceUrl: null,
          },
        },
        author: {
          node: {
            name: "Автор 2",
          },
        },
        categories: {
          nodes: [
            {
              name: "Лайфхаки",
              slug: "lifehacks",
            },
          ],
        },
      },
      "3": {
        id: "3",
        title: "Заголовок статьи 3",
        content:
          "<p>Это основной контент статьи 3. Он может содержать HTML-разметку.</p>",
        date: "2023-10-02",
        slug: "post-3",
        featuredImage: {
          node: {
            sourceUrl: null,
          },
        },
        author: {
          node: {
            name: "Автор 3",
          },
        },
        categories: {
          nodes: [
            {
              name: "Лайфхаки",
              slug: "lifehacks",
            },
          ],
        },
      },
    };

    if (slug && mockPosts[slug]) {
      return { post: mockPosts[slug] };
    } else {
      throw new Error("Post not found");
    }
  }
    throw new Error("Unexpected query");
  };
