import type { Transcript, WordTiming } from "@reel/shared";
import { syllableWeight, tokenize } from "../text/mongolian";

export interface SpeechSegment {
  startMs: number;
  endMs: number;
}

interface Gap {
  startMs: number;
  endMs: number;
}

/**
 * Free timing without any speech recogniser: anchors the script to the pauses
 * measured in the voiceover (ffmpeg silencedetect).
 *
 * A dynamic program matches pauses to word boundaries so that the speech time
 * between consecutive anchors matches the script's syllable weight, preferring
 * pauses at sentence ends and commas. Words are then spread over the actual
 * speech time between anchors, skipping any pause inside a phrase.
 *
 * Much better than a uniform estimate, not as exact as Whisper word timestamps.
 */
export function alignScriptToSilences(script: string, durationMs: number, speech: SpeechSegment[]): Transcript {
  const words = tokenize(script.replace(/\n/g, " "));
  if (words.length === 0) throw new Error("Script contains no words.");
  if (speech.length === 0) throw new Error("No speech detected in the voiceover.");

  const weights = words.map(syllableWeight);
  const prefix = [0];
  for (const w of weights) prefix.push(prefix[prefix.length - 1]! + w);
  const totalWeight = prefix[prefix.length - 1]!;

  // Gaps between speech segments are the candidate anchors.
  const gaps: Gap[] = speech.slice(1).map((s, i) => ({ startMs: speech[i]!.endMs, endMs: s.startMs }));
  const speechStart = speech[0]!.startMs;
  const speechEnd = speech[speech.length - 1]!.endMs;

  // Speech-only time between two time points (excludes gaps fully inside).
  const speechBetween = (a: number, b: number) => {
    let t = b - a;
    for (const g of gaps) if (g.startMs >= a && g.endMs <= b) t -= g.endMs - g.startMs;
    return Math.max(0, t);
  };
  const totalSpeech = speechBetween(speechStart, speechEnd);
  const msPerWeight = totalSpeech / totalWeight;

  // Boundary k = between word k-1 and word k (1..n-1).
  const punct = (k: number) => {
    const w = words[k - 1]!;
    if (/[.!?…]["»”)]*$/.test(w)) return "sentence";
    if (/[,;:—–]["»”)]*$/.test(w)) return "clause";
    return "none";
  };
  const boundaryPenalty = { sentence: 0, clause: 0.08, none: 0.35 } as const;
  const skipPenalty = { sentence: 0.6, clause: 0.06, none: 0 } as const;
  const segCost = (expectedMs: number, actualMs: number) => {
    const err = (actualMs - expectedMs) / 1000;
    return (err * err) / Math.max(0.6, expectedMs / 1000);
  };

  // Anchor nodes: start (gap -1, boundary 0), each (gap g, boundary k), end (gap G, boundary n).
  const n = words.length;
  const G = gaps.length;
  type Node = { g: number; k: number; time: number; timeEnd: number };
  const nodes: Node[] = [{ g: -1, k: 0, time: speechStart, timeEnd: speechStart }];
  for (let g = 0; g < G; g++) for (let k = 1; k < n; k++) nodes.push({ g, k, time: gaps[g]!.startMs, timeEnd: gaps[g]!.endMs });
  nodes.push({ g: G, k: n, time: speechEnd, timeEnd: speechEnd });

  const best = new Array<number>(nodes.length).fill(Infinity);
  const prev = new Array<number>(nodes.length).fill(-1);
  best[0] = 0;
  for (let j = 1; j < nodes.length; j++) {
    const b = nodes[j]!;
    for (let i = 0; i < j; i++) {
      const a = nodes[i]!;
      if (!(a.g < b.g && a.k < b.k) || best[i] === Infinity) continue;
      const expected = (prefix[b.k]! - prefix[a.k]!) * msPerWeight;
      const actual = speechBetween(a.timeEnd, b.time);
      let cost = best[i]! + segCost(expected, actual);
      // Gaps skipped between a and b (pause inside a phrase): mild penalty by length.
      for (let g = a.g + 1; g < b.g; g++) cost += 1.5 * ((gaps[g]!.endMs - gaps[g]!.startMs) / 1000);
      // Punctuation boundaries crossed without a pause.
      for (let k = a.k + 1; k < b.k; k++) cost += skipPenalty[punct(k)];
      if (b.k < n) cost += boundaryPenalty[punct(b.k)];
      if (cost < best[j]!) {
        best[j] = cost;
        prev[j] = i;
      }
    }
  }

  // Trace anchors.
  const chain: Node[] = [];
  for (let j = nodes.length - 1; j >= 0; j = prev[j]!) {
    chain.unshift(nodes[j]!);
    if (j === 0) break;
  }

  const timings: WordTiming[] = [];
  for (let c = 0; c < chain.length - 1; c++) {
    const a = chain[c]!;
    const b = chain[c + 1]!;
    placeWords(words, weights, a.k, b.k, a.timeEnd, b.time, gaps, timings);
  }

  return {
    language: "mn",
    source: "script+silence",
    timing: "anchored",
    text: words.join(" "),
    words: timings,
    durationMs,
  };
}

/** Spreads words [k0,k1) over speech time in [t0,t1], warping across pauses inside the span. */
function placeWords(words: string[], weights: number[], k0: number, k1: number, t0: number, t1: number, gaps: Gap[], out: WordTiming[]) {
  const inner = gaps.filter((g) => g.startMs >= t0 && g.endMs <= t1);
  const speechLen = t1 - t0 - inner.reduce((s, g) => s + g.endMs - g.startMs, 0);
  const total = weights.slice(k0, k1).reduce((s, w) => s + w, 0);
  // Map "speech-only" offset → real time.
  const toReal = (offset: number) => {
    let t = t0 + offset;
    for (const g of inner) if (t >= g.startMs) t += g.endMs - g.startMs;
    return t;
  };
  let acc = 0;
  for (let k = k0; k < k1; k++) {
    const start = toReal((acc / total) * speechLen);
    acc += weights[k]!;
    const end = toReal((acc / total) * speechLen - 0.001);
    out.push({ text: words[k]!, startMs: Math.round(start), endMs: Math.round(Math.max(end, start + 60)), confidence: null });
  }
}

/** Parses `ffmpeg -af silencedetect` stderr into speech segments. */
export function speechFromSilencedetect(stderr: string, durationMs: number, minSpeechMs = 120): SpeechSegment[] {
  const starts = [...stderr.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]) * 1000);
  const ends = [...stderr.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]) * 1000);
  const silences = starts.map((s, i) => ({ s, e: ends[i] ?? durationMs }));
  const out: SpeechSegment[] = [];
  let cursor = 0;
  for (const { s, e } of silences) {
    if (s - cursor >= minSpeechMs) out.push({ startMs: cursor, endMs: s });
    cursor = e;
  }
  if (durationMs - cursor >= minSpeechMs) out.push({ startMs: cursor, endMs: durationMs });
  return out.map((x) => ({ startMs: Math.round(x.startMs), endMs: Math.round(x.endMs) }));
}
