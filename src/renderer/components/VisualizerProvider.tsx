import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePlayer } from "../hooks/usePlayer";
import { useMiniPlayer } from "../hooks/useMiniPlayer";
import { useAudioAnalyser } from "../hooks/useAudioAnalyser";
import { difm } from "../lib/difm";
import { getStorageItem, setStorageItem } from "../lib/storage";
import { palettes } from "../viz/palettes";
import { vizEffects } from "../viz/effects";
import { useToast } from "./Toast";
import type { AnalyserFrame } from "../viz/analyser";

function readVizStagePreference(): boolean {
  return getStorageItem("vizStage", "false") === "true";
}

interface VisualizerContextValue {
  vizMode: number;
  vizPalette: number;
  vizStage: boolean;
  vizFullscreen: boolean;
  cycleMode: () => void;
  cyclePalette: () => void;
  setVizStage: (enabled: boolean) => Promise<void>;
  toggleVizStage: () => Promise<void>;
  setVizFullscreen: (enabled: boolean) => Promise<void>;
  toggleVizFullscreen: () => Promise<void>;
  getFrame: () => AnalyserFrame;
}

const VisualizerContext = createContext<VisualizerContextValue | null>(null);

export function VisualizerProvider({ children }: { children: ReactNode }) {
  const { audioRef, playState } = usePlayer();
  const { miniPlayer, synced } = useMiniPlayer();
  const isPlaying = playState === "playing";
  const { getFrame } = useAudioAnalyser(audioRef, isPlaying);
  const { showToast } = useToast();

  const [vizMode, setVizMode] = useState(() => {
    const m = parseInt(getStorageItem("vizMode", "0") ?? "0", 10);
    return m >= 0 && m <= vizEffects.length ? m : 0;
  });
  const [vizPalette, setVizPalette] = useState(() => {
    const p = parseInt(getStorageItem("vizPalette", "0") ?? "0", 10);
    return p >= 0 && p < palettes.length ? p : 0;
  });
  const [vizStage, setVizStageState] = useState(readVizStagePreference);
  const [vizFullscreen, setVizFullscreenState] = useState(false);

  useEffect(() => {
    if (!synced || miniPlayer) return;
    let cancelled = false;
    void (async () => {
      const enabled = readVizStagePreference();
      await difm.setVizStage(enabled);
      if (!cancelled) setVizStageState(enabled);
    })();
    return () => {
      cancelled = true;
    };
  }, [miniPlayer, synced]);

  useEffect(() => {
    return difm.onFullscreenChanged((enabled) => {
      setVizFullscreenState(enabled);
    });
  }, []);

  const cycleMode = useCallback(() => {
    const next = (vizMode + 1) % (vizEffects.length + 1);
    setVizMode(next);
    setStorageItem("vizMode", String(next));
    showToast(`Visualizer: ${next === 0 ? "Bars" : vizEffects[next - 1].name}`);
  }, [showToast, vizMode]);

  const cyclePalette = useCallback(() => {
    const next = (vizPalette + 1) % palettes.length;
    setVizPalette(next);
    setStorageItem("vizPalette", String(next));
    showToast(`Palette: ${palettes[next].name}`);
  }, [showToast, vizPalette]);

  const setVizFullscreen = useCallback(async (enabled: boolean) => {
    const next = await difm.setFullscreen(enabled);
    setVizFullscreenState(next);
  }, []);

  const setVizStage = useCallback(
    async (enabled: boolean) => {
      if (!enabled && vizFullscreen) {
        await setVizFullscreen(false);
      }
      await difm.setVizStage(enabled);
      setStorageItem("vizStage", String(enabled));
      setVizStageState(enabled);
    },
    [setVizFullscreen, vizFullscreen],
  );

  const toggleVizStage = useCallback(async () => {
    await setVizStage(!vizStage);
  }, [setVizStage, vizStage]);

  const toggleVizFullscreen = useCallback(async () => {
    if (!vizStage) await setVizStage(true);
    await setVizFullscreen(!vizFullscreen);
  }, [setVizFullscreen, setVizStage, vizFullscreen, vizStage]);

  return (
    <VisualizerContext.Provider
      value={{
        vizMode,
        vizPalette,
        vizStage,
        vizFullscreen,
        cycleMode,
        cyclePalette,
        setVizStage,
        toggleVizStage,
        setVizFullscreen,
        toggleVizFullscreen,
        getFrame,
      }}
    >
      {children}
    </VisualizerContext.Provider>
  );
}

export function useVisualizer(): VisualizerContextValue {
  const ctx = useContext(VisualizerContext);
  if (!ctx) throw new Error("useVisualizer must be used within VisualizerProvider");
  return ctx;
}
