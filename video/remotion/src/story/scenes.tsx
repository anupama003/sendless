import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FONTS, progress } from "../theme";
import { Check } from "../ui";
import { Burst, C, Card, Face, GRAD, Laptop, Persona, PersonaKind, Phone, Pop, Shoe, SNEAKER, Tag, Title, useMood } from "./look";
import { AdSite, ConsoleUI, Dashboard, EmptyInbox, FlagsUI, FootnoteApp, LockScreen, MailApp, OrderPlaced, PRFlow, ProfitChart, WhatsAppChat } from "./screens";

/** What every scene receives: its length and where each of its sentences starts (frames, scene-relative). */
export type SceneProps = { dur: number; cue: (i: number) => number };

const Stage: React.FC<{ children: React.ReactNode }> = ({ children }) => <AbsoluteFill style={{ fontFamily: FONTS.text, color: C.ink }}>{children}</AbsoluteFill>;
const At: React.FC<{ x: number; y: number; children: React.ReactNode }> = ({ x, y, children }) => <div style={{ position: "absolute", left: x, top: y }}>{children}</div>;
const Story: React.FC = () => (
  <At x={70} y={50}>
    <Tag color={C.ink3} size={18}>illustrated story · personas are fictional</Tag>
  </At>
);

/* 0 ── Meet Priya */
export const PriyaIntro: React.FC<SceneProps> = ({ cue }) => {
  const frame = useCurrentFrame();
  const away = progress(frame, cue(3) + 10, 24);
  return (
    <Stage>
      <Story />
      <At x={250} y={230}>
        <Pop at={4} from="left">
          <Persona kind="priya" name="Priya" role="27 · shopper · Bengaluru" mood={0.7} size={300} />
        </Pop>
      </At>
      <At x={900} y={110}>
        <Pop at={cue(1)} from="right">
          <div style={{ transform: `translateY(${away * 900}px) rotate(${away * 8}deg)` }}>
            <Phone>
              <FootnoteApp addAt={cue(2) + 20} />
            </Phone>
          </div>
        </Pop>
      </At>
      <At x={1380} y={300}>
        <Pop at={cue(3)} from="zoom">
          <Card style={{ padding: "22px 28px", fontSize: 28, fontWeight: 600, display: "flex", gap: 14, alignItems: "center" }}>🚆 train arrives · phone away</Card>
        </Pop>
      </At>
    </Stage>
  );
};

