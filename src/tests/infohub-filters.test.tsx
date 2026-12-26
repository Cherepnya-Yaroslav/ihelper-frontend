import {
  act,
  fireEvent,
  render,
  screen
} from "@testing-library/react";
import BlogPage from "@/app/[locale]/blog/page";
import { InfohubPreview } from "@/widgets/infohub/ui/infohub-preview";
import { excerptText } from "@/widgets/infohub/ui/infohub-post-card";
import {
  useGetCategoriesQuery,
  useGetPostsQuery
} from "@/lib/api";
import {
  readSiteFilters,
  sectionHref
} from "@/shared/lib/site-filters";
import {
  editorialTab,
  infohubCategoryHref,
  resolveInfohubCategory
} from "@/widgets/infohub/config/filters";

let currentSearch =
  new URLSearchParams();
const push = jest.fn();
jest.mock("next/navigation", () => ({
  useSearchParams: () => currentSearch,
  useRouter: () => ({ push })
}));
jest.mock("@/lib/api", () => ({
  useGetPostsQuery: jest.fn(),
  useGetCategoriesQuery: jest.fn()
}));
jest.mock("@/widgets/layout", () => ({
  LayoutContext: ({
    children
  }: {
    children: React.ReactNode;
  }) => <>{children}</>,
  LayoutContent: ({
    children
  }: {
    children: React.ReactNode;
  }) => <main>{children}</main>,
  LayoutHeader: () => <header />,
  LayoutFooter: () => <footer />
}));
jest.mock("@/widgets/section", () => ({
  SectionBlogBanner: () => <aside />,
  SectionBlogList: ({
    posts
  }: {
    posts: {
      id: string;
      title: string;
    }[];
  }) => (
    <div>
      {posts.map((post) => (
        <p key={post.id}>
          {post.title}
        </p>
      ))}
    </div>
  )
}));

const categories = [
  {
    id: "1",
    name: "Маркетплейсы",
    slug: "маркетплейсы"
  },
  {
    id: "2",
    name: "OZON",
    slug: "озон"
  },
  {
    id: "3",
    name: "Новости",
    slug: "новости"
  },
  {
    id: "4",
    name: "Wildberries",
    slug: "вайлдберис"
  },
  {
    id: "5",
    name: "Лайфхак",
    slug: "лайфхак"
  }
];
const mockPosts = jest.mocked(
  useGetPostsQuery
);
const mockCategories = jest.mocked(
  useGetCategoriesQuery
);

beforeEach(() => {
  currentSearch = new URLSearchParams();
  push.mockClear();
  mockCategories.mockReturnValue({
    data: {
      categories: { nodes: categories }
    },
    isLoading: false,
    refetch: jest.fn()
  } as ReturnType<
    typeof useGetCategoriesQuery
  >);
  mockPosts.mockReturnValue({
    currentData: {
      posts: {
        nodes: [],
        pageInfo: { hasNextPage: false }
      }
    },
    refetch: jest.fn()
  } as ReturnType<
    typeof useGetPostsQuery
  >);
});

