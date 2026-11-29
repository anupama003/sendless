import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS, progress, settle } from "../theme";

/** Pop palette, after the Envato "SaaS Product Promo" and Grami references. */
export const POP = {
  night: "#0c0824",
  indigo: "#1b0f5c",
  violet: "#6d4cff",
  lilac: "#a78bfa",
  pink: "#ff5fa2",
  mint: "#2ee6a8",
  sky: "#38bdf8",
  orange: "#ff8a3d",
  lemon: "#ffd84d",
  crimson: "#c32d3f",
  ink: "#120f2b",
  ink2: "#4a4766",
  paper: "#ffffff",
  mist: "#eef0ff",
  grey: "#c9ccd1",
  greyInk: "#3b3f45",
} as const;

export const GRADIENT_TEXT = "linear-gradient(90deg, #7c6cff 0%, #c084fc 55%, #ff5fa2 100%)";
export const SERIF = '"Instrument Serif", Georgia, serif';

export type Mood = "grey" | "light" | "night";

/** Blurred colour blobs that drift slowly; grey mood is desaturated with a handheld wobble. */
export const PopBg: React.FC<{ mood: Mood; children?: React.ReactNode; seed?: string }> = ({ mood, children, seed = "bg" }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const drift = (i: number) => Math.sin(frame / (70 + i * 13) + i) * 60;
  const blobs =
    mood === "night"
      ? [POP.violet, "#3b2bd9", POP.pink, "#1e3a8a"]
      : mood === "light"
        ? ["#c7d2fe", "#e9d5ff", "#bae6fd", "#fbcfe8"]
        : ["#d9dbe0", "#c7cad1", "#e3e5e8", "#cfd2d8"];
  const base = mood === "night" ? POP.night : mood === "light" ? "#f4f5ff" : "#e6e8eb";
  const wobble = mood === "grey" ? { rot: Math.sin(frame / 23) * 0.5, x: Math.sin(frame / 17) * 5, y: Math.cos(frame / 21) * 4 } : { rot: 0, x: 0, y: 0 };
  return (
    <AbsoluteFill style={{ background: base, overflow: "hidden" }}>
      {blobs.map((c, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: width * 0.62,
            height: width * 0.62,
            left: width * (0.05 + 0.42 * random(`${seed}-x-${i}`)) - width * 0.2 + drift(i),
            top: height * (0.1 + 0.6 * random(`${seed}-y-${i}`)) - width * 0.3 + drift(i + 2),
            borderRadius: "50%",
            background: c,
            opacity: mood === "night" ? 0.55 : 0.7,
            filter: `blur(${width * 0.09}px)`,
          }}
        />
      ))}
      <AbsoluteFill style={{ transform: `translate(${wobble.x}px, ${wobble.y}px) rotate(${wobble.rot}deg)`, filter: mood === "grey" ? "saturate(0.15)" : "none" }}>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

type Word = { text: string; accent?: "gradient" | "serif" | "pink" | "mint" };

