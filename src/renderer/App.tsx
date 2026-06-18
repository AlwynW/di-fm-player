import { useEffect, useRef } from "react";
import { useChannels, useNowPlaying } from "./hooks/useChannels";
import { PlayerProvider, usePlayer } from "./hooks/usePlayer";
import { MiniPlayerProvider, useMiniPlayer } from "./hooks/useMiniPlayer";
import { TitleBar } from "./components/TitleBar";
import { Onboarding } from "./components/Onboarding";
import { PlayerView } from "./components/Player";
import { MiniPlayer } from "./components/MiniPlayer";
import { ToastProvider } from "./components/Toast";
import type { Channel } from "./types";

function PlayerShell({
  channels,
  hasChannels,
}: {
  channels: Channel[];
  hasChannels: boolean;
}) {
  const { data: nowPlaying = {} } = useNowPlaying(hasChannels);
  const { restoreLastChannel } = usePlayer();
  const { miniPlayer, setMiniPlayer } = useMiniPlayer();
  const restored = useRef(false);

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
          channels={channels}
          nowPlaying={nowPlaying}
          onExpand={() => void setMiniPlayer(false)}
        />
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col">
      <TitleBar showManageMenu={hasChannels} />
      {hasChannels ? (
        <PlayerView channels={channels} nowPlaying={nowPlaying} />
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
    <PlayerProvider channels={channelList}>
      <PlayerShell channels={channelList} hasChannels={hasChannels} />
    </PlayerProvider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <MiniPlayerProvider>
        <AppContent />
      </MiniPlayerProvider>
    </ToastProvider>
  );
}
