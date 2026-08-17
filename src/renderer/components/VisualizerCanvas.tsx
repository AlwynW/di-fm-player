import { useCallback, useEffect, useRef } from "react";
import { VIZ } from "../viz/synth";
import {
  createEffectInstance,
  renderEqBars,
  type VizEffect,
} from "../viz/effects";
import type { AnalyserFrame } from "../viz/analyser";

interface VisualizerCanvasProps {
  mode: number;
  palette: number;
  isPlaying: boolean;
  getFrame: () => AnalyserFrame;
  className?: string;
}

export function VisualizerCanvas({
  mode,
  palette,
  isPlaying,
  getFrame,
  className,
}: VisualizerCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafId = useRef(0);
  const vwRef = useRef(0);
  const vhRef = useRef(0);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const effectRef = useRef<VizEffect | null>(null);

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
    const area = vw * vh;
    const dprCap = area > 700_000 ? 1 : area > 250_000 ? 1.25 : 2;
    const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    const ctx = canvas.getContext("2d", { alpha: true });
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctxRef.current = ctx;
    }
    effectRef.current?.init?.(vw, vh);
  }, []);

  const vizStop = useCallback((clear: boolean) => {
    if (rafId.current) {
      cancelAnimationFrame(rafId.current);
      rafId.current = 0;
    }
    if (clear && ctxRef.current) {
      ctxRef.current.clearRect(0, 0, vwRef.current, vhRef.current);
    }
  }, []);

  const vizFrame = useCallback(
    (ts: number) => {
      rafId.current = requestAnimationFrame(vizFrame);
      const ctx = ctxRef.current;
      if (!ctx) return;

      const { bass, mid, treble, freq } = getFrame();
      const vw = vwRef.current;
      const vh = vhRef.current;
      const effect = effectRef.current;

      if (mode === 0 || effect?.fullRedraw) {
        ctx.clearRect(0, 0, vw, vh);
      } else {
        ctx.globalCompositeOperation = "destination-out";
        ctx.fillStyle = `rgba(0, 0, 0, ${VIZ.decay})`;
        ctx.fillRect(0, 0, vw, vh);
        ctx.globalCompositeOperation = "source-over";
      }

      if (mode === 0) {
        renderEqBars(ctx, freq, vw, vh, palette);
      } else {
        effect?.render(
          ctx,
          ts * 0.002,
          bass,
          mid,
          treble,
          vw,
          vh,
          palette,
        );
      }

      if (!isPlaying && bass < 0.02 && mid < 0.02 && treble < 0.02) {
        vizStop(true);
      }
    },
    [getFrame, isPlaying, mode, palette, vizStop],
  );

  const vizStart = useCallback(() => {
    if (rafId.current || document.hidden) return;
    if (!vwRef.current) resizeCanvas();
    rafId.current = requestAnimationFrame(vizFrame);
  }, [resizeCanvas, vizFrame]);

  useEffect(() => {
    effectRef.current = mode > 0 ? createEffectInstance(mode - 1) : null;
    resizeCanvas();
    if (isPlaying || mode === 0) vizStart();
    else vizStop(true);
    return () => vizStop(false);
  }, [mode, isPlaying, resizeCanvas, vizStart, vizStop]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(() => {
      resizeCanvas();
      if (isPlaying || mode === 0) vizStart();
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [isPlaying, mode, resizeCanvas, vizStart]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) vizStop(false);
      else if (isPlaying || mode === 0) vizStart();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [isPlaying, mode, vizStart, vizStop]);

  return (
    <div className={className}>
      <div ref={wrapRef} className="relative h-full w-full">
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
      </div>
    </div>
  );
}
