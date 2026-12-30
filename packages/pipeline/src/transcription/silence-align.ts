import type { Transcript, WordTiming } from "@reel/shared";
import { syllableWeight, tokenize } from "../text/mongolian";

export interface SpeechSegment {
  startMs: number;
  endMs: number;
  /** Hiss (0..1) in the first / last ~60 ms: high for fricatives such as ш ж с ч. */
  hissStart?: number;
  hissEnd?: number;
}

interface Gap {
  startMs: number;
  endMs: number;
  /** Hiss just before / just after the pause (see SpeechSegment). */
  pre?: number;
  post?: number;
}

/** Mongolian Cyrillic letters that sound as a hiss (fricatives/affricates). */
const HISS_LETTERS = /[шжсчцзхфщ]/i;
const bare = (w: string) => w.replace(/[^\p{L}\p{N}]/gu, "");
/**
 * Cost adjustment for putting a pause after `before` and before `after`:
 * the audio either side of the pause should sound like the letters there.
 * Only decisive measurements count (clear hiss, or clearly none).
 */
function hissCue(before: string, after: string, g: Gap): number {
  let c = 0;
  const judge = (letter: string | undefined, hiss: number | undefined) => {
    if (!letter || hiss === undefined) return;
    const expects = HISS_LETTERS.test(letter);
    if (hiss > 0.35) c += expects ? -0.3 : 0.3;
    else if (hiss < 0.15 && expects) c += 0.3;
  };
  judge(bare(before).slice(-1), g.pre);
  judge(bare(after).slice(0, 1), g.post);
  return c;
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
/** Extra syllable weight per comma when sizing whole sentences. */
const CLAUSE_WEIGHT = 1.5;

export function alignScriptToSilences(script: string, durationMs: number, speech: SpeechSegment[]): Transcript {
  const words = tokenize(script.replace(/\n/g, " "));
  if (words.length === 0) throw new Error("Script contains no words.");
  if (speech.length === 0) throw new Error("No speech detected in the voiceover.");

  const weights = words.map(syllableWeight);
  const gaps: Gap[] = speech.slice(1).map((s, i) => ({
    startMs: speech[i]!.endMs,
    endMs: s.startMs,
    pre: speech[i]!.hissEnd,
    post: s.hissStart,
  }));
  const speechStart = speech[0]!.startMs;
  const speechEnd = speech[speech.length - 1]!.endMs;
  const kindAfter = (w: string): BoundaryKind =>
    /[.!?…]["»”)]*$/.test(w) ? "sentence" : /[,;:—–]["»”)]*$/.test(w) ? "clause" : "none";

  // Pass 1 — sentences. Units are whole sentences, so sentence ends are chosen
  // from whole-sentence durations and pause lengths, not outvoted by breaths.
  const sentenceEnds: number[] = []; // word index after which a sentence ends
  words.forEach((w, k) => {
    if (k < words.length - 1 && kindAfter(w) === "sentence") sentenceEnds.push(k + 1);
  });
  const unitStarts = [0, ...sentenceEnds];
  const unitWeights = unitStarts.map((k0, u) => {
    const k1 = unitStarts[u + 1] ?? words.length;
    // Comma-separated phrases (lists, asides) are spoken more slowly than
    // their syllables suggest: each clause break adds a little weight.
    const clauses = words.slice(k0, k1 - 1).filter((w) => kindAfter(w) === "clause").length;
    return weights.slice(k0, k1).reduce((a, b) => a + b, 0) + CLAUSE_WEIGHT * clauses;
  });
  const sentenceAnchors = alignUnits(
    unitWeights,
    unitStarts.slice(1).map(() => "sentence" as const),
    speechStart,
    speechEnd,
    gaps,
    { requireAll: true },
  );

  // Pass 2 — words inside each sentence, using only the pauses inside it.
  const timings: WordTiming[] = [];
  for (let u = 0; u < unitStarts.length; u++) {
    const k0 = unitStarts[u]!;
    const k1 = unitStarts[u + 1] ?? words.length;
    const t0 = u === 0 ? speechStart : sentenceAnchors[u - 1]!.endMs;
    const t1 = u === unitStarts.length - 1 ? speechEnd : sentenceAnchors[u]!.startMs;
    const inner = gaps.filter((g) => g.startMs > t0 && g.endMs < t1);
    const kinds = words.slice(k0, k1 - 1).map(kindAfter);
    const wordAnchors = alignUnits(weights.slice(k0, k1), kinds, t0, t1, inner, {
      requireAll: false,
      // Boundary b sits between words k0+b-1 and k0+b.
      cue: (b, g) => hissCue(words[k0 + b - 1]!, words[k0 + b]!, g),
    });
    // Chain: t0 → anchored boundaries → t1, then spread words in each piece.
    let prevK = k0;
    let prevT = t0;
    for (const a of wordAnchors) {
      placeWords(words, weights, prevK, k0 + a.unit, prevT, a.startMs, inner, timings);
      prevK = k0 + a.unit;
      prevT = a.endMs;
    }
    placeWords(words, weights, prevK, k1, prevT, t1, inner, timings);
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

type BoundaryKind = "sentence" | "clause" | "none";

interface Anchor {
  /** Boundary index: anchor sits before unit `unit`. */
  unit: number;
  startMs: number;
  endMs: number;
}

/**
 * Matches pauses to boundaries between units (words or sentences) so that the
 * speech time between anchors fits the units' syllable weight. With
 * requireAll, every boundary must take a pause (used for sentence ends).
 */
export function alignUnits(
  unitWeights: number[],
  kinds: BoundaryKind[],
  t0: number,
  t1: number,
  gaps: Gap[],
  opts: { requireAll: boolean; cue?: (boundary: number, gap: Gap) => number },
): Anchor[] {
  const n = unitWeights.length;
  if (n <= 1 || gaps.length === 0) {
    if (opts.requireAll && n > 1) throw new Error("Not enough pauses in the voiceover to separate the sentences.");
    return [];
  }
  const prefix = [0];
  for (const w of unitWeights) prefix.push(prefix[prefix.length - 1]! + w);
  const speechBetween = (a: number, b: number) => {
    let t = b - a;
    for (const g of gaps) if (g.startMs >= a && g.endMs <= b) t -= g.endMs - g.startMs;
    return Math.max(0, t);
  };
  const msPerWeight = speechBetween(t0, t1) / prefix[n]!;

  const boundaryPenalty: Record<BoundaryKind, number> = { sentence: 0, clause: 0.08, none: 0.15 };
  const skipPenalty: Record<BoundaryKind, number> = { sentence: 0.6, clause: 0.06, none: 0 };
  /** Per second of pause at the chosen boundary: negative = reward. */
  // In the sentence pass every boundary takes a pause, so pause length only
  // breaks near-ties; whole-sentence duration fit dominates.
  const gapFit: Record<BoundaryKind, number> = opts.requireAll
    ? { sentence: -1, clause: 0, none: 0 }
    : { sentence: -2.5, clause: -0.8, none: 0 };
  const skippedGapCost = opts.requireAll ? 0 : 1.5;
  const segCost = (expectedMs: number, actualMs: number) => {
    const err = (actualMs - expectedMs) / 1000;
    return (err * err) / Math.max(0.6, expectedMs / 1000);
  };

  type Node = { g: number; k: number; time: number; timeEnd: number };
  const G = gaps.length;
  const nodes: Node[] = [{ g: -1, k: 0, time: t0, timeEnd: t0 }];
  for (let g = 0; g < G; g++) for (let k = 1; k < n; k++) nodes.push({ g, k, time: gaps[g]!.startMs, timeEnd: gaps[g]!.endMs });
  nodes.push({ g: G, k: n, time: t1, timeEnd: t1 });

  const best = new Array<number>(nodes.length).fill(Infinity);
  const prev = new Array<number>(nodes.length).fill(-1);
  best[0] = 0;
  for (let j = 1; j < nodes.length; j++) {
    const b = nodes[j]!;
    for (let i = 0; i < j; i++) {
      const a = nodes[i]!;
      if (!(a.g < b.g && a.k < b.k) || best[i] === Infinity) continue;
      // With requireAll, consecutive anchors must be consecutive boundaries.
      if (opts.requireAll && b.k !== a.k + 1) continue;
      const expected = (prefix[b.k]! - prefix[a.k]!) * msPerWeight;
      let cost = best[i]! + segCost(expected, speechBetween(a.timeEnd, b.time));
      for (let g = a.g + 1; g < b.g; g++) cost += skippedGapCost * ((gaps[g]!.endMs - gaps[g]!.startMs) / 1000);
      for (let k = a.k + 1; k < b.k; k++) cost += skipPenalty[kinds[k - 1]!];
      if (b.k < n) {
        const kind = kinds[b.k - 1]!;
        const gapSec = Math.min(0.6, (b.timeEnd - b.time) / 1000);
        cost += boundaryPenalty[kind] + gapFit[kind] * gapSec;
        if (opts.cue && b.g >= 0 && b.g < G) cost += opts.cue(b.k, gaps[b.g]!);
      }
      if (cost < best[j]!) {
        best[j] = cost;
        prev[j] = i;
      }
    }
  }
  const last = nodes.length - 1;
  if (best[last] === Infinity) throw new Error("Not enough pauses in the voiceover to separate the sentences.");
  const anchors: Anchor[] = [];
  for (let j = prev[last]!; j > 0; j = prev[j]!) {
    const node = nodes[j]!;
    anchors.unshift({ unit: node.k, startMs: node.time, endMs: node.timeEnd });
  }
  return anchors;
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
