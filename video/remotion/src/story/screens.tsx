import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS, progress, settle } from "../theme";
import { Check } from "../ui";
import { BROGUE, C, CHELSEA, GRAD, LOAFER, SNEAKER, Shoe } from "./look";

/* Phone screens ---------------------------------------------------------- */

/** Footnote's shelf on a phone; the + on the sneakers turns into a check at `addAt`. */
export const FootnoteApp: React.FC<{ addAt: number }> = ({ addAt }) => {
  const frame = useCurrentFrame();
  const added = frame >= addAt;
  const bump = progress(frame, addAt, 10);
  return (
    <div style={{ height: "100%", background: "#0b0e0d", color: "#eef2f1", fontFamily: FONTS.text, padding: "70px 18px 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 24 }}>Footnote</span>
        <span style={{ position: "relative", width: 36, height: 36, borderRadius: 10, border: "1px solid #242a28", display: "grid", placeItems: "center" }}>
          👜
          {added && (
            <span style={{ position: "absolute", top: -8, right: -8, width: 22, height: 22, borderRadius: 11, background: "#eef2f1", color: "#0b0e0d", fontSize: 13, display: "grid", placeItems: "center", transform: `scale(${1 + 0.4 * Math.sin(bump * Math.PI)})` }}>1</span>
          )}
        </span>
      </div>
      <div style={{ fontFamily: FONTS.display, fontSize: 34, fontWeight: 600, letterSpacing: "-0.04em", margin: "18px 0 14px" }}>Everyday pairs.</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {[SNEAKER, LOAFER, BROGUE, CHELSEA].map((id, i) => (
          <div key={id} style={{ position: "relative" }}>
            <Shoe id={id} w={172} h={210} />
            {i === 0 && (
              <span style={{ position: "absolute", right: 8, bottom: 8, width: 38, height: 38, borderRadius: 19, background: added ? C.mint : "#111514", display: "grid", placeItems: "center", color: "#fff", fontSize: 22, transform: `scale(${1 + 0.25 * Math.sin(bump * Math.PI)})` }}>
                {added ? <Check size={20} color="#0b0e0d" /> : "+"}
              </span>
            )}
            <div style={{ fontSize: 14, marginTop: 6 }}>{["Court sneaker", "Horsebit loafer", "Suede brogue", "Chelsea boot"][i]}</div>
            <div style={{ fontFamily: FONTS.mono, fontSize: 13, opacity: 0.7 }}>{["₹3,490", "₹4,990", "₹4,290", "₹6,490"][i]}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export type Notice = { app: string; color: string; title: string; text: string; at: number };

/** A lock screen that stacks notifications as they arrive. */
export const LockScreen: React.FC<{ notices: Notice[]; time?: string }> = ({ notices, time = "6:42" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const live = notices.filter((n) => frame >= n.at);
  return (
    <div style={{ height: "100%", background: "linear-gradient(160deg,#3b2a7a,#1b1640 60%,#2b1440)", color: "#fff", fontFamily: FONTS.text, padding: "80px 14px 0", position: "relative" }}>
      <div style={{ textAlign: "center", fontSize: 18, opacity: 0.8 }}>Friday, 29 November</div>
      <div style={{ textAlign: "center", fontFamily: FONTS.display, fontSize: 84, fontWeight: 500, letterSpacing: "-0.03em" }}>{time}</div>
      <div style={{ display: "grid", gap: 10, marginTop: 18 }}>
        {live
          .slice()
          .reverse()
          .map((n) => {
            const s = settle(frame, fps, n.at);
            return (
              <div key={n.at} style={{ padding: "12px 14px", borderRadius: 20, background: "rgba(255,255,255,.88)", color: "#111", opacity: s, transform: `translateY(${(1 - s) * -60}px) scale(${0.94 + 0.06 * s})` }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#555" }}>
                  <span style={{ display: "flex", gap: 7, alignItems: "center", textTransform: "uppercase", letterSpacing: ".04em" }}>
                    <span style={{ width: 20, height: 20, borderRadius: 6, background: n.color }} />
                    {n.app}
                  </span>
                  <span>now</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 16, marginTop: 4 }}>{n.title}</div>
                <div style={{ fontSize: 15, lineHeight: 1.3 }}>{n.text}</div>
              </div>
            );
          })}
      </div>
    </div>
  );
};

/** A WhatsApp-style business chat: typing, then one message with the shopper's sneakers, then a tap. */
export const WhatsAppChat: React.FC<{ at: number; offer?: number; tapAt?: number; stopAt?: number }> = ({ at, offer, tapAt, stopAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const typing = frame >= at && frame < at + 24;
  const msg = settle(frame, fps, at + 24);
  const tapped = tapAt !== undefined && frame >= tapAt;
  const stopped = stopAt !== undefined && frame >= stopAt;
  return (
    <div style={{ height: "100%", background: C.waBg, fontFamily: FONTS.text, display: "flex", flexDirection: "column" }}>
      <div style={{ background: C.waDark, color: "#fff", padding: "62px 14px 12px", display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 22 }}>‹</span>
        <span style={{ width: 38, height: 38, borderRadius: 19, background: "#0b0e0d", display: "grid", placeItems: "center", fontFamily: FONTS.display, fontWeight: 600 }}>F</span>
        <span>
          <div style={{ fontWeight: 600 }}>Footnote ✓</div>
          <div style={{ fontSize: 12, opacity: 0.8 }}>{typing ? "typing…" : "Business account"}</div>
        </span>
      </div>
      <div style={{ flex: 1, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
        <span style={{ alignSelf: "center", fontSize: 12, background: "#fff", padding: "4px 10px", borderRadius: 8, color: "#54656f" }}>Today</span>
        {typing && (
          <span style={{ alignSelf: "flex-start", background: "#fff", borderRadius: 12, padding: "10px 14px", display: "flex", gap: 5 }}>
            {[0, 1, 2].map((d) => (
              <span key={d} style={{ width: 8, height: 8, borderRadius: 4, background: "#8696a0", opacity: 0.4 + 0.6 * Math.abs(Math.sin((frame + d * 5) / 6)) }} />
            ))}
          </span>
        )}
        {frame >= at + 24 && (
          <div style={{ alignSelf: "flex-start", width: "88%", background: "#fff", borderRadius: "0 12px 12px 12px", overflow: "hidden", boxShadow: "0 1px .5px rgba(0,0,0,.13)", opacity: msg, transform: `scale(${0.92 + 0.08 * msg})`, transformOrigin: "top left" }}>
            <Shoe id={SNEAKER} w={326} h={170} r={0} />
            <div style={{ padding: "10px 12px", fontSize: 15, lineHeight: 1.35, color: "#111" }}>
              You left your <b>Court sneaker</b> in your bag.{offer ? ` Here's ${offer}% off if you finish today.` : " It's saved for you."}
              <div style={{ textAlign: "right", fontSize: 11, color: "#667781", marginTop: 4 }}>6:44 ✓✓</div>
            </div>
            <div style={{ borderTop: "1px solid #e9edef", textAlign: "center", padding: 10, color: "#027eb5", fontWeight: 600, background: tapped && tapAt !== undefined && frame < tapAt + 8 ? "#e7f3f8" : "#fff" }}>Open my bag</div>
          </div>
        )}
        {stopped && <span style={{ alignSelf: "flex-end", background: "#d9fdd3", borderRadius: "12px 0 12px 12px", padding: "8px 12px", fontSize: 15 }}>STOP</span>}
        {stopped && <span style={{ alignSelf: "center", fontSize: 12, background: "#fff", padding: "4px 10px", borderRadius: 8, color: "#54656f" }}>You blocked promotions from Footnote</span>}
      </div>
    </div>
  );
};

export const MailApp: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = settle(frame, fps, at);
  return (
    <div style={{ height: "100%", background: "#fff", fontFamily: FONTS.text, padding: "64px 16px 0", color: "#111" }}>
      <div style={{ fontFamily: FONTS.display, fontSize: 30, fontWeight: 600 }}>Inbox</div>
      <div style={{ marginTop: 14, padding: 14, borderRadius: 14, background: "#f4f3ff", opacity: s, transform: `translateY(${(1 - s) * 30}px)` }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: C.ink2 }}>
          <b style={{ color: C.ink }}>Footnote</b>
          <span>6:44</span>
        </div>
        <div style={{ fontWeight: 600, fontSize: 16, marginTop: 4 }}>You left something behind</div>
        <div style={{ fontSize: 14, color: C.ink2, marginTop: 2 }}>Your Court sneaker is saved in your bag…</div>
        <div style={{ marginTop: 10 }}>
          <Shoe id={SNEAKER} w={330} h={150} />
        </div>
        <div style={{ marginTop: 10, padding: "10px 0", borderRadius: 10, background: C.ink, color: "#fff", textAlign: "center", fontWeight: 600 }}>Open my bag</div>
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ marginTop: 12, height: 54, borderRadius: 12, background: "#f6f6f8" }} />
      ))}
    </div>
  );
};

export const EmptyInbox: React.FC = () => (
  <div style={{ height: "100%", background: "#fff", fontFamily: FONTS.text, display: "grid", placeItems: "center", color: C.ink2, textAlign: "center", padding: 30 }}>
    <div>
      <div style={{ fontSize: 54 }}>🔕</div>
      <div style={{ fontFamily: FONTS.display, fontSize: 26, fontWeight: 600, color: C.ink, marginTop: 10 }}>No messages</div>
      <div style={{ fontSize: 16, marginTop: 6 }}>holdout group: nothing is sent</div>
    </div>
  </div>
);

export const OrderPlaced: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = settle(frame, fps, at);
  return (
    <div style={{ height: "100%", background: "#0b0e0d", color: "#eef2f1", fontFamily: FONTS.text, display: "grid", placeItems: "center", textAlign: "center" }}>
      <div style={{ opacity: s, transform: `scale(${0.8 + 0.2 * s})` }}>
        <div style={{ width: 96, height: 96, borderRadius: 48, background: C.mint, display: "grid", placeItems: "center", margin: "0 auto" }}>
          <Check size={52} color="#0b0e0d" />
        </div>
        <div style={{ fontFamily: FONTS.display, fontSize: 34, fontWeight: 600, marginTop: 16 }}>Order placed.</div>
        <div style={{ marginTop: 14, display: "flex", gap: 12, alignItems: "center", justifyContent: "center" }}>
          <Shoe id={SNEAKER} w={70} h={84} r={8} />
          <span style={{ textAlign: "left" }}>
            Court sneaker
            <br />
            <span style={{ fontFamily: FONTS.mono, opacity: 0.7 }}>₹3,490</span>
          </span>
        </div>
      </div>
    </div>
  );
};

/* Laptop screens --------------------------------------------------------- */

/** A news site with a retargeting banner following the shopper around. */
export const AdSite: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = settle(frame, fps, at);
  return (
    <div style={{ height: "100%", background: "#fff", fontFamily: FONTS.text, padding: 24, position: "relative" }}>
      <div style={{ fontFamily: FONTS.display, fontWeight: 700, fontSize: 28 }}>The Daily Commute</div>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} style={{ marginTop: 14, height: 14, width: `${90 - (i % 3) * 15}%`, borderRadius: 7, background: "#eceaf3" }} />
      ))}
      <div style={{ position: "absolute", right: 24, top: 70, width: 300, borderRadius: 14, overflow: "hidden", border: `1px solid ${C.line}`, background: "#fff", opacity: s, transform: `translateX(${(1 - s) * 80}px)` }}>
        <div style={{ fontSize: 11, color: C.ink3, padding: "6px 10px" }}>Sponsored</div>
        <Shoe id={SNEAKER} w={300} h={160} r={0} />
        <div style={{ padding: 12 }}>
          <div style={{ fontWeight: 700 }}>Still thinking about these?</div>
          <div style={{ fontSize: 14, color: C.ink2 }}>Come back for 10% off · Footnote</div>
        </div>
      </div>
    </div>
  );
};

