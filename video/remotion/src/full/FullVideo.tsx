import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { Fonts } from "../ui";
import { Act1, Act2, Act3, Act4, Act5 } from "./acts";
import { ACTS, ACT_FRAMES, ACT_START, FPS } from "./timeline";

/** The whole deep-dive: five acts, each cut to its ElevenLabs voiceover. 16:9 master. */
export const FullVideo: React.FC = () => {
  const acts = [Act1, Act2, Act3, Act4, Act5];
  return (
    <AbsoluteFill style={{ background: "#0c0824" }}>
      <Fonts />
      {acts.map((Act, i) => (
        <Sequence key={i} from={ACT_START[i]} durationInFrames={ACT_FRAMES[i]}>
          <Act />
          <Sequence from={Math.round(ACTS[i].pre * FPS)}>
            <Audio src={staticFile(ACTS[i].file)} />
          </Sequence>
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
