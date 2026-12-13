import { createContext, useContext } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { WordTiming } from "@reel/shared";

/** Absolute frame of the whole Reel (Sequences make useCurrentFrame relative). */
export const AbsoluteFrameContext = createContext<number>(0);
export const useAbsoluteFrame = () => useContext(AbsoluteFrameContext);

/** Narration word timings, for lip-sync and audio-reactive accents. */
export const NarrationContext = createContext<WordTiming[]>([]);
export const useNarration = () => useContext(NarrationContext);

export interface SceneTiming {
  /** Frames the scene is mounted before its boundary (incoming transition lead-in). */
  leadIn: number;
  /** Frames between the scene's own boundaries. */
  duration: number;
  /** Total mounted frames (lead-in + duration + outgoing overlap). */
  mounted: number;
}
export const SceneTimingContext = createContext<SceneTiming | null>(null);

/**
 * Time inside a scene.
 *  - `frame` is 0 at the scene boundary (negative during the incoming transition),
 *  - `motion` runs 0..1 across the whole mounted span so camera moves never
 *    freeze during transitions.
 */
export function useSceneTime() {
  const local = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const timing = useContext(SceneTimingContext) ?? { leadIn: 0, duration: durationInFrames, mounted: durationInFrames };
  return {
    ...timing,
    frame: local - timing.leadIn,
    motion: Math.min(1, Math.max(0, local / Math.max(1, timing.mounted - 1))),
  };
}