/** The messaging dashboard claiming ₹8.01 crore; optionally splits into real vs anyway. */
export const Dashboard: React.FC<{ countAt: number; splitAt?: number }> = ({ countAt, splitAt }) => {
  const frame = useCurrentFrame();
  const v = 8.01 * progress(frame, countAt, 30);
  const split = splitAt === undefined ? 0 : progress(frame, splitAt, 30);
  return (
    <div style={{ height: "100%", background: "#faf9ff", fontFamily: FONTS.text, padding: 32, color: C.ink }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 18, color: C.ink2 }}>Abandoned-cart flow · this year</span>
        <span style={{ fontSize: 13, padding: "4px 10px", borderRadius: 8, background: "#eeebff", color: C.violet }}>calibrated simulation</span>
      </div>
      <div style={{ fontSize: 22, marginTop: 18, color: C.ink2 }}>Recovered revenue</div>
      <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 96, letterSpacing: "-0.04em", lineHeight: 1 }}>
        ₹{v.toFixed(2)} cr <span style={{ fontSize: 34, color: C.mint }}>▲</span>
      </div>
      <div style={{ display: "flex", height: 70, marginTop: 28, borderRadius: 16, overflow: "hidden", gap: 8 * split }}>
        <div style={{ flex: 2.67, background: split > 0 ? C.mint : C.violet, borderRadius: 16, color: "#fff", display: "flex", alignItems: "center", paddingLeft: 18, fontWeight: 700, fontSize: 22 }}>
          {split > 0.5 ? "₹2.67 cr really added" : ""}
        </div>
        <div style={{ flex: 5.34, background: split > 0 ? `repeating-linear-gradient(135deg,#d7d3ea 0 16px,#cbc6e2 16px 32px)` : C.violet, borderRadius: 16, color: C.ink2, display: "flex", alignItems: "center", paddingLeft: 18, fontWeight: 600, fontSize: 20 }}>
          {split > 0.5 ? "₹5.34 cr would have come back anyway" : ""}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 140, marginTop: 26 }}>
        {[34, 40, 46, 52, 58, 66, 74, 82, 90, 96].map((h, i) => (
          <div key={i} style={{ flex: 1, height: `${h * progress(frame, countAt + i * 2, 16)}%`, borderRadius: 8, background: i === 9 ? C.violet : "#dcd6ff" }} />
        ))}
      </div>
    </div>
  );
};

