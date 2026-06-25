import type { Channel, TrackInfo } from "../types";
import { usePlayer } from "../hooks/usePlayer";
import { ArtworkStatsTooltip } from "./ArtworkStatsTooltip";
import { StarButton } from "./StarButton";

interface ChannelRowProps {
  channel: Channel;
  track?: TrackInfo;
  starred?: boolean;
  onToggleStar?: () => void;
}

export function ChannelRow({
  channel,
  track,
  starred,
  onToggleStar,
}: ChannelRowProps) {
  const { current, selectChannel } = usePlayer();
  const active = current === channel.key;
  const showStar = onToggleStar !== undefined;

  return (
    <button
      type="button"
      onClick={() => selectChannel(channel.key)}
      className={`group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-hover ${
        active ? "bg-accent/12 ring-1 ring-accent/40" : ""
      }`}
    >
      <ArtworkStatsTooltip channelKey={channel.key} placement="right">
        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-surface ring-1 ring-line">
          {channel.art && (
            <img
              src={`${channel.art}?size=80x80`}
              alt=""
              className="h-full w-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          )}
        </div>
      </ArtworkStatsTooltip>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-fg">{channel.name}</div>
        <div className="truncate text-[11px] text-faint">
          {track ? `${track.artist} — ${track.title}` : ""}
        </div>
      </div>
      {showStar && (
        <StarButton starred={starred ?? false} onToggle={onToggleStar} />
      )}
    </button>
  );
}
