export const GET_POSTS = `
  query GetPosts($first: Int!, $categorySlug: String, $categoryIds: [ID!], $after: String) {
    posts(
      first: $first
      after: $after
      where: {
        orderby: { field: DATE, order: DESC }
        categoryName: $categorySlug
        categoryIn: $categoryIds
      }
    ) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        databaseId
        title
        slug
        date
        excerpt
        viewsCount
        readingTimeMinutes
        shareTotal
        shareByChannel
        tags {
          nodes {
            name
            slug
          }
        }
        featuredImage {
          node {
            sourceUrl
            mediaItemUrl
          }
        }
        author {
          node {
            id
            name
            firstName
            lastName
            avatar(size: 96) {
              url
            }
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

export const GET_POST_BY_SLUG = `
  query GetPost($slug: ID!) {
    post(id: $slug, idType: SLUG) {
      id
      title
      content
      date
      slug
      excerpt
      featuredImage {
        node {
          sourceUrl
          mediaItemUrl
        }
      }
      author {
        node {
          id
          name
          firstName
          lastName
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
`;

export const GET_POST_METRICS = `
  query PostMetrics($id: ID!) {
    post(id: $id, idType: DATABASE_ID) {
      databaseId
      title
      viewsCount
      readingTimeMinutes
      shareTotal
      shareByChannel
      tags {
        nodes {
          name
          slug
        }
      }
      categories {
        nodes {
          name
          slug
        }
      }
      author {
        node {
          name
        }
      }
    }
  }
`;

export const GET_AUTHORS = `
  query GetAuthors($first: Int!) {
    users(first: $first) {
      nodes {
        id
        name
        firstName
        lastName
        posts(first: 5) {
          nodes {
            id
            title
            slug
            date
          }
        }
      }
    }
  }
`;

export const GET_POST_AUTHOR_AVATAR_BY_SLUG = `
  query PostAuthorAvatar($slug: ID!, $size: Int = 96) {
    post(id: $slug, idType: SLUG) {
      databaseId
      author {
        node {
          databaseId
          name
          avatar(size: $size) {
            url
          }
        }
      }
    }
  }
`;

export const GET_CATEGORIES = `
  query GetCategories {
    categories(first: 100) {
      nodes {
        id
        databaseId
        name
        slug
        description
        count
      }
    }
  }
`;
