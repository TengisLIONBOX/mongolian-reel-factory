/**
 * Sound design cues, derived from the same beats that drive the animation so
 * every effect lands on its visual event. Pure and deterministic: the same
 * storyboard always gives the same mix.
 */
import { AudioDesignSchema, type AudioDesign, type Scene, type Storyboard } from "./schema";
import type { Timeline } from "./timeline";

export type SfxName =
  | "tick-1" | "tick-2" | "tick-3" | "tick-4"
  | "pop-1" | "pop-2" | "pop-3"
  | "blip-1" | "blip-2"
  | "whoosh-1" | "whoosh-2"
  | "riser-1"
  | "impact-1" | "impact-2"
  | "chime-1" | "chime-2"
  | "pulse-1" | "pulse-2"
  | "step-1" | "step-2" | "step-3" | "step-4"
  | "shower-1"
  | "key-1" | "key-2" | "key-3";

export interface SfxCue {
  /** Absolute frame where the sound starts. */
  frame: number;
  sound: SfxName;
  /** Linear gain before the SFX bus volume. */
  gain: number;
  /** What the sound accompanies (for review/debugging). */
  reason: string;
  /** For long sounds (water): play this many frames, fading in and out. Default: the whole file, up to 2 s. */
  lengthFrames?: number;
}

/** Effective sound design for a storyboard (style-dependent default). */
export function resolveAudioDesign(storyboard: Storyboard): AudioDesign | null {
  if (storyboard.audio) return storyboard.audio;
  return storyboard.style === "infographic" ? AudioDesignSchema.parse({}) : null;
}

/**
 * Absolute frames at which an explainer scene's elements enter: element i on
 * beatsMs[i]; missing beats are spread over the first 60 % of the scene.
 * ExplainerView uses the same function, so sound and picture share one clock.
 */
export function explainerElementFrames(scene: Scene, sceneStartFrame: number, sceneFrames: number, fps: number): number[] {
  const spec = scene.explainer;
  if (!spec) return [];
  const count =
    spec.kind === "equation" ? spec.terms.length + spec.operators.length : spec.kind === "bars" ? spec.items.length : 1;
  return Array.from({ length: count }, (_, i) => {
    const ms = scene.beatsMs[i];
    if (ms !== undefined) return (ms / 1000) * fps;
    return sceneStartFrame + 6 + (i * sceneFrames * 0.6) / Math.max(1, count);
  });
}