/* 1 ── The flood of messages */
export const Flood: React.FC<SceneProps> = ({ cue }) => {
  const frame = useCurrentFrame();
  const stopAt = cue(4) + Math.round((cue(5) - cue(4)) * 0.7); // "...after the fifth message, she taps stop."
  const mood = interpolate(frame, [cue(0), cue(3), stopAt], [0.2, -0.3, -1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const notices = [
    { app: "WhatsApp", color: C.wa, title: "Footnote", text: "You left something in your bag 👟", at: cue(1) },
    { app: "Mail", color: C.sky, title: "Footnote · 10% off", text: "Your bag misses you. Here's 10% off!", at: cue(1) + 18 },
    { app: "Messages", color: C.mint, title: "FOOTNOTE", text: "Complete your order now. Reply STOP to opt out", at: cue(1) + 36 },
    { app: "Footnote", color: C.ink, title: "Still thinking? 🤔", text: "Your Court sneaker is waiting", at: cue(1) + 54 },
  ];
  const count = notices.filter((n) => frame >= n.at).length + (frame >= cue(2) ? 1 : 0);
  return (
    <Stage>
      <Story />
      <At x={120} y={170}>
        <Pop at={2} from="left">
          <Persona kind="priya" name="Priya" role="after an hour" mood={mood} size={250} />
        </Pop>
      </At>
      <At x={110} y={620}>
        <Pop at={cue(3)} from="up">
          <Card style={{ padding: "16px 22px", fontSize: 24, fontWeight: 600, width: 400 }}>📅 Payday is Friday. She was coming back anyway.</Card>
        </Pop>
      </At>
      <At x={620} y={100}>
        <Pop at={4} from="up">
          <Phone scale={0.98}>
            {frame < stopAt - 24 ? <LockScreen notices={notices} /> : <WhatsAppChat at={-100} stopAt={stopAt} />}
          </Phone>
        </Pop>
      </At>
      <At x={1120} y={160}>
        <Pop at={cue(2)} from="right">
          <Laptop width={640} url="The Daily Commute · news">
            <AdSite at={cue(2) + 6} />
          </Laptop>
        </Pop>
      </At>
      <At x={1450} y={660}>
        <Pop at={cue(1) + 10} from="zoom">
          <div style={{ fontFamily: FONTS.display, fontWeight: 700, fontSize: 64, color: C.red }}>
            {count} <span style={{ fontSize: 26, color: C.ink2 }}>messages in an hour</span>
          </div>
        </Pop>
      </At>
    </Stage>
  );
};

/* 2 ── Arjun's dashboard */
export const Arjun: React.FC<SceneProps> = ({ cue }) => {
  const mood = useMood(0.6, -0.4, cue(2), 30);
  return (
    <Stage>
      <Story />
      <At x={140} y={240}>
        <Pop at={4} from="left">
          <Persona kind="arjun" name="Arjun" role="runs growth" mood={mood} size={280} />
        </Pop>
      </At>
      <At x={640} y={130}>
        <Pop at={cue(1) - 10} from="right">
          <Laptop width={1060} url="Messaging dashboard · abandoned-cart flow">
            <Dashboard countAt={cue(1)} />
          </Laptop>
        </Pop>
      </At>
      <At x={1180} y={820}>
        <Pop at={cue(2)} from="up">
          <Card style={{ padding: "14px 22px", fontSize: 24, fontWeight: 600, color: C.red }}>counts every order after a message · including Priya's</Card>
        </Pop>
      </At>
    </Stage>
  );
};

/* 3 ── Meera's margins */
export const Meera: React.FC<SceneProps> = ({ cue }) => {
  const frame = useCurrentFrame();
  const mood = useMood(0, -0.9, cue(1), 40);
  const months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  return (
    <Stage>
      <Story />
      <At x={170} y={240}>
        <Pop at={4} from="left">
          <Persona kind="meera" name="Meera" role="founder" mood={mood} size={280} />
        </Pop>
      </At>
      <At x={700} y={170}>
        <Pop at={cue(1) - 6} from="right">
          <Card style={{ width: 1060, padding: 36 }}>
            <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 36 }}>Every month</div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 34, height: 380, marginTop: 20 }}>
              {months.map((m, i) => {
                const p = progress(frame, cue(1) + i * 6, 20);
                return (
                  <div key={m} style={{ flex: 1, display: "grid", justifyItems: "center", gap: 8 }}>
                    <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 330 }}>
                      <div style={{ width: 34, height: (90 + i * 36) * p, borderRadius: 8, background: C.pink }} />
                      <div style={{ width: 34, height: (50 + i * 22) * p, borderRadius: 8, background: C.orange }} />
                      <div style={{ width: 34, height: (170 - i * 8) * p, borderRadius: 8, background: C.mint }} />
                    </div>
                    <span style={{ color: C.ink2 }}>{m}</span>
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 14, marginTop: 14 }}>
              <Tag color={C.pink}>discounts given</Tag>
              <Tag color={C.orange}>message costs</Tag>
              <Tag color={C.mint}>profit</Tag>
              <Tag color={C.ink3}>illustrative</Tag>
            </div>
          </Card>
        </Pop>
      </At>
    </Stage>
  );
};

