import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePlayer } from "../hooks/usePlayer";
import { getStorageItem, setStorageItem } from "../lib/storage";
import { useToast } from "./Toast";
import { palettes } from "../viz/palettes";
import { vizEffects, runSynth } from "../viz/effects";
import { VIZ } from "../viz/synth";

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
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { audioRef } = usePlayer();
  const { showToast } = useToast();

  const [vizMode, setVizMode] = useState(() => {
    const m = parseInt(getStorageItem("vizMode", "0") ?? "0", 10);
    return m >= 0 && m <= vizEffects.length ? m : 0;
  });
  const [vizPalette, setVizPalette] = useState(() => {
    const p = parseInt(getStorageItem("vizPalette", "0") ?? "0", 10);
    return p >= 0 && p < palettes.length ? p : 0;
  });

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

  const rafId = useRef(0);
  const vwRef = useRef(0);
  const vhRef = useRef(0);
  const synthState = useRef({ synthT: 0, bass: 0, mid: 0, treble: 0 });

  const resizeCanvas = useCallback(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const r = wrap.getBoundingClientRect();
    const vw = r.width;
    const vh = r.height;
    if (!vw || !vh) return;
    vwRef.current = vw;
    vhRef.current = vh;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const eff = vizEffects[vizMode - 1];
    if (eff?.init) eff.init(vw, vh);
  }, [vizMode]);

  const vizStop = useCallback((clear: boolean) => {
    if (rafId.current) {
      cancelAnimationFrame(rafId.current);
      rafId.current = 0;
    }
    if (clear && canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, vwRef.current, vhRef.current);
    }
  }, []);

  const vizFrame = useCallback(
    (ts: number) => {
      rafId.current = requestAnimationFrame(vizFrame);
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!ctx) return;

      const audio = audioRef.current;
      runSynth(audio?.paused ?? true, synthState.current);
      const { bass, mid, treble } = synthState.current;
      const vw = vwRef.current;
      const vh = vhRef.current;

      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = `rgba(0, 0, 0, ${VIZ.decay})`;
      ctx.fillRect(0, 0, vw, vh);
      ctx.globalCompositeOperation = "source-over";

      const eff = vizEffects[vizMode - 1];
      if (eff) {
        eff.render(ctx, ts * 0.002, bass, mid, treble, vw, vh, vizPalette);
      }

      if (audio?.paused && bass < 0.02 && mid < 0.02 && treble < 0.02) {
        vizStop(true);
      }
    },
    [audioRef, vizMode, vizPalette, vizStop],
  );

  const vizStart = useCallback(() => {
    if (rafId.current || vizMode === 0 || document.hidden) return;
    if (!vwRef.current) resizeCanvas();
    rafId.current = requestAnimationFrame(vizFrame);
  }, [vizMode, resizeCanvas, vizFrame]);

  useEffect(() => {
    if (vizMode > 0) {
      resizeCanvas();
      if (isPlaying) vizStart();
      else vizStop(true);
    } else {
      vizStop(false);
    }
    return () => vizStop(false);
  }, [vizMode, isPlaying, resizeCanvas, vizStart, vizStop]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(() => {
      if (vizMode > 0) {
        resizeCanvas();
        if (isPlaying) vizStart();
      }
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [vizMode, isPlaying, resizeCanvas, vizStart]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) vizStop(false);
      else if (isPlaying && vizMode > 0) vizStart();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [isPlaying, vizMode, vizStart, vizStop]);

  const cycleMode = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).tagName === "INPUT") return;
    const next = (vizMode + 1) % (vizEffects.length + 1);
    setVizMode(next);
    setStorageItem("vizMode", String(next));
    showToast(`Visualizer: ${next === 0 ? "Bars" : vizEffects[next - 1].name}`);
  };

  const cyclePalette = (e: React.MouseEvent) => {
    e.preventDefault();
    const next = (vizPalette + 1) % palettes.length;
    setVizPalette(next);
    setStorageItem("vizPalette", String(next));
    showToast(`Palette: ${palettes[next].name}`);
  };

  const canvasMode = vizMode > 0;

  return (
    <div
      ref={wrapRef}
      title="Click: change visualizer · Right-click: change colors"
      onClick={cycleMode}
      onContextMenu={cyclePalette}
      className="relative flex h-9 flex-1 items-center overflow-hidden rounded"
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{ display: canvasMode ? "block" : "none" }}
      />
      <div
        className={`eq-bg pointer-events-none absolute inset-0 flex items-end gap-px px-0.5 pb-1 text-accent opacity-25 ${
          isPlaying ? "playing" : ""
        }`}
        style={{ display: canvasMode ? "none" : "" }}
      >
        {eqBars.map((bar, i) => (
          <span
            key={i}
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