/** Builds every SFX cue for the video. */
export function buildSfxCues(storyboard: Storyboard, timeline: Timeline): SfxCue[] {
  const design = resolveAudioDesign(storyboard);
  if (!design?.sfx) return [];
  const cues: SfxCue[] = [];
  const ticks: SfxName[] = ["tick-1", "tick-2", "tick-3", "tick-4"];
  // Rotate variants and vary gain slightly so repeats never sound identical.
  let n = 0;
  const vary = (base: number) => base * (0.88 + 0.24 * frac(Math.sin(++n * 12.9898) * 43758.5453));
  const clicks = design.sfxPalette === "clicks";
  const push = (frame: number, sound: SfxName, gain: number, reason: string) =>
    cues.push({ frame: Math.max(0, Math.round(frame)), sound, gain: vary(gain), reason });
  // The "clicks" palette keeps only ticks, pops and blips: tonal and airy
  // sounds are swapped for a tap (accents) or dropped (whooshes, impacts).
  const add = (frame: number, sound: SfxName, gain: number, reason: string) => {
    if (!clicks || /^(tick|pop|blip)/.test(sound)) return push(frame, sound, gain, reason);
    if (sound.startsWith("chime")) return push(frame, "pop-3", gain + 0.15, reason);
    if (sound.startsWith("pulse")) return push(frame, "tick-4", gain, reason);
    if (sound === "riser-1") {
      // A run of light taps across the fill instead of a sweep.
      for (let k = 0; k < 5; k++) push(frame + k * 4, ticks[Math.min(3, k >> 1)]!, 0.26 + 0.03 * k, reason);
    }
    // whoosh / impact: no click equivalent, left out.
  };
  let whooshes = 0;
  let blips = 0;

  for (const entry of timeline.entries) {
    const scene = entry.scene;
    const t = entry.transitionIn;
    if (t && t.frames >= 8) add(t.startFrame, whooshes++ % 2 ? "whoosh-2" : "whoosh-1", 0.55, `transition into ${scene.id}`);
    if (scene.layout === "motif") {
      // Foley: quiet real-world sounds for what a figure does on screen. Not
      // clicks, so the palette does not filter them; same clock as MotifView.
      const fps = timeline.fps;
      const F0 = entry.startFrame;
      const len = entry.endFrame - entry.startFrame;
      const beat = (i: number, fallback: number) => (scene.beatsMs[i] !== undefined ? (scene.beatsMs[i]! / 1000) * fps - F0 : fallback);
      const foley = (f: number, sound: SfxName, gain: number, reason: string, lengthFrames?: number) => {
        cues.push({ frame: Math.max(0, Math.round(F0 + f)), sound, gain: vary(gain), reason, lengthFrames });
      };
      switch (scene.motif) {
        case "desk": {
          // Typing while the monitor lines flicker, stopping on the second beat («биш»).
          const stop = beat(1, len * 0.85);
          const keys: SfxName[] = ["key-1", "key-2", "key-3"];
          let k = 0;
          for (let f = 24; f < stop - 2; f += 4 + Math.round(4 * frac(Math.sin(f * 78.233) * 43758.5453))) {
            foley(f, keys[k++ % 3]!, 0.9, `${scene.id} typing`);
          }
          break;
        }
        case "shower": {
          // Water starts with the streaks (MotifView fades them in from beat-10) and runs to the cut.
          const from = beat(0, len * 0.3) - 10;
          foley(from, "shower-1", 0.4, `${scene.id} shower water`, Math.round(len - from + 6));
          break;
        }
        case "walk": {
          // Heel strikes: the leg swing is 0.5·sin(0.16·frame); a foot lands at each extreme.
          const steps: SfxName[] = ["step-1", "step-2", "step-3", "step-4"];
          for (let i = 0; ; i++) {
            const f = (Math.PI / 2 + i * Math.PI) / 0.16;
            if (f > len) break;
            foley(f, steps[i % 4]!, 0.5, `${scene.id} footstep`);
          }
          foley(beat(1, len * 0.55) - 2, "pop-3", 0.35, `${scene.id} idea lights up`);
          break;
        }
        case "ideas": {
          // A soft tap as each point of light ignites (same schedule as the motif).
          const bNew = beat(0, len * 0.2);
          const bIdeas = beat(1, len * 0.4);
          for (let i = 0; i < 7; i++) foley(bNew + i * 4 + (i > 2 ? bIdeas - bNew : 0), ticks[i % 4]!, 0.3, `${scene.id} idea ${i + 1}`);
          break;
        }
      }
      continue;
    }
    if (scene.layout !== "explainer" || !scene.explainer) continue;
    const spec = scene.explainer;
    const frames = explainerElementFrames(scene, entry.startFrame, entry.endFrame - entry.startFrame, timeline.fps);
    if (spec.kicker) add(entry.startFrame, "whoosh-1", 0.3, `${scene.id} kicker`);

    // An element's ongoing sounds (ticks, "done" accents) stop once the next
    // term enters, and stay clear of operator blips: one event heard at a time.
    const opFrames = spec.kind === "equation" ? frames.filter((_, i) => i % 2 === 1) : [];
    const term = (kind: string, F: number, label: string, until = Infinity) => {
      const ok = (f: number) => f < until - 1 && opFrames.every((o) => Math.abs(o - f) > 2);
      switch (kind) {
        case "dots":
          // Grid assembles (pops), then lights up person by person (rising ticks), then links up.
          add(F, "pop-1", 0.5, `${label} grid appears`);
          add(F + 4, "pop-2", 0.38, `${label} grid appears`);
          for (let k = 0; k < 6; k++) if (ok(F + 8 + k * 6)) add(F + 8 + k * 6, ticks[k % 4]!, 0.3 + 0.03 * k, `${label} lights up`);
          if (ok(F + 42)) add(F + 42, "pulse-1", 0.45, `${label} fully lit`);
          break;
        case "number":
          // Counter: dense ticks early, slowing as the ease-out settles, then an accent.
          [0, 1, 2, 3, 5, 7, 10, 14, 19].forEach((d, k) => {
            if (ok(F + d)) add(F + d, ticks[Math.min(3, k >> 1)]!, 0.3 + 0.015 * k, `${label} counts`);
          });
          add(F + 24, "impact-2", 0.45, `${label} value lands`);
          add(F + 24, "chime-1", 0.2, `${label} value lands`);
          break;
        case "goal":
          add(F + 2, "riser-1", 0.7, `${label} ring fills`);
          add(F + 22, "impact-1", 0.55, `${label} goal reached`);
          add(F + 22, "chime-2", 0.42, `${label} goal reached`);
          break;
        case "text":
          add(F, "pop-3", 0.45, `${label} text`);
          break;
      }
    };

    if (spec.kind === "equation") {
      spec.terms.forEach((tm, i) => {
        term(tm.type, frames[i * 2]!, `${scene.id} term ${i + 1}`, frames[i * 2 + 2] ?? Infinity);
        if (i < spec.operators.length && i < spec.terms.length - 1)
          add(frames[i * 2 + 1]!, blips++ % 2 ? "blip-2" : "blip-1", 0.6, `${scene.id} operator ${spec.operators[i]}`);
      });
    } else if (spec.kind === "focus") {
      term(spec.term.type, frames[0]!, `${scene.id} focus`);
    } else if (spec.kind === "headline") {
      add(frames[0]! - 6, "whoosh-2", 0.45, `${scene.id} headline enters`);
      if (spec.highlight.length) add(frames[0]! + 6, "impact-2", 0.3, `${scene.id} key words`);
    } else if (spec.kind === "bars") {
      spec.items.forEach((_, i) => {
        add(frames[i]!, blips++ % 2 ? "blip-2" : "blip-1", 0.4, `${scene.id} bar ${i + 1}`);
        add(frames[i]! + 24, "pulse-2", 0.3, `${scene.id} bar ${i + 1} value`);
      });
    }
  }
  return cues.sort((a, b) => a.frame - b.frame);
}

