import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("difm", {
  getChannels: () => ipcRenderer.invoke("channels:get"),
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
});
