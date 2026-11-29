import React from "react";
import { AbsoluteFill, Img, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS, progress, settle } from "../theme";

/** One look for the whole story cut: a light lavender studio with pop-colour accents. No background swaps. */
export const C = {
  ground: "#f6f5ff",
  ink: "#15122e",
  ink2: "#57536f",
  ink3: "#8a87a3",
  line: "#e6e3f5",
  paper: "#ffffff",
  violet: "#6d4cff",
  lilac: "#a78bfa",
  pink: "#ff5fa2",
  mint: "#22c993",
  sky: "#38bdf8",
  orange: "#ff8a3d",
  lemon: "#ffcf3d",
  red: "#ff4d5e",
  wa: "#25d366",
  waDark: "#075e54",
  waBg: "#efeae2",
} as const;

export const GRAD = "linear-gradient(90deg,#6d4cff 0%,#b67cff 50%,#ff5fa2 100%)";
export const SHADOW = "0 30px 60px -28px rgba(70,40,170,.32), 0 2px 6px rgba(21,18,46,.06)";
export const photo = (id: string, w = 600) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&h=${Math.round(w * 1.25)}&fit=crop&crop=entropy&auto=format&q=75`;
export const SNEAKER = "1603808033192-082d6919d3e1";
export const LOAFER = "1616406432452-07bc5938759d";
export const BROGUE = "1560343090-f0409e92791a";
export const CHELSEA = "1777987601677-3059be0e1388";

/** The studio: soft pastel light that drifts slowly for the entire video, behind every scene. */
export const Studio: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const blobs = ["#d9d0ff", "#ffd6ea", "#cdeeff", "#e7dcff"];
  return (
    <AbsoluteFill style={{ background: C.ground, overflow: "hidden" }}>
      {blobs.map((c, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: width * 0.6,
            height: width * 0.6,
            borderRadius: "50%",
            background: c,
            opacity: 0.75,
            filter: `blur(${width * 0.08}px)`,
            left: width * (i % 2 ? 0.55 : -0.12) + Math.sin(frame / 160 + i * 2) * 140,
            top: height * (i < 2 ? -0.35 : 0.45) + Math.cos(frame / 190 + i) * 110,
          }}
        />
      ))}
    </AbsoluteFill>
  );
};

/**
 * Every scene enters (rise, de-blur, slight scale-down) and leaves (scale-down, blur, fade),
 * with a slow camera push in between, so nothing ever sits still.
 */
export const Shell: React.FC<{ duration: number; children: React.ReactNode }> = ({ duration, children }) => {
  const frame = useCurrentFrame();
  const enter = progress(frame, 0, 16);
  const exit = progress(frame, duration - 14, 14);
  const push = interpolate(frame, [0, duration], [1, 1.035]);
  const scale = push * (1.05 - 0.05 * enter) * (1 - 0.04 * exit);
  return (
    <AbsoluteFill
      style={{
        opacity: enter * (1 - exit),
        transform: `translateY(${(1 - enter) * 36 - exit * 24}px) scale(${scale})`,
        filter: `blur(${(1 - enter) * 10 + exit * 10}px)`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** Springs a child in at `at` frames with optional slide and tilt. */
export const Pop: React.FC<{ at: number; from?: "up" | "down" | "left" | "right" | "zoom"; style?: React.CSSProperties; children: React.ReactNode }> = ({
  at,
  from = "up",
  style,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = settle(frame, fps, at);
  const d = 60 * (1 - s);
  const t =
    from === "up" ? `translateY(${d}px)` : from === "down" ? `translateY(${-d}px)` : from === "left" ? `translateX(${-d * 1.6}px)` : from === "right" ? `translateX(${d * 1.6}px)` : `scale(${0.6 + 0.4 * s})`;
  return <div style={{ opacity: Math.min(1, s * 1.5), transform: t, ...style }}>{children}</div>;
};

export const Card: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <div style={{ background: C.paper, borderRadius: 24, boxShadow: SHADOW, border: `1px solid ${C.line}`, fontFamily: FONTS.text, color: C.ink, ...style }}>{children}</div>
);

export const Tag: React.FC<{ color: string; children: React.ReactNode; size?: number; solid?: boolean }> = ({ color, children, size = 20, solid = false }) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: size * 0.4,
      padding: `${size * 0.35}px ${size * 0.75}px`,
      borderRadius: 999,
      background: solid ? color : `${color}1f`,
      color: solid ? "#fff" : color,
      border: solid ? "none" : `1px solid ${color}55`,
      fontFamily: FONTS.text,
      fontWeight: 600,
      fontSize: size,
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </span>
);

/** Big kinetic headline; words in *stars* get the gradient. */
export const Title: React.FC<{ text: string; at?: number; size?: number; align?: "left" | "center"; color?: string; style?: React.CSSProperties }> = ({
  text,
  at = 0,
  size = 84,
  align = "center",
  color = C.ink,
  style,
}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        gap: `0 ${size * 0.24}px`,
        fontFamily: FONTS.display,
        fontWeight: 600,
        fontSize: size,
        letterSpacing: "-0.04em",
        lineHeight: 1.06,
        color,
        ...style,
      }}
    >
      {text.split(" ").map((w, i) => {
        const p = progress(frame, at + i * 3, 14);
        const grad = w.startsWith("*") && w.endsWith("*");
        const mark = progress(frame, at + i * 3 + 8, 16);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: p,
              transform: `translateY(${(1 - p) * size * 0.3}px)`,
            }}
          >
            {grad ? (
              <span style={{ position: "relative", display: "inline-block", zIndex: 0, padding: "0 0.08em", fontFamily: '"Instrument Serif", Georgia, serif', fontStyle: "italic", fontWeight: 400, fontSize: size * 1.12, letterSpacing: "-0.01em" }}>
                <span style={{ position: "absolute", left: 0, right: 0, bottom: "0.14em", height: "0.34em", borderRadius: "0.06em", background: "rgba(200,245,96,.9)", transform: `scaleX(${mark})`, transformOrigin: "left center", zIndex: -1 }} />
                {w.slice(1, -1)}
              </span>
            ) : (
              w
            )}
          </span>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ personas */

export type PersonaKind = "priya" | "arjun" | "meera" | "dev";

const LOOK: Record<PersonaKind, { skin: string; hair: string; shirt: string; long: boolean; glasses: boolean }> = {
  priya: { skin: "#c98b62", hair: "#2b1a14", shirt: C.pink, long: true, glasses: false },
  arjun: { skin: "#b8794f", hair: "#1c1410", shirt: C.sky, long: false, glasses: false },
  meera: { skin: "#a86b45", hair: "#3a2418", shirt: C.violet, long: true, glasses: true },
  dev: { skin: "#d39a6f", hair: "#16110e", shirt: C.mint, long: false, glasses: true },
};

/** A flat illustrated persona whose face moves from sad (mood -1) to happy (mood 1). */
export const Face: React.FC<{ kind: PersonaKind; mood: number; size?: number }> = ({ kind, mood, size = 220 }) => {
  const frame = useCurrentFrame();
  const L = LOOK[kind];
  const m = Math.max(-1, Math.min(1, mood));
  const blink = frame % 110 < 4 ? 0.15 : 1;
  const sat = interpolate(m, [-1, 1], [0.45, 1.05]);
  const bob = Math.sin(frame / 18) * 3 * (m > 0 ? 1 : 0.4);
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" style={{ filter: `saturate(${sat})`, overflow: "visible", transform: `translateY(${bob}px)` }}>
      <circle cx={100} cy={100} r={96} fill={m >= 0 ? "#fff3fa" : "#eef0f6"} />
      <path d="M30 200 C 34 150, 64 134, 100 134 C 136 134, 166 150, 170 200 Z" fill={L.shirt} />
      {L.long && <path d="M48 96 C 44 40, 156 40, 152 96 L 158 150 C 140 160, 60 160, 42 150 Z" fill={L.hair} />}
      <rect x={88} y={112} width={24} height={26} rx={10} fill={L.skin} />
      <ellipse cx={100} cy={92} rx={42} ry={48} fill={L.skin} />
      <path d={L.long ? "M56 74 C 56 38, 144 38, 144 74 C 128 58, 80 54, 56 74 Z" : "M58 68 C 60 34, 140 34, 142 68 C 128 54, 84 50, 58 68 Z"} fill={L.hair} />
      {/* eyebrows tilt with mood */}
      {/* happy: brows lift; worried: inner ends rise */}
      <path d={`M72 ${m < 0 ? 74 - 3 * m : 74 - 2 * m} Q 81 ${m < 0 ? 70 + m : 67 - 3 * m} 90 ${m < 0 ? 72 + 5 * m : 72 - 2 * m}`} stroke={L.hair} strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d={`M110 ${m < 0 ? 72 + 5 * m : 72 - 2 * m} Q 119 ${m < 0 ? 70 + m : 67 - 3 * m} 128 ${m < 0 ? 74 - 3 * m : 74 - 2 * m}`} stroke={L.hair} strokeWidth={4} fill="none" strokeLinecap="round" />
      <ellipse cx={82} cy={88} rx={4.5} ry={5.5 * blink} fill="#1b1420" />
      <ellipse cx={118} cy={88} rx={4.5} ry={5.5 * blink} fill="#1b1420" />
      {L.glasses && (
        <g stroke="#1b1420" strokeWidth={2.5} fill="none">
          <circle cx={82} cy={88} r={12} />
          <circle cx={118} cy={88} r={12} />
          <path d="M94 88 L106 88" />
        </g>
      )}
      {/* mouth: a curve that smiles or frowns */}
      <path d={`M84 ${114 - m * 2} Q 100 ${114 + m * 14} 116 ${114 - m * 2}`} stroke="#5b2131" strokeWidth={4} fill={m > 0.4 ? "#7a2a3e" : "none"} strokeLinecap="round" />
      {m > 0.3 && (
        <>
          <ellipse cx={70} cy={104} rx={8} ry={5} fill="#ff8fb3" opacity={(m - 0.3) * 1.2} />
          <ellipse cx={130} cy={104} rx={8} ry={5} fill="#ff8fb3" opacity={(m - 0.3) * 1.2} />
        </>
      )}
      {m < -0.5 && <path d="M136 70 q 6 10 0 14 q -6 -4 0 -14" fill="#8fd3ff" opacity={-m - 0.5} />}
    </svg>
  );
};

export const Persona: React.FC<{ kind: PersonaKind; name: string; role: string; mood: number; size?: number; note?: string }> = ({ kind, name, role, mood, size = 220, note }) => (
  <div style={{ display: "grid", justifyItems: "center", gap: 10, fontFamily: FONTS.text, color: C.ink }}>
    <Face kind={kind} mood={mood} size={size} />
    <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: size * 0.17, letterSpacing: "-0.03em" }}>{name}</div>
    <div style={{ fontSize: size * 0.095, color: C.ink2 }}>{role}</div>
    {note && <div style={{ fontSize: size * 0.08, color: C.ink3 }}>{note}</div>}
  </div>
);

/** Animated mood between two values over a window. */
export const useMood = (from: number, to: number, at: number, dur = 30) => {
  const frame = useCurrentFrame();
  return interpolate(progress(frame, at, dur), [0, 1], [from, to]);
};

/* ------------------------------------------------------------------ devices */

export const Phone: React.FC<{ children: React.ReactNode; scale?: number; style?: React.CSSProperties }> = ({ children, scale = 1, style }) => (
  <div
    style={{
      width: 400 * scale,
      height: 820 * scale,
      borderRadius: 64 * scale,
      padding: 12 * scale,
      background: "#141218",
      boxShadow: "0 50px 90px -30px rgba(60,30,160,.45), inset 0 0 0 2px #2d2a35",
      position: "relative",
      ...style,
    }}
  >
    <div style={{ width: "100%", height: "100%", borderRadius: 52 * scale, overflow: "hidden", background: "#fff", position: "relative" }}>{children}</div>
    <div style={{ position: "absolute", top: 22 * scale, left: "50%", width: 110 * scale, height: 30 * scale, marginLeft: -55 * scale, borderRadius: 20, background: "#141218" }} />
  </div>
);

export const Laptop: React.FC<{ children: React.ReactNode; width?: number; url?: string; style?: React.CSSProperties }> = ({ children, width = 1100, url = "Footnote", style }) => {
  const h = width * 0.62;
  return (
    <div style={{ width: width * 1.12, display: "grid", justifyItems: "center", ...style }}>
      <div style={{ width, height: h, borderRadius: 22, background: "#1b1a20", padding: 14, boxShadow: "0 50px 90px -40px rgba(60,30,160,.45)" }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 10, overflow: "hidden", background: "#fff", display: "flex", flexDirection: "column" }}>
          <div style={{ height: 40, background: "#f3f2f8", display: "flex", alignItems: "center", gap: 8, padding: "0 14px", borderBottom: `1px solid ${C.line}` }}>
            {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
              <span key={c} style={{ width: 12, height: 12, borderRadius: "50%", background: c }} />
            ))}
            <span style={{ marginLeft: 18, flex: 1, maxWidth: 420, height: 24, borderRadius: 8, background: "#fff", border: `1px solid ${C.line}`, fontFamily: FONTS.mono, fontSize: 13, color: C.ink2, display: "flex", alignItems: "center", paddingLeft: 10 }}>
              {url}
            </span>
          </div>
          <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>{children}</div>
        </div>
      </div>
      <div style={{ width: width * 1.12, height: 22, background: "linear-gradient(#d9d8df,#b9b8c2)", borderRadius: "0 0 22px 22px" }} />
    </div>
  );
};

export const Shoe: React.FC<{ id: string; w: number; h: number; r?: number }> = ({ id, w, h, r = 12 }) => (
  <Img src={photo(id, Math.max(200, Math.round(w * 2)))} style={{ width: w, height: h, objectFit: "cover", borderRadius: r, display: "block" }} />
);

/** Bottom caption: the sentence being spoken, revealed word by word. */
export const Caption: React.FC<{ text: string; start: number; frames: number }> = ({ text, start, frames }) => {
  const frame = useCurrentFrame();
  if (frame < start || frame >= start + frames) return null;
  const words = text.split(" ");
  const shown = Math.ceil(((frame - start) / Math.max(1, frames)) * words.length * 1.02);
  const appear = progress(frame, start, 8) * (1 - progress(frame, start + frames - 5, 5));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 44, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div
        style={{
          maxWidth: 1500,
          padding: "14px 26px",
          borderRadius: 18,
          background: "rgba(21,18,46,.86)",
          color: "#fff",
          fontFamily: FONTS.text,
          fontWeight: 500,
          fontSize: 32,
          lineHeight: 1.35,
          textAlign: "center",
          opacity: appear,
          transform: `translateY(${(1 - appear) * 16}px)`,
          boxShadow: "0 20px 40px -20px rgba(21,18,46,.6)",
        }}
      >
        {words.map((w, i) => (
          <span key={i} style={{ opacity: i < shown ? 1 : 0.35 }}>
            {w}{" "}
          </span>
        ))}
      </div>
    </div>
  );
};

/** A burst of pop-colour particles from a point, for the breakthrough moment. */
export const Burst: React.FC<{ at: number; x: number; y: number; count?: number }> = ({ at, x, y, count = 40 }) => {
  const frame = useCurrentFrame();
  const t = progress(frame, at, 40);
  if (frame < at || t >= 1) return null;
  const colors = [C.violet, C.pink, C.mint, C.sky, C.orange, C.lemon];
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: count }, (_, i) => {
        const a = random(`b${i}`) * Math.PI * 2;
        const dist = (300 + random(`d${i}`) * 500) * t;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + Math.cos(a) * dist,
              top: y + Math.sin(a) * dist + t * t * 120,
              width: 18,
              height: 18,
              borderRadius: i % 3 ? 6 : "50%",
              background: colors[i % colors.length],
              opacity: 1 - t,
              transform: `rotate(${t * 360 * (i % 2 ? 1 : -1)}deg)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
