import { palettes } from "./palettes";
import { VIZ, hex2 } from "./synth";
import { groupFrequencyBars } from "./analyser";

export interface VizEffect {
  name: string;
  /** When true, the canvas is cleared each frame instead of using a trail fade. */
  fullRedraw?: boolean;
  init?: (vw: number, vh: number) => void;
  render: (
    ctx: CanvasRenderingContext2D,
    t: number,
    b: number,
    m: number,
    tr: number,
    vw: number,
    vh: number,
    paletteIndex: number,
  ) => void;
}

interface Particle {
  xPct: number;
  yOffset: number;
  speed: number;
  size: number;
  angle: number;
  noiseFreq: number;
}

interface Spark {
  x: number;
  y: number;
  len: number;
  speed: number;
  colIdx: number;
}

interface DotMatrixState {
  gap: number;
  dotR: number;
  cols: number;
  rows: number;
  cells: { lit: boolean; timer: number }[];
}

function getDotMatrixState(effect: VizEffect): DotMatrixState {
  return (effect as unknown as { dotMatrix: DotMatrixState }).dotMatrix;
}

const COMPACT_H = 36;

function yScale(vh: number): number {
  return Math.max(1, vh / COMPACT_H);
}

export function createEffectInstance(index: number): VizEffect | null {
  const proto = vizEffects[index];
  if (!proto) return null;
  return Object.assign({}, proto) as VizEffect;
}

