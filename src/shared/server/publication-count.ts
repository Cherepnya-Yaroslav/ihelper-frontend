import "server-only";

const COUNT_QUERY = `
  query PublicationCount($categorySlug: String, $categoryIds: [ID!], $after: String) {
    posts(first: 100, after: $after, where: {
      orderby: { field: DATE, order: DESC }
      categoryName: $categorySlug
      categoryIn: $categoryIds
    }) {
      pageInfo { hasNextPage endCursor }
      nodes { id }
    }
  }
`;
export interface PublicationSelection {
  categorySlug?: string;
  categoryIds?: string[];
}
interface CountPage {
  errors?: unknown;
  data?: {
    posts?: {
      nodes?: { id: string }[];
      pageInfo?: {
        hasNextPage?: boolean;
        endCursor?: string | null;
      };
    };
  };
}

/** Count matching published IDs with the same WordPress conditions as the cards.
 * Walking the connection avoids requiring a separate WordPress schema extension. */
export function createPublicationCountStore({
  endpoint,
  fetcher = fetch,
  now = Date.now
}: {
  endpoint: string;
  fetcher?: typeof fetch;
  now?: () => number;
}) {
  const cache = new Map<
    string,
    { total: number; expiresAt: number }
  >();
  const inFlight = new Map<
    string,
    Promise<number>
  >();
  async function count(
    selection: PublicationSelection
  ): Promise<number> {
    const ids = new Set<string>();
    const cursors = new Set<string>();
    let after: string | undefined;
    const signal =
      AbortSignal.timeout(20000);
    for (
      let page = 0;
      page < 500;
      page++
    ) {
      const response = await fetcher(
        endpoint,
        {
          method: "POST",
          cache: "no-store",
          signal,
          headers: {
            "Content-Type":
              "application/json"
          },
          body: JSON.stringify({
            query: COUNT_QUERY,
            variables: {
              ...selection,
              after
            }
          })
        }
      );
      if (!response.ok)
        throw new Error(
          "Publication count unavailable"
        );
      const payload =
        (await response.json()) as CountPage;
      const connection =
        payload.data?.posts;
      if (
        payload.errors ||
        !connection?.nodes ||
        !connection.pageInfo
      )
        throw new Error(
          "Incomplete publication count"
        );
      for (const node of connection.nodes) {
        if (!node.id)
          throw new Error(
            "Invalid publication ID"
          );
        ids.add(node.id);
      }
      if (
        connection.pageInfo
          .hasNextPage === false
      )
        return ids.size;
      const cursor =
        connection.pageInfo.endCursor;
      if (
        !connection.nodes.length ||
        !cursor ||
        cursors.has(cursor)
      )
        throw new Error(
          "Publication count pagination stalled"
        );
      cursors.add(cursor);
      after = cursor;
    }
    throw new Error(
      "Publication count pagination limit exceeded"
    );
  }
  return {
    get(
      selection: PublicationSelection
    ): Promise<number> {
      const normalized = {
        categorySlug:
          selection.categorySlug ||
          undefined,
        categoryIds: selection
          .categoryIds?.length
          ? [
              ...new Set(
                selection.categoryIds
              )
            ].sort()
          : undefined
      };
      const key =
        JSON.stringify(normalized);
      const cached = cache.get(key);
      if (
        cached &&
        cached.expiresAt > now()
      )
        return Promise.resolve(
          cached.total
        );
      const pending = inFlight.get(key);
      if (pending) return pending;
      const request = count(normalized)
        .then((total) => {
          if (cache.size >= 100)
            cache.delete(
              cache.keys().next().value!
            );
          cache.set(key, {
            total,
            expiresAt: now() + 300000
          });
          return total;
        })
        .finally(() =>
          inFlight.delete(key)
        );
      inFlight.set(key, request);
      return request;
    }
  };
}
