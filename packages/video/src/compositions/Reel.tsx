import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { computeTimeline, resolveAudioDesign, ReelPropsSchema, type ReelPropsInput, type TimelineEntry } from "@reel/shared";
import { CaptionTrack } from "../captions/CaptionTrack";
import { FilmGrain, Vignette } from "../atmosphere/Finish";
import { AbsoluteFrameContext, NarrationContext, SceneTimingContext } from "../lib/time";
import { SceneView } from "../scenes/SceneView";
import { MotifView } from "../minimal/Motifs";
import { ExplainerView } from "../infographic/Explainer";
import { info } from "../infographic/style";
import { TRANSITIONS } from "../transitions/transitions";
import { loadFonts } from "../theme/fonts";
import { palette } from "../theme/palette";
import { DebugOverlay } from "./DebugOverlay";
import { SoundDesign } from "../audio/SoundDesign";

loadFonts();

/**
 * The master composition. The voiceover is the clock: duration comes from
 * the storyboard (= voiceover length), scenes are placed on frame-exact
 * boundaries, and transitions are centred on those boundaries.
 */
export const Reel: React.FC<ReelPropsInput> = (raw) => {
  const props = useMemo(() => ReelPropsSchema.parse(raw), [raw]);
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const timeline = useMemo(() => computeTimeline(props.storyboard, fps), [props.storyboard, fps]);
  const minimal = props.storyboard.style === "minimal-noir";
  const infographic = props.storyboard.style === "infographic";
  const audioDesign = useMemo(() => resolveAudioDesign(props.storyboard), [props.storyboard]);
  const background = infographic ? info.bgEdge : minimal ? "#050505" : palette.ink;

  return (
    <AbsoluteFrameContext.Provider value={frame}>
      <NarrationContext.Provider value={props.transcript.words}>
        <AbsoluteFill style={{ backgroundColor: background }}>
          {props.audioSrc && (
            <Audio
              src={/^https?:\/\//.test(props.audioSrc) ? props.audioSrc : staticFile(props.audioSrc)}
              volume={audioDesign?.voiceVolume ?? 1}
            />
          )}
          {audioDesign && <SoundDesign storyboard={props.storyboard} timeline={timeline} design={audioDesign} words={props.transcript.words} />}

          {timeline.entries.map((entry) => (
            <Sequence key={entry.scene.id} from={entry.mountFrom} durationInFrames={entry.mountDuration} name={entry.scene.id}>
              <SceneTimingContext.Provider value={{ leadIn: entry.startFrame - entry.mountFrom, duration: entry.endFrame - entry.startFrame, mounted: entry.mountDuration }}>
                <TransitionWrapper entry={entry} frame={frame}>
                  {entry.scene.layout === "explainer" ? (
                    <ExplainerView scene={entry.scene} />
                  ) : entry.scene.layout === "motif" ? (
                    <MotifView scene={entry.scene} />
                  ) : (
                    <SceneView scene={entry.scene} characters={props.storyboard.characters} />
                  )}
                </TransitionWrapper>
              </SceneTimingContext.Provider>
            </Sequence>
          ))}

          {timeline.entries.map((entry) => {
            const t = entry.transitionIn;
            const Overlay = t ? TRANSITIONS[t.type].Overlay : undefined;
            if (!t || !Overlay) return null;
            return (
              <Sequence key={`tr-${entry.scene.id}`} from={t.startFrame} durationInFrames={t.frames} name={`transition ${t.type}`}>
                <Overlay p={(frame - t.startFrame) / Math.max(1, t.frames - 1)} />
              </Sequence>
            );
          })}

          <Vignette strength={infographic ? 0.45 : minimal ? 0.6 : 0.85} />
          {props.captions.enabled && <CaptionTrack transcript={props.transcript} style={props.captions} variant={infographic ? "cyan" : minimal ? "minimal" : "gold"} />}
          <FilmGrain opacity={infographic ? 0.03 : minimal ? 0.05 : 0.07} />
          {props.debugOverlay && <DebugOverlay timeline={timeline} />}
        </AbsoluteFill>
      </NarrationContext.Provider>
    </AbsoluteFrameContext.Provider>
  );
};

const TransitionWrapper: React.FC<{ entry: TimelineEntry; frame: number; children: React.ReactNode }> = ({ entry, frame, children }) => {
  let style: React.CSSProperties = {};
  const tin = entry.transitionIn;
  const tout = entry.transitionOut;
  if (tin && frame < tin.startFrame + tin.frames) {
    style = TRANSITIONS[tin.type].incoming((frame - tin.startFrame) / Math.max(1, tin.frames - 1));
  } else if (tout && frame >= tout.startFrame) {
    style = TRANSITIONS[tout.type].outgoing((frame - tout.startFrame) / Math.max(1, tout.frames - 1));
  }
  return <AbsoluteFill style={{ ...style, overflow: "hidden" }}>{children}</AbsoluteFill>;
};
