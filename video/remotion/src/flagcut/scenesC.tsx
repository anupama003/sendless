import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FONTS, progress } from "../theme";
import { Chip, FlagsmithMark, Glass, Headline, In, K, UICard, useCount } from "./kit";
import { LEAD, SceneProps, at } from "./scenesA";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Code: React.FC<{ lines: React.ReactNode[] }> = ({ lines }) => (
  <div style={{ fontFamily: FONTS.mono, fontSize: 24, lineHeight: 1.6, color: K.cardInk }}>
    {lines.map((l, i) => (
      <div key={i}>{l}</div>
    ))}
  </div>
);

/** A dot that travels a straight line between two points. */
const Packet: React.FC<{ x1: number; x2: number; y: number; start: number; dur: number; color: string }> = ({ x1, x2, y, start, dur, color }) => {
  const frame = useCurrentFrame();
  const t = progress(frame, start, dur);
  if (frame < start || frame > start + dur + 6) return null;
  return <div style={{ position: "absolute", left: x1 + (x2 - x1) * t - 14, top: y - 14, width: 28, height: 28, borderRadius: 14, background: color, boxShadow: `0 0 0 8px ${color}33` }} />;
};

export const How: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const ask = at(v, 0.18);
  const answer = at(v, 0.5);
  const send = at(v, 0.72);
  const rail = (y: number, s: number) => (
    <div style={{ position: "absolute", left: 840, top: y, width: 240, height: 6, borderRadius: 3, background: "#dcd8ec" }}>
      <div style={{ height: 6, borderRadius: 3, width: `${progress(frame, s, 16) * 100}%`, background: K.violet }} />
    </div>
  );
  return (
    <AbsoluteFill>
      <Headline text="Ask Flagsmith. *Send* exactly that." at={2} size={76} style={{ top: 70 }} />
      <In at={LEAD} from="left" style={{ left: 90, top: 250 }}>
        <UICard style={{ width: 740, padding: "24px 28px" }}>
          <div style={{ fontSize: 20, color: K.cardDim, marginBottom: 10 }}>The shop · cart abandoned</div>
          <Code
            lines={[
              <span key="a">
                flags = flagsmith.<b style={{ color: K.violet }}>get_identity_flags</b>(
              </span>,
              <span key="b">&nbsp;&nbsp;"shopper_4821",</span>,
              <span key="c">&nbsp;&nbsp;traits={"{"}"whatsapp_opt_in": True,</span>,
              <span key="d">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;"cart_value": 3141{"}"})</span>,
            ]}
          />
        </UICard>
      </In>
      {rail(380, ask)}
      <Packet x1={840} x2={1080} y={383} start={ask} dur={18} color={K.violet} />
      {rail(520, answer)}
      <Packet x1={1080} x2={840} y={523} start={answer} dur={18} color={K.pink} />
      <In at={ask + 10} from="zoom" style={{ left: 1100, top: 250 }}>
        <UICard style={{ width: 730, padding: "24px 28px" }}>
          <div style={{ marginBottom: 14 }}>
            <FlagsmithMark size={34} color={K.cardInk} />
          </div>
          {[
            ["cart_nudge", '"discount"', K.pink],
            ["nudge_channel", '"whatsapp"', "#0f8a45"],
            ["discount_percent", "10", K.cardInk],
            ["nudges_enabled", "on", K.violet],
          ].map(([k, val, c], i) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", height: 54, alignItems: "center", borderTop: `1px solid ${K.cardLine}`, opacity: progress(frame, answer + i * 5, 10) }}>
              <span style={{ fontFamily: FONTS.mono, fontSize: 24 }}>{k}</span>
              <span style={{ fontFamily: FONTS.mono, fontSize: 24, fontWeight: 600, color: c }}>{val}</span>
            </div>
          ))}
        </UICard>
      </In>
      <In at={send} from="up" style={{ left: 0, right: 0, top: 690, display: "flex", justifyContent: "center", gap: 18 }}>
        <Chip color={K.wa} solid size={32}>
          → 1 WhatsApp with 10% off
        </Chip>
        <span style={{ opacity: progress(frame, at(v, 0.86), 10) }}>
          <Chip color={K.green} size={32}>
            Nothing more ✓
          </Chip>
        </span>
      </In>
    </AbsoluteFill>
  );
};

