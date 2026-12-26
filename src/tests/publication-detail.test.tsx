import {
  act,
  fireEvent,
  render,
  renderHook,
  screen
} from "@testing-library/react";
import BlogPage from "@/app/[locale]/blog/[uuid]/page";
import { usePublicationDetail } from "@/widgets/infohub/ui/use-publication-detail";
import {
  useGetPostBySlugQuery,
  useGetPostAuthorBySlugQuery,
  useGetPostMetricsQuery,
  useTrackViewMutation,
  useTrackShareMutation
} from "@/lib/api";

let articleSlug = "first";
jest.mock("next/navigation", () => ({
  useParams: () => ({
    locale: "ru",
    uuid: articleSlug
  }),
  useSearchParams: () =>
    new URLSearchParams()
}));
jest.mock("@/lib/api", () => ({
  useGetPostBySlugQuery: jest.fn(),
  useGetPostAuthorBySlugQuery:
    jest.fn(),
  useGetPostMetricsQuery: jest.fn(),
  useTrackViewMutation: jest.fn(),
  useTrackShareMutation: jest.fn()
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
  SectionBlogBanner: () => <aside />
}));

const mockPost = jest.mocked(
  useGetPostBySlugQuery
);
const mockAuthor = jest.mocked(
  useGetPostAuthorBySlugQuery
);
const mockMetrics = jest.mocked(
  useGetPostMetricsQuery
);
const mockTrackView = jest.mocked(
  useTrackViewMutation
);
const mockTrackShare = jest.mocked(
  useTrackShareMutation
);
const post = (slug: string) => ({
  post: {
    id: slug,
    slug,
    title: `Article ${slug}`,
    content: `<p>Content ${slug}</p>`,
    date: "2026-12-13T08:00:00",
    author: {
      node: { name: `Author ${slug}` }
    },
    categories: { nodes: [] }
  }
});

it.each([390, 1440])(
  "places sharing directly after the article and opens Telegram only once at %dpx",
  async (width) => {
    const originalWidth =
      window.innerWidth;
    Object.defineProperty(
      window,
      "innerWidth",
      {
        configurable: true,
        value: width
      }
    );
    const open = jest
      .spyOn(window, "open")
      .mockReturnValue(null);
    const share = jest
      .fn()
      .mockResolvedValue({
        data: { total: 11 }
      });
    mockTrackView.mockReturnValue([
      jest
        .fn()
        .mockResolvedValue({
          data: { views: 5 }
        })
    ] as unknown as ReturnType<
      typeof useTrackViewMutation
    >);
    mockTrackShare.mockReturnValue([
      share
    ] as unknown as ReturnType<
      typeof useTrackShareMutation
    >);
    try {
      await act(async () => {
        render(<BlogPage />);
      });
      const link =
        document.querySelector<HTMLAnchorElement>(
          'a[href^="https://t.me/share/url?"]'
        )!;
      const actions = screen
        .getByText("Content first")
        .closest(".article-content")
        ?.nextElementSibling;
      expect(actions).toContainElement(link);
      expect(actions).toContainElement(
        screen.getByRole("button", {
          name: "Скопировать ссылку"
        })
      );
      expect(link).toHaveAttribute(
        "target",
        "_blank"
      );
      expect(link).toHaveAttribute(
        "rel",
        "noopener noreferrer"
      );
      await act(async () => {
        fireEvent.click(link);
      });
      expect(
        share
      ).toHaveBeenCalledTimes(1);
      expect(
        share
      ).toHaveBeenCalledWith({
        id: 1,
        ch: "telegram"
      });
      expect(
        open
      ).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(
        window,
        "innerWidth",
        {
          configurable: true,
          value: originalWidth
        }
      );
    }
  }
);
const author = (id: number) => ({
  databaseId: id,
  author: {
    node: { name: `Author ${id}` }
  }
});
const metrics = (id: number) => ({
  databaseId: id,
  shareTotal: id * 10
});
const oldPost = post("first");
const oldAuthor = author(1);
const oldMetrics = metrics(1);
const fulfilled = <T,>(data: T) => ({
  data,
  currentData: data
});

