/** Keep account/SSO destinations local, including after URL normalization. */
export function authReturnTo(
  value: string | undefined
) {
  if (
    !value?.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u001f]/u.test(value)
  )
    return "";
  try {
    const url = new URL(
      value,
      "https://account.invalid"
    );
    return url.origin ===
      "https://account.invalid"
      ? `${url.pathname}${url.search}${url.hash}`
      : "";
  } catch {
    return "";
  }
}

/** Keep the original local destination while visiting sign-in helper pages. */
export function withAuthReturnTo(
  path: string,
  value?: string
) {
  const url = new URL(
    path,
    "https://account.invalid"
  );
  const returnTo = authReturnTo(value);
  if (returnTo)
    url.searchParams.set(
      "return_to",
      returnTo
    );
  else
    url.searchParams.delete(
      "return_to"
    );
  return `${url.pathname}${url.search}${url.hash}`;
}
