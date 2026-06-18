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
  applyEqPalette();
}

// Tint the default equalizer bars with the active palette, swept left→right
// across its colours so right-click recolours the default visualizer too.
function applyEqPalette() {
  const colors = palettes[vizPalette].colors;
  const spans = els.eq.children;
  const per = Math.ceil(spans.length / colors.length) || 1;
  for (let i = 0; i < spans.length; i++) {
    spans[i].style.color = colors[Math.min(colors.length - 1, Math.floor(i / per))];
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

// --- Visualizer -----------------------------------------------------------
// Default (mode 0) is the CSS equalizer bars — zero JS cost. Clicking the
// strip cycles through canvas effects ported from visuals.html; right-click
// cycles the palette. The canvas loop only runs while a canvas mode is
// selected AND audio is playing AND the window is visible.
const vizWrap = document.getElementById("viz-wrap");
const vizCanvas = document.getElementById("viz");
const vizCtx = vizCanvas.getContext("2d");

// Fixed modulator defaults (the "Simulation Stations" track switching is
// intentionally dropped — we use one neutral default profile).
const VIZ = {
  speed: 1.0,
  intensity: 1.2,
  decay: 0.08,
  bpm: 122,
  bassBias: 1.15,
  trebleBias: 1.0,
};

const palettes = [
  { name: "DI Blue", colors: ["#588df3", "#3a6fe0", "#7cb0ff", "#3b9dff"] },
  { name: "Synthwave", colors: ["#ec4899", "#d946ef", "#a855f7", "#ef4444"] },
  { name: "Emerald", colors: ["#10b981", "#14b8a6", "#22c55e", "#84cc16"] },
  { name: "Mono", colors: ["#f8fafc", "#cbd5e1", "#64748b", "#94a3b8"] },
];

let vizMode = 0; // 0 = CSS bars; 1..N = canvas effects
let vizPalette = 0;
let VW = 0; // canvas size in CSS px
let VH = 0;
let rafId = 0;
let synthT = 0;
let bass = 0;
let mid = 0;
let treble = 0;

const hex2 = (a) =>
  Math.max(0, Math.min(255, Math.floor(a * 255)))
    .toString(16)
    .padStart(2, "0");

const vizEffects = [
  {
    name: "Neon Particles",
    init() {
      this.particles = [];
      const n = 50;
      for (let i = 0; i < n; i++) {
        this.particles.push({
          xPct: Math.random(),
          yOffset: (Math.random() - 0.5) * 30,
          speed: 0.001 + Math.random() * 0.003,
          size: 1 + Math.random() * 2,
          angle: Math.random() * Math.PI * 2,
          noiseFreq: 0.2 + Math.random() * 0.8,
        });
      }
    },
    render(t, b, m, tr) {
      const cy = VH / 2;
      const pal = palettes[vizPalette].colors;
      vizCtx.lineWidth = 0.5;
      vizCtx.strokeStyle = pal[1] + "12";
      vizCtx.beginPath();
      for (let i = 0; i < this.particles.length; i += 3) {
        const p1 = this.particles[i];
        const x1 = p1.xPct * VW;
        const y1 = cy + p1.yOffset + Math.sin(p1.angle) * (10 + b * 15);
        if (i + 1 < this.particles.length) {
          const p2 = this.particles[i + 1];
          const x2 = p2.xPct * VW;
          const y2 = cy + p2.yOffset + Math.sin(p2.angle) * (10 + b * 15);
          vizCtx.moveTo(x1, y1);
          vizCtx.lineTo(x2, y2);
        }
      }
      vizCtx.stroke();
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.xPct += p.speed * VIZ.speed;
        if (p.xPct > 1) p.xPct = 0;
        p.angle += 0.015 * VIZ.speed * (1 + tr);
        const x = p.xPct * VW;
        const y = cy + p.yOffset + Math.sin(p.angle * p.noiseFreq) * (12 + b * 20);
        vizCtx.fillStyle = pal[i % pal.length] + hex2(0.3 + m * 0.7);
        vizCtx.beginPath();
        vizCtx.arc(x, y, p.size * (1 + m * 0.5), 0, Math.PI * 2);
        vizCtx.fill();
      }
    },
  },
  {
    name: "Symmetric Waves",
    render(t, b, m, tr) {
      const cy = VH / 2;
      const pal = palettes[vizPalette].colors;
      for (let l = 0; l < 3; l++) {
        const amp = (8 + l * 6) * (0.6 + b * 1.4);
        const speedOffset = t * (1.2 + l * 0.4) * VIZ.speed;
        const freq = 0.004 + l * 0.002;
        const gradient = vizCtx.createLinearGradient(0, 0, VW, 0);
        gradient.addColorStop(0, pal[l % pal.length]);
        gradient.addColorStop(0.5, pal[(l + 1) % pal.length]);
        gradient.addColorStop(1, pal[(l + 2) % pal.length]);
        vizCtx.lineWidth = 1.2 + m * 2;
        vizCtx.strokeStyle = gradient;
        vizCtx.globalAlpha = 0.35 + l * 0.15 + b * 0.3;
        vizCtx.beginPath();
        vizCtx.moveTo(0, cy);
        for (let x = 0; x <= VW; x += 12) {
          const w = Math.sin(x * freq + speedOffset) * Math.cos(x * 0.001) * amp;
          const j = Math.cos(x * 0.04 - speedOffset * 2) * (2 * tr);
          vizCtx.lineTo(x, cy + w + j);
        }
        vizCtx.stroke();
        vizCtx.beginPath();
        vizCtx.moveTo(0, cy);
        for (let x = 0; x <= VW; x += 12) {
          const w = Math.sin(x * freq + speedOffset) * Math.cos(x * 0.001) * amp;
          const j = Math.cos(x * 0.04 - speedOffset * 2) * (2 * tr);
          vizCtx.lineTo(x, cy - (w + j));
        }
        vizCtx.stroke();
      }
      vizCtx.globalAlpha = 1;
    },
  },
  {
    name: "Laser Strings",
    render(t, b, m, tr) {
      const cy = VH / 2;
      const pal = palettes[vizPalette].colors;
      const n = 4;
      for (let i = 0; i < n; i++) {
        const stringY = cy + (i - (n - 1) / 2) * 12;
        const amp = (2 + i * 2) * b * VIZ.intensity * 5;
        const freqCount = 2 + Math.floor(m * 3);
        vizCtx.beginPath();
        vizCtx.moveTo(0, stringY);
        for (let x = 0; x <= VW; x += 10) {
          const nx = x / VW;
          const env = Math.sin(Math.PI * nx);
          const osc = Math.sin(nx * Math.PI * freqCount - t * 4 * VIZ.speed);
          const j = Math.cos(x * 0.05 + t * 10) * tr * 1.5;
          vizCtx.lineTo(x, stringY + osc * amp * env + j * env);
        }
        vizCtx.lineWidth = 1 + m * 1.5;
        vizCtx.strokeStyle = pal[i % pal.length] + "d0";
        vizCtx.stroke();
      }
    },
  },
  {
    name: "Liquid Aura",
    render(t, b, m, tr) {
      const cx = VW / 2;
      const cy = VH / 2;
      const pal = palettes[vizPalette].colors;
      const numShapes = 3;
      for (let s = 0; s < numShapes; s++) {
        const phase = s * (Math.PI / 1.5);
        const sizeFactor = 1 - s * 0.22;
        const baseRadX = VW * 0.38 * sizeFactor * (1 + b * 0.12);
        const baseRadY = VH * 0.36 * sizeFactor * (1 + b * 0.08);
        vizCtx.save();
        vizCtx.translate(cx, cy);
        vizCtx.scale(baseRadX / baseRadY, 1);
        vizCtx.beginPath();
        for (let i = 0; i <= 60; i++) {
          const angle = (i / 60) * Math.PI * 2;
          const sm = (1 + s * 0.4) * VIZ.speed;
          const n1 = Math.sin(angle * 3 - t * 1.4 * sm + phase) * (6 + b * 8);
          const n2 = Math.cos(angle * 5 + t * 2.2 * sm - phase) * (3 + tr * 6);
          const n3 = Math.sin(angle * 2 + t * 0.4) * (2 + m * 4);
          const r = baseRadY + n1 + n2 + n3;
          const x = Math.cos(angle) * r;
          const y = Math.sin(angle) * r;
          if (i === 0) vizCtx.moveTo(x, y);
          else vizCtx.lineTo(x, y);
        }
        vizCtx.closePath();
        const color = pal[s % pal.length];
        const aMax = 0.15 + 0.08 * (numShapes - s) + b * 0.08;
        const g = vizCtx.createRadialGradient(0, 0, baseRadY * 0.1, 0, 0, baseRadY * 1.15);
        g.addColorStop(0, color + hex2(aMax));
        g.addColorStop(0.5, color + hex2(aMax * 0.5));
        g.addColorStop(1, color + "00");
        vizCtx.fillStyle = g;
        vizCtx.fill();
        vizCtx.restore();
      }
    },
  },
  {
    name: "Meteor Sparks",
    init() {
      this.sparks = [];
      for (let i = 0; i < 18; i++) {
        this.sparks.push({
          x: Math.random(),
          y: 0.1 + Math.random() * 0.8,
          len: 10 + Math.random() * 40,
          speed: 0.004 + Math.random() * 0.012,
          colIdx: Math.floor(Math.random() * 4),
        });
      }
    },
    render(t, b, m, tr) {
      const pal = palettes[vizPalette].colors;
      for (let i = 0; i < this.sparks.length; i++) {
        const s = this.sparks[i];
        s.x += s.speed * VIZ.speed * (1 + b * 1.5);
        if (s.x > 1.05) {
          s.x = -0.05;
          s.y = 0.15 + Math.random() * 0.7;
        }
        const ax = s.x * VW;
        const ay = s.y * VH;
        const len = s.len * (1 + tr * 1.5);
        vizCtx.beginPath();
        vizCtx.moveTo(ax, ay);
        vizCtx.lineTo(ax - len, ay);
        vizCtx.strokeStyle = pal[s.colIdx % pal.length] + hex2(0.2 + m * 0.7);
        vizCtx.lineWidth = 1 + tr * 2;
        vizCtx.stroke();
        vizCtx.beginPath();
        vizCtx.arc(ax, ay, 2 * (1 + tr), 0, Math.PI * 2);
        vizCtx.fillStyle = "#ffffff" + hex2(0.2 + m * 0.7);
        vizCtx.fill();
      }
    },
  },
];

function vizSynth() {
  // Mirrors visuals.html's synthesizer but with a single fixed profile.
  if (audio.paused) {
    bass += -bass * 0.08;
    mid += -mid * 0.08;
    treble += -treble * 0.08;
    return;
  }
  synthT += 0.015 * VIZ.speed * (VIZ.bpm / 120);
  const rb = Math.abs(Math.sin(synthT * 1.8) * Math.cos(synthT * 0.5));
  bass = Math.min(1.8, (rb * 0.85 + 0.1) * VIZ.intensity * VIZ.bassBias);
  const rm = Math.abs(Math.cos(synthT * 1.2) + Math.sin(synthT * 0.65)) / 2;
  mid = Math.min(1.8, (rm * 0.75 + 0.15) * VIZ.intensity);
  const rt = Math.abs(Math.sin(synthT * 4.5) * Math.cos(synthT * 7.2));
  treble = Math.min(1.8, (rt * 0.7 + 0.1) * VIZ.intensity * VIZ.trebleBias);
}

function vizResize() {
  const r = vizWrap.getBoundingClientRect();
  VW = r.width;
  VH = r.height;
  if (!VW || !VH) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  vizCanvas.width = Math.round(VW * dpr);
  vizCanvas.height = Math.round(VH * dpr);
  vizCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const eff = vizEffects[vizMode - 1];
  if (eff && eff.init) eff.init();
}

function vizFrame(ts) {
  rafId = requestAnimationFrame(vizFrame);
  vizSynth();
  // Fade the previous frame toward transparency for the motion trails, rather
  // than painting a background — this keeps the canvas transparent so it blends
  // seamlessly with whatever is behind it (the app's themed gradient).
  vizCtx.globalCompositeOperation = "destination-out";
  vizCtx.fillStyle = `rgba(0, 0, 0, ${VIZ.decay})`;
  vizCtx.fillRect(0, 0, VW, VH);
  vizCtx.globalCompositeOperation = "source-over";
  const eff = vizEffects[vizMode - 1];
  if (eff) eff.render(ts * 0.002, bass, mid, treble);
  // Power down once paused and the motion has fully settled.
  if (audio.paused && bass < 0.02 && mid < 0.02 && treble < 0.02) vizStop(true);
}

function vizStart() {
  if (rafId || vizMode === 0 || document.hidden) return;
  if (els.player.style.display === "none") return;
  if (!VW) vizResize();
  rafId = requestAnimationFrame(vizFrame);
}

function vizStop(clear) {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
  if (clear && VW) vizCtx.clearRect(0, 0, VW, VH);
}

function vizApply() {
  const canvasMode = vizMode > 0;
  vizCanvas.style.display = canvasMode ? "block" : "none";
  els.eq.style.display = canvasMode ? "none" : "";
  if (canvasMode) {
    vizResize();
    if (!audio.paused) vizStart();
    else vizStop(true);
  } else {
    vizStop(false);
  }
}

vizWrap.addEventListener("click", (e) => {
  if (e.target === els.volume) return; // don't hijack volume clicks
  vizMode = (vizMode + 1) % (vizEffects.length + 1);
  store.set("vizMode", String(vizMode));
  vizApply();
  toast(`Visualizer: ${vizMode === 0 ? "Bars" : vizEffects[vizMode - 1].name}`);
});
vizWrap.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  vizPalette = (vizPalette + 1) % palettes.length;
  store.set("vizPalette", String(vizPalette));
  applyEqPalette();
  toast(`Palette: ${palettes[vizPalette].name}`);
});

audio.addEventListener("playing", vizStart);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) vizStop(false);
  else if (!audio.paused) vizStart();
});

function vizInit() {
  vizMode = parseInt(store.get("vizMode", "0"), 10) || 0;
  vizPalette = parseInt(store.get("vizPalette", "0"), 10) || 0;
  if (vizMode < 0 || vizMode > vizEffects.length) vizMode = 0;
  if (vizPalette < 0 || vizPalette >= palettes.length) vizPalette = 0;
  applyEqPalette();
  // Re-size + (re)start when the strip gains/changes size (e.g. player shown).
  new ResizeObserver(() => {
    if (vizMode > 0) {
      vizResize();
      if (!audio.paused) vizStart();
    }
  }).observe(vizWrap);
  vizApply();
}

// --- Init -----------------------------------------------------------------
async function init() {
  applyTheme(effectiveTheme());
  buildEq();
  vizInit();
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
