interface Channel {
  key: string;
  baseKey: string;
  name: string;
  art: string | null;
  banner: string | null;
  streamUrl: string;
}

type NowPlayingMap = Record<string, { artist: string; title: string }>;

type ImportResult =
  | { canceled: true }
  | { error: string }
  | { channels: Channel[] };

type StarResult = { channels: Channel[] };

interface ChannelStats {
  name: string;
  lastListenedAt: string | null;
  totalPlayMinutes: number;
  startCount: number;
}

interface ActiveSession {
  channelKey: string;
  channelName: string;
  startedAt: string;
  lastUpdatedAt: string;
  isPlaying: boolean;
}

interface ListenStatsFile {
  channels: Record<string, ChannelStats>;
  session: ActiveSession | null;
}

export interface DifmApi {
  getChannels: () => Promise<Channel[] | null>;
  getExploreCatalog: () => Promise<Channel[] | null>;
  starChannel: (baseKey: string) => Promise<StarResult>;
  unstarChannel: (baseKey: string) => Promise<StarResult>;
  importChannels: () => Promise<ImportResult>;
  clearChannels: () => Promise<boolean>;
  getNowPlaying: () => Promise<NowPlayingMap>;
  minimize: () => Promise<void>;
  close: () => Promise<void>;
  togglePin: () => Promise<boolean>;
  setMiniPlayer: (enabled: boolean) => Promise<boolean>;
  getMiniPlayer: () => Promise<boolean>;
  openExternal: (url: string) => Promise<void>;
  getListenStats: () => Promise<ListenStatsFile>;
  statsPlaybackStarted: (
    channelKey: string,
    channelName: string,
  ) => Promise<void>;
  statsPlaybackPaused: () => Promise<void>;
  statsPlaybackStopped: () => Promise<void>;
  resetListenStats: () => Promise<boolean>;
  revealListenStatsFile: () => Promise<void>;
}

declare global {
  interface Window {
    difm: DifmApi;
  }
}

export {};
