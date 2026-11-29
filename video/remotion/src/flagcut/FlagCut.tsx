import React from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Fonts } from "../ui";
import { Backdrop, Caption } from "./kit";
import { BEATS } from "./script";
import { Claim, Hook, LEAD, Meet, SceneProps, Split, Truth } from "./scenesA";
import { Config, Cta, Kill, Results, Segment } from "./scenesB";

/**
 * The Flagsmith cut: one ElevenLabs take (public/vo/flag/take.mp3, "Hope", Eleven v4) played 1.1×
 * faster, sliced per beat so each scene starts on its line. Slice times were measured from the
 * take's pauses.
 */
const FPS = 30;
const RATE = 1.1;
const OVERLAP = 8;
export const FLAG_SECONDS = 118;

/** [start, end] of each beat in the take, seconds. */
const SLICES: Record<string, [number, number]> = {
  hook: [0.05, 6.12],
  claim: [6.4, 12.68],
  truth: [13.1, 25.6],
  meet: [26.33, 33.28],
  split: [33.82, 46.9],
  segment: [47.36, 56.23],
  config: [56.7, 64.62],
  kill: [65.2, 70.0],
  results: [70.66, 88.74],
  cta: [89.2, 97.95],
};

const SCENES: Record<string, React.FC<SceneProps>> = { hook: Hook, claim: Claim, truth: Truth, meet: Meet, split: Split, segment: Segment, config: Config, kill: Kill, results: Results, cta: Cta };

/** Extra visual time after the voice, per beat (relative weights); the rest of the target is shared out. */
const TAIL_WEIGHT: Record<string, number> = { hook: 1, claim: 0.8, truth: 1, meet: 1.2, split: 1.2, segment: 1, config: 1.2, kill: 1.2, results: 1.6, cta: 2 };

type Slot = { id: string; text: string; v: number; dur: number; start: number };

function timeline(): Slot[] {
  const voice = BEATS.map((b) => Math.round(((SLICES[b.id][1] - SLICES[b.id][0]) / RATE) * FPS));
  const used = voice.reduce((a, b) => a + b, 0) + LEAD * BEATS.length - OVERLAP * (BEATS.length - 1);
  const spare = FLAG_SECONDS * FPS - used;
  if (spare < 0) throw new Error(`Flag cut is ${-spare} frames too short for its narration`);
  const wsum = BEATS.reduce((a, b) => a + TAIL_WEIGHT[b.id], 0);
  const tails = BEATS.map((b) => Math.floor((spare * TAIL_WEIGHT[b.id]) / wsum));
  tails[tails.length - 1] += spare - tails.reduce((a, b) => a + b, 0);
  const slots: Slot[] = [];
  BEATS.forEach((b, i) => {
    const dur = LEAD + voice[i] + tails[i];
    const start = i === 0 ? 0 : slots[i - 1].start + slots[i - 1].dur - OVERLAP;
    slots.push({ id: b.id, text: b.text, v: voice[i], dur, start });
  });
  return slots;
}

/** Scene enter (rise + de-blur) and exit (fade + slight zoom) over the shared backdrop. */
const Frame: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const f = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const inP = interpolate(f, [0, 10], [0, 1], clamp);
  const outP = interpolate(f, [dur - OVERLAP, dur], [1, 0], clamp);
  const push = interpolate(f, [0, dur], [1, 1.03]);
  return <AbsoluteFill style={{ opacity: Math.min(inP, outP), transform: `scale(${push * (1.04 - 0.04 * inP)})`, filter: `blur(${(1 - inP) * 10}px)` }}>{children}</AbsoluteFill>;
};

export const FLAG_FRAMES = FLAG_SECONDS * FPS;

export const FlagCut: React.FC = () => (
  <AbsoluteFill>
    <Fonts />
    <Backdrop />
    {timeline().map(({ id, text, v, dur, start }) => {
      const Scene = SCENES[id];
      const [from, to] = SLICES[id];
      return (
        <Sequence key={id} from={start} durationInFrames={dur}>
          <Frame dur={dur}>
            <Scene v={v} />
          </Frame>
          <Sequence from={LEAD}>
            <Audio src={staticFile("vo/flag/take.mp3")} startFrom={Math.round(from * FPS)} endAt={Math.round(to * FPS)} playbackRate={RATE} />
            <Caption text={text} frames={v} />
          </Sequence>
        </Sequence>
      );
    })}
  </AbsoluteFill>
);
