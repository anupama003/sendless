import React from "react";
import { AbsoluteFill } from "remotion";
import { FONTS } from "../theme";
import { Fonts } from "../ui";
import { Face, PersonaKind } from "../story/look";

/**
 * Hero image / thumbnail, 1920×1080: a Flagsmith-style flag dashboard in the middle with the real
 * SendLess flags and experiment, Flagsmith features as floating "doing X…" pills, and small connector
 * bubbles (WhatsApp, email, push, SMS, revenue) around it. Original artwork; no third-party logos.
 * Flag, event and metric names match src/sendless/experiment.py.
 */

const INK = "#14112b";
const MUTED = "#6b6884";
const LINE = "#eeecf6";
const ARM = { holdout: "#38bdf8", reminder: "#6d4cff", discount: "#ff5fa2" } as const;

const GLYPHS: Record<string, { bg: string; svg: React.ReactNode }> = {
  flag: { bg: "#6d4cff", svg: <path d="M6 3v18M6 4h11l-2.5 4L17 12H6" stroke="#fff" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /> },
  split: { bg: "#15122e", svg: <path d="M3 12h6M9 12c4 0 4-6 11-6M9 12c4 0 4 6 11 6M9 12h11" stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" /> },
  segment: { bg: "#0ea5e9", svg: <g stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round"><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2 .8 3 3 3 6" /></g> },
  config: { bg: "#ff5fa2", svg: <g stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round"><path d="M4 6h10M4 12h4M12 12h8M4 18h12" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></g> },
  switch: { bg: "#ff8a3d", svg: <g stroke="#fff" strokeWidth={2.2} fill="none"><rect x="2" y="7" width="20" height="10" rx="5" /><circle cx="17" cy="12" r="3" fill="#fff" /></g> },
  eye: { bg: "#8b5cf6", svg: <g stroke="#fff" strokeWidth={2.2} fill="none"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></g> },
  chart: { bg: "#22c993", svg: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" stroke="#fff" strokeWidth={2.4} fill="none" strokeLinecap="round" /> },
  shield: { bg: "#ef4466", svg: <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6Z M9 12l2 2 4-4" stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /> },
  whatsapp: { bg: "#25d366", svg: <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z M9 9.5c.5 2.5 2.5 4.5 5 5l1.2-1.2 2 1-.6 1.6c-3.6.3-8-4.1-7.7-7.7l1.6-.6 1 2Z" stroke="#fff" strokeWidth={1.6} fill="none" strokeLinejoin="round" /> },
  mail: { bg: "#38bdf8", svg: <g stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></g> },
  bell: { bg: "#ffb020", svg: <g stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></g> },
  sms: { bg: "#14b8a6", svg: <path d="M4 5h16v11H9l-5 4Z" stroke="#fff" strokeWidth={2.2} fill="none" strokeLinejoin="round" /> },
  rupee: { bg: "#16a34a", svg: <path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3M9 13c6.7 0 6.7-10 0-10" stroke="#fff" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /> },
};
type GlyphKind = keyof typeof GLYPHS;

const Glyph: React.FC<{ kind: GlyphKind; size?: number }> = ({ kind, size = 60 }) => {
  const g = GLYPHS[kind];
  return (
    <span style={{ width: size, height: size, borderRadius: "50%", background: g.bg, display: "grid", placeItems: "center", flex: "none", boxShadow: `0 10px 24px -8px ${g.bg}` }}>
      <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24">{g.svg}</svg>
    </span>
  );
};

/** A floating "doing something…" pill with a soft gradient rim. */
const Pill: React.FC<{ x: number; y: number; icon: GlyphKind; text: React.ReactNode }> = ({ x, y, icon, text }) => (
  <div style={{ position: "absolute", left: x, top: y, padding: 3, borderRadius: 999, background: "linear-gradient(120deg,#a78bfa,#38bdf8 40%,#ff9ac7 75%,#ffd84d)", boxShadow: "0 24px 50px -24px rgba(60,40,160,.6)" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "10px 30px 10px 10px", borderRadius: 999, background: "#fff", fontFamily: FONTS.text, fontSize: 31, fontWeight: 600, color: INK, whiteSpace: "nowrap" }}>
      <Glyph kind={icon} />
      {text}
    </div>
  </div>
);

/** A small connector bubble: just the channel's icon floating on the background. */
const Bubble: React.FC<{ x: number; y: number; kind: GlyphKind; size?: number; tilt?: number }> = ({ x, y, kind, size = 74, tilt = 0 }) => (
  <div style={{ position: "absolute", left: x, top: y, padding: 6, borderRadius: "50%", background: "rgba(255,255,255,.85)", boxShadow: "0 18px 36px -16px rgba(60,40,160,.55)", transform: `rotate(${tilt}deg)` }}>
    <Glyph kind={kind} size={size} />
  </div>
);

const Cursor: React.FC<{ x: number; y: number; color: string; flip?: boolean }> = ({ x, y, color, flip = false }) => (
  <svg width={42} height={42} viewBox="0 0 24 24" style={{ position: "absolute", left: x, top: y, transform: flip ? "scaleX(-1)" : undefined, filter: "drop-shadow(0 4px 6px rgba(0,0,0,.25))" }}>
    <path d="M3 2l7 19 2.6-7.4L20 11z" fill={color} stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" />
  </svg>
);

const Avatar: React.FC<{ x: number; y: number; kind: PersonaKind; ring: string; size?: number }> = ({ x, y, kind, ring, size = 92 }) => (
  <span style={{ position: "absolute", left: x, top: y, width: size, height: size, borderRadius: "50%", background: "#fff", border: `4px solid ${ring}`, overflow: "hidden", display: "grid", placeItems: "center", boxShadow: "0 16px 30px -14px rgba(60,40,160,.6)" }}>
    <Face kind={kind} mood={1} size={size * 1.05} />
  </span>
);

const Toggle: React.FC = () => (
  <span style={{ width: 52, height: 30, borderRadius: 15, background: "#6d4cff", position: "relative", flex: "none" }}>
    <span style={{ position: "absolute", right: 4, top: 4, width: 22, height: 22, borderRadius: 11, background: "#fff" }} />
  </span>
);

const Kind: React.FC<{ children: React.ReactNode; color: string }> = ({ children, color }) => (
  <span style={{ padding: "3px 10px", borderRadius: 7, background: `${color}1f`, color, fontSize: 16, fontWeight: 700, whiteSpace: "nowrap" }}>{children}</span>
);

const SplitBar: React.FC = () => (
  <span style={{ display: "flex", width: 150, height: 14, borderRadius: 7, overflow: "hidden" }}>
    {Object.values(ARM).map((c) => (
      <span key={c} style={{ flex: 1, background: c }} />
    ))}
  </span>
);

const Value: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ padding: "5px 12px", borderRadius: 8, background: "#f4f3fa", fontFamily: FONTS.mono, fontSize: 19, color: INK }}>{children}</span>
);

const FLAGS: { name: string; kinds: { t: string; c: string }[]; value: React.ReactNode }[] = [
  { name: "cart_nudge", kinds: [{ t: "Multivariate", c: "#6d4cff" }], value: <SplitBar /> },
  { name: "nudge_channel", kinds: [{ t: "Remote config", c: "#ff5fa2" }, { t: "Segment override", c: "#0ea5e9" }], value: <Value>"whatsapp"</Value> },
  { name: "discount_percent", kinds: [{ t: "Remote config", c: "#ff5fa2" }], value: <Value>10</Value> },
  { name: "message_cost_whatsapp", kinds: [{ t: "Remote config", c: "#ff5fa2" }], value: <Value>0.8631</Value> },
  { name: "nudges_enabled", kinds: [{ t: "Kill switch", c: "#ff8a3d" }], value: <Value>on</Value> },
];

const METRICS = [
  { name: "returned_to_cart", goal: "↑ primary", c: "#16a37a" },
  { name: "order_placed", goal: "↑ primary", c: "#16a37a" },
  { name: "revenue", goal: "↑ primary", c: "#16a37a" },
  { name: "opted_out", goal: "guardrail", c: "#ef4466" },
  { name: "message_cost", goal: "guardrail", c: "#ef4466" },
];

const FlagsList: React.FC = () => (
  <div style={{ flex: 1.45, paddingRight: 26 }}>
    <div style={{ fontWeight: 800, fontSize: 25, margin: "4px 0 10px" }}>Features</div>
    {FLAGS.map((f) => (
      <div key={f.name} style={{ display: "flex", alignItems: "center", gap: 14, height: 84, borderTop: `1px solid ${LINE}` }}>
        <Toggle />
        <div style={{ flex: 1, display: "grid", gap: 6 }}>
          <span style={{ fontFamily: FONTS.mono, fontSize: 22, fontWeight: 600 }}>{f.name}</span>
          <span style={{ display: "flex", gap: 6 }}>
            {f.kinds.map((k) => (
              <Kind key={k.t} color={k.c}>{k.t}</Kind>
            ))}
          </span>
        </div>
        {f.value}
      </div>
    ))}
  </div>
);

const ExperimentCard: React.FC = () => (
  <div style={{ flex: 1, background: "#faf9ff", border: `1px solid ${LINE}`, borderRadius: 18, padding: "18px 22px" }}>
    <div style={{ fontSize: 17, color: MUTED, fontWeight: 600 }}>EXPERIMENT</div>
    <div style={{ fontFamily: FONTS.mono, fontSize: 24, fontWeight: 700, marginTop: 2 }}>cart_nudge</div>
    <div style={{ display: "flex", gap: 8, margin: "12px 0 14px" }}>
      {Object.entries(ARM).map(([arm, c]) => (
        <span key={arm} style={{ padding: "5px 10px", borderRadius: 8, background: `${c}22`, color: c, fontFamily: FONTS.mono, fontSize: 17, fontWeight: 700 }}>{arm}</span>
      ))}
    </div>
    {METRICS.map((m) => (
      <div key={m.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 44, borderTop: `1px solid ${LINE}` }}>
        <span style={{ fontFamily: FONTS.mono, fontSize: 18 }}>{m.name}</span>
        <span style={{ fontSize: 16, fontWeight: 700, color: m.c }}>{m.goal}</span>
      </div>
    ))}
    <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 10, background: "#e9f9f2", color: "#127a59", fontWeight: 700, fontSize: 17 }}>
      900 + 300 shoppers · 0 errors
    </div>
  </div>
);

