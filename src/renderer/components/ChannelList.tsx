import type { Channel, NowPlayingMap } from "../types";
import { useUnstarChannel } from "../hooks/useChannels";
import { usePlayer } from "../hooks/usePlayer";
import { removeStorageItem } from "../lib/storage";
import { useToast } from "./Toast";
import { ChannelRow } from "./ChannelRow";

interface ChannelListProps {
  channels: Channel[];
  nowPlaying: NowPlayingMap;
}

export function ChannelList({ channels, nowPlaying }: ChannelListProps) {
  const unstarMutation = useUnstarChannel();
  const { current, clearSelection } = usePlayer();
  const { showToast } = useToast();

  const handleUnstar = async (baseKey: string, streamKey: string) => {
    try {
      await unstarMutation.mutateAsync(baseKey);
      if (current === streamKey) {
        clearSelection();
        removeStorageItem("lastChannel");
      }
      showToast("Removed from favorites.");
    } catch (err) {
      showToast("Could not remove channel.");
      console.error(err);
    }
  };

  return (
    <main className="di-scroll flex-1 overflow-y-auto px-2 pb-3 pt-1">
      {channels.map((ch) => (
        <ChannelRow
          key={ch.key}
          channel={ch}
          track={nowPlaying[ch.baseKey]}
          starred
          onToggleStar={() => void handleUnstar(ch.baseKey, ch.key)}
        />
      ))}
    </main>
  );
}
