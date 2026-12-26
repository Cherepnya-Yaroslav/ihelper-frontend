import {
  createApi,
  fetchBaseQuery
} from "@reduxjs/toolkit/query/react";
import {
  GET_POSTS,
  GET_POST_BY_SLUG,
  GET_POST_AUTHOR_AVATAR_BY_SLUG,
  GET_POST_METRICS,
  GET_CATEGORIES
} from "@/lib/queries";
import type { InfohubCategory } from "@/widgets/infohub/config/filters";

import {
  SUBSCRIBE_NEWSLETTER,
  TRACK_SHARE,
  TRACK_VIEW
} from "@/lib/mutations";
import {
  PostBySlugResponse,
  PostMetrics,
  PostsQueryResponse
} from "@/shared/types/utils";
const WP_GRAPHQL = "/api/graphql";

type GraphQLResponse<T> = {
  data?: T;
  errors?: unknown;
};

const requireData = <T>(
  response: GraphQLResponse<T>
): T => {
  if (response.errors) {
    throw new Error(
      `GraphQL errors: ${JSON.stringify(response.errors)}`
    );
  }
  if (!response.data) {
    throw new Error(
      "GraphQL response is empty"
    );
  }
  return response.data;
};

type PostAuthorAvatarResponse = {
  post: {
    databaseId?: number;
    author?: {
      node?: {
        databaseId?: number;
        name?: string;
        avatar?: {
          url?: string | null;
        };
      };
    };
  };
};

export const wpApi = createApi({
  reducerPath: "wpApi",
  baseQuery: fetchBaseQuery({
    baseUrl: WP_GRAPHQL,
    timeout: 30000,
    prepareHeaders: (headers) => {
      headers.set(
        "Content-Type",
        "application/json"
      );
      return headers;
    }
  }),
  keepUnusedDataFor: 300,
  endpoints: (builder) => ({
    getCategories: builder.query<
      {
        categories: {
          nodes: InfohubCategory[];
        };
      },
      void
    >({
      query: () => ({
        url: "",
        method: "POST",
        body: { query: GET_CATEGORIES }
      }),
      transformResponse: (
        response: GraphQLResponse<{
          categories: {
            nodes: InfohubCategory[];
          };
        }>
      ) => requireData(response)
    }),
    getPosts: builder.query({
      query: ({
        first,
        categorySlug,
        categoryIds,
        after
      }) => ({
        url: "",
        method: "POST",
        body: {
          query: GET_POSTS,
          variables: {
            first,
            categorySlug,
            categoryIds,
            after
          }
        }
      }),

      transformResponse: (
        response: GraphQLResponse<PostsQueryResponse>
      ) => requireData(response)
    }),
    getPostBySlug: builder.query({
      query: (slug) => ({
        url: "",
        method: "POST",
        body: {
          query: GET_POST_BY_SLUG,
          variables: {
            slug: decodeURIComponent(
              slug
            )
          }
        }
      }),

      transformResponse: (
        response: GraphQLResponse<PostBySlugResponse>
      ) => requireData(response)
    }),
    getPostMetrics: builder.query({
      query: (input) => {
        const id = input.id;
        return {
          url: "",
          method: "POST",
          body: {
            query: GET_POST_METRICS,
            variables: { id }
          }
        };
      },
      transformResponse: (
        response: GraphQLResponse<{
          post: PostMetrics;
        }>
      ) => requireData(response).post
    }),
    getPostAuthorBySlug: builder.query({
      query: (slug) => ({
        url: "",
        method: "POST",
        body: {
          query:
            GET_POST_AUTHOR_AVATAR_BY_SLUG,
          variables: { slug }
        }
      }),

      transformResponse: (
        response: GraphQLResponse<PostAuthorAvatarResponse>
      ) =>
        requireData(response)
          .post /* заменить на return response.data.post.author.node; */
    }),
    trackView: builder.mutation<
      { views: number },
      { id: number }
    >({
      query: (variables) => ({
        url: "",
        method: "POST",
        body: {
          query: TRACK_VIEW,
          variables: variables
        }
      }),
      transformResponse: (
        response: GraphQLResponse<{
          trackView: { views: number };
        }>
      ) =>
        requireData(response).trackView
    }),
    trackShare: builder.mutation<
      {
        total: number;
        channelCount: number;
      },
      { id: number; ch: string }
    >({
      query: ({ id, ch }) => ({
        url: "",
        method: "POST",
        body: {
          query: TRACK_SHARE,
          variables: { id, ch }
        }
      }),
      transformResponse: (
        response: GraphQLResponse<{
          trackShare: {
            total: number;
            channelCount: number;
          };
        }>
      ) =>
        requireData(response).trackShare
    }),
    subscribeNewsletter:
      builder.mutation<
        {
          success: boolean;
          message?: string;
        },
        Record<string, unknown>
      >({
        query: (variables) => ({
          url: "",
          method: "POST",
          body: {
            query: SUBSCRIBE_NEWSLETTER,
            variables: variables
          }
        }),
        transformResponse: (
          response: GraphQLResponse<{
            subscribeNewsletter: {
              success: boolean;
              message?: string;
            };
          }>
        ) =>
          requireData(response)
            .subscribeNewsletter
      })
  })
});

export const {
  useGetCategoriesQuery,
  useGetPostsQuery,
  useGetPostBySlugQuery,
  useGetPostMetricsQuery,
  useGetPostAuthorBySlugQuery,
  useTrackViewMutation,
  useTrackShareMutation,
  useSubscribeNewsletterMutation
} = wpApi;
