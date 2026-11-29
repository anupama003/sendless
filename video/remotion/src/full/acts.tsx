import React from "react";
import { AbsoluteFill, Img, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Connect, Decide } from "../scenes/ConnectDecide";
import { ProofStack } from "../scenes/ProofStack";
import { RaceSplit } from "../scenes/RaceSplit";
import { FONTS, progress, settle } from "../theme";
import { Check } from "../ui";
import { CountUp, Flash, FloatingIcons, Gauge, Headline, Pill, POP, PopBg, PopCard, words } from "./pop";
import { ACT_FRAMES, cue } from "./timeline";

const photo = (id: string, w = 600) => `https://images.unsplash.com/photo-${id}?w=${w}&h=${Math.round(w * 1.25)}&fit=crop&crop=entropy&auto=format&q=72`;
const SHOES = {
  court: "1603808033192-082d6919d3e1",
  loafer: "1616406432452-07bc5938759d",
  brogue: "1560343090-f0409e92791a",
};

/** A beat between two cues of the same act; frames inside are relative to the beat. */
const Beat: React.FC<{ from: number; to: number; children: React.ReactNode }> = ({ from, to, children }) => (
  <Sequence from={from} durationInFrames={Math.max(1, to - from)}>
    {children}
  </Sequence>
);

const Center: React.FC<{ children: React.ReactNode; gap?: number; style?: React.CSSProperties }> = ({ children, gap = 28, style }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap, padding: 120, ...style }}>{children}</AbsoluteFill>
);

/* ----------------------------------------------------------------- Act 1 */

const Phone: React.FC<{ muted?: boolean; children: React.ReactNode; scale?: number }> = ({ muted = false, children, scale = 1 }) => (
  <div
    style={{
      width: 380 * scale,
      height: 760 * scale,
      borderRadius: 56 * scale,
      padding: 12 * scale,
      background: "#0f0f12",
      boxShadow: muted ? "0 40px 80px -30px rgba(0,0,0,.35)" : "0 50px 100px -30px rgba(109,76,255,.55)",
    }}
  >
    <div style={{ width: "100%", height: "100%", borderRadius: 46 * scale, overflow: "hidden", background: muted ? "#2a2c31" : "#0b0e0d", position: "relative" }}>{children}</div>
  </div>
);

