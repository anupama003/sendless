import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, SHADOW_STAGE, layoutFor, progress, settle } from "../theme";
import { Badge, Check, Cursor, Fonts, Toast } from "../ui";

/**
 * Act 2, 1:05–1:35 (30 s). Left: the offer lives in code, six steps and a deploy; a brief change
 * sends it back to step 1. Right: the offer is a Flagsmith value; one field changes and the next
 * abandoned bag gets it. Step counts are true of this repo; no timings are claimed.
 */
export const RACE_FRAMES = 900;

const STEPS = ["Edit DISCOUNT in code", "Open a pull request", "Wait for review", "CI build", "Deploy", "Check it's live"];
const STEP_FRAMES = [40, 50, 160, 90, 110, 50];
const FIRST_PASS_START = 40;
const BRIEF_CHANGE = 330;
const RESET = 362;
const SECOND_PASS_START = 380;
const EDIT_CLICK = 372;
const TYPED = 396;
const SAVED = 404;
const NEXT_BAG = 440;

type Rect = { x: number; y: number; w: number; h: number };

function stepsDone(frame: number): { done: number; active: number; reset: boolean } {
  const pass = frame < RESET ? FIRST_PASS_START : SECOND_PASS_START;
  let t = pass;
  let done = 0;
  for (const d of STEP_FRAMES) {
    if (frame >= t + d) {
      done += 1;
      t += d;
    } else break;
  }
  return { done, active: frame >= pass ? Math.min(done, STEPS.length - 1) : -1, reset: frame >= RESET && frame < RESET + 50 };
}

