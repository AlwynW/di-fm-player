import type { Channel, NowPlayingMap, TrackInfo } from "../types";
import { NowPlaying } from "./NowPlaying";
import { Controls } from "./Controls";
import { ChannelList } from "./ChannelList";

interface PlayerViewProps {
  channels: Channel[];
  nowPlaying: NowPlayingMap;
}

export function PlayerView({ channels, nowPlaying }: PlayerViewProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <section className="px-4 pt-4 pb-3">
        <NowPlaying channels={channels} nowPlaying={nowPlaying} />
        <Controls />
      </section>
      <div className="px-4 pb-1">
        <div className="text-[10px] font-bold uppercase tracking-widest text-faint">
          Favorites
        </div>
      </div>
      <ChannelList channels={channels} nowPlaying={nowPlaying} />
    </div>
  );
}

export type { TrackInfo };
