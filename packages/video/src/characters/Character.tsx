import React from "react";
import { useVideoConfig } from "remotion";
import type { CharacterDefinition, CharacterPlacement, WordTiming } from "@reel/shared";
import { lerp } from "../theme/easing";
import { useAbsoluteFrame, useNarration, useSceneTime } from "../lib/time";
import { rand } from "../lib/random";
import { CharacterRig } from "./CharacterRig";

const VOWELS = /[аэиоуөүыеёюяaeiou]/gi;

/**
 * Lip-flap from narration word timings: each word opens the mouth once per
 * syllable (vowel). Not phoneme-accurate, but in rhythm with the speech.
 */
export function mouthOpenAt(words: WordTiming[], timeMs: number): number {
  let lo = 0;
  let hi = words.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const w = words[mid]!;
    if (timeMs < w.startMs) hi = mid - 1;
    else if (timeMs > w.endMs) lo = mid + 1;
    else {
      const syllables = Math.max(1, (w.text.match(VOWELS) ?? []).length);
      const p = (timeMs - w.startMs) / Math.max(1, w.endMs - w.startMs);
      return 0.25 + 0.75 * Math.abs(Math.sin(Math.PI * syllables * p));
    }
  }
  return 0;
}

/** Deterministic blink: every ~2.5–4.5 s, 5 frames long. */
function eyeOpenAt(frame: number, seed: string): number {
  let t = 0;
  let k = 0;
  while (t <= frame) {
    const start = t + Math.round(rand(`${seed}-blink-${k}`, 75, 135));
    if (frame >= start && frame < start + 5) return [0.6, 0.15, 0, 0.2, 0.7][frame - start]!;
    t = start + 5;
    k++;
  }
  return 1;
}

const X: Record<CharacterPlacement["position"], number> = { left: 0.3, center: 0.5, right: 0.7 };

export const Character: React.FC<{ def: CharacterDefinition; placement: CharacterPlacement; heightPx?: number; feetY?: number }> = ({
  def,
  placement,
  heightPx = 1180,
  feetY = 0.97,
}) => {
  const { width, height, fps } = useVideoConfig();
  const abs = useAbsoluteFrame();
  const words = useNarration();
  const { frame } = useSceneTime();
  const timeMs = (abs / fps) * 1000;

  const mouth = placement.speaking ? mouthOpenAt(words, timeMs) : 0;
  const breath = Math.sin(abs * 0.075);
  const enterT = lerp(frame, [-8, 22], [0, 1]);

  let tx = 0;
  let ty = 0;
  let opacity = 1;
  if (placement.enter === "rise") {
    ty = (1 - enterT) * 140;
    opacity = enterT;
  } else if (placement.enter === "fade") {
    opacity = enterT;
  } else if (placement.enter === "slide") {
    tx = (1 - enterT) * (placement.position === "right" ? 260 : -260);
    opacity = enterT;
  }

  const w = heightPx / 2;
  const left = X[placement.position] * width - w / 2 + tx;
  const top = feetY * height - heightPx + ty;

  return (
    <div style={{ position: "absolute", left, top, width: w, height: heightPx, opacity }}>
      <CharacterRig
        id={`${def.id}-${placement.position}`}
        def={def}
        state={{
          pose: placement.pose,
          expression: placement.expression,
          mouthOpen: mouth,
          eyeOpen: eyeOpenAt(abs, def.id),
          breath,
          headTilt: Math.sin(abs * 0.03) * 1.6 + mouth * 1.2,
          turn: placement.facing === "left" ? -0.55 : 0.55,
          gestureWave: placement.pose === "gesture" ? Math.sin(abs * 0.09) * 9 : placement.pose === "arms-open" ? Math.sin(abs * 0.05) * 4 : 0,
        }}
      />
    </div>
  );
};
