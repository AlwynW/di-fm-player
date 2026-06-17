const { app, BrowserWindow, ipcMain, shell, dialog } = require("electron");
const path = require("path");
const fs = require("fs");
const https = require("https");

const API_BASE = "https://api.audioaddict.com/v1/di";
const APP_ID = "agency.yondr.difm-player";
const ICONS_DIR = path.join(__dirname, "src", "icons");

let mainWindow = null;

/** Platform-appropriate app icon for the running window / taskbar / dock. */
function appIconPath() {
  if (process.platform === "win32") return path.join(ICONS_DIR, "icon.ico");
  if (process.platform === "darwin") return path.join(ICONS_DIR, "icon.icns");
  return path.join(ICONS_DIR, "linux", "icon-512.png");
}

/** Local, on-device copy of the user's channels so they can manage them here. */
function favoritesPath() {
  return path.join(app.getPath("userData"), "favorites.json");
}

/** Minimal HTTPS GET that returns parsed JSON. */
function fetchJson(url) {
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
          res.on("data", (chunk) => (body += chunk));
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

/** Parse a .pls playlist into [{ key, title, streamUrl }]. */
function parsePls(contents) {
  const lines = contents.split(/\r?\n/);
  const entries = {};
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
      // The channel key is the URL path, e.g. .../techno?token -> "techno",
      // or .../techno_hi?token -> "techno_hi" for the 320k MP3 stream.
      let key = "";
      try {
        key = new URL(e.streamUrl).pathname.replace(/^\//, "");
      } catch {
        key = "";
      }
      const title = (e.title || "").replace(/^DI\.FM\s*-\s*/i, "").trim();
      return { key, title: title || key, streamUrl: e.streamUrl };
    })
    .filter((e) => e.streamUrl && e.key);
}

function loadSavedFavorites() {
  try {
    const raw = fs.readFileSync(favoritesPath(), "utf8");
    const data = JSON.parse(raw);
    return Array.isArray(data) && data.length ? data : null;
  } catch {
    return null;
  }
}

function saveFavorites(favorites) {
  fs.writeFileSync(favoritesPath(), JSON.stringify(favorites, null, 2), "utf8");
}

/**
 * Reduce a stream key to its base channel key so it matches the metadata API.
 * Handles quality suffixes (techno_hi, techno_aac) by picking the longest
 * catalog key that the stream key starts with.
 */
function resolveBaseKey(streamKey, sortedCatalogKeys) {
  for (const k of sortedCatalogKeys) {
    if (streamKey === k || streamKey.startsWith(k + "_")) return k;
  }
  // Offline fallback: strip a trailing quality suffix.
  return streamKey.replace(/_(hi|aac|aac64|low|32|64|128|320)$/i, "");
}

/** Enrich saved favorites with display name + artwork from the catalog. */
async function enrich(favorites) {
  let catalog = {};
  let sortedKeys = [];
  try {
    const channels = await fetchJson(`${API_BASE}/channels`);
    for (const ch of channels) {
      catalog[ch.key] = {
        name: ch.name,
        art: ch.asset_url ? `https:${ch.asset_url}` : null,
      };
    }
    // Longest first so e.g. "umf_stage1" wins over "umf".
    sortedKeys = Object.keys(catalog).sort((a, b) => b.length - a.length);
  } catch (err) {
    console.error("channel catalog fetch failed:", err.message);
  }

  return favorites.map((f) => {
    const baseKey = resolveBaseKey(f.key, sortedKeys);
    return {
      key: f.key,
      baseKey,
      name: catalog[baseKey]?.name || f.title,
      art: catalog[baseKey]?.art || null,
      streamUrl: f.streamUrl,
    };
  });
}

async function getNowPlaying() {
  const data = await fetchJson(`${API_BASE}/currently_playing`);
  const map = {};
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

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 360,
    height: 600,
    minWidth: 320,
    minHeight: 420,
    frame: false,
    resizable: true,
    icon: appIconPath(),
    backgroundColor: "#0f0a1e",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, "src", "index.html"));
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

// --- IPC ------------------------------------------------------------------

// Returns enriched channels, or null when the user hasn't imported a .pls yet.
ipcMain.handle("channels:get", async () => {
  const fav = loadSavedFavorites();
  return fav ? await enrich(fav) : null;
});

// Opens a file picker, parses the chosen .pls, saves a local copy, and
// returns the enriched channels. Shape: {canceled} | {error} | {channels}.
ipcMain.handle("channels:import", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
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
    return { error: `Could not read that file: ${err.message}` };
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

ipcMain.handle("window:minimize", () => mainWindow?.minimize());
ipcMain.handle("window:close", () => mainWindow?.close());
ipcMain.handle("window:toggle-pin", () => {
  if (!mainWindow) return false;
  const next = !mainWindow.isAlwaysOnTop();
  mainWindow.setAlwaysOnTop(next);
  return next;
});
ipcMain.handle("open:external", (_e, url) => shell.openExternal(url));

app.whenReady().then(() => {
  // Ensures Windows shows the app's own icon in the taskbar (not Electron's).
  if (process.platform === "win32") app.setAppUserModelId(APP_ID);
  // BrowserWindow `icon` is ignored on macOS; set the dock icon explicitly.
  if (process.platform === "darwin" && app.dock) {
    app.dock.setIcon(path.join(ICONS_DIR, "macos", "icon_512x512.png"));
  }
  createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