describe("shared section filter URLs", () => {
  it.each(["blog", "services", "cases", "reviews", "about"] as const)(
    "does not carry an article's alias into the %s section or the next article",
    (section) => {
      const href = new URL(
        sectionHref(
          section,
          "slug=old-article&orig=b2xkLWFydGljbGU&direction=marketplaces&platform=ozon&tab=Новости&utm_source=share"
        ),
        "https://example.test"
      );
      expect(href.searchParams.get("slug")).toBeNull();
      expect(href.searchParams.get("orig")).toBeNull();
      expect(href.searchParams.get("direction")).toBe("marketplaces");
      expect(href.searchParams.get("platform")).toBe("ozon");
      expect(href.searchParams.get("utm_source")).toBe("share");
    }
  );

  it.each([
    "branding",
    "audit",
    "content",
    "media",
    "yandex"
  ])(
    "preserves the legacy %s direction and shows its missing taxonomy explicitly",
    (direction) => {
      const search = `direction=${direction}&utm_source=partner`;
      const target = new URL(
        sectionHref("reviews", search),
        "https://example.test"
      );
      expect(
        target.searchParams.get(
          "direction"
        )
      ).toBe(direction);
      expect(
        target.searchParams.get(
          "utm_source"
        )
      ).toBe("partner");
      const selection =
        resolveInfohubCategory(
          readSiteFilters(search),
          categories
        );
      expect(
        selection.clarification
      ).toContain(
        "пока нет опубликованных статей"
      );
      expect(
        selection.categorySlug
      ).toBeUndefined();
    }
  );
  it("keeps legacy marketplace links and campaign parameters working across sections", () => {
    const source = new URLSearchParams({
      tab: "Маркетплейсы",
      Маркетплейсы: "озон",
      utm_source: "email",
      review: "old"
    });
    const target = new URL(
      sectionHref("reviews", source),
      "https://example.test"
    );
    expect(
      target.searchParams.get("modal")
    ).toBe("reviews");
    expect(
      target.searchParams.get(
        "direction"
      )
    ).toBe("marketplaces");
    expect(
      target.searchParams.getAll(
        "platform"
      )
    ).toEqual(["ozon"]);
    expect(
      target.searchParams.get(
        "utm_source"
      )
    ).toBe("email");
    expect(
      target.searchParams.has("review")
    ).toBe(false);
    expect(
      target.searchParams.has("tab")
    ).toBe(false);
  });

  it("retains catalog restrictions when carrying multiple selections to reviews", () => {
    const target = new URL(
      sectionHref(
        "reviews",
        "modal=cases&direction=marketplaces&platform=ozon,wildberries&platform=ozon&platform=vk&case=target&utm_campaign=launch"
      ),
      "https://example.test"
    );
    expect(target.pathname).toBe("/");
    expect(
      target.searchParams.getAll(
        "platform"
      )
    ).toEqual(["ozon", "wildberries"]);
    expect(
      target.searchParams.get(
        "utm_campaign"
      )
    ).toBe("launch");
    expect(
      target.searchParams.has("case")
    ).toBe(false);
    expect(
      target.searchParams.get("modal")
    ).toBe("reviews");
  });

  it("retains a confirmed cross-direction platform instead of clearing it", () => {
    expect(
      readSiteFilters(
        "direction=performance&platform=Яндекс+Маркет"
      ).platform
    ).toBe("yandex-market");
    expect(
      readSiteFilters(
        "direction=smm&platform=ozon"
      ).platforms
    ).toEqual([]);
  });

  it("retains all declared platforms when no direction is selected", () => {
    expect(
      readSiteFilters(
        "platform=magnit-market"
      ).platform
    ).toBe("magnit-market");
  });
});

describe("Infohub combined taxonomy", () => {
  it("intersects direction and editorial type with the union of selected platforms", () => {
    expect(
      resolveInfohubCategory(
        readSiteFilters(
          "direction=marketplaces&platform=ozon&platform=wildberries"
        ),
        categories,
        "Лайфхак"
      )
    ).toEqual({
      categorySlug:
        "маркетплейсы+лайфхак",
      categoryIds: ["2", "4"]
    });
    expect(
      resolveInfohubCategory(
        readSiteFilters(""),
        categories,
        editorialTab("tab=Новости")
      )
    ).toEqual({
      categorySlug: "новости"
    });
  });
  it.each([
    "direction=performance&platform=yandex-market",
    "direction=smm",
    "direction=marketplaces&platform=megamarket"
  ])(
    "does not substitute unrelated articles for missing taxonomy: %s",
    (query) => {
      expect(
        resolveInfohubCategory(
          readSiteFilters(query),
          categories
        ).clarification
      ).toContain(
        "пока нет опубликованных статей"
      );
    }
  );
  it("accepts an exact direction rubric when editors add it", () => {
    expect(
      resolveInfohubCategory(
        readSiteFilters(
          "direction=smm"
        ),
        [
          {
            id: "6",
            name: "SMM и соцсети",
            slug: "smm-articles"
          }
        ]
      )
    ).toEqual({
      categorySlug: "smm-articles"
    });
  });
});

