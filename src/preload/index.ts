import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("difm", {
  getChannels: () => ipcRenderer.invoke("channels:get"),
  getExploreCatalog: () => ipcRenderer.invoke("catalog:explore"),
  starChannel: (baseKey: string) => ipcRenderer.invoke("channels:star", baseKey),
  unstarChannel: (baseKey: string) =>
    ipcRenderer.invoke("channels:unstar", baseKey),
  importChannels: () => ipcRenderer.invoke("channels:import"),
  clearChannels: () => ipcRenderer.invoke("channels:clear"),
  getNowPlaying: () => ipcRenderer.invoke("nowplaying:get"),
  minimize: () => ipcRenderer.invoke("window:minimize"),
  close: () => ipcRenderer.invoke("window:close"),
  togglePin: () => ipcRenderer.invoke("window:toggle-pin"),
  setMiniPlayer: (enabled: boolean) =>
    ipcRenderer.invoke("window:set-mini-player", enabled),
  getMiniPlayer: () => ipcRenderer.invoke("window:get-mini-player"),
  openExternal: (url: string) => ipcRenderer.invoke("open:external", url),
  getListenStats: () => ipcRenderer.invoke("stats:get"),
  statsPlaybackStarted: (channelKey: string, channelName: string) =>
    ipcRenderer.invoke("stats:playback-started", { channelKey, channelName }),
  statsPlaybackPaused: () => ipcRenderer.invoke("stats:playback-paused"),
  statsPlaybackStopped: () => ipcRenderer.invoke("stats:playback-stopped"),
  resetListenStats: () => ipcRenderer.invoke("stats:reset"),
  revealListenStatsFile: () => ipcRenderer.invoke("stats:reveal-in-folder"),
});
