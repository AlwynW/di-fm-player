import { VIZ } from "./synth";

export interface SynthBands {
  synthT: number;
  bass: number;
  mid: number;
  treble: number;
}

export interface AnalyserFrame {
  bass: number;
  mid: number;
  treble: number;
  freq: Uint8Array;
  live: boolean;
}

const SYNTH_FREQ_LEN = 1024;

export function createSynthBands(): SynthBands {
  return { synthT: 0, bass: 0, mid: 0, treble: 0 };
}

export function bandsFromFrequency(
  freq: Uint8Array,
  volumeGain = 1,
): { bass: number; mid: number; treble: number } {
  const n = freq.length;
  if (n < 8) return { bass: 0, mid: 0, treble: 0 };

  const bassEnd = Math.max(2, Math.floor(n * 0.06));
  const midEnd = Math.max(bassEnd + 1, Math.floor(n * 0.32));
  const boost = volumeGain > 0.08 ? Math.min(1 / volumeGain, 3.2) : 1;

  let bass = 0;
  for (let i = 1; i < bassEnd; i++) bass += freq[i];
  bass = (bass / ((bassEnd - 1) * 255)) * boost;

  let mid = 0;
  for (let i = bassEnd; i < midEnd; i++) mid += freq[i];
  mid = (mid / ((midEnd - bassEnd) * 255)) * boost;

  let treble = 0;
  for (let i = midEnd; i < n; i++) treble += freq[i];
  treble = (treble / ((n - midEnd) * 255)) * boost;

  return {
    bass: Math.min(1.8, Math.pow(bass, 0.72) * 2.4 * VIZ.intensity * VIZ.bassBias),
    mid: Math.min(1.8, Math.pow(mid, 0.78) * 2.2 * VIZ.intensity),
    treble: Math.min(1.8, Math.pow(treble, 0.7) * 2.3 * VIZ.intensity * VIZ.trebleBias),
  };
}

export function peakOf(freq: Uint8Array): number {
  let peak = 0;
  for (let i = 1; i < freq.length; i++) {
    if (freq[i] > peak) peak = freq[i];
  }
  return peak;
}

export function paintSyntheticSpectrum(
  freq: Uint8Array,
  bands: SynthBands,
): void {
  const n = freq.length || SYNTH_FREQ_LEN;
  const { bass, mid, treble, synthT } = bands;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const band = t < 0.08 ? bass : t < 0.38 ? mid : treble;
    const wobble =
      0.55 +
      0.45 * Math.sin(synthT * 3.1 + i * 0.17) *
        Math.cos(synthT * 1.4 + i * 0.05);
    freq[i] = Math.min(255, band * 150 * wobble);
  }
}

export function groupFrequencyBars(freq: Uint8Array, barCount: number): number[] {
  const out = new Array<number>(barCount);
  const n = Math.max(2, freq.length);
  for (let i = 0; i < barCount; i++) {
    const lo = Math.max(1, Math.floor(logMap(i / barCount, n)));
    const hi = Math.max(lo + 1, Math.floor(logMap((i + 1) / barCount, n)));
    let sum = 0;
    for (let j = lo; j < hi; j++) sum += freq[j];
    const avg = sum / (hi - lo) / 255;
    out[i] = Math.min(1, Math.pow(avg, 0.7) * 1.45);
  }
  return out;
}

function logMap(t: number, n: number): number {
  const minL = Math.log(1);
  const maxL = Math.log(n);
  return Math.exp(minL + t * (maxL - minL));
}
