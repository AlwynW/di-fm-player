import type { FavoriteSong } from "../types";
import { getStorageItem, setStorageItem } from "./storage";

const STORAGE_KEY = "favoriteSongs";
export const FAVORITE_SONGS_CHANGED = "difm:favorite-songs-changed";

export function songId(artist: string, title: string): string {
  return `${artist.trim().toLowerCase()}|${title.trim().toLowerCase()}`;
}

function isFavoriteSong(value: unknown): value is FavoriteSong {
  if (!value || typeof value !== "object") return false;
  const song = value as FavoriteSong;
  return (
    typeof song.id === "string" &&
    typeof song.title === "string" &&
    typeof song.artist === "string" &&
    typeof song.channelKey === "string" &&
    typeof song.channelName === "string" &&
    typeof song.savedAt === "string"
  );
}

export function loadFavoriteSongs(): FavoriteSong[] {
  try {
    const raw = getStorageItem(STORAGE_KEY, "[]");
    const parsed: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isFavoriteSong);
  } catch {
    return [];
  }
}

export function saveFavoriteSongs(songs: FavoriteSong[]): void {
  setStorageItem(STORAGE_KEY, JSON.stringify(songs));
  window.dispatchEvent(new Event(FAVORITE_SONGS_CHANGED));
}

export function isSongFavorited(
  songs: FavoriteSong[],
  artist: string,
  title: string,
): boolean {
  const id = songId(artist, title);
  return songs.some((song) => song.id === id);
}

export function toggleFavoriteSong(input: {
  artist: string;
  title: string;
  channelKey: string;
  channelName: string;
}): { songs: FavoriteSong[]; added: boolean } {
  const songs = loadFavoriteSongs();
  const id = songId(input.artist, input.title);
  const exists = songs.some((song) => song.id === id);

  const next = exists
    ? songs.filter((song) => song.id !== id)
    : [
        {
          id,
          title: input.title.trim(),
          artist: input.artist.trim(),
          channelKey: input.channelKey,
          channelName: input.channelName,
          savedAt: new Date().toISOString(),
        },
        ...songs,
      ];

  saveFavoriteSongs(next);
  return { songs: next, added: !exists };
}

export function removeFavoriteSong(id: string): FavoriteSong[] {
  const next = loadFavoriteSongs().filter((song) => song.id !== id);
  saveFavoriteSongs(next);
  return next;
}
