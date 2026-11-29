import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FONTS, progress } from "../theme";
import { Burst, Phone } from "../story/look";
import { LockScreen, Notice } from "../story/screens";
import { Chip, FlagsmithMark, Glass, Headline, In, K, SendLessMark, SERIF, Shot, TickRow, UICard, useCount } from "./kit";

/** Every scene gets the voice length `v` (frames) and starts its voice at LEAD. */
export type SceneProps = { v: number };
export const LEAD = 12;
export const at = (v: number, f: number) => Math.round(LEAD + f * v);

const CHANNELS = [
  { t: "WhatsApp", c: K.wa, x: 1080, y: 560 },
  { t: "Email", c: K.sky, x: 1380, y: 640 },
  { t: "SMS", c: K.mint, x: 1700, y: 560 },
  { t: "Push", c: K.orange, x: 1180, y: 760 },
  { t: "Retargeting ad", c: K.pink, x: 1480, y: 800 },
];

export const Hook: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const notices: Notice[] = [
    { app: "WhatsApp", color: K.wa, title: "Footnote", text: "You left something in your bag 👟", at: at(v, 0.42) },
    { app: "Mail", color: K.sky, title: "Footnote · 10% off", text: "Your bag misses you!", at: at(v, 0.5) },
    { app: "Messages", color: K.mint, title: "FOOTNOTE", text: "Complete your order now", at: at(v, 0.58) },
    { app: "Footnote", color: "#15122e", title: "Still thinking? 🤔", text: "Your sneaker is waiting", at: at(v, 0.66) },
    { app: "Ads", color: K.pink, title: "Sponsored · Footnote", text: "Seen these sneakers?", at: at(v, 0.74) },
  ];
  const shake = frame > at(v, 0.75) ? Math.sin(frame * 1.7) * 4 * (1 - progress(frame, at(v, 0.75), 30)) : 0;
  const count = Math.min(5, notices.filter((n) => frame >= n.at).length);
  return (
    <AbsoluteFill>
      <In at={2} from="up" style={{ left: 220, top: 110, transform: `rotate(${-4 + shake * 0.3}deg) translateX(${shake}px)` }}>
        <Phone scale={1}>
          <LockScreen notices={notices} />
        </Phone>
      </In>
      <Headline text="One abandoned cart." at={LEAD} size={96} align="left" style={{ left: 820, top: 170 }} />
      <Headline text="*Five* messages." at={at(v, 0.2)} size={96} align="left" style={{ left: 820, top: 290 }} />
      {CHANNELS.map((c, i) => (
        <In key={c.t} at={at(v, 0.42 + i * 0.08)} from="zoom" style={{ left: c.x - 140, top: c.y - 80 }}>
          <Chip color={c.c} solid size={30}>
            {c.t}
          </Chip>
        </In>
      ))}
      <In at={at(v, 0.42)} from="zoom" style={{ left: 640, top: 120 }}>
        <span style={{ display: "grid", placeItems: "center", width: 110, height: 110, borderRadius: 55, background: K.red, color: "#fff", fontFamily: FONTS.display, fontWeight: 600, fontSize: 60, boxShadow: "0 0 0 10px rgba(255,77,106,.25)" }}>{count}</span>
      </In>
    </AbsoluteFill>
  );
};

export const Claim: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const crore = useCount(8.01, LEAD, Math.round(v * 0.5));
  const doubt = progress(frame, at(v, 0.78), 14);
  return (
    <AbsoluteFill>
      <Headline text="The dashboard *celebrates.*" at={2} size={80} style={{ top: 90 }} />
      <In at={6} from="up" style={{ left: 460, top: 260, filter: `grayscale(${doubt})` }}>
        <UICard style={{ width: 1000, padding: "36px 48px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: K.cardDim, fontSize: 24 }}>
            <span>Abandoned-cart flow · revenue recovered</span>
            <Chip color="#16a37a">▲ this year</Chip>
          </div>
          <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 190, letterSpacing: "-0.05em", marginTop: 6 }}>₹{crore.toFixed(2)} cr</div>
          <div style={{ display: "flex", gap: 16, marginTop: 10 }}>
            {["WhatsApp", "Email", "SMS", "Push"].map((c, i) => (
              <div key={c} style={{ flex: 1, height: 90, borderRadius: 14, background: "#f4f2ff", padding: 14 }}>
                <div style={{ fontSize: 18, color: K.cardDim }}>{c}</div>
                <div style={{ height: 12, borderRadius: 6, marginTop: 16, background: "#e6e2fb" }}>
                  <div style={{ height: 12, borderRadius: 6, width: `${progress(frame, LEAD + i * 6, Math.round(v * 0.45)) * (90 - i * 15)}%`, background: K.violet }} />
                </div>
              </div>
            ))}
          </div>
        </UICard>
      </In>
      <Burst at={at(v, 0.5)} x={960} y={470} count={46} />
      <div
        style={{
          position: "absolute",
          left: 1260,
          top: 640,
          fontFamily: SERIF,
          fontStyle: "italic",
          fontSize: 200,
          color: K.pink,
          opacity: doubt,
          transform: `rotate(${-10 + 10 * (1 - doubt)}deg) scale(${1.6 - 0.6 * doubt})`,
          textShadow: "0 20px 50px rgba(255,95,162,.35)",
        }}
      >
        Really?
      </div>
    </AbsoluteFill>
  );
};