const Notification: React.FC<{ start: number; text: string; muted?: boolean }> = ({ start, text, muted = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = settle(frame, fps, start);
  return (
    <div
      style={{
        position: "absolute",
        left: 14,
        right: 14,
        top: 300,
        padding: "14px 16px",
        borderRadius: 22,
        background: muted ? "rgba(255,255,255,.78)" : "rgba(255,255,255,.92)",
        fontFamily: FONTS.text,
        color: "#111",
        opacity: s,
        transform: `translateY(${(1 - s) * -80}px)`,
        boxShadow: "0 10px 30px rgba(0,0,0,.25)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, color: "#555" }}>
        <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ width: 22, height: 22, borderRadius: 6, background: muted ? "#9aa0a6" : "#25d366" }} /> WHATSAPP
        </span>
        <span>now</span>
      </div>
      <div style={{ fontWeight: 600, fontSize: 17, marginTop: 6 }}>Footnote</div>
      <div style={{ fontSize: 16, marginTop: 2, lineHeight: 1.35 }}>{text}</div>
    </div>
  );
};

const DashboardCard: React.FC<{ start: number }> = ({ start }) => (
  <PopCard start={start} style={{ width: 860, padding: 40 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontSize: 22, color: POP.ink2 }}>Messaging dashboard · abandoned-cart flow</span>
      <span style={{ fontSize: 16, padding: "6px 12px", borderRadius: 8, background: "#eef0f4", color: POP.ink2 }}>calibrated simulation</span>
    </div>
    <div style={{ fontSize: 26, color: POP.ink2, marginTop: 28 }}>Recovered revenue, a year</div>
    <div style={{ fontSize: 120, fontWeight: 600, letterSpacing: "-0.04em", fontFamily: FONTS.display, lineHeight: 1.05 }}>
      <CountUp to={8.01} decimals={2} start={start + 8} prefix="₹" style={{ fontFamily: FONTS.display }} /> crore
    </div>
    <div style={{ display: "flex", gap: 10, alignItems: "flex-end", height: 120, marginTop: 24 }}>
      {[30, 42, 38, 55, 61, 58, 72, 80].map((h, i) => {
        const p = progress(useCurrentFrame(), start + 12 + i * 3, 16);
        return <div key={i} style={{ flex: 1, height: `${h * p}%`, borderRadius: 8, background: i === 7 ? "#7a7f87" : "#d4d7dc" }} />;
      })}
    </div>
  </PopCard>
);

const SplitBar: React.FC<{ start: number; tagsAt: number }> = ({ start, tagsAt }) => {
  const frame = useCurrentFrame();
  const split = progress(frame, start + 6, 30);
  const real = 2.67 / 8.01;
  return (
    <Center gap={36}>
      <Headline words={words("Attributed ≠ caused.")} start={start} size={84} />
      <div style={{ width: 1400, height: 150, display: "flex", gap: 14 * split, fontFamily: FONTS.text }}>
        <div style={{ flex: real, borderRadius: 24, background: "#5b6068", color: "#fff", padding: 26, transform: `translateX(${-split * 20}px)` }}>
          <div style={{ fontSize: 46, fontWeight: 600, fontFamily: FONTS.mono }}>₹2.67 cr</div>
          <div style={{ fontSize: 20, opacity: 0.85 }}>really added</div>
        </div>
        <div
          style={{
            flex: 1 - real,
            borderRadius: 24,
            background: "repeating-linear-gradient(135deg,#cfd2d7 0 18px,#c3c6cc 18px 36px)",
            color: POP.greyInk,
            padding: 26,
            position: "relative",
            opacity: 0.4 + split * 0.6,
          }}
        >
          <div style={{ fontSize: 46, fontWeight: 600, fontFamily: FONTS.mono }}>₹5.34 cr</div>
          <div style={{ fontSize: 20 }}>would have come back anyway</div>
          {[0, 1, 2, 3, 4].map((i) => {
            const s = settle(frame, 30, tagsAt + i * 4);
            return (
              <span
                key={i}
                style={{
                  position: "absolute",
                  right: 40 + i * 130,
                  top: -30 + s * 60,
                  opacity: s,
                  transform: `rotate(${-12 + i * 6}deg)`,
                  padding: "8px 14px",
                  borderRadius: 10,
                  background: "#8d9199",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: 26,
                  fontFamily: FONTS.mono,
                }}
              >
                −10%
              </span>
            );
          })}
        </div>
      </div>
      <div style={{ fontSize: 20, color: POP.ink2, fontFamily: FONTS.text }}>calibrated simulation · 100,000 abandoned carts a month</div>
    </Center>
  );
};

const Friction: React.FC<{ holdoutAt: number }> = ({ holdoutAt }) => {
  const items = [
    { text: "DISCOUNT = 10  →  edit code", x: 260, y: 230, at: 0 },
    { text: "Pull request · waiting for review…", x: 980, y: 300, at: 10 },
    { text: "“can we try 15%?”", x: 360, y: 560, at: 20 },
    { text: "Deploy ⟳", x: 1120, y: 620, at: 30 },
  ];
  return (
    <AbsoluteFill>
      {items.map((it) => (
        <div key={it.text} style={{ position: "absolute", left: it.x, top: it.y }}>
          <PopCard start={it.at} style={{ padding: "22px 30px", fontSize: 30, fontFamily: it.text.startsWith("DISC") ? FONTS.mono : FONTS.text }} tilt={it.at % 20 ? -3 : 3}>
            {it.text}
          </PopCard>
        </div>
      ))}
      <div style={{ position: "absolute", left: 640, top: 800 }}>
        <PopCard start={holdoutAt} style={{ padding: "24px 34px", fontSize: 30 }}>
          Built-in holdouts need <b style={{ fontFamily: FONTS.mono }}>400,000+</b> profiles <span style={{ fontSize: 18, color: POP.ink2 }}>· Klaviyo</span>
        </PopCard>
      </div>
    </AbsoluteFill>
  );
};

const NodeCard: React.FC<{ start: number; color: string; title: string; sub: string; img?: string }> = ({ start, color, title, sub, img }) => (
  <PopCard start={start} style={{ width: 360, padding: 22, display: "flex", gap: 18, alignItems: "center" }}>
    {img ? (
      <Img src={img} style={{ width: 72, height: 72, borderRadius: 18, objectFit: "cover" }} />
    ) : (
      <span style={{ width: 72, height: 72, borderRadius: 18, background: color, boxShadow: `0 14px 30px -10px ${color}` }} />
    )}
    <span>
      <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 34, letterSpacing: "-0.03em" }}>{title}</div>
      <div style={{ fontSize: 20, color: POP.ink2 }}>{sub}</div>
    </span>
  </PopCard>
);

const Curve: React.FC<{ d: string; start: number; color?: string; width?: number }> = ({ d, start, color = POP.violet, width = 4 }) => {
  const frame = useCurrentFrame();
  const p = progress(frame, start, 24);
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - p} />;
};

