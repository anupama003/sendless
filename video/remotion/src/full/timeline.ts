/**
 * The voiceover drives the edit. Each act is one ElevenLabs file (public/vo/actN.mp3, voice
 * "Jack John", Eleven v4). Sentence start times are estimated from character counts, which is
 * close enough for picture changes: speech rate is steady within one take.
 */
export const FPS = 30;

type ActDef = { file: string; seconds: number; pre: number; post: number; sentences: string[] };

export const ACTS: ActDef[] = [
  {
    file: "vo/act1.mp3",
    seconds: 47.65,
    pre: 0.6,
    post: 1.4,
    sentences: [
      "Right now, somewhere, a shopper is getting this message.",
      "Seven in ten online carts are abandoned.",
      "So every shop sends a reminder, and the dashboard says it worked.",
      "But that number counts everyone who came back, including people who were coming back anyway.",
      "And the discount? They got that too.",
      "Changing the offer means a code change, a review and a deploy.",
      "Proving it works needs a holdout most tools only give the biggest stores.",
      "So teams guess, and the guess ships.",
      "What if every abandoned bag ran a fair test, all by itself?",
      "This is Footnote, a demo shoe shop running SendLess on Flagsmith.",
      "One idea: every abandoned bag gets nothing, a reminder, or a reminder with ten percent off, and the shop keeps whichever earns the most money.",
    ],
  },
  {
    file: "vo/act2.mp3",
    seconds: 38.53,
    pre: 0.6,
    post: 1.4,
    sentences: [
      "Many teams still change offers and measure them the old way.",
      "Here's what that actually looks like in practice.",
      "On the left, the offer lives in code: edit it, open a pull request, wait for review, build, deploy, check.",
      "Halfway through, the brief changes to fifteen percent.",
      "Left: back to step one.",
      "Right: change one value, and the next abandoned bag gets it.",
      "No deploy. No restart.",
      "Same goal, different math.",
      "The offer is a setting.",
      "Lift is measured against a holdout.",
      "One switch stops every message.",
      "And the winner is picked by a rule written down before the first shopper.",
    ],
  },
  {
    file: "vo/act3.mp3",
    seconds: 66.43,
    pre: 0.6,
    post: 1.4,
    sentences: [
      "Setup is one environment key.",
      "Footnote's server reads every flag from Flagsmith; the key stays in an env file, out of the browser and out of the repo.",
      "Start the shop, and it confirms it's reading live flags.",
      "Four flags run the whole thing: a kill switch, the size of the offer, what a WhatsApp costs, and which channel to use.",
      "A segment respects consent: anyone who didn't opt in to WhatsApp gets email instead.",
      "The experiment splits abandoned bags three ways, and tracks five metrics, including what each message cost.",
      "We pushed nine hundred calibrated shoppers through the live experiment, then a crowd of three hundred through the public link.",
      "Zero errors.",
      "Two decisions run with nobody watching.",
      "For each bag: is messaging on, did they consent, which arm? It's recorded before anything is sent.",
      "For the experiment: fifty bags per arm, hold anything that drives opt-outs, and switch only at ninety-five percent confidence.",
      "Then SendLess delivers the message, and every tap, return, order and opt-out flows back to Flagsmith.",
      "The loop closes on its own.",
    ],
  },
  {
    file: "vo/act4.mp3",
    seconds: 40.05,
    pre: 0.6,
    post: 1.4,
    sentences: [
      "We didn't have customers, so we built the next best thing: a shopper population calibrated to published research.",
      "Two hundred thousand shopping sessions, tuned until they reproduce Klaviyo's published open, click, order and unsubscribe rates.",
      "Then we asked the money question.",
      "Dashboards overcount a reminder up to three times.",
      "And a ten percent discount only beats a plain reminder above roughly a quarter to a third gross margin.",
      "Below that, a plain reminder keeps more.",
      "Product changes the offer without a deploy.",
      "Engineering gets three SDK calls and a clean log.",
      "Growth budgets on profit, not on what the dashboard claims.",
    ],
  },
  {
    file: "vo/act5.mp3",
    seconds: 15.96,
    pre: 0.6,
    post: 3.4,
    sentences: [
      "Send the message only when it pays.",
      "Know the real lift.",
      "Change the offer without touching the code.",
      "Connect Flagsmith.",
      "Set the rule.",
      "Let SendLess send and score.",
      "It's open source.",
      "Point it at your store, and let your shoppers decide.",
    ],
  },
];

const f = (seconds: number) => Math.round(seconds * FPS);

/** First frame of each act in the whole video. */
export const ACT_START: number[] = ACTS.reduce<number[]>((starts, act, i) => {
  starts.push(i === 0 ? 0 : starts[i - 1] + f(ACTS[i - 1].pre + ACTS[i - 1].seconds + ACTS[i - 1].post));
  return starts;
}, []);

export const ACT_FRAMES: number[] = ACTS.map((a) => f(a.pre + a.seconds + a.post));

export const TOTAL_FRAMES = ACT_START[ACT_START.length - 1] + ACT_FRAMES[ACT_FRAMES.length - 1];

/** Frame, within its act, where sentence `i` of act `a` begins (by share of characters spoken). */
export function cue(a: number, i: number): number {
  const act = ACTS[a];
  const weight = (s: string) => s.length + 12; // + a little for the pause after each sentence
  const total = act.sentences.reduce((sum, s) => sum + weight(s), 0);
  const before = act.sentences.slice(0, i).reduce((sum, s) => sum + weight(s), 0);
  return f(act.pre + (before / total) * act.seconds);
}