/** Engineering's path for an offer change: four steps, then back to the start. */
export const PRFlow: React.FC<{ at: number; loopAt: number }> = ({ at, loopAt }) => {
  const frame = useCurrentFrame();
  const steps = ["Edit DISCOUNT = 15 in code", "Open pull request #482", "Waiting for review…", "Deploy to production"];
  const reset = frame >= loopAt;
  const local = reset ? frame - loopAt : frame - at;
  return (
    <div style={{ height: "100%", background: "#0f1115", color: "#e6e6ea", fontFamily: FONTS.mono, padding: 30, fontSize: 22 }}>
      <div style={{ color: "#8b8fa3", fontSize: 16 }}>marketing → engineering · “can we do 15% instead of 10%?”</div>
      {steps.map((s, i) => {
        const on = local >= i * 22;
        const done = local >= i * 22 + 18;
        return (
          <div key={s} style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 22, opacity: on ? 1 : 0.25 }}>
            <span style={{ width: 28, height: 28, borderRadius: 14, display: "grid", placeItems: "center", background: done ? "#2a2f3a" : "transparent", border: "2px solid #3a3f4c" }}>
              {done ? "✓" : on ? "…" : i + 1}
            </span>
            {s}
          </div>
        );
      })}
      {reset && frame < loopAt + 20 && <div style={{ marginTop: 26, color: C.red, fontFamily: FONTS.text, fontWeight: 700, fontSize: 26 }}>↺ again, for every change</div>}
    </div>
  );
};

