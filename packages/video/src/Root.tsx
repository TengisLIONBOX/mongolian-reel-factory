import React from "react";
import { Composition, Still, type CalculateMetadataFunction } from "remotion";
import { COMPOSITION_ID, REEL_FORMAT, ReelPropsSchema, type ReelPropsInput } from "@reel/shared";
import { Reel } from "./compositions/Reel";
import { CharacterSheet } from "./compositions/CharacterSheet";
import demoStoryboard from "../../../projects/demo/storyboard.json";
import demoTranscript from "../../../projects/demo/transcript.json";

const demoProps = {
  storyboard: demoStoryboard,
  transcript: demoTranscript,
  audioSrc: null,
  debugOverlay: false,
} as unknown as ReelPropsInput;

/** The voiceover length decides the video length. */
const calculateMetadata: CalculateMetadataFunction<ReelPropsInput> = ({ props }) => {
  const parsed = ReelPropsSchema.parse(props);
  return {
    durationInFrames: Math.max(1, Math.round((parsed.storyboard.durationMs / 1000) * REEL_FORMAT.fps)),
    props,
  };
};

export const Root: React.FC = () => (
  <>
    <Composition
      id={COMPOSITION_ID}
      component={Reel}
      width={REEL_FORMAT.width}
      height={REEL_FORMAT.height}
      fps={REEL_FORMAT.fps}
      durationInFrames={REEL_FORMAT.fps * 30}
      defaultProps={demoProps}
      calculateMetadata={calculateMetadata}
    />
    {demoStoryboard.characters.map((c) => (
      <Still
        key={c.id}
        id={`CharacterSheet-${c.id}`}
        component={CharacterSheet}
        width={REEL_FORMAT.width}
        height={REEL_FORMAT.height}
        defaultProps={{ character: c as never }}
      />
    ))}
  </>
);
