import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useListenStatsQuery } from "../hooks/useChannels";
import {
  formatLastListened,
  formatListenMinutes,
} from "../lib/formatListenTime";

interface ArtworkStatsTooltipProps {
  channelKey: string | null;
  children: ReactNode;
  className?: string;
  placement?: "top" | "right";
}

export function ArtworkStatsTooltip({
  channelKey,
  children,
  className,
  placement = "top",
}: ArtworkStatsTooltipProps) {
  const triggerRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const { data } = useListenStatsQuery(hovered && !!channelKey);

  const stats = channelKey ? data?.channels[channelKey] : undefined;
  const showTooltip = hovered && channelKey && stats;
  const showEmpty = hovered && channelKey && !stats;

  useEffect(() => {
    if (!hovered || !triggerRef.current) return;

    const updatePosition = () => {
      const rect = triggerRef.current!.getBoundingClientRect();
      if (placement === "right") {
        setPosition({
          top: rect.top + rect.height / 2,
          left: rect.right + 8,
        });
      } else {
        setPosition({
          top: rect.top - 8,
          left: rect.left + rect.width / 2,
        });
      }
    };

    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [hovered, placement]);

  const transform =
    placement === "right" ? "translateY(-50%)" : "translate(-50%, -100%)";

  const panel = showTooltip ? (
    <div
      className="pointer-events-none fixed z-[9999] w-44 rounded-lg border border-line bg-surface px-3 py-2 text-left shadow-xl shadow-black/30"
      style={{ top: position.top, left: position.left, transform }}
    >
      <div className="text-[10px] font-semibold uppercase tracking-wider text-accent">
        Listen stats
      </div>
      <div className="mt-1.5 space-y-1 text-xs text-fg">
        <div>
          <span className="text-muted">Started </span>
          <span className="font-medium">{stats.startCount}</span>
          <span className="text-muted"> times</span>
        </div>
        <div>
          <span className="text-muted">Total </span>
          <span className="font-medium">
            {formatListenMinutes(stats.totalPlayMinutes)}
          </span>
        </div>
        <div>
          <span className="text-muted">Last </span>
          <span className="font-medium">
            {formatLastListened(stats.lastListenedAt)}
          </span>
        </div>
      </div>
    </div>
  ) : showEmpty ? (
    <div
      className="pointer-events-none fixed z-[9999] w-36 rounded-lg border border-line bg-surface px-3 py-2 text-center text-xs text-muted shadow-xl shadow-black/30"
      style={{ top: position.top, left: position.left, transform }}
    >
      No stats yet
    </div>
  ) : null;

  return (
    <>
      <div
        ref={triggerRef}
        className={`relative ${className ?? ""}`}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {children}
      </div>
      {panel && createPortal(panel, document.body)}
    </>
  );
}