/** A flag dashboard (drawn for the video): discount_percent edits from 10 to 15 at `editAt`. */
export const FlagsUI: React.FC<{ editAt: number; killAt: number }> = ({ editAt, killAt }) => {
  const frame = useCurrentFrame();
  const value = frame < editAt ? "10" : frame < editAt + 6 ? "1" : "15";
  const saved = progress(frame, editAt + 12, 12);
  const kill = progress(frame, killAt, 12);
  const rows = [
    { name: "nudges_enabled", hint: "kill switch", el: "toggle" },
    { name: "discount_percent", hint: "the offer", el: "value" },
    { name: "nudge_channel", hint: "WhatsApp or email · consent segment", el: "text" },
    { name: "message_cost_whatsapp", hint: "₹ per message", el: "cost" },
  ];
  return (
    <div style={{ height: "100%", display: "flex", fontFamily: FONTS.text, color: C.ink }}>
      <div style={{ width: 200, background: "#f4f2ff", padding: 20, fontSize: 15, color: C.ink2, display: "grid", alignContent: "start", gap: 14 }}>
        <b style={{ color: C.violet, fontSize: 18 }}>Flags</b>
        <span>Segments</span>
        <span>Experiments</span>
        <span>Identities</span>
      </div>
      <div style={{ flex: 1, padding: 26 }}>
        <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 30 }}>Production · flags</div>
        {rows.map((r) => (
          <div key={r.name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 0", borderBottom: `1px solid ${C.line}`, background: r.el === "value" ? `rgba(34,201,147,${0.12 * saved})` : r.el === "toggle" ? `rgba(109,76,255,${0.1 * kill})` : "transparent" }}>
            <span>
              <div style={{ fontFamily: FONTS.mono, fontSize: 20 }}>{r.name}</div>
              <div style={{ fontSize: 14, color: C.ink3 }}>{r.hint}</div>
            </span>
            {r.el === "toggle" && (
              <span style={{ width: 52, height: 30, borderRadius: 15, background: C.mint, position: "relative", boxShadow: kill > 0 ? `0 0 0 ${6 * kill}px ${C.violet}33` : "none" }}>
                <span style={{ position: "absolute", right: 4, top: 4, width: 22, height: 22, borderRadius: 11, background: "#fff" }} />
              </span>
            )}
            {r.el === "value" && (
              <span style={{ fontFamily: FONTS.mono, fontSize: 24, padding: "6px 14px", border: `2px solid ${frame >= editAt - 10 && frame < editAt + 12 ? C.violet : C.line}`, borderRadius: 10, minWidth: 80, textAlign: "right" }}>{value}%</span>
            )}
            {r.el === "text" && <span style={{ fontFamily: FONTS.mono, fontSize: 18 }}>whatsapp</span>}
            {r.el === "cost" && <span style={{ fontFamily: FONTS.mono, fontSize: 18 }}>0.8631</span>}
          </div>
        ))}
        <div style={{ marginTop: 18, display: "inline-flex", gap: 10, alignItems: "center", padding: "10px 16px", borderRadius: 12, background: "#e5f8f1", color: "#127a59", fontWeight: 600, opacity: saved, transform: `translateY(${(1 - saved) * 10}px)` }}>
          <Check size={20} color="#127a59" /> Saved · live on the next abandoned bag · no deploy
        </div>
      </div>
    </div>
  );
};

