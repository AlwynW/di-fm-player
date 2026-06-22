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
