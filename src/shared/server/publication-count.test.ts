jest.mock("server-only", () => ({}), {
  virtual: true
});
import { createPublicationCountStore } from "./publication-count";

const page = (
  ids: string[],
  hasNextPage = false,
  endCursor: string | null = null
) => ({
  ok: true,
  json: async () => ({
    data: {
      posts: {
        nodes: ids.map((id) => ({
          id
        })),
        pageInfo: {
          hasNextPage,
          endCursor
        }
      }
    }
  })
});
const create = (
  fetcher: jest.Mock,
  now = () => 0
) =>
  createPublicationCountStore({
    endpoint:
      "http://wordpress.test/graphql",
    fetcher,
    now
  });

it("counts the entire filtered connection beyond the first page without duplicate IDs or article bodies", async () => {
  const fetcher = jest
    .fn()
    .mockResolvedValueOnce(
      page(
        Array.from(
          { length: 100 },
          (_, i) => String(i)
        ),
        true,
        "next"
      )
    )
    .mockResolvedValueOnce(
      page(["99", "100", "101"])
    );
  expect(
    await create(fetcher).get({
      categorySlug: "marketplaces+news",
      categoryIds: ["2", "4"]
    })
  ).toBe(102);
  const first = JSON.parse(
    fetcher.mock.calls[0][1].body
  );
  expect(first.variables).toEqual({
    categorySlug: "marketplaces+news",
    categoryIds: ["2", "4"]
  });
  expect(first.query).not.toContain(
    "excerpt"
  );
  expect(
    JSON.parse(
      fetcher.mock.calls[1][1].body
    ).variables.after
  ).toBe("next");
});
it("shares simultaneous requests and caches totals by filter combination independently of display pagination", async () => {
  let clock = 0;
  const fetcher = jest
    .fn()
    .mockResolvedValue(
      page(["1", "2"])
    );
  const store = create(
    fetcher,
    () => clock
  );
  expect(
    await Promise.all([
      store.get({
        categoryIds: ["4", "2"]
      }),
      store.get({
        categoryIds: ["2", "4", "2"]
      })
    ])
  ).toEqual([2, 2]);
  expect(fetcher).toHaveBeenCalledTimes(
    1
  );
  await store.get({
    categoryIds: ["2", "4"]
  });
  expect(fetcher).toHaveBeenCalledTimes(
    1
  );
  await store.get({
    categorySlug: "news",
    categoryIds: ["2", "4"]
  });
  expect(fetcher).toHaveBeenCalledTimes(
    2
  );
  clock = 300001;
  await store.get({
    categoryIds: ["2", "4"]
  });
  expect(fetcher).toHaveBeenCalledTimes(
    3
  );
});
it("does not report a partial total after an upstream error and retries the next request", async () => {
  const fetcher = jest
    .fn()
    .mockResolvedValueOnce(
      page(["1"], true, "next")
    )
    .mockResolvedValueOnce({
      ok: false
    })
    .mockResolvedValueOnce(page([]));
  const store = create(fetcher);
  await expect(
    store.get({})
  ).rejects.toThrow("unavailable");
  expect(await store.get({})).toBe(0);
  expect(fetcher).toHaveBeenCalledTimes(
    3
  );
});
it.each([
  {
    ok: true,
    json: async () => ({
      errors: [
        { message: "Schema error" }
      ]
    })
  },
  {
    ok: true,
    json: async () => ({
      data: { posts: { nodes: [] } }
    })
  },
  page(["1"], true, "repeated")
])(
  "rejects incomplete or stalled pagination instead of publishing a misleading number",
  async (response) => {
    const fetcher = jest
      .fn()
      .mockResolvedValue(response);
    await expect(
      create(fetcher).get({})
    ).rejects.toThrow();
  }
);
