# DI.FM Player

A compact, always-available companion player for your DI.FM favorite channels.

![compact player](https://img.shields.io/badge/electron-compact%20player-3b9dff)

## Features

- **First-run onboarding** that walks you through exporting your `.pls` from
  DI.FM, then imports it with a file picker
- Your channels are **saved locally on this device** so you only import once;
  **Replace** or **Clear** them any time from the ⋯ menu
- Plays both **AAC and MP3** streams (any quality you export)
- Live **now playing** artist/title for every channel (refreshes every 20s)
- Channel artwork pulled from the DI.FM catalog
- Compact, frameless window with a pin (always-on-top), minimize and close
- Volume / mute, animated equalizer on the active channel
- Remembers your last channel and volume
- Styled with Tailwind CSS

## Getting your playlist

1. Open [di.fm/settings](https://www.di.fm/settings) and sign in
2. Select **Player Settings**
3. Under **Player Settings**, pick your quality (128k AAC, 320k MP3 or
   64k AAC) and click **Download .pls file**
4. In the app, click **Choose .pls file** and select that download

Your playlist is stored at
`%APPDATA%/difm-player/favorites.json` — a local copy you fully control.
Use the ⋯ menu → **Clear channels** to remove it, or **Replace .pls file…**
to swap in a new export.

## Run

```bash
npm install      # first time only
npm start        # builds CSS, then launches the app
```

During development, to rebuild CSS on change while running Electron:

```bash
npm run dev
```

## How it works

- `main.js` — Electron main process. Imports/parses the `.pls`, keeps the local
  copy in `userData`, fetches the channel catalog and live track metadata from
  `api.audioaddict.com` (kept in the main process to avoid browser CORS), and
  handles window controls.
- `preload.js` — safe `contextBridge` API exposed to the renderer.
- `src/index.html` + `src/renderer.js` — the UI and playback logic
  (HTML5 `<audio>` streaming the DI.FM URLs).
- `src/input.css` → `dist/output.css` — Tailwind build.

Higher-quality exports use suffixed stream paths (e.g. `techno_hi` for 320k
MP3). The app maps these back to the base channel key (longest catalog-key
prefix match) so artwork and "now playing" still line up.

## Notes

- The stream URLs in your `.pls` contain your premium listen key, so playback
  requires your existing DI.FM premium subscription. Keep the file private.
- To change channels, just import a fresh export — no code changes needed.