export const Truth: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const real = progress(frame, at(v, 0.3), 30);
  const COSTS = [
    { t: "💸 Paying for every message", c: K.orange },
    { t: "🏷️ Discounts to people buying anyway", c: K.pink },
    { t: "🛑 Customers hitting STOP", c: K.red },
  ];
  return (
    <AbsoluteFill>
      <Headline text="Most were coming back *anyway.*" at={LEAD} size={80} style={{ top: 80 }} />
      <In at={at(v, 0.12)} from="up" style={{ left: 260, top: 250 }}>
        <Glass style={{ width: 1400, padding: "40px 50px" }}>
          {[
            { label: "Dashboard credits the messages", val: "₹8.01 cr", w: 1, c: "#8d88b5", p: progress(frame, at(v, 0.12), 24) },
            { label: "Really added (vs. a holdout)", val: "₹2.67 cr", w: 0.333, c: K.green, p: real },
          ].map((r) => (
            <div key={r.label} style={{ marginBottom: 30 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, fontWeight: 600 }}>
                <span>{r.label}</span>
                <span style={{ fontFamily: FONTS.mono, color: r.c }}>{r.val}</span>
              </div>
              <div style={{ height: 40, borderRadius: 12, background: "#eceaf4", marginTop: 12 }}>
                <div style={{ height: 40, borderRadius: 12, width: `${r.p * r.w * 100}%`, background: r.c }} />
              </div>
            </div>
          ))}
          <div style={{ fontSize: 20, color: K.dim }}>Calibrated simulation · numbers in the SendLess README</div>
        </Glass>
      </In>
      <In at={at(v, 0.52)} from="zoom" style={{ left: 1300, top: 640 }}>
        <span style={{ display: "inline-block", padding: "18px 30px", borderRadius: 20, background: K.red, color: "#fff", fontFamily: FONTS.display, fontWeight: 600, fontSize: 56, transform: "rotate(6deg)", boxShadow: "0 20px 50px -10px rgba(255,77,106,.7)" }}>
          3× overclaim
        </span>
      </In>
      {COSTS.map((c, i) => (
        <In key={c.t} at={at(v, 0.66 + i * 0.09)} from="down" style={{ left: [90, 600, 1300][i], top: 820 }}>
          <Chip color={c.c} size={30}>
            {c.t}
          </Chip>
        </In>
      ))}
    </AbsoluteFill>
  );
};

export const Meet: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const ring = progress(frame, 10, 40);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 960 - 500, top: 300 - 500 + 40, width: 1000, height: 1000, borderRadius: 500, border: "2px solid rgba(123,92,255,.5)", opacity: 1 - ring, transform: `scale(${0.3 + ring})` }} />
      <In at={4} from="zoom" style={{ left: 0, right: 0, top: 180, display: "flex", justifyContent: "center", alignItems: "center", gap: 44 }}>
        <SendLessMark size={130} />
        <span style={{ fontFamily: FONTS.display, fontSize: 90, color: K.dim }}>×</span>
        <FlagsmithMark size={120} />
      </In>
      <Headline text="Every abandoned cart → a fair, *live* A/B test." at={at(v, 0.38)} size={66} style={{ top: 420 }} />
      <TickRow at={at(v, 0.55)} step={7} size={25} style={{ top: 620, padding: "0 40px" }} />
    </AbsoluteFill>
  );
};

