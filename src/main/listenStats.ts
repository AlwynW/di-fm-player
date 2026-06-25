import { app } from "electron";
import fs from "fs";
import path from "path";

const CHECKPOINT_MS = 10 * 60_000;

export interface ChannelStats {
  name: string;
  lastListenedAt: string | null;
  totalPlayMinutes: number;
  startCount: number;
}

export interface ActiveSession {
  channelKey: string;
  channelName: string;
  startedAt: string;
  lastUpdatedAt: string;
  isPlaying: boolean;
}

export interface ListenStatsFile {
  channels: Record<string, ChannelStats>;
  session: ActiveSession | null;
}

function statsPath(): string {
  return path.join(app.getPath("userData"), "listen-stats.json");
}

export function getListenStatsPath(): string {
  return statsPath();
}

export function ensureListenStatsFile(): string {
  if (!fs.existsSync(statsPath())) {
    saveStats(emptyStats());
  }
  return statsPath();
}

function emptyStats(): ListenStatsFile {
  return { channels: {}, session: null };
}

function loadStats(): ListenStatsFile {
  try {
    const raw = fs.readFileSync(statsPath(), "utf8");
    const data = JSON.parse(raw) as ListenStatsFile;
    return {
      channels: data.channels ?? {},
      session: data.session ?? null,
    };
  } catch {
    return emptyStats();
  }
}

function saveStats(stats: ListenStatsFile): void {
  fs.writeFileSync(statsPath(), JSON.stringify(stats, null, 2), "utf8");
}

let stats: ListenStatsFile = emptyStats();
let checkpointTimer: ReturnType<typeof setTimeout> | null = null;

function cancelCheckpointTimer(): void {
  if (checkpointTimer) {
    clearTimeout(checkpointTimer);
    checkpointTimer = null;
  }
}

function ensureChannel(key: string, name: string): ChannelStats {
  if (!stats.channels[key]) {
    stats.channels[key] = {
      name,
      lastListenedAt: null,
      totalPlayMinutes: 0,
      startCount: 0,
    };
  } else if (name) {
    stats.channels[key].name = name;
  }
  return stats.channels[key];
}

function addPartialMinutes(endTimeMs: number): void {
  const session = stats.session;
  if (!session) return;

  const channel = ensureChannel(session.channelKey, session.channelName);
  const lastMs = Date.parse(session.lastUpdatedAt);
  const partial = Math.floor((endTimeMs - lastMs) / 60_000);
  if (partial > 0) {
    channel.totalPlayMinutes += partial;
  }
  channel.lastListenedAt = new Date(endTimeMs).toISOString();
}

function runCheckpoint(): void {
  const session = stats.session;
  if (!session?.isPlaying) return;

  const channel = ensureChannel(session.channelKey, session.channelName);
  channel.totalPlayMinutes += 10;
  const now = new Date().toISOString();
  session.lastUpdatedAt = now;
  channel.lastListenedAt = now;
  saveStats(stats);
}

function scheduleNextCheckpoint(): void {
  cancelCheckpointTimer();
  const session = stats.session;
  if (!session?.isPlaying) return;

  const msUntil =
    CHECKPOINT_MS - (Date.now() - Date.parse(session.lastUpdatedAt));
  checkpointTimer = setTimeout(() => {
    runCheckpoint();
    scheduleNextCheckpoint();
  }, Math.max(msUntil, 0));
}

function finalizeSession(endTimeMs: number): void {
  cancelCheckpointTimer();
  if (!stats.session) return;

  addPartialMinutes(endTimeMs);
  stats.session = null;
  saveStats(stats);
}

export function initListenStats(): void {
  stats = loadStats();
  if (stats.session) {
    finalizeSession(Date.parse(stats.session.lastUpdatedAt));
  }
}

export function shutdownListenStats(): void {
  finalizeSession(Date.now());
}

export function getListenStats(): ListenStatsFile {
  return structuredClone(stats);
}

export function onPlaybackStarted(channelKey: string, channelName: string): void {
  const session = stats.session;

  if (session && session.channelKey === channelKey) {
    session.isPlaying = true;
    saveStats(stats);
    scheduleNextCheckpoint();
    return;
  }

  if (session) {
    finalizeSession(Date.now());
  }

  const now = new Date().toISOString();
  const channel = ensureChannel(channelKey, channelName);
  channel.startCount += 1;

  stats.session = {
    channelKey,
    channelName,
    startedAt: now,
    lastUpdatedAt: now,
    isPlaying: true,
  };
  saveStats(stats);
  scheduleNextCheckpoint();
}

export function onPlaybackPaused(): void {
  const session = stats.session;
  if (!session) return;

  cancelCheckpointTimer();
  session.isPlaying = false;
  saveStats(stats);
}

export function onPlaybackStopped(): void {
  finalizeSession(Date.now());
}

export function resetListenStats(): void {
  cancelCheckpointTimer();
  stats = emptyStats();
  saveStats(stats);
}
