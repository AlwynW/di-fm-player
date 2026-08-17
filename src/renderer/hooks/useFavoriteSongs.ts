import { useCallback, useEffect, useState } from "react";
import type { FavoriteSong, TrackInfo } from "../types";
import {
  FAVORITE_SONGS_CHANGED,
  isSongFavorited,
  loadFavoriteSongs,
  removeFavoriteSong,
  toggleFavoriteSong,
} from "../lib/favoriteSongs";

export function useFavoriteSongs() {
  const [songs, setSongs] = useState<FavoriteSong[]>(loadFavoriteSongs);

  useEffect(() => {
    const refresh = () => setSongs(loadFavoriteSongs());
    window.addEventListener(FAVORITE_SONGS_CHANGED, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(FAVORITE_SONGS_CHANGED, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const isFavorited = useCallback(
    (track: TrackInfo | null) => {
      if (!track?.artist || !track?.title) return false;
      return isSongFavorited(songs, track.artist, track.title);
    },
    [songs],
  );

  const toggle = useCallback(
    (input: {
      artist: string;
      title: string;
      channelKey: string;
      channelName: string;
    }) => toggleFavoriteSong(input),
    [],
  );

  const remove = useCallback((id: string) => {
    removeFavoriteSong(id);
  }, []);

  return { songs, isFavorited, toggle, remove };
}
