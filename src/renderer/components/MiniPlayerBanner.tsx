import {
  resolveMiniPlayerFrost,
  type MiniPlayerFrostConfig,
} from "../config/miniPlayerFrost";

interface MiniPlayerBannerProps {
  banner: string;
  frost?: Partial<MiniPlayerFrostConfig>;
}

export function MiniPlayerBanner({ banner, frost }: MiniPlayerBannerProps) {
  const cfg = resolveMiniPlayerFrost(frost);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        boxShadow: `inset 0 1px 0 color-mix(in srgb, var(--fg) ${cfg.insetHighlightOpacity * 100}%, transparent)`,
      }}
      aria-hidden
    >
      <img
        src={`${banner}?size=${cfg.bannerSize}`}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        style={{
          transform: `scale(${cfg.imageScale})`,
          opacity: cfg.imageOpacity,
          filter: `blur(${cfg.imageBlurPx}px) saturate(${cfg.imageSaturate})`,
        }}
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = "none";
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: `color-mix(in srgb, var(--surface) ${cfg.surfaceTintOpacity * 100}%, transparent)`,
          backdropFilter: `blur(${cfg.backdropBlurPx}px)`,
          WebkitBackdropFilter: `blur(${cfg.backdropBlurPx}px)`,
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to bottom right, color-mix(in srgb, var(--color-accent) ${cfg.accentTintOpacity * 100}%, transparent), color-mix(in srgb, var(--surface) ${cfg.viaSurfaceOpacity * 100}%, transparent) 45%, transparent)`,
        }}
      />
    </div>
  );
}
