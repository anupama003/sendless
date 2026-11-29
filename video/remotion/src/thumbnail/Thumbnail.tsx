import React from "react";
import { AbsoluteFill, random } from "remotion";
import { FONTS } from "../theme";
import { Fonts } from "../ui";
import { C, Face, Phone } from "../story/look";
import { LockScreen, WhatsAppChat } from "../story/screens";

/** YouTube thumbnail, 1920×1080: before (flooded, sad) → after (one message, happy). Rendered at frame 120. */
export const THUMB_FRAME = 120;

const NOTICES = [
  { app: "WhatsApp", color: C.wa, title: "Footnote", text: "You left something in your bag 👟", at: 0 },
  { app: "Mail", color: C.sky, title: "Footnote · 10% off", text: "Your bag misses you!", at: 2 },
  { app: "Messages", color: C.mint, title: "FOOTNOTE", text: "Complete your order now", at: 4 },
  { app: "Footnote", color: "#15122e", title: "Still thinking? 🤔", text: "Your sneaker is waiting", at: 6 },
];

const Squares: React.FC = () => (
  <AbsoluteFill>
    {Array.from({ length: 16 }, (_, i) => {
      const colors = [C.pink, C.mint, C.sky, C.lemon, C.orange, C.lilac];
      const size = 36 + random(`ts${i}`) * 46;
      const x = random(`tx${i}`) * 1860;
      const y = random(`ty${i}`) * 1020;
      if (x > 330 && x < 1560 && y < 470) return null; // keep the headline clean
      if (x > 1560 && y > 930) return null; // YouTube draws the duration here
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: x,
            top: y,
            width: size,
            height: size,
            borderRadius: size * 0.28,
            background: colors[i % colors.length],
            opacity: 0.85,
            transform: `rotate(${random(`tr${i}`) * 50 - 25}deg)`,
            boxShadow: `0 ${size * 0.3}px ${size * 0.7}px -${size * 0.2}px ${colors[i % colors.length]}`,
          }}
        />
      );
    })}
  </AbsoluteFill>
);

const Badge: React.FC<{ children: React.ReactNode; bg: string; style?: React.CSSProperties }> = ({ children, bg, style }) => (
  <div
    style={{
      position: "absolute",
      padding: "14px 26px",
      borderRadius: 999,
      background: bg,
      color: "#fff",
      fontFamily: FONTS.text,
      fontWeight: 800,
      fontSize: 40,
      boxShadow: "0 20px 40px -14px rgba(0,0,0,.55)",
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);

export const Thumbnail: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(120% 90% at 50% 30%, #6d4cff 0%, #3b1fb0 38%, #170b4a 75%, #0c0624 100%)", overflow: "hidden" }}>
    <Fonts />
    <AbsoluteFill style={{ background: "radial-gradient(40% 40% at 85% 85%, rgba(255,95,162,.55), transparent 70%), radial-gradient(35% 35% at 10% 90%, rgba(56,189,248,.35), transparent 70%)" }} />
    <Squares />

    {/* headline */}
    <div style={{ position: "absolute", top: 40, left: 0, right: 0, textAlign: "center", fontFamily: FONTS.display, fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 0.92 }}>
      <div style={{ fontSize: 176, color: "#fff", textShadow: "0 10px 40px rgba(0,0,0,.45)" }}>SEND LESS.</div>
      <div
        style={{
          fontSize: 176,
          backgroundImage: "linear-gradient(90deg,#ffe14d 0%,#ffb03d 45%,#ff5fa2 100%)",
          WebkitBackgroundClip: "text",
          color: "transparent",
          filter: "drop-shadow(0 10px 30px rgba(255,95,162,.45))",
        }}
      >
        KEEP MORE.
      </div>
    </div>

    {/* before: flooded */}
    <div style={{ position: "absolute", left: 90, top: 420, transform: "rotate(-9deg)", filter: "saturate(0.55) brightness(0.9)" }}>
      <Phone scale={0.78}>
        <LockScreen notices={NOTICES} />
      </Phone>
    </div>
    <Badge bg="#ff4d5e" style={{ left: 300, top: 400, transform: "rotate(-9deg)" }}>
      5 messages 😩
    </Badge>
    <div style={{ position: "absolute", left: 40, top: 760, width: 230, height: 230, borderRadius: "50%", background: "#fff", padding: 6, boxShadow: "0 20px 50px -10px rgba(0,0,0,.6)" }}>
      <Face kind="priya" mood={-1} size={218} />
    </div>

    {/* arrow */}
    <svg width={420} height={200} style={{ position: "absolute", left: 750, top: 640 }}>
      <defs>
        <linearGradient id="ta" x1="0" x2="1">
          <stop offset="0" stopColor="#ff4d5e" />
          <stop offset="1" stopColor="#22c993" />
        </linearGradient>
      </defs>
      <path d="M20 120 C 140 20, 260 20, 360 100" stroke="url(#ta)" strokeWidth={22} fill="none" strokeLinecap="round" />
      <path d="M320 50 L 380 110 L 300 140" stroke="#22c993" strokeWidth={22} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>

    {/* after: one message */}
    <div style={{ position: "absolute", left: 1210, top: 410, transform: "rotate(7deg)" }}>
      <Phone scale={0.8}>
        <WhatsAppChat at={-40} offer={10} />
      </Phone>
    </div>
    <Badge bg="#22c993" style={{ left: 1300, top: 395, transform: "rotate(7deg)" }}>
      1 that pays ✓
    </Badge>
    <div style={{ position: "absolute", left: 1510, top: 700, width: 230, height: 230, borderRadius: "50%", background: "#fff", padding: 6, boxShadow: "0 20px 50px -10px rgba(0,0,0,.6)" }}>
      <Face kind="priya" mood={1} size={218} />
    </div>

    {/* tag */}
    <div style={{ position: "absolute", left: 0, right: 0, top: 500, display: "flex", justifyContent: "center" }}>
      <div style={{ padding: "12px 26px", borderRadius: 999, background: "rgba(255,255,255,.14)", border: "2px solid rgba(255,255,255,.35)", color: "#fff", fontFamily: FONTS.text, fontWeight: 700, fontSize: 34 }}>
        A/B tested on Flagsmith
      </div>
    </div>
  </AbsoluteFill>
);
