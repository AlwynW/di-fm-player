import type { Channel } from "../types";

export function mergePlayableChannels(
  favorites: Channel[],
  explore: Channel[] | undefined,
): Channel[] {
  if (!explore?.length) return favorites;
  const favoriteKeys = new Set(favorites.map((c) => c.key));
  const extra = explore.filter((c) => !favoriteKeys.has(c.key));
  return [...favorites, ...extra];
}
