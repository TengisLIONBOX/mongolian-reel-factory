import type { Transcript, WordTiming } from "@reel/shared";
import { pauseAfter, syllableWeight, tokenize, type PauseKind } from "../text/mongolian";
import { ProviderNotEnabledError, type TranscriptionProvider } from "./provider";

export interface EstimateOptions {
  /** Silence before the first word. */
  leadInMs?: number;
  /** Silence after the last word. */
  tailMs?: number;
}

const PAUSE_MS: Record<PauseKind, number> = { none: 0, comma: 220, sentence: 480, paragraph: 800 };

/**
 * Estimates word timings for a user-supplied script spread across the
 * voiceover duration, weighting words by syllables and inserting pauses at
 * punctuation. The result is marked `timing: "estimated"`: it is good enough
 * for storyboarding and previews, and is replaced by measured timings
 * (ASR or forced alignment of the script) before the final render.
 */
export function estimateTimingsFromScript(script: string, durationMs: number, opts: EstimateOptions = {}): Transcript {
  const leadIn = opts.leadInMs ?? 250;
  const tail = opts.tailMs ?? 400;

  const paragraphs = script.split(/\n\s*\n/).map((p) => tokenize(p)).filter((p) => p.length > 0);
  const words: { text: string; weight: number; pause: PauseKind }[] = [];
  paragraphs.forEach((para, pi) => {
    para.forEach((text, wi) => {
      const lastInPara = wi === para.length - 1;
      const isLast = lastInPara && pi === paragraphs.length - 1;
      words.push({
        text,
        weight: syllableWeight(text),
        pause: isLast ? "none" : pauseAfter(text, lastInPara),
      });
    });
  });
  if (words.length === 0) throw new Error("Script contains no words.");

  const available = Math.max(0, durationMs - leadIn - tail);
  let pauseTotal = words.reduce((sum, w) => sum + PAUSE_MS[w.pause], 0);
  // Pauses may take at most 30% of the speaking window.
  const pauseScale = pauseTotal > available * 0.3 ? (available * 0.3) / pauseTotal : 1;
  pauseTotal *= pauseScale;

  const totalWeight = words.reduce((sum, w) => sum + w.weight, 0);
  const msPerWeight = (available - pauseTotal) / totalWeight;

  const timings: WordTiming[] = [];
  let t = leadIn;
  for (const w of words) {
    const len = w.weight * msPerWeight;
    timings.push({ text: w.text, startMs: round(t), endMs: round(t + len), confidence: null });
    t += len + PAUSE_MS[w.pause] * pauseScale;
  }

  return {
    language: "mn",
    source: "manual-script",
    timing: "estimated",
    text: words.map((w) => w.text).join(" "),
    words: timings,
    durationMs,
  };
}

const round = (n: number) => Math.round(n * 10) / 10;

export const manualScriptProvider: TranscriptionProvider = {
  id: "manual-script",
  label: "Manual script (estimated timing)",
  paid: false,
  requiredEnv: [],
  async transcribe(input) {
    if (!input.script) throw new ProviderNotEnabledError("manual-script", "no script was supplied.");
    return estimateTimingsFromScript(input.script, input.durationMs);
  },
};
