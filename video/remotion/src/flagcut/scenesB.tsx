import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FONTS, progress } from "../theme";
import { Phone } from "../story/look";
import { WhatsAppChat } from "../story/screens";
import { Btn, Chip, FlagsmithMark, Glass, Headline, In, K, Pointer, SendLessMark, Shot, TickRow, Toggle, UICard, useCount } from "./kit";
import { LEAD, SceneProps, at } from "./scenesA";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Row: React.FC<{ k: string; val: React.ReactNode; hot?: boolean }> = ({ k, val, hot = false }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 62, borderTop: `1px solid ${K.cardLine}`, background: hot ? "#ffe9ee" : "transparent", borderRadius: 8, padding: "0 10px" }}>
    <span style={{ fontFamily: FONTS.mono, fontSize: 24 }}>{k}</span>
    <span style={{ fontFamily: FONTS.mono, fontSize: 24, fontWeight: 600 }}>{val}</span>
  </div>
);

const Arrow: React.FC<{ x: number; y: number; at: number }> = ({ x, y, at: start }) => {
  const frame = useCurrentFrame();
  const p = progress(frame, start, 16);
  return (
    <svg width={120} height={40} style={{ position: "absolute", left: x, top: y, opacity: p }}>
      <path d={`M 4 20 L ${4 + 100 * p} 20`} stroke={K.violet} strokeWidth={6} strokeLinecap="round" />
      <path d="M 92 8 L 108 20 L 92 32" stroke={K.violet} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={p > 0.9 ? 1 : 0} />
    </svg>
  );
};

export const Segment: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const flip = frame >= at(v, 0.72);
  return (
    <AbsoluteFill>
      <Headline text="Segments pick the *channel.*" at={2} size={76} style={{ top: 70 }} />
      <In at={LEAD} from="left" style={{ left: 80, top: 250 }}>
        <UICard style={{ width: 560, padding: "24px 28px" }}>
          <div style={{ fontSize: 20, color: K.cardDim }}>Identity</div>
          <div style={{ fontFamily: FONTS.mono, fontSize: 32, fontWeight: 600, margin: "4px 0 12px" }}>shopper_4821</div>
          <Row k="whatsapp_opt_in" val={<span style={{ color: K.red }}>false</span>} hot={frame >= at(v, 0.45)} />
          <Row k="cart_value" val="3141" />
          <Row k="source" val='"web"' />
        </UICard>
      </In>
      <Arrow x={660} y={420} at={at(v, 0.5)} />
      <In at={at(v, 0.52)} from="zoom" style={{ left: 800, top: 300 }}>
        <UICard style={{ width: 460, padding: "24px 28px" }}>
          <div style={{ fontSize: 20, color: K.cardDim }}>Segment</div>
          <div style={{ fontSize: 32, fontWeight: 700, margin: "4px 0 14px" }}>No WhatsApp consent</div>
          <span style={{ display: "inline-block", fontFamily: FONTS.mono, fontSize: 22, padding: "10px 14px", borderRadius: 10, background: "#f1effa" }}>whatsapp_opt_in = false</span>
        </UICard>
      </In>
      <Arrow x={1280} y={420} at={at(v, 0.64)} />
      <In at={at(v, 0.64)} from="right" style={{ left: 1420, top: 270 }}>
        <UICard style={{ width: 430, padding: "24px 28px" }}>
          <div style={{ fontFamily: FONTS.mono, fontSize: 30, fontWeight: 600 }}>nudge_channel</div>
          <div style={{ display: "flex", gap: 8, margin: "10px 0 18px" }}>
            <Chip color="#e0428a" size={17}>Remote config</Chip>
            <Chip color="#0b8ccc" size={17}>Segment override</Chip>
          </div>
          <div style={{ position: "relative", height: 70 }}>
            <span style={{ position: "absolute", fontFamily: FONTS.mono, fontSize: 34, padding: "10px 18px", borderRadius: 12, background: flip ? "#e3f5fd" : "#dcfbe8", color: flip ? "#0b8ccc" : "#0f8a45", transform: `rotateX(${flip ? 0 : 0}deg) scale(${flip ? 1 + 0.15 * (1 - progress(frame, at(v, 0.72), 12)) : 1})` }}>
              {flip ? '"email"' : '"whatsapp"'}
            </span>
          </div>
        </UICard>
      </In>
      <In at={at(v, 0.82)} from="up" style={{ left: 1430, top: 560 }}>
        <Chip color={K.sky} solid size={30}>
          ✉ Email sent instead
        </Chip>
      </In>
      <In at={at(v, 0.86)} from="up" style={{ left: 0, right: 0, top: 760, display: "flex", justifyContent: "center" }}>
        <Chip color={K.green} size={30}>
          ✓ Zero code changes
        </Chip>
      </In>
    </AbsoluteFill>
  );
};

