const audio = document.getElementById("audio");

// --- DOM refs -------------------------------------------------------------
const els = {
  onboarding: document.getElementById("onboarding"),
  player: document.getElementById("player"),
  list: document.getElementById("channel-list"),
  playBtn: document.getElementById("play-btn"),
  iconPlay: document.getElementById("icon-play"),
  iconPause: document.getElementById("icon-pause"),
  iconLoading: document.getElementById("icon-loading"),
  volume: document.getElementById("volume"),
  muteBtn: document.getElementById("mute-btn"),
  iconVol: document.getElementById("icon-vol"),
  iconMute: document.getElementById("icon-mute"),
  npArt: document.getElementById("np-art"),
  npArtFallback: document.getElementById("np-art-fallback"),
  npChannel: document.getElementById("np-channel"),
  npTitle: document.getElementById("np-title"),
  npArtist: document.getElementById("np-artist"),
  pinBtn: document.getElementById("pin-btn"),
  minBtn: document.getElementById("min-btn"),
  closeBtn: document.getElementById("close-btn"),
  menuBtn: document.getElementById("menu-btn"),
  menu: document.getElementById("menu"),
  importBtn: document.getElementById("import-btn"),
  replaceBtn: document.getElementById("replace-btn"),
  clearBtn: document.getElementById("clear-btn"),
  clearLabel: document.getElementById("clear-label"),
  settingsLink: document.getElementById("settings-link"),
  toast: document.getElementById("toast"),
  eq: document.getElementById("eq"),
  themeBtn: document.getElementById("theme-btn"),
  iconSun: document.getElementById("icon-sun"),
  iconMoon: document.getElementById("icon-moon"),
  findBtn: document.getElementById("find-btn"),
  findMenu: document.getElementById("find-menu"),
};
const findItems = document.querySelectorAll(".find-item");

// --- State ----------------------------------------------------------------
let channels = [];
let current = null; // selected channel key
let nowPlaying = {}; // baseKey -> { artist, title }
let pollTimer = null;
let clearArmed = false;
let clearArmTimer = null;
let currentTrack = null; // { artist, title } when a real track is playing
const rowRefs = {}; // key -> { el, track, baseKey }

const store = {
  get(k, d) {
    const v = localStorage.getItem(k);
    return v === null ? d : v;
  },
  set: (k, v) => localStorage.setItem(k, v),
  del: (k) => localStorage.removeItem(k),
};

function toast(msg) {
  els.toast.textContent = msg;
  els.toast.style.opacity = "1";
  els.toast.style.transform = "translate(-50%, 0)";
  clearTimeout(toast._t);
  toast._t = setTimeout(() => {
    els.toast.style.opacity = "0";
    els.toast.style.transform = "translate(-50%, 8px)";
  }, 3200);
}

// --- View switching -------------------------------------------------------
function showOnboarding() {
  els.onboarding.style.display = "block";
  els.player.style.display = "none";
  els.menuBtn.style.display = "none";
  closeMenu();
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

function showPlayer() {
  els.onboarding.style.display = "none";
  els.player.style.display = "flex";
  els.menuBtn.style.display = "grid";
}

// --- Theme (system default, with manual override) -------------------------
const systemMedia = window.matchMedia("(prefers-color-scheme: dark)");
function effectiveTheme() {
  return store.get("theme", null) || (systemMedia.matches ? "dark" : "light");
}
function applyTheme(theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("light", theme === "light");
  els.iconSun.classList.toggle("hidden", theme !== "dark");
  els.iconMoon.classList.toggle("hidden", theme === "dark");
}
els.themeBtn.onclick = () => {
  const next = effectiveTheme() === "dark" ? "light" : "dark";
  store.set("theme", next);
  applyTheme(next);
};
// Follow the OS when the user hasn't chosen an explicit theme.
systemMedia.addEventListener("change", () => {
  if (!store.get("theme", null)) applyTheme(effectiveTheme());
});

// Build the equalizer bars that sit dimmed behind the volume slider.
function buildEq(count = 28) {
  els.eq.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const s = document.createElement("span");
    s.style.setProperty("--delay", (Math.random() * 0.8).toFixed(2) + "s");
    s.style.setProperty("--dur", (0.7 + Math.random() * 0.7).toFixed(2) + "s");
    els.eq.appendChild(s);
  }
}

// --- Window controls ------------------------------------------------------
els.minBtn.onclick = () => window.difm.minimize();
els.closeBtn.onclick = () => window.difm.close();
els.pinBtn.onclick = async () => {
  const pinned = await window.difm.togglePin();
  els.pinBtn.classList.toggle("text-accent", pinned);
  els.pinBtn.classList.toggle("bg-hover", pinned);
  els.pinBtn.classList.toggle("text-faint", !pinned);
};
els.settingsLink.onclick = (e) => {
  e.preventDefault();
  window.difm.openExternal("https://www.di.fm/settings");
};

