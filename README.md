# DI.FM Player (unofficial)

A compact, always-available companion player for your DI.FM favorite channels.
It lives in a small frameless window, remembers your channels and volume, shows
live "now playing" info, and ships with a set of visualizers in
both light and dark themes.

> **This is an unofficial hobby project and is not affiliated with DI.FM.**

---

## Overview

### Get started in seconds

First launch walks you through exporting your personal playlist from DI.FM and
importing it with a single file picker — no accounts or config files to edit.

![Welcome / onboarding screen](screenshots/app-start.png)

### Light & dark themes

The whole player adapts to a clean light theme or a deep dark theme. Toggle it
any time from the title bar.

![Player in light mode](screenshots/light-mode.png)
![Player in dark mode](screenshots/dark-mode.png)

### Mini player

Shrink down to a tiny now-playing bar that stays out of your way — artwork,
track, play/pause, quick track search, and an expand button.

![Compact mini player](screenshots/mini-player.png)

### Find the track anywhere

Don't just listen — click the search icon to jump straight to the current track
on Spotify, YouTube, Apple Music or Tidal.

![Find track on Spotify / YouTube / Apple Music / Tidal](screenshots/search-track.png)

### Fun little visualizers

The volume bar doubles as a  visualizer. It's not currently linked to the audio source. Cycle
through several styles to match your mood.

![Neon Particles visualizer](screenshots/visualiser-1.png)
![Symmetric Waves visualizer](screenshots/visualiser-2.png)
![Wave visualizer in light mode](screenshots/visualiser-3.png)

---

## How to use

### 1. Get your playlist from DI.FM

1. Open [di.fm/settings](https://www.di.fm/settings) and sign in.
2. Select **Player Settings**.
3. Pick your quality (128k AAC, 320k MP3 or 64k AAC) and click
   **Download .pls file**.

### 2. Import it

In the app, click **Choose .pls file** and select that download. Your channels
are saved **locally on this device**, so you only import once.

Your playlist is stored at `%APPDATA%/difm-player-unofficial/favorites.json` — a local copy
you fully control. From the ⋯ menu you can **Replace .pls file…** to swap in a
new export (this replaces all channels, including any added from Explore), or
**Clear channels** to remove it.

### 3. Listen

- Pick any channel from your **Favorites** list to start streaming.
- Switch to **Explore** to browse the full DI.FM catalog, play any channel, and
  star ones you want to keep in Favorites.
- Play/pause, adjust volume or mute, and watch the visualizer.
- Use the search icon to **find the current track** on Spotify, YouTube, Apple
  Music or Tidal.
- Switch between **light and dark** themes from the title bar.
- Toggle the **mini player** for a compact, stay-out-of-the-way layout.
- **Pin** the window to keep it always on top.

The app remembers your last channel, volume, theme and visualizer, and refreshes
the now-playing artist/title every 20 seconds.

> The stream URLs in your `.pls` contain your premium listen key, so playback
> requires your existing DI.FM premium subscription. Keep the file private.

---

## Development & install

Built with **Electron + Vite + React + TypeScript** and **Tailwind CSS**.

### Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended)

### Run from source

```bash
npm install   # first time only
npm run dev    # launch the app with hot reload
```

### Build a distributable

```bash
npm run build  # type-check and bundle into ./out
npm run pack   # build an unpacked app into ./release
npm run dist   # build a full installer into ./release
```

### Project layout

- `src/main/index.ts` — Electron main process. Imports/parses the `.pls`, keeps
  the local copy in `userData`, fetches the channel catalog and live track
  metadata from `api.audioaddict.com` (kept in the main process to avoid browser
  CORS), and handles window controls.
- `src/preload/index.ts` — safe `contextBridge` API exposed to the renderer.
- `src/renderer/` — the React UI and playback logic (HTML5 `<audio>` streaming
  the DI.FM URLs), including components, hooks, and the visualizers in
  `src/renderer/viz/`.
- Tailwind CSS is wired in through `@tailwindcss/vite`, so styles build
  automatically — no separate CSS step.

Higher-quality exports use suffixed stream paths (e.g. `techno_hi` for 320k MP3).
The app maps these back to the base channel key (longest catalog-key prefix
match) so artwork and "now playing" still line up.
