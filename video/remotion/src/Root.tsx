import React from "react";
import { Composition } from "remotion";
import { CONNECT_FRAMES, ConnectDecide, DECIDE_FRAMES } from "./scenes/ConnectDecide";
import { PROOF_FRAMES, ProofStack } from "./scenes/ProofStack";
import { RACE_FRAMES, RaceSplit } from "./scenes/RaceSplit";
import { FullVideo } from "./full/FullVideo";
import { TOTAL_FRAMES } from "./full/timeline";
import { SHORT_FRAMES, STORY_FRAMES, StoryShort, StoryVideo } from "./story/StoryVideo";
import { THUMB_FRAME, Thumbnail } from "./thumbnail/Thumbnail";
import { Hero } from "./thumbnail/Hero";
import { FLAG_FRAMES, FlagCut } from "./flagcut/FlagCut";
import { FlagThumb, THUMB2_FRAME } from "./thumbnail/FlagThumb";

const FPS = 30;
const ASPECTS = [
  { suffix: "16x9", width: 1920, height: 1080 },
  { suffix: "9x16", width: 1080, height: 1920 },
  { suffix: "1x1", width: 1080, height: 1080 },
] as const;

const SCENES = [
  { id: "RaceSplit", component: RaceSplit, frames: RACE_FRAMES },
  { id: "ConnectDecide", component: ConnectDecide, frames: CONNECT_FRAMES + DECIDE_FRAMES },
  { id: "ProofStack", component: ProofStack, frames: PROOF_FRAMES },
] as const;

/** Every scene in every aspect: e.g. "RaceSplit-16x9", "ProofStack-9x16". Layouts adapt to the frame. */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="FlagThumb" component={FlagThumb} durationInFrames={THUMB2_FRAME + 1} fps={FPS} width={1920} height={1080} />
    <Composition id="FlagCut" component={FlagCut} durationInFrames={FLAG_FRAMES} fps={FPS} width={1920} height={1080} />
    <Composition id="Hero" component={Hero} durationInFrames={1} fps={FPS} width={1920} height={1080} />
    <Composition id="Thumbnail" component={Thumbnail} durationInFrames={THUMB_FRAME + 1} fps={FPS} width={1920} height={1080} />
    <Composition id="StoryShort" component={StoryShort} durationInFrames={SHORT_FRAMES} fps={FPS} width={1920} height={1080} />
    <Composition id="StoryVideo" component={StoryVideo} durationInFrames={STORY_FRAMES} fps={FPS} width={1920} height={1080} />
    <Composition id="FullVideo" component={FullVideo} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
    {SCENES.flatMap((scene) =>
      ASPECTS.map((aspect) => (
        <Composition
          key={`${scene.id}-${aspect.suffix}`}
          id={`${scene.id}-${aspect.suffix}`}
          component={scene.component}
          durationInFrames={scene.frames}
          fps={FPS}
          width={aspect.width}
          height={aspect.height}
        />
      )),
    )}
  </>
);
