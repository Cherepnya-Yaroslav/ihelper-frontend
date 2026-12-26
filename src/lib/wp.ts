const WP_GRAPHQL =
  process.env.NEXT_PUBLIC_WP_GRAPHQL ||
  "http://localhost:8080/graphql";

type GraphQLVariables =
  | Record<string, unknown>
  | undefined;

export async function wpQuery<T>(
  query: string,
  variables?: GraphQLVariables,
  token?: string
): Promise<T> {
  const res = await fetch(WP_GRAPHQL, {
    method: "POST",
    headers: {
      "Content-Type":
        "application/json",
      ...(token
        ? {
            Authorization: `Bearer ${token}`
          }
        : {})
    },
    body: JSON.stringify({
      query,
      variables
    })
  });

  if (!res.ok) {
    throw new Error(
      `WP query failed: ${res.status} ${res.statusText}`
    );
  }

  const json = await res.json();

  if (json.errors) {
    throw new Error(
      `GraphQL errors: ${JSON.stringify(json.errors)}`
    );
  }

  return json.data as T;
}
