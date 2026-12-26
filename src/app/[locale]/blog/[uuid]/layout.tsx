import { isSiteDemo } from "@/shared/config/demo";
import { ReactNode } from "react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { GET_POST_BY_SLUG } from "@/lib/queries";
import {
  buildSharePath,
  decodeBase64Url,
  decodeSlug,
  fromReadableSlug,
  toReadableSlug
} from "@/shared/utils/slug";

type PostResponse = {
  post?: {
    title?: string;
    excerpt?: string;
    content?: string;
    slug?: string;
    featuredImage?: {
      node?: {
        sourceUrl?: string;
        mediaItemUrl?: string;
      };
    };
  };
};

const SITE_NAME = "IHelper";
const FALLBACK_DESCRIPTION =
  "Latest updates and news from IHelper.";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function stripHtml(value?: string) {
  if (!value) return "";
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(value: string, limit = 180) {
  if (value.length <= limit) return value;
  return `${value.slice(0, limit).trimEnd()}...`;
}

function extractFirstImage(
  html?: string
): string | undefined {
  if (!html) return undefined;
  const match = html.match(
    /<img[^>]+src=["']([^"']+)["']/i
  );
  return match?.[1];
}

async function getBaseUrl() {
  const headerList = await headers();
  const normalizeHost = (value: string | null) =>
    value?.split(",")[0]?.trim() || null;
  const forwardedHost = normalizeHost(
    headerList.get("x-forwarded-host")
  );
  const directHost = normalizeHost(
    headerList.get("host")
  );
  const isIpHost = (value: string | null) => {
    if (!value) return false;
    const hostOnly = value
      .replace(/^\[|\]$/g, "")
      .split(":")[0];
    return (
      /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostOnly) ||
      (/^[0-9a-f:]+$/i.test(hostOnly) &&
        hostOnly.includes(":"))
    );
  };

  // Some proxies can pass client IP in x-forwarded-host.
  // Never build internal API endpoint URLs from that value.
  const host = !isIpHost(forwardedHost)
    ? forwardedHost
    : !isIpHost(directHost)
      ? directHost
      : null;
  if (!host) return null;

  const protocol =
    headerList.get("x-forwarded-proto") ||
    "https";
  return `${protocol}://${host}`;
}

async function fetchPostViaApi(
  endpoint: string,
  slug: string
) {
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        query: GET_POST_BY_SLUG,
        variables: { slug: decodeSlug(slug) }
      }),
      cache: "no-store"
    });
    if (!res.ok) {
      throw new Error(
        `API /api/graphql failed: ${res.status} ${res.statusText}`
      );
    }
    const json = await res.json();
    if (json.errors) {
      throw new Error(
        `GraphQL errors: ${JSON.stringify(json.errors)}`
      );
    }
    return (json.data as PostResponse).post;
  } catch (error) {
    console.error(
      "Failed to load post metadata via /api/graphql:",
      error
    );
    return null;
  }
}

async function fetchPostFromEndpoint(
  endpoint: string,
  slug: string
) {
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        query: GET_POST_BY_SLUG,
        variables: { slug: decodeSlug(slug) }
      }),
      cache: "no-store"
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (json.errors) return null;
    return (json.data as PostResponse).post;
  } catch (error) {
    console.error(
      { endpoint },
      "Failed to load post metadata via direct endpoint:",
      error
    );
    return null;
  }
}

async function fetchSlugsFromEndpoint(
  endpoint: string,
  first = 50
) {
  const query = `
    query GetSlugs($first: Int!) {
      posts(first: $first, where: { orderby: { field: DATE, order: DESC } }) {
        nodes {
          slug
        }
      }
    }
  `;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        query,
        variables: { first }
      }),
      cache: "no-store"
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (json.errors) return [];
    return (
      (json.data?.posts?.nodes as Array<{ slug: string }>) ||
      []
    );
  } catch (error) {
    console.error(
      { endpoint },
      "Failed to fetch slug list:",
      error
    );
    return [];
  }
}

