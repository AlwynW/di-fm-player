const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("difm", {
  getChannels: () => ipcRenderer.invoke("channels:get"),
  importChannels: () => ipcRenderer.invoke("channels:import"),
  clearChannels: () => ipcRenderer.invoke("channels:clear"),
  getNowPlaying: () => ipcRenderer.invoke("nowplaying:get"),
  minimize: () => ipcRenderer.invoke("window:minimize"),
  close: () => ipcRenderer.invoke("window:close"),
  togglePin: () => ipcRenderer.invoke("window:toggle-pin"),
  openExternal: (url) => ipcRenderer.invoke("open:external", url),
});