/** A headline whose words blur and rise in one after another (80 ms stagger). */
export const Headline: React.FC<{
  words: Word[];
  start?: number;
  size: number;
  color?: string;
  align?: "left" | "center";
  style?: React.CSSProperties;
}> = ({ words, start = 0, size, color = POP.ink, align = "center", style }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        fontFamily: FONTS.display,
        fontWeight: 600,
        fontSize: size,
        lineHeight: 1.05,
        letterSpacing: "-0.04em",
        color,
        textAlign: align,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        gap: `0 ${size * 0.26}px`,
        ...style,
      }}
    >
      {words.map((w, i) => {
        const p = progress(frame, start + i * 3, 16);
        const accentStyle: React.CSSProperties =
          w.accent === "gradient"
            ? { backgroundImage: GRADIENT_TEXT, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }
            : w.accent === "serif"
              ? { fontFamily: SERIF, fontStyle: "italic", fontWeight: 400, letterSpacing: "-0.01em" }
              : w.accent === "pink"
                ? { color: POP.pink }
                : w.accent === "mint"
                  ? { color: POP.mint }
                  : {};
        return (
          <span
            key={`${w.text}-${i}`}
            style={{
              display: "inline-block",
              opacity: p,
              filter: `blur(${(1 - p) * 10}px)`,
              transform: `translateY(${(1 - p) * size * 0.3}px)`,
              ...accentStyle,
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

/** Parse "Plain words *gradient* _serif_" into Words. */
export function words(line: string): Word[] {
  return line.split(" ").map((t) => {
    if (t.startsWith("*") && t.endsWith("*")) return { text: t.slice(1, -1), accent: "gradient" };
    if (t.startsWith("_") && t.endsWith("_")) return { text: t.slice(1, -1), accent: "serif" };
    if (t.startsWith("+") && t.endsWith("+")) return { text: t.slice(1, -1), accent: "pink" };
    if (t.startsWith("~") && t.endsWith("~")) return { text: t.slice(1, -1), accent: "mint" };
    return { text: t };
  });
}

/** Rounded pop-colour squares floating around the frame, like app icons. */
export const FloatingIcons: React.FC<{ count?: number; start?: number; seed?: string; muted?: boolean }> = ({
  count = 10,
  start = 0,
  seed = "icons",
  muted = false,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const colors = [POP.pink, POP.mint, POP.sky, POP.violet, POP.orange, POP.lemon, POP.lilac];
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: count }, (_, i) => {
        const s = settle(frame, fps, start + i * 3);
        const size = (44 + random(`${seed}-s-${i}`) * 40) * (width / 1920);
        const edge = random(`${seed}-e-${i}`) > 0.5;
        const x = edge ? random(`${seed}-x-${i}`) * 0.25 : 0.75 + random(`${seed}-x-${i}`) * 0.22;
        const y = 0.08 + random(`${seed}-y-${i}`) * 0.82;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x * width,
              top: y * height + Math.sin((frame + i * 20) / 30) * 10,
              width: size,
              height: size,
              borderRadius: size * 0.28,
              background: muted ? "#b9bcc3" : colors[i % colors.length],
              opacity: s * (muted ? 0.6 : 0.9),
              transform: `scale(${s}) rotate(${(1 - s) * 40 + Math.sin(frame / 40 + i) * 6}deg)`,
              boxShadow: muted ? "none" : `0 ${size * 0.25}px ${size * 0.6}px -${size * 0.2}px ${colors[i % colors.length]}88`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** A white (or glass) card that pops in with a spring and optional 3D tilt. */
export const PopCard: React.FC<{
  start: number;
  style?: React.CSSProperties;
  glass?: boolean;
  tilt?: number;
  children: React.ReactNode;
}> = ({ start, style, glass = false, tilt = 0, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = settle(frame, fps, start);
  return (
    <div
      style={{
        background: glass ? "rgba(255,255,255,0.08)" : POP.paper,
        border: glass ? "1px solid rgba(255,255,255,0.16)" : "1px solid rgba(18,15,43,0.06)",
        backdropFilter: glass ? "blur(18px)" : undefined,
        borderRadius: 22,
        boxShadow: glass ? "0 30px 60px -30px rgba(0,0,0,.6)" : "0 30px 60px -28px rgba(60,40,160,.35), 0 2px 6px rgba(18,15,43,.06)",
        color: glass ? "#fff" : POP.ink,
        fontFamily: FONTS.text,
        opacity: Math.min(1, s * 1.4),
        transform: `perspective(1400px) translateY(${(1 - s) * 40}px) scale(${0.94 + s * 0.06}) rotateX(${(1 - s) * 12}deg) rotateZ(${tilt * (1 - s * 0.5)}deg)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** A number that rolls up, in DM Mono. */
export const CountUp: React.FC<{ to: number; start: number; duration?: number; decimals?: number; prefix?: string; suffix?: string; style?: React.CSSProperties }> = ({
  to,
  start,
  duration = 27,
  decimals = 0,
  prefix = "",
  suffix = "",
  style,
}) => {
  const frame = useCurrentFrame();
  const v = to * progress(frame, start, duration);
  const text = v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return (
    <span style={{ fontFamily: FONTS.mono, fontVariantNumeric: "tabular-nums", ...style }}>
      {prefix}
      {text}
      {suffix}
    </span>
  );
};

/** A gauge with a gradient arc, after the Envato "hours saved" dial. */
export const Gauge: React.FC<{ value: number; start: number; size: number; label: string; display: React.ReactNode; dark?: boolean }> = ({
  value,
  start,
  size,
  label,
  display,
  dark = true,
}) => {
  const frame = useCurrentFrame();
  const p = progress(frame, start, 36) * value;
  const r = size * 0.42;
  const cx = size / 2;
  const cy = size * 0.55;
  const arc = (t: number) => {
    const a = Math.PI * (1 + t);
    return `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`;
  };
  return (
    <div style={{ position: "relative", width: size, height: size * 0.72 }}>
      <svg width={size} height={size * 0.72}>
        <defs>
          <linearGradient id="gauge" x1="0" x2="1">
            <stop offset="0" stopColor={POP.violet} />
            <stop offset="0.6" stopColor={POP.lilac} />
            <stop offset="1" stopColor={POP.pink} />
          </linearGradient>
        </defs>
        <path d={`M ${arc(0)} A ${r} ${r} 0 0 1 ${arc(1)}`} stroke={dark ? "rgba(255,255,255,.12)" : "#e5e7f5"} strokeWidth={size * 0.035} fill="none" strokeLinecap="round" />
        <path d={`M ${arc(0)} A ${r} ${r} 0 0 1 ${arc(Math.max(0.001, p))}`} stroke="url(#gauge)" strokeWidth={size * 0.035} fill="none" strokeLinecap="round" />
        {Array.from({ length: 31 }, (_, i) => {
          const a = Math.PI * (1 + i / 30);
          const r1 = r - size * 0.06;
          const r2 = r - size * (i % 5 === 0 ? 0.1 : 0.08);
          return (
            <line key={i} x1={cx + r1 * Math.cos(a)} y1={cy + r1 * Math.sin(a)} x2={cx + r2 * Math.cos(a)} y2={cy + r2 * Math.sin(a)} stroke={dark ? "rgba(255,255,255,.35)" : "#b8bccf"} strokeWidth={2} />
          );
        })}
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: size * 0.3, textAlign: "center", color: dark ? "#fff" : POP.ink }}>
        <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: size * 0.17, letterSpacing: "-0.04em" }}>{display}</div>
        <div style={{ fontFamily: FONTS.text, fontSize: size * 0.04, opacity: 0.75, marginTop: size * 0.01 }}>{label}</div>
      </div>
    </div>
  );
};

export const Pill: React.FC<{ color: string; children: React.ReactNode; dark?: boolean; size?: number }> = ({ color, children, dark = false, size = 20 }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 8,
      padding: `${size * 0.35}px ${size * 0.7}px`,
      borderRadius: 999,
      fontFamily: FONTS.text,
      fontWeight: 600,
      fontSize: size,
      background: dark ? `${color}33` : `${color}22`,
      color: dark ? "#fff" : color,
      border: `1px solid ${color}66`,
    }}
  >
    <span style={{ width: size * 0.45, height: size * 0.45, borderRadius: "50%", background: color }} />
    {children}
  </span>
);

/** A one-frame-to-white flash with a fast falloff, for the breakthrough snap. */
export const Flash: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [at, at + 2, at + 10], [0, 0.9, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ background: "#fff", opacity: o, pointerEvents: "none" }} />;
};
