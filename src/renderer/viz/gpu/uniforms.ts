import {
  Color,
  DataTexture,
  LinearFilter,
  ClampToEdgeWrapping,
  RGBAFormat,
  Vector2,
  NoColorSpace,
} from "three/webgpu";
import { texture, uniform } from "three/tsl";
import { palettes } from "../palettes";
import type { AnalyserFrame } from "../analyser";

export const SPECTRUM_SIZE = 256;

export interface VizUniforms {
  uTime: { value: number };
  uBass: { value: number };
  uMid: { value: number };
  uTreble: { value: number };
  uResolution: { value: Vector2 };
  uPal0: unknown;
  uPal1: unknown;
  uPal2: unknown;
  uPal3: unknown;
  uSpectrum: unknown;
  spectrumTexture: DataTexture;
  spectrumData: Uint8Array;
  palColors: Color[];
}

export function createVizUniforms(): VizUniforms {
  const palColors = [
    new Color(palettes[0].colors[0]),
    new Color(palettes[0].colors[1]),
    new Color(palettes[0].colors[2]),
    new Color(palettes[0].colors[3]),
  ];

  const spectrumData = new Uint8Array(SPECTRUM_SIZE * 4);
  const spectrumTexture = new DataTexture(
    spectrumData,
    SPECTRUM_SIZE,
    1,
    RGBAFormat,
  );
  spectrumTexture.colorSpace = NoColorSpace;
  spectrumTexture.minFilter = LinearFilter;
  spectrumTexture.magFilter = LinearFilter;
  spectrumTexture.wrapS = ClampToEdgeWrapping;
  spectrumTexture.wrapT = ClampToEdgeWrapping;
  spectrumTexture.needsUpdate = true;

  return {
    uTime: uniform(0),
    uBass: uniform(0),
    uMid: uniform(0),
    uTreble: uniform(0),
    uResolution: uniform(new Vector2(1, 1)),
    uPal0: uniform(palColors[0]),
    uPal1: uniform(palColors[1]),
    uPal2: uniform(palColors[2]),
    uPal3: uniform(palColors[3]),
    uSpectrum: texture(spectrumTexture),
    spectrumTexture,
    spectrumData,
    palColors,
  } as unknown as VizUniforms;
}

export function updateVizUniforms(
  u: VizUniforms,
  frame: AnalyserFrame,
  paletteIndex: number,
  timeSec: number,
  width: number,
  height: number,
): void {
  u.uTime.value = timeSec;
  u.uBass.value = frame.bass;
  u.uMid.value = frame.mid;
  u.uTreble.value = frame.treble;
  u.uResolution.value.set(width, height);

  const pal = palettes[paletteIndex] ?? palettes[0];
  for (let i = 0; i < 4; i++) {
    u.palColors[i].set(pal.colors[i]);
  }

  const freq = frame.freq;
  const n = Math.max(1, freq.length);
  const data = u.spectrumData;
  for (let i = 0; i < SPECTRUM_SIZE; i++) {
    const t = i / SPECTRUM_SIZE;
    const src = Math.min(n - 1, Math.floor(t * t * (n - 1)));
    const v = freq[src] ?? 0;
    const o = i * 4;
    data[o] = v;
    data[o + 1] = v;
    data[o + 2] = v;
    data[o + 3] = 255;
  }
  u.spectrumTexture.needsUpdate = true;
}
