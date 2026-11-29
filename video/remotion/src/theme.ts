import { Easing, interpolate, spring } from "remotion";

/** Footnote / SendLess design tokens (after designprompts.dev/showcase/dayclose). */
export const COLORS = {
  ground: "#f9fdfc",
  canvas: "#fdfffe",
  step: "#f2f4f3",
  hairline: "#e4e8e7",
  ink: "#111413",
  ink2: "#474c4a",
  ink3: "#6a706d",
  accent: "#c32d3f",
  positive: "#276c4b",
  positiveTint: "#e6f1ea",
  fog: "#d3d9d8",
  night: "#0b0e0d",
  nightCanvas: "#111514",
  nightStep: "#191e1c",
  nightHairline: "#242a28",
  nightInk: "#eef2f1",
  nightInk3: "#7f8683",
} as const;

export const FONTS = {
  display: '"Rethink Sans", "Golos Text", system-ui, sans-serif',
  text: '"Golos Text", system-ui, sans-serif',
  mono: '"DM Mono", ui-monospace, Menlo, monospace',
} as const;

export const SHADOW_STAGE = "0 40px 64px -32px rgba(17,20,19,.26), 0 2px 6px -2px rgba(17,20,19,.08)";
export const SHADOW_OVERLAY = "0 12px 28px -10px rgba(17,20,19,.2), 0 2px 5px -1px rgba(17,20,19,.08)";

/** The house easing: a fast start that settles softly. */
export const EASE = Easing.bezier(0.22, 1, 0.36, 1);

/** 0 → 1 over `duration` frames from `start`, with the house easing; clamped. */
export function progress(frame: number, start: number, duration: number): number {
  return interpolate(frame, [start, start + duration], [0, 1], {
    easing: EASE,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
}

/** A spring that starts at `start`, for card arrivals. */
export function settle(frame: number, fps: number, start: number): number {
  return spring({ frame: frame - start, fps, config: { damping: 18, stiffness: 140, mass: 0.9 } });
}

export type Layout = { landscape: boolean; portrait: boolean; square: boolean; unit: number };

/** Layout facts for the current frame size. `unit` is 1 at 1080 px on the short side. */
export function layoutFor(width: number, height: number): Layout {
  return {
    landscape: width > height,
    portrait: height > width,
    square: width === height,
    unit: Math.min(width, height) / 1080,
  };
}
