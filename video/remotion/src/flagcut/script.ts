/**
 * The Flagsmith cut's narration: two ElevenLabs takes (public/vo/flag/take.mp3 and take2.mp3), segments
 * separated by paragraph breaks. Segment start times in the take are measured from its pauses (see SEGMENT_STARTS
 * in FlagCut.tsx). Spoken exactly as written. Numbers: README.md and docs/for-retailers.md
 * (calibrated simulation, seed 1) and the live runs.
 */
export type Beat = { id: string; text: string };

export const BEATS: Beat[] = [
  { id: "hook", text: "One abandoned cart. Five messages. WhatsApp, email, SMS, push, and an ad that follows you everywhere." },
  { id: "claim", text: "And the dashboard throws a party. Eight crore rupees recovered! Really?" },
  { id: "truth", text: "Most of those shoppers were coming back anyway. Hold a few back, and the real number is two point six seven crore. A three-times overclaim, paid for in messages, discounts, and customers hitting STOP." },
  { id: "meet", text: "So we built SendLess, on Flagsmith. It turns every abandoned cart into a fair, live A/B test." },
  { id: "how", text: "Here's the loop. When a cart is abandoned, the shop asks Flagsmith one question: what does this shopper get? Flagsmith answers, and the shop sends exactly that. Nothing more." },
  { id: "split", text: "One multivariate flag, cart nudge, splits shoppers three ways. A holdout that gets nothing. A reminder. And a discount. Flagsmith picks the group, keeps it sticky for every shopper, and logs the exposure." },
  { id: "segment", text: "Every shopper is a Flagsmith identity, with traits like WhatsApp consent and cart value. One segment override: no consent? Send email instead." },
  { id: "config", text: "Want ten percent off to become fifteen? Change one remote config value. No deploy. No pull request. Live in seconds." },
  { id: "kill", text: "And if anything goes wrong? One kill switch silences every nudge. Instantly." },
  { id: "events", text: "Then every outcome flows back to Flagsmith as an event. Came back. Ordered. Paid. Opted out. And what the message cost. No spreadsheets. No guessing." },
  { id: "results", text: "Flagsmith Experiments tracks what matters: carts back, orders, and net revenue per cart, with opt-outs and message cost as guardrails. The reminder lifts net revenue fifty-one percent over the holdout. The discount wins on revenue, but only keeps more profit above a twenty-five to thirty-six percent margin." },
  { id: "decide", text: "And SendLess never jumps the gun. A challenger replaces the reminder only with a ninety-five percent chance of earning more. Eighty-seven percent? Not enough. Keep what works, until the data is sure." },
  { id: "retail", text: "Switch it on for your own store, and SendLess tells you, at your volume and your margin, whether your discount makes money or quietly burns it. Pick wrong at a twenty-five percent margin, and it can cost up to twenty-seven lakh rupees a year." },
  { id: "cta", text: "Twelve hundred test shoppers. Zero errors. Send less. Keep more. SendLess, powered by Flagsmith. Grab it on GitHub." },
];

export const TAKE_TEXT = BEATS.map((b) => b.text).join("\n\n");
