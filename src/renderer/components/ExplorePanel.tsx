import { useMemo, useState } from "react";
import type { Channel, NowPlayingMap } from "../types";
import { useStarChannel } from "../hooks/useChannels";
import { useToast } from "./Toast";
import { ChannelRow } from "./ChannelRow";

interface ExplorePanelProps {
  channels: Channel[];
  nowPlaying: NowPlayingMap;
}

export function ExplorePanel({ channels, nowPlaying }: ExplorePanelProps) {
  const [query, setQuery] = useState("");
  const starMutation = useStarChannel();
  const { showToast } = useToast();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return channels;
    return channels.filter((ch) => ch.name.toLowerCase().includes(q));
  }, [channels, query]);

  const handleStar = async (baseKey: string) => {
    try {
      await starMutation.mutateAsync(baseKey);
      showToast("Added to favorites.");
    } catch (err) {
      showToast("Could not add channel.");
      console.error(err);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-4 pb-2 pt-1">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search channels…"
          className="w-full rounded-lg bg-surface px-3 py-1.5 text-sm text-fg placeholder:text-faint focus:outline-none"
        />
      </div>
      <main className="di-scroll flex-1 overflow-y-auto px-2 pb-3 pt-1">
        {filtered.length === 0 ? (
          <div className="px-2 py-4 text-center text-xs text-muted">
            {channels.length === 0
              ? "No channels to explore."
              : "No channels match your search."}
          </div>
        ) : (
          filtered.map((ch) => (
            <ChannelRow
              key={ch.key}
              channel={ch}
              track={nowPlaying[ch.baseKey]}
              starred={false}
              onToggleStar={() => void handleStar(ch.baseKey)}
            />
          ))
        )}
      </main>
    </div>
  );
}