// --- Manage menu ----------------------------------------------------------
function closeMenu() {
  els.menu.classList.add("hidden");
  disarmClear();
}
function disarmClear() {
  clearArmed = false;
  clearTimeout(clearArmTimer);
  els.clearLabel.textContent = "Clear channels";
}
els.menuBtn.onclick = (e) => {
  e.stopPropagation();
  els.menu.classList.toggle("hidden");
  disarmClear();
};
document.addEventListener("click", (e) => {
  if (!els.menu.contains(e.target) && e.target !== els.menuBtn) closeMenu();
  if (!els.findMenu.contains(e.target) && !els.findBtn.contains(e.target))
    closeFindMenu();
});

els.replaceBtn.onclick = () => {
  closeMenu();
  importFlow();
};
els.clearBtn.onclick = () => {
  if (!clearArmed) {
    clearArmed = true;
    els.clearLabel.textContent = "Click again to confirm";
    clearArmTimer = setTimeout(disarmClear, 3000);
    return;
  }
  clearChannels();
};

// --- Find track on music services -----------------------------------------
const TRACK_SERVICES = {
  spotify: (q) => `https://open.spotify.com/search/${q}`,
  youtube: (q) => `https://www.youtube.com/results?search_query=${q}`,
  apple: (q) => `https://music.apple.com/us/search?term=${q}`,
  tidal: (q) => `https://listen.tidal.com/search?q=${q}`,
};

function closeFindMenu() {
  els.findMenu.classList.add("hidden");
}

// Enable/disable the lookup button based on whether real track metadata exists.
function setFindTrack(track) {
  currentTrack = track;
  els.findBtn.disabled = !track;
  if (!track) closeFindMenu();
}

els.findBtn.onclick = (e) => {
  e.stopPropagation();
  if (els.findBtn.disabled) return;
  els.findMenu.classList.toggle("hidden");
};

findItems.forEach((btn) => {
  btn.onclick = () => {
    if (!currentTrack) return;
    const build = TRACK_SERVICES[btn.dataset.service];
    if (build) {
      const query = encodeURIComponent(
        `${currentTrack.artist} ${currentTrack.title}`.trim(),
      );
      window.difm.openExternal(build(query));
    }
    closeFindMenu();
  };
});

// --- Volume ---------------------------------------------------------------
function applyVolume() {
  const v = Number(els.volume.value) / 100;
  audio.volume = v;
  audio.muted = v === 0;
  els.iconVol.classList.toggle("hidden", audio.muted);
  els.iconMute.classList.toggle("hidden", !audio.muted);
}
els.volume.oninput = () => {
  applyVolume();
  store.set("volume", els.volume.value);
};
els.muteBtn.onclick = () => {
  if (Number(els.volume.value) === 0) {
    els.volume.value = store.get("lastVolume", "80");
  } else {
    store.set("lastVolume", els.volume.value);
    els.volume.value = "0";
  }
  applyVolume();
  store.set("volume", els.volume.value);
};

// --- Playback -------------------------------------------------------------
function setPlayState(state) {
  // state: "playing" | "paused" | "loading"
  els.iconPlay.classList.toggle("hidden", state !== "paused");
  els.iconPause.classList.toggle("hidden", state !== "playing");
  els.iconLoading.classList.toggle("hidden", state !== "loading");
  els.playBtn.disabled = !current;

  // Animate the backdrop equalizer only while audio is actually playing.
  els.eq.classList.toggle("playing", state === "playing");

  for (const key in rowRefs) {
    const active = key === current;
    rowRefs[key].el.classList.toggle("bg-accent/12", active);
    rowRefs[key].el.classList.toggle("ring-1", active);
    rowRefs[key].el.classList.toggle("ring-accent/40", active);
  }
}

function playChannel(key) {
  const ch = channels.find((c) => c.key === key);
  if (!ch) return;
  current = key;
  store.set("lastChannel", key);

  audio.src = ch.streamUrl;
  audio.load();
  setPlayState("loading");
  audio.play().catch((err) => {
    console.error("play failed:", err);
    setPlayState("paused");
  });

  updateNowPlaying();
}

function stopPlayback() {
  audio.pause();
  audio.src = "";
}

els.playBtn.onclick = () => {
  if (!current) return;
  if (audio.paused) {
    // Re-fetch the live stream rather than resuming a stale buffer.
    playChannel(current);
  } else {
    stopPlayback();
    setPlayState("paused");
  }
};

audio.addEventListener("playing", () => setPlayState("playing"));
audio.addEventListener("waiting", () => setPlayState("loading"));
audio.addEventListener("pause", () => {
  if (audio.src) setPlayState("paused");
});
audio.addEventListener("error", () => {
  if (current && audio.src) setPlayState("paused");
});

