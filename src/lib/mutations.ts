// GraphQL мутации для создания и обновления постов
// Требует настройки аутентификации в WordPress

export const CREATE_POST = `
  mutation CreatePost($input: CreatePostInput!) {
    createPost(input: $input) {
      post {
        id
        title
        slug
        content
        status
        date
        featuredImage {
          node {
            sourceUrl
          }
        }
        categories {
          nodes {
            name
            slug
          }
        }
      }
    }
  }
`;

export const UPDATE_POST = `
  mutation UpdatePost($id: ID!, $input: UpdatePostInput!) {
    updatePost(id: $id, input: $input) {
      post {
        id
        title
        slug
        content
        status
        date
        featuredImage {
          node {
            sourceUrl
          }
        }
        categories {
          nodes {
            name
            slug
          }
        }
      }
    }
  }
`;

export const DELETE_POST = `
  mutation DeletePost($id: ID!) {
    deletePost(id: $id) {
      deletedId
    }
  }
`;

export const TRACK_VIEW = `
  mutation TrackView($id: Int!) {
    trackView(input: { postId: $id }) {
      views
    }
  }
`;

export const TRACK_SHARE = `
  mutation Share($id: Int!, $ch: String!) {
    trackShare(input: { postId: $id, channel: $ch }) {
      total
      channelCount
    }
  }
`;

export const SUBSCRIBE_NEWSLETTER = `
  mutation SubscribeNewsletter($email: String!, $first: String, $last: String) {
    subscribeNewsletter(input: { email: $email, firstName: $first, lastName: $last }) {
      success
      message
    }
  }
`;

// Типы для мутаций
export interface CreatePostInput {
  title: string;
  content: string;
  status?: 'PUBLISH' | 'DRAFT' | 'PRIVATE';
  featuredImageId?: string;
  categories?: string[];
}

export interface UpdatePostInput {
  title?: string;
  content?: string;
  status?: 'PUBLISH' | 'DRAFT' | 'PRIVATE';
  featuredImageId?: string;
  categories?: string[];
}

export interface TrackViewResponse {
  data: {
    trackView: {
      views: number;
    };
  };
} 

export interface TRACK_SHARE{
  data: {
    trackShare: {
      total: number;
      channelCount: number;
    };
  };
}

export interface SubscribeNewsletterVariables {
  email: string; 
  first?: string;
  last?: string; 
}
