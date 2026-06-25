import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Channel, PlayState } from "../types";
import { difm } from "../lib/difm";

export function useListenStats(
  playState: PlayState,
  current: string | null,
  channels: Channel[],
) {
  const queryClient = useQueryClient();
  const prevPlayState = useRef<PlayState>("paused");
  const prevChannel = useRef<string | null>(null);
  const statsChain = useRef(Promise.resolve());

  useEffect(() => {
    const prevState = prevPlayState.current;
    const prevKey = prevChannel.current;
    const channel = current
      ? channels.find((c) => c.key === current)
      : undefined;

    statsChain.current = statsChain.current.then(async () => {
      let changed = false;

      if (prevKey && prevKey !== current) {
        await difm.statsPlaybackStopped();
        changed = true;
      }

      if (playState === "playing" && channel) {
        if (prevState !== "playing" || prevKey !== current) {
          await difm.statsPlaybackStarted(channel.key, channel.name);
          changed = true;
        }
      } else if (
        playState === "paused" &&
        prevState === "playing" &&
        current &&
        prevKey === current
      ) {
        await difm.statsPlaybackPaused();
        changed = true;
      }

      if (changed) {
        await queryClient.invalidateQueries({ queryKey: ["listenStats"] });
      }
    });

    prevPlayState.current = playState;
    prevChannel.current = current;
  }, [playState, current, channels, queryClient]);
}
