import React, { useMemo } from "react";
import { Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { buildSfxCues, musicEnvelope, type AudioDesign, type Storyboard, type Timeline, type WordTiming } from "@reel/shared";

/**
 * SFX and music layers under the voice-over. Remotion mixes every <Audio>
 * into the final AAC track. Each layer has its own volume (AudioDesign);
 * music ducks while the narrator speaks; everything fades out at the end so
 * no sound is cut off abruptly.
 */
export const SoundDesign: React.FC<{ storyboard: Storyboard; timeline: Timeline; design: AudioDesign; words: WordTiming[] }> = ({
  storyboard,
  timeline,
  design,
  words,
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  const cues = useMemo(() => buildSfxCues(storyboard, timeline), [storyboard, timeline]);
  const envelope = useMemo(
    () => musicEnvelope(words, durationInFrames, fps, design.duckTo),
    [words, durationInFrames, fps, design.duckTo],
  );
  // SFX bus fade over the last 0.4 s, so tails (chimes, impacts) never cut off.
  // Long sounds (water) fade in over 0.25 s and out over 0.3 s.
  const edgeFade = (f: number, len: number) => Math.max(0, Math.min(1, f / (0.25 * fps), (len - 1 - f) / (0.3 * fps)));
  const busFade = (absFrame: number) => Math.max(0, Math.min(1, (durationInFrames - 1 - absFrame) / (0.4 * fps)));

  return (
    <>
      {design.music && design.musicVolume > 0 && (
        <Audio
          src={staticFile(`audio/music/${design.music}.mp3`)}
          loop
          volume={(f) => design.musicVolume * (envelope[Math.min(envelope.length - 1, Math.max(0, f))] ?? 0)}
        />
      )}
      {design.sfx &&
        design.sfxVolume > 0 &&
        cues.map((cue, i) => (
          <Sequence
            key={i}
            from={cue.frame}
            durationInFrames={Math.max(1, Math.min(cue.lengthFrames ?? 2 * fps, durationInFrames - cue.frame))}
            name={`sfx ${cue.sound}`}
            layout="none"
          >
            <Audio
              src={staticFile(`audio/sfx/${cue.sound}.wav`)}
              loop={cue.lengthFrames !== undefined}
              volume={(f) => cue.gain * design.sfxVolume * busFade(cue.frame + f) * (cue.lengthFrames ? edgeFade(f, cue.lengthFrames) : 1)}
            />
          </Sequence>
        ))}
    </>
  );
};
