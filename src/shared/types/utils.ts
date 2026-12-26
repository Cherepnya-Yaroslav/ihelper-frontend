export type PropsWithClassName<
  T extends object = object
> = T & {
  className?: string;
};

export interface Post {
  id: string;
  databaseId?: number;
  title: string;
  slug: string;
  date: string;
  excerpt: string;
  viewsCount?: number;
  readingTimeMinutes?: number;
  shareTotal?: number;
  shareByChannel?: string[];
  tags?: {
    nodes: {
      name: string;
      slug: string;
    }[];
  };
  featuredImage: {
    node: {
      sourceUrl: string | null;
    };
  };
  author?: {
    node?: {
      id?: string;
      name?: string;
      firstName?: string;
      lastName?: string;
      avatar?: {
        url?: string | null;
      };
    };
  };
  categories: {
    nodes: {
      name: string;
      slug: string;
    }[];
  };
}

export interface PostsQueryResponse {
  posts: {
    pageInfo?: {
      hasNextPage?: boolean;
      endCursor?: string | null;
    };
    nodes: Post[];
  };
}

export interface PostBySlug {
  id: string;
  title: string;
  content: string;
  date: string;
  slug: string;
  featuredImage: {
    node: {
      sourceUrl: string | null;
    };
  };
  author: {
    node: {
      name: string;
    };
  };
  categories: {
    nodes: {
      name: string;
      slug: string;
    }[];
  };
}

export interface PostBySlugResponse {
  post: PostBySlug;
}

export interface PostMetrics {
  databaseId: number;
  title: string;
  viewsCount: number;
  readingTimeMinutes: number;
  shareTotal: number;
  shareByChannel: string[];
  tags: {
    nodes: {
      name: string;
      slug: string;
    }[];
  };
  categories: {
    nodes: {
      name: string;
      slug: string;
    }[];
  };
  author: {
    node: {
      name: string;
    };
  };
}

export interface PostWithMetrics extends Post {
  metrics?: PostMetrics;
}
