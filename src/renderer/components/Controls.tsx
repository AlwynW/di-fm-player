import { usePlayer } from "../hooks/usePlayer";
import { useVolume } from "../hooks/useVolume";
import { PlayStateIcon } from "./PlayStateIcon";
import { VolumeVisualizer } from "./VolumeVisualizer";
import { useVisualizer } from "./VisualizerProvider";

export function Controls() {
  const { audioRef, current, playState, togglePlay } = usePlayer();
  const { volume, muted, setVolume, toggleMute } = useVolume(audioRef);
  const { vizStage, toggleVizStage } = useVisualizer();

  return (
    <div className="mt-4 flex items-center gap-3">
      <button
        type="button"
        onClick={togglePlay}
        disabled={!current}
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent to-accent2 text-white shadow-lg shadow-accent/30 transition hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100"
      >
        <PlayStateIcon state={playState} />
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

      <button
        type="button"
        title={vizStage ? "Close visualizer" : "Open visualizer"}
        onClick={() => void toggleVizStage()}
        className={`grid h-8 w-8 shrink-0 place-items-center rounded transition hover:bg-hover hover:text-fg ${
          vizStage ? "bg-hover text-accent" : "text-muted"
        }`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="18" rx="1" />
          <rect x="14" y="3" width="7" height="18" rx="1" />
          <path d="M16 8h3M16 12h3M16 16h3" />
        </svg>
      </button>
    </div>
  );
}
