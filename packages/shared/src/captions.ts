import type { Transcript, WordTiming } from "./schema";

/**
 * Structurally identical to `Caption` from @remotion/captions, declared here so
 * the shared package has no Remotion dependency.
 */
export interface CaptionToken {
  text: string;
  startMs: number;
  endMs: number;
  timestampMs: number | null;
  confidence: number | null;
}

/**
 * Converts word timings to @remotion/captions tokens. Every word except the
 * first gets a leading space: createTikTokStyleCaptions() uses whitespace to
 * decide where words break when it builds caption pages.
 */
export function transcriptToCaptions(transcript: Pick<Transcript, "words">): CaptionToken[] {
  return transcript.words.map((w: WordTiming, i) => ({
    text: i === 0 ? w.text : ` ${w.text}`,
    startMs: w.startMs,
    endMs: w.endMs,
    timestampMs: (w.startMs + w.endMs) / 2,
    confidence: w.confidence,
  }));
}

/** Words that are being spoken at a given time (used for lip-sync). */
export function isSpeakingAt(words: WordTiming[], timeMs: number): boolean {
  // Binary search: words are sorted by startMs.
  let lo = 0;
  let hi = words.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const w = words[mid]!;
    if (timeMs < w.startMs) hi = mid - 1;
    else if (timeMs > w.endMs) lo = mid + 1;
    else return true;
  }
  return false;
}

export interface CaptionPage {
  startMs: number;
  /** When the page leaves the screen (next page start, or a short hold after the last word). */
  endMs: number;
  words: WordTiming[];
}

export interface CaptionPageOptions {
  /** Max characters on a page (vertical video: keep it short and punchy). */
  maxChars?: number;
  maxWords?: number;
  /** A silence longer than this always starts a new page. */
  maxGapMs?: number;
  /** How long the last word of a phrase stays on screen if nothing follows. */
  holdMs?: number;
}

const SENTENCE_END = /[.!?…]["»”)]*$/;
const CLAUSE_END = /[,;:—–]["»”)]*$/;

/**
 * Sentence-aware caption pages: a page never spans a sentence end, prefers
 * to break after commas, and stays within a short character budget so the
 * words can be large on a phone screen.
 */
export function buildCaptionPages(words: WordTiming[], opts: CaptionPageOptions = {}): CaptionPage[] {
  const maxChars = opts.maxChars ?? 26;
  const maxWords = opts.maxWords ?? 4;
  const maxGap = opts.maxGapMs ?? 700;
  const hold = opts.holdMs ?? 450;

  const groups: WordTiming[][] = [];
  let cur: WordTiming[] = [];
  const chars = (ws: WordTiming[]) => ws.reduce((n, w) => n + w.text.length, 0) + Math.max(0, ws.length - 1);

  words.forEach((w, i) => {
    const prev = cur[cur.length - 1];
    if (prev && (w.startMs - prev.endMs > maxGap || chars([...cur, w]) > maxChars || cur.length >= maxWords)) {
      groups.push(cur);
      cur = [];
    }
    cur.push(w);
    const next = words[i + 1];
    const endsSentence = SENTENCE_END.test(w.text);
    // Break after a comma if the page already has 2+ words and more words follow.
    const endsClause = CLAUSE_END.test(w.text) && cur.length >= 2 && next !== undefined;
    if (endsSentence || endsClause) {
      groups.push(cur);
      cur = [];
    }
  });
  if (cur.length) groups.push(cur);

  return groups.map((g, i) => {
    const next = groups[i + 1];
    const lastEnd = g[g.length - 1]!.endMs;
    const endMs = next ? Math.min(next[0]!.startMs, lastEnd + hold) : lastEnd + hold;
    return { startMs: g[0]!.startMs, endMs: Math.max(endMs, lastEnd), words: g };
  });
}