beforeEach(() => {
  articleSlug = "first";
  mockPost.mockReturnValue(
    fulfilled(
      oldPost
    ) as unknown as ReturnType<
      typeof useGetPostBySlugQuery
    >
  );
  mockAuthor.mockReturnValue(
    fulfilled(
      oldAuthor
    ) as unknown as ReturnType<
      typeof useGetPostAuthorBySlugQuery
    >
  );
  mockMetrics.mockReturnValue(
    fulfilled(
      oldMetrics
    ) as unknown as ReturnType<
      typeof useGetPostMetricsQuery
    >
  );
});

it("does not reuse the previous article while the current slug, author or metrics are loading", () => {
  const { result, rerender } =
    renderHook(
      ({ slug }) =>
        usePublicationDetail(slug),
      {
        initialProps: { slug: "first" }
      }
    );
  expect(
    result.current.data.post?.slug
  ).toBe("first");
  mockPost.mockReturnValue({
    data: oldPost,
    currentData: undefined,
    isFetching: true
  } as unknown as ReturnType<
    typeof useGetPostBySlugQuery
  >);
  mockAuthor.mockReturnValue({
    data: oldAuthor
  } as unknown as ReturnType<
    typeof useGetPostAuthorBySlugQuery
  >);
  mockMetrics.mockReturnValue({
    data: oldMetrics
  } as unknown as ReturnType<
    typeof useGetPostMetricsQuery
  >);
  rerender({ slug: "second" });
  expect(result.current.data).toEqual({
    post: undefined,
    author: undefined,
    metrics: undefined
  });
  expect(result.current.isLoading).toBe(
    true
  );
  expect(
    mockAuthor
  ).toHaveBeenLastCalledWith("", {
    skip: true
  });
  expect(
    mockMetrics
  ).toHaveBeenLastCalledWith(
    { id: undefined },
    { skip: true }
  );

  mockPost.mockReturnValue({
    data: oldPost,
    currentData: post("second")
  } as unknown as ReturnType<
    typeof useGetPostBySlugQuery
  >);
  mockAuthor.mockReturnValue({
    data: oldAuthor,
    isFetching: true
  } as unknown as ReturnType<
    typeof useGetPostAuthorBySlugQuery
  >);
  rerender({ slug: "second" });
  expect(
    result.current.data.post?.slug
  ).toBe("second");
  expect(
    result.current.data.author
  ).toBeUndefined();
  expect(
    result.current.data.metrics
  ).toBeUndefined();
  expect(result.current.isLoading).toBe(
    true
  );

  mockAuthor.mockReturnValue({
    currentData: author(2)
  } as unknown as ReturnType<
    typeof useGetPostAuthorBySlugQuery
  >);
  mockMetrics.mockReturnValue({
    data: oldMetrics,
    isFetching: true
  } as unknown as ReturnType<
    typeof useGetPostMetricsQuery
  >);
  rerender({ slug: "second" });
  expect(
    result.current.data.author?.name
  ).toBe("Author 2");
  expect(
    result.current.data.metrics
  ).toBeUndefined();
  expect(result.current.isLoading).toBe(
    true
  );
  expect(
    mockMetrics
  ).toHaveBeenLastCalledWith(
    { id: 2 },
    { skip: false }
  );
});

it("skips dependent article requests after an empty article response", () => {
  mockPost.mockReturnValue(
    fulfilled({
      post: null
    }) as unknown as ReturnType<
      typeof useGetPostBySlugQuery
    >
  );
  const { result } = renderHook(() =>
    usePublicationDetail("missing")
  );
  expect(
    result.current.data.post
  ).toBeNull();
  expect(
    result.current.data.author
  ).toBeUndefined();
  expect(
    result.current.data.metrics
  ).toBeUndefined();
  expect(
    mockAuthor
  ).toHaveBeenLastCalledWith("", {
    skip: true
  });
  expect(
    mockMetrics
  ).toHaveBeenLastCalledWith(
    { id: undefined },
    { skip: true }
  );
});

