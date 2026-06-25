import { useEffect, useRef, useState } from "react";
import { useImportChannels, useClearChannels } from "../hooks/useChannels";
import { usePlayer } from "../hooks/usePlayer";
import { useMiniPlayer } from "../hooks/useMiniPlayer";
import { useToast } from "./Toast";
import { removeStorageItem } from "../lib/storage";

interface ManageMenuProps {
  onClose: () => void;
  onOpenStats: () => void;
}

export function ManageMenu({ onClose, onOpenStats }: ManageMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const importMutation = useImportChannels();
  const clearMutation = useClearChannels();
  const { clearSelection } = usePlayer();
  const { miniPlayer, setMiniPlayer } = useMiniPlayer();
  const { showToast } = useToast();
  const [clearArmed, setClearArmed] = useState(false);
  const clearArmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const disarmClear = () => {
    setClearArmed(false);
    if (clearArmTimer.current) clearTimeout(clearArmTimer.current);
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [onClose]);

  const handleImport = async () => {
    onClose();
    try {
      const result = await importMutation.mutateAsync();
      if ("canceled" in result && result.canceled) return;
      if ("error" in result) {
        showToast(result.error);
        return;
      }
      if ("channels" in result) {
        showToast(`Imported ${result.channels.length} channels.`);
      }
    } catch (err) {
      showToast("Import failed.");
      console.error(err);
    }
  };

  const handleClear = async () => {
    if (!clearArmed) {
      setClearArmed(true);
      clearArmTimer.current = setTimeout(disarmClear, 3000);
      return;
    }
    onClose();
    disarmClear();
    await clearMutation.mutateAsync();
    clearSelection();
    removeStorageItem("lastChannel");
    showToast("Channels cleared.");
  };

  return (
    <div
      ref={menuRef}
      className="no-drag absolute right-2 top-10 z-20 w-44 overflow-hidden rounded-lg border border-line bg-surface shadow-xl shadow-black/30"
    >
      <button
        type="button"
        onClick={() => {
          onClose();
          void setMiniPlayer(!miniPlayer);
        }}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-fg hover:bg-hover"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="7" width="18" height="10" rx="2" />
          <path d="M7 7V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2" />
        </svg>
        {miniPlayer ? "Exit mini player" : "Mini player"}
      </button>
      <button
        type="button"
        onClick={() => {
          onClose();
          onOpenStats();
        }}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-fg hover:bg-hover"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3 3v18h18" />
          <path d="M7 16l4-4 4 4 6-6" />
        </svg>
        Listen stats
      </button>
      <button
        type="button"
        title="Replaces all channels, including any added from Explore"
        onClick={handleImport}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-fg hover:bg-hover"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <path d="M17 8l-5-5-5 5" />
          <path d="M12 3v12" />
        </svg>
        Replace .pls file…
      </button>
      <button
        type="button"
        onClick={handleClear}
        className="flex w-full items-center gap-2 border-t border-line px-3 py-2 text-left text-xs text-red-500 hover:bg-red-500/10"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 6h18" />
          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
        </svg>
        <span>{clearArmed ? "Click again to confirm" : "Clear channels"}</span>
      </button>
    </div>
  );
}
