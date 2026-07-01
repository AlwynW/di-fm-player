import { app, BrowserWindow, nativeImage, type NativeImage } from "electron";
import path from "path";

export type ThumbarAction = "prev" | "toggle" | "next";

export interface ThumbarState {
  hasControls: boolean;
  isPlaying: boolean;
  tooltip: string;
}

const DEFAULT_STATE: ThumbarState = {
  hasControls: false,
  isPlaying: false,
  tooltip: "DI.FM Player",
};

let iconSources: Record<"prev" | "play" | "pause" | "next", NativeImage> | null =
  null;
let latestState: ThumbarState = { ...DEFAULT_STATE };
let renderedControlsKey = "";
let renderedTooltip = "";
let applyThumbarState: ((state: ThumbarState) => void) | null = null;

function thumbarDir(): string {
  return path.join(app.getAppPath(), "src", "main", "thumbar");
}

function loadIconSources(): Record<
  "prev" | "play" | "pause" | "next",
  NativeImage
> {
  if (iconSources) return iconSources;
  const dir = thumbarDir();
  const load = (name: string) =>
    nativeImage
      .createFromPath(path.join(dir, name))
      .resize({ width: 16, height: 16 });

  iconSources = {
    prev: load("prev.png"),
    play: load("play.png"),
    pause: load("pause.png"),
    next: load("next.png"),
  };
  return iconSources;
}

function controlsKey(state: ThumbarState): string {
  return `${state.hasControls}:${state.isPlaying}`;
}

function updateTooltip(win: BrowserWindow, tooltip: string): void {
  if (win.isDestroyed()) return;
  if (renderedTooltip === tooltip) return;
  renderedTooltip = tooltip;
  win.setThumbnailToolTip(tooltip || DEFAULT_STATE.tooltip);
}

function setThumbarButtons(win: BrowserWindow, state: ThumbarState): void {
  if (win.isDestroyed() || !state.hasControls) {
    if (!win.isDestroyed()) {
      win.setThumbarButtons([]);
    }
    renderedControlsKey = "";
    return;
  }

  const nextKey = controlsKey(state);
  if (renderedControlsKey === nextKey) return;
  renderedControlsKey = nextKey;

  const icons = loadIconSources();
  const send = (action: ThumbarAction) => {
    if (win.isDestroyed()) return;
    win.webContents.send("taskbar:action", action);
  };

  win.setThumbarButtons([
    {
      tooltip: "Previous channel",
      icon: icons.prev,
      click() {
        send("prev");
      },
    },
    {
      tooltip: state.isPlaying ? "Pause" : "Play",
      icon: state.isPlaying ? icons.pause : icons.play,
      click() {
        send("toggle");
      },
    },
    {
      tooltip: "Next channel",
      icon: icons.next,
      click() {
        send("next");
      },
    },
  ]);
}

function renderThumbar(win: BrowserWindow, state: ThumbarState): void {
  if (win.isDestroyed()) return;
  updateTooltip(win, state.tooltip);
  setThumbarButtons(win, state);
}

export function initThumbar(win: BrowserWindow): void {
  if (process.platform !== "win32") return;

  loadIconSources();
  renderedControlsKey = "";
  renderedTooltip = "";

  const apply = (state: ThumbarState) => {
    latestState = state;
    renderThumbar(win, state);
  };

  applyThumbarState = apply;
  apply(latestState);

  win.on("show", () => {
    renderedControlsKey = "";
    apply(latestState);
  });
}

export function syncThumbarState(state: ThumbarState): void {
  latestState = state;
  applyThumbarState?.(state);
}

export function clearThumbar(): void {
  applyThumbarState = null;
  renderedControlsKey = "";
  renderedTooltip = "";
  latestState = { ...DEFAULT_STATE };
}
