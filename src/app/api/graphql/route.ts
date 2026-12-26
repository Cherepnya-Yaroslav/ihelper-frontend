import { isSiteDemo } from "@/shared/config/demo";
import {
  NextRequest,
  NextResponse
} from "next/server";
import { z } from "zod";
import logger from "@/lib/logger";
import { GET_POSTS } from "@/lib/queries";

const WP_GRAPHQL_URL =
  process.env.NEXT_PUBLIC_WP_GRAPHQL ||
  "http://localhost:8080/graphql";

const bodySchema = z.object({
  query: z.string().min(1).max(100000),
  variables: z
    .record(
      z.string(),
      z.unknown()
    )
    .optional(),
  operationName: z
    .string()
    .max(256)
    .optional()
});

const MAX_BODY_BYTES = 256 * 1024;

type GraphQLBody = z.infer<typeof bodySchema>;
type GraphQLResponse = {
  data?: unknown;
  errors?: unknown;
};

const POSTS_CACHE_TTL_SECONDS = Number(
  process.env.POSTS_CACHE_TTL_SECONDS || 300
);
const POSTS_CACHE_TTL_MS = Math.max(
  POSTS_CACHE_TTL_SECONDS,
  0
) * 1000;

const POSTS_CACHE_REFRESH_SECONDS = Number(
  process.env.POSTS_CACHE_REFRESH_SECONDS ||
    POSTS_CACHE_TTL_SECONDS
);
const POSTS_CACHE_REFRESH_MS = Math.max(
  POSTS_CACHE_REFRESH_SECONDS,
  0
) * 1000;
const POSTS_PREFETCH_FIRST = Number(
  process.env.POSTS_PREFETCH_FIRST || 12
);
const POSTS_PREFETCH_ON_START =
  process.env.POSTS_PREFETCH_ON_START ===
  "true";
const POSTS_PREFETCH_CATEGORY_SLUGS = (
  process.env.POSTS_PREFETCH_CATEGORY_SLUGS ||
  [
    "\u041c\u0430\u0440\u043a\u0435\u0442\u043f\u043b\u0435\u0439\u0441\u044b",
    "\u041b\u0430\u0439\u0444\u0445\u0430\u043a",
    "\u041d\u043e\u0432\u043e\u0441\u0442\u0438",
    "\u043c\u0430\u0440\u043a\u0435\u0442\u043f\u043b\u0435\u0439\u0441\u044b",
    "\u043e\u0437\u043e\u043d",
    "\u0432\u0430\u0439\u0434\u0431\u0435\u0440\u0438\u0441",
    "\u044f\u043c\u0430\u0440\u043a\u0435\u0442"
  ].join(",")
)
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

type CacheEntry = {
  expiresAt: number;
  payload: unknown;
};

const globalForPostsCache = globalThis as typeof globalThis & {
  __postsCache?: Map<string, CacheEntry>;
  __postsPrefetchTimer?: NodeJS.Timeout;
  __postsPrefetchInFlight?: Promise<void> | null;
};

const postsCache =
  globalForPostsCache.__postsCache ||
  new Map<string, CacheEntry>();
globalForPostsCache.__postsCache = postsCache;

const isPostsQuery = (
  query: string
) => query.includes("query GetPosts");

const createCacheKey = (
  body: GraphQLBody
) =>
  JSON.stringify({
    query: body.query,
    variables: body.variables || null
  });

const setCacheEntry = (
  cacheKey: string,
  payload: unknown
) => {
  postsCache.set(cacheKey, {
    expiresAt: Date.now() + POSTS_CACHE_TTL_MS,
    payload
  });
};

const fetchGraphQLPayload = async (
  body: GraphQLBody
): Promise<unknown | null> => {
  try {
    const response = await fetch(
      WP_GRAPHQL_URL,
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/json"
        },
        body: JSON.stringify(body)
      }
    );

    const contentType =
      response.headers.get(
        "content-type"
      ) || "";
    const text = await response.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      logger.error(
        {
          status: response.status,
          contentType,
          bodySample: text.slice(0, 300)
        },
        "GraphQL Proxy Non-JSON response"
      );
      return null;
    }

    if (!response.ok) {
      logger.error(
        { status: response.status },
        "GraphQL upstream error"
      );
      return null;
    }

    const errors = (data as GraphQLResponse)?.errors;
    if (errors) {
      logger.error(
        { errors },
        "GraphQL upstream returned errors"
      );
      return null;
    }

    return data;
  } catch (error) {
    logger.error(
      error,
      "GraphQL upstream request failed"
    );
    return null;
  }
};