/* 4 ── Dev's deploys */
export const Dev: React.FC<SceneProps> = ({ cue }) => {
  const mood = useMood(0.2, -0.8, cue(1), 40);
  return (
    <Stage>
      <Story />
      <At x={160} y={240}>
        <Pop at={4} from="left">
          <Persona kind="dev" name="Dev" role="engineer" mood={mood} size={280} />
        </Pop>
      </At>
      <At x={680} y={150}>
        <Pop at={cue(1) - 8} from="right">
          <Laptop width={1040} url="Code review · pull requests">
            <PRFlow at={cue(1)} loopAt={cue(1) + Math.round((cue(2) - cue(1)) * 0.86)} />
          </Laptop>
        </Pop>
      </At>
    </Stage>
  );
};

/* 5 ── The problem */
const PEOPLE: { kind: PersonaKind; name: string }[] = [
  { kind: "priya", name: "Priya" },
  { kind: "arjun", name: "Arjun" },
  { kind: "meera", name: "Meera" },
  { kind: "dev", name: "Dev" },
];

export const Problem: React.FC<SceneProps> = ({ cue }) => {
  const points = [
    { icon: "📣", text: "Messages to shoppers who were coming back anyway", c: C.red },
    { icon: "🏷️", text: "Discounts to people who'd pay full price", c: C.orange },
    { icon: "❓", text: "No idea which message actually made money", c: C.violet },
  ];
  return (
    <Stage>
      <At x={0} y={70}>
        <div style={{ width: 1920 }}>
          <Title text="The *real* problem" at={2} size={96} />
        </div>
      </At>
      <At x={360} y={210}>
        <div style={{ display: "flex", gap: 90 }}>
          {PEOPLE.map((p, i) => (
            <Pop key={p.kind} at={6 + i * 4} from="up">
              <div style={{ display: "grid", justifyItems: "center" }}>
                <Face kind={p.kind} mood={-0.9} size={180} />
                <span style={{ fontWeight: 600, fontSize: 24 }}>{p.name}</span>
              </div>
            </Pop>
          ))}
        </div>
      </At>
      <At x={200} y={520}>
        <div style={{ display: "flex", gap: 28 }}>
          {points.map((p, i) => (
            <Pop key={p.text} at={cue(1) + i * 40} from="up">
              <Card style={{ width: 480, padding: 30, borderTop: `6px solid ${p.c}` }}>
                <div style={{ fontSize: 48 }}>{p.icon}</div>
                <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 34, letterSpacing: "-0.03em", marginTop: 10 }}>{p.text}</div>
              </Card>
            </Pop>
          ))}
        </div>
      </At>
    </Stage>
  );
};