export const Config: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const click1 = at(v, 0.16);
  const typed = at(v, 0.26);
  const save = at(v, 0.4);
  const offer = frame >= save + 6 ? 15 : 10;
  return (
    <AbsoluteFill>
      <Headline text="Change the offer. *No* deploy." at={2} size={76} style={{ top: 70 }} />
      <In at={LEAD} from="left" style={{ left: 120, top: 240 }}>
        <UICard style={{ width: 860, padding: "28px 34px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ fontFamily: FONTS.mono, fontWeight: 600, fontSize: 34 }}>discount_percent</span>
            <Chip color="#e0428a">Remote config</Chip>
            <Chip color={K.cardDim}>Production</Chip>
          </div>
          <div style={{ fontSize: 20, color: K.cardDim, margin: "22px 0 10px" }}>Value</div>
          <div style={{ height: 84, borderRadius: 14, border: `3px solid ${frame >= click1 && frame < save ? K.violet : K.cardLine}`, display: "flex", alignItems: "center", padding: "0 22px", fontFamily: FONTS.mono, fontSize: 44 }}>
            {frame < typed ? "10" : "15"}
            {frame >= click1 && frame < save && <span style={{ width: 3, height: 46, background: K.violet, marginLeft: 4, opacity: Math.floor(frame / 8) % 2 ? 1 : 0 }} />}
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 26 }}>
            <Btn label="Update feature value" pressAt={save} />
          </div>
        </UICard>
      </In>
      <Pointer
        path={[
          { f: LEAD + 4, x: 700, y: 820 },
          { f: click1, x: 420, y: 470 },
          { f: save - 8, x: 780, y: 605 },
          { f: save + 20, x: 800, y: 620 },
        ]}
        clicks={[click1, save]}
      />
      <In at={save + 6} from="up" style={{ left: 120, top: 640 }}>
        <span style={{ display: "inline-flex", gap: 12, alignItems: "center", padding: "16px 24px", borderRadius: 16, background: "#e3f8ee", border: `1px solid ${K.green}`, color: K.green, fontFamily: FONTS.text, fontWeight: 600, fontSize: 28 }}>
          ● Live in production · no deploy
        </span>
      </In>
      {["Deploy", "Pull request", "Code review"].map((t, i) => (
        <In key={t} at={at(v, 0.55 + i * 0.07)} from="up" style={{ left: 120 + i * 300, top: 760 }}>
          <span style={{ fontFamily: FONTS.text, fontWeight: 600, fontSize: 30, color: K.dim, textDecoration: "line-through", textDecorationColor: K.red, textDecorationThickness: 4 }}>✕ {t}</span>
        </In>
      ))}
      <In at={4} from="right" style={{ left: 1180, top: 160 }}>
        <Phone scale={0.92}>
          <WhatsAppChat at={-30} offer={offer} />
        </Phone>
      </In>
      <In at={save + 10} from="zoom" style={{ left: 1560, top: 520 }}>
        <span style={{ display: "inline-block", padding: "12px 22px", borderRadius: 999, background: K.pink, color: "#fff", fontFamily: FONTS.display, fontWeight: 600, fontSize: 44, transform: "rotate(-6deg)" }}>15% off ✨</span>
      </In>
    </AbsoluteFill>
  );
};

