/** Resolve anchors/target-only links published by the previous single-page version. */
export function legacySection(
  search: URLSearchParams,
  hash: string
):
  | "about"
  | "services"
  | "cases"
  | "reviews"
  | "blog"
  | null {
  if (
    search.has("review") ||
    hash.startsWith("#rev-")
  )
    return "reviews";
  if (
    search.has("case") ||
    hash.startsWith("#case-")
  )
    return "cases";
  if (
    search.has("service") ||
    /^#(?:service-|services(?:-|$)|lead-form$)/.test(
      hash
    )
  )
    return "services";
  if (
    [
      "#about",
      "#about-panel",
      "#about-title"
    ].includes(hash)
  )
    return "about";
  if (
    [
      "#cases",
      "#cases-panel",
      "#cases-title"
    ].includes(hash)
  )
    return "cases";
  if (
    [
      "#reviews",
      "#reviews-panel",
      "#reviews-title"
    ].includes(hash)
  )
    return "reviews";
  if (
    [
      "#infohub",
      "#infohub-preview-title"
    ].includes(hash)
  )
    return "blog";
  return null;
}
