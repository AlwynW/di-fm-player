import { useMemo } from "react";
import type { MiniPlayerFrostConfig } from "../config/miniPlayerFrost";
import type { Channel, NowPlayingMap } from "../types";
import { usePlayer } from "../hooks/usePlayer";
import { FavoriteTrackButton } from "./FavoriteTrackButton";
import { FindTrackMenu } from "./FindTrackMenu";
import { MiniPlayerBanner } from "./MiniPlayerBanner";
import { PlayStateIcon } from "./PlayStateIcon";

interface MiniPlayerProps {
  channels: Channel[];
  nowPlaying: NowPlayingMap;
  onExpand: () => void;
  /** Partial overrides — merged with MINI_PLAYER_FROST in config/miniPlayerFrost.ts */
  frost?: Partial<MiniPlayerFrostConfig>;
}

export function MiniPlayer({
  channels,
  nowPlaying,
  onExpand,
  frost,
}: MiniPlayerProps) {
  const { current, playState, togglePlay } = usePlayer();

  const channel = useMemo(
    () => channels.find((c) => c.key === current) ?? null,
    [channels, current],
  );

  const np = channel ? nowPlaying[channel.baseKey] : undefined;
  const track =
    np?.artist && np?.title ? { artist: np.artist, title: np.title } : null;

  return (
    <div className="relative h-full min-h-0">
      {channel?.banner && (
        <MiniPlayerBanner banner={channel.banner} frost={frost} />
      )}
      <div className="drag relative z-10 flex h-full min-h-0 items-center gap-3 px-4 pl-3 py-3">
        <ArtworkWithPlay
          art={channel?.art ?? null}
          playState={playState}
          disabled={!current}
          onToggle={togglePlay}
        />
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
        <div className="no-drag flex shrink-0 items-center gap-1">
          <FavoriteTrackButton
            track={track}
            channelKey={channel?.key ?? null}
            channelName={channel?.name ?? null}
          />
          <FindTrackMenu track={track} compact />
          <button
            type="button"
            title="Expand player"
            onClick={onExpand}
            className="grid h-8 w-8 place-items-center rounded text-faint transition hover:bg-hover hover:text-fg"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

interface ArtworkWithPlayProps {
  art: string | null;
  playState: "paused" | "playing" | "loading";
  disabled: boolean;
  onToggle: () => void;
}

function ArtworkWithPlay({
  art,
  playState,
  disabled,
  onToggle,
}: ArtworkWithPlayProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      className="no-drag group relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface/80 shadow-md shadow-black/15 ring-1 ring-line backdrop-blur-sm disabled:cursor-default"
    >
      {art && (
        <img
          src={`${art}?size=160x160`}
          alt=""
          className="h-full w-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).style.opacity = "0";
          }}
        />
      )}
      <div
        className={`absolute inset-0 grid place-items-center text-accent/60 ${
          art ? "opacity-0" : "opacity-100"
        }`}
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      </div>
      <div
        className={`absolute inset-0 grid place-items-center bg-black/45 text-white transition-opacity ${
          disabled ? "opacity-0" : "opacity-100 group-hover:opacity-100"
        }`}
      >
        <PlayStateIcon state={playState} size={28} />
      </div>
    </button>
  );
}