export const Kill: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const click = at(v, 0.5);
  const t = 1 - progress(frame, click, 8);
  const rate = Math.round(interpolate(frame, [click, click + 20], [1240, 0], clamp));
  const live = frame < click ? 1240 + Math.round(Math.sin(frame / 5) * 12) : rate;
  return (
    <AbsoluteFill>
      <Headline text="One *kill switch.*" at={2} size={90} style={{ top: 90 }} />
      <In at={LEAD} from="up" style={{ left: 460, top: 300 }}>
        <UICard style={{ width: 1000, padding: "34px 44px", display: "flex", alignItems: "center", gap: 30 }}>
          <Toggle t={t} size={2.4} />
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: FONTS.mono, fontSize: 40, fontWeight: 600 }}>nudges_enabled</div>
            <div style={{ fontSize: 22, color: K.cardDim }}>Kill switch · every abandoned-cart message</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 64, color: live === 0 ? K.red : K.cardInk }}>{live.toLocaleString("en-IN")}</div>
            <div style={{ fontSize: 18, color: K.cardDim }}>messages / hour</div>
          </div>
        </UICard>
      </In>
      <Pointer path={[{ f: LEAD + 6, x: 1100, y: 780 }, { f: click, x: 565, y: 420 }, { f: click + 24, x: 600, y: 470 }]} clicks={[click]} />
      <In at={click + 10} from="zoom" style={{ left: 0, right: 0, top: 600, display: "flex", justifyContent: "center" }}>
        <span style={{ padding: "18px 34px", borderRadius: 18, background: K.red, color: "#fff", fontFamily: FONTS.display, fontWeight: 600, fontSize: 48, boxShadow: "0 20px 50px -12px rgba(255,77,106,.7)" }}>
          All nudges paused · instantly
        </span>
      </In>
    </AbsoluteFill>
  );
};

const RESULTS = [
  { id: "holdout", c: K.sky, rate: 2.2, net: 44.0 },
  { id: "reminder", c: K.violet, rate: 3.5, net: 66.3 },
  { id: "discount", c: K.pink, rate: 4.8, net: 79.8 },
];
const METRICS = ["returned_to_cart", "order_placed", "revenue", "opted_out", "message_cost"];

/** Fades a panel in at `a` and (unless it's the last) out at `b`. */
const usePanel = (a: number, b?: number) => {
  const frame = useCurrentFrame();
  const inP = interpolate(frame, [a, a + 10], [0, 1], clamp);
  const outP = b === undefined ? 1 : interpolate(frame, [b - 6, b + 4], [1, 0], clamp);
  return Math.min(inP, outP);
};

