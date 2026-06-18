export const palettes = [
  { name: "DI Blue", colors: ["#588df3", "#3a6fe0", "#7cb0ff", "#3b9dff"] },
  { name: "Synthwave", colors: ["#ec4899", "#d946ef", "#a855f7", "#ef4444"] },
  { name: "Emerald", colors: ["#10b981", "#14b8a6", "#22c55e", "#84cc16"] },
  { name: "Mono", colors: ["#f8fafc", "#cbd5e1", "#64748b", "#94a3b8"] },
] as const;

export type Palette = (typeof palettes)[number];
