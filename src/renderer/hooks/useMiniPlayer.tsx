import { useCallback, useEffect, useState, createContext, useContext, type ReactNode } from "react";
import { difm } from "../lib/difm";
import { getStorageItem, setStorageItem } from "../lib/storage";

function readMiniPlayerPreference(): boolean {
  return getStorageItem("miniPlayer", "false") === "true";
}

interface MiniPlayerContextValue {
  miniPlayer: boolean;
  synced: boolean;
  setMiniPlayer: (enabled: boolean) => Promise<void>;
  toggleMiniPlayer: () => Promise<void>;
}

const MiniPlayerContext = createContext<MiniPlayerContextValue | null>(null);

export function MiniPlayerProvider({ children }: { children: ReactNode }) {
  const [miniPlayer, setMiniPlayerState] = useState(readMiniPlayerPreference);
  const [synced, setSynced] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const enabled = readMiniPlayerPreference();
      await difm.setMiniPlayer(enabled);
      if (!cancelled) {
        setMiniPlayerState(enabled);
        setSynced(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setMiniPlayer = useCallback(async (enabled: boolean) => {
    await difm.setMiniPlayer(enabled);
    setStorageItem("miniPlayer", String(enabled));
    setMiniPlayerState(enabled);
  }, []);

  const toggleMiniPlayer = useCallback(async () => {
    await setMiniPlayer(!miniPlayer);
  }, [miniPlayer, setMiniPlayer]);

  return (
    <MiniPlayerContext.Provider
      value={{ miniPlayer, synced, setMiniPlayer, toggleMiniPlayer }}
    >
      {children}
    </MiniPlayerContext.Provider>
  );
}

export function useMiniPlayer(): MiniPlayerContextValue {
  const ctx = useContext(MiniPlayerContext);
  if (!ctx) throw new Error("useMiniPlayer must be used within MiniPlayerProvider");
  return ctx;
}
