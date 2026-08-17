import {
  NodeMaterial,
  QuadMesh,
  WebGPURenderer,
} from "three/webgpu";
import type { AnalyserFrame } from "../analyser";
import { createShaderNodes } from "./shaders";
import {
  createVizUniforms,
  updateVizUniforms,
  type VizUniforms,
} from "./uniforms";

export interface GpuVisualizer {
  setMode: (mode: number) => void;
  update: (
    frame: AnalyserFrame,
    paletteIndex: number,
    timeSec: number,
    width: number,
    height: number,
  ) => void;
  resize: (width: number, height: number) => void;
  render: () => void;
  dispose: () => void;
}

export async function createGpuVisualizer(
  canvas: HTMLCanvasElement,
): Promise<GpuVisualizer> {
  const renderer = new WebGPURenderer({
    canvas,
    antialias: false,
    alpha: false,
    depth: false,
  });
  renderer.setClearColor(0x000000, 1);
  await renderer.init();

  const uniforms: VizUniforms = createVizUniforms();
  const shaders = createShaderNodes(uniforms);

  const material = new NodeMaterial();
  material.toneMapped = false;
  material.depthTest = false;
  material.depthWrite = false;
  material.fog = false;
  material.fragmentNode = shaders[0];

  const quad = new QuadMesh(material);
  let currentMode = 0;

  const setMode = (mode: number) => {
    const next = ((mode % shaders.length) + shaders.length) % shaders.length;
    if (next === currentMode) return;
    currentMode = next;
    material.fragmentNode = shaders[next];
    material.needsUpdate = true;
  };

  const resize = (width: number, height: number) => {
    if (width < 1 || height < 1) return;
    const area = width * height;
    const dprCap = area > 700_000 ? 1 : area > 250_000 ? 1.25 : 2;
    const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
  };

  const update = (
    frame: AnalyserFrame,
    paletteIndex: number,
    timeSec: number,
    width: number,
    height: number,
  ) => {
    updateVizUniforms(uniforms, frame, paletteIndex, timeSec, width, height);
  };

  const render = () => {
    quad.render(renderer);
  };

  const dispose = () => {
    renderer.setAnimationLoop(null);
    uniforms.spectrumTexture.dispose();
    material.dispose();
    renderer.dispose();
  };

  return { setMode, update, resize, render, dispose };
}
