import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { Fonts } from "../ui";
import { Caption, Shell, Studio } from "./look";
import { SEGMENTS } from "./narration";
import { SCENES } from "./scenes";

/**
 * The 5-minute story cut. One scene per narration segment (public/vo/story/<id>.mp3, ElevenLabs "Hope").
 * Each scene gets a lead-in before the voice and a tail after it; tails are sized so the cut lands on 300 s.
 */
export const FPS = 30;
export const STORY_FRAMES = 300 * FPS;
const LEAD = 30; // motion before the voice starts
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

const voiceFrames = SEGMENTS.map((s) => Math.round(VOICE_SECONDS[s.id] * FPS));
const spare = STORY_FRAMES - voiceFrames.reduce((a, b) => a + b, 0) - LEAD * SEGMENTS.length + OVERLAP * (SEGMENTS.length - 1);
const TAIL = Math.floor(spare / SEGMENTS.length);

export const TIMELINE = SEGMENTS.map((seg, i) => {
  const extra = i === SEGMENTS.length - 1 ? spare - TAIL * SEGMENTS.length : 0;
  return { seg, voice: voiceFrames[i], dur: LEAD + voiceFrames[i] + TAIL + extra };
}).reduce<{ seg: (typeof SEGMENTS)[number]; voice: number; dur: number; start: number }[]>((acc, s, i) => {
  const start = i === 0 ? 0 : acc[i - 1].start + acc[i - 1].dur - OVERLAP;
  acc.push({ ...s, start });
  return acc;
}, []);

/** Where sentence `i` of a segment starts, scene-relative, by its share of the characters spoken. */
function cueFor(sentences: string[], voice: number) {
  const w = (s: string) => s.length + 6;
  const total = sentences.reduce((a, s) => a + w(s), 0);
  return (i: number) => LEAD + Math.round((sentences.slice(0, i).reduce((a, s) => a + w(s), 0) / total) * voice);
}

export const StoryVideo: React.FC = () => (
  <AbsoluteFill>
    <Fonts />
    <Studio />
    {TIMELINE.map(({ seg, voice, dur, start }) => {
      const Scene = SCENES[seg.id];
      const cue = cueFor(seg.sentences, voice);
      return (
        <Sequence key={seg.id} from={start} durationInFrames={dur}>
          <Shell duration={dur}>
            <Scene dur={dur} cue={cue} />
          </Shell>
          <Sequence from={LEAD}>
            <Audio src={staticFile(`vo/story/${seg.id}.mp3`)} />
          </Sequence>
          {seg.sentences.map((text, i) => {
            const from = cue(i);
            const to = i + 1 < seg.sentences.length ? cue(i + 1) : LEAD + voice;
            return <Caption key={i} text={text} start={from} frames={to - from} />;
          })}
        </Sequence>
      );
    })}
  </AbsoluteFill>
);