const EVENTS = [
  { name: "returned_to_cart", say: "Came back", f: 0.34, c: K.sky },
  { name: "order_placed", say: "Ordered", f: 0.42, c: K.violet },
  { name: "revenue", say: "Paid", f: 0.5, c: K.green },
  { name: "opted_out", say: "Opted out", f: 0.58, c: K.red },
  { name: "message_cost", say: "Message cost", f: 0.68, c: K.orange },
];

export const Events: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const revenue = useCount(132102, at(v, 0.5), 40);
  return (
    <AbsoluteFill>
      <Headline text="Every outcome flows back as an *event.*" at={2} size={74} style={{ top: 70 }} />
      {EVENTS.map((e, i) => {
        const t = progress(frame, at(v, e.f), 22);
        return (
          <div key={e.name} style={{ position: "absolute", left: interpolate(t, [0, 1], [80, 560]), top: 260 + i * 104, opacity: interpolate(frame, [at(v, e.f) - 4, at(v, e.f) + 4], [0, 1], clamp) }}>
            <Chip color={e.c} solid size={32}>
              {e.say}
            </Chip>
          </div>
        );
      })}
      <In at={LEAD} from="right" style={{ left: 1000, top: 230 }}>
        <UICard style={{ width: 820, padding: "24px 30px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12 }}>
            <FlagsmithMark size={32} color={K.cardInk} />
            <span style={{ fontSize: 24, color: K.cardDim }}>/ Metrics</span>
          </div>
          {EVENTS.map((e) => {
            const hit = frame >= at(v, e.f) + 20;
            const flash = hit ? 1 - progress(frame, at(v, e.f) + 20, 16) : 0;
            return (
              <div key={e.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 66, borderTop: `1px solid ${K.cardLine}`, background: `rgba(123,92,255,${0.12 * flash})`, borderRadius: 8, padding: "0 10px" }}>
                <span style={{ fontFamily: FONTS.mono, fontSize: 24 }}>{e.name}</span>
                <span style={{ fontSize: 22, fontWeight: 700, color: hit ? K.green : "#c4c0d6" }}>{hit ? "✓ tracked" : "waiting"}</span>
              </div>
            );
          })}
          <div style={{ marginTop: 14, fontSize: 22, color: K.cardDim }}>
            Revenue tracked · <b style={{ color: K.cardInk, fontFamily: FONTS.mono }}>₹{Math.round(revenue).toLocaleString("en-IN")}</b>
          </div>
        </UICard>
      </In>
      {["Spreadsheets", "Guessing"].map((t, i) => (
        <In key={t} at={at(v, 0.82 + i * 0.08)} from="up" style={{ left: 120 + i * 360, top: 830 }}>
          <span style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 40, color: K.dim, textDecoration: "line-through", textDecorationColor: K.red, textDecorationThickness: 5 }}>✕ {t}</span>
        </In>
      ))}
    </AbsoluteFill>
  );
};