export async function generateMetadata({
  params,
  searchParams
}: {
  params: Promise<{ locale: string; uuid: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { locale, uuid } = await params;
  const query = await searchParams;
  const searchSlug = query?.slug;
  const slugFromSearch = Array.isArray(searchSlug)
    ? searchSlug[0]
    : searchSlug;
  const origParam = query?.orig;
  const origDecoded =
    typeof origParam === "string" && origParam
      ? decodeBase64Url(origParam)
      : "";

  const primarySlug = decodeSlug(slugFromSearch || uuid);
  const candidates: string[] = [];
  if (origDecoded) {
    candidates.push(origDecoded);
  }
  candidates.push(primarySlug);
  const targetForRestore =
    origDecoded || primarySlug;
  if (!/[\u0400-\u04FF]/i.test(targetForRestore)) {
    const restored = fromReadableSlug(
      targetForRestore
    );
    if (restored !== targetForRestore) {
      candidates.push(restored);
    }
  }

  const baseUrl = await getBaseUrl();
  const endpoints: string[] = [];
  if (!isSiteDemo && process.env.NEXT_PUBLIC_WP_GRAPHQL) {
    endpoints.push(
      process.env.NEXT_PUBLIC_WP_GRAPHQL
    );
  }
  const siteUrl =
    baseUrl ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000";
  if (!isSiteDemo) endpoints.push(new URL("/api/graphql", siteUrl).toString());

  let post: PostResponse["post"] | null =
    null;
  let usedSlug = primarySlug;
  if (isSiteDemo) {
    const { archivedArticle } = await import("@/shared/server/news-archive");
    post = archivedArticle(origDecoded || primarySlug);
  }
  for (const candidate of candidates) {
    for (const endpoint of endpoints) {
      const fetched =
        endpoint.includes("/api/graphql")
          ? await fetchPostViaApi(
            endpoint,
            candidate
          )
          : await fetchPostFromEndpoint(
            endpoint,
            candidate
          );
      if (fetched) {
        post = fetched;
        usedSlug = candidate;
        break;
      }
    }
    if (post) {
      break;
    }
  }
  if (!post) {
    // fallback: попробовать сопоставить по транслитерированному slug
    for (const endpoint of endpoints) {
      const slugs = await fetchSlugsFromEndpoint(
        endpoint
      );
      const matched = slugs.find((item) => {
        const readable =
          item.slug && toReadableSlug(item.slug);
        return readable === primarySlug;
      });
      if (matched?.slug) {
        const fetched =
          endpoint.includes("/api/graphql")
            ? await fetchPostViaApi(
              endpoint,
              matched.slug
            )
            : await fetchPostFromEndpoint(
              endpoint,
              matched.slug
            );
        if (fetched) {
          post = fetched;
          usedSlug = matched.slug;
          break;
        }
      }
    }
  }

  const sharePath = buildSharePath(
    post?.slug || usedSlug,
    locale
  );

  const canonical =
    baseUrl &&
    new URL(
      sharePath.path,
      baseUrl
    ).toString();

  const rawDescription =
    post?.excerpt ||
    post?.content ||
    FALLBACK_DESCRIPTION;
  const description = truncate(
    stripHtml(rawDescription) ||
    FALLBACK_DESCRIPTION
  );

  const postTitle =
    stripHtml(post?.title) || SITE_NAME;
  const pageTitle =
    postTitle === SITE_NAME
      ? SITE_NAME
      : `${postTitle} | ${SITE_NAME}`;

  const contentImage =
    extractFirstImage(post?.content);
  const imageUrl =
    post?.featuredImage?.node?.sourceUrl ||
    post?.featuredImage?.node
      ?.mediaItemUrl ||
    contentImage ||
    (baseUrl
      ? new URL(
        "/img/blog-post-thumbnail-1.png",
        baseUrl
      ).toString()
      : undefined);

  return {
    title: { absolute: pageTitle },
    description,
    alternates: canonical
      ? { canonical }
      : undefined,
    openGraph: {
      title: postTitle,
      description,
      url: canonical || undefined,
      siteName: SITE_NAME,
      locale,
      type: "article",
      images: imageUrl
        ? [
          {
            url: imageUrl
          }
        ]
        : undefined
    },
    twitter: {
      card: "summary_large_image",
      title: postTitle,
      description,
      images: imageUrl ? [imageUrl] : undefined
    }
  };
}

export default function BlogPostLayout({
  children
}: {
  children: ReactNode;
}) {
  return children;
}
