import type { Channel, NowPlayingMap } from "../types";
import { ChannelRow } from "./ChannelRow";

interface ChannelListProps {
  channels: Channel[];
  nowPlaying: NowPlayingMap;
}

export function ChannelList({ channels, nowPlaying }: ChannelListProps) {
  return (
    <main className="di-scroll flex-1 overflow-y-auto px-2 pb-3 pt-1">
      {channels.map((ch) => (
        <ChannelRow
          key={ch.key}
          channel={ch}
          track={nowPlaying[ch.baseKey]}
        />
      ))}
    </main>
  );
}