const Dashboard: React.FC = () => (
  <div style={{ position: "absolute", left: 540, top: 250, width: 1000, height: 600, borderRadius: 26, background: "#fff", boxShadow: "0 60px 120px -50px rgba(60,40,160,.6)", overflow: "hidden", fontFamily: FONTS.text, color: INK }}>
    <div style={{ display: "flex", alignItems: "center", gap: 14, height: 70, padding: "0 30px 0 60px", borderBottom: `1px solid ${LINE}`, background: "#fbfaff" }}>
      <span style={{ width: 36, height: 36, borderRadius: 10, background: "#6d4cff", display: "grid", placeItems: "center" }}>
        <svg width={20} height={20} viewBox="0 0 24 24"><path d="M6 3v18M6 4h11l-2.5 4L17 12H6" stroke="#fff" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <span style={{ fontWeight: 800, fontSize: 26 }}>Flagsmith</span>
      <span style={{ fontSize: 22, color: MUTED }}>/ Footnote / Production</span>
      <span style={{ marginLeft: "auto", padding: "6px 14px", borderRadius: 999, background: "#e9f9f2", color: "#127a59", fontWeight: 700, fontSize: 18 }}>● Live</span>
    </div>
    <div style={{ display: "flex", padding: "16px 30px 0 60px" }}>
      <FlagsList />
      <ExperimentCard />
    </div>
  </div>
);

