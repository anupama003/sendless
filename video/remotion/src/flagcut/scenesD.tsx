import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FONTS, progress } from "../theme";
import { Face, PersonaKind } from "../story/look";
import { Chip, FlagsmithMark, Headline, In, K, Shot, UICard } from "./kit";
import { LEAD, SceneProps, at } from "./scenesA";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const METRICS = [
  { name: "returned_to_cart", c: K.sky },
  { name: "order_placed", c: K.violet },
  { name: "revenue", c: K.green },
  { name: "opted_out", c: K.red },
  { name: "message_cost", c: K.orange },
];

/** "Every return, order and opt-out flows back into Flagsmith... Experiments shows the winner live." */
export const Track: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const shotAt = at(v, 0.42);
  return (
    <AbsoluteFill>
      <Headline text="Flagsmith keeps the *score.*" at={2} size={78} style={{ top: 64 }} />
      <In at={LEAD - 6} from="left" style={{ left: 90, top: 230 }}>
        <UICard style={{ width: 640, padding: "22px 28px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <FlagsmithMark size={30} color={K.cardInk} />
            <span style={{ fontSize: 22, color: K.cardDim }}>/ Metrics</span>
          </div>
          {METRICS.map((m, i) => {
            const hit = frame >= LEAD + 8 + i * 9;
            const flash = hit ? 1 - progress(frame, LEAD + 8 + i * 9, 18) : 0;
            return (
              <div key={m.name} style={{ display: "flex", alignItems: "center", gap: 14, height: 64, borderTop: `1px solid ${K.cardLine}`, background: `${m.c}${Math.round(flash * 40).toString(16).padStart(2, "0")}`, borderRadius: 8, padding: "0 10px" }}>
                <span style={{ width: 14, height: 14, borderRadius: 7, background: m.c }} />
                <span style={{ fontFamily: FONTS.mono, fontSize: 23, flex: 1 }}>{m.name}</span>
                <span style={{ fontSize: 20, fontWeight: 700, color: hit ? K.green : "#c4c0d6" }}>{hit ? "✓ live" : "…"}</span>
              </div>
            );
          })}
        </UICard>
      </In>
      <In at={shotAt} from="right" style={{ left: 790, top: 220 }}>
        <Shot src="shots/experiment.png" w={1050} h={600} title="Flagsmith · Experiments · Cart Nudge" from={{ x: 0, y: 160, s: 0.5 }} to={{ x: 640, y: 250, s: 0.68 }} start={shotAt} dur={Math.round(v * 0.55)} />
      </In>
      <In at={at(v, 0.8)} from="zoom" style={{ left: 1280, top: 860 }}>
        <Chip color={K.violet} solid size={30}>
          Winner on profit, not clicks
        </Chip>
      </In>
    </AbsoluteFill>
  );
};

/** A revenue line: noisy and flat before SendLess, then climbing. No axis numbers. */
const RevenueChart: React.FC<{ start: number; dur: number; w: number; h: number }> = ({ start, dur, w, h }) => {
  const frame = useCurrentFrame();
  const p = progress(frame, start, dur);
  const N = 40;
  const pts = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    const base = t < 0.4 ? 0.36 + 0.04 * Math.sin(i * 1.9) : 0.36 + Math.pow((t - 0.4) / 0.6, 1.3) * 0.5 + 0.025 * Math.sin(i * 2.3);
    return [t * w, h - base * h] as const;
  });
  const shown = pts.slice(0, Math.max(2, Math.round(p * N)));
  const line = shown.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${shown[shown.length - 1][0].toFixed(1)},${h} L0,${h} Z`;
  const [hx, hy] = shown[shown.length - 1];
  return (
    <svg width={w} height={h} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="rev" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={K.violet} stopOpacity={0.28} />
          <stop offset="1" stopColor={K.violet} stopOpacity={0} />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((g) => (
        <line key={g} x1={0} x2={w} y1={h * g} y2={h * g} stroke={K.cardLine} strokeWidth={2} />
      ))}
      <line x1={w * 0.4} x2={w * 0.4} y1={0} y2={h} stroke={K.pink} strokeWidth={3} strokeDasharray="8 8" opacity={progress(frame, start + dur * 0.38, 10)} />
      <text x={w * 0.4 + 12} y={28} fontFamily="Golos Text" fontWeight={600} fontSize={22} fill={K.pink} opacity={progress(frame, start + dur * 0.38, 10)}>
        SendLess on
      </text>
      <path d={area} fill="url(#rev)" />
      <path d={line} stroke={K.violet} strokeWidth={6} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={hx} cy={hy} r={10} fill={K.violet} stroke="#fff" strokeWidth={4} />
    </svg>
  );
};

const KPI: React.FC<{ label: string; good: string; up: boolean; at: number }> = ({ label, good, up, at: start }) => {
  const frame = useCurrentFrame();
  const p = progress(frame, start, 16);
  return (
    <div style={{ flex: 1, background: "#f7f6fc", borderRadius: 16, padding: "16px 18px", opacity: 0.4 + 0.6 * p }}>
      <div style={{ fontSize: 19, color: K.cardDim }}>{label}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
        <span style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 40, color: K.green, transform: `translateY(${(1 - p) * (up ? 14 : -14)}px)` }}>{up ? "▲" : "▼"}</span>
        <span style={{ fontSize: 22, fontWeight: 700, color: K.green }}>{good}</span>
      </div>
    </div>
  );
};

const Person: React.FC<{ kind: PersonaKind; name: string; note: string; at: number; x: number; y: number }> = ({ kind, name, note, at: start, x, y }) => (
  <In at={start} from="up" style={{ left: x, top: y }}>
    <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "12px 24px 12px 12px", borderRadius: 999, background: "#fff", boxShadow: "0 24px 50px -24px rgba(40,30,110,.45)", border: "1px solid #ebe8f4" }}>
      <span style={{ width: 92, height: 92, borderRadius: 46, overflow: "hidden", background: "#f3f0ff", display: "grid", placeItems: "center" }}>
        <Face kind={kind} mood={1} size={100} />
      </span>
      <span>
        <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 30 }}>{name}</div>
        <div style={{ fontSize: 22, color: K.cardDim }}>{note}</div>
      </span>
    </div>
  </In>
);

/** "Here's what changed. Arjun... Meera..." — the store dashboard climbs; the dashboard says it, not the voice. */
export const After: React.FC<SceneProps> = ({ v }) => (
  <AbsoluteFill>
    <Headline text="Revenue that's *real,* and rising." at={2} size={74} style={{ top: 56 }} />
    <In at={LEAD - 6} from="up" style={{ left: 300, top: 180 }}>
      <UICard style={{ width: 1320, padding: "24px 32px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 30 }}>Footnote · store dashboard</span>
          <Chip color={K.green} size={18}>
            ● live
          </Chip>
          <span style={{ marginLeft: "auto" }}>
            <FlagsmithMark size={26} color={K.cardInk} />
          </span>
        </div>
        <div style={{ display: "flex", gap: 14, margin: "18px 0 20px" }}>
          <KPI label="Net revenue per cart" good="rising" up at={at(v, 0.1)} />
          <KPI label="Messages sent" good="fewer" up={false} at={at(v, 0.2)} />
          <KPI label="Discount given away" good="only where it pays" up={false} at={at(v, 0.6)} />
          <KPI label="Opt-outs" good="down" up={false} at={at(v, 0.3)} />
        </div>
        <RevenueChart start={at(v, 0.05)} dur={Math.round(v * 0.7)} w={1256} h={300} />
      </UICard>
    </In>
    <Person kind="arjun" name="Arjun" note="budgets on what's real" at={at(v, 0.22)} x={170} y={780} />
    <Person kind="meera" name="Meera" note="knows when a discount pays" at={at(v, 0.6)} x={1180} y={780} />
  </AbsoluteFill>
);

const STORES = [
  { e: "👟", n: "Footnote", k: "shoes", x: 150, y: 250 },
  { e: "👗", n: "Threadline", k: "fashion", x: 150, y: 470 },
  { e: "🎧", n: "Voltbox", k: "electronics", x: 150, y: 690 },
  { e: "💄", n: "Glowkit", k: "beauty", x: 1370, y: 250 },
  { e: "🛋️", n: "Nestwell", k: "home", x: 1370, y: 470 },
  { e: "🧺", n: "Basketful", k: "grocery", x: 1370, y: 690 },
];

const Spark: React.FC<{ p: number }> = ({ p }) => {
  const pts = [0.3, 0.32, 0.28, 0.34, 0.45, 0.55, 0.62, 0.78, 0.9].map((y, i, a) => [(i / (a.length - 1)) * 150, 50 - y * 50 * Math.min(1, p * 1.2)]);
  return (
    <svg width={150} height={52}>
      <path d={pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ")} stroke={K.green} strokeWidth={4} fill="none" strokeLinecap="round" />
    </svg>
  );
};

/** "And it's not just Footnote. Any store with a cart..." */
export const Business: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const grow = progress(frame, at(v, 0.55), Math.round(v * 0.4));
  return (
    <AbsoluteFill>
      <Headline text="Every store with a *cart.*" at={2} size={84} style={{ top: 64 }} />
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        {STORES.map((s, i) => {
          const d = progress(frame, at(v, 0.2) + i * 4, 18);
          const sx = s.x < 960 ? s.x + 400 : s.x;
          const sy = s.y + 60;
          return <line key={s.n} x1={960} y1={560} x2={960 + (sx - 960) * d} y2={560 + (sy - 560) * d} stroke={K.violet} strokeWidth={3} strokeDasharray="6 8" opacity={0.6} />;
        })}
      </svg>
      <In at={LEAD} from="zoom" style={{ left: 960 - 130, top: 560 - 130 }}>
        <div style={{ width: 260, height: 260, borderRadius: 130, background: "#fff", display: "grid", placeItems: "center", boxShadow: `0 0 0 ${14 + 6 * Math.sin(frame / 8)}px rgba(123,92,255,.12), 0 40px 80px -30px rgba(40,30,110,.5)` }}>
          <div style={{ display: "grid", justifyItems: "center", gap: 6 }}>
            <FlagsmithMark size={44} color={K.cardInk} />
            <span style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 26, color: K.cardInk }}>+ SendLess</span>
          </div>
        </div>
      </In>
      {STORES.map((s, i) => (
        <In key={s.n} at={at(v, 0.12) + i * 5} from={s.x < 960 ? "left" : "right"} style={{ left: s.x, top: s.y }}>
          <UICard style={{ width: 400, padding: "16px 20px", display: "flex", alignItems: "center", gap: 14 }}>
            <span style={{ fontSize: 44 }}>{s.e}</span>
            <span style={{ flex: 1 }}>
              <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 26 }}>{s.n}</div>
              <div style={{ fontSize: 18, color: K.cardDim }}>{s.k}</div>
            </span>
            <span style={{ display: "grid", justifyItems: "end" }}>
              <Spark p={grow} />
              <span style={{ fontSize: 17, fontWeight: 700, color: K.green, opacity: grow }}>▲ revenue</span>
            </span>
          </UICard>
        </In>
      ))}
      <In at={at(v, 0.75)} from="up" style={{ left: 0, right: 0, top: 900, display: "flex", justifyContent: "center", gap: 16 }}>
        <Chip color={K.violet} size={30}>
          Fewer messages
        </Chip>
        <Chip color={K.green} size={30}>
          More revenue
        </Chip>
        <span style={{ opacity: interpolate(frame, [at(v, 0.85), at(v, 0.9)], [0, 1], clamp) }}>
          <Chip color={K.pink} size={30}>
            Happier shoppers
          </Chip>
        </span>
      </In>
    </AbsoluteFill>
  );
};

/** Live Flagsmith experiment, cart_nudge: exposures and revenue sums per variation (public/shots/analysis.png). */
const ARMS_LIVE = [
  { id: "No message", sub: "holdout", n: 371, sum: 24127, c: K.sky },
  { id: "Reminder", sub: "control", n: 353, sum: 45400, c: K.violet },
  { id: "Discount", sub: "10% off", n: 323, sum: 62575, c: K.pink },
];

/** "So we put it to the test..." — the experiment result as the breakthrough moment. */
export const Result: React.FC<SceneProps> = ({ v }) => {
  const frame = useCurrentFrame();
  const shoppers = Math.round(interpolate(frame, [at(v, 0.08), at(v, 0.3)], [0, 1047], clamp));
  const maxPer = 62575 / 323;
  const barAt = [at(v, 0.38), at(v, 0.55), at(v, 0.68)];
  return (
    <AbsoluteFill>
      <Headline text="So we put it to the *test.*" at={2} size={78} style={{ top: 56 }} />
      <In at={LEAD} from="left" style={{ left: 110, top: 190 }}>
        <UICard style={{ width: 1060, padding: "26px 34px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 30 }}>Revenue per abandoned cart</span>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-around", height: 470, marginTop: 10, borderBottom: `2px solid ${K.cardLine}` }}>
            {ARMS_LIVE.map((a, i) => {
              const per = a.sum / a.n;
              const p = progress(frame, barAt[i], 26);
              return (
                <div key={a.id} style={{ display: "grid", justifyItems: "center", gap: 10, width: 240 }}>
                  <span style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 46, opacity: p }}>₹{Math.round(per * p)}</span>
                  <div style={{ width: 170, height: (per / maxPer) * 340 * p, borderRadius: "16px 16px 0 0", background: a.c }} />
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", justifyContent: "space-around", marginTop: 14 }}>
            {ARMS_LIVE.map((a) => (
              <div key={a.id} style={{ width: 240, textAlign: "center" }}>
                <div style={{ fontSize: 26, fontWeight: 700 }}>{a.id}</div>
                <div style={{ fontSize: 19, color: K.cardDim }}>
                  {a.sub} · {a.n} shoppers
                </div>
              </div>
            ))}
          </div>
        </UICard>
      </In>
      <In at={barAt[1] + 20} from="zoom" style={{ left: 520, top: 330 }}>
        <Chip color={K.green} solid size={30}>
          2× vs no message
        </Chip>
      </In>
      <In at={barAt[2] + 20} from="zoom" style={{ left: 860, top: 230 }}>
        <Chip color={K.pink} solid size={30}>
          +50.6% revenue
        </Chip>
      </In>
      <In at={at(v, 0.08)} from="right" style={{ left: 1230, top: 190 }}>
        <UICard style={{ width: 580, padding: "26px 32px" }}>
          <div style={{ fontSize: 22, color: K.cardDim }}>Live Flagsmith experiment</div>
          <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 96, letterSpacing: "-0.04em" }}>{shoppers.toLocaleString("en-IN")}</div>
          <div style={{ fontSize: 26, fontWeight: 600 }}>shoppers in our live demo</div>
        </UICard>
      </In>
      <In at={at(v, 0.8)} from="right" style={{ left: 1230, top: 470 }}>
        <UICard style={{ width: 580, padding: "26px 32px", border: `3px solid ${K.green}` }}>
          <div style={{ fontSize: 22, color: K.cardDim }}>Scored live by Flagsmith</div>
          <div style={{ display: "flex", gap: 30, marginTop: 8 }}>
            <span>
              <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 60, color: K.green }}>87%</div>
              <div style={{ fontSize: 20, color: K.cardDim }}>chance to be best</div>
            </span>
            <span>
              <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 60, color: K.green }}>+50.6%</div>
              <div style={{ fontSize: 20, color: K.cardDim }}>lift vs reminder</div>
            </span>
          </div>
        </UICard>
      </In>
    </AbsoluteFill>
  );
};