describe("Infohub controls", () => {
  it("skips an unconfigured rubric without restricting news platforms to the case catalog", () => {
    currentSearch = new URLSearchParams(
      "direction=smm"
    );
    render(<BlogPage />);
    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "пока нет опубликованных статей"
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Площадки"
      })
    );
    expect(
      screen.getByRole("checkbox", {
        name: "ВКонтакте"
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", {
        name: "OZON"
      })
    ).toBeInTheDocument();
    expect(
      mockPosts
    ).toHaveBeenLastCalledWith(
      expect.anything(),
      { skip: true }
    );
  });
  it("changes news direction without losing editorial type, platforms or UTM", () => {
    currentSearch = new URLSearchParams(
      "direction=marketplaces&platform=ozon&tab=Лайфхак&utm_source=partner"
    );
    render(<BlogPage />);
    fireEvent.click(
      screen.getByRole("tab", {
        name: /^Соцсети\s+и\s+продвижение$/
      })
    );
    const target = new URL(
      push.mock.calls.at(-1)![0],
      "https://example.test"
    );
    expect(
      target.searchParams.get(
        "direction"
      )
    ).toBe("smm");
    expect(
      target.searchParams.getAll(
        "platform"
      )
    ).toEqual(["ozon"]);
    expect(
      target.searchParams.get("tab")
    ).toBe("Лайфхак");
    expect(
      target.searchParams.get(
        "utm_source"
      )
    ).toBe("partner");
  });
  it("changes publication type without resetting the direction or multiple platforms", () => {
    currentSearch = new URLSearchParams(
      "direction=marketplaces&platform=ozon&platform=wildberries&utm_source=partner"
    );
    render(<BlogPage />);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Лайфхаки"
      })
    );
    const target = new URL(
      push.mock.calls.at(-1)![0],
      "https://example.test"
    );
    expect(
      target.searchParams.get("tab")
    ).toBe("Лайфхак");
    expect(
      target.searchParams.get(
        "direction"
      )
    ).toBe("marketplaces");
    expect(
      target.searchParams.getAll(
        "platform"
      )
    ).toEqual(["ozon", "wildberries"]);
    expect(
      target.searchParams.get(
        "utm_source"
      )
    ).toBe("partner");
  });
  it("restores legacy URLs and multi-platform selection on back/forward navigation", () => {
    currentSearch = new URLSearchParams(
      "tab=Маркетплейсы&Маркетплейсы=озон"
    );
    const view = render(<BlogPage />);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Площадки (1)"
      })
    );
    expect(
      screen.getByRole("checkbox", {
        name: "OZON"
      })
    ).toBeChecked();
    currentSearch = new URLSearchParams(
      "direction=marketplaces&platform=ozon&platform=wildberries&tab=Новости"
    );
    view.rerender(<BlogPage />);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Площадки (2)"
      })
    );
    expect(
      screen.getByRole("checkbox", {
        name: "OZON"
      })
    ).toBeChecked();
    expect(
      screen.getByRole("checkbox", {
        name: "Wildberries"
      })
    ).toBeChecked();
    expect(
      screen.getByRole("button", {
        name: "Новости"
      })
    ).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(
      mockPosts
    ).toHaveBeenLastCalledWith(
      expect.objectContaining({
        categorySlug:
          "маркетплейсы+новости",
        categoryIds: ["2", "4"]
      }),
      { skip: false }
    );
  });
  it("applies multiple platforms while retaining direction and editorial type", () => {
    currentSearch = new URLSearchParams(
      "direction=marketplaces&tab=Лайфхак"
    );
    render(<BlogPage />);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Площадки"
      })
    );
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "OZON"
      })
    );
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Wildberries"
      })
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Применить"
      })
    );
    const target = new URL(
      push.mock.calls.at(-1)![0],
      "https://example.test"
    );
    expect(
      target.searchParams.getAll(
        "platform"
      )
    ).toEqual(["ozon", "wildberries"]);
    expect(
      target.searchParams.get("tab")
    ).toBe("Лайфхак");
    expect(
      target.searchParams.get(
        "direction"
      )
    ).toBe("marketplaces");
  });
  it("distinguishes an empty published rubric from a failed taxonomy request", () => {
    currentSearch = new URLSearchParams(
      "direction=marketplaces"
    );
    const view = render(<BlogPage />);
    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "В этой рубрике пока нет опубликованных статей."
    );
    mockCategories.mockReturnValue({
      error: { status: 500 },
      refetch: jest.fn()
    } as ReturnType<
      typeof useGetCategoriesQuery
    >);
    view.rerender(<BlogPage />);
    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Не удалось загрузить рубрики"
    );
    expect(
      screen.getByRole("button", {
        name: "Повторить"
      })
    ).toBeInTheDocument();
  });
});

