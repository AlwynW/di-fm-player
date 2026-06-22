export type ChannelTab = "favorites" | "explore";

interface ChannelTabBarProps {
  active: ChannelTab;
  onChange: (tab: ChannelTab) => void;
}

export function ChannelTabBar({ active, onChange }: ChannelTabBarProps) {
  return (
    <div className="flex gap-1 rounded-lg bg-surface p-0.5">
      <button
        type="button"
        onClick={() => onChange("favorites")}
        className={`flex-1 rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-widest transition ${
          active === "favorites"
            ? "bg-accent/15 text-accent"
            : "text-faint hover:text-muted"
        }`}
      >
        Favorites
      </button>
      <button
        type="button"
        onClick={() => onChange("explore")}
        className={`flex-1 rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-widest transition ${
          active === "explore"
            ? "bg-accent/15 text-accent"
            : "text-faint hover:text-muted"
        }`}
      >
        Explore
      </button>
    </div>
  );
}