export const Results: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const b1 = at(v, 0.42);
  const b2 = at(v, 0.64);
  const showA = usePanel(0, b1);
  const showB = usePanel(b1, b2);
  const showC = usePanel(b2);
  const bars = b1 + 6;
  const margin = interpolate(frame, [at(v, 0.76), at(v, 0.97)], [15, 50], clamp);
  const zone = margin < 25 ? "reminder" : margin > 36 ? "discount" : "even";
  return (
    <AbsoluteFill>
      <Headline text="Flagsmith Experiments tracks the *money.*" at={2} size={70} style={{ top: 50 }} />

      {/* A · the live experiment in Flagsmith */}
      <div style={{ opacity: showA }}>
        <In at={LEAD - 6} from="up" style={{ left: 210, top: 175 }}>
          <Shot src="shots/experiment.png" w={1500} h={660} title="Flagsmith · Experiments · Cart Nudge" from={{ x: 0, y: 0, s: 0.51 }} to={{ x: 640, y: 250, s: 0.7 }} start={LEAD + 10} dur={Math.round(v * 0.3)} />
        </In>
        <In at={at(v, 0.22)} from="zoom" style={{ left: 0, right: 0, top: 896, display: "flex", justifyContent: "center", gap: 16 }}>
          <Chip color={K.green} size={26}>● Live run · 1,047 shoppers enrolled</Chip>
          <Chip color={K.violet} size={26}>Primary metric: revenue per abandoned cart</Chip>
        </In>
      </div>

      {/* B · net revenue per cart, calibrated simulation */}
      <div style={{ opacity: showB }}>
        <In at={b1} from="up" style={{ left: 380, top: 190 }}>
          <UICard style={{ width: 1160, padding: "26px 32px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontFamily: FONTS.mono, fontWeight: 600, fontSize: 30 }}>cart_nudge</span>
              <span style={{ marginLeft: "auto", fontSize: 20, color: K.cardDim }}>calibrated simulation · after discount and message cost</span>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "16px 0 10px" }}>
              {METRICS.map((m, i) => (
                <Chip key={m} color={i < 3 ? "#16a37a" : "#e23d5c"} size={17} mono>
                  {i < 3 ? "↑" : "guardrail"} {m}
                </Chip>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "170px 1fr 1fr", fontSize: 18, color: K.cardDim, padding: "8px 0" }}>
              <span>Variation</span>
              <span>Order rate</span>
              <span>Net ₹ per abandoned cart</span>
            </div>
            {RESULTS.map((r, i) => {
              const p = progress(frame, bars + i * 6, 26);
              return (
                <div key={r.id} style={{ display: "grid", gridTemplateColumns: "170px 1fr 1fr", alignItems: "center", gap: 18, height: 88, borderTop: `1px solid ${K.cardLine}` }}>
                  <span style={{ fontFamily: FONTS.mono, fontSize: 24, color: r.c, fontWeight: 600 }}>{r.id}</span>
                  <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span style={{ height: 22, borderRadius: 6, width: `${(r.rate / 4.8) * 70 * p}%`, background: r.c }} />
                    <span style={{ fontFamily: FONTS.mono, fontSize: 24 }}>{(r.rate * p).toFixed(1)}%</span>
                  </span>
                  <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span style={{ height: 22, borderRadius: 6, width: `${(r.net / 79.8) * 62 * p}%`, background: r.c, opacity: 0.85 }} />
                    <span style={{ fontFamily: FONTS.mono, fontSize: 24 }}>₹{(r.net * p).toFixed(1)}</span>
                  </span>
                </div>
              );
            })}
          </UICard>
        </In>
        <In at={b1 + 24} from="zoom" style={{ left: 1260, top: 700 }}>
          <span style={{ display: "inline-block", padding: "14px 24px", borderRadius: 16, background: K.lime, color: "#14112b", fontFamily: FONTS.display, fontWeight: 600, fontSize: 44, transform: "rotate(-4deg)", boxShadow: "0 18px 40px -12px rgba(200,245,96,.6)" }}>
            reminder: +51% net vs holdout
          </span>
        </In>
      </div>

      {/* C · live analysis + the margin that decides profit */}
      <div style={{ opacity: showC }}>
        <In at={b2} from="left" style={{ left: 60, top: 180 }}>
          <Shot src="shots/analysis.png" w={1120} h={660} title="Flagsmith · Experiments · Analysis" from={{ x: 690, y: 560, s: 0.56 }} to={{ x: 690, y: 600, s: 0.6 }} start={b2} dur={Math.round(v * 0.36)} />
        </In>
        <In at={b2 + 14} from="up" style={{ left: 1220, top: 590 }}>
          <Glass style={{ width: 640, padding: "22px 30px", borderColor: "rgba(255,95,162,.5)" }}>
            <div style={{ fontSize: 20, color: K.dim }}>Live run in Flagsmith</div>
            <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 34, marginTop: 6 }}>
              discount <span style={{ color: K.green }}>+50.6%</span> revenue vs reminder · <span style={{ color: K.green }}>87%</span> chance to be best
            </div>
          </Glass>
        </In>
        <In at={b2 + 8} from="right" style={{ left: 1220, top: 180 }}>
          <Glass style={{ width: 640, padding: "28px 32px" }}>
            <div style={{ fontSize: 28, fontWeight: 600 }}>But which keeps more profit?</div>
            <div style={{ fontSize: 20, color: K.dim, marginTop: 4 }}>Depends on your gross margin</div>
            <div style={{ position: "relative", height: 70, marginTop: 30 }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 26, height: 18, borderRadius: 9, background: `linear-gradient(90deg, ${K.violet} 0%, ${K.violet} 28.6%, #d9d6e6 28.6%, #d9d6e6 60%, ${K.pink} 60%)` }} />
              <div style={{ position: "absolute", left: `${((margin - 15) / 35) * 100}%`, top: 10, width: 50, height: 50, marginLeft: -25, borderRadius: 25, background: "#fff", boxShadow: "0 6px 18px rgba(0,0,0,.5)" }} />
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONTS.mono, fontSize: 18, color: K.dim }}>
              <span>15%</span>
              <span>break-even 25–36%</span>
              <span>50%</span>
            </div>
            <div style={{ marginTop: 22, fontFamily: FONTS.display, fontWeight: 600, fontSize: 40 }}>
              Margin {Math.round(margin)}% →{" "}
              <span style={{ color: zone === "reminder" ? K.violet : zone === "discount" ? K.pink : K.dim }}>
                {zone === "reminder" ? "reminder wins" : zone === "discount" ? "discount wins" : "too close"}
              </span>
            </div>
            <div style={{ fontSize: 18, color: K.dim, marginTop: 12 }}>Calibrated simulation, five datasets</div>
          </Glass>
        </In>
      </div>
    </AbsoluteFill>
  );
};