/** The merchant console: three arms filling up, and the three rule gates. */
export const ConsoleUI: React.FC<{ at: number; gatesAt: number[] }> = ({ at, gatesAt }) => {
  const frame = useCurrentFrame();
  const arms = [
    { n: "holdout", v: 44, c: C.sky },
    { n: "reminder", v: 66, c: C.violet },
    { n: "discount", v: 80, c: C.pink },
  ];
  const gates = ["≥ 50 bags per group", "Hold if opt-outs rise · 90%", "Switch only at 95%"];
  return (
    <div style={{ height: "100%", background: "#fbfbff", fontFamily: FONTS.text, color: C.ink, padding: 30 }}>
      <div style={{ fontSize: 15, color: C.ink3 }}>Experiments › cart_nudge</div>
      <div style={{ fontFamily: FONTS.display, fontWeight: 600, fontSize: 34 }}>Net ₹ per abandoned bag</div>
      <div style={{ display: "grid", gap: 16, marginTop: 20 }}>
        {arms.map((a, i) => {
          const p = progress(frame, at + i * 6, 30);
          return (
            <div key={a.n} style={{ display: "grid", gridTemplateColumns: "140px 1fr 80px", alignItems: "center", gap: 14 }}>
              <span style={{ fontFamily: FONTS.mono, fontSize: 20 }}>{a.n}</span>
              <div style={{ height: 24, borderRadius: 12, background: "#eeecf7" }}>
                <div style={{ width: `${a.v * p}%`, height: "100%", borderRadius: 12, background: a.c }} />
              </div>
              <span style={{ fontFamily: FONTS.mono, fontSize: 20 }}>₹{Math.round(a.v * p)}</span>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: 30, flexWrap: "wrap" }}>
        {gates.map((g, i) => {
          const on = progress(frame, gatesAt[i], 12);
          return (
            <span key={g} style={{ display: "inline-flex", gap: 8, alignItems: "center", padding: "12px 16px", borderRadius: 12, fontWeight: 600, fontSize: 18, background: on > 0.5 ? "#e5f8f1" : "#f0eff6", color: on > 0.5 ? "#127a59" : C.ink3, transform: `scale(${0.94 + 0.06 * on})` }}>
              {on > 0.5 ? <Check size={18} color="#127a59" /> : <span style={{ fontFamily: FONTS.mono }}>{i + 1}</span>}
              {g}
            </span>
          );
        })}
      </div>
      <div style={{ marginTop: 16, fontSize: 14, color: C.ink3 }}>calibrated simulation · 200,000 sessions</div>
    </div>
  );
};

/** Profit over time: flat and sinking before, rising after the switch (illustrative shape). */
export const ProfitChart: React.FC<{ at: number; turnAt: number; width: number; height: number }> = ({ at, turnAt, width, height }) => {
  const frame = useCurrentFrame();
  const before = [0.52, 0.5, 0.49, 0.47, 0.46, 0.44];
  const after = [0.44, 0.5, 0.57, 0.63, 0.7, 0.78];
  const pts = [...before, ...after.slice(1)];
  const drawn = progress(frame, at, 40);
  const turn = progress(frame, turnAt, 50);
  const n = pts.length - 1;
  const visible = Math.max(2, Math.round((before.length - 1) * drawn + (after.length - 1) * turn) + 1);
  const xy = (v: number, i: number) => `${(i / n) * width},${height - v * height}`;
  const path = pts.slice(0, visible).map((v, i) => xy(v, i)).join(" ");
  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="pc" x1="0" x2="1">
          <stop offset="0" stopColor={C.red} />
          <stop offset="0.45" stopColor={C.red} />
          <stop offset="0.55" stopColor={C.violet} />
          <stop offset="1" stopColor={C.mint} />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((g) => (
        <line key={g} x1={0} x2={width} y1={height * g} y2={height * g} stroke={C.line} strokeDasharray="6 8" />
      ))}
      <polyline points={path} fill="none" stroke="url(#pc)" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
      {turn > 0 && <circle cx={(5 / n) * width} cy={height - 0.44 * height} r={12 + 6 * Math.sin(frame / 6)} fill={C.violet} opacity={0.35} />}
      <text x={(5 / n) * width} y={height - 0.44 * height + 46} textAnchor="middle" fontFamily={FONTS.text} fontSize={20} fill={C.violet} opacity={turn}>
        switch to SendLess
      </text>
    </svg>
  );
};

export const gradientBox: React.CSSProperties = { backgroundImage: GRAD, color: "#fff" };
export const tilt = (frame: number, seed: number) => interpolate(Math.sin(frame / 50 + seed), [-1, 1], [-2, 2]);