describe("Infohub preview with confirmed publication data", () => {
  it("requests three real posts and retains direction, platform and campaign context on links", () => {
    currentSearch = new URLSearchParams(
      "modal=cases&direction=marketplaces&platform=ozon&tab=Лайфхак&utm_source=partner"
    );
    mockPosts.mockReturnValue({
      currentData: {
        posts: {
          nodes: [
            {
              id: "post-1",
              slug: "real-post",
              title:
                "Статья из WordPress",
              excerpt:
                "<p>Подтверждённый анонс &amp; детали</p>",
              date: "2026-12-01T12:00:00Z",
              categories: {
                nodes: [
                  {
                    name: "OZON",
                    slug: "озон"
                  }
                ]
              }
            }
          ]
        }
      },
      refetch: jest.fn()
    } as ReturnType<
      typeof useGetPostsQuery
    >);
    render(<InfohubPreview />);
    expect(
      mockPosts
    ).toHaveBeenLastCalledWith(
      {
        first: 3,
        categorySlug:
          "маркетплейсы+лайфхак",
        categoryIds: ["2"]
      },
      { skip: false }
    );
    expect(
      screen.getByText(
        "Подтверждённый анонс & детали"
      )
    ).toBeInTheDocument();
    const postLink = new URL(
      screen
        .getByRole("link", {
          name: /^Статья из\s+WordPress$/
        })
        .getAttribute("href")!,
      "https://example.test"
    );
    expect(postLink.pathname).toBe(
      "/blog/real-post"
    );
    expect(
      postLink.searchParams.get(
        "direction"
      )
    ).toBe("marketplaces");
    expect(
      postLink.searchParams.get(
        "platform"
      )
    ).toBe("ozon");
    expect(
      postLink.searchParams.get(
        "utm_source"
      )
    ).toBe("partner");
    expect(
      postLink.searchParams.has("modal")
    ).toBe(false);
    expect(
      postLink.searchParams.get("tab")
    ).toBe("Лайфхак");
    const fullLink = new URL(
      screen
        .getByRole("link", {
          name: "Все статьи →"
        })
        .getAttribute("href")!,
      "https://example.test"
    );
    expect(fullLink.pathname).toBe(
      "/blog"
    );
    expect(
      fullLink.searchParams.get("tab")
    ).toBe("Лайфхак");
    expect(
      fullLink.searchParams.get(
        "platform"
      )
    ).toBe("ozon");
  });

  it("keeps the editorial type in the list URL and accepts the plural label", () => {
    expect(
      editorialTab("tab=Лайфхаки")
    ).toBe("Лайфхак");
    const href = new URL(
      sectionHref(
        "blog",
        "direction=it&platform=vseinstrumenti&tab=Лайфхаки&utm_source=partner"
      ),
      "https://example.test"
    );
    expect(
      href.searchParams.get("tab")
    ).toBe("Лайфхак");
    expect(
      href.searchParams.get("direction")
    ).toBe("it");
    expect(
      href.searchParams.getAll(
        "platform"
      )
    ).toEqual(["vseinstrumenti"]);
    expect(
      href.searchParams.get(
        "utm_source"
      )
    ).toBe("partner");
  });

  it("uses the same explicit missing-rubric state for a legacy service", () => {
    currentSearch = new URLSearchParams(
      "direction=branding"
    );
    render(<InfohubPreview />);
    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "пока нет опубликованных статей"
    );
    expect(
      mockPosts
    ).toHaveBeenLastCalledWith(
      expect.anything(),
      { skip: true }
    );
  });

  it("keeps excerpt markup inert while decoding ordinary publication typography", () => {
    expect(
      excerptText(
        "<p>&laquo;Рост&raquo; &amp; аналитика</p><script>alert(1)</script>"
      )
    ).toBe("«Рост» & аналитика");
    expect(
      excerptText(
        "&lt;img src=x onerror=alert(1)&gt;"
      )
    ).toBe(
      "<img src=x onerror=alert(1)>"
    );
  });
});

