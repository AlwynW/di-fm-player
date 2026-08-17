import { useState } from "react";
import type { Channel, NowPlayingMap, TrackInfo } from "../types";
import { NowPlaying } from "./NowPlaying";
import { Controls } from "./Controls";
import { ChannelList } from "./ChannelList";
import { ExplorePanel } from "./ExplorePanel";
import { ChannelTabBar, type ChannelTab } from "./ChannelTabBar";
import { SongsPanel } from "./SongsPanel";

interface PlayerViewProps {
  channels: Channel[];
  exploreChannels: Channel[];
  playableChannels: Channel[];
  nowPlaying: NowPlayingMap;
}

export function PlayerView({
  channels,
  exploreChannels,
  playableChannels,
  nowPlaying,
}: PlayerViewProps) {
  const [tab, setTab] = useState<ChannelTab>("favorites");

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <section className="px-4 pt-4 pb-3">
        <NowPlaying channels={playableChannels} nowPlaying={nowPlaying} />
        <Controls />
      </section>
      <div className="px-4 pb-2">
        <ChannelTabBar active={tab} onChange={setTab} />
      </div>
      {tab === "favorites" ? (
        <ChannelList channels={channels} nowPlaying={nowPlaying} />
      ) : tab === "explore" ? (
        <ExplorePanel channels={exploreChannels} nowPlaying={nowPlaying} />
      ) : (
        <SongsPanel channels={playableChannels} />
      )}
    </div>
  );
}

export type { TrackInfo };