const EcosystemMap: React.FC = () => (
  <AbsoluteFill>
    <div style={{ position: "absolute", top: 110, width: "100%" }}>
      <Headline words={words("Footnote, running *SendLess* on _Flagsmith._")} size={76} />
    </div>
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <Curve d="M 500 560 C 700 560, 700 420, 900 420" start={14} />
      <Curve d="M 1260 420 C 1460 420, 1460 560, 1560 560" start={22} color={POP.pink} />
      <Curve d="M 1560 680 C 1400 900, 600 900, 420 680" start={34} color={POP.mint} width={3} />
    </svg>
    <div style={{ position: "absolute", left: 140, top: 500 }}>
      <NodeCard start={4} color={POP.crimson} title="Footnote" sub="the demo shoe shop" img={photo(SHOES.court, 200)} />
    </div>
    <div style={{ position: "absolute", left: 900, top: 360 }}>
      <NodeCard start={12} color={POP.violet} title="Flagsmith" sub="decides & measures" />
    </div>
    <div style={{ position: "absolute", left: 1420, top: 500 }}>
      <NodeCard start={20} color={POP.pink} title="SendLess" sub="sends & scores" />
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 880, display: "flex", justifyContent: "center", opacity: progress(useCurrentFrame(), 40, 16) }}>
      <Pill color={POP.mint} size={22}>every return, order and opt-out flows back</Pill>
    </div>
  </AbsoluteFill>
);

const Arms: React.FC = () => {
  const arms = [
    { name: "holdout", sub: "nothing", color: POP.sky, y: 250 },
    { name: "reminder", sub: "“you left something”", color: POP.violet, y: 470 },
    { name: "discount", sub: "reminder + 10% off", color: POP.pink, y: 690 },
  ];
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {arms.map((a, i) => (
          <Curve key={a.name} d={`M 700 540 C 900 540, 900 ${a.y + 60}, 1100 ${a.y + 60}`} start={10 + i * 5} color={a.color} />
        ))}
      </svg>
      <div style={{ position: "absolute", left: 300, top: 360 }}>
        <PopCard start={0} style={{ width: 400, padding: 18 }}>
          <Img src={photo(SHOES.court, 500)} style={{ width: "100%", height: 260, objectFit: "cover", borderRadius: 14 }} />
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontSize: 24 }}>
            <b>Abandoned bag</b>
            <span style={{ fontFamily: FONTS.mono }}>₹3,490</span>
          </div>
        </PopCard>
      </div>
      {arms.map((a, i) => (
        <div key={a.name} style={{ position: "absolute", left: 1100, top: a.y }}>
          <PopCard start={14 + i * 6} style={{ width: 520, padding: "24px 28px", display: "flex", alignItems: "center", gap: 18 }}>
            <span style={{ width: 22, height: 22, borderRadius: "50%", background: a.color, boxShadow: `0 0 20px ${a.color}` }} />
            <span style={{ fontFamily: FONTS.mono, fontSize: 30 }}>{a.name}</span>
            <span style={{ fontSize: 22, color: POP.ink2, marginLeft: "auto" }}>{a.sub}</span>
          </PopCard>
        </div>
      ))}
      <div style={{ position: "absolute", left: 0, right: 0, top: 900 }}>
        <Headline words={words("Keep whichever earns the most _money._")} start={40} size={58} />
      </div>
    </AbsoluteFill>
  );
};

