import { usePlayer } from "../hooks/usePlayer";
import { useVolume } from "../hooks/useVolume";
import { VolumeVisualizer } from "./VolumeVisualizer";

export function Controls() {
  const { audioRef, current, playState, togglePlay } = usePlayer();
  const { volume, muted, setVolume, toggleMute } = useVolume(audioRef);

  return (
    <div className="mt-4 flex items-center gap-3">
      <button
        type="button"
        onClick={togglePlay}
        disabled={!current}
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent to-accent2 text-white shadow-lg shadow-accent/30 transition hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100"
      >
        {playState === "paused" && (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
        {playState === "playing" && (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
          </svg>
        )}
        {playState === "loading" && (
          <svg
            className="animate-spin"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <path d="M21 12a9 9 0 1 1-6.219-8.56" opacity="0.9" />
          </svg>
        )}
      </button>

      <button
        type="button"
        onClick={toggleMute}
        className="shrink-0 text-muted transition hover:text-fg"
      >
        {!muted ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4.7 6.5 9H3v6h3.5L11 19.3z" />
            <path d="M16 9a5 5 0 0 1 0 6" />
            <path d="M19 6a9 9 0 0 1 0 12" />
          </svg>
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4.7 6.5 9H3v6h3.5L11 19.3z" />
            <path d="m22 9-6 6M16 9l6 6" />
          </svg>
        )}
      </button>

      <VolumeVisualizer
        volume={volume}
        onVolumeChange={setVolume}
        isPlaying={playState === "playing"}
      />
    </div>
  );
}