const Pane: React.FC<{ rect: Rect; start: number; vivid: boolean; title: string; kicker: string; children: React.ReactNode }> = ({
  rect,
  start,
  vivid,
  title,
  kicker,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = settle(frame, fps, start);
  return (
    <div
      style={{
        position: "absolute",
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        borderRadius: 18,
        background: COLORS.canvas,
        border: `1px solid ${COLORS.hairline}`,
        boxShadow: SHADOW_STAGE,
        overflow: "hidden",
        opacity: Math.min(1, s * 1.3),
        transform: `translateY(${(1 - s) * 40}px)`,
        filter: vivid ? "none" : "saturate(0.15)",
        fontFamily: FONTS.text,
        color: COLORS.ink,
      }}
    >
      <div style={{ padding: "22px 26px 16px", borderBottom: `1px solid ${COLORS.hairline}` }}>
        <div style={{ fontSize: 15, color: COLORS.ink3, fontFamily: FONTS.mono }}>{kicker}</div>
        <div style={{ fontSize: 26, fontWeight: 600, marginTop: 4, letterSpacing: "-0.01em" }}>{title}</div>
      </div>
      {children}
    </div>
  );
};

const Spinner: React.FC<{ size: number }> = ({ size }) => {
  const frame = useCurrentFrame();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${frame * 12}deg)` }}>
      <circle cx="12" cy="12" r="9" fill="none" stroke={COLORS.hairline} strokeWidth="3" />
      <path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke={COLORS.ink3} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
};

const LegacySteps: React.FC = () => {
  const frame = useCurrentFrame();
  const { done, active, reset } = stepsDone(frame);
  const flash = reset ? interpolate(frame, [RESET, RESET + 50], [1, 0]) : 0;
  return (
    <div style={{ padding: "14px 26px", position: "relative" }}>
      {STEPS.map((label, i) => {
        const isDone = i < done;
        const isActive = i === active && !isDone;
        return (
          <div
            key={label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "13px 0",
              borderBottom: i < STEPS.length - 1 ? `1px solid ${COLORS.hairline}` : "none",
              opacity: isDone || isActive ? 1 : 0.42,
            }}
          >
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                display: "grid",
                placeItems: "center",
                background: isDone ? COLORS.ink : COLORS.step,
                color: isDone ? COLORS.canvas : COLORS.ink3,
                fontFamily: FONTS.mono,
                fontSize: 14,
                flex: "none",
              }}
            >
              {isDone ? <Check size={16} color={COLORS.canvas} /> : isActive ? <Spinner size={18} /> : i + 1}
            </div>
            <span style={{ fontSize: 20 }}>{label}</span>
            {isActive && i === 2 && <span style={{ marginLeft: "auto", fontFamily: FONTS.mono, fontSize: 15, color: COLORS.ink3 }}>waiting…</span>}
          </div>
        );
      })}
      {flash > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            background: `rgba(195, 45, 63, ${0.1 * flash})`,
          }}
        >
          <span style={{ fontWeight: 600, fontSize: 24, color: COLORS.accent, opacity: Math.min(1, flash * 2) }}>Back to step 1</span>
        </div>
      )}
    </div>
  );
};

const FlagRow: React.FC<{ name: string; hint: string; children: React.ReactNode; highlight?: number }> = ({ name, hint, children, highlight = 0 }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 16,
      padding: "16px 26px",
      borderBottom: `1px solid ${COLORS.hairline}`,
      background: `rgba(39, 108, 75, ${0.06 * highlight})`,
      height: 78,
    }}
  >
    <div>
      <div style={{ fontFamily: FONTS.mono, fontSize: 19 }}>{name}</div>
      <div style={{ fontSize: 15, color: COLORS.ink3 }}>{hint}</div>
    </div>
    {children}
  </div>
);

const FlagsmithPane: React.FC = () => {
  const frame = useCurrentFrame();
  const editing = frame >= EDIT_CLICK && frame < SAVED;
  const value = frame < TYPED - 8 ? "10" : frame < TYPED ? "1" : "15";
  const shown = frame < EDIT_CLICK ? "10" : value;
  const saved = progress(frame, SAVED, 20);
  const bubble = progress(frame, NEXT_BAG, 22);
  const caretOn = editing && Math.floor(frame / 8) % 2 === 0;
  return (
    <div>
      <FlagRow name="nudges_enabled" hint="kill switch">
        <div style={{ width: 52, height: 30, borderRadius: 999, background: COLORS.positive, position: "relative" }}>
          <div style={{ position: "absolute", right: 4, top: 4, width: 22, height: 22, borderRadius: "50%", background: COLORS.canvas }} />
        </div>
      </FlagRow>
      <FlagRow name="discount_percent" hint="the offer, remote config" highlight={saved * (1 - progress(frame, SAVED + 40, 30))}>
        <div
          style={{
            minWidth: 96,
            padding: "8px 14px",
            borderRadius: 8,
            border: `1.5px solid ${editing ? COLORS.ink : COLORS.hairline}`,
            fontFamily: FONTS.mono,
            fontSize: 22,
            textAlign: "right",
          }}
        >
          {shown}
          <span style={{ opacity: caretOn ? 1 : 0 }}>|</span>
        </div>
      </FlagRow>
      <FlagRow name="nudge_channel" hint="segment: no consent → email">
        <span style={{ fontFamily: FONTS.mono, fontSize: 19 }}>whatsapp</span>
      </FlagRow>
      <div style={{ padding: "18px 26px", display: "grid", gap: 14 }}>
        <div style={{ opacity: saved, transform: `translateY(${(1 - saved) * -10}px)` }}>
          <Toast start={SAVED} size={19}>
            Saved · live on the next decision
          </Toast>
        </div>
        <div
          style={{
            alignSelf: "start",
            maxWidth: "88%",
            padding: "14px 16px",
            borderRadius: "4px 16px 16px 16px",
            background: COLORS.step,
            fontSize: 18,
            lineHeight: 1.45,
            opacity: bubble,
            transform: `scale(${0.94 + bubble * 0.06})`,
            transformOrigin: "top left",
          }}
        >
          <div style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.ink3, marginBottom: 4 }}>next abandoned bag</div>
          You left something in your bag. Here's <b>15% off</b> if you finish today.
        </div>
      </div>
    </div>
  );
};

const BriefChange: React.FC<{ width: number; height: number }> = ({ width, height }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = settle(frame, fps, BRIEF_CHANGE);
  const leave = progress(frame, RESET + 10, 24);
  if (frame < BRIEF_CHANGE) return null;
  return (
    <div
      style={{
        position: "absolute",
        // drops in centre stage, then parks top right, clear of the title
        left: interpolate(leave, [0, 1], [width / 2, width - 40]),
        top: interpolate(leave, [0, 1], [height * 0.42, height * 0.05]),
        transform: `translate(${interpolate(leave, [0, 1], [-50, -100])}%, ${(1 - s) * -60}px) scale(${interpolate(leave, [0, 1], [1, 0.72])})`,
        transformOrigin: "right center",
        padding: "16px 24px",
        borderRadius: 14,
        background: COLORS.ink,
        color: COLORS.canvas,
        fontFamily: FONTS.text,
        fontSize: 26,
        fontWeight: 600,
        boxShadow: SHADOW_STAGE,
        opacity: Math.min(1, s * 1.4),
        zIndex: 40,
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ fontFamily: FONTS.mono, fontWeight: 400, opacity: 0.7, marginRight: 12 }}>brief changed</span>Make it 15%
    </div>
  );
};

export const RaceSplit: React.FC<{ transparent?: boolean }> = ({ transparent = false }) => {
  const { width, height } = useVideoConfig();
  const { portrait, unit } = layoutFor(width, height);
  // Panes are laid out in a 1080-short-side design space, then scaled to the frame.
  const designW = width / unit;
  const designH = height / unit;
  const gap = 40;
  // 9:16 keeps clear of Shorts/Reels overlays: ~220 px at the top, ~380 px at the bottom
  const top = portrait ? 330 : 150;
  const bottom = portrait ? 380 : 120;
  const panes: [Rect, Rect] = portrait
    ? [
        { x: gap, y: top, w: designW - gap * 2, h: (designH - top - bottom - gap) / 2 },
        { x: gap, y: top + (designH - top - bottom - gap) / 2 + gap, w: designW - gap * 2, h: (designH - top - bottom - gap) / 2 },
      ]
    : [
        { x: gap, y: top, w: (designW - gap * 3) / 2, h: designH - top - bottom },
        { x: gap * 2 + (designW - gap * 3) / 2, y: top, w: (designW - gap * 3) / 2, h: designH - top - bottom },
      ];
  const right = panes[1];
  const valueX = right.x + right.w - 80;
  const valueY = right.y + 90 + 78 + 39;
  return (
    <AbsoluteFill style={{ background: transparent ? "transparent" : COLORS.ground }}>
      <Fonts />
      <div style={{ position: "absolute", left: 0, top: 0, width: designW, height: designH, transform: `scale(${unit})`, transformOrigin: "top left" }}>
        <div style={{ position: "absolute", left: gap, top: portrait ? 230 : 48, fontFamily: FONTS.display, fontWeight: 500, fontSize: portrait ? 56 : 52, letterSpacing: "-0.045em", color: COLORS.ink }}>
          Change the offer.
        </div>
        <Pane rect={panes[0]} start={4} vivid={false} kicker="the usual way" title="Offer lives in code">
          <LegacySteps />
        </Pane>
        <Pane rect={panes[1]} start={10} vivid kicker="footnote + sendless" title="Offer lives in Flagsmith">
          <FlagsmithPane />
        </Pane>
        {panes.map((pane, i) => (
          <div key={i} style={{ position: "absolute", left: pane.x + 26, top: pane.y + pane.h - 86, width: pane.w - 52 }}>
            {i === 0 ? (
              <Badge tone="muted" start={120} size={20}>
                Offer in code: 6 steps + a deploy, every change
              </Badge>
            ) : (
              <Badge tone="brand" start={130} size={20}>
                Offer in Flagsmith: 1 field, no deploy
              </Badge>
            )}
          </div>
        ))}
        <BriefChange width={designW} height={designH} />
        <Cursor
          path={[
            { frame: 0, x: right.x + right.w * 0.5, y: right.y + right.h + 200 },
            { frame: BRIEF_CHANGE + 8, x: right.x + right.w * 0.5, y: right.y + right.h * 0.8 },
            { frame: EDIT_CLICK - 2, x: valueX, y: valueY },
            { frame: NEXT_BAG, x: valueX + 30, y: valueY + 120 },
          ]}
          clickAt={[EDIT_CLICK]}
        />
      </div>
    </AbsoluteFill>
  );
};
