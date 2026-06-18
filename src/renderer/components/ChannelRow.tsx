import type { Channel, TrackInfo } from "../types";
import { usePlayer } from "../hooks/usePlayer";

interface ChannelRowProps {
  channel: Channel;
  track?: TrackInfo;
}

export function ChannelRow({ channel, track }: ChannelRowProps) {
  const { current, selectChannel } = usePlayer();
  const active = current === channel.key;

  return (
    <button
      type="button"
      onClick={() => selectChannel(channel.key)}
      className={`group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-hover ${
        active ? "bg-accent/12 ring-1 ring-accent/40" : ""
      }`}
    >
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
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-fg">{channel.name}</div>
        <div className="truncate text-[11px] text-faint">
          {track ? `${track.artist} — ${track.title}` : ""}
        </div>
      </div>
    </button>
  );
}