// --- Now playing ----------------------------------------------------------
function updateNowPlaying() {
  const ch = channels.find((c) => c.key === current);
  if (ch) {
    els.npChannel.textContent = ch.name;
    setArt(ch.art);
    const np = nowPlaying[ch.baseKey];
    els.npTitle.textContent = np?.title || ch.name;
    els.npArtist.textContent = np?.artist || "Live radio";
    setFindTrack(
      np?.artist && np?.title ? { artist: np.artist, title: np.title } : null,
    );
  } else {
    setFindTrack(null);
  }
  for (const key in rowRefs) {
    const np = nowPlaying[rowRefs[key].baseKey];
    rowRefs[key].track.textContent = np ? `${np.artist} — ${np.title}` : "";
  }
}

function setArt(url) {
  if (url) {
    els.npArt.src = `${url}?size=160x160`;
    els.npArt.onload = () => {
      els.npArt.style.opacity = "1";
      els.npArtFallback.style.opacity = "0";
    };
    els.npArt.onerror = () => {
      els.npArt.style.opacity = "0";
      els.npArtFallback.style.opacity = "1";
    };
  } else {
    els.npArt.style.opacity = "0";
    els.npArtFallback.style.opacity = "1";
  }
}

async function pollNowPlaying() {
  try {
    nowPlaying = await window.difm.getNowPlaying();
    updateNowPlaying();
  } catch (err) {
    console.error("now playing fetch failed:", err.message);
  }
}

function startPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollNowPlaying();
  pollTimer = setInterval(pollNowPlaying, 20000);
}

// --- Channel list rendering ----------------------------------------------
function renderChannels() {
  els.list.innerHTML = "";
  for (const key in rowRefs) delete rowRefs[key];

  for (const ch of channels) {
    const row = document.createElement("button");
    row.className =
      "group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-hover";
    row.onclick = () => playChannel(ch.key);

    const art = document.createElement("div");
    art.className =
      "relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-surface ring-1 ring-line";
    if (ch.art) {
      const img = document.createElement("img");
      img.src = `${ch.art}?size=80x80`;
      img.alt = "";
      img.className = "h-full w-full object-cover";
      img.onerror = () => (img.style.display = "none");
      art.appendChild(img);
    }

    const text = document.createElement("div");
    text.className = "min-w-0 flex-1";
    const name = document.createElement("div");
    name.className = "truncate text-sm font-medium text-fg";
    name.textContent = ch.name;
    const track = document.createElement("div");
    track.className = "truncate text-[11px] text-faint";
    text.appendChild(name);
    text.appendChild(track);

    row.appendChild(art);
    row.appendChild(text);
    els.list.appendChild(row);

    rowRefs[ch.key] = { el: row, track, baseKey: ch.baseKey };
  }
}

// --- Import / clear flows -------------------------------------------------
async function importFlow() {
  let result;
  try {
    result = await window.difm.importChannels();
  } catch (err) {
    toast("Import failed.");
    console.error(err);
    return;
  }
  if (result.canceled) return;
  if (result.error) {
    toast(result.error);
    return;
  }

  channels = result.channels;
  renderChannels();
  startPolling();
  showPlayer();

  // Reset selection state from any previous playlist.
  setPlayState("paused");
  els.playBtn.disabled = true;
  toast(`Imported ${channels.length} channels.`);
}

async function clearChannels() {
  await window.difm.clearChannels();
  stopPlayback();
  channels = [];
  current = null;
  store.del("lastChannel");
  els.list.innerHTML = "";
  for (const key in rowRefs) delete rowRefs[key];
  els.npChannel.textContent = "Select a channel";
  els.npTitle.textContent = "—";
  els.npArtist.textContent = "Nothing playing";
  setArt(null);
  setFindTrack(null);
  showOnboarding();
  toast("Channels cleared.");
}

els.importBtn.onclick = importFlow;

// --- Init -----------------------------------------------------------------
async function init() {
  applyTheme(effectiveTheme());
  buildEq();
  els.volume.value = store.get("volume", "80");
  applyVolume();

  let data;
  try {
    data = await window.difm.getChannels();
  } catch (err) {
    console.error(err);
    showOnboarding();
    return;
  }

  if (!data || !data.length) {
    showOnboarding();
    return;
  }

  channels = data;
  renderChannels();
  startPolling();
  showPlayer();

  // Restore last channel selection (highlighted, not auto-played).
  const last = store.get("lastChannel", null);
  if (last && channels.some((c) => c.key === last)) {
    current = last;
    updateNowPlaying();
    els.playBtn.disabled = false;
    rowRefs[last]?.el.classList.add("bg-accent/12", "ring-1", "ring-accent/40");
  }
}

init();