describe("news combinations independent of case/review classification", () => {
  it.each([
    [
      "it",
      "Технические настройки и запуск",
      "vseinstrumenti",
      "ВсеИнструменты.ру"
    ],
    [
      "smm",
      "Соцсети и продвижение",
      "ozon",
      "OZON"
    ],
    [
      "marketplaces",
      "Маркетплейсы",
      "dzen",
      "Дзен"
    ]
  ])(
    "requests %s + %s + platform without silently dropping a selection",
    (
      direction,
      name,
      platform,
      platformName
    ) => {
      currentSearch =
        new URLSearchParams(
          `direction=${direction}&platform=${platform}&tab=Новости`
        );
      mockCategories.mockReturnValue({
        data: {
          categories: {
            nodes: [
              {
                id: "101",
                name,
                slug: direction
              },
              {
                id: "102",
                databaseId: 102,
                name: platformName,
                slug: platform
              },
              {
                id: "103",
                name: "Новости",
                slug: "news"
              }
            ]
          }
        },
        refetch: jest.fn()
      } as ReturnType<
        typeof useGetCategoriesQuery
      >);
      render(<BlogPage />);
      expect(
        mockPosts
      ).toHaveBeenLastCalledWith(
        {
          first: 6,
          categorySlug: `${direction}+news`,
          categoryIds: ["102"]
        },
        { skip: false }
      );
      fireEvent.click(
        screen.getByRole("button", {
          name: "Площадки (1)"
        })
      );
      expect(
        screen.getByRole("checkbox", {
          name: platformName
        })
      ).toBeChecked();
      expect(
        screen.getAllByRole("checkbox")
      ).toHaveLength(17);
    }
  );

  it("resets pagination when the type changes, including browser history navigation", () => {
    mockPosts.mockReturnValue({
      currentData: {
        posts: {
          nodes: [],
          pageInfo: {
            hasNextPage: true, endCursor: "next"
          }
        }
      },
      refetch: jest.fn()
    } as ReturnType<
      typeof useGetPostsQuery
    >);
    const view = render(<BlogPage />);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Показать ещё"
      })
    );
    expect(
      mockPosts
    ).toHaveBeenLastCalledWith(
      expect.objectContaining({
        first: 6, after: "next"
      }),
      { skip: false }
    );
    currentSearch = new URLSearchParams(
      "direction=marketplaces&platform=ozon&tab=Лайфхак"
    );
    view.rerender(<BlogPage />);
    expect(
      mockPosts
    ).toHaveBeenLastCalledWith(
      {
        first: 6,
        categorySlug:
          "маркетплейсы+лайфхак",
        categoryIds: ["2"]
      },
      { skip: false }
    );
  });

  it.each([
    ["OZON", "it", "Лайфхак", ["ozon"]],
    [
      "Новости",
      "it",
      "Новости",
      ["vseinstrumenti"]
    ],
    [
      "Маркетплейсы",
      "marketplaces",
      "Лайфхак",
      ["vseinstrumenti"]
    ],
    [
      undefined,
      "it",
      "Лайфхак",
      ["vseinstrumenti"]
    ]
  ])(
    "keeps useful filter context in article category link %s",
    (
      category,
      direction,
      tab,
      selected
    ) => {
      const href = new URL(
        infohubCategoryHref(
          category as
            | string
            | undefined,
          "direction=it&platform=vseinstrumenti&tab=Лайфхак&utm_source=partner"
        ),
        "https://example.test"
      );
      expect(href.pathname).toBe(
        "/blog"
      );
      expect(
        href.searchParams.get(
          "direction"
        )
      ).toBe(direction);
      expect(
        href.searchParams.get("tab")
      ).toBe(tab);
      expect(
        href.searchParams.getAll(
          "platform"
        )
      ).toEqual(selected);
      expect(
        href.searchParams.get(
          "utm_source"
        )
      ).toBe("partner");
    }
  );
});


