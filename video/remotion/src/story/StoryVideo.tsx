import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { Fonts } from "../ui";
import { Caption, Shell, Studio } from "./look";
import { SEGMENTS, Segment } from "./narration";
import { SCENES } from "./scenes";

/**
 * Story cuts. One scene per narration segment (public/vo/story/<id>.mp3, ElevenLabs "Hope").
 * Each scene gets a lead-in before the voice and a tail after it; tails are sized so a cut lands
 * exactly on its target length. Captions are burned in and follow the voice.
 */
export const FPS = 30;
const OVERLAP = 10; // scenes cross-dissolve into each other

/** Measured with `afinfo` on the ElevenLabs downloads (seconds). */
const VOICE_SECONDS: Record<string, number> = {
  "priya-intro": 10.45,
  flood: 21.08,
  arjun: 11.08,
  meera: 7.81,
  dev: 9.64,
  problem: 11.23,
  breakthrough: 24.03,
  decide: 16.67,
  channels: 15.07,
  events: 8.52,
  flags: 12.12,
  rule: 11.39,
  tested: 17.01,
  "arjun-after": 12.12,
  "meera-after": 17.48,
  "dev-priya-after": 7.47,
  cta: 18.05,
};

type Cut = { ids: string[]; seconds: number; lead: number };

/** The full story: all 17 scenes, 5:00. */
export const LONG: Cut = { ids: SEGMENTS.map((s) => s.id), seconds: 300, lead: 30 };

/** The submission cut, under 3 minutes: problem, breakthrough, how it works, after, call to action. */
export const SHORT: Cut = {
  ids: ["priya-intro", "flood", "arjun", "problem", "breakthrough", "channels", "flags", "arjun-after", "meera-after", "dev-priya-after", "cta"],
  seconds: 176,
  lead: 20,
};

type Slot = { seg: Segment; voice: number; dur: number; start: number };

export function timeline(cut: Cut): Slot[] {
  const segs = cut.ids.map((id) => {
    const seg = SEGMENTS.find((s) => s.id === id);
    if (!seg) throw new Error(`unknown story segment ${id}`);
    return seg;
  });
  const voice = segs.map((s) => Math.round(VOICE_SECONDS[s.id] * FPS));
  const n = segs.length;
  const spare = cut.seconds * FPS - voice.reduce((a, b) => a + b, 0) - cut.lead * n + OVERLAP * (n - 1);
  if (spare < 0) throw new Error(`cut is too short for its narration by ${-spare} frames`);
  const tail = Math.floor(spare / n);
  const slots: Slot[] = [];
  segs.forEach((seg, i) => {
    const extra = i === n - 1 ? spare - tail * n : 0;
    const dur = cut.lead + voice[i] + tail + extra;
    const start = i === 0 ? 0 : slots[i - 1].start + slots[i - 1].dur - OVERLAP;
    slots.push({ seg, voice: voice[i], dur, start });
  });
  return slots;
}

/** Where sentence `i` of a segment starts, scene-relative, by its share of the characters spoken. */
function cueFor(sentences: string[], voice: number, lead: number) {
  const w = (s: string) => s.length + 6;
  const total = sentences.reduce((a, s) => a + w(s), 0);
  return (i: number) => lead + Math.round((sentences.slice(0, i).reduce((a, s) => a + w(s), 0) / total) * voice);
}

const StoryCut: React.FC<{ cut: Cut }> = ({ cut }) => (
  <AbsoluteFill>
    <Fonts />
    <Studio />
    {timeline(cut).map(({ seg, voice, dur, start }) => {
      const Scene = SCENES[seg.id];
      const cue = cueFor(seg.sentences, voice, cut.lead);
      return (
        <Sequence key={seg.id} from={start} durationInFrames={dur}>
          <Shell duration={dur}>
            <Scene dur={dur} cue={cue} />
          </Shell>
          <Sequence from={cut.lead}>
            <Audio src={staticFile(`vo/story/${seg.id}.mp3`)} />
          </Sequence>
          {seg.sentences.map((text, i) => {
            const from = cue(i);
            const to = i + 1 < seg.sentences.length ? cue(i + 1) : cut.lead + voice;
            return <Caption key={i} text={text} start={from} frames={to - from} />;
          })}
        </Sequence>
      );
    })}
  </AbsoluteFill>
);

export const STORY_FRAMES = LONG.seconds * FPS;
export const SHORT_FRAMES = SHORT.seconds * FPS;
export const StoryVideo: React.FC = () => <StoryCut cut={LONG} />;
export const StoryShort: React.FC = () => <StoryCut cut={SHORT} />;
