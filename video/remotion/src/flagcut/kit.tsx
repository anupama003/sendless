import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { EASE, FONTS, progress } from "../theme";

/** The Flagsmith cut's look: one warm off-white stage with a faint grid and soft pop-colour glows. */
export const K = {
  bg: "#f7f6f2",
  ink: "#15122e",
  dim: "#6b6884",
  green: "#1f9d5c",
  violet: "#7b5cff",
  lime: "#c8f560",
  pink: "#ff5fa2",
  mint: "#2fe0a0",
  sky: "#4cc3ff",
  red: "#ff4d6a",
  orange: "#ffa53d",
  wa: "#25d366",
  card: "#ffffff",
  cardInk: "#16132e",
  cardDim: "#6b6884",
  cardLine: "#eceaf5",
} as const;
export const SERIF = '"Instrument Serif", Georgia, serif';
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const Backdrop: React.FC = () => {
  const a = useCurrentFrame() / 240;
  const glow = `radial-gradient(40% 50% at ${22 + 8 * Math.sin(a)}% ${28 + 8 * Math.cos(a * 1.3)}%, rgba(123,92,255,.13), transparent 70%),
    radial-gradient(38% 42% at ${78 + 8 * Math.cos(a)}% ${74 + 6 * Math.sin(a * 0.8)}%, rgba(200,245,96,.22), transparent 70%),
    radial-gradient(28% 30% at 88% 14%, rgba(255,95,162,.1), transparent 70%),
    radial-gradient(30% 30% at 12% 88%, rgba(76,195,255,.12), transparent 70%)`;
  const mask = "radial-gradient(70% 70% at 50% 50%, #000 30%, transparent 100%)";
  return (
    <AbsoluteFill style={{ background: K.bg }}>
      <AbsoluteFill style={{ background: glow }} />
      <AbsoluteFill
        style={{
          backgroundImage: "linear-gradient(rgba(21,18,46,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(21,18,46,.045) 1px, transparent 1px)",
          backgroundSize: "80px 80px",
          maskImage: mask,
          WebkitMaskImage: mask,
        }}
      />
    </AbsoluteFill>
  );
};

/** Springs a child into place from a direction, with a de-blur. Positioned by `style`. */
export const In: React.FC<{ at: number; from?: "up" | "down" | "left" | "right" | "zoom"; style?: React.CSSProperties; children: React.ReactNode }> = ({
  at,
  from = "up",
  style,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: { damping: 15, stiffness: 160, mass: 0.8 } });
  const d = (1 - s) * 70;
  const move = { up: `translateY(${d}px)`, down: `translateY(${-d}px)`, left: `translateX(${d}px)`, right: `translateX(${-d}px)`, zoom: `scale(${0.7 + 0.3 * s})` }[from];
  return (
    <div style={{ position: "absolute", ...style, opacity: interpolate(frame, [at, at + 8], [0, 1], clamp), transform: `${move} ${style?.transform ?? ""}`, filter: `blur(${(1 - Math.min(1, s)) * 8}px)` }}>
      {children}
    </div>
  );
};

/** Big headline, word by word; *words* in serif italic with a lime marker that wipes in. */
export const Headline: React.FC<{ text: string; at: number; size?: number; style?: React.CSSProperties; align?: "left" | "center" }> = ({
  text,
  at,
  size = 84,
  style,
  align = "center",
}) => {
  const frame = useCurrentFrame();
  const words = text.split(" ");
  return (
    <div style={{ position: "absolute", left: 0, right: 0, textAlign: align, fontFamily: FONTS.display, fontWeight: 600, fontSize: size, letterSpacing: "-0.035em", lineHeight: 1.05, color: K.ink, ...style }}>
      {words.map((w, i) => {
        const p = progress(frame, at + i * 3, 16);
        const hi = w.startsWith("*");
        const clean = w.replace(/\*/g, "");
        const mark = progress(frame, at + i * 3 + 8, 16);
        return (
          <span key={i} style={{ display: "inline-block", marginRight: size * 0.24, opacity: p, transform: `translateY(${(1 - p) * 32}px)` }}>
            {hi ? (
              <span style={{ position: "relative", display: "inline-block", zIndex: 0, padding: "0 0.08em", fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, fontSize: size * 1.12, letterSpacing: "-0.01em" }}>
                <span style={{ position: "absolute", left: 0, right: 0, bottom: "0.14em", height: "0.34em", borderRadius: "0.06em", background: "rgba(200,245,96,.9)", transform: `scaleX(${mark})`, transformOrigin: "left center", zIndex: -1 }} />
                {clean}
              </span>
            ) : (
              clean
            )}
          </span>
        );
      })}
    </div>
  );
};

/** A white product-UI card. */
export const UICard: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <div style={{ background: K.card, color: K.cardInk, borderRadius: 24, boxShadow: "0 40px 80px -36px rgba(40,30,110,.38), 0 0 0 1px #e7e4f2", fontFamily: FONTS.text, overflow: "hidden", ...style }}>
    {children}
  </div>
);

