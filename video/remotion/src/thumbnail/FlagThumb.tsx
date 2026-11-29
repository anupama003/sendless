import React from "react";
import { AbsoluteFill } from "remotion";
import { FONTS } from "../theme";
import { Fonts } from "../ui";
import { Backdrop, Chip, FlagsmithMark, Headline, K, SendLessMark, Shot } from "../flagcut/kit";

/**
 * YouTube thumbnail for the Flagsmith cut, 1920×1080, in the video's light look: the SendLess × Flagsmith
 * lockup, the problem in one line, the live Flagsmith experiment (public/shots/experiment.png) and
 * A/B-test bubbles. Rendered at THUMB2_FRAME, once every entrance has settled.
 * The bottom-right corner stays clear for YouTube's duration badge.
 */
export const THUMB2_FRAME = 90;

const Bubble: React.FC<{ x: number; y: number; bg: string; color?: string; size?: number; tilt?: number; children: React.ReactNode }> = ({ x, y, bg, color = "#fff", size = 44, tilt = 0, children }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      padding: `${size * 0.36}px ${size * 0.7}px`,
      borderRadius: 999,
      background: bg,
      color,
      fontFamily: FONTS.display,
      fontWeight: 600,
      fontSize: size,
      letterSpacing: "-0.02em",
      transform: `rotate(${tilt}deg)`,
      boxShadow: `0 22px 44px -18px ${bg}`,
      whiteSpace: "nowrap",
      border: "4px solid #fff",
    }}
  >
    {children}
  </div>
);

export const FlagThumb: React.FC = () => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <Fonts />
    <Backdrop />

    {/* the collaboration, centre stage */}
    <div style={{ position: "absolute", left: 0, right: 0, top: 46, display: "flex", justifyContent: "center", alignItems: "center", gap: 40 }}>
      <SendLessMark size={128} />
      <span style={{ fontFamily: FONTS.display, fontSize: 96, color: K.pink, fontWeight: 600 }}>×</span>
      <FlagsmithMark size={118} />
    </div>

    {/* the problem */}
    <Headline text="Stop paying for" at={0} size={92} align="left" style={{ left: 80, top: 270 }} />
    <Headline text="messages that" at={0} size={92} align="left" style={{ left: 80, top: 370 }} />
    <Headline text="*don't pay.*" at={0} size={108} align="left" style={{ left: 80, top: 465 }} />
    <div style={{ position: "absolute", left: 80, top: 640, display: "flex", gap: 12 }}>
      <Chip color={K.sky} solid size={30}>holdout</Chip>
      <Chip color={K.violet} solid size={30}>reminder</Chip>
      <Chip color={K.pink} solid size={30}>discount</Chip>
    </div>
    <div style={{ position: "absolute", left: 80, top: 730, display: "flex", gap: 12, flexWrap: "wrap", width: 760 }}>
      {["Feature flags", "Segments", "Remote config", "Kill switch"].map((f) => (
        <Chip key={f} color={K.green} size={26}>
          ✓ {f}
        </Chip>
      ))}
    </div>

    {/* the proof: the live experiment */}
    <div style={{ position: "absolute", left: 880, top: 300, transform: "rotate(2.5deg)" }}>
      <Shot src="shots/experiment.png" w={960} h={500} title="Flagsmith · Experiments · Cart Nudge" from={{ x: 690, y: 500, s: 0.47 }} to={{ x: 690, y: 500, s: 0.47 }} start={0} dur={1} />
    </div>

    {/* A/B bubbles */}
    <Bubble x={800} y={235} bg="#9fd13a" color="#14112b" size={46} tilt={-8}>
      A/B tested ✓
    </Bubble>
    <Bubble x={1560} y={220} bg={K.pink} size={52} tilt={7}>
      +50.6%
    </Bubble>
    <Bubble x={990} y={850} bg={K.violet} size={40} tilt={-3}>
      87% chance to win
    </Bubble>
    <Bubble x={560} y={880} bg={K.red} size={34} tilt={4}>
      5 messages per cart 😩
    </Bubble>
  </AbsoluteFill>
);
