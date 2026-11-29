import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, layoutFor, progress } from "../theme";
import { FloatCard, Fonts } from "../ui";

/**
 * Act 4, 4:00–4:25 (25 s). Counters roll up with numbers measured in this repo, then three
 * "what each role gets" cards. They are statements of results, not customer quotes:
 * Footnote is a demo shop and has no customers.
 */
export const PROOF_FRAMES = 750;

type Stat = { value: number; decimals: number; prefix?: string; suffix: string; label: string; start: number };

const STATS: Stat[] = [
  { value: 3.0, decimals: 1, suffix: "×", label: "how much a dashboard overcounts a reminder (2.4× if it only counts taps)", start: 24 },
  { value: 36, decimals: 0, prefix: "25–", suffix: "%", label: "gross margin where a 10% discount starts to beat a reminder", start: 60 },
  { value: 5, decimals: 0, suffix: " / 5", label: "published benchmarks the 200,000-session dataset reproduces", start: 96 },
];

const ROLES = [
  { role: "Head of Product", initials: "HP", line: "Change the offer without a deploy.", start: 372, tilt: -2 },
  { role: "Lead Engineer", initials: "LE", line: "Three SDK calls. Every exposure logged before the message.", start: 408, tilt: 1.5 },
  { role: "VP of Growth", initials: "VP", line: "Budget on incremental profit, not attributed revenue.", start: 444, tilt: -1 },
];

const Counter: React.FC<{ stat: Stat; size: number }> = ({ stat, size }) => {
  const frame = useCurrentFrame();
  const t = progress(frame, stat.start + 6, 27);
  const shown = (stat.value * t).toFixed(stat.decimals);
  return (
    <span style={{ fontFamily: FONTS.mono, fontSize: size, fontWeight: 500, letterSpacing: "-0.03em", fontVariantNumeric: "tabular-nums" }}>
      {stat.prefix && t > 0.6 ? stat.prefix : ""}
      {shown}
      <span style={{ fontSize: size * 0.6 }}>{stat.suffix}</span>
    </span>
  );
};

export const ProofStack: React.FC<{ transparent?: boolean }> = ({ transparent = false }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { landscape, portrait, square, unit } = layoutFor(width, height);
  const statColumns = portrait ? 1 : 3;
  // 9:16 keeps clear of Shorts/Reels overlays: ~220 px at the top, ~380 px at the bottom
  const titleTop = (portrait ? 230 : 48) * unit;
  const footBottom = (portrait ? 400 : 40) * unit;
  const margin = 70 * unit;
  const lift = progress(frame, 330, 36); // counters make room for the role cards
  const statsTop = portrait
    ? interpolate(lift, [0, 1], [430 * unit, 340 * unit])
    : interpolate(lift, [0, 1], [height * (landscape ? 0.3 : 0.2), height * (landscape ? 0.16 : 0.16)]);
  const statScale = interpolate(lift, [0, 1], [1, landscape ? 0.78 : 0.82]);
  const cardsTop = landscape ? height * 0.58 : height * 0.56;
  return (
    <AbsoluteFill style={{ background: transparent ? "transparent" : COLORS.ground, color: COLORS.ink, fontFamily: FONTS.text }}>
      <Fonts />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(60% 50% at 30% 20%, rgba(195,45,63,${0.06 * progress(frame, 0, 40)}), transparent 70%)`,
          filter: "blur(6px)",
        }}
      />
      <div style={{ position: "absolute", left: margin, top: titleTop, display: "flex", alignItems: "center", gap: 16 * unit, opacity: progress(frame, 0, 18) }}>
        <span style={{ fontFamily: FONTS.display, fontSize: 48 * unit, fontWeight: 500, letterSpacing: "-0.045em" }}>What the data says</span>
        <span style={{ padding: `${5 * unit}px ${10 * unit}px`, borderRadius: 6 * unit, background: COLORS.step, color: COLORS.ink3, fontSize: 16 * unit }}>
          calibrated simulation
        </span>
      </div>
      <div
        style={{
          position: "absolute",
          left: margin,
          top: statsTop,
          display: "grid",
          gridTemplateColumns: `repeat(${statColumns}, 1fr)`,
          gap: 20 * unit,
          transform: `scale(${statScale})`,
          transformOrigin: "top left",
          width: (width - margin * 2) / statScale,
        }}
      >
        {STATS.map((stat, i) => (
          <FloatCard key={stat.label} start={stat.start} tilt={i % 2 ? 1.5 : -1.5} style={{ padding: `${26 * unit}px ${28 * unit}px` }}>
            <Counter stat={stat} size={(landscape ? 88 : square ? 56 : 76) * unit} />
            <div style={{ fontSize: (square ? 16 : 19) * unit, color: COLORS.ink3, marginTop: 8 * unit, lineHeight: 1.4 }}>{stat.label}</div>
          </FloatCard>
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: margin,
          right: margin,
          top: cardsTop,
          display: "grid",
          gridTemplateColumns: landscape ? "repeat(3, 1fr)" : "1fr",
          gap: 18 * unit,
        }}
      >
        {ROLES.map((r, i) => {
          const drift = Math.sin((frame + i * 40) / 38) * 4 * unit; // slow parallax float once settled
          return frame >= r.start - 2 ? (
            <div key={r.role} style={{ transform: `translateY(${drift}px)` }}>
              <FloatCard start={r.start} tilt={r.tilt} style={{ padding: `${22 * unit}px ${24 * unit}px`, display: "flex", gap: 16 * unit, alignItems: "flex-start" }}>
                <span
                  style={{
                    flex: "none",
                    width: 44 * unit,
                    height: 44 * unit,
                    borderRadius: "50%",
                    background: COLORS.ink,
                    color: COLORS.canvas,
                    display: "grid",
                    placeItems: "center",
                    fontSize: 16 * unit,
                    fontWeight: 600,
                  }}
                >
                  {r.initials}
                </span>
                <span>
                  <span style={{ display: "block", fontSize: 15 * unit, color: COLORS.ink3, fontFamily: FONTS.mono }}>for the {r.role}</span>
                  <span style={{ display: "block", fontSize: 23 * unit, fontWeight: 500, marginTop: 4 * unit, lineHeight: 1.35 }}>{r.line}</span>
                </span>
              </FloatCard>
            </div>
          ) : null;
        })}
      </div>
      <div
        style={{
          position: "absolute",
          left: margin,
          right: margin,
          bottom: footBottom,
          fontSize: 15 * unit,
          color: COLORS.ink3,
          opacity: progress(frame, 500, 20),
        }}
      >
        Calibrated simulation, not a customer result · sources: Baymard, Klaviyo, Hillstrom · github.com/anupama003/sendless
      </div>
    </AbsoluteFill>
  );
};
