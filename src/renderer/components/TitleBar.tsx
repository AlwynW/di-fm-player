import { useState } from "react";
import { useTheme } from "../hooks/useTheme";
import { useMiniPlayer } from "../hooks/useMiniPlayer";
import { difm } from "../lib/difm";
import { ManageMenu } from "./ManageMenu";
import logoUrl from "../assets/logo.svg";

interface TitleBarProps {
  showManageMenu: boolean;
  onOpenStats?: () => void;
}

export function TitleBar({ showManageMenu, onOpenStats }: TitleBarProps) {
  const { theme, toggleTheme } = useTheme();
  const { setMiniPlayer } = useMiniPlayer();
  const [pinned, setPinned] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogoDoubleClick = () => {
    if (!showManageMenu) return;
    void setMiniPlayer(true);
  };

  return (
    <header className="relative flex items-center justify-between border-b border-line px-3 py-2">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <div
          className="no-drag shrink-0"
          onDoubleClick={handleLogoDoubleClick}
          title={showManageMenu ? "Double-click for mini player" : undefined}
        >
          <img src={logoUrl} alt="DI.FM" className="h-5 w-auto" />
        </div>
          <span className="text-xs text-muted">(unofficial)</span>
        <div className="drag h-6 min-w-4 flex-1" aria-hidden="true" />
      </div>
      <div className="no-drag flex items-center gap-1">
        <button
          type="button"
          title="Toggle light / dark"
          onClick={toggleTheme}
          className="grid h-6 w-6 place-items-center rounded text-faint transition hover:bg-hover hover:text-fg"
        >
          {theme === "dark" ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" />
            </svg>
          )}
        </button>
        {showManageMenu && onOpenStats && (
          <button
            type="button"
            title="Manage channels"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((o) => !o);
            }}
            className="grid h-6 w-6 place-items-center rounded text-faint transition hover:bg-hover hover:text-fg"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="5" cy="12" r="1.6" />
              <circle cx="12" cy="12" r="1.6" />
              <circle cx="19" cy="12" r="1.6" />
            </svg>
          </button>
        )}
        <button
          type="button"
          title="Always on top"
          onClick={async () => {
            const next = await difm.togglePin();
            setPinned(next);
          }}
          className={`grid h-6 w-6 place-items-center rounded transition hover:bg-hover hover:text-fg ${
            pinned ? "bg-hover text-accent" : "text-faint"
          }`}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 17v5" />
            <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
          </svg>
        </button>
        <button
          type="button"
          title="Minimize"
          onClick={() => difm.minimize()}
          className="grid h-6 w-6 place-items-center rounded text-faint transition hover:bg-hover hover:text-fg"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M5 12h14" />
          </svg>
        </button>
        <button
          type="button"
          title="Close"
          onClick={() => difm.close()}
          className="grid h-6 w-6 place-items-center rounded text-faint transition hover:bg-red-500 hover:text-white"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
      {showManageMenu && menuOpen && onOpenStats && (
        <ManageMenu
          onClose={() => setMenuOpen(false)}
          onOpenStats={() => {
            setMenuOpen(false);
            onOpenStats();
          }}
        />
      )}
    </header>
  );
}
