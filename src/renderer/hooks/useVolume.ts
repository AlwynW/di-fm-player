import { useCallback, useEffect, useState, type RefObject } from "react";
import { getStorageItem, setStorageItem } from "../lib/storage";

export function useVolume(audioRef: RefObject<HTMLAudioElement | null>) {
  const [volume, setVolumeState] = useState(() =>
    Number(getStorageItem("volume", "80")),
  );
  const [muted, setMuted] = useState(false);

  const applyVolume = useCallback(
    (value: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const v = value / 100;
      audio.volume = v;
      audio.muted = v === 0;
      setMuted(audio.muted);
    },
    [audioRef],
  );

  useEffect(() => {
    applyVolume(volume);
  }, [applyVolume, volume]);

  const setVolume = useCallback(
    (value: number) => {
      setVolumeState(value);
      applyVolume(value);
      setStorageItem("volume", String(value));
    },
    [applyVolume],
  );

  const toggleMute = useCallback(() => {
    if (volume === 0) {
      const restored = Number(getStorageItem("lastVolume", "80"));
      setVolume(restored);
    } else {
      setStorageItem("lastVolume", String(volume));
      setVolume(0);
    }
  }, [volume, setVolume]);

  return { volume, muted, setVolume, toggleMute };
}
