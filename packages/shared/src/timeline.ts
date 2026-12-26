/**
 * The voiceover is the master clock. This module turns a millisecond-based
 * storyboard into frame-exact render instructions.
 *
 * Transition model: every transition is CENTERED on the scene boundary. For a
 * boundary at frame B with a transition of D frames, the outgoing scene stays
 * on screen until B + D/2 and the incoming scene appears from B - D/2. This
 * means:
 *   - total duration == voiceover duration (transitions never shorten it),
 *   - each scene's visual midpoint stays aligned with its narration,
 *   - scene content can be authored against its own [startMs, endMs] window.
 *
 * (We intentionally do not use <TransitionSeries>, whose overlapping
 * transitions shorten the total and would drift away from the audio.)
 */
import type { Scene, Storyboard, TransitionType } from "./schema";

export interface TransitionWindow {
  type: TransitionType;
  /** Total frames of the transition (0 for a cut). */
  frames: number;
  /** Absolute frame where the transition starts. */
  startFrame: number;
}

export interface TimelineEntry {
  scene: Scene;
  index: number;
  /** Absolute frame of the scene boundary at which this scene "owns" the screen. */
  startFrame: number;
  endFrame: number;
  /** Absolute frame at which the scene is first mounted (includes incoming transition lead-in). */
  mountFrom: number;
  /** Frames the scene is mounted for (includes both transition overlaps). */
  mountDuration: number;
  transitionIn: TransitionWindow | null;
  transitionOut: TransitionWindow | null;
}

export interface Timeline {
  fps: number;
  durationInFrames: number;
  entries: TimelineEntry[];
}

export const msToFrame = (ms: number, fps: number): number => Math.round((ms / 1000) * fps);
export const frameToMs = (frame: number, fps: number): number => (frame / fps) * 1000;

/** Never let a transition eat more than this fraction of either adjacent scene. */
const MAX_TRANSITION_SHARE = 0.5;