it("keeps a late view response from the preceding article out of the new article", async () => {
  let finishFirst: (value: {
    data: { views: number };
  }) => void = () => {};
  const firstView = new Promise<{
    data: { views: number };
  }>((resolve) => {
    finishFirst = resolve;
  });
  const track = jest.fn(
    ({ id }: { id: number }) =>
      id === 1
        ? firstView
        : Promise.resolve({
            data: { views: 2222 }
          })
  );
  mockTrackView.mockReturnValue([
    track
  ] as unknown as ReturnType<
    typeof useTrackViewMutation
  >);
  mockTrackShare.mockReturnValue([
    jest.fn()
  ] as unknown as ReturnType<
    typeof useTrackShareMutation
  >);
  mockPost.mockImplementation(
    (slug) =>
      fulfilled(
        post(slug)
      ) as unknown as ReturnType<
        typeof useGetPostBySlugQuery
      >
  );
  mockAuthor.mockImplementation(
    (slug) =>
      fulfilled(
        author(slug === "first" ? 1 : 2)
      ) as unknown as ReturnType<
        typeof useGetPostAuthorBySlugQuery
      >
  );
  mockMetrics.mockImplementation(
    ({ id }) =>
      fulfilled(
        metrics(id)
      ) as unknown as ReturnType<
        typeof useGetPostMetricsQuery
      >
  );
  const view = render(<BlogPage />);
  expect(
    screen.getByRole("heading", {
      name: "Article first"
    })
  ).toBeInTheDocument();
  articleSlug = "second";
  await act(async () => {
    view.rerender(<BlogPage />);
  });
  expect(
    screen.getByRole("heading", {
      name: "Article second"
    })
  ).toBeInTheDocument();
  expect(
    screen.getByText("2222")
  ).toBeInTheDocument();
  await act(async () => {
    finishFirst({
      data: { views: 1111 }
    });
  });
  expect(
    screen.queryByText("1111")
  ).not.toBeInTheDocument();
  expect(
    screen.getByText("2222")
  ).toBeInTheDocument();
});

it("releases the article text before the avatar and keeps it available after a secondary failure", () => {
  mockTrackView.mockReturnValue([jest.fn()] as unknown as ReturnType<typeof useTrackViewMutation>);
  mockTrackShare.mockReturnValue([jest.fn()] as unknown as ReturnType<typeof useTrackShareMutation>);
  mockPost.mockReturnValue({ isFetching: true, refetch: jest.fn() } as ReturnType<typeof useGetPostBySlugQuery>);
  const view = render(<BlogPage />);
  expect(screen.getByRole("status")).toHaveTextContent("Загружаем статью");
  mockPost.mockReturnValue(fulfilled(oldPost) as unknown as ReturnType<typeof useGetPostBySlugQuery>);
  mockAuthor.mockReturnValue({ isFetching: true, refetch: jest.fn() } as ReturnType<typeof useGetPostAuthorBySlugQuery>);
  view.rerender(<BlogPage />);
  expect(screen.getByText("Content first")).toBeVisible();
  expect(view.container.querySelectorAll("[data-skeleton]")).toHaveLength(3);
  mockAuthor.mockReturnValue({ error: { status: 500 } } as unknown as ReturnType<typeof useGetPostAuthorBySlugQuery>);
  view.rerender(<BlogPage />);
  expect(screen.getByText("Content first")).toBeVisible();
  expect(view.container.querySelector("[data-skeleton]")).toBeNull();
});

it("distinguishes a failed article request from a missing article and retries the current URL", () => {
  const refetch = jest.fn();
  mockTrackView.mockReturnValue([jest.fn()] as unknown as ReturnType<typeof useTrackViewMutation>);
  mockTrackShare.mockReturnValue([jest.fn()] as unknown as ReturnType<typeof useTrackShareMutation>);
  mockPost.mockReturnValue({ error: { status: 500 }, refetch } as unknown as ReturnType<typeof useGetPostBySlugQuery>);
  const view = render(<BlogPage />);
  fireEvent.click(screen.getByRole("button", { name: "Повторить" }));
  expect(refetch).toHaveBeenCalledTimes(1);
  mockPost.mockReturnValue(fulfilled({ post: null }) as unknown as ReturnType<typeof useGetPostBySlugQuery>);
  view.rerender(<BlogPage />);
  expect(screen.getByRole("alert")).toHaveTextContent("Статья не найдена");
  expect(screen.queryByRole("button", { name: "Повторить" })).toBeNull();
});