const frac = (x: number) => x - Math.floor(x);

/**
 * Per-frame music gain multiplier: dips to `duckTo` while the narrator speaks
 * (smooth attack/release), with fade-in and fade-out at the ends.
 */
export function musicEnvelope(
  words: { startMs: number; endMs: number }[],
  durationInFrames: number,
  fps: number,
  duckTo: number,
): number[] {
  const speaking = Array.from({ length: durationInFrames }, (_, f) => {
    const ms = (f / fps) * 1000;
    // Hold 150 ms around words so short gaps inside phrases don't pump.
    return words.some((w) => ms >= w.startMs - 150 && ms <= w.endMs + 150);
  });
  const attack = 1 / (0.25 * fps);
  const release = 1 / (0.7 * fps);
  const fade = Math.max(1, Math.min(1.5 * fps, durationInFrames / 4));
  const out: number[] = [];
  let g = speaking[0] ? duckTo : 1;
  for (let f = 0; f < durationInFrames; f++) {
    const target = speaking[f] ? duckTo : 1;
    g += Math.sign(target - g) * Math.min(Math.abs(target - g), target < g ? attack : release);
    const edge = Math.min(1, f / fade, (durationInFrames - 1 - f) / fade);
    out.push(g * Math.max(0, edge));
  }
  return out;
}