/** A dark glass card. */
export const Glass: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <div style={{ background: "rgba(255,255,255,.82)", border: "1px solid #e6e3f1", borderRadius: 24, color: K.ink, fontFamily: FONTS.text, boxShadow: "0 30px 60px -34px rgba(40,30,110,.35)", ...style }}>{children}</div>
);

/** A mouse pointer that glides along a path and ripples where it clicks. */
export const Pointer: React.FC<{ path: { f: number; x: number; y: number }[]; clicks?: number[]; color?: string }> = ({ path, clicks = [], color = "#15122e" }) => {
  const frame = useCurrentFrame();
  const fs = path.map((p) => p.f);
  const ease = { ...clamp, easing: EASE };
  const x = path.length > 1 ? interpolate(frame, fs, path.map((p) => p.x), ease) : path[0].x;
  const y = path.length > 1 ? interpolate(frame, fs, path.map((p) => p.y), ease) : path[0].y;
  const pressed = clicks.some((c) => frame >= c && frame < c + 6);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, opacity: interpolate(frame, [fs[0] - 6, fs[0]], [0, 1], clamp), pointerEvents: "none" }}>
      {clicks.map((c) => {
        const t = progress(frame, c, 18);
        if (frame < c || t >= 1) return null;
        return <div key={c} style={{ position: "absolute", left: x - 40, top: y - 40, width: 80, height: 80, borderRadius: 40, border: `4px solid ${K.violet}`, opacity: 1 - t, transform: `scale(${0.3 + t})` }} />;
      })}
      <svg width={46} height={46} viewBox="0 0 24 24" style={{ position: "absolute", left: x - 6, top: y - 4, transform: `scale(${pressed ? 0.85 : 1})`, filter: "drop-shadow(0 6px 10px rgba(0,0,0,.5))" }}>
        <path d="M3 2l7 19 2.6-7.4L20 11z" fill={color} stroke="#fff" strokeWidth={1.6} strokeLinejoin="round" />
      </svg>
    </div>
  );
};

/** A glowing primary button that dips when pressed. */
export const Btn: React.FC<{ label: string; pressAt?: number; style?: React.CSSProperties; size?: number }> = ({ label, pressAt, style, size = 26 }) => {
  const frame = useCurrentFrame();
  const press = pressAt !== undefined && frame >= pressAt && frame < pressAt + 8 ? 0.93 : 1;
  const glow = 0.5 + 0.5 * Math.sin(frame / 8);
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        padding: `${size * 0.55}px ${size * 1.1}px`,
        borderRadius: 14,
        background: "linear-gradient(180deg,#8c70ff,#6a48ff)",
        color: "#fff",
        fontFamily: FONTS.text,
        fontWeight: 600,
        fontSize: size,
        boxShadow: `0 12px 34px -8px rgba(123,92,255,${0.5 + 0.4 * glow})`,
        transform: `scale(${press})`,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {label}
    </span>
  );
};

/** An on/off switch; `t` is 0 (off) to 1 (on). */
export const Toggle: React.FC<{ t: number; size?: number }> = ({ t, size = 1 }) => (
  <span style={{ width: 56 * size, height: 32 * size, borderRadius: 16 * size, background: interpolate(t, [0, 1], [0, 1]) > 0.5 ? K.violet : "#c9c6da", position: "relative", flex: "none", display: "inline-block" }}>
    <span style={{ position: "absolute", left: (4 + 24 * t) * size, top: 4 * size, width: 24 * size, height: 24 * size, borderRadius: 12 * size, background: "#fff", boxShadow: "0 2px 4px rgba(0,0,0,.25)" }} />
  </span>
);

/** A rounded tag. */
export const Chip: React.FC<{ color: string; children: React.ReactNode; size?: number; solid?: boolean; mono?: boolean }> = ({ color, children, size = 20, solid = false, mono = false }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      padding: `${size * 0.3}px ${size * 0.7}px`,
      borderRadius: 999,
      background: solid ? color : `${color}26`,
      color: solid ? "#fff" : color,
      fontFamily: mono ? FONTS.mono : FONTS.text,
      fontWeight: 600,
      fontSize: size,
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </span>
);

/** The SendLess wordmark and a generic flag mark + "Flagsmith" (no third-party logo). */
export const SendLessMark: React.FC<{ size?: number; color?: string }> = ({ size = 96, color = K.ink }) => (
  <span style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: size, letterSpacing: "-0.055em", color, lineHeight: 1 }}>SendLess</span>
);

export const FlagsmithMark: React.FC<{ size?: number; color?: string }> = ({ size = 96, color = K.ink }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: size * 0.22, fontFamily: FONTS.display, fontWeight: 600, fontSize: size, letterSpacing: "-0.04em", color, lineHeight: 1 }}>
    <span style={{ width: size * 0.95, height: size * 0.95, borderRadius: size * 0.26, background: "linear-gradient(160deg,#9a7dff,#6a48ff)", display: "grid", placeItems: "center", boxShadow: "0 16px 40px -10px rgba(123,92,255,.8)" }}>
      <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24">
        <path d="M6 3v18M6 4h11l-2.5 4L17 12H6" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
    Flagsmith
  </span>
);

