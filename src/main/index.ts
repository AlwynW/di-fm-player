import { app, BrowserWindow, ipcMain, shell, dialog } from "electron";
import path from "path";
import fs from "fs";
import https from "https";
import { clearThumbar, initThumbar, syncThumbarState } from "./thumbar";
import {
  ensureListenStatsFile,
  getListenStats,
  initListenStats,
  onPlaybackPaused,
  onPlaybackStarted,
  onPlaybackStopped,
  resetListenStats,
  shutdownListenStats,
} from "./listenStats";

const API_BASE = "https://api.audioaddict.com/v1/di";
const APP_ID = "com.flamesproductions.difm-player-unofficial";

// Set the app name before anything reads app.getPath("userData"), so local
// data lives in %APPDATA%/difm-player-unofficial instead of the default.
app.setName("difm-player-unofficial");

app.commandLine.appendSwitch("enable-unsafe-webgpu");

let mainWindow: BrowserWindow | null = null;
let isMiniPlayer = false;
let vizActive = false;
let savedBounds: Electron.Rectangle | null = null;
let savedNormalBounds: Electron.Rectangle | null = null;
let savedVizBounds: Electron.Rectangle | null = null;

const MINI_PLAYER_WIDTH = 360;
const MINI_PLAYER_HEIGHT = 104;
const DEFAULT_WIDTH = 360;
const DEFAULT_HEIGHT = 600;
const MIN_WIDTH = 320;
const MIN_HEIGHT = 420;
const VIZ_STAGE_WIDTH = 1080;
const VIZ_STAGE_HEIGHT = 640;
const VIZ_STAGE_MIN_WIDTH = 840;
const VIZ_STAGE_MIN_HEIGHT = 520;

function iconsDir(): string {
  return path.join(app.getAppPath(), "src", "icons");
}

function appIconPath(): string {
  if (process.platform === "win32") return path.join(iconsDir(), "icon.ico");
  if (process.platform === "darwin") return path.join(iconsDir(), "icon.icns");
  return path.join(iconsDir(), "linux", "icon-512.png");
}

function favoritesPath(): string {
  return path.join(app.getPath("userData"), "favorites.json");
}

function windowPrefsPath(): string {
  return path.join(app.getPath("userData"), "window-prefs.json");
}

interface WindowPrefs {
  miniPlayer?: boolean;
  vizStage?: boolean;
  bounds?: Electron.Rectangle;
  vizBounds?: Electron.Rectangle;
}

function readWindowPrefs(): WindowPrefs {
  try {
    return JSON.parse(fs.readFileSync(windowPrefsPath(), "utf8")) as WindowPrefs;
  } catch {
    return {};
  }
}

function writeWindowPrefs(prefs: WindowPrefs): void {
  fs.writeFileSync(windowPrefsPath(), JSON.stringify(prefs, null, 2), "utf8");
}

function persistWindowPrefs(): void {
  writeWindowPrefs({
    miniPlayer: isMiniPlayer,
    vizStage: vizActive,
    bounds: savedNormalBounds ?? savedBounds ?? undefined,
    vizBounds: savedVizBounds ?? undefined,
  });
}

function installMediaCors(win: BrowserWindow): void {
  win.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    if (details.resourceType !== "media") {
      callback({ responseHeaders: details.responseHeaders });
      return;
    }
    const responseHeaders = { ...(details.responseHeaders ?? {}) };
    for (const key of Object.keys(responseHeaders)) {
      if (key.toLowerCase() === "access-control-allow-origin") {
        delete responseHeaders[key];
      }
    }
    responseHeaders["Access-Control-Allow-Origin"] = ["*"];
    callback({ responseHeaders });
  });
}

function fetchJson(url: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    https
      .get(
        url,
        { headers: { "User-Agent": "Mozilla/5.0 (DIFM-Player)" } },
        (res) => {
          if (res.statusCode !== 200) {
            res.resume();
            reject(new Error(`HTTP ${res.statusCode} for ${url}`));
            return;
          }
          let body = "";
          res.setEncoding("utf8");
          res.on("data", (chunk: string) => (body += chunk));
          res.on("end", () => {
            try {
              resolve(JSON.parse(body));
            } catch (err) {
              reject(err);
            }
          });
        },
      )
      .on("error", reject);
  });
}

