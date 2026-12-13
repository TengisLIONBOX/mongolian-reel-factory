import { Easing, interpolate } from "remotion";

/** Cinematic easing curves used everywhere for consistent motion feel. */
export const ease = {
  /** Fast start, long soft landing: reveals, entrances. */
  out: Easing.bezier(0.16, 1, 0.3, 1),
  /** Symmetric, for camera moves and transitions. */
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  /** Gentle, for slow continuous drifts. */
  sine: Easing.bezier(0.37, 0, 0.63, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
} as const;

/** interpolate() with clamping on both sides — the common case. */
export const lerp = (
  frame: number,
  input: readonly number[],
  output: readonly number[],
  easing: (t: number) => number = ease.out,
) => interpolate(frame, input as number[], output as number[], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
