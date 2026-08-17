export interface Channel {
  key: string;
  baseKey: string;
  name: string;
  art: string | null;
  banner: string | null;
  streamUrl: string;
}

export interface TrackInfo {
  artist: string;
  title: string;
}

export type NowPlayingMap = Record<string, TrackInfo>;

export type ImportResult =
  | { canceled: true }
  | { error: string }
  | { channels: Channel[] };

export type PlayState = "playing" | "paused" | "loading";

export interface ChannelStats {
  name: string;
  lastListenedAt: string | null;
  totalPlayMinutes: number;
  startCount: number;
}

export interface ActiveSession {
  channelKey: string;
  channelName: string;
  startedAt: string;
  lastUpdatedAt: string;
  isPlaying: boolean;
}

export interface ListenStatsFile {
  channels: Record<string, ChannelStats>;
  session: ActiveSession | null;
}

export interface FavoriteSong {
  id: string;
  title: string;
  artist: string;
  channelKey: string;
  channelName: string;
  savedAt: string;
}