export function computeTimeline(storyboard: Storyboard, fps: number): Timeline {
  const durationInFrames = Math.max(1, msToFrame(storyboard.durationMs, fps));
  const scenes = storyboard.scenes;

  // Boundaries in frames (scene i spans boundaries[i]..boundaries[i+1]).
  const boundaries = scenes.map((s) => msToFrame(s.startMs, fps));
  boundaries[0] = 0;
  boundaries.push(durationInFrames);

  // Transition length at each internal boundary k (between scene k-1 and k).
  const transitionFrames: number[] = scenes.map((scene, k) => {
    if (k === 0) return 0;
    const t = scene.transitionIn;
    if (t.type === "cut") return 0;
    const prevLen = boundaries[k]! - boundaries[k - 1]!;
    const nextLen = boundaries[k + 1]! - boundaries[k]!;
    const limit = Math.floor(Math.min(prevLen, nextLen) * MAX_TRANSITION_SHARE);
    // Even number of frames so the window splits cleanly around the boundary.
    const frames = Math.min(msToFrame(t.durationMs, fps), limit);
    return Math.max(0, frames - (frames % 2));
  });

  const entries: TimelineEntry[] = scenes.map((scene, i) => {
    const startFrame = boundaries[i]!;
    const endFrame = boundaries[i + 1]!;
    const inFrames = transitionFrames[i] ?? 0;
    const outFrames = i + 1 < scenes.length ? transitionFrames[i + 1] ?? 0 : 0;
    const mountFrom = startFrame - inFrames / 2;
    const mountTo = endFrame + outFrames / 2;
    return {
      scene,
      index: i,
      startFrame,
      endFrame,
      mountFrom,
      mountDuration: Math.max(1, mountTo - mountFrom),
      transitionIn:
        i === 0 || inFrames === 0
          ? null
          : { type: scene.transitionIn.type, frames: inFrames, startFrame: startFrame - inFrames / 2 },
      transitionOut:
        outFrames === 0
          ? null
          : { type: scenes[i + 1]!.transitionIn.type, frames: outFrames, startFrame: endFrame - outFrames / 2 },
    };
  });

  return { fps, durationInFrames, entries };
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export interface StoryboardIssue {
  severity: "error" | "warning";
  sceneId?: string;
  message: string;
}

/** Tolerance for floating point / rounding when comparing boundaries. */
const EPSILON_MS = 1;
export const MIN_SCENE_MS = 1200;
export const MAX_SCENE_MS = 12000;

/**
 * Checks the storyboard against the master timeline: scenes must be contiguous,
 * start at 0 and end exactly at the end of the voiceover.
 */
export function validateStoryboard(storyboard: Storyboard, audioDurationMs?: number): StoryboardIssue[] {
  const issues: StoryboardIssue[] = [];
  const { scenes } = storyboard;
  const expectedEnd = audioDurationMs ?? storyboard.durationMs;

  if (audioDurationMs !== undefined && Math.abs(storyboard.durationMs - audioDurationMs) > EPSILON_MS) {
    issues.push({
      severity: "error",
      message: `Storyboard duration ${storyboard.durationMs}ms does not match voiceover ${audioDurationMs}ms.`,
    });
  }

  const first = scenes[0];
  if (first && Math.abs(first.startMs) > EPSILON_MS) {
    issues.push({ severity: "error", sceneId: first.id, message: `First scene must start at 0ms (starts at ${first.startMs}ms).` });
  }
  const last = scenes[scenes.length - 1];
  if (last && Math.abs(last.endMs - expectedEnd) > EPSILON_MS) {
    issues.push({ severity: "error", sceneId: last.id, message: `Last scene must end at ${expectedEnd}ms (ends at ${last.endMs}ms).` });
  }

  const ids = new Set<string>();
  const characterIds = new Set(storyboard.characters.map((c) => c.id));

  scenes.forEach((scene, i) => {
    if (ids.has(scene.id)) issues.push({ severity: "error", sceneId: scene.id, message: "Duplicate scene id." });
    ids.add(scene.id);

    const len = scene.endMs - scene.startMs;
    if (len <= 0) {
      issues.push({ severity: "error", sceneId: scene.id, message: "Scene ends before it starts." });
    } else if (len < MIN_SCENE_MS) {
      issues.push({ severity: "warning", sceneId: scene.id, message: `Scene is very short (${Math.round(len)}ms).` });
    } else if (len > MAX_SCENE_MS) {
      issues.push({ severity: "warning", sceneId: scene.id, message: `Scene is long (${Math.round(len)}ms); consider splitting for pacing.` });
    }

    const next = scenes[i + 1];
    if (next) {
      const gap = next.startMs - scene.endMs;
      if (gap > EPSILON_MS) issues.push({ severity: "error", sceneId: next.id, message: `Gap of ${Math.round(gap)}ms before this scene.` });
      if (gap < -EPSILON_MS) issues.push({ severity: "error", sceneId: next.id, message: `Overlaps previous scene by ${Math.round(-gap)}ms.` });
    }

    for (const placement of scene.characters) {
      if (!characterIds.has(placement.characterId)) {
        issues.push({ severity: "error", sceneId: scene.id, message: `Unknown character "${placement.characterId}".` });
      }
    }
    if (scene.layout === "character" && scene.characters.length === 0) {
      issues.push({ severity: "error", sceneId: scene.id, message: "Character layout requires at least one character." });
    }
    if (scene.layout === "motion-graphic" && !scene.graphic) {
      issues.push({ severity: "error", sceneId: scene.id, message: "Motion-graphic layout requires a graphic." });
    }
    if (scene.layout === "explainer" && !scene.explainer) {
      issues.push({ severity: "error", sceneId: scene.id, message: "Explainer layout requires an explainer spec." });
    }
    if (scene.layout === "motif" && !scene.motif) {
      issues.push({ severity: "error", sceneId: scene.id, message: "Motif layout requires a motif." });
    }
    if (scene.layout === "title" && !scene.title) {
      issues.push({ severity: "error", sceneId: scene.id, message: "Title layout requires a title." });
    }
  });

  return issues;
}
