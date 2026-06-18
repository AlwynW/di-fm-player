export const VIZ = {
  speed: 1.0,
  intensity: 1.2,
  decay: 0.08,
  bpm: 122,
  bassBias: 1.15,
  trebleBias: 1.0,
} as const;

export const hex2 = (a: number): string =>
  Math.max(0, Math.min(255, Math.floor(a * 255)))
    .toString(16)
    .padStart(2, "0");