/* 6 ── Breakthrough */
export const Breakthrough: React.FC<SceneProps> = ({ cue }) => {
  const frame = useCurrentFrame();
  const arms = [
    { n: "nothing", sub: "holdout", c: C.sky },
    { n: "a friendly reminder", sub: "reminder", c: C.violet },
    { n: "reminder + 10% off", sub: "discount", c: C.pink },
  ];
  const chips = ["No guessing.", "No spam.", "No deploys."];
  return (
    <Stage>
      <Burst at={4} x={960} y={300} count={56} />
      <At x={0} y={110}>
        <div style={{ width: 1920, display: "grid", justifyItems: "center", gap: 10 }}>
          <Pop at={2} from="zoom">
            <div style={{ fontFamily: FONTS.display, fontWeight: 700, fontSize: 150, letterSpacing: "-0.05em", backgroundImage: GRAD, WebkitBackgroundClip: "text", color: "transparent" }}>SendLess</div>
          </Pop>
          <Pop at={10} from="up">
            <Tag color={C.violet} size={26}>running on Flagsmith</Tag>
          </Pop>
        </div>
      </At>
      <At x={170} y={470}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <Pop at={cue(1)} from="left">
            <Card style={{ width: 300, padding: 16 }}>
              <Shoe id={SNEAKER} w={268} h={170} />
              <div style={{ fontWeight: 700, fontSize: 22, marginTop: 10 }}>Every abandoned bag</div>
              <div style={{ color: C.ink2 }}>becomes a fair test</div>
            </Card>
          </Pop>
          <svg width={160} height={300}>
            {[40, 150, 260].map((y, i) => (
              <path key={y} d={`M0 150 C 80 150, 80 ${y}, 160 ${y}`} stroke={arms[i].c} strokeWidth={5} fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - progress(frame, cue(2) + i * 8, 18)} />
            ))}
          </svg>
          <div style={{ display: "grid", gap: 18 }}>
            {arms.map((a, i) => (
              <Pop key={a.n} at={cue(2) + i * 12} from="right">
                <Card style={{ width: 520, padding: "18px 24px", display: "flex", alignItems: "center", gap: 16 }}>
                  <span style={{ width: 20, height: 20, borderRadius: 10, background: a.c, boxShadow: `0 0 16px ${a.c}` }} />
                  <b style={{ fontSize: 28 }}>{a.n}</b>
                  <span style={{ marginLeft: "auto", fontFamily: FONTS.mono, color: C.ink3 }}>{a.sub}</span>
                </Card>
              </Pop>
            ))}
          </div>
          <Pop at={cue(3)} from="zoom">
            <Card style={{ width: 340, padding: 24, textAlign: "center" }}>
              <div style={{ fontSize: 22, color: C.ink2 }}>Flagsmith keeps score</div>
              <div style={{ fontFamily: FONTS.display, fontWeight: 700, fontSize: 40, marginTop: 6 }}>most profit wins</div>
              <div style={{ fontSize: 18, color: C.ink3, marginTop: 4 }}>not the most clicks</div>
            </Card>
          </Pop>
        </div>
      </At>
      <At x={0} y={860}>
        <div style={{ width: 1920, display: "flex", justifyContent: "center", gap: 20 }}>
          {chips.map((c, i) => (
            <Pop key={c} at={cue(5) + i * 10} from="zoom">
              <Tag color={[C.violet, C.pink, C.mint][i]} solid size={30}>
                {c}
              </Tag>
            </Pop>
          ))}
        </div>
      </At>
    </Stage>
  );
};

/* 7 ── Three questions */
export const Decide: React.FC<SceneProps> = ({ cue }) => {
  const qs = [
    { q: "Is messaging switched on?", a: "yes · nudges_enabled", c: C.mint },
    { q: "Did she agree to WhatsApp?", a: "yes · whatsapp_opt_in", c: C.wa },
    { q: "Which group is she in?", a: "discount · cart_nudge", c: C.pink },
  ];
  const frame = useCurrentFrame();
  const timer = Math.min(120, Math.floor(interpolate(frame, [cue(1), cue(2)], [0, 120], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })));
  return (
    <Stage>
      <At x={180} y={120}>
        <Pop at={cue(1)} from="left">
          <Phone scale={0.95}>
            <FootnoteApp addAt={-10} />
          </Phone>
        </Pop>
      </At>
      <At x={640} y={150}>
        <Pop at={cue(1) + 10} from="up">
          <Tag color={C.violet} size={28}>
            ⏱ idle {Math.floor(timer / 60)}:{String(timer % 60).padStart(2, "0")}
          </Tag>
        </Pop>
      </At>
      <At x={760} y={260}>
        <div style={{ display: "grid", gap: 22 }}>
          <Pop at={cue(2)} from="right">
            <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 44 }}>SendLess asks Flagsmith:</div>
          </Pop>
          {qs.map((q, i) => (
            <Pop key={q.q} at={cue(3) + i * 30} from="right">
              <Card style={{ width: 900, padding: "22px 28px", display: "flex", alignItems: "center", gap: 18 }}>
                <span style={{ width: 46, height: 46, borderRadius: 23, background: q.c, display: "grid", placeItems: "center" }}>
                  <Check size={26} color="#fff" />
                </span>
                <b style={{ fontSize: 30 }}>{q.q}</b>
                <span style={{ marginLeft: "auto", fontFamily: FONTS.mono, color: C.ink2, fontSize: 20 }}>{q.a}</span>
              </Card>
            </Pop>
          ))}
          <Pop at={cue(4)} from="zoom">
            <Tag color={C.mint} solid size={30}>
              ✓ recorded before anything is sent
            </Tag>
          </Pop>
        </div>
      </At>
    </Stage>
  );
};

