import { useEffect, useMemo, useRef, useState } from "react";
import { useChannels, useExploreCatalog, useListenStatsQuery, useNowPlaying } from "./hooks/useChannels";
import { PlayerProvider, usePlayer } from "./hooks/usePlayer";
import { useListenStats } from "./hooks/useListenStats";
import { MiniPlayerProvider, useMiniPlayer } from "./hooks/useMiniPlayer";
import { TitleBar } from "./components/TitleBar";
import { Onboarding } from "./components/Onboarding";
import { PlayerView } from "./components/Player";
import { MiniPlayer } from "./components/MiniPlayer";
import { ListenStatsView } from "./components/ListenStatsView";
import { ToastProvider } from "./components/Toast";
import { FindTrackMenuProvider } from "./components/FindTrackMenu";
import { mergePlayableChannels } from "./lib/channels";
import type { Channel } from "./types";

function PlayerShell({
  channels,
  exploreChannels,
  playableChannels,
  hasChannels,
}: {
  channels: Channel[];
  exploreChannels: Channel[];
  playableChannels: Channel[];
  hasChannels: boolean;
}) {
  const { data: nowPlaying = {} } = useNowPlaying(hasChannels);
  const { restoreLastChannel, playState, current } = usePlayer();
  const { miniPlayer, setMiniPlayer } = useMiniPlayer();
  const restored = useRef(false);
  const [statsOpen, setStatsOpen] = useState(false);

  useListenStatsQuery(hasChannels);
  useListenStats(playState, current, playableChannels);

  useEffect(() => {
    if (hasChannels && !restored.current) {
      restoreLastChannel(channels);
      restored.current = true;
    }
  }, [hasChannels, channels, restoreLastChannel]);

  useEffect(() => {
    if (!hasChannels && miniPlayer) {
      void setMiniPlayer(false);
    }
  }, [hasChannels, miniPlayer, setMiniPlayer]);

  if (miniPlayer && hasChannels) {
    return (
      <div className="h-screen overflow-hidden">
        <MiniPlayer
          channels={playableChannels}
          nowPlaying={nowPlaying}
          onExpand={() => void setMiniPlayer(false)}
        />
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col">
      <TitleBar
        showManageMenu={hasChannels && !statsOpen}
        onOpenStats={() => setStatsOpen(true)}
      />
      {statsOpen ? (
        <ListenStatsView onBack={() => setStatsOpen(false)} />
      ) : hasChannels ? (
        <PlayerView
          channels={channels}
          exploreChannels={exploreChannels}
          playableChannels={playableChannels}
          nowPlaying={nowPlaying}
        />
      ) : (
        <Onboarding />
      )}
    </div>
  );
}

function AppContent() {
  const { data: channels, isLoading } = useChannels();
  const channelList = channels ?? [];
  const hasChannels = channelList.length > 0;
  const { data: exploreData } = useExploreCatalog(hasChannels);
  const exploreChannels = exploreData ?? [];

  const playableChannels = useMemo(
    () => mergePlayableChannels(channelList, exploreChannels),
    [channelList, exploreChannels],
  );

  if (isLoading) {
    return (
      <div className="flex h-screen flex-col">
        <TitleBar showManageMenu={false} />
        <div className="flex flex-1 items-center justify-center text-sm text-muted">
          Loading…
        </div>
      </div>
    );
  }

  return (
    <PlayerProvider channels={playableChannels}>
      <PlayerShell
        channels={channelList}
        exploreChannels={exploreChannels}
        playableChannels={playableChannels}
        hasChannels={hasChannels}
      />
    </PlayerProvider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <FindTrackMenuProvider>
        <MiniPlayerProvider>
          <AppContent />
        </MiniPlayerProvider>
      </FindTrackMenuProvider>
    </ToastProvider>
  );
}
