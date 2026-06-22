export interface MiniPlayerFrostConfig {
  /** CDN `size` query for the banner image */
  bannerSize: string;
  /** CSS scale on the banner image (1 = 100%) */
  imageScale: number;
  /** Banner image opacity (0–1) */
  imageOpacity: number;
  /** Gaussian blur on the banner image, in px */
  imageBlurPx: number;
  /** CSS saturate filter on the banner image (1 = normal) */
  imageSaturate: number;
  /** Surface tint overlay opacity (0–1) */
  surfaceTintOpacity: number;
  /** Backdrop blur on the frost layer, in px */
  backdropBlurPx: number;
  /** Accent color strength in the gradient (0–1) */
  accentTintOpacity: number;
  /** Surface color strength in the gradient mid-stop (0–1) */
  viaSurfaceOpacity: number;
  /** Top inset highlight opacity (0–1) */
  insetHighlightOpacity: number;
}

/** Edit these values to tune the mini player frost effect. */
export const MINI_PLAYER_FROST: MiniPlayerFrostConfig = {
  bannerSize: "720x480",
  imageScale: 1.1,
  imageOpacity: 0.38,
  imageBlurPx: 24,
  imageSaturate: 1.15,
  surfaceTintOpacity: 0.35,
  backdropBlurPx: 40,
  accentTintOpacity: 0.07,
  viaSurfaceOpacity: 0.2,
  insetHighlightOpacity: 0.06,
};

export function resolveMiniPlayerFrost(
  overrides?: Partial<MiniPlayerFrostConfig>,
): MiniPlayerFrostConfig {
  return { ...MINI_PLAYER_FROST, ...overrides };
}