/* 8 ── The channels */
export const Channels: React.FC<SceneProps> = ({ cue }) => (
  <Stage>
    <At x={170} y={60}>
      <Pop at={2} from="up">
        <div style={{ display: "grid", justifyItems: "center", gap: 14 }}>
          <Phone scale={0.84}>
            <WhatsAppChat at={10} offer={10} />
          </Phone>
          <Tag color={C.wa} size={24}>opted in → one WhatsApp</Tag>
        </div>
      </Pop>
    </At>
    <At x={770} y={60}>
      <Pop at={cue(1)} from="up">
        <div style={{ display: "grid", justifyItems: "center", gap: 14 }}>
          <Phone scale={0.84}>
            <MailApp at={cue(1) + 10} />
          </Phone>
          <Tag color={C.sky} size={24}>no consent → one email</Tag>
        </div>
      </Pop>
    </At>
    <At x={1370} y={60}>
      <Pop at={cue(2)} from="up">
        <div style={{ display: "grid", justifyItems: "center", gap: 14 }}>
          <Phone scale={0.84}>
            <EmptyInbox />
          </Phone>
          <Tag color={C.ink2} size={24}>holdout → nothing at all</Tag>
        </div>
      </Pop>
    </At>
  </Stage>
);

/* 9 ── Events flow back */
export const Events: React.FC<SceneProps> = ({ cue }) => {
  const frame = useCurrentFrame();
  const evs = ["tapped the message", "returned_to_cart", "order_placed", "revenue ₹3,141", "opted_out (if she stops)", "message_cost ₹0.8631"];
  return (
    <Stage>
      <At x={180} y={110}>
        <Pop at={2} from="left">
          <Phone scale={0.95}>
            <WhatsAppChat at={-100} offer={10} tapAt={cue(0) + 12} />
          </Phone>
        </Pop>
      </At>
      <At x={1380} y={370}>
        <Pop at={6} from="right">
          <Card style={{ padding: "28px 34px", display: "flex", gap: 18, alignItems: "center" }}>
            <span style={{ width: 64, height: 64, borderRadius: 18, background: C.violet, boxShadow: `0 16px 30px -10px ${C.violet}` }} />
            <span style={{ fontFamily: FONTS.display, fontWeight: 700, fontSize: 44 }}>Flagsmith</span>
          </Card>
        </Pop>
      </At>
      {evs.map((e, i) => {
        const costAt = cue(0) + Math.round((cue(1) - cue(0)) * 0.6);
        const start = i === 5 ? costAt : cue(0) + 16 + i * 14;
        const t = progress(frame, start, 34);
        const fromY = 220 + i * 95;
        const toX = 1400;
        const toY = 520 + i * 56;
        return (
          <div key={e} style={{ position: "absolute", left: 640 + (toX - 640) * t, top: fromY + (toY - fromY) * t, opacity: t > 0 ? 1 : 0, transform: `scale(${1 - 0.15 * t})`, transformOrigin: "left center" }}>
            <Tag color={[C.mint, C.sky, C.violet, C.orange, C.red, C.pink][i]} solid size={26}>
              {e}
            </Tag>
          </div>
        );
      })}
      <At x={1400} y={300}>
        <Pop at={cue(0) + Math.round((cue(1) - cue(0)) * 0.6)} from="up">
          <Tag color={C.ink2} size={22}>every message's cost is counted</Tag>
        </Pop>
      </At>
    </Stage>
  );
};