/** The Flagsmith features SendLess uses, ticking on one by one. */
export const FEATURES = ["Feature flags", "A/B Experiments", "Segments", "Remote config", "Identities & traits", "Flagsmith Cloud"];

export const TickRow: React.FC<{ at: number; step?: number; size?: number; style?: React.CSSProperties }> = ({ at, step = 6, size = 26, style }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 0, right: 0, display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 14, ...style }}>
      {FEATURES.map((f, i) => {
        const p = progress(frame, at + i * step, 12);
        const tick = progress(frame, at + i * step + 8, 10);
        return (
          <span
            key={f}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              padding: `${size * 0.45}px ${size * 0.8}px`,
              borderRadius: 999,
              background: "#fff",
              border: `1.5px solid ${tick > 0.5 ? "#9fd13a" : "#e4e1ef"}`,
              boxShadow: "0 10px 24px -16px rgba(40,30,110,.4)",
              color: K.ink,
              fontFamily: FONTS.text,
              fontWeight: 600,
              fontSize: size,
              opacity: p,
              transform: `translateY(${(1 - p) * 24}px)`,
            }}
          >
            <span style={{ width: size * 1.05, height: size * 1.05, borderRadius: 7, background: tick > 0.5 ? K.lime : "transparent", border: `2px solid ${tick > 0.5 ? "#9fd13a" : "#cfcbe0"}`, display: "grid", placeItems: "center" }}>
              <svg width={size * 0.8} height={size * 0.8} viewBox="0 0 24 24">
                <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#14112b" strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={24} strokeDashoffset={24 * (1 - tick)} />
              </svg>
            </span>
            {f}
          </span>
        );
      })}
    </div>
  );
};

type View = { x: number; y: number; s: number };

/**
 * A real dashboard screenshot in a window, panning/zooming from one view to another.
 * A view is the source-pixel top-left (x, y) and the display scale s (display px per source px).
 */
export const Shot: React.FC<{ src: string; w: number; h: number; from: View; to: View; start: number; dur: number; title: string; style?: React.CSSProperties }> = ({
  src,
  w,
  h,
  from,
  to,
  start,
  dur,
  title,
  style,
}) => {
  const frame = useCurrentFrame();
  const p = progress(frame, start, dur);
  const x = from.x + (to.x - from.x) * p;
  const y = from.y + (to.y - from.y) * p;
  const s = from.s + (to.s - from.s) * p;
  return (
    <div style={{ width: w, borderRadius: 18, overflow: "hidden", background: "#0f1424", boxShadow: "0 50px 100px -40px rgba(40,30,110,.55), 0 0 0 1px #d9d5ea", ...style }}>
      <div style={{ height: 44, display: "flex", alignItems: "center", gap: 8, padding: "0 16px", background: "#1a1f33", fontFamily: FONTS.text, fontSize: 18, color: K.dim }}>
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
          <span key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />
        ))}
        <span style={{ marginLeft: 12 }}>{title}</span>
      </div>
      <div style={{ width: w, height: h, overflow: "hidden", position: "relative" }}>
        <Img src={staticFile(src)} style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `scale(${s}) translate(${-x}px, ${-y}px)` }} />
      </div>
    </div>
  );
};

/** A number that counts up between frames. */
export const useCount = (to: number, at: number, dur: number, from = 0) => {
  const frame = useCurrentFrame();
  return from + (to - from) * progress(frame, at, dur);
};

/** Word-by-word caption bar; the current word lights up. */
export const Caption: React.FC<{ text: string; frames: number }> = ({ text, frames }) => {
  const frame = useCurrentFrame();
  const words = text.split(" ");
  const weights = words.map((w) => w.length + 2);
  const total = weights.reduce((a, b) => a + b, 0);
  const starts = weights.map((_, i) => (weights.slice(0, i).reduce((a, b) => a + b, 0) / total) * frames);
  const cur = Math.max(0, starts.filter((s) => s <= frame).length - 1);
  const CHUNK = 8;
  const chunk = Math.floor(cur / CHUNK);
  const shown = words.slice(chunk * CHUNK, chunk * CHUNK + CHUNK);
  if (frame < 0 || frame > frames + 6) return null;
  const chunkAt = starts[chunk * CHUNK] ?? 0;
  const enter = interpolate(frame, [chunkAt, chunkAt + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fade = interpolate(frame, [0, 6, frames, frames + 6], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, display: "flex", justifyContent: "center", opacity: fade }}>
      <div style={{ padding: "10px 22px", borderRadius: 14, background: "rgba(255,255,255,.94)", border: "1px solid #e4e1ef", boxShadow: "0 16px 30px -18px rgba(40,30,110,.4)", fontFamily: FONTS.text, fontWeight: 600, fontSize: 34, color: "rgba(21,18,46,.4)", opacity: chunk > 0 ? 0.35 + 0.65 * enter : 1, transform: `translateY(${chunk > 0 ? (1 - enter) * 8 : 0}px)` }}>
        {shown.map((w, i) => {
          const idx = chunk * CHUNK + i;
          return (
            <span key={idx} style={{ color: idx <= cur ? K.ink : undefined, marginRight: 10 }}>
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};