const refreshPostsCache = async (
  query: string,
  variables?: GraphQLBody["variables"]
) => {
  if (POSTS_CACHE_TTL_MS <= 0) return null;
  const body: GraphQLBody = {
    query,
    variables
  };
  const cacheKey = createCacheKey(body);
  const payload = await fetchGraphQLPayload(body);
  if (!payload) return null;
  setCacheEntry(cacheKey, payload);
  return payload;
};

const prefetchPostsCache = async () => {
  if (POSTS_CACHE_TTL_MS <= 0) return;
  if (globalForPostsCache.__postsPrefetchInFlight) {
    await globalForPostsCache.__postsPrefetchInFlight;
    return;
  }

  const task = (async () => {
    const slugs = [
      undefined,
      ...POSTS_PREFETCH_CATEGORY_SLUGS
    ];
    for (const categorySlug of slugs) {
      const variables: Record<string, unknown> = {
        first: POSTS_PREFETCH_FIRST
      };
      if (categorySlug) {
        variables.categorySlug = categorySlug;
      }
      await refreshPostsCache(
        GET_POSTS,
        variables
      );
    }
  })();

  globalForPostsCache.__postsPrefetchInFlight = task;
  try {
    await task;
  } finally {
    globalForPostsCache.__postsPrefetchInFlight = null;
  }
};

const ensurePrefetchLoop = () => {
  if (
    POSTS_CACHE_REFRESH_MS <= 0 ||
    POSTS_CACHE_TTL_MS <= 0
  ) {
    return;
  }
  if (!globalForPostsCache.__postsPrefetchTimer) {
    globalForPostsCache.__postsPrefetchTimer = setInterval(() => {
      void prefetchPostsCache();
    }, POSTS_CACHE_REFRESH_MS);
    if (POSTS_PREFETCH_ON_START) {
      void prefetchPostsCache();
    }
  }
};

if (!isSiteDemo) ensurePrefetchLoop();

export async function POST(
  request: NextRequest
) {
  try {
    const contentLength = Number(
      request.headers.get(
        "content-length"
      ) || 0
    );
    if (contentLength > MAX_BODY_BYTES) {
      return NextResponse.json(
        {
          error: "Payload too large"
        },
        { status: 413 }
      );
    }

    const body = bodySchema.parse(
      await request.json()
    );

    if (isSiteDemo) {
      const { readArchive } = await import("@/shared/server/news-archive");
      const data = readArchive(body.query, body.variables);
      return data
        ? NextResponse.json({ data })
        : NextResponse.json({ errors: [{ message: "Запрос недоступен в демоверсии." }] }, { status: 400 });
    }

    const shouldCachePosts =
      POSTS_CACHE_TTL_MS > 0 &&
      isPostsQuery(body.query);
    let cacheKey: string | null = null;

    if (shouldCachePosts) {
      cacheKey = createCacheKey(body);
      const cached = postsCache.get(cacheKey);
      if (cached) {
        const isFresh =
          cached.expiresAt > Date.now();
        return NextResponse.json(
          cached.payload,
          {
            status: 200,
            headers: {
              "x-cache": isFresh ? "HIT" : "STALE"
            }
          }
        );
      }
      const payload = await fetchGraphQLPayload(body);
      if (!payload) {
        return NextResponse.json(
          { error: "Posts cache not ready" },
          {
            status: 503,
            headers: {
              "x-cache": "MISS"
            }
          }
        );
      }
      if (cacheKey) {
        setCacheEntry(cacheKey, payload);
      }
      return NextResponse.json(payload, {
        status: 200,
        headers: {
          "x-cache": "MISS"
        }
      });
    }
    logger.info(
      { hasVariables: !!body.variables },
      "GraphQL Proxy Request:"
    );

    const response = await fetch(
      WP_GRAPHQL_URL,
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/json"
        },
        body: JSON.stringify(body)
      }
    );

    const contentType =
      response.headers.get(
        "content-type"
      ) || "";
    const text = await response.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      logger.error(
        {
          status: response.status,
          contentType,
          bodySample: text.slice(0, 300)
        },
        "GraphQL Proxy Non-JSON response"
      );
      return NextResponse.json(
        {
          error:
            "Upstream returned non-JSON",
          status: response.status
        },
        { status: 502 }
      );
    }

    if (
      shouldCachePosts &&
      cacheKey &&
      response.ok
    ) {
      setCacheEntry(cacheKey, data);
    }

    logger.info(
      { ok: response.ok },
      "GraphQL Proxy Response:"
    );

    return NextResponse.json(data, {
      status: response.ok
        ? 200
        : response.status
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Bad request" },
        { status: 400 }
      );
    }
    logger.error(
      error,
      "GraphQL proxy error:"
    );
    return NextResponse.json(
      {
        error:
          "Failed to fetch from WordPress"
      },
      { status: 500 }
    );
  }
}