export function renderEqBars(
  ctx: CanvasRenderingContext2D,
  freq: Uint8Array,
  vw: number,
  vh: number,
  paletteIndex: number,
): void {
  const pal = palettes[paletteIndex].colors;
  const barCount = Math.max(24, Math.min(96, Math.floor(vw / 12)));
  const gap = Math.max(1.5, vw / 280);
  const barW = Math.max(2, (vw - gap * (barCount - 1)) / barCount);
  const heights = groupFrequencyBars(freq, barCount);
  const radius = Math.min(4, barW / 2);
  const maxH = vh * 0.88;
  const cy = vh / 2;

  for (let i = 0; i < barCount; i++) {
    const h = Math.max(4, heights[i] * maxH);
    const x = i * (barW + gap);
    const y = cy - h / 2;
    const color = pal[Math.min(pal.length - 1, Math.floor((i / barCount) * pal.length))];
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.55 + heights[i] * 0.4;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, barW, h, radius);
    } else {
      ctx.rect(x, y, barW, h);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export const vizEffects: VizEffect[] = [
  {
    name: "Neon Particles",
    init(vw, vh) {
      (this as unknown as { particles: Particle[] }).particles = [];
      const areaScale = Math.sqrt((vw * vh) / (360 * COMPACT_H));
      const n = Math.round(Math.min(220, Math.max(50, 50 * areaScale)));
      for (let i = 0; i < n; i++) {
        (this as unknown as { particles: Particle[] }).particles.push({
          xPct: Math.random(),
          yOffset: (Math.random() - 0.5) * 30,
          speed: 0.001 + Math.random() * 0.003,
          size: 1 + Math.random() * 2,
          angle: Math.random() * Math.PI * 2,
          noiseFreq: 0.2 + Math.random() * 0.8,
        });
      }
    },
    render(ctx, _t, b, m, tr, vw, vh, paletteIndex) {
      const particles = (this as unknown as { particles: Particle[] }).particles;
      const cy = vh / 2;
      const ys = yScale(vh);
      const pal = palettes[paletteIndex].colors;
      ctx.lineWidth = 0.5 * Math.min(2.2, Math.max(1, ys * 0.2));
      ctx.strokeStyle = pal[1] + "12";
      ctx.beginPath();
      for (let i = 0; i < particles.length; i += 3) {
        const p1 = particles[i];
        const x1 = p1.xPct * vw;
        const y1 = cy + (p1.yOffset + Math.sin(p1.angle) * (10 + b * 15)) * ys;
        if (i + 1 < particles.length) {
          const p2 = particles[i + 1];
          const x2 = p2.xPct * vw;
          const y2 = cy + (p2.yOffset + Math.sin(p2.angle) * (10 + b * 15)) * ys;
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
      }
      ctx.stroke();
      const sizeScale = Math.max(1, ys * 0.22);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.xPct += p.speed * VIZ.speed;
        if (p.xPct > 1) p.xPct = 0;
        p.angle += 0.015 * VIZ.speed * (1 + tr);
        const x = p.xPct * vw;
        const y =
          cy +
          (p.yOffset + Math.sin(p.angle * p.noiseFreq) * (12 + b * 20)) * ys;
        ctx.fillStyle = pal[i % pal.length] + hex2(0.3 + m * 0.7);
        ctx.beginPath();
        ctx.arc(x, y, p.size * (1 + m * 0.5) * sizeScale, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },
  {
    name: "Symmetric Waves",
    render(ctx, t, b, m, tr, vw, vh, paletteIndex) {
      const cy = vh / 2;
      const ys = yScale(vh);
      const pal = palettes[paletteIndex].colors;
      const step = vh > 80 ? 8 : 12;
      for (let l = 0; l < 3; l++) {
        const amp = (8 + l * 6) * (0.6 + b * 1.4) * ys;
        const speedOffset = t * (1.2 + l * 0.4) * VIZ.speed;
        const freq = 0.004 + l * 0.002;
        const gradient = ctx.createLinearGradient(0, 0, vw, 0);
        gradient.addColorStop(0, pal[l % pal.length]);
        gradient.addColorStop(0.5, pal[(l + 1) % pal.length]);
        gradient.addColorStop(1, pal[(l + 2) % pal.length]);
        ctx.lineWidth = (1.2 + m * 2) * Math.min(2.4, Math.max(1, ys * 0.18));
        ctx.strokeStyle = gradient;
        ctx.globalAlpha = 0.35 + l * 0.15 + b * 0.3;
        ctx.beginPath();
        ctx.moveTo(0, cy);
        for (let x = 0; x <= vw; x += step) {
          const w = Math.sin(x * freq + speedOffset) * Math.cos(x * 0.001) * amp;
          const j = Math.cos(x * 0.04 - speedOffset * 2) * (2 * tr) * ys;
          ctx.lineTo(x, cy + w + j);
        }
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, cy);
        for (let x = 0; x <= vw; x += step) {
          const w = Math.sin(x * freq + speedOffset) * Math.cos(x * 0.001) * amp;
          const j = Math.cos(x * 0.04 - speedOffset * 2) * (2 * tr) * ys;
          ctx.lineTo(x, cy - (w + j));
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  },
  {
    name: "Laser Strings",
    render(ctx, t, b, m, tr, vw, vh, paletteIndex) {
      const cy = vh / 2;
      const ys = yScale(vh);
      const pal = palettes[paletteIndex].colors;
      const n = 4;
      const step = vh > 80 ? 6 : 10;
      for (let i = 0; i < n; i++) {
        const stringY = cy + (i - (n - 1) / 2) * 12 * ys;
        const amp = (2 + i * 2) * b * VIZ.intensity * 5 * ys;
        const freqCount = 2 + Math.floor(m * 3);
        ctx.beginPath();
        ctx.moveTo(0, stringY);
        for (let x = 0; x <= vw; x += step) {
          const nx = x / vw;
          const env = Math.sin(Math.PI * nx);
          const osc = Math.sin(nx * Math.PI * freqCount - t * 4 * VIZ.speed);
          const j = Math.cos(x * 0.05 + t * 10) * tr * 1.5 * ys;
          ctx.lineTo(x, stringY + osc * amp * env + j * env);
        }
        ctx.lineWidth = (1 + m * 1.5) * Math.min(2.2, Math.max(1, ys * 0.16));
        ctx.strokeStyle = pal[i % pal.length] + "d0";
        ctx.stroke();
      }
    },
  },
  {
    name: "Liquid Aura",
    render(ctx, t, b, m, tr, vw, vh, paletteIndex) {
      const cx = vw / 2;
      const cy = vh / 2;
      const pal = palettes[paletteIndex].colors;
      const numShapes = 3;
      for (let s = 0; s < numShapes; s++) {
        const phase = s * (Math.PI / 1.5);
        const sizeFactor = 1 - s * 0.22;
        const baseRadX = vw * 0.38 * sizeFactor * (1 + b * 0.12);
        const baseRadY = vh * 0.36 * sizeFactor * (1 + b * 0.08);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(baseRadX / baseRadY, 1);
        ctx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const angle = (i / 60) * Math.PI * 2;
          const sm = (1 + s * 0.4) * VIZ.speed;
          const n1 = Math.sin(angle * 3 - t * 1.4 * sm + phase) * (6 + b * 8);
          const n2 = Math.cos(angle * 5 + t * 2.2 * sm - phase) * (3 + tr * 6);
          const n3 = Math.sin(angle * 2 + t * 0.4) * (2 + m * 4);
          const r = baseRadY + n1 + n2 + n3;
          const x = Math.cos(angle) * r;
          const y = Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        const color = pal[s % pal.length];
        const aMax = 0.15 + 0.08 * (numShapes - s) + b * 0.08;
        const g = ctx.createRadialGradient(0, 0, baseRadY * 0.1, 0, 0, baseRadY * 1.15);
        g.addColorStop(0, color + hex2(aMax));
        g.addColorStop(0.5, color + hex2(aMax * 0.5));
        g.addColorStop(1, color + "00");
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
      }
    },
  },
  {
    name: "Meteor Sparks",
    init(vw, vh) {
      (this as unknown as { sparks: Spark[] }).sparks = [];
      const areaScale = Math.sqrt((vw * vh) / (360 * COMPACT_H));
      const n = Math.round(Math.min(80, Math.max(18, 18 * areaScale)));
      for (let i = 0; i < n; i++) {
        (this as unknown as { sparks: Spark[] }).sparks.push({
          x: Math.random(),
          y: 0.1 + Math.random() * 0.8,
          len: 10 + Math.random() * 40,
          speed: 0.004 + Math.random() * 0.012,
          colIdx: Math.floor(Math.random() * 4),
        });
      }
    },
    render(ctx, _t, b, m, tr, vw, vh, paletteIndex) {
      const sparks = (this as unknown as { sparks: Spark[] }).sparks;
      const pal = palettes[paletteIndex].colors;
      const ys = yScale(vh);
      const lenScale = Math.max(1, ys * 0.28);
      const sizeScale = Math.max(1, ys * 0.18);
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        s.x += s.speed * VIZ.speed * (1 + b * 1.5);
        if (s.x > 1.05) {
          s.x = -0.05;
          s.y = 0.15 + Math.random() * 0.7;
        }
        const ax = s.x * vw;
        const ay = s.y * vh;
        const len = s.len * (1 + tr * 1.5) * lenScale;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax - len, ay);
        ctx.strokeStyle = pal[s.colIdx % pal.length] + hex2(0.2 + m * 0.7);
        ctx.lineWidth = (1 + tr * 2) * Math.min(2.4, sizeScale);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ax, ay, 2 * (1 + tr) * sizeScale, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff" + hex2(0.2 + m * 0.7);
        ctx.fill();
      }
    },
  },
  {
    name: "Dot Matrix",
    fullRedraw: true,
    init(vw, vh) {
      const target = 2200;
      const gap = Math.max(5, Math.sqrt((vw * vh) / target));
      const cols = Math.max(10, Math.floor(vw / gap));
      const rows = Math.max(4, Math.floor(vh / gap));
      const count = cols * rows;
      const dotR = Math.max(0.75, gap * 0.26);
      (this as unknown as { dotMatrix: DotMatrixState }).dotMatrix = {
        gap,
        dotR,
        cols,
        rows,
        cells: Array.from({ length: count }, () => ({
          lit: Math.random() < 0.05,
          timer: Math.floor(Math.random() * 120),
        })),
      };
    },
    render(ctx, _t, b, m, tr, _vw, _vh, paletteIndex) {
      const dm = getDotMatrixState(this);
      const pal = palettes[paletteIndex].colors;
      const { gap, dotR, cols, cells } = dm;
      const activity = (0.2 + b * 0.3 + m * 0.2 + tr * 0.15) * VIZ.intensity;
      const dimAlpha = 0.06;
      const bright = Math.min(1, 0.45 + m * 0.35 + b * 0.2);
      const palLen = pal.length;
      const useRects = dotR <= 2.2;

      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        cell.timer -= 0.35 + activity * 0.12;
        if (cell.timer <= 0) {
          cell.lit = !cell.lit;
          const base = cell.lit ? 8 : 70;
          const spread = cell.lit ? 10 : 90;
          cell.timer = Math.floor(
            (base + Math.random() * spread) /
              (VIZ.speed * (0.3 + activity * 0.2)),
          );
        }
      }

      for (let pass = 0; pass < 2; pass++) {
        const litPass = pass === 1;
        for (let p = 0; p < palLen; p++) {
          ctx.beginPath();
          ctx.fillStyle = pal[p] + hex2(litPass ? bright : dimAlpha);
          for (let i = 0; i < cells.length; i++) {
            if (cells[i].lit !== litPass) continue;
            const c = i % cols;
            const r = (i / cols) | 0;
            if ((c + r) % palLen !== p) continue;
            const x = c * gap + gap * 0.5;
            const y = r * gap + gap * 0.5;
            if (useRects) {
              const s = (litPass ? dotR * 1.05 : dotR) * 2;
              ctx.rect(x - s / 2, y - s / 2, s, s);
            } else {
              ctx.moveTo(x + dotR, y);
              ctx.arc(x, y, litPass ? dotR * 1.05 : dotR, 0, Math.PI * 2);
            }
          }
          ctx.fill();
        }
      }
    },
  },
];

export function runSynth(
  audioPaused: boolean,
  state: { synthT: number; bass: number; mid: number; treble: number },
): void {
  if (audioPaused) {
    state.bass += -state.bass * 0.08;
    state.mid += -state.mid * 0.08;
    state.treble += -state.treble * 0.08;
    return;
  }
  state.synthT += 0.015 * VIZ.speed * (VIZ.bpm / 120);
  const rb = Math.abs(Math.sin(state.synthT * 1.8) * Math.cos(state.synthT * 0.5));
  state.bass = Math.min(1.8, (rb * 0.85 + 0.1) * VIZ.intensity * VIZ.bassBias);
  const rm = Math.abs(Math.cos(state.synthT * 1.2) + Math.sin(state.synthT * 0.65)) / 2;
  state.mid = Math.min(1.8, (rm * 0.75 + 0.15) * VIZ.intensity);
  const rt = Math.abs(Math.sin(state.synthT * 4.5) * Math.cos(state.synthT * 7.2));
  state.treble = Math.min(1.8, (rt * 0.7 + 0.1) * VIZ.intensity * VIZ.trebleBias);
}
