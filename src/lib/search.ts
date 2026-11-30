/**
 * Normalizes Japanese, Romaji, and English strings using NFKC normalization
 * so full-width/half-width characters and casing match consistently.
 */
export function normalizeSearchText(input: string): string {
  return input
    .normalize("NFKC")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * Combines multiple nullable fields and alias arrays into a single searchable string.
 */
export function buildNormalizedSearch(
  ...parts: Array<string | string[] | null | undefined>
): string {
  const flat: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (Array.isArray(part)) {
      for (const item of part) {
        if (item.trim()) flat.push(item);
      }
    } else if (part.trim()) {
      flat.push(part);
    }
  }
  return normalizeSearchText(flat.join(" "));
}

/**
 * Checks whether all space-separated query tokens appear in the normalized target string.
 */
export function matchesSearch(normalizedTarget: string, query: string): boolean {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return true;
  const tokens = normalizedQuery.split(" ");
  return tokens.every((token) => normalizedTarget.includes(token));
}
