export const publicationTypes = [
  {
    id: "all",
    label: "Все публикации"
  },
  { id: "Новости", label: "Новости" },
  { id: "Лайфхак", label: "Лайфхаки" }
] as const;

export type PublicationType =
  (typeof publicationTypes)[number]["id"];

/** Keep published singular URLs working while accepting the visible plural label. */
export function readPublicationType(
  search: string | URLSearchParams
): PublicationType {
  const value = new URLSearchParams(
    search
  )
    .get("tab")
    ?.trim()
    .toLocaleLowerCase("ru");
  if (
    value === "лайфхак" ||
    value === "лайфхаки"
  )
    return "Лайфхак";
  return value === "новости"
    ? "Новости"
    : "all";
}
