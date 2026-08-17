import { useEffect, useMemo, useState } from "react";
import type { Channel, FavoriteSong } from "../types";
import { useFavoriteSongs } from "../hooks/useFavoriteSongs";
import { FavoriteTrackButton } from "./FavoriteTrackButton";
import { FindTrackMenu } from "./FindTrackMenu";

interface SongsPanelProps {
  channels: Channel[];
}

export function SongsPanel({ channels }: SongsPanelProps) {
  const { songs } = useFavoriteSongs();
  const [query, setQuery] = useState("");
  const [channelFilter, setChannelFilter] = useState("");

  const channelOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const song of songs) {
      if (!seen.has(song.channelKey)) {
        seen.set(song.channelKey, song.channelName);
      }
    }
    return Array.from(seen.entries())
      .map(([key, name]) => ({ key, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [songs]);

  useEffect(() => {
    if (channelFilter && !channelOptions.some((opt) => opt.key === channelFilter)) {
      setChannelFilter("");
    }
  }, [channelFilter, channelOptions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return songs.filter((song) => {
      if (channelFilter && song.channelKey !== channelFilter) return false;
      if (!q) return true;
      return (
        song.title.toLowerCase().includes(q) ||
        song.artist.toLowerCase().includes(q) ||
        song.channelName.toLowerCase().includes(q)
      );
    });
  }, [songs, query, channelFilter]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-2 px-4 pb-2 pt-1">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search songs…"
          className="w-full rounded-lg bg-surface px-3 py-1.5 text-sm text-fg placeholder:text-faint focus:outline-none"
        />
        <select
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          className="w-full rounded-lg bg-surface px-3 py-1.5 text-sm text-fg focus:outline-none"
          aria-label="Filter by channel"
        >
          <option value="">All channels</option>
          {channelOptions.map((opt) => (
            <option key={opt.key} value={opt.key}>
              {opt.name}
            </option>
          ))}
        </select>
      </div>
      <main className="di-scroll flex-1 overflow-y-auto px-2 pb-3 pt-1">
        {filtered.length === 0 ? (
          <div className="px-2 py-4 text-center text-xs text-muted">
            {songs.length === 0
              ? "No favorite songs yet. Heart the track that's playing."
              : "No songs match your search."}
          </div>
        ) : (
          filtered.map((song) => (
            <SongRow key={song.id} song={song} channels={channels} />
          ))
        )}
      </main>
    </div>
  );
}

function SongRow({
  song,
  channels,
}: {
  song: FavoriteSong;
  channels: Channel[];
}) {
  const channel = channels.find((c) => c.key === song.channelKey);
  const track = { artist: song.artist, title: song.title };

  return (
    <div className="flex w-full items-center gap-3 rounded-lg px-2 py-2">
      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-surface ring-1 ring-line">
        {channel?.art ? (
          <img
            src={`${channel.art}?size=80x80`}
            alt=""
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-accent/50">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </svg>
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-fg">{song.title}</div>
        <div className="truncate text-[11px] text-muted">{song.artist}</div>
        <div className="truncate text-[11px] text-faint">
          {song.channelName} · {formatSavedDate(song.savedAt)}
        </div>
      </div>
      <div className="flex shrink-0 items-center">
        <FavoriteTrackButton
          track={track}
          channelKey={song.channelKey}
          channelName={song.channelName}
        />
        <FindTrackMenu track={track} />
      </div>
    </div>
  );
}

function formatSavedDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