export const Cta: React.FC<SceneProps> = ({ v }) => {
  const shoppers = useCount(1200, LEAD, 30);
  const click = at(v, 0.92);
  return (
    <AbsoluteFill>
      <In at={LEAD} from="up" style={{ left: 420, top: 80 }}>
        <Glass style={{ width: 500, padding: "22px 30px", textAlign: "center" }}>
          <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 84 }}>{Math.round(shoppers).toLocaleString("en-IN")}</div>
          <div style={{ fontSize: 24, color: K.dim }}>test shoppers · live runs</div>
        </Glass>
      </In>
      <In at={at(v, 0.15)} from="up" style={{ left: 1000, top: 80 }}>
        <Glass style={{ width: 500, padding: "22px 30px", textAlign: "center" }}>
          <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 84, color: K.green }}>0</div>
          <div style={{ fontSize: 24, color: K.dim }}>errors</div>
        </Glass>
      </In>
      <Headline text="Send less. *Keep more.*" at={at(v, 0.3)} size={130} style={{ top: 330 }} />
      <In at={at(v, 0.55)} from="zoom" style={{ left: 0, right: 0, top: 540, display: "flex", justifyContent: "center", alignItems: "center", gap: 26 }}>
        <SendLessMark size={64} />
        <span style={{ fontFamily: FONTS.display, fontSize: 44, color: K.dim }}>powered by</span>
        <FlagsmithMark size={60} />
      </In>
      <In at={at(v, 0.72)} from="up" style={{ left: 0, right: 0, top: 680, display: "flex", justifyContent: "center" }}>
        <Btn label="github.com/anupama003/sendless  →" pressAt={click} size={34} />
      </In>
      <TickRow at={at(v, 0.8)} step={4} size={22} style={{ top: 830, padding: "0 200px" }} />
      <Pointer path={[{ f: at(v, 0.72), x: 1500, y: 950 }, { f: click, x: 1160, y: 730 }, { f: click + 30, x: 1180, y: 750 }]} clicks={[click]} />
    </AbsoluteFill>
  );
};
