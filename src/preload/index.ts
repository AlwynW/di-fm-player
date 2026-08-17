import { contextBridge, ipcRenderer } from "electron";

type TaskbarAction = "prev" | "toggle" | "next";

type TaskbarHandler = ((action: TaskbarAction) => void) | null;

let taskbarHandler: TaskbarHandler = null;
const taskbarQueue: TaskbarAction[] = [];

function dispatchTaskbarAction(action: TaskbarAction): void {
  if (taskbarHandler) {
    taskbarHandler(action);
    return;
  }
  taskbarQueue.push(action);
}

ipcRenderer.on("taskbar:action", (_event, action: TaskbarAction) => {
  dispatchTaskbarAction(action);
});

ipcRenderer.on("taskbar:request-sync", () => {
  window.dispatchEvent(new CustomEvent("difm:taskbar-request-sync"));
});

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
  setVizStage: (enabled: boolean) =>
    ipcRenderer.invoke("window:set-viz-stage", enabled),
  getVizStage: () => ipcRenderer.invoke("window:get-viz-stage"),
  setFullscreen: (enabled: boolean) =>
    ipcRenderer.invoke("window:set-fullscreen", enabled),
  onFullscreenChanged: (handler: (enabled: boolean) => void) => {
    const listener = (_event: unknown, enabled: boolean) => handler(enabled);
    ipcRenderer.on("window:fullscreen-changed", listener);
    return () => {
      ipcRenderer.removeListener("window:fullscreen-changed", listener);
    };
  },
  openExternal: (url: string) => ipcRenderer.invoke("open:external", url),
  getListenStats: () => ipcRenderer.invoke("stats:get"),
  statsPlaybackStarted: (channelKey: string, channelName: string) =>
    ipcRenderer.invoke("stats:playback-started", { channelKey, channelName }),
  statsPlaybackPaused: () => ipcRenderer.invoke("stats:playback-paused"),
  statsPlaybackStopped: () => ipcRenderer.invoke("stats:playback-stopped"),
  resetListenStats: () => ipcRenderer.invoke("stats:reset"),
  revealListenStatsFile: () => ipcRenderer.invoke("stats:reveal-in-folder"),
  syncTaskbarState: (state: {
    hasControls: boolean;
    isPlaying: boolean;
    tooltip: string;
  }) => {
    ipcRenderer.send("taskbar:sync", state);
  },
  registerTaskbarHandler: (handler: TaskbarHandler) => {
    taskbarHandler = handler;
    if (!handler) return;
    while (taskbarQueue.length > 0) {
      const action = taskbarQueue.shift();
      if (action) handler(action);
    }
  },
});
