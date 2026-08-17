import type { TrackInfo } from "../types";
import { useFavoriteSongs } from "../hooks/useFavoriteSongs";
import { useToast } from "./Toast";

interface FavoriteTrackButtonProps {
  track: TrackInfo | null;
  channelKey: string | null;
  channelName: string | null;
}

export function FavoriteTrackButton({
  track,
  channelKey,
  channelName,
}: FavoriteTrackButtonProps) {
  const { isFavorited, toggle } = useFavoriteSongs();
  const { showToast } = useToast();
  const starred = isFavorited(track);
  const canToggle = Boolean(track?.artist && track?.title && channelKey && channelName);

  const handleToggle = () => {
    if (!track?.artist || !track?.title || !channelKey || !channelName) return;
    const { added } = toggle({
      artist: track.artist,
      title: track.title,
      channelKey,
      channelName,
    });
    showToast(added ? "Added to favorite songs." : "Removed from favorite songs.");
  };

  return (
    <button
      type="button"
      title={starred ? "Remove from favorite songs" : "Add to favorite songs"}
      disabled={!canToggle}
      onClick={(e) => {
        e.stopPropagation();
        handleToggle();
      }}
      className={`grid h-7 w-7 shrink-0 place-items-center rounded transition hover:bg-hover disabled:opacity-30 disabled:hover:bg-transparent ${
        starred ? "text-accent" : "text-faint hover:text-fg disabled:hover:text-faint"
      }`}
    >
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill={starred ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    </button>
  );
}
