import type { PlayState } from "../types";

interface PlayStateIconProps {
  state: PlayState;
  size?: number;
}

export function PlayStateIcon({ state, size = 22 }: PlayStateIconProps) {
  if (state === "paused") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M8 5v14l11-7z" />
      </svg>
    );
  }
  if (state === "playing") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
      </svg>
    );
  }
  return (
    <svg
      className="animate-spin"
      width={size - 2}
      height={size - 2}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" opacity="0.9" />
    </svg>
  );
}
