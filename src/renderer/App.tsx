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
import { VisualizerProvider, useVisualizer } from "./components/VisualizerProvider";
import { VisualizerStage } from "./components/VisualizerStage";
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
  const { vizStage, vizFullscreen, setVizStage } = useVisualizer();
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

  useEffect(() => {
    if (!hasChannels && vizStage) {
      void setVizStage(false);
    }
  }, [hasChannels, vizStage, setVizStage]);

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
      {!vizFullscreen && (
        <TitleBar
          showManageMenu={hasChannels && !statsOpen}
          onOpenStats={() => setStatsOpen(true)}
        />
      )}
      <div className="flex min-h-0 flex-1">
        {!vizFullscreen && (
          <div
            className={`flex h-full min-h-0 flex-col overflow-hidden ${
              vizStage && hasChannels
                ? "w-1/3 min-w-[300px]"
                : "min-w-0 flex-1"
            }`}
          >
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
        )}
        {vizStage && hasChannels && <VisualizerStage />}
      </div>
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
      <VisualizerProvider>
        <PlayerShell
          channels={channelList}
          exploreChannels={exploreChannels}
          playableChannels={playableChannels}
          hasChannels={hasChannels}
        />
      </VisualizerProvider>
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
