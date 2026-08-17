// TSL's generated node types are too strict for shader graphs; runtime API is JS.
// @ts-nocheck
import {
  Fn,
  Loop,
  abs,
  atan,
  clamp,
  cos,
  dot,
  float,
  floor,
  fract,
  hash,
  length,
  max,
  min,
  mix,
  pow,
  sin,
  smoothstep,
  step,
  uv,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import type { VizUniforms } from "./uniforms";

function palColor(u: VizUniforms, t: ReturnType<typeof float>) {
  return mix(
    mix(mix(u.uPal0, u.uPal1, step(0.25, t)), u.uPal2, step(0.5, t)),
    u.uPal3,
    step(0.75, t),
  );
}

function bars(u: VizUniforms) {
  return Fn(() => {
    const p = uv();
    const nBars = float(64);
    const idx = floor(p.x.mul(nBars));
    const local = fract(p.x.mul(nBars));
    const gap = float(0.22);
    const mask = step(gap.mul(0.5), local).mul(
      step(local, float(1).sub(gap.mul(0.5))),
    );
    const samp = idx.add(0.5).div(nBars);
    const spec = u.uSpectrum.sample(vec2(pow(samp, 1.35), 0.5)).x;
    const h = max(pow(spec, 0.7).mul(0.86), 0.012);
    const y = abs(p.y.sub(0.5));
    const body = smoothstep(h.mul(0.5).add(0.004), h.mul(0.5), y);
    const col = palColor(u, samp);
    const alpha = body.mul(mask).mul(float(0.55).add(spec.mul(0.45)));
    return vec4(col.mul(alpha), 1);
  })();
}

function neonParticles(u: VizUniforms) {
  return Fn(() => {
    const p = uv();
    const res = u.uResolution;
    const aspect = res.x.div(max(res.y, 1));
    const col = vec3(0).toVar();
    Loop(48, ({ i }) => {
      const seed = float(i).mul(19.17).add(2.3);
      const h1 = hash(seed);
      const h2 = hash(seed.add(7.1));
      const h3 = hash(seed.add(13.7));
      const speed = float(0.04).add(h1.mul(0.08));
      const px = fract(h2.add(u.uTime.mul(speed)));
      const wobble = sin(u.uTime.mul(1.2).add(h3.mul(6.28))).mul(
        float(0.04).add(u.uBass.mul(0.08)),
      );
      const py = float(0.5).add(h3.sub(0.5).mul(0.55)).add(wobble);
      const pos = vec2(px, py);
      const q = vec2(p.x.mul(aspect), p.y);
      const c = vec2(pos.x.mul(aspect), pos.y);
      const d = length(q.sub(c));
      const radius = float(0.004)
        .add(h1.mul(0.006))
        .add(u.uMid.mul(0.004))
        .mul(min(aspect, 1.6));
      const glow = smoothstep(radius.mul(3.2), float(0), d);
      const tint = palColor(u, h2);
      col.addAssign(
        tint.mul(glow).mul(float(0.35).add(u.uMid.mul(0.65))),
      );
    });
    return vec4(col, 1);
  })();
}

function symmetricWaves(u: VizUniforms) {
  return Fn(() => {
    const p = uv();
    const res = u.uResolution;
    const px = float(1.6).div(max(res.y, 1));
    const col = vec3(0).toVar();
    Loop(3, ({ i }) => {
      const fi = float(i);
      const amp = float(0.06)
        .add(fi.mul(0.045))
        .mul(float(0.6).add(u.uBass.mul(1.4)));
      const freq = float(8).add(fi.mul(3.2));
      const speed = u.uTime.mul(float(1.2).add(fi.mul(0.4)));
      const yOff = sin(p.x.mul(freq).add(speed))
        .mul(cos(p.x.mul(1.8)))
        .mul(amp)
        .add(cos(p.x.mul(18).sub(speed.mul(2))).mul(u.uTreble.mul(0.012)));
      const d1 = abs(p.y.sub(0.5).sub(yOff));
      const d2 = abs(p.y.sub(0.5).add(yOff));
      const width = px.mul(float(1.2).add(u.uMid.mul(2)));
      const line = smoothstep(width.mul(2.4), float(0), d1).add(
        smoothstep(width.mul(2.4), float(0), d2),
      );
      const tint = palColor(u, fi.div(3).add(p.x.mul(0.2)));
      col.addAssign(
        tint.mul(line).mul(float(0.35).add(fi.mul(0.15)).add(u.uBass.mul(0.3))),
      );
    });
    return vec4(min(col, vec3(1)), 1);
  })();
}

function laserStrings(u: VizUniforms) {
  return Fn(() => {
    const p = uv();
    const res = u.uResolution;
    const px = float(1.8).div(max(res.y, 1));
    const col = vec3(0).toVar();
    Loop(4, ({ i }) => {
      const fi = float(i);
      const stringY = float(0.5).add(fi.sub(1.5).mul(0.09));
      const amp = float(0.012)
        .add(fi.mul(0.01))
        .mul(u.uBass.mul(1.2).add(0.08));
      const freqCount = float(2).add(u.uMid.mul(3));
      const env = sin(p.x.mul(3.14159));
      const osc = sin(p.x.mul(3.14159).mul(freqCount).sub(u.uTime.mul(4)));
      const j = cos(p.x.mul(28).add(u.uTime.mul(10))).mul(u.uTreble.mul(0.01));
      const y = stringY.add(osc.mul(amp).mul(env).add(j.mul(env)));
      const d = abs(p.y.sub(y));
      const width = px.mul(float(1).add(u.uMid.mul(1.5)));
      const line = smoothstep(width.mul(2.2), float(0), d);
      const tint = palColor(u, fi.div(4));
      col.addAssign(tint.mul(line).mul(0.9));
    });
    return vec4(min(col, vec3(1)), 1);
  })();
}

function liquidAura(u: VizUniforms) {
  return Fn(() => {
    const p = uv().sub(0.5);
    const res = u.uResolution;
    const aspect = res.x.div(max(res.y, 1));
    const q = vec2(p.x.mul(aspect), p.y);
    const ang = atan(q.y, q.x);
    const rad = length(q);
    const col = vec3(0).toVar();
    Loop(3, ({ i }) => {
      const fi = float(i);
      const phase = fi.mul(2.094);
      const size = float(0.42).sub(fi.mul(0.09)).mul(float(1).add(u.uBass.mul(0.12)));
      const n1 = sin(ang.mul(3).sub(u.uTime.mul(1.4).add(phase))).mul(
        float(0.04).add(u.uBass.mul(0.05)),
      );
      const n2 = cos(ang.mul(5).add(u.uTime.mul(2.2).sub(phase))).mul(
        float(0.02).add(u.uTreble.mul(0.04)),
      );
      const n3 = sin(ang.mul(2).add(u.uTime.mul(0.4))).mul(
        float(0.015).add(u.uMid.mul(0.03)),
      );
      const edge = abs(rad.sub(size.add(n1).add(n2).add(n3)));
      const glow = smoothstep(0.18, 0, edge).mul(
        float(0.22).sub(fi.mul(0.04)).add(u.uBass.mul(0.08)),
      );
      const tint = palColor(u, fi.div(3));
      col.addAssign(tint.mul(glow).mul(smoothstep(0.85, 0.1, rad)));
    });
    return vec4(col, 1);
  })();
}

function meteorSparks(u: VizUniforms) {
  return Fn(() => {
    const p = uv();
    const res = u.uResolution;
    const aspect = res.x.div(max(res.y, 1));
    const col = vec3(0).toVar();
    Loop(28, ({ i }) => {
      const seed = float(i).mul(11.3).add(1.7);
      const h1 = hash(seed);
      const h2 = hash(seed.add(3.9));
      const h3 = hash(seed.add(8.2));
      const speed = float(0.18).add(h1.mul(0.35)).mul(float(1).add(u.uBass.mul(1.5)));
      const px = fract(h2.add(u.uTime.mul(speed)));
      const py = float(0.12).add(h3.mul(0.76));
      const len = float(0.04).add(h1.mul(0.1)).mul(float(1).add(u.uTreble.mul(1.5)));
      const q = vec2(p.x.mul(aspect), p.y);
      const head = vec2(px.mul(aspect), py);
      const dir = vec2(len.mul(aspect), 0);
      const pa = q.sub(head);
      const h = clamp(dot(pa, dir).div(max(dot(dir, dir), 1e-5)), 0, 1);
      const d = length(pa.sub(dir.mul(h)));
      const width = float(0.0016).add(u.uTreble.mul(0.0012));
      const streak = smoothstep(width.mul(2.4), float(0), d).mul(
        float(1).sub(h).mul(1.2),
      );
      const tint = palColor(u, h2);
      col.addAssign(tint.mul(streak).mul(float(0.25).add(u.uMid.mul(0.7))));
      const core = smoothstep(width.mul(3.5), float(0), length(q.sub(head)));
      col.addAssign(vec3(1).mul(core).mul(float(0.2).add(u.uMid.mul(0.6))));
    });
    return vec4(min(col, vec3(1)), 1);
  })();
}

function dotMatrix(u: VizUniforms) {
  return Fn(() => {
    const p = uv();
    const res = u.uResolution;
    const cellPx = max(float(10), length(res).div(48));
    const cell = p.mul(res).div(cellPx);
    const id = floor(cell);
    const f = fract(cell);
    const seed = id.x.mul(13.13).add(id.y.mul(47.79));
    const h = hash(seed);
    const activity = float(0.2)
      .add(u.uBass.mul(0.3))
      .add(u.uMid.mul(0.2))
      .add(u.uTreble.mul(0.15));
    const blink = fract(h.add(u.uTime.mul(float(0.12).add(activity.mul(0.25)))));
    const lit = float(1).sub(step(float(0.1).add(activity.mul(0.08)), blink));
    const d = length(f.sub(0.5));
    const dim = smoothstep(0.34, 0.16, d).mul(0.07);
    const bright = smoothstep(0.3, 0.12, d).mul(
      float(0.45).add(u.uMid.mul(0.35)).add(u.uBass.mul(0.2)),
    );
    const tint = palColor(u, fract(id.x.add(id.y).mul(0.21)));
    const alpha = dim.add(bright.mul(lit));
    return vec4(tint.mul(alpha), 1);
  })();
}

export function createShaderNodes(u: VizUniforms) {
  return [bars(u), neonParticles(u), symmetricWaves(u), laserStrings(u), liquidAura(u), meteorSparks(u), dotMatrix(u)];
}
