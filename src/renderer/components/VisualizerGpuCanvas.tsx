import { useEffect, useRef, useState } from "react";
import type { AnalyserFrame } from "../viz/analyser";
import type { GpuVisualizer } from "../viz/gpu/createGpuVisualizer";
import { VisualizerCanvas } from "./VisualizerCanvas";

interface VisualizerGpuCanvasProps {
  mode: number;
  palette: number;
  isPlaying: boolean;
  getFrame: () => AnalyserFrame;
  className?: string;
}

export function VisualizerGpuCanvas({
  mode,
  palette,
  isPlaying,
  getFrame,
  className,
}: VisualizerGpuCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const vizRef = useRef<GpuVisualizer | null>(null);
  const rafId = useRef(0);
  const sizeRef = useRef({ w: 0, h: 0 });
  const modeRef = useRef(mode);
  const paletteRef = useRef(palette);
  const playingRef = useRef(isPlaying);
  const getFrameRef = useRef(getFrame);
  const [backend, setBackend] = useState<"pending" | "gpu" | "canvas2d">(
    "pending",
  );

  modeRef.current = mode;
  paletteRef.current = palette;
  playingRef.current = isPlaying;
  getFrameRef.current = getFrame;

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    let cancelled = false;
    let viz: GpuVisualizer | null = null;

    const stop = () => {
      if (rafId.current) {
        cancelAnimationFrame(rafId.current);
        rafId.current = 0;
      }
    };

    const tick = (ts: number) => {
      rafId.current = requestAnimationFrame(tick);
      if (!viz) return;
      const { w, h } = sizeRef.current;
      if (!w || !h) return;
      const frame = getFrameRef.current();
      viz.setMode(modeRef.current);
      viz.update(frame, paletteRef.current, ts * 0.001, w, h);
      viz.render();
      if (
        !playingRef.current &&
        frame.bass < 0.02 &&
        frame.mid < 0.02 &&
        frame.treble < 0.02
      ) {
        stop();
      }
    };

    const start = () => {
      if (rafId.current || document.hidden || !viz) return;
      rafId.current = requestAnimationFrame(tick);
    };

    const applySize = () => {
      const r = wrap.getBoundingClientRect();
      const w = r.width;
      const h = r.height;
      if (!w || !h) return;
      sizeRef.current = { w, h };
      viz?.resize(w, h);
      if (playingRef.current) start();
    };

    void (async () => {
      try {
        const { createGpuVisualizer } = await import(
          "../viz/gpu/createGpuVisualizer"
        );
        viz = await createGpuVisualizer(canvas);
        if (cancelled) {
          viz.dispose();
          return;
        }
        vizRef.current = viz;
        applySize();
        viz.setMode(modeRef.current);
        setBackend("gpu");
        start();
      } catch (err) {
        console.error("GPU visualizer init failed:", err);
        if (!cancelled) setBackend("canvas2d");
      }
    })();

    const ro = new ResizeObserver(() => {
      applySize();
      if (viz) start();
    });
    ro.observe(wrap);

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      stop();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      viz?.dispose();
      vizRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (backend !== "gpu") return;
    if (isPlaying && !rafId.current && !document.hidden) {
      const tick = (ts: number) => {
        rafId.current = requestAnimationFrame(tick);
        const viz = vizRef.current;
        if (!viz) return;
        const { w, h } = sizeRef.current;
        if (!w || !h) return;
        const frame = getFrameRef.current();
        viz.setMode(modeRef.current);
        viz.update(frame, paletteRef.current, ts * 0.001, w, h);
        viz.render();
      };
      rafId.current = requestAnimationFrame(tick);
    }
  }, [backend, isPlaying, mode, palette]);

  return (
    <div ref={wrapRef} className={`relative h-full w-full ${className ?? ""}`}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        style={{ display: backend === "canvas2d" ? "none" : "block" }}
      />
      {backend === "canvas2d" && (
        <VisualizerCanvas
          mode={mode}
          palette={palette}
          isPlaying={isPlaying}
          getFrame={getFrame}
          className="absolute inset-0 h-full w-full"
        />
      )}
    </div>
  );
}
