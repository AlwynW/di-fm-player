import type { Channel, ImportResult, ListenStatsFile, NowPlayingMap } from "../types";

function api() {
  if (!window.difm) {
    throw new Error("difm API not available — preload bridge missing");
  }
  return window.difm;
}

export const difm = {
  getChannels: (): Promise<Channel[] | null> => api().getChannels(),
  getExploreCatalog: (): Promise<Channel[] | null> => api().getExploreCatalog(),
  starChannel: (baseKey: string) => api().starChannel(baseKey),
  unstarChannel: (baseKey: string) => api().unstarChannel(baseKey),
  importChannels: (): Promise<ImportResult> => api().importChannels(),
  clearChannels: (): Promise<boolean> => api().clearChannels(),
  getNowPlaying: (): Promise<NowPlayingMap> => api().getNowPlaying(),
  minimize: (): Promise<void> => api().minimize(),
  close: (): Promise<void> => api().close(),
  togglePin: (): Promise<boolean> => api().togglePin(),
  setMiniPlayer: (enabled: boolean): Promise<boolean> =>
    api().setMiniPlayer(enabled),
  getMiniPlayer: (): Promise<boolean> => api().getMiniPlayer(),
  setVizStage: (enabled: boolean): Promise<boolean> =>
    api().setVizStage(enabled),
  getVizStage: (): Promise<boolean> => api().getVizStage(),
  setFullscreen: (enabled: boolean): Promise<boolean> =>
    api().setFullscreen(enabled),
  onFullscreenChanged: (handler: (enabled: boolean) => void): (() => void) =>
    api().onFullscreenChanged(handler),
  openExternal: (url: string): Promise<void> => api().openExternal(url),
  getListenStats: (): Promise<ListenStatsFile> => api().getListenStats(),
  statsPlaybackStarted: (channelKey: string, channelName: string) =>
    api().statsPlaybackStarted(channelKey, channelName),
  statsPlaybackPaused: () => api().statsPlaybackPaused(),
  statsPlaybackStopped: () => api().statsPlaybackStopped(),
  resetListenStats: (): Promise<boolean> => api().resetListenStats(),
  revealListenStatsFile: (): Promise<void> => api().revealListenStatsFile(),
};