describe("compact news heading and matching publication count", () => {
  const originalFetch = global.fetch;
  afterEach(() => { global.fetch = originalFetch; });
  function paginated() {
    mockPosts.mockReturnValue({
      currentData: { posts: { nodes: [], pageInfo: { hasNextPage: true, endCursor: "next" } } },
      refetch: jest.fn()
    } as ReturnType<typeof useGetPostsQuery>);
  }
  it("uses one News title and an exact empty count without the former introductory text", () => {
    render(<BlogPage />);
    expect(screen.getByRole("heading", { name: /^Новости и\sлайфхаки$/, level: 1 })).toBeVisible();
    expect(screen.queryByText("Новости и обновления по направлениям")).not.toBeInTheDocument();
    expect(screen.queryByText(/Новости площадок и практические инструкции/)).not.toBeInTheDocument();
    expect(screen.getByText("Найдено: 0")).toBeVisible();
  });
  it("shows the complete total rather than the loaded page size and keeps it stable on Show more", async () => {
    paginated();
    const fetcher = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ total: 128 }) });
    global.fetch = fetcher;
    const view = render(<BlogPage />);
    expect(screen.getByText("Найдено: …")).toBeVisible();
    await act(async () => {});
    expect(screen.getByText("Найдено: 128")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Показать ещё" }));
    view.rerender(<BlogPage />);
    expect(screen.getByText("Найдено: 128")).toBeVisible();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("keeps the latest filter count when a previous slower response arrives", async () => {
    paginated();
    const pending: Array<(value: unknown) => void> = [];
    global.fetch = jest.fn().mockImplementation(() => new Promise(resolve => pending.push(resolve)));
    const view = render(<BlogPage />);
    currentSearch = new URLSearchParams("tab=Новости");
    view.rerender(<BlogPage />);
    await act(async () => pending[1]({ ok: true, json: async () => ({ total: 7 }) }));
    expect(screen.getByText("Найдено: 7")).toBeVisible();
    await act(async () => pending[0]({ ok: true, json: async () => ({ total: 128 }) }));
    expect(screen.getByText("Найдено: 7")).toBeVisible();
    expect(global.fetch).toHaveBeenLastCalledWith("/api/public/publication-count?categorySlug=%D0%BD%D0%BE%D0%B2%D0%BE%D1%81%D1%82%D0%B8", expect.objectContaining({ signal: expect.anything() }));
  });
  it("does not present a failed request as zero matching publications", async () => {
    paginated();
    global.fetch = jest.fn().mockResolvedValue({ ok: false });
    render(<BlogPage />);
    await act(async () => {});
    expect(screen.getByText("Найдено: —")).toHaveAttribute("title", "Не удалось подсчитать публикации");
  });
});


it("appends the next batch without replacing the first six headlines or duplicating posts", () => {
  const nodes = Array.from({ length: 6 }, (_, i) => ({
    id: String(i),
    slug: "news-" + i,
    title: "Статья " + (i + 1),
    date: "",
    categories: { nodes: [] }
  }));
  mockPosts.mockImplementation(({ after }) => ({
    currentData: {
      posts: after
        ? { nodes: [nodes[5], { ...nodes[0], id: "7", title: "Статья 7", slug: "news-7" }], pageInfo: { hasNextPage: false } }
        : { nodes, pageInfo: { hasNextPage: true, endCursor: "next" } }
    },
    refetch: jest.fn()
  } as ReturnType<typeof useGetPostsQuery>));
  render(<BlogPage />);
  expect(screen.getAllByRole("article")).toHaveLength(6);
  fireEvent.click(screen.getByRole("button", { name: "Показать ещё" }));
  expect(screen.getAllByRole("article")).toHaveLength(7);
  expect(screen.getByRole("link", { name: /Статья\s+1/ })).toBeVisible();
  expect(screen.getByRole("link", { name: /Статья\s+7/ })).toHaveAttribute("href", "/blog/news-7");
  expect(screen.queryByRole("button", { name: "Показать ещё" })).toBeNull();
});

it("reserves one batch with a single loading status, then keeps cached headlines during a refresh", () => {
  mockPosts.mockReturnValue({
    isFetching: true, refetch: jest.fn()
  } as ReturnType<typeof useGetPostsQuery>);
  const view = render(<BlogPage />);
  const results = screen.getByRole("tabpanel");
  expect(results).toHaveAttribute("aria-busy", "true");
  expect(results.querySelectorAll('[data-news-placeholder][aria-hidden="true"]')).toHaveLength(6);
  expect(screen.getByText("Загрузка статей…")).toHaveAttribute("role", "status");
  expect(results.querySelectorAll("a, button")).toHaveLength(0);

  mockPosts.mockReturnValue({
    isFetching: true,
    currentData: { posts: { nodes: [{ id: "1", title: "Новая статья", slug: "post" }] } }
  } as unknown as ReturnType<typeof useGetPostsQuery>);
  view.rerender(<BlogPage />);
  expect(results.querySelector("[data-news-placeholder]")).toBeNull();
  expect(screen.getByRole("link", { name: "Новая статья" })).toBeVisible();
});

it("offers an immediate retry when the archive is warming instead of showing an endless skeleton", () => {
  const refetch = jest.fn();
  mockPosts.mockReturnValue({
    error: { status: 503 }, refetch
  } as unknown as ReturnType<typeof useGetPostsQuery>);
  const { container } = render(<BlogPage />);
  expect(container.querySelector("[data-news-placeholder]")).toBeNull();
  expect(screen.getByRole("alert")).toHaveTextContent("Новости обновляются");
  fireEvent.click(screen.getByRole("button", { name: "Повторить" }));
  expect(refetch).toHaveBeenCalledTimes(1);
});
