import React, { useEffect, useState } from "react";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, SHADOW_OVERLAY, progress, settle } from "./theme";

const FONT_URL =
  "https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Golos+Text:wght@400;500;600&family=Rethink+Sans:wght@500;600&family=Instrument+Serif:ital@0;1&display=block";

/** Loads the three typefaces and holds rendering until they are ready, so no frame renders in a fallback font. */
export const Fonts: React.FC = () => {
  const [handle] = useState(() => delayRender("Loading fonts"));
  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = FONT_URL;
    document.head.appendChild(link);
    const families = ['500 40px "Rethink Sans"', '600 40px "Rethink Sans"', '400 20px "Golos Text"', '600 20px "Golos Text"', '400 20px "DM Mono"', 'italic 400 40px "Instrument Serif"'];
    link.onload = () => {
      Promise.all(families.map((f) => document.fonts.load(f)))
        .catch(() => undefined) // render with fallbacks rather than hang if the font host is unreachable
        .finally(() => continueRender(handle));
    };
    link.onerror = () => continueRender(handle);
  }, [handle]);
  return null;
};

/** A floating card that rises 24 px and settles with a spring, Grami-style. */
export const FloatCard: React.FC<{
  start: number;
  style?: React.CSSProperties;
  tilt?: number;
  dark?: boolean;
  children: React.ReactNode;
}> = ({ start, style, tilt = 0, dark = false, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = settle(frame, fps, start);
  return (
    <div
      style={{
        background: dark ? COLORS.nightCanvas : COLORS.canvas,
        border: `1px solid ${dark ? COLORS.nightHairline : COLORS.hairline}`,
        borderRadius: 16,
        boxShadow: SHADOW_OVERLAY,
        opacity: Math.min(1, s * 1.4),
        transform: `translateY(${(1 - s) * 24}px) rotate(${(1 - s) * tilt}deg)`,
        color: dark ? COLORS.nightInk : COLORS.ink,
        fontFamily: FONTS.text,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** A bold badge, e.g. "Offer in Flagsmith: 1 field, no deploy". */
export const Badge: React.FC<{ tone: "muted" | "brand"; start: number; children: React.ReactNode; size?: number }> = ({
  tone,
  start,
  children,
  size = 22,
}) => {
  const frame = useCurrentFrame();
  const p = progress(frame, start, 18);
  const brand = tone === "brand";
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        padding: `${size * 0.5}px ${size * 0.8}px`,
        borderRadius: 10,
        fontFamily: FONTS.text,
        fontWeight: 600,
        fontSize: size,
        background: brand ? COLORS.ink : COLORS.step,
        color: brand ? COLORS.canvas : COLORS.ink3,
        opacity: p,
        transform: `translateY(${(1 - p) * 12}px)`,
      }}
    >
      {children}
    </div>
  );
};

/** A green confirmation toast that springs in from above. */
export const Toast: React.FC<{ start: number; children: React.ReactNode; size?: number }> = ({ start, children, size = 22 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = settle(frame, fps, start);
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        padding: `${size * 0.6}px ${size * 0.9}px`,
        borderRadius: 12,
        background: COLORS.positiveTint,
        color: COLORS.positive,
        fontFamily: FONTS.text,
        fontWeight: 600,
        fontSize: size,
        boxShadow: SHADOW_OVERLAY,
        opacity: Math.min(1, s * 1.5),
        transform: `translateY(${(1 - s) * -28}px) scale(${0.96 + s * 0.04})`,
      }}
    >
      <Check size={size * 1.1} color={COLORS.positive} />
      {children}
    </div>
  );
};

export const Check: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

/** A cursor arrow that glides between points with the house easing. */
export const Cursor: React.FC<{ path: { frame: number; x: number; y: number }[]; clickAt?: number[] }> = ({ path, clickAt = [] }) => {
  const frame = useCurrentFrame();
  let x = path[0].x;
  let y = path[0].y;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    if (frame >= a.frame) {
      const t = progress(frame, a.frame, Math.max(1, b.frame - a.frame));
      x = a.x + (b.x - a.x) * t;
      y = a.y + (b.y - a.y) * t;
    }
  }
  const pressed = clickAt.some((c) => frame >= c && frame < c + 5);
  const ring = clickAt.map((c) => progress(frame, c, 14)).find((p) => p > 0 && p < 1) ?? 0;
  return (
    <div style={{ position: "absolute", left: x, top: y, pointerEvents: "none", zIndex: 50 }}>
      {ring > 0 && (
        <div
          style={{
            position: "absolute",
            left: -18,
            top: -18,
            width: 36,
            height: 36,
            borderRadius: "50%",
            border: `2px solid ${COLORS.ink}`,
            opacity: 1 - ring,
            transform: `scale(${0.6 + ring})`,
          }}
        />
      )}
      <svg width={28} height={28} viewBox="0 0 24 24" style={{ transform: `scale(${pressed ? 0.88 : 1})`, filter: "drop-shadow(0 2px 3px rgba(0,0,0,.3))" }}>
        <path d="M4 3l7 17 2.5-7L21 10.5z" fill={COLORS.ink} stroke={COLORS.canvas} strokeWidth={1.5} strokeLinejoin="round" />
      </svg>
    </div>
  );
};