export const Decide: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const fill = interpolate(frame, [at(v, 0.3), at(v, 0.58)], [0, 87], clamp);
  const short = frame >= at(v, 0.62);
  const keep = progress(frame, at(v, 0.78), 14);
  return (
    <AbsoluteFill>
      <Headline text="Never *jump* the gun." at={2} size={86} style={{ top: 80 }} />
      <In at={LEAD} from="up" style={{ left: 260, top: 250 }}>
        <Glass style={{ width: 1400, padding: "40px 50px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, fontWeight: 600 }}>
            <span>Chance the discount is the best variant</span>
            <span style={{ fontFamily: FONTS.mono, color: short ? K.red : K.ink }}>{Math.round(fill)}%</span>
          </div>
          <div style={{ position: "relative", height: 56, borderRadius: 14, background: "#eceaf4", marginTop: 20 }}>
            <div style={{ height: 56, borderRadius: 14, width: `${fill}%`, background: short ? K.red : K.violet }} />
            <div style={{ position: "absolute", left: "95%", top: -18, bottom: -18, width: 5, background: K.cardInk, borderRadius: 3 }} />
            <div style={{ position: "absolute", left: "95%", top: 80, transform: "translateX(-50%)", fontFamily: FONTS.mono, fontSize: 22, fontWeight: 600, whiteSpace: "nowrap" }}>switch bar · 95%</div>
          </div>
          <div style={{ display: "flex", gap: 14, marginTop: 64, opacity: progress(frame, at(v, 0.2), 12) }}>
            <Chip color={K.violet} size={24}>A challenger must beat the reminder</Chip>
            <Chip color={K.cardInk} size={24}>95% chance, or keep what works</Chip>
          </div>
        </Glass>
      </In>
      <In at={at(v, 0.62)} from="zoom" style={{ left: 1260, top: 600 }}>
        <Chip color={K.red} solid size={40}>
          87%? Not enough.
        </Chip>
      </In>
      <div style={{ position: "absolute", left: 0, right: 0, top: 700, display: "flex", justifyContent: "center", opacity: keep, transform: `scale(${1.4 - 0.4 * keep}) rotate(-3deg)` }}>
        <span style={{ padding: "20px 40px", borderRadius: 22, border: `6px solid ${K.green}`, color: K.green, background: "#fff", fontFamily: FONTS.display, fontWeight: 600, fontSize: 64, letterSpacing: "-0.02em" }}>KEEP the reminder ✓</span>
      </div>
    </AbsoluteFill>
  );
};

export const Retail: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const loss = useCount(27, at(v, 0.66), 40);
  const marginT = progress(frame, at(v, 0.55), 20);
  return (
    <AbsoluteFill>
      <Headline text="Your store. Your *margin.*" at={2} size={86} style={{ top: 80 }} />
      <In at={LEAD} from="left" style={{ left: 120, top: 260 }}>
        <UICard style={{ width: 800, padding: "30px 36px" }}>
          <div style={{ fontSize: 22, color: K.cardDim }}>Abandoned carts per month</div>
          <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 64, margin: "4px 0 22px" }}>1,00,000</div>
          <div style={{ fontSize: 22, color: K.cardDim }}>Gross margin</div>
          <div style={{ position: "relative", height: 60, marginTop: 10 }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 22, height: 16, borderRadius: 8, background: "#eceaf4" }}>
              <div style={{ height: 16, borderRadius: 8, width: `${interpolate(marginT, [0, 1], [45, 25])}%`, background: K.violet }} />
            </div>
            <div style={{ position: "absolute", left: `${interpolate(marginT, [0, 1], [45, 25])}%`, top: 6, width: 48, height: 48, marginLeft: -24, borderRadius: 24, background: "#fff", border: `4px solid ${K.violet}`, boxShadow: "0 6px 16px rgba(40,30,110,.3)" }} />
          </div>
          <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 48 }}>{Math.round(interpolate(marginT, [0, 1], [45, 25]))}%</div>
        </UICard>
      </In>
      <In at={at(v, 0.62)} from="right" style={{ left: 1000, top: 300 }}>
        <UICard style={{ width: 800, padding: "34px 40px", border: `3px solid ${K.red}` }}>
          <div style={{ fontSize: 24, color: K.cardDim }}>Discount instead of a plain reminder: up to</div>
          <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 96, color: K.red, letterSpacing: "-0.04em" }}>−₹{Math.round(loss)} lakh</div>
          <div style={{ fontSize: 28, fontWeight: 600 }}>a year, at a 25% margin</div>
        </UICard>
      </In>
      {["Your volume", "Your margin", "Your customers"].map((t, i) => (
        <In key={t} at={at(v, 0.2 + i * 0.1)} from="up" style={{ left: 120 + i * 300, top: 760 }}>
          <Chip color={K.violet} size={30}>
            ✓ {t}
          </Chip>
        </In>
      ))}
    </AbsoluteFill>
  );
};
