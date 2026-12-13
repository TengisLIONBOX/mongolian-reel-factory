import type { Transcript, WordTiming } from "@reel/shared";
import { normalizeWord, tokenize } from "../text/mongolian";

/**
 * Transfers Whisper's measured word timings onto the user's exact script.
 *
 * Whisper's Mongolian text is often imperfect, but its timing of each spoken
 * word is usually usable. We align the two word sequences (edit distance on
 * normalised words, with partial credit for similar spellings), keep the
 * script's spelling, take timings from matched Whisper words, and interpolate
 * timings for script words Whisper missed.
 */
export function alignScriptToTranscript(script: string, asr: Transcript): Transcript {
  const scriptWords = tokenize(script);
  if (scriptWords.length === 0) throw new Error("Script contains no words.");
  const asrWords = asr.words;
  const ref = scriptWords.map(normalizeWord);
  const hyp = asrWords.map((w) => normalizeWord(w.text));

  // DP over (script i, asr j) with substitution cost based on similarity.
  const n = ref.length;
  const m = hyp.length;
  const cost: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  const back: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    cost[i]![0] = i;
    back[i]![0] = 1;
  }
  for (let j = 1; j <= m; j++) {
    cost[0]![j] = j;
    back[0]![j] = 2;
  }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const sub = cost[i - 1]![j - 1]! + (1 - similarity(ref[i - 1]!, hyp[j - 1]!));
      const del = cost[i - 1]![j]! + 1; // script word not heard
      const ins = cost[i]![j - 1]! + 1; // extra ASR word
      const best = Math.min(sub, del, ins);
      cost[i]![j] = best;
      back[i]![j] = best === sub ? 0 : best === del ? 1 : 2;
    }
  }

  // Trace back: matched[i] = asr index for script word i (or -1).
  const matched = new Array<number>(n).fill(-1);
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const b = back[i]![j]!;
    if (i > 0 && j > 0 && b === 0) {
      if (similarity(ref[i - 1]!, hyp[j - 1]!) >= 0.34) matched[i - 1] = j - 1;
      i--;
      j--;
    } else if (i > 0 && (j === 0 || b === 1)) {
      i--;
    } else {
      j--;
    }
  }

  const words: WordTiming[] = scriptWords.map((text, k) => {
    const a = matched[k]!;
    if (a >= 0) {
      const w = asrWords[a]!;
      return { text, startMs: w.startMs, endMs: w.endMs, confidence: w.confidence };
    }
    return { text, startMs: NaN, endMs: NaN, confidence: 0 };
  });
  interpolateGaps(words, asr.durationMs);

  return {
    language: "mn",
    source: "whisper+script",
    timing: "measured",
    text: scriptWords.join(" "),
    words,
    durationMs: asr.durationMs,
  };
}

/** 1 = identical, 0 = nothing in common (normalised Levenshtein). */
export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  if (!a || !b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let x = 1; x <= a.length; x++) {
    let diag = prev[0]!;
    prev[0] = x;
    for (let y = 1; y <= b.length; y++) {
      const tmp = prev[y]!;
      prev[y] = Math.min(prev[y]! + 1, prev[y - 1]! + 1, diag + (a[x - 1] === b[y - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return 1 - prev[b.length]! / Math.max(a.length, b.length);
}

/** Fills NaN timings by spreading unmatched words between their matched neighbours. */
function interpolateGaps(words: WordTiming[], durationMs: number) {
  let k = 0;
  while (k < words.length) {
    if (!Number.isNaN(words[k]!.startMs)) {
      k++;
      continue;
    }
    const runStart = k;
    while (k < words.length && Number.isNaN(words[k]!.startMs)) k++;
    const before = runStart > 0 ? words[runStart - 1]!.endMs : 0;
    const after = k < words.length ? words[k]!.startMs : durationMs;
    const count = k - runStart;
    const weights = words.slice(runStart, k).map((w) => Math.max(1, normalizeWord(w.text).length));
    const total = weights.reduce((s, w) => s + w, 0);
    const span = Math.max(0, after - before);
    let t = before;
    for (let r = 0; r < count; r++) {
      const len = (span * weights[r]!) / total;
      words[runStart + r]!.startMs = Math.round(t);
      words[runStart + r]!.endMs = Math.round(t + len);
      t += len;
    }
  }
}
