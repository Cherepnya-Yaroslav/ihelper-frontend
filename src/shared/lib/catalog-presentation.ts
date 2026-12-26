/** Keep selected stories first without mutating the source or reordering the rest. */
export function prioritizeCatalogItems<T extends { id: string }>(
  items: readonly T[],
  featuredIds: readonly string[]
): T[] {
  const priority = new Map(featuredIds.map((id, index) => [id, index]));
  return [...items].sort(
    (a, b) => (priority.get(a.id) ?? featuredIds.length)
      - (priority.get(b.id) ?? featuredIds.length)
  );
}
