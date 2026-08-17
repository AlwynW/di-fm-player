import { useCallback, useEffect, useRef, type RefObject } from "react";
import { runSynth } from "../viz/effects";
import {
  bandsFromFrequency,
  createSynthBands,
  paintSyntheticSpectrum,
  peakOf,
  type AnalyserFrame,
  type SynthBands,
} from "../viz/analyser";

interface AudioGraph {
  ctx: AudioContext;
  analyser: AnalyserNode;
  source: MediaElementAudioSourceNode;
  freq: Uint8Array<ArrayBuffer>;
  silentFrames: number;
  synth: SynthBands;
}

const FFT_SIZE = 2048;
const SILENT_BEFORE_FALLBACK = 40;

type GraphHost = Window & { __difmAudioGraph?: AudioGraph };

function getSharedGraph(): AudioGraph | null {
  return (window as GraphHost).__difmAudioGraph ?? null;
}

function setSharedGraph(graph: AudioGraph | null): void {
  const host = window as GraphHost;
  if (graph) host.__difmAudioGraph = graph;
  else delete host.__difmAudioGraph;
}

export function useAudioAnalyser(
  audioRef: RefObject<HTMLAudioElement | null>,
  isPlaying: boolean,
) {
  const idleSynth = useRef<SynthBands>(createSynthBands());
  const idleFreq = useRef(new Uint8Array(FFT_SIZE / 2) as Uint8Array<ArrayBuffer>);

  const ensureGraph = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return null;

    if (getSharedGraph()) {
      const existing = getSharedGraph()!;
      if (existing.ctx.state === "suspended") {
        await existing.ctx.resume().catch(() => undefined);
      }
      return existing;
    }

    try {
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      analyser.smoothingTimeConstant = 0.74;
      analyser.minDecibels = -82;
      analyser.maxDecibels = -18;
      const source = ctx.createMediaElementSource(audio);
      source.connect(analyser);
      analyser.connect(ctx.destination);
      if (ctx.state === "suspended") {
        await ctx.resume().catch(() => undefined);
      }
      setSharedGraph({
        ctx,
        analyser,
        source,
        freq: new Uint8Array(analyser.frequencyBinCount) as Uint8Array<ArrayBuffer>,
        silentFrames: 0,
        synth: createSynthBands(),
      });
      return getSharedGraph();
    } catch (err) {
      console.error("audio analyser setup failed:", err);
      return null;
    }
  }, [audioRef]);

  useEffect(() => {
    if (isPlaying) void ensureGraph();
  }, [isPlaying, ensureGraph]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onPlay = () => {
      void ensureGraph();
    };
    audio.addEventListener("play", onPlay);
    return () => audio.removeEventListener("play", onPlay);
  }, [audioRef, ensureGraph]);

  useEffect(() => {
    const onInteract = () => {
      void ensureGraph();
    };
    window.addEventListener("pointerdown", onInteract, { once: true });
    return () => window.removeEventListener("pointerdown", onInteract);
  }, [ensureGraph]);

  const getFrame = useCallback((): AnalyserFrame => {
    const audio = audioRef.current;
    const paused = audio?.paused ?? true;
    const graph = getSharedGraph();

    if (!graph || paused) {
      runSynth(true, idleSynth.current);
      paintSyntheticSpectrum(idleFreq.current, idleSynth.current);
      return {
        bass: idleSynth.current.bass,
        mid: idleSynth.current.mid,
        treble: idleSynth.current.treble,
        freq: idleFreq.current,
        live: false,
      };
    }

    graph.analyser.getByteFrequencyData(graph.freq);
    const peak = peakOf(graph.freq);
    const volumeGain = audio?.muted ? 0 : (audio?.volume ?? 1);

    if (peak < 2) {
      graph.silentFrames += 1;
      if (graph.silentFrames > SILENT_BEFORE_FALLBACK) {
        runSynth(false, graph.synth);
        paintSyntheticSpectrum(graph.freq, graph.synth);
        return {
          bass: graph.synth.bass,
          mid: graph.synth.mid,
          treble: graph.synth.treble,
          freq: graph.freq,
          live: false,
        };
      }
    } else {
      graph.silentFrames = 0;
    }

    const bands = bandsFromFrequency(graph.freq, volumeGain);
    return { ...bands, freq: graph.freq, live: peak >= 2 };
  }, [audioRef]);

  return { getFrame, ensureGraph };
}
