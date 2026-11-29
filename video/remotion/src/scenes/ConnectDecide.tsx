import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, SHADOW_STAGE, layoutFor, progress, settle } from "../theme";
import { Check, FloatCard, Fonts, Toast } from "../ui";

/**
 * Act 3. Part A (1:50–2:10, 20 s): a macro zoom onto the environment key in `.env` (masked), the
 * shop starting, `/healthz` reporting live Flagsmith flags, and a "Connected" toast.
 * Part B (2:50–3:10, 20 s): the real decision path for one abandoned bag, then the experiment's
 * pre-registered decision rule. Nothing here is invented: these are the checks in nudges.py and verdict.py.
 */
export const CONNECT_FRAMES = 600;
export const DECIDE_FRAMES = 600;

const ENV_LINES: [string, string][] = [
  ["SENDLESS_FLAGS", "flagsmith"],
  ["FLAGSMITH_ENVIRONMENT_KEY", "•".repeat(22)],
  ["SENDLESS_ABANDON_AFTER_S", "120"],
  ["SENDLESS_DB", "sendless.db"],
];
const KEY_LINE = 1;

export const Connect: React.FC<{ transparent?: boolean }> = ({ transparent = false }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const { portrait, unit } = layoutFor(width, height);
  const zoomIn = progress(frame, 40, 60);
  const zoomOut = progress(frame, 205, 45);
  const zoom = 1 + 1.4 * zoomIn * (1 - zoomOut);
  const blur = 6 * zoomIn * (1 - zoomOut);
  const typed = Math.max(0, Math.min(22, Math.floor((frame - 90) / 4)));
  const editorW = (portrait ? 920 : 1040) * unit;
  const lineH = 64 * unit;
  const editorTop = height * (portrait ? 0.24 : 0.2);
  const keyY = editorTop + 70 * unit + lineH * (KEY_LINE + 0.5);
  const terminal = frame >= 250;
  const lines = [
    { at: 262, text: "$ sendless serve", dim: false },
    { at: 300, text: "Uvicorn running on http://127.0.0.1:8000", dim: true },
    { at: 330, text: "$ curl 127.0.0.1:8000/healthz", dim: false },
    { at: 362, text: '{"status": "ok", "flags": "flagsmith"}', dim: false },
  ];
  return (
    <AbsoluteFill style={{ background: transparent ? "transparent" : COLORS.ground }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${zoom})`,
          transformOrigin: `${width / 2}px ${keyY}px`,
        }}
      >
        <FloatCard start={0} style={{ position: "absolute", left: (width - editorW) / 2, top: editorTop, width: editorW, boxShadow: SHADOW_STAGE }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 * unit, padding: `${16 * unit}px ${22 * unit}px`, borderBottom: `1px solid ${COLORS.hairline}` }}>
            {[0, 1, 2].map((i) => (
              <span key={i} style={{ width: 11 * unit, height: 11 * unit, borderRadius: "50%", background: COLORS.hairline }} />
            ))}
            <span style={{ marginLeft: 12 * unit, fontFamily: FONTS.mono, fontSize: 18 * unit, color: COLORS.ink3 }}>.env</span>
            <span style={{ marginLeft: "auto", fontSize: 15 * unit, color: COLORS.ink3 }}>git-ignored · never committed</span>
          </div>
          {ENV_LINES.map(([key, value], i) => (
            <div
              key={key}
              style={{
                height: lineH,
                display: "flex",
                alignItems: "center",
                gap: 16 * unit,
                padding: `0 ${22 * unit}px`,
                fontFamily: FONTS.mono,
                fontSize: 24 * unit,
                filter: i === KEY_LINE ? "none" : `blur(${blur}px)`,
                background: i === KEY_LINE ? `rgba(17,20,19,${0.04 * zoomIn})` : "transparent",
              }}
            >
              <span style={{ color: COLORS.ink3, width: 26 * unit }}>{i + 1}</span>
              <span style={{ color: COLORS.ink }}>
                {key}=
                <span style={{ color: COLORS.accent }}>{i === KEY_LINE ? value.slice(0, typed) : value}</span>
                {i === KEY_LINE && frame < 200 && Math.floor(frame / 8) % 2 === 0 ? "|" : ""}
              </span>
            </div>
          ))}
        </FloatCard>
      </div>
      {terminal && (
        <FloatCard
          start={250}
          dark
          style={{
            position: "absolute",
            left: (width - editorW) / 2 + (portrait ? 0 : 120 * unit),
            top: editorTop + (portrait ? 420 : 330) * unit,
            width: editorW,
            padding: 26 * unit,
            fontFamily: FONTS.mono,
            fontSize: 22 * unit,
            lineHeight: 1.7,
          }}
        >
          {lines.map((l) => {
            const chars = Math.max(0, Math.floor((frame - l.at) * 1.6));
            return frame >= l.at ? (
              <div key={l.text} style={{ color: l.dim ? COLORS.nightInk3 : COLORS.nightInk }}>
                {l.text.startsWith("$") ? l.text.slice(0, chars) : l.text}
              </div>
            ) : null;
          })}
        </FloatCard>
      )}
      <div style={{ position: "absolute", right: 48 * unit, top: 48 * unit }}>
        {frame >= 392 && (
          <Toast start={392} size={26 * unit}>
            Connected to Flagsmith
          </Toast>
        )}
      </div>
      <div
        style={{
          position: "absolute",
          left: 48 * unit,
          bottom: 48 * unit,
          fontFamily: FONTS.text,
          fontSize: 20 * unit,
          color: COLORS.ink3,
          opacity: progress(frame, 120, 20),
        }}
      >
        Environment key, read only by the server
      </div>
    </AbsoluteFill>
  );
};

type NodeDef = { id: string; title: string; sub: string; step: number; lane: 0 | 1; main: boolean };

const NODES: NodeDef[] = [
  { id: "bag", title: "Abandoned bag", sub: "₹3,490 · idle 120 s", step: 0, lane: 0, main: true },
  { id: "kill", title: "nudges_enabled?", sub: "kill switch: on", step: 1, lane: 0, main: true },
  { id: "kill-off", title: "Off", sub: "no message", step: 1, lane: 1, main: false },
  { id: "consent", title: "whatsapp_opt_in?", sub: "yes → WhatsApp", step: 2, lane: 0, main: true },
  { id: "email", title: "No consent", sub: "segment → email", step: 2, lane: 1, main: false },
  { id: "arm", title: "cart_nudge", sub: "arm: discount", step: 3, lane: 0, main: true },
  { id: "holdout", title: "holdout", sub: "nothing sent", step: 3, lane: 1, main: false },
  { id: "send", title: "Message sent", sub: "10% off · cost ₹0.8631", step: 4, lane: 0, main: true },
  { id: "events", title: "Back to Flagsmith", sub: "return · order · ₹ events", step: 5, lane: 0, main: true },
];
const MAIN = NODES.filter((n) => n.main);
const TOKEN_START = 40;
const TOKEN_PER_STEP = 44;
const GATES = ["≥ 50 bags per arm", "Hold if opt-outs rise · 90%", "Switch only at 95%"];
const GATES_START = 330;

export const Decide: React.FC<{ transparent?: boolean }> = ({ transparent = false }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const { landscape, portrait, unit } = layoutFor(width, height);
  const nodeW = (landscape ? 250 : 300) * unit;
  const nodeH = 92 * unit;
  const margin = 70 * unit;
  const stripH = (landscape ? 190 : 170) * unit;
  // 9:16 keeps clear of Shorts/Reels overlays: ~220 px at the top, ~380 px at the bottom
  const titleTop = (portrait ? 230 : 48) * unit;
  const top = (portrait ? 340 : 150) * unit;
  const bottomSafe = (portrait ? 380 : 0) * unit;
  const steps = 6;
  const pos = (n: NodeDef) => {
    if (landscape) {
      const span = (width - margin * 2 - nodeW) / (steps - 1);
      const laneY = (height - stripH - top) / 2 + top;
      return { x: margin + n.step * span, y: laneY - nodeH - 20 * unit + n.lane * (nodeH + 90 * unit) };
    }
    const span = (height - top - stripH - bottomSafe - margin - nodeH) / (steps - 1);
    const mainX = width * 0.08;
    return { x: n.lane === 0 ? mainX : width - nodeW - width * 0.08, y: top + n.step * span };
  };
  const center = (n: NodeDef) => {
    const p = pos(n);
    return { x: p.x + nodeW / 2, y: p.y + nodeH / 2 };
  };
  const reached = Math.floor((frame - TOKEN_START) / TOKEN_PER_STEP);
  const seg = Math.max(0, Math.min(MAIN.length - 2, reached));
  const segT = progress(frame, TOKEN_START + seg * TOKEN_PER_STEP, TOKEN_PER_STEP);
  const a = center(MAIN[seg]);
  const b = center(MAIN[seg + 1]);
  const token = frame >= TOKEN_START ? { x: a.x + (b.x - a.x) * segT, y: a.y + (b.y - a.y) * segT } : center(MAIN[0]);
  const edges = NODES.filter((n) => n.id !== "bag").map((n) => {
    const from = n.main ? MAIN[MAIN.indexOf(n) - 1] : MAIN.find((m) => m.step === n.step)!;
    // side branches stop at the edge of their box, so the line never runs through the label
    const target = n.main ? center(n) : landscape ? { x: center(n).x, y: pos(n).y } : { x: pos(n).x, y: center(n).y };
    return { from: center(from), to: target, main: n.main, at: 10 + n.step * 22 };
  });
  return (
    <AbsoluteFill style={{ background: transparent ? "transparent" : COLORS.ground, fontFamily: FONTS.text, color: COLORS.ink }}>
      <div style={{ position: "absolute", left: margin, top: titleTop, fontFamily: FONTS.display, fontSize: 48 * unit, fontWeight: 500, letterSpacing: "-0.045em" }}>
        Decided with nobody watching.
      </div>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        {edges.map((e, i) => {
          const len = Math.hypot(e.to.x - e.from.x, e.to.y - e.from.y);
          const drawn = progress(frame, e.at, 26);
          return (
            <line
              key={i}
              x1={e.from.x}
              y1={e.from.y}
              x2={e.to.x}
              y2={e.to.y}
              stroke={e.main ? COLORS.ink : COLORS.fog}
              strokeWidth={(e.main ? 2.5 : 2) * unit}
              strokeDasharray={e.main ? `${len}` : `${6 * unit} ${6 * unit}`}
              strokeDashoffset={e.main ? len * (1 - drawn) : 0}
              opacity={e.main ? 1 : drawn}
            />
          );
        })}
      </svg>
      {NODES.map((n) => {
        const p = pos(n);
        const s = settle(frame, fps, 6 + n.step * 22);
        const lit = n.main && reached >= MAIN.indexOf(n);
        return (
          <div
            key={n.id}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y,
              width: nodeW,
              height: nodeH,
              borderRadius: 14 * unit,
              padding: `${14 * unit}px ${18 * unit}px`,
              background: lit ? COLORS.ink : COLORS.canvas,
              color: lit ? COLORS.canvas : n.main ? COLORS.ink : COLORS.ink3,
              border: `1px solid ${lit ? COLORS.ink : COLORS.hairline}`,
              boxShadow: n.main ? SHADOW_STAGE : "none",
              opacity: Math.min(1, s * 1.3),
              transform: `translateY(${(1 - s) * 18}px)`,
            }}
          >
            <div style={{ fontFamily: n.title.includes("_") ? FONTS.mono : FONTS.text, fontSize: 21 * unit, fontWeight: 500 }}>{n.title}</div>
            <div style={{ fontSize: 16 * unit, opacity: 0.75, marginTop: 4 * unit }}>{n.sub}</div>
          </div>
        );
      })}
      {frame >= TOKEN_START && frame < TOKEN_START + TOKEN_PER_STEP * (MAIN.length - 1) + 10 && (
        <div
          style={{
            position: "absolute",
            left: token.x - 11 * unit,
            top: token.y - 11 * unit,
            width: 22 * unit,
            height: 22 * unit,
            borderRadius: "50%",
            background: COLORS.accent,
            boxShadow: `0 0 0 ${8 * unit}px rgba(195,45,63,.18), 0 0 ${24 * unit}px rgba(195,45,63,.55)`,
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          // landscape: above the arm node; vertical: in the gap between the arm node and its side branch
          left: landscape ? center(MAIN[3]).x - 160 * unit : pos(MAIN[3]).x + nodeW + 24 * unit,
          top: landscape ? pos(MAIN[3]).y - 48 * unit : pos(MAIN[3]).y - 30 * unit,
          width: landscape ? 320 * unit : width - (pos(MAIN[3]).x + nodeW) * 2 - 48 * unit,
          textAlign: landscape ? "center" : "left",
          fontSize: 17 * unit,
          color: COLORS.positive,
          fontWeight: 600,
          opacity: progress(frame, TOKEN_START + TOKEN_PER_STEP * 3, 16),
        }}
      >
        Recorded before anything is sent
      </div>
      <div
        style={{
          position: "absolute",
          left: margin,
          right: margin,
          bottom: margin * 0.8 + bottomSafe,
          display: "flex",
          flexWrap: "wrap",
          gap: 14 * unit,
          alignItems: "center",
        }}
      >
        <span style={{ fontFamily: FONTS.mono, fontSize: 17 * unit, color: COLORS.ink3, opacity: progress(frame, GATES_START - 10, 16), width: landscape ? "auto" : "100%" }}>
          the experiment's rule, fixed before the first shopper
        </span>
        {GATES.map((g, i) => {
          const on = progress(frame, GATES_START + i * 40, 18);
          return (
            <div
              key={g}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10 * unit,
                padding: `${12 * unit}px ${16 * unit}px`,
                borderRadius: 10 * unit,
                fontSize: 20 * unit,
                fontWeight: 500,
                background: interpolate(on, [0, 1], [0, 1]) > 0.5 ? COLORS.positiveTint : COLORS.step,
                color: on > 0.5 ? COLORS.positive : COLORS.ink3,
                opacity: 0.35 + on * 0.65,
                transform: `translateY(${(1 - on) * 10}px)`,
              }}
            >
              {on > 0.5 ? <Check size={20 * unit} color={COLORS.positive} /> : <span style={{ fontFamily: FONTS.mono }}>{i + 1}</span>}
              {g}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const ConnectDecide: React.FC = () => (
  <AbsoluteFill>
    <Fonts />
    <Sequence durationInFrames={CONNECT_FRAMES}>
      <Connect />
    </Sequence>
    <Sequence from={CONNECT_FRAMES} durationInFrames={DECIDE_FRAMES}>
      <Decide />
    </Sequence>
  </AbsoluteFill>
);