export const Act1: React.FC = () => {
  const c = (i: number) => cue(0, i);
  const end = ACT_FRAMES[0];
  return (
    <AbsoluteFill>
      <Beat from={0} to={c(1)}>
        <PopBg mood="grey" seed="a1">
          <FloatingIcons muted seed="a1i" count={8} />
          <Center>
            <Phone muted>
              <div style={{ position: "absolute", top: 160, width: "100%", textAlign: "center", color: "#fff", fontFamily: FONTS.display, fontSize: 76, fontWeight: 500 }}>9:41</div>
              <Notification start={12} muted text="You left something in your bag. Here's 10% off." />
            </Phone>
          </Center>
        </PopBg>
      </Beat>
      <Beat from={c(1)} to={c(2)}>
        <PopBg mood="grey" seed="a1b">
          <Center gap={10}>
            <Gauge value={0.7022} start={4} size={760} dark={false} display="70%" label="of online carts are abandoned · Baymard, 50 studies" />
          </Center>
        </PopBg>
      </Beat>
      <Beat from={c(2)} to={c(3)}>
        <PopBg mood="grey" seed="a1c">
          <Center>
            <DashboardCard start={2} />
          </Center>
        </PopBg>
      </Beat>
      <Beat from={c(3)} to={c(5)}>
        <PopBg mood="grey" seed="a1d">
          <SplitBar start={0} tagsAt={c(4) - c(3)} />
        </PopBg>
      </Beat>
      <Beat from={c(5)} to={c(7)}>
        <PopBg mood="grey" seed="a1e">
          <Friction holdoutAt={c(6) - c(5)} />
        </PopBg>
      </Beat>
      <Beat from={c(7)} to={c(8)}>
        <PopBg mood="grey" seed="a1f">
          <Center>
            <Headline words={words("So teams guess. The guess ships.")} size={110} color={POP.greyInk} />
          </Center>
        </PopBg>
      </Beat>
      <Beat from={c(8)} to={c(9)}>
        <PopBg mood="night" seed="a1g">
          <FloatingIcons seed="a1gi" count={12} start={2} />
          <Center>
            <Headline words={words("What if every bag ran a *fair* *test,*")} start={4} size={104} color="#fff" />
            <Headline words={words("_all_ _by_ _itself?_")} start={16} size={120} color="#fff" />
          </Center>
          <Flash at={0} />
        </PopBg>
      </Beat>
      <Beat from={c(9)} to={c(10)}>
        <PopBg mood="light" seed="a1h">
          <EcosystemMap />
        </PopBg>
      </Beat>
      <Beat from={c(10)} to={end}>
        <PopBg mood="light" seed="a1j">
          <Arms />
        </PopBg>
      </Beat>
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- Act 2 */

const MATRIX = [
  { what: "The offer", old: "a code change + deploy", now: "a Flagsmith value" },
  { what: "The lift", old: "attributed revenue", now: "measured vs a holdout" },
  { what: "Stop everything", old: "a hotfix", now: "one kill switch" },
  { what: "The winner", old: "gut feel", now: "a rule set before shopper one" },
];

const Matrix: React.FC<{ rowsAt: number[] }> = ({ rowsAt }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ padding: "0 180px", fontFamily: FONTS.text, color: "#fff", justifyContent: "center" }}>
      <Headline words={words("Same goal, different _math._")} size={92} color="#fff" align="left" />
      <div style={{ marginTop: 60, display: "grid", gap: 18 }}>
        {MATRIX.map((row, i) => {
          const p = progress(frame, rowsAt[i], 18);
          return (
            <div
              key={row.what}
              style={{
                display: "grid",
                gridTemplateColumns: "300px 1fr 1fr",
                alignItems: "center",
                gap: 24,
                padding: "22px 28px",
                borderRadius: 20,
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                opacity: p,
                transform: `translateX(${(1 - p) * -60}px)`,
              }}
            >
              <span style={{ fontSize: 30, fontWeight: 600 }}>{row.what}</span>
              <span style={{ fontSize: 28, opacity: 0.45, textDecoration: p > 0.9 ? "line-through" : "none" }}>{row.old}</span>
              <span
                style={{
                  justifySelf: "start",
                  fontSize: 28,
                  fontWeight: 600,
                  padding: "10px 18px",
                  borderRadius: 14,
                  background: "linear-gradient(90deg,#6d4cff,#c084fc,#ff5fa2)",
                  transform: `scale(${0.9 + 0.1 * p})`,
                }}
              >
                {row.now}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const RACE_BRIEF_CHANGE = 330;

export const Act2: React.FC = () => {
  const c = (i: number) => cue(1, i);
  const end = ACT_FRAMES[1];
  const raceStart = Math.max(c(1), c(3) - RACE_BRIEF_CHANGE);
  return (
    <AbsoluteFill>
      <Beat from={0} to={raceStart}>
        <PopBg mood="light" seed="a2">
          <FloatingIcons seed="a2i" count={8} />
          <Center>
            <Headline words={words("Same goal.")} size={120} />
            <Headline words={words("*Different* workflow.")} start={8} size={120} />
          </Center>
        </PopBg>
      </Beat>
      <Beat from={raceStart} to={c(7)}>
        <PopBg mood="light" seed="a2b">
          <RaceSplit transparent />
        </PopBg>
      </Beat>
      <Beat from={c(7)} to={end}>
        <PopBg mood="night" seed="a2c">
          <Matrix rowsAt={[c(8), c(9), c(10), c(11)].map((x) => x - c(7))} />
        </PopBg>
      </Beat>
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- Act 3 */

const FLAGS = [
  { name: "nudges_enabled", hint: "kill switch", value: "on", color: POP.mint },
  { name: "discount_percent", hint: "the offer", value: "10%", color: POP.pink },
  { name: "message_cost_whatsapp", hint: "₹ per WhatsApp", value: "0.8631", color: POP.orange },
  { name: "nudge_channel", hint: "WhatsApp or email", value: "whatsapp", color: POP.sky },
];

const FlagsBoard: React.FC = () => (
  <AbsoluteFill style={{ padding: "0 180px", justifyContent: "center" }}>
    <Headline words={words("Four *flags* run the whole thing.")} size={96} align="left" />
    <div style={{ marginTop: 70, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 34 }}>
      {FLAGS.map((f, i) => (
        <PopCard key={f.name} start={10 + i * 8} tilt={i % 2 ? 1.5 : -1.5} style={{ padding: 42, display: "flex", alignItems: "center", gap: 26 }}>
          <span style={{ width: 64, height: 64, borderRadius: 18, background: f.color, boxShadow: `0 16px 30px -12px ${f.color}` }} />
          <span style={{ flex: 1 }}>
            <div style={{ fontFamily: FONTS.mono, fontSize: 36 }}>{f.name}</div>
            <div style={{ fontSize: 26, color: POP.ink2 }}>{f.hint}</div>
          </span>
          <span style={{ fontFamily: FONTS.mono, fontSize: 32, padding: "8px 16px", borderRadius: 12, background: `${f.color}22`, color: POP.ink }}>{f.value}</span>
        </PopCard>
      ))}
    </div>
  </AbsoluteFill>
);

const Segment: React.FC = () => (
  <Center gap={44}>
    <Headline words={words("Consent decides the _channel._")} size={88} />
    <PopCard start={8} style={{ padding: "34px 44px", fontFamily: FONTS.mono, fontSize: 36, display: "flex", gap: 22, alignItems: "center" }}>
      <span style={{ color: POP.violet }}>IF</span> whatsapp_opt_in = false <span style={{ color: POP.pink }}>→</span> nudge_channel = email
    </PopCard>
    <div style={{ display: "flex", gap: 30 }}>
      <PopCard start={20} style={{ padding: "22px 30px", fontSize: 30 }}>
        <Pill color={POP.mint} size={24}>opted in</Pill> &nbsp;→ WhatsApp
      </PopCard>
      <PopCard start={26} style={{ padding: "22px 30px", fontSize: 30 }}>
        <Pill color={POP.sky} size={24}>no consent</Pill> &nbsp;→ email
      </PopCard>
    </div>
  </Center>
);

const Lanes: React.FC = () => {
  const frame = useCurrentFrame();
  const lanes = [
    { name: "holdout", color: POP.sky, y: 330 },
    { name: "reminder", color: POP.violet, y: 520 },
    { name: "discount", color: POP.pink, y: 710 },
  ];
  const metrics = ["returned_to_cart", "order_placed", "revenue", "opted_out", "message_cost"];
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 100, width: "100%" }}>
        <Headline words={words("Three *arms.* Five metrics.")} size={84} color="#fff" />
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {lanes.map((l, i) => (
          <Curve key={l.name} d={`M 200 520 C 600 520, 700 ${l.y}, 1100 ${l.y}`} start={4 + i * 4} color={l.color} width={3} />
        ))}
        {Array.from({ length: 36 }, (_, k) => {
          const lane = lanes[k % 3];
          const t = ((frame - 10 - k * 6) % 90) / 90;
          if (frame < 10 + k * 6 || t < 0) return null;
          const x = 200 + t * 900;
          const yy = 520 + (lane.y - 520) * Math.min(1, Math.max(0, (t - 0.35) / 0.5));
          return <circle key={k} cx={x} cy={yy} r={9} fill={lane.color} opacity={0.9} />;
        })}
      </svg>
      {lanes.map((l, i) => (
        <div key={l.name} style={{ position: "absolute", left: 1130, top: l.y - 34 }}>
          <PopCard glass start={10 + i * 5} style={{ padding: "14px 24px", fontFamily: FONTS.mono, fontSize: 28, display: "flex", gap: 16, alignItems: "center" }}>
            <span style={{ width: 16, height: 16, borderRadius: "50%", background: l.color }} /> {l.name} <span style={{ opacity: 0.6 }}>⅓</span>
          </PopCard>
        </div>
      ))}
      <div style={{ position: "absolute", bottom: 90, width: "100%", display: "flex", justifyContent: "center", gap: 14 }}>
        {metrics.map((m, i) => (
          <span key={m} style={{ opacity: progress(frame, 40 + i * 6, 12), transform: `translateY(${(1 - progress(frame, 40 + i * 6, 12)) * 20}px)` }}>
            <Pill color={[POP.mint, POP.sky, POP.lemon, POP.pink, POP.orange][i]} dark size={22}>
              {m}
            </Pill>
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Runs: React.FC<{ zeroAt: number }> = ({ zeroAt }) => {
  const frame = useCurrentFrame();
  return (
    <Center gap={50}>
      <div style={{ display: "flex", gap: 60, alignItems: "center" }}>
        <Gauge value={0.9} start={4} size={560} display={<CountUp to={900} start={4} duration={36} style={{ fontFamily: FONTS.display }} />} label="calibrated shoppers · live experiment" />
        <Gauge value={0.3} start={20} size={560} display={<CountUp to={300} start={20} duration={36} style={{ fontFamily: FONTS.display }} />} label="crowd via the public link" />
      </div>
      <div style={{ opacity: progress(frame, zeroAt, 12), transform: `scale(${0.8 + 0.2 * progress(frame, zeroAt, 12)})` }}>
        <Pill color={POP.mint} dark size={44}>0 errors</Pill>
      </div>
      <div style={{ color: "rgba(255,255,255,.6)", fontFamily: FONTS.text, fontSize: 20 }}>simulated traffic, through the real app and Flagsmith</div>
    </Center>
  );
};

const Deliver: React.FC<{ loopAt: number }> = ({ loopAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bubble = settle(frame, fps, 30);
  const tap = progress(frame, 70, 14);
  const done = settle(frame, fps, 90);
  const events = ["returned_to_cart", "order_placed", "revenue ₹4,491"];
  const loop = progress(frame, loopAt, 40);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 300, top: 150 }}>
        <Phone>
          <div style={{ padding: "60px 18px", fontFamily: FONTS.text, color: "#eef2f1", display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ fontWeight: 600, fontSize: 20 }}>Footnote ✓</div>
            {frame < 30 && (
              <div style={{ alignSelf: "flex-start", padding: "12px 16px", borderRadius: 16, background: "#191e1c", display: "flex", gap: 6 }}>
                {[0, 1, 2].map((d) => (
                  <span key={d} style={{ width: 8, height: 8, borderRadius: "50%", background: "#7f8683", opacity: 0.4 + 0.6 * Math.abs(Math.sin((frame + d * 5) / 6)) }} />
                ))}
              </div>
            )}
            <div style={{ alignSelf: "flex-start", width: "92%", borderRadius: "4px 18px 18px 18px", background: "#191e1c", overflow: "hidden", opacity: bubble, transform: `scale(${0.92 + bubble * 0.08})`, transformOrigin: "top left" }}>
              <div style={{ padding: "12px 14px", fontSize: 17, lineHeight: 1.4 }}>You left something in your bag. Here's 10% off if you finish today.</div>
              <div style={{ display: "flex", gap: 10, alignItems: "center", margin: "0 10px 10px", padding: 8, borderRadius: 10, background: "#111514" }}>
                <Img src={photo(SHOES.loafer, 160)} style={{ width: 46, height: 56, borderRadius: 6, objectFit: "cover" }} />
                <span style={{ fontSize: 15 }}>
                  Horsebit loafer<br />
                  <span style={{ fontFamily: FONTS.mono, opacity: 0.7 }}>₹4,990</span>
                </span>
              </div>
              <div style={{ textAlign: "center", padding: 12, borderTop: "1px solid #242a28", fontWeight: 600, background: tap > 0 && tap < 1 ? "#242a28" : "transparent" }}>Open my bag →</div>
            </div>
            {frame >= 90 && (
              <div style={{ alignSelf: "center", marginTop: 40, display: "grid", justifyItems: "center", gap: 10, opacity: done, transform: `scale(${0.8 + 0.2 * done})` }}>
                <span style={{ width: 70, height: 70, borderRadius: "50%", background: POP.mint, display: "grid", placeItems: "center" }}>
                  <Check size={40} color="#0b0e0d" />
                </span>
                <span style={{ fontSize: 22, fontWeight: 600 }}>Order placed · ₹4,491</span>
              </div>
            )}
          </div>
        </Phone>
      </div>
      <div style={{ position: "absolute", left: 1330, top: 380 }}>
        <PopCard glass start={6} style={{ padding: "26px 34px", display: "flex", gap: 18, alignItems: "center" }}>
          <span style={{ width: 58, height: 58, borderRadius: 16, background: POP.violet }} />
          <span style={{ fontFamily: FONTS.display, fontSize: 40, fontWeight: 600 }}>Flagsmith</span>
        </PopCard>
      </div>
      {events.map((e, i) => {
        const t = progress(frame, 100 + i * 12, 30);
        return (
          <div key={e} style={{ position: "absolute", left: 700 + t * 600, top: 600 + i * 60 - t * 160, opacity: t > 0 && t < 1 ? 1 : 0 }}>
            <Pill color={[POP.mint, POP.sky, POP.lemon][i]} dark size={22}>{e}</Pill>
          </div>
        );
      })}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <ellipse cx={960} cy={540} rx={780} ry={420} fill="none" stroke="url(#loopg)" strokeWidth={4} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - loop} />
        <defs>
          <linearGradient id="loopg" x1="0" x2="1">
            <stop offset="0" stopColor={POP.violet} />
            <stop offset="1" stopColor={POP.pink} />
          </linearGradient>
        </defs>
      </svg>
      <div style={{ position: "absolute", bottom: 70, width: "100%", opacity: loop }}>
        <Headline words={words("The loop closes _on_ _its_ _own._")} start={loopAt} size={56} color="#fff" />
      </div>
      <div style={{ position: "absolute", left: 300, bottom: 40, color: "rgba(255,255,255,.55)", fontSize: 18, fontFamily: FONTS.text }}>demo inbox stands in for WhatsApp</div>
    </AbsoluteFill>
  );
};

export const Act3: React.FC = () => {
  const c = (i: number) => cue(2, i);
  const end = ACT_FRAMES[2];
  return (
    <AbsoluteFill>
      <Beat from={0} to={c(3)}>
        <PopBg mood="light" seed="a3">
          <Connect transparent />
        </PopBg>
      </Beat>
      <Beat from={c(3)} to={c(4)}>
        <PopBg mood="light" seed="a3b">
          <FlagsBoard />
        </PopBg>
      </Beat>
      <Beat from={c(4)} to={c(5)}>
        <PopBg mood="light" seed="a3c">
          <Segment />
        </PopBg>
      </Beat>
      <Beat from={c(5)} to={c(6)}>
        <PopBg mood="night" seed="a3d">
          <Lanes />
        </PopBg>
      </Beat>
      <Beat from={c(6)} to={c(8)}>
        <PopBg mood="night" seed="a3e">
          <Runs zeroAt={c(7) - c(6)} />
        </PopBg>
      </Beat>
      <Beat from={c(8)} to={c(11)}>
        <PopBg mood="light" seed="a3f">
          <Decide transparent />
        </PopBg>
      </Beat>
      <Beat from={c(11)} to={end}>
        <PopBg mood="night" seed="a3g">
          <Deliver loopAt={c(12) - c(11)} />
        </PopBg>
      </Beat>
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- Act 4 */

const DataGrid: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(progress(frame, 50, 50), [0, 1], [1, 2.1]);
  const colors = [POP.violet, POP.mint, POP.sky, POP.pink, POP.orange, POP.lilac];
  return (
    <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "50% 52%" }}>
      <div style={{ position: "absolute", left: 360, top: 200, width: 1200, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 22 }}>
        {colors.map((col, i) => (
          <PopCard key={i} start={i * 4} style={{ height: 300, padding: 22 }}>
            {i === 4 ? (
              <div style={{ display: "grid", placeItems: "center", height: "100%", textAlign: "center" }}>
                <div>
                  <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 62, letterSpacing: "-0.04em" }}>
                    <CountUp to={200000} start={20} duration={30} style={{ fontFamily: FONTS.display }} />
                  </div>
                  <div style={{ fontSize: 20, color: POP.ink2 }}>shopping sessions · calibrated</div>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: "100%" }}>
                {Array.from({ length: 8 }, (_, k) => (
                  <div key={k} style={{ flex: 1, borderRadius: 6, background: k === 7 ? col : `${col}44`, height: `${(20 + ((k * 37 + i * 13) % 70)) * progress(frame, i * 4 + 6 + k, 14)}%` }} />
                ))}
              </div>
            )}
          </PopCard>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const BENCH = [
  { name: "Email open", target: 50.5, ours: 50.35, max: 60 },
  { name: "Email click", target: 6.25, ours: 6.49, max: 8 },
  { name: "Placed order", target: 3.33, ours: 3.24, max: 4 },
  { name: "Unsubscribe", target: 0.6, ours: 0.56, max: 0.8 },
];

const Calibration: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ padding: "0 180px", fontFamily: FONTS.text, justifyContent: "center" }}>
      <Headline words={words("Tuned to *published* numbers.")} size={96} align="left" />
      <div style={{ display: "flex", gap: 26, marginTop: 20, fontSize: 22, color: POP.ink2 }}>
        <Pill color={POP.violet}>Klaviyo benchmark</Pill>
        <Pill color={POP.pink}>our dataset</Pill>
      </div>
      <div style={{ marginTop: 56, display: "grid", gap: 44 }}>
        {BENCH.map((b, i) => {
          const p = progress(frame, 12 + i * 8, 24);
          return (
            <div key={b.name} style={{ display: "grid", gridTemplateColumns: "260px 1fr 260px", alignItems: "center", gap: 24 }}>
              <span style={{ fontSize: 36, fontWeight: 600 }}>{b.name}</span>
              <div style={{ display: "grid", gap: 8 }}>
                <div style={{ height: 26, borderRadius: 13, width: `${(b.target / b.max) * 100 * p}%`, background: POP.violet }} />
                <div style={{ height: 26, borderRadius: 13, width: `${(b.ours / b.max) * 100 * p}%`, background: POP.pink }} />
              </div>
              <span style={{ fontFamily: FONTS.mono, fontSize: 30, opacity: p }}>
                {b.target.toFixed(2)}% · {b.ours.toFixed(2)}%
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const PROOF_ROLES_AT = 372;

export const Act4: React.FC = () => {
  const c = (i: number) => cue(3, i);
  const end = ACT_FRAMES[3];
  const proofStart = Math.max(c(3), c(6) - PROOF_ROLES_AT);
  return (
    <AbsoluteFill>
      <Beat from={0} to={c(1)}>
        <PopBg mood="light" seed="a4">
          <DataGrid />
        </PopBg>
      </Beat>
      <Beat from={c(1)} to={c(2)}>
        <PopBg mood="light" seed="a4b">
          <Calibration />
        </PopBg>
      </Beat>
      <Beat from={c(2)} to={proofStart}>
        <PopBg mood="night" seed="a4c">
          <FloatingIcons seed="a4ci" count={10} />
          <Center>
            <Headline words={words("Then, the _money_ question.")} size={120} color="#fff" />
          </Center>
        </PopBg>
      </Beat>
      <Beat from={proofStart} to={end}>
        <PopBg mood="light" seed="a4d">
          <ProofStack transparent />
        </PopBg>
      </Beat>
    </AbsoluteFill>
  );
};

/* ----------------------------------------------------------------- Act 5 */

const Roadmap: React.FC = () => {
  const frame = useCurrentFrame();
  const steps = [
    { n: "1", t: "Connect Flagsmith", c: POP.violet },
    { n: "2", t: "Set the rule", c: POP.pink },
    { n: "3", t: "Let SendLess send & score", c: POP.mint },
  ];
  return (
    <Center gap={60}>
      <Headline words={words("Start in *three* steps.")} size={90} />
      <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
        {steps.map((s, i) => (
          <React.Fragment key={s.n}>
            {i > 0 && <div style={{ width: 90, height: 4, borderRadius: 2, background: `linear-gradient(90deg, ${steps[i - 1].c}, ${s.c})`, transform: `scaleX(${progress(frame, 10 + i * 12, 12)})`, transformOrigin: "left" }} />}
            <PopCard start={4 + i * 12} style={{ padding: "26px 32px", display: "flex", gap: 18, alignItems: "center" }}>
              <span style={{ width: 52, height: 52, borderRadius: 14, background: s.c, color: "#fff", display: "grid", placeItems: "center", fontFamily: FONTS.mono, fontSize: 26, fontWeight: 600 }}>{s.n}</span>
              <span style={{ fontSize: 32, fontWeight: 600 }}>{s.t}</span>
            </PopCard>
          </React.Fragment>
        ))}
      </div>
    </Center>
  );
};

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const pulse = 1 + 0.03 * Math.max(0, Math.sin((frame / 36) * Math.PI));
  return (
    <Center gap={34}>
      <Headline words={words("*SendLess*")} size={150} color="#fff" />
      <div style={{ color: "rgba(255,255,255,.75)", fontFamily: FONTS.text, fontSize: 30, opacity: progress(frame, 10, 14) }}>
        on Footnote · built with Flagsmith · open source
      </div>
      <div
        style={{
          marginTop: 20,
          padding: "26px 54px",
          borderRadius: 999,
          fontFamily: FONTS.text,
          fontWeight: 700,
          fontSize: 38,
          color: "#fff",
          background: "linear-gradient(90deg,#6d4cff,#c084fc,#ff5fa2)",
          boxShadow: "0 30px 70px -20px rgba(255,95,162,.6)",
          transform: `scale(${pulse * (0.9 + 0.1 * settle(frame, 30, 16))})`,
          opacity: progress(frame, 16, 10),
        }}
      >
        Run it on your store
      </div>
      <div style={{ fontFamily: FONTS.mono, fontSize: 30, color: "#fff", opacity: progress(frame, 24, 14) }}>github.com/anupama003/sendless</div>
      <div style={{ position: "absolute", bottom: 46, fontFamily: FONTS.text, fontSize: 18, color: "rgba(255,255,255,.55)", opacity: progress(frame, 30, 14) }}>
        Voice: ElevenLabs · Product photos: Unsplash · Numbers: calibrated simulation and the live demo, sources in the repo
      </div>
    </Center>
  );
};

export const Act5: React.FC = () => {
  const c = (i: number) => cue(4, i);
  const end = ACT_FRAMES[4];
  return (
    <AbsoluteFill>
      <Beat from={0} to={c(3)}>
        <PopBg mood="night" seed="a5">
          <Center gap={20}>
            <Headline words={words("Send only when it *pays.*")} start={c(0)} size={96} color="#fff" />
            <Headline words={words("Know the real _lift._")} start={c(1)} size={96} color="#fff" />
            <Headline words={words("Change the offer, not the *code.*")} start={c(2)} size={96} color="#fff" />
          </Center>
        </PopBg>
      </Beat>
      <Beat from={c(3)} to={c(6)}>
        <PopBg mood="light" seed="a5b">
          <Roadmap />
        </PopBg>
      </Beat>
      <Beat from={c(6)} to={end}>
        <PopBg mood="night" seed="a5c">
          <FloatingIcons seed="a5ci" count={14} />
          <EndCard />
        </PopBg>
      </Beat>
    </AbsoluteFill>
  );
};
