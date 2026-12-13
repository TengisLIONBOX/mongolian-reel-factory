import type { Transcript } from "@reel/shared";
import { normalizeWord, tokenize } from "../text/mongolian";

export interface TranscriptComparison {
  source: string;
  /** Word error rate against the reference script (0 = perfect). */
  wer: number;
  substitutions: number;
  deletions: number;
  insertions: number;
  referenceWords: number;
  /** Fraction of words with a provider confidence below 0.6 (null if not reported). */
  lowConfidenceShare: number | null;
}

/**
 * Scores a transcript against the exact script (word error rate). Used to
 * compare Whisper model sizes / settings on your real Mongolian voiceovers.
 */
export function compareToScript(transcript: Transcript, script: string): TranscriptComparison {
  const ref = tokenize(script).map(normalizeWord).filter(Boolean);
  const hyp = transcript.words.map((w) => normalizeWord(w.text)).filter(Boolean);
  const { substitutions, deletions, insertions } = alignCounts(ref, hyp);
  const withConfidence = transcript.words.filter((w) => w.confidence !== null);
  return {
    source: transcript.source,
    wer: ref.length === 0 ? 0 : (substitutions + deletions + insertions) / ref.length,
    substitutions,
    deletions,
    insertions,
    referenceWords: ref.length,
    lowConfidenceShare:
      withConfidence.length === 0 ? null : withConfidence.filter((w) => (w.confidence ?? 1) < 0.6).length / withConfidence.length,
  };
}

function alignCounts(ref: string[], hyp: string[]) {
  // Levenshtein DP keeping operation counts.
  type Cell = { cost: number; s: number; d: number; i: number };
  let prev: Cell[] = Array.from({ length: hyp.length + 1 }, (_, j) => ({ cost: j, s: 0, d: 0, i: j }));
  for (let r = 1; r <= ref.length; r++) {
    const cur: Cell[] = [{ cost: r, s: 0, d: r, i: 0 }];
    for (let h = 1; h <= hyp.length; h++) {
      const same = ref[r - 1] === hyp[h - 1];
      const diag = prev[h - 1]!;
      const up = prev[h]!;
      const left = cur[h - 1]!;
      const options: Cell[] = [
        { cost: diag.cost + (same ? 0 : 1), s: diag.s + (same ? 0 : 1), d: diag.d, i: diag.i },
        { cost: up.cost + 1, s: up.s, d: up.d + 1, i: up.i },
        { cost: left.cost + 1, s: left.s, d: left.d, i: left.i + 1 },
      ];
      cur.push(options.reduce((a, b) => (b.cost < a.cost ? b : a)));
    }
    prev = cur;
  }
  const last = prev[hyp.length]!;
  return { substitutions: last.s, deletions: last.d, insertions: last.i };
}
