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
}

declare global {
  interface Window {
    difm: DifmApi;
  }
}

export {};
