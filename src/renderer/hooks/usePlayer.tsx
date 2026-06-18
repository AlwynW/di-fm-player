import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Channel, PlayState } from "../types";
import { getStorageItem, setStorageItem } from "../lib/storage";

interface PlayerContextValue {
  audioRef: React.RefObject<HTMLAudioElement | null>;
  current: string | null;
  playState: PlayState;
  playChannel: (key: string) => void;
  togglePlay: () => void;
  stopPlayback: () => void;
  selectChannel: (key: string) => void;
  restoreLastChannel: (channels: Channel[]) => void;
  clearSelection: () => void;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({
  channels,
  children,
}: {
  channels: Channel[];
  children: ReactNode;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [playState, setPlayState] = useState<PlayState>("paused");

  const playChannel = useCallback(
    (key: string) => {
      const ch = channels.find((c) => c.key === key);
      if (!ch || !audioRef.current) return;
      setCurrent(key);
      setStorageItem("lastChannel", key);
      const audio = audioRef.current;
      audio.src = ch.streamUrl;
      audio.load();
      setPlayState("loading");
      audio.play().catch((err) => {
        console.error("play failed:", err);
        setPlayState("paused");
      });
    },
    [channels],
  );

  const stopPlayback = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.src = "";
  }, []);

  const togglePlay = useCallback(() => {
    if (!current) return;
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      playChannel(current);
    } else {
      stopPlayback();
      setPlayState("paused");
    }
  }, [current, playChannel, stopPlayback]);

  const selectChannel = useCallback(
    (key: string) => {
      playChannel(key);
    },
    [playChannel],
  );

  const restoreLastChannel = useCallback(
    (channelList: Channel[]) => {
      const last = getStorageItem("lastChannel", null);
      if (last && channelList.some((c) => c.key === last)) {
        setCurrent(last);
        setPlayState("paused");
      }
    },
    [],
  );

  const clearSelection = useCallback(() => {
    stopPlayback();
    setCurrent(null);
    setPlayState("paused");
  }, [stopPlayback]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onPlaying = () => setPlayState("playing");
    const onWaiting = () => setPlayState("loading");
    const onPause = () => {
      if (audio.src) setPlayState("paused");
    };
    const onError = () => {
      if (current && audio.src) setPlayState("paused");
    };

    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
    };
  }, [current]);

  return (
    <PlayerContext.Provider
      value={{
        audioRef,
        current,
        playState,
        playChannel,
        togglePlay,
        stopPlayback,
        selectChannel,
        restoreLastChannel,
        clearSelection,
      }}
    >
      {children}
      <audio ref={audioRef} crossOrigin="anonymous" />
    </PlayerContext.Provider>
  );
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
  return ctx;
}
