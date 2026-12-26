import {
  act,
  renderHook
} from "@testing-library/react";
import { usePublicationPages } from "@/widgets/infohub/ui/use-publication-pages";
import { useGetPostsQuery } from "@/lib/api";
import type { Post } from "@/shared/types/utils";
jest.mock("@/lib/api", () => ({
  useGetPostsQuery: jest.fn()
}));
const mockPosts = jest.mocked(
  useGetPostsQuery
);
const refetch = jest.fn();
const post = (id: number) =>
  ({
    id: String(id),
    date: `2026-12-${20 - id}`,
    title: `Publication ${id}`
  }) as Post;
function response(
  ids: number[],
  hasNextPage: boolean,
  endCursor: string | null
) {
  return {
    currentData: {
      posts: {
        nodes: ids.map(post),
        pageInfo: {
          hasNextPage,
          endCursor
        }
      }
    },
    isFetching: false,
    refetch
  };
}
const options = {
  filterKey: "all",
  skip: false
};
it("requests pages of six in source order, deduplicates IDs, and keeps the final short page", () => {
  mockPosts.mockImplementation(
    ({ after }) =>
      ({
        ...(!after
          ? response(
              [1, 2, 3, 4, 5, 6],
              true,
              "c6"
            )
          : after === "c6"
            ? response(
                [6, 7, 8, 9, 10, 11],
                true,
                "c11"
              )
            : response(
                [12],
                false,
                "c12"
              ))
      }) as ReturnType<
        typeof useGetPostsQuery
      >
  );
  const { result } = renderHook(() =>
    usePublicationPages(options)
  );
  expect(
    result.current.posts.map(
      (p) => p.id
    )
  ).toEqual(["1", "2", "3", "4", "5", "6"]);
  act(() => result.current.loadMore());
  expect(
    result.current.posts.map(
      (p) => p.id
    )
  ).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"]);
  act(() => result.current.loadMore());
  expect(
    result.current.posts.map(
      (p) => p.id
    )
  ).toEqual([
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "10",
    "11",
    "12"
  ]);
  expect(
    result.current.hasNextPage
  ).toBe(false);
  expect(
    mockPosts
  ).toHaveBeenLastCalledWith(
    expect.objectContaining({
      first: 6,
      after: "c11"
    }),
    { skip: false }
  );
});
it("retains cards while fetching and after a failed next page, then retries the same cursor", () => {
  mockPosts.mockReturnValue(
    response(
      [1, 2, 3],
      true,
      "c3"
    ) as ReturnType<
      typeof useGetPostsQuery
    >
  );
  const { result, rerender } =
    renderHook(() =>
      usePublicationPages(options)
    );
  mockPosts.mockReturnValue({
    isFetching: true,
    isLoading: true,
    refetch
  } as ReturnType<
    typeof useGetPostsQuery
  >);
  act(() => result.current.loadMore());
  expect(
    result.current.posts.map(
      (p) => p.id
    )
  ).toEqual(["1", "2", "3"]);
  expect(result.current.loading).toBe(false);
  expect(result.current.loadingMore).toBe(true);
  expect(
    result.current.hasNextPage
  ).toBe(true);
  mockPosts.mockReturnValue({
    error: { status: 500 },
    isFetching: false,
    refetch
  } as ReturnType<
    typeof useGetPostsQuery
  >);
  rerender();
  expect(result.current.loadingMore).toBe(false);
  expect(
    result.current.posts
  ).toHaveLength(3);
  expect(
    result.current.error
  ).toBeUndefined();
  expect(result.current.moreError).toBe(
    true
  );
  act(() => result.current.loadMore());
  expect(refetch).toHaveBeenCalledTimes(
    1
  );
  expect(
    mockPosts
  ).toHaveBeenLastCalledWith(
    expect.objectContaining({
      after: "c3"
    }),
    { skip: false }
  );
  mockPosts.mockReturnValue(
    response(
      [4, 5, 6],
      true,
      "c6"
    ) as ReturnType<
      typeof useGetPostsQuery
    >
  );
  rerender();
  expect(
    result.current.posts
  ).toHaveLength(6);
  expect(result.current.moreError).toBe(
    false
  );
});
it("returns to the first three on filter changes and browser Back without mixing articles", () => {
  mockPosts.mockImplementation(
    ({ after, categorySlug }) =>
      (categorySlug === "news"
        ? response(
            [10, 11, 12],
            false,
            "n12"
          )
        : !after
          ? response(
              [1, 2, 3],
              true,
              "c3"
            )
          : response(
              [4, 5, 6],
              true,
              "c6"
            )) as ReturnType<
        typeof useGetPostsQuery
      >
  );
  const { result, rerender } =
    renderHook(
      (props: {
        filterKey: string;
        categorySlug?: string;
      }) =>
        usePublicationPages({
          ...props,
          skip: false
        }),
      {
        initialProps: {
          filterKey: "all"
        } as { filterKey: string; categorySlug?: string }
      }
    );
  act(() => result.current.loadMore());
  expect(
    result.current.posts
  ).toHaveLength(6);
  rerender({
    filterKey: "news",
    categorySlug: "news"
  });
  expect(
    result.current.posts.map(
      (p) => p.id
    )
  ).toEqual(["10", "11", "12"]);
  expect(
    mockPosts
  ).toHaveBeenLastCalledWith(
    {
      first: 6,
      categorySlug: "news",
      categoryIds: undefined
    },
    { skip: false }
  );
  rerender({ filterKey: "all" });
  expect(
    result.current.posts.map(
      (p) => p.id
    )
  ).toEqual(["1", "2", "3"]);
});
it("continues past one hundred posts without increasing WordPress page size", () => {
  mockPosts.mockImplementation(
    ({ after }) => {
      const start = Number(after || 0);
      const ids = Array.from(
        {
          length: Math.min(
            3,
            107 - start
          )
        },
        (_, i) => start + i + 1
      );
      return response(
        ids,
        start + 3 < 107,
        String(start + ids.length)
      ) as ReturnType<
        typeof useGetPostsQuery
      >;
    }
  );
  const { result } = renderHook(() =>
    usePublicationPages(options)
  );
  for (
    let i = 0;
    result.current.hasNextPage &&
    i < 40;
    i++
  )
    act(() =>
      result.current.loadMore()
    );
  expect(
    result.current.posts
  ).toHaveLength(107);
  expect(
    new Set(
      result.current.posts.map(
        (p) => p.id
      )
    ).size
  ).toBe(107);
  expect(
    result.current.hasNextPage
  ).toBe(false);
  expect(
    mockPosts.mock.calls.every(
      ([arg]) => arg.first === 6
    )
  ).toBe(true);
});
