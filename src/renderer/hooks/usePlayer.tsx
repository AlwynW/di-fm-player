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
  playNextChannel: () => void;
  playPreviousChannel: () => void;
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
    if (!current) {
      if (channels.length > 0) {
        playChannel(channels[0].key);
      }
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      playChannel(current);
    } else {
      stopPlayback();
      setPlayState("paused");
    }
  }, [channels, current, playChannel, stopPlayback]);

  const playAdjacentChannel = useCallback(
    (direction: 1 | -1) => {
      if (!channels.length) return;
      if (!current) {
        playChannel(
          channels[direction === 1 ? 0 : channels.length - 1].key,
        );
        return;
      }
      const index = channels.findIndex((channel) => channel.key === current);
      if (index === -1) {
        playChannel(channels[0].key);
        return;
      }
      const nextIndex =
        (index + direction + channels.length) % channels.length;
      playChannel(channels[nextIndex].key);
    },
    [channels, current, playChannel],
  );

  const playNextChannel = useCallback(
    () => playAdjacentChannel(1),
    [playAdjacentChannel],
  );

  const playPreviousChannel = useCallback(
    () => playAdjacentChannel(-1),
    [playAdjacentChannel],
  );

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
        playNextChannel,
        playPreviousChannel,
        stopPlayback,
        selectChannel,
        restoreLastChannel,
        clearSelection,
      }}
    >
      <PlayerTaskbarBridge channels={channels} />
      {children}
      <audio ref={audioRef} crossOrigin="anonymous" />
    </PlayerContext.Provider>
  );
}

function PlayerTaskbarBridge({ channels }: { channels: Channel[] }) {
  const { playState, current, togglePlay, playNextChannel, playPreviousChannel } =
    usePlayer();
  const toggleRef = useRef(togglePlay);
  const nextRef = useRef(playNextChannel);
  const prevRef = useRef(playPreviousChannel);

  toggleRef.current = togglePlay;
  nextRef.current = playNextChannel;
  prevRef.current = playPreviousChannel;

  useEffect(() => {
    window.difm.registerTaskbarHandler((action) => {
      switch (action) {
        case "prev":
          prevRef.current();
          break;
        case "next":
          nextRef.current();
          break;
        case "toggle":
          toggleRef.current();
          break;
      }
    });
    return () => window.difm.registerTaskbarHandler(null);
  }, []);

  useEffect(() => {
    const channel = channels.find((item) => item.key === current);
    const sync = () => {
      window.difm.syncTaskbarState({
        hasControls: channels.length > 0,
        isPlaying: playState === "playing" || playState === "loading",
        tooltip: channel?.name ?? "DI.FM Player",
      });
    };

    sync();
    window.addEventListener("difm:taskbar-request-sync", sync);
    return () =>
      window.removeEventListener("difm:taskbar-request-sync", sync);
  }, [playState, current, channels]);

  return null;
}

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used within PlayerProvider");
  return ctx;
}
