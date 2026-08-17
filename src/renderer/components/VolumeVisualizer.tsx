import { useEffect, useMemo, useRef } from "react";
import { palettes } from "../viz/palettes";
import { groupFrequencyBars } from "../viz/analyser";
import { VisualizerCanvas } from "./VisualizerCanvas";
import { useVisualizer } from "./VisualizerProvider";

interface VolumeVisualizerProps {
  volume: number;
  onVolumeChange: (value: number) => void;
  isPlaying: boolean;
}

interface EqBar {
  delay: string;
  dur: string;
}

export function VolumeVisualizer({
  volume,
  onVolumeChange,
  isPlaying,
}: VolumeVisualizerProps) {
  const eqBgRef = useRef<HTMLDivElement>(null);
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const rafId = useRef(0);
  const liveRef = useRef(false);
  const { vizMode, vizPalette, cycleMode, cyclePalette, getFrame } =
    useVisualizer();

  const eqBars = useMemo<EqBar[]>(() => {
    return Array.from({ length: 28 }, () => ({
      delay: (Math.random() * 0.8).toFixed(2) + "s",
      dur: (0.7 + Math.random() * 0.7).toFixed(2) + "s",
    }));
  }, []);

  const eqColors = useMemo(() => {
    const colors = palettes[vizPalette].colors;
    const per = Math.ceil(eqBars.length / colors.length) || 1;
    return eqBars.map(
      (_, i) => colors[Math.min(colors.length - 1, Math.floor(i / per))],
    );
  }, [eqBars, vizPalette]);

  const canvasMode = vizMode > 0;

  useEffect(() => {
    if (canvasMode) return;

    const resetBars = (live: boolean) => {
      liveRef.current = live;
      eqBgRef.current?.classList.toggle("live", live);
      if (live) return;
      for (const el of barRefs.current) {
        if (el) el.style.height = "";
      }
    };

    if (!isPlaying) {
      resetBars(false);
      return;
    }

    const tick = () => {
      rafId.current = requestAnimationFrame(tick);
      const frame = getFrame();
      if (!frame.live) {
        if (liveRef.current) resetBars(false);
        return;
      }
      if (!liveRef.current) resetBars(true);
      const heights = groupFrequencyBars(frame.freq, eqBars.length);
      barRefs.current.forEach((el, i) => {
        if (!el) return;
        el.style.height = `${Math.max(12, heights[i] * 100)}%`;
      });
    };

    rafId.current = requestAnimationFrame(tick);
    return () => {
      if (rafId.current) cancelAnimationFrame(rafId.current);
      rafId.current = 0;
      resetBars(false);
    };
  }, [canvasMode, eqBars.length, getFrame, isPlaying]);

  const onCycleMode = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).tagName === "INPUT") return;
    cycleMode();
  };

  const onCyclePalette = (e: React.MouseEvent) => {
    e.preventDefault();
    cyclePalette();
  };

  return (
    <div
      title="Click: change visualizer · Right-click: change colors"
      onClick={onCycleMode}
      onContextMenu={onCyclePalette}
      className="relative flex h-9 flex-1 items-center overflow-hidden rounded"
    >
      {canvasMode && (
        <VisualizerCanvas
          mode={vizMode}
          palette={vizPalette}
          isPlaying={isPlaying}
          getFrame={getFrame}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      )}
      <div
        ref={eqBgRef}
        className={`eq-bg pointer-events-none absolute inset-0 flex items-end gap-px px-0.5 pb-1 text-accent opacity-25 ${
          isPlaying ? "playing" : ""
        }`}
        style={{ display: canvasMode ? "none" : "" }}
      >
        {eqBars.map((bar, i) => (
          <span
            key={i}
            ref={(el) => {
              barRefs.current[i] = el;
            }}
            style={
              {
                "--delay": bar.delay,
                "--dur": bar.dur,
                color: eqColors[i],
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={volume}
        onChange={(e) => onVolumeChange(Number(e.target.value))}
        onClick={(e) => e.stopPropagation()}
        className="volume-slider relative z-10 h-1 w-full cursor-pointer appearance-none"
      />
    </div>
  );
}