/* 10 ── Flags for Dev */
export const Flags: React.FC<SceneProps> = ({ cue }) => {
  const mood = useMood(-0.4, 1, cue(1) + 20, 30);
  return (
    <Stage>
      <At x={120} y={260}>
        <Pop at={4} from="left">
          <Persona kind="dev" name="Dev" role="engineer" mood={mood} size={260} />
        </Pop>
      </At>
      <At x={560} y={130}>
        <Pop at={6} from="right">
          <Laptop width={1140} url="Flagsmith · production flags">
            <FlagsUI editAt={cue(1) + 14} killAt={cue(2) + 6} />
          </Laptop>
        </Pop>
      </At>
    </Stage>
  );
};

/* 11 ── The rule */
export const Rule: React.FC<SceneProps> = ({ cue, dur }) => {
  const g = [0.32, 0.55, 0.78].map((p) => Math.round(cue(0) + p * (dur - cue(0) - 60)));
  return (
    <Stage>
      <At x={0} y={60}>
        <div style={{ width: 1920 }}>
          <Title text="A rule written *before* the first shopper" at={4} size={70} />
        </div>
      </At>
      <At x={360} y={200}>
        <Pop at={10} from="up">
          <Laptop width={1080} url="SendLess console">
            <ConsoleUI at={14} gatesAt={g} />
          </Laptop>
        </Pop>
      </At>
    </Stage>
  );
};