const Wordmark: React.FC = () => (
  <div style={{ position: "absolute", left: 70, top: 48 }}>
    <div style={{ fontFamily: FONTS.display, fontWeight: 800, fontSize: 104, letterSpacing: "-0.055em", color: INK, lineHeight: 1 }}>SendLess</div>
    <div style={{ fontFamily: FONTS.text, fontWeight: 600, fontSize: 30, color: "#3d3866", marginTop: 6 }}>A/B testing cart nudges on Flagsmith</div>
  </div>
);

export const Hero: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(135deg,#dfe6ff 0%,#ebe4ff 40%,#d9ecff 75%,#e8f3ff 100%)", overflow: "hidden" }}>
    <Fonts />
    <AbsoluteFill style={{ background: "radial-gradient(35% 40% at 18% 25%, rgba(255,154,199,.35), transparent 70%), radial-gradient(40% 40% at 85% 75%, rgba(167,139,250,.38), transparent 70%)" }} />
    <Wordmark />
    <Dashboard />

    {/* Flagsmith features */}
    <Pill x={1010} y={130} icon="split" text="Splitting each bag 3 ways…" />
    <Pill x={40} y={300} icon="segment" text="No consent? Email instead…" />
    <Pill x={90} y={470} icon="switch" text="Kill switch armed…" />
    <Pill x={30} y={640} icon="eye" text={<span>Recording <span style={{ fontFamily: FONTS.mono, fontSize: 28 }}>$flag_exposure</span>…</span>} />
    <Pill x={1474} y={300} icon="shield" text="Guarding opt-outs…" />
    <Pill x={1490} y={560} icon="chart" text="Tracking revenue…" />
    <Pill x={260} y={935} icon="config" text="Discount 10% → 15%, no deploy…" />
    <Pill x={1010} y={935} icon="flag" text="Per-shopper identity + traits…" />

    {/* connectors, small */}
    <Bubble x={760} y={120} kind="whatsapp" size={64} tilt={-8} />
    <Bubble x={1800} y={40} kind="mail" size={60} tilt={6} />
    <Bubble x={1620} y={760} kind="bell" size={58} tilt={-6} />
    <Bubble x={1790} y={700} kind="whatsapp" size={52} tilt={8} />
    <Bubble x={120} y={820} kind="rupee" size={60} tilt={-4} />
    <Bubble x={600} y={36} kind="sms" size={52} tilt={6} />
    <Bubble x={1800} y={440} kind="rupee" size={48} tilt={-10} />

    {/* people at work */}
    <Avatar x={420} y={800} kind="meera" ring="#a78bfa" />
    <Cursor x={500} y={890} color="#6d4cff" />
    <Avatar x={1660} y={150} kind="arjun" ring="#ffb03d" />
    <Cursor x={1620} y={236} color="#ff8a3d" flip />
    <Avatar x={1700} y={830} kind="priya" ring="#ff9ac7" size={84} />
    <Cursor x={1560} y={470} color="#ff5fa2" flip />
    <Cursor x={520} y={560} color="#38bdf8" />
    <Cursor x={990} y={210} color={INK} flip />
  </AbsoluteFill>
);