/** A point on a cubic bezier. */
const bez = (t: number, p0: number, p1: number, p2: number, p3: number) =>
  (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3;

const ARMS = [
  { id: "holdout", c: K.sky, end: "No message", y: 120, w: "33%" },
  { id: "reminder", c: K.violet, end: "Reminder", y: 300, w: "34%" },
  { id: "discount", c: K.pink, end: "10% off", y: 480, w: "33%" },
];

export const Split: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const flow = at(v, 0.22);
  const focus = (i: number) => frame >= at(v, 0.3 + i * 0.1);
  return (
    <AbsoluteFill>
      <Headline text="One flag. *Three* ways." at={2} size={76} style={{ top: 60 }} />
      <In at={LEAD} from="left" style={{ left: 110, top: 220 }}>
        <UICard style={{ width: 760, padding: "26px 32px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ fontFamily: FONTS.mono, fontWeight: 600, fontSize: 34 }}>cart_nudge</span>
            <Chip color={K.violet}>Multivariate</Chip>
            <Chip color="#16a37a">Experiment</Chip>
          </div>
          <div style={{ fontSize: 20, color: K.cardDim, margin: "14px 0 8px" }}>Rollout · as set in Flagsmith</div>
          {ARMS.map((a, i) => (
            <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 16, height: 76, borderTop: `1px solid ${K.cardLine}`, background: focus(i) ? `${a.c}14` : "transparent", borderRadius: 10, padding: "0 10px" }}>
              <span style={{ width: 16, height: 16, borderRadius: 8, background: a.c }} />
              <span style={{ fontFamily: FONTS.mono, fontSize: 26, width: 160 }}>{a.id}</span>
              <span style={{ flex: 1, height: 14, borderRadius: 7, background: K.cardLine }}>
                <span style={{ display: "block", height: 14, borderRadius: 7, width: `${progress(frame, LEAD + 10 + i * 6, 24) * 100}%`, background: a.c }} />
              </span>
              <span style={{ fontFamily: FONTS.mono, fontSize: 24, color: K.cardDim, width: 70, textAlign: "right" }}>{a.w}</span>
            </div>
          ))}
        </UICard>
      </In>
      <svg width={900} height={600} style={{ position: "absolute", left: 930, top: 210, overflow: "visible" }}>
        {ARMS.map((a, i) => {
          const draw = progress(frame, flow + i * 6, 30);
          const d = `M 60 300 C 320 300, 360 ${a.y}, 640 ${a.y}`;
          return <path key={a.id} d={d} stroke={a.c} strokeWidth={6} fill="none" strokeDasharray={800} strokeDashoffset={800 * (1 - draw)} opacity={focus(i) || frame < at(v, 0.3) ? 1 : 0.35} />;
        })}
        {frame > flow + 20 &&
          Array.from({ length: 18 }, (_, k) => {
            const arm = ARMS[k % 3];
            const t = ((frame - flow - 20) / 50 + k / 18) % 1;
            return <circle key={k} cx={bez(t, 60, 320, 360, 640)} cy={bez(t, 300, 300, arm.y, arm.y)} r={10} fill={arm.c} />;
          })}
        <circle cx={60} cy={300} r={44} fill={K.cardInk} />
        <text x={60} y={308} textAnchor="middle" fontFamily="Golos Text" fontWeight={600} fontSize={20} fill="#fff">
          cart
        </text>
        {ARMS.map((a, i) => (
          <g key={a.id} opacity={progress(frame, flow + 24 + i * 6, 12)}>
            <circle cx={640} cy={a.y} r={30} fill={a.c} />
            <text x={690} y={a.y + 12} fontFamily="Golos Text" fontWeight={600} fontSize={34} fill={K.ink}>
              {a.end}
            </text>
          </g>
        ))}
      </svg>
      <In at={at(v, 0.66)} from="up" style={{ left: 110, top: 650 }}>
        <Chip color={K.green} size={28}>
          ✓ Sticky per shopper identity
        </Chip>
      </In>
      <In at={at(v, 0.72)} from="zoom" style={{ left: 880, top: 440 }}>
        <Shot src="shots/exposures.png" w={980} h={320} title="Flagsmith · Experiments · live exposures" from={{ x: 712, y: 930, s: 0.48 }} to={{ x: 712, y: 940, s: 0.515 }} start={at(v, 0.72)} dur={90} />
      </In>
      <In at={at(v, 0.82)} from="up" style={{ left: 110, top: 730 }}>
        <Chip color={K.green} size={28} mono>
          ✓ $flag_exposure logged
        </Chip>
      </In>
    </AbsoluteFill>
  );
};
