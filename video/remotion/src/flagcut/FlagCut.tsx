import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Fonts } from "../ui";
import { SEGMENTS } from "../story/narration";
import { SCENES as STORY } from "../story/scenes";
import { Backdrop, Caption, Chip, In, K } from "./kit";
import { BEATS } from "./script";
import { LEAD } from "./scenesA";
import { Config, Kill, Segment } from "./scenesB";
import { After, Business, Result, Track } from "./scenesD";
import { VOICE } from "./voicemap";

/**
 * The 3:00 cut. Persona story → Flagsmith at the core → what changed → every store → call to action.
 * The narration runs continuously: each beat's speech chunks (voicemap.ts) are laid back to back with
 * only a breath between lines, at one playback rate chosen so the cut lands on exactly 3:00.
 * Scenes start LEAD frames before their line and crossfade into the next one.
 */
const FPS = 30;
export const FLAG_SECONDS = 180;
export const FLAG_FRAMES = FLAG_SECONDS * FPS;
const INTRO = LEAD / FPS; // the first scene's lead-in, seconds
const OUTRO = 3.2; // end card after the last line, seconds
const BREATH = 0.14; // between beats, seconds
const XFADE = 16; // crossfade, frames

type Kind = "story" | "flag";
const ORDER: { id: string; kind: Kind }[] = [
  { id: "priya-intro", kind: "story" },
  { id: "flood", kind: "story" },
  { id: "arjun", kind: "story" },
  { id: "meera", kind: "story" },
  { id: "dev", kind: "story" },
  { id: "problem", kind: "story" },
  { id: "breakthrough", kind: "story" },
  { id: "decide", kind: "story" },
  { id: "segment", kind: "flag" },
  { id: "channels", kind: "story" },
  { id: "config", kind: "flag" },
  { id: "kill", kind: "flag" },
  { id: "track", kind: "flag" },
  { id: "result", kind: "flag" },
  { id: "after", kind: "flag" },
  { id: "dev-priya-after", kind: "story" },
  { id: "business", kind: "flag" },
  { id: "cta", kind: "story" },
];

const FLAG_SCENES: Record<string, React.FC<{ v: number }>> = { segment: Segment, config: Config, kill: Kill, track: Track, result: Result, after: After, business: Business };

/** What each beat says, for captions and sentence cues. */
const NEW_LINES: Record<string, string[]> = {
  arjun: ["Meet Arjun, who runs growth at Footnote.", "His dashboard takes credit for every sale.", "Every order that came after a message, including Priya's."],
  track: ["Every return, order and opt-out flows back into Flagsmith as an event, and Flagsmith Experiments shows the winner live, on profit, not clicks."],
  result: ["So we put it to the test.", "More than a thousand experimental users went through the live Flagsmith experiment.", "Shoppers who got nothing spent half as much per cart.", "One reminder doubled it, and the discount added half again in revenue, all scored live by Flagsmith."],
  after: ["Here's what changed.", "Arjun finally sees which messages truly add revenue, and budgets on what's real.", "Meera knows when a discount pays, and when a simple reminder keeps more."],
  business: ["And it's not just Footnote.", "Any store with a cart can run the same fair test on Flagsmith, and watch revenue climb while sending less."],
};
const sentencesOf = (id: string): string[] =>
  NEW_LINES[id] ?? SEGMENTS.find((s) => s.id === id)?.sentences ?? [BEATS.find((b) => b.id === id)?.text ?? ""];

const speechSeconds = (id: string) => VOICE[id].chunks.reduce((a, [s, e]) => a + (e - s), 0);
const TOTAL_SPEECH = ORDER.reduce((a, b) => a + speechSeconds(b.id), 0);
const RATE = TOTAL_SPEECH / (FLAG_SECONDS - INTRO - OUTRO - BREATH * (ORDER.length - 1));

type Slot = { id: string; kind: Kind; voiceAt: number; v: number; chunks: { at: number; from: number; to: number; file: string }[] };

function slots(): Slot[] {
  let t = INTRO;
  return ORDER.map(({ id, kind }) => {
    const voiceAt = t;
    const chunks = VOICE[id].chunks.map(([s, e, file]) => {
      const c = { at: t, from: s, to: e, file: file ?? VOICE[id].file };
      t += (e - s) / RATE;
      return c;
    });
    const v = Math.round((t - voiceAt) * FPS);
    t += BREATH;
    return { id, kind, voiceAt, v, chunks };
  });
}

/** Where sentence i starts inside a scene, by its share of the characters spoken. */
const cueFor = (sentences: string[], v: number) => {
  const w = (s: string) => s.length + 4;
  const total = sentences.reduce((a, s) => a + w(s), 0);
  return (i: number) => LEAD + Math.round((sentences.slice(0, i).reduce((a, s) => a + w(s), 0) / total) * v);
};

/** Smooth crossfade: ease in with a small rise, ease out with a slight push. No blur pops. */
const Smooth: React.FC<{ dur: number; first: boolean; last: boolean; children: React.ReactNode }> = ({ dur, first, last, children }) => {
  const f = useCurrentFrame();
  const ease = { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.33, 0, 0.2, 1) } as const;
  const inP = first ? 1 : interpolate(f, [0, XFADE], [0, 1], ease);
  const outP = last ? 1 : interpolate(f, [dur - XFADE, dur], [1, 0], ease);
  return (
    <AbsoluteFill style={{ opacity: Math.min(inP, outP), transform: `translateY(${Math.round((1 - inP) * 16)}px)` }}>
      {children}
    </AbsoluteFill>
  );
};

export const FlagCut: React.FC = () => {
  const list = slots();
  return (
    <AbsoluteFill>
      <Fonts />
      <Backdrop />
      {list.map((s, i) => {
        const from = i === 0 ? 0 : Math.round(s.voiceAt * FPS) - LEAD;
        const next = i + 1 < list.length ? Math.round(list[i + 1].voiceAt * FPS) - LEAD : FLAG_FRAMES;
        const dur = Math.min(FLAG_FRAMES - from, next - from + (i + 1 < list.length ? XFADE : 0));
        const sentences = sentencesOf(s.id);
        const cue = cueFor(sentences, s.v);
        const StoryScene = STORY[s.id];
        const FlagScene = FLAG_SCENES[s.id];
        return (
          <Sequence key={s.id} from={from} durationInFrames={dur}>
            <Smooth dur={dur} first={i === 0} last={i === list.length - 1}>
              {s.kind === "story" ? <StoryScene dur={dur} cue={cue} /> : <FlagScene v={s.v} />}
              {i === 0 && (
                <In at={6} from="down" style={{ left: 0, right: 0, top: 44, display: "flex", justifyContent: "center" }}>
                  <Chip color={K.violet} size={28}>
                    👟 Footnote · our example shoe store
                  </Chip>
                </In>
              )}
            </Smooth>
            <Sequence from={LEAD} durationInFrames={s.v + 6}>
              <Caption text={sentences.join(" ")} frames={s.v} />
            </Sequence>
          </Sequence>
        );
      })}
      {list.flatMap((s) =>
        s.chunks.map((c, k) => (
          <Sequence key={`${s.id}-${k}`} from={Math.round(c.at * FPS)} durationInFrames={Math.ceil(((c.to - c.from) / RATE) * FPS) + 1}>
            <Audio src={staticFile(`vo/${c.file}.mp3`)} startFrom={Math.round(c.from * FPS)} endAt={Math.round(c.to * FPS)} playbackRate={RATE} />
          </Sequence>
        )),
      )}
    </AbsoluteFill>
  );
};