interface PlsEntry {
  key: string;
  title: string;
  streamUrl: string;
}

function parsePls(contents: string): PlsEntry[] {
  const lines = contents.split(/\r?\n/);
  const entries: Record<string, { streamUrl?: string; title?: string }> = {};
  for (const line of lines) {
    const fileMatch = line.match(/^File(\d+)=(.+)$/);
    const titleMatch = line.match(/^Title(\d+)=(.+)$/);
    if (fileMatch) {
      const i = fileMatch[1];
      entries[i] = entries[i] || {};
      entries[i].streamUrl = fileMatch[2].trim();
    } else if (titleMatch) {
      const i = titleMatch[1];
      entries[i] = entries[i] || {};
      entries[i].title = titleMatch[2].trim();
    }
  }
  return Object.keys(entries)
    .sort((a, b) => Number(a) - Number(b))
    .map((i) => {
      const e = entries[i];
      let key = "";
      try {
        key = new URL(e.streamUrl!).pathname.replace(/^\//, "");
      } catch {
        key = "";
      }
      const title = (e.title || "").replace(/^DI\.FM\s*-\s*/i, "").trim();
      return { key, title: title || key, streamUrl: e.streamUrl! };
    })
    .filter((e) => e.streamUrl && e.key);
}

function loadSavedFavorites(): PlsEntry[] | null {
  try {
    const raw = fs.readFileSync(favoritesPath(), "utf8");
    const data = JSON.parse(raw) as unknown;
    return Array.isArray(data) && data.length ? (data as PlsEntry[]) : null;
  } catch {
    return null;
  }
}

function saveFavorites(favorites: PlsEntry[]): void {
  fs.writeFileSync(favoritesPath(), JSON.stringify(favorites, null, 2), "utf8");
}

function resolveBaseKey(streamKey: string, sortedCatalogKeys: string[]): string {
  for (const k of sortedCatalogKeys) {
    if (streamKey === k || streamKey.startsWith(k + "_")) return k;
  }
  return streamKey.replace(/_(hi|aac|aac64|low|32|64|128|320)$/i, "");
}

interface CatalogEntry {
  name: string;
  art: string | null;
  banner: string | null;
}

interface Catalog {
  entries: Record<string, CatalogEntry>;
  sortedKeys: string[];
}

interface EnrichedChannel {
  key: string;
  baseKey: string;
  name: string;
  art: string | null;
  banner: string | null;
  streamUrl: string;
}

async function fetchCatalog(): Promise<Catalog> {
  const entries: Record<string, CatalogEntry> = {};
  try {
    const channels = (await fetchJson(`${API_BASE}/channels`)) as Array<{
      key: string;
      name: string;
      asset_url?: string;
      banner_url?: string;
    }>;
    for (const ch of channels) {
      entries[ch.key] = {
        name: ch.name,
        art: ch.asset_url ? `https:${ch.asset_url}` : null,
        banner: ch.banner_url ? `https:${ch.banner_url}` : null,
      };
    }
  } catch (err) {
    console.error(
      "channel catalog fetch failed:",
      err instanceof Error ? err.message : err,
    );
  }
  const sortedKeys = Object.keys(entries).sort((a, b) => b.length - a.length);
  return { entries, sortedKeys };
}

function getFavoriteBaseKeys(
  favorites: PlsEntry[],
  sortedCatalogKeys: string[],
): Set<string> {
  return new Set(
    favorites.map((f) => resolveBaseKey(f.key, sortedCatalogKeys)),
  );
}

function extractStreamTemplate(
  favorites: PlsEntry[],
): PlsEntry | null {
  return favorites.find((f) => f.streamUrl && f.key) ?? null;
}

function buildStreamEntry(
  baseKey: string,
  title: string,
  template: PlsEntry,
  sortedCatalogKeys: string[],
): PlsEntry {
  const templateBase = resolveBaseKey(template.key, sortedCatalogKeys);
  const suffix = template.key.slice(templateBase.length);
  const streamKey = `${baseKey}${suffix}`;
  const sampleUrl = new URL(template.streamUrl);
  return {
    key: streamKey,
    title,
    streamUrl: `${sampleUrl.origin}/${streamKey}${sampleUrl.search}`,
  };
}

function enrichEntry(
  entry: PlsEntry,
  catalog: Catalog,
): EnrichedChannel {
  const baseKey = resolveBaseKey(entry.key, catalog.sortedKeys);
  return {
    key: entry.key,
    baseKey,
    name: catalog.entries[baseKey]?.name || entry.title,
    art: catalog.entries[baseKey]?.art || null,
    banner: catalog.entries[baseKey]?.banner || null,
    streamUrl: entry.streamUrl,
  };
}

async function enrich(favorites: PlsEntry[]): Promise<EnrichedChannel[]> {
  const catalog = await fetchCatalog();
  return favorites.map((f) => enrichEntry(f, catalog));
}

function isExcludedExploreChannel(name: string): boolean {
  return name.startsWith("X");
}

async function buildExploreChannels(
  favorites: PlsEntry[],
): Promise<EnrichedChannel[]> {
  const catalog = await fetchCatalog();
  const template = extractStreamTemplate(favorites);
  if (!template) return [];

  const favoriteBaseKeys = getFavoriteBaseKeys(favorites, catalog.sortedKeys);
  const explore: EnrichedChannel[] = [];

  for (const [baseKey, meta] of Object.entries(catalog.entries)) {
    if (favoriteBaseKeys.has(baseKey)) continue;
    if (isExcludedExploreChannel(meta.name)) continue;
    const entry = buildStreamEntry(baseKey, meta.name, template, catalog.sortedKeys);
    explore.push(enrichEntry(entry, catalog));
  }

  explore.sort((a, b) => a.name.localeCompare(b.name));
  return explore;
}

async function getNowPlaying(): Promise<
  Record<string, { artist: string; title: string }>
> {
  const data = (await fetchJson(`${API_BASE}/currently_playing`)) as Array<{
    channel_key: string;
    track?: { display_artist?: string; display_title?: string };
  }>;
  const map: Record<string, { artist: string; title: string }> = {};
  for (const item of data) {
    if (item.track) {
      map[item.channel_key] = {
        artist: item.track.display_artist || "",
        title: item.track.display_title || "",
      };
    }
  }
  return map;
}

function createWindow(): void {
  const prefs = readWindowPrefs();
  const startMini = prefs.miniPlayer === true;
  const startViz = !startMini && prefs.vizStage === true;
  savedNormalBounds = prefs.bounds ?? null;
  savedVizBounds = prefs.vizBounds ?? null;
  vizActive = prefs.vizStage === true;

  const startWidth = startMini
    ? MINI_PLAYER_WIDTH
    : startViz
      ? (prefs.vizBounds?.width ?? VIZ_STAGE_WIDTH)
      : (prefs.bounds?.width ?? DEFAULT_WIDTH);
  const startHeight = startMini
    ? MINI_PLAYER_HEIGHT
    : startViz
      ? (prefs.vizBounds?.height ?? VIZ_STAGE_HEIGHT)
      : (prefs.bounds?.height ?? DEFAULT_HEIGHT);

  mainWindow = new BrowserWindow({
    width: startWidth,
    height: startHeight,
    minWidth: startMini
      ? MINI_PLAYER_WIDTH
      : startViz
        ? VIZ_STAGE_MIN_WIDTH
        : MIN_WIDTH,
    minHeight: startMini
      ? MINI_PLAYER_HEIGHT
      : startViz
        ? VIZ_STAGE_MIN_HEIGHT
        : MIN_HEIGHT,
    frame: false,
    maximizable: startViz,
    resizable: !startMini,
    icon: appIconPath(),
    backgroundColor: "#0f0a1e",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  installMediaCors(mainWindow);

  if (startMini) {
    isMiniPlayer = true;
    savedBounds = prefs.bounds ?? prefs.vizBounds ?? null;
    mainWindow.setMaximumSize(MINI_PLAYER_WIDTH, MINI_PLAYER_HEIGHT);
  }

  mainWindow.on("enter-full-screen", () => {
    mainWindow?.webContents.send("window:fullscreen-changed", true);
  });
  mainWindow.on("leave-full-screen", () => {
    mainWindow?.webContents.send("window:fullscreen-changed", false);
  });

  if (process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
  }

  mainWindow.on("closed", () => {
    clearThumbar();
    mainWindow = null;
  });

  if (process.platform === "win32") {
    mainWindow.once("ready-to-show", () => {
      mainWindow?.show();
      initThumbar(mainWindow!);
    });
    mainWindow.webContents.on("did-finish-load", () => {
      mainWindow?.webContents.send("taskbar:request-sync");
    });
  }
}

ipcMain.handle("channels:get", async () => {
  const fav = loadSavedFavorites();
  return fav ? await enrich(fav) : null;
});

ipcMain.handle("catalog:explore", async () => {
  const fav = loadSavedFavorites();
  if (!fav) return null;
  return await buildExploreChannels(fav);
});

ipcMain.handle("channels:star", async (_e, baseKey: string) => {
  const fav = loadSavedFavorites();
  if (!fav) throw new Error("No channels imported yet");

  const catalog = await fetchCatalog();
  const meta = catalog.entries[baseKey];
  if (!meta) throw new Error("Channel not found in catalog");

  const favoriteBaseKeys = getFavoriteBaseKeys(fav, catalog.sortedKeys);
  if (favoriteBaseKeys.has(baseKey)) {
    return { channels: await enrich(fav) };
  }

  const template = extractStreamTemplate(fav);
  if (!template) throw new Error("Could not derive stream URL template");

  const entry = buildStreamEntry(baseKey, meta.name, template, catalog.sortedKeys);
  const updated = [...fav, entry];
  saveFavorites(updated);
  return { channels: await enrich(updated) };
});

ipcMain.handle("channels:unstar", async (_e, baseKey: string) => {
  const fav = loadSavedFavorites();
  if (!fav) throw new Error("No channels imported yet");

  const catalog = await fetchCatalog();
  const updated = fav.filter(
    (f) => resolveBaseKey(f.key, catalog.sortedKeys) !== baseKey,
  );
  saveFavorites(updated);
  return { channels: await enrich(updated) };
});

ipcMain.handle("channels:import", async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: "Select your DI.FM .pls file",
    properties: ["openFile"],
    filters: [
      { name: "Playlist", extensions: ["pls"] },
      { name: "All files", extensions: ["*"] },
    ],
  });
  if (result.canceled || !result.filePaths.length) return { canceled: true };

  try {
    const contents = fs.readFileSync(result.filePaths[0], "utf8");
    const favorites = parsePls(contents);
    if (!favorites.length) {
      return { error: "No channels found in that file. Is it a DI.FM .pls?" };
    }
    saveFavorites(favorites);
    return { channels: await enrich(favorites) };
  } catch (err) {
    return {
      error: `Could not read that file: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
});

ipcMain.handle("channels:clear", () => {
  try {
    fs.unlinkSync(favoritesPath());
  } catch {
    /* already absent */
  }
  return true;
});

ipcMain.handle("nowplaying:get", getNowPlaying);

ipcMain.handle("stats:get", () => getListenStats());
ipcMain.handle(
  "stats:playback-started",
  (_e, payload: { channelKey: string; channelName: string }) => {
    onPlaybackStarted(payload.channelKey, payload.channelName);
  },
);
ipcMain.handle("stats:playback-paused", () => onPlaybackPaused());
ipcMain.handle("stats:playback-stopped", () => onPlaybackStopped());
ipcMain.handle("stats:reset", () => {
  resetListenStats();
  return true;
});
ipcMain.handle("stats:reveal-in-folder", () => {
  shell.showItemInFolder(ensureListenStatsFile());
});

function applyNormalLayout(): void {
  if (!mainWindow) return;
  if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  mainWindow.setMaximizable(false);
  mainWindow.setResizable(true);
  mainWindow.setMinimumSize(MIN_WIDTH, MIN_HEIGHT);
  mainWindow.setMaximumSize(0, 0);
  const restore = savedNormalBounds;
  if (restore) {
    mainWindow.setBounds(restore);
  } else {
    mainWindow.setSize(DEFAULT_WIDTH, DEFAULT_HEIGHT);
  }
}

function applyVizLayout(): void {
  if (!mainWindow) return;
  if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
  mainWindow.setMaximizable(true);
  mainWindow.setResizable(true);
  mainWindow.setMinimumSize(VIZ_STAGE_MIN_WIDTH, VIZ_STAGE_MIN_HEIGHT);
  mainWindow.setMaximumSize(0, 0);
  const target = savedVizBounds;
  if (target) {
    mainWindow.setBounds(target);
  } else {
    mainWindow.setSize(VIZ_STAGE_WIDTH, VIZ_STAGE_HEIGHT);
  }
}

function shrinkToMini(): void {
  if (!mainWindow) return;

  if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
  if (mainWindow.isMaximized()) mainWindow.unmaximize();

  const bounds = mainWindow.getBounds();
  if (vizActive) {
    savedVizBounds = bounds;
  } else if (!isMiniPlayer) {
    savedNormalBounds = bounds;
  }
  if (!isMiniPlayer) {
    savedBounds = bounds;
    isMiniPlayer = true;
  }

  persistWindowPrefs();

  // Must allow resizing and lower min height before shrinking (Windows enforces min size).
  mainWindow.setMaximizable(false);
  mainWindow.setResizable(true);
  mainWindow.setMaximumSize(MINI_PLAYER_WIDTH, MINI_PLAYER_HEIGHT);
  mainWindow.setMinimumSize(MINI_PLAYER_WIDTH, MINI_PLAYER_HEIGHT);
  mainWindow.setBounds(
    {
      x: bounds.x,
      y: bounds.y,
      width: MINI_PLAYER_WIDTH,
      height: MINI_PLAYER_HEIGHT,
    },
    false,
  );
  mainWindow.setResizable(false);
}

function expandFromMini(): void {
  if (!mainWindow) return;

  isMiniPlayer = false;
  savedBounds = null;
  persistWindowPrefs();

  if (vizActive) {
    applyVizLayout();
  } else {
    applyNormalLayout();
  }
}

function applyMiniPlayer(enabled: boolean): boolean {
  if (!mainWindow) return isMiniPlayer;

  if (enabled) {
    shrinkToMini();
  } else if (isMiniPlayer) {
    expandFromMini();
  }

  return isMiniPlayer;
}

function applyVizStage(enabled: boolean): boolean {
  if (!mainWindow) return vizActive;

  if (enabled) {
    if (vizActive) {
      if (!isMiniPlayer) persistWindowPrefs();
      return true;
    }
    if (!isMiniPlayer) {
      savedNormalBounds = mainWindow.getBounds();
    }
    vizActive = true;
    persistWindowPrefs();
    if (!isMiniPlayer) applyVizLayout();
    return true;
  }

  if (!vizActive) return false;
  if (!isMiniPlayer) {
    savedVizBounds = mainWindow.getBounds();
  }
  vizActive = false;
  persistWindowPrefs();
  if (!isMiniPlayer) applyNormalLayout();
  return false;
}

ipcMain.handle("window:minimize", () => mainWindow?.minimize());
ipcMain.handle("window:close", () => mainWindow?.close());
ipcMain.handle("window:toggle-pin", () => {
  if (!mainWindow) return false;
  const next = !mainWindow.isAlwaysOnTop();
  mainWindow.setAlwaysOnTop(next);
  return next;
});
ipcMain.handle("window:set-mini-player", (_e, enabled: boolean) =>
  applyMiniPlayer(enabled),
);
ipcMain.handle("window:get-mini-player", () => isMiniPlayer);
ipcMain.handle("window:set-viz-stage", (_e, enabled: boolean) =>
  applyVizStage(enabled),
);
ipcMain.handle("window:get-viz-stage", () => vizActive);
ipcMain.handle("window:set-fullscreen", (_e, enabled: boolean) => {
  if (!mainWindow) return false;
  mainWindow.setFullScreen(!!enabled);
  return mainWindow.isFullScreen();
});
ipcMain.handle("open:external", (_e, url: string) => shell.openExternal(url));

ipcMain.on(
  "taskbar:sync",
  (
    _e,
    state: { hasControls: boolean; isPlaying: boolean; tooltip: string },
  ) => {
    syncThumbarState(state);
  },
);

app.whenReady().then(() => {
  if (process.platform === "win32") app.setAppUserModelId(APP_ID);
  if (process.platform === "darwin" && app.dock) {
    app.dock.setIcon(path.join(iconsDir(), "macos", "icon_512x512.png"));
  }
  initListenStats();
  createWindow();
});

app.on("before-quit", () => {
  shutdownListenStats();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
