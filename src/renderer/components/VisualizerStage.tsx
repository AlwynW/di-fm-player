import { useEffect } from "react";
import { usePlayer } from "../hooks/usePlayer";
import { vizEffects } from "../viz/effects";
import { palettes } from "../viz/palettes";
import { VisualizerGpuCanvas } from "./VisualizerGpuCanvas";
import { useVisualizer } from "./VisualizerProvider";

export function VisualizerStage() {
  const {
    vizMode,
    vizPalette,
    vizFullscreen,
    cycleMode,
    cyclePalette,
    setVizStage,
    setVizFullscreen,
    toggleVizFullscreen,
    getFrame,
  } = useVisualizer();
  const { playState } = usePlayer();
  const isPlaying = playState === "playing";
  const modeName = vizMode === 0 ? "Bars" : vizEffects[vizMode - 1].name;
  const paletteName = palettes[vizPalette].name;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && vizFullscreen) {
        e.preventDefault();
        void setVizFullscreen(false);
      }
      if (e.key === "F11") {
        e.preventDefault();
        void toggleVizFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setVizFullscreen, toggleVizFullscreen, vizFullscreen]);

  return (
    <section
      className={`group relative flex min-h-0 min-w-0 flex-col overflow-hidden bg-black ${
        vizFullscreen ? "flex-1" : "w-2/3 border-l border-line"
      }`}
    >
      <div
        className="absolute inset-0 cursor-pointer"
        title="Click: change visualizer · Right-click: change colors"
        onClick={cycleMode}
        onContextMenu={(e) => {
          e.preventDefault();
          cyclePalette();
        }}
      >
        <VisualizerGpuCanvas
          mode={vizMode}
          palette={vizPalette}
          isPlaying={isPlaying}
          getFrame={getFrame}
          className="h-full w-full"
        />
      </div>

      <div
        className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3 transition-opacity ${
          vizFullscreen ? "opacity-0 group-hover:opacity-100" : "opacity-100"
        }`}
      >
        <div className="pointer-events-none min-w-0 rounded-md bg-black/45 px-2.5 py-1.5 text-xs text-white/80 backdrop-blur-sm">
          <div className="truncate font-medium text-white">{modeName}</div>
          <div className="truncate text-[11px] text-white/60">{paletteName}</div>
        </div>
        <div className="pointer-events-auto no-drag flex items-center gap-1 rounded-md bg-black/45 p-1 backdrop-blur-sm">
          <button
            type="button"
            title={vizFullscreen ? "Exit fullscreen (Esc)" : "Fullscreen visualizer (F11)"}
            onClick={(e) => {
              e.stopPropagation();
              void toggleVizFullscreen();
            }}
            className="grid h-8 w-8 place-items-center rounded text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            {vizFullscreen ? (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3v3a2 2 0 0 1-2 2H3" />
                <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
                <path d="M3 16h3a2 2 0 0 1 2 2v3" />
                <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                <path d="M21 8V5a2 2 0 0 0-2-2h-3" />
                <path d="M3 16v3a2 2 0 0 0 2 2h3" />
                <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
              </svg>
            )}
          </button>
          {!vizFullscreen && (
            <button
              type="button"
              title="Close visualizer"
              onClick={(e) => {
                e.stopPropagation();
                void setVizStage(false);
              }}
              className="grid h-8 w-8 place-items-center rounded text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {!vizFullscreen && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center">
          <div className="rounded-md bg-black/40 px-2.5 py-1 text-[11px] text-white/50 backdrop-blur-sm">
            Click to change visualizer · Right-click for colors
          </div>
        </div>
      )}
    </section>
  );
}
