import { useMemo } from "react";
import type { Channel, NowPlayingMap } from "../types";
import { usePlayer } from "../hooks/usePlayer";
import { FavoriteTrackButton } from "./FavoriteTrackButton";
import { FindTrackMenu } from "./FindTrackMenu";

interface NowPlayingProps {
  channels: Channel[];
  nowPlaying: NowPlayingMap;
}

export function NowPlaying({ channels, nowPlaying }: NowPlayingProps) {
  const { current } = usePlayer();

  const channel = useMemo(
    () => channels.find((c) => c.key === current) ?? null,
    [channels, current],
  );

  const np = channel ? nowPlaying[channel.baseKey] : undefined;
  const track =
    np?.artist && np?.title ? { artist: np.artist, title: np.title } : null;

  return (
    <div className="flex gap-3">
      <Artwork art={channel?.art ?? null} />
      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-accent">
          {channel?.name ?? "Select a channel"}
        </div>
        <div className="mt-1 overflow-hidden">
          <span className="block truncate text-sm font-semibold text-fg">
            {np?.title ?? channel?.name ?? "—"}
          </span>
        </div>
        <div className="overflow-hidden">
          <span className="block truncate text-xs text-muted">
            {np?.artist ?? (channel ? "Live radio" : "Nothing playing")}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 items-center self-center">
        <FavoriteTrackButton
          track={track}
          channelKey={channel?.key ?? null}
          channelName={channel?.name ?? null}
        />
        <FindTrackMenu track={track} />
      </div>
    </div>
  );
}

function Artwork({ art }: { art: string | null }) {
  return (
    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface shadow-lg shadow-black/20 ring-1 ring-line">
      {art && (
        <img
          src={`${art}?size=160x160`}
          alt=""
          className="h-full w-full object-cover opacity-100 transition-opacity duration-300"
          onError={(e) => {
            (e.target as HTMLImageElement).style.opacity = "0";
          }}
        />
      )}
      <div
        className={`absolute inset-0 grid place-items-center text-accent/60 ${
          art ? "opacity-0" : "opacity-100"
        } transition-opacity`}
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      </div>
    </div>
  );
}
