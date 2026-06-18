import type { Channel, ImportResult, NowPlayingMap } from "../types";

function api() {
  if (!window.difm) {
    throw new Error("difm API not available — preload bridge missing");
  }
  return window.difm;
}

export const difm = {
  getChannels: (): Promise<Channel[] | null> => api().getChannels(),
  importChannels: (): Promise<ImportResult> => api().importChannels(),
  clearChannels: (): Promise<boolean> => api().clearChannels(),
  getNowPlaying: (): Promise<NowPlayingMap> => api().getNowPlaying(),
  minimize: (): Promise<void> => api().minimize(),
  close: (): Promise<void> => api().close(),
  togglePin: (): Promise<boolean> => api().togglePin(),
  openExternal: (url: string): Promise<void> => api().openExternal(url),
};