/* 12 ── Tested */
export const Tested: React.FC<SceneProps> = ({ cue }) => {
  const frame = useCurrentFrame();
  const bench = [
    { n: "Open", t: 50.5, o: 50.35, max: 60 },
    { n: "Click", t: 6.25, o: 6.49, max: 8 },
    { n: "Order", t: 3.33, o: 3.24, max: 4 },
  ];
  const n = Math.round(200000 * progress(frame, cue(1), 40));
  return (
    <Stage>
      <At x={0} y={60}>
        <div style={{ width: 1920 }}>
          <Title text="Tested on *calibrated* shoppers" at={4} size={76} />
        </div>
      </At>
      <At x={160} y={230}>
        <Pop at={cue(1) - 4} from="left">
          <Card style={{ width: 760, padding: 34 }}>
            <div style={{ fontFamily: FONTS.display, fontWeight: 700, fontSize: 88, letterSpacing: "-0.04em" }}>{n.toLocaleString("en-US")}</div>
            <div style={{ fontSize: 24, color: C.ink2 }}>shopping sessions</div>
            <div style={{ display: "grid", gap: 16, marginTop: 24 }}>
              {bench.map((b, i) => {
                const p = progress(frame, cue(1) + 20 + i * 8, 24);
                return (
                  <div key={b.n} style={{ display: "grid", gridTemplateColumns: "90px 1fr 170px", alignItems: "center", gap: 14 }}>
                    <b style={{ fontSize: 22 }}>{b.n}</b>
                    <div style={{ display: "grid", gap: 5 }}>
                      <div style={{ height: 14, borderRadius: 7, width: `${(b.t / b.max) * 100 * p}%`, background: C.violet }} />
                      <div style={{ height: 14, borderRadius: 7, width: `${(b.o / b.max) * 100 * p}%`, background: C.pink }} />
                    </div>
                    <span style={{ fontFamily: FONTS.mono, fontSize: 18 }}>
                      {b.t}% · {b.o}%
                    </span>
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
              <Tag color={C.violet}>Klaviyo benchmark</Tag>
              <Tag color={C.pink}>our dataset</Tag>
            </div>
          </Card>
        </Pop>
      </At>
      <At x={1000} y={260}>
        <div style={{ display: "grid", gap: 26 }}>
          {[
            { v: "900", l: "shoppers · live experiment", c: C.violet },
            { v: "300", l: "shoppers · public link", c: C.pink },
            { v: "0", l: "errors", c: C.mint },
          ].map((s, i) => (
            <Pop key={s.l} at={cue(1) + 60 + i * 30} from="right">
              <Card style={{ width: 720, padding: "24px 30px", display: "flex", alignItems: "baseline", gap: 20 }}>
                <span style={{ fontFamily: FONTS.display, fontWeight: 700, fontSize: 72, color: s.c }}>{s.v}</span>
                <span style={{ fontSize: 28, color: C.ink2 }}>{s.l}</span>
              </Card>
            </Pop>
          ))}
        </div>
      </At>
    </Stage>
  );
};

/* 13 ── Arjun after */
export const ArjunAfter: React.FC<SceneProps> = ({ cue }) => {
  const mood = useMood(-0.4, 1, cue(1) + 30, 30);
  return (
    <Stage>
      <At x={0} y={50}>
        <div style={{ width: 1920 }}>
          <Title text="Here's what *changed*" at={2} size={76} />
        </div>
      </At>
      <At x={140} y={270}>
        <Pop at={6} from="left">
          <Persona kind="arjun" name="Arjun" role="sees the real number" mood={mood} size={280} />
        </Pop>
      </At>
      <At x={640} y={170}>
        <Pop at={cue(1) - 6} from="right">
          <Laptop width={1060} url="SendLess console · real lift">
            <Dashboard countAt={-60} splitAt={cue(1) + Math.round((cue(2) - cue(1)) * 0.35)} />
          </Laptop>
        </Pop>
      </At>
    </Stage>
  );
};

/* 14 ── Meera after */
export const MeeraAfter: React.FC<SceneProps> = ({ cue }) => {
  const s0 = (f: number) => cue(0) + Math.round((cue(1) - cue(0)) * f);
  const mood = useMood(-0.6, 1, cue(1), 40);
  return (
    <Stage>
      <At x={150} y={250}>
        <Pop at={4} from="left">
          <Persona kind="meera" name="Meera" role="knows where the discount pays" mood={mood} size={280} />
        </Pop>
      </At>
      <At x={640} y={110}>
        <Pop at={8} from="right">
          <Card style={{ width: 1120, padding: 36 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 36 }}>Profit kept</span>
              <Tag color={C.ink3}>shape illustrative · numbers from calibrated simulation</Tag>
            </div>
            <div style={{ marginTop: 30 }}>
              <ProfitChart at={10} turnAt={s0(0.7)} width={1040} height={360} />
            </div>
            <div style={{ display: "flex", gap: 16, marginTop: 30, flexWrap: "wrap" }}>
              <Pop at={s0(0.3)} from="up">
                <Tag color={C.violet} size={24}>discount pays above ~25–36% margin</Tag>
              </Pop>
              <Pop at={s0(0.72)} from="up">
                <Tag color={C.pink} size={24}>below that, a plain reminder keeps more</Tag>
              </Pop>
              <Pop at={cue(1) + 10} from="zoom">
                <Tag color={C.mint} solid size={28}>
                  up to +₹27 lakh / year · 100k bags/month · 25% margin
                </Tag>
              </Pop>
            </div>
          </Card>
        </Pop>
      </At>
    </Stage>
  );
};

/* 15 ── Dev and Priya after */
export const DevPriyaAfter: React.FC<SceneProps> = ({ cue }) => (
  <Stage>
    <At x={160} y={250}>
      <Pop at={4} from="left">
        <Persona kind="dev" name="Dev" role="no deploys for offers" mood={1} size={260} />
      </Pop>
    </At>
    <At x={760} y={110}>
      <Pop at={cue(1) - 6} from="up">
        <Phone scale={0.98}>
          <OrderPlaced at={cue(1) + 30} />
        </Phone>
      </Pop>
    </At>
    <At x={1300} y={250}>
      <Pop at={cue(1)} from="right">
        <Persona kind="priya" name="Priya" role="one message she wanted" mood={useMood(0.2, 1, cue(1) + 20, 24)} size={260} />
      </Pop>
    </At>
  </Stage>
);

/* 16 ── Call to action */
export const Cta: React.FC<SceneProps> = ({ cue, dur }) => {
  const frame = useCurrentFrame();
  const pulse = 1 + 0.035 * Math.max(0, Math.sin((frame / 30) * Math.PI));
  const steps = ["Connect Flagsmith", "Set your rule", "Let SendLess send & score"];
  const lines = ["Send only when it *pays.*", "Know the real *lift.*", "Change the offer, not the *code.*"];
  const ending = frame >= cue(3);
  return (
    <Stage>
      <At x={0} y={60}>
        <div style={{ width: 1920, display: "flex", justifyContent: "center", gap: 60 }}>
          {PEOPLE.map((p, i) => (
            <Pop key={p.kind} at={4 + i * 4} from="up">
              <Face kind={p.kind} mood={1} size={150} />
            </Pop>
          ))}
        </div>
      </At>
      {!ending && (
        <At x={0} y={280}>
          <div style={{ width: 1920, display: "grid", gap: 6 }}>
            {lines.map((l, i) => (
              <Title key={l} text={l} at={cue(1) + i * 40} size={74} />
            ))}
            <div style={{ display: "flex", justifyContent: "center", gap: 18, marginTop: 40 }}>
              {steps.map((s, i) => (
                <Pop key={s} at={cue(2) + i * 20} from="up">
                  <Card style={{ padding: "18px 26px", display: "flex", gap: 14, alignItems: "center", fontSize: 28, fontWeight: 600 }}>
                    <span style={{ width: 44, height: 44, borderRadius: 12, background: [C.violet, C.pink, C.mint][i], color: "#fff", display: "grid", placeItems: "center", fontFamily: FONTS.mono }}>{i + 1}</span>
                    {s}
                  </Card>
                </Pop>
              ))}
            </div>
          </div>
        </At>
      )}
      {ending && (
        <At x={0} y={300}>
          <div style={{ width: 1920, display: "grid", justifyItems: "center", gap: 26 }}>
            <Pop at={cue(3)} from="zoom">
              <div style={{ fontFamily: FONTS.display, fontWeight: 700, fontSize: 140, letterSpacing: "-0.05em", backgroundImage: GRAD, WebkitBackgroundClip: "text", color: "transparent" }}>SendLess</div>
            </Pop>
            <Pop at={cue(3) + 8} from="up">
              <div style={{ fontSize: 30, color: C.ink2 }}>on Footnote · built with Flagsmith · open source</div>
            </Pop>
            <Pop at={cue(3) + 16} from="zoom">
              <div style={{ padding: "24px 56px", borderRadius: 999, backgroundImage: GRAD, color: "#fff", fontWeight: 700, fontSize: 38, transform: `scale(${pulse})`, boxShadow: "0 30px 70px -20px rgba(255,95,162,.6)" }}>Run it on your store</div>
            </Pop>
            <Pop at={cue(3) + 24} from="up">
              <div style={{ fontFamily: FONTS.mono, fontSize: 30 }}>github.com/anupama003/sendless</div>
            </Pop>
          </div>
          <div style={{ position: "absolute", top: 600, width: 1920, textAlign: "center", fontSize: 18, color: C.ink3, opacity: progress(frame, Math.min(dur - 90, cue(3) + 40), 20) }}>
            Voice: ElevenLabs · Photos: Unsplash · Personas are illustrative · Numbers: calibrated simulation and live demo, sources in the repo
          </div>
        </At>
      )}
    </Stage>
  );
};

export const SCENES: Record<string, React.FC<SceneProps>> = {
  "priya-intro": PriyaIntro,
  flood: Flood,
  arjun: Arjun,
  meera: Meera,
  dev: Dev,
  problem: Problem,
  breakthrough: Breakthrough,
  decide: Decide,
  channels: Channels,
  events: Events,
  flags: Flags,
  rule: Rule,
  tested: Tested,
  "arjun-after": ArjunAfter,
  "meera-after": MeeraAfter,
  "dev-priya-after": DevPriyaAfter,
  cta: Cta,
};
