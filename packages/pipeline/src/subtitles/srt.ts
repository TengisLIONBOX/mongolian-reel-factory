import type { Transcript, WordTiming } from "@reel/shared";

export interface SrtOptions {
  maxCharsPerLine?: number;
  maxLines?: number;
  maxCueMs?: number;
}

export interface Cue {
  startMs: number;
  endMs: number;
  lines: string[];
}

/**
 * Groups word timings into subtitle cues (sentence-aware), for uploading
 * subtitles separately to Instagram/TikTok/YouTube or for editing.
 */
export function buildCues(transcript: Pick<Transcript, "words">, opts: SrtOptions = {}): Cue[] {
  const maxChars = opts.maxCharsPerLine ?? 32;
  const maxLines = opts.maxLines ?? 2;
  const maxCueMs = opts.maxCueMs ?? 5000;
  const cues: Cue[] = [];
  let current: WordTiming[] = [];

  const flush = () => {
    if (current.length === 0) return;
    cues.push({ startMs: current[0]!.startMs, endMs: current[current.length - 1]!.endMs, lines: wrap(current.map((w) => w.text), maxChars) });
    current = [];
  };

  for (const word of transcript.words) {
    const candidate = [...current, word];
    const tooLong = wrap(candidate.map((w) => w.text), maxChars).length > maxLines;
    const tooSlow = current.length > 0 && word.endMs - current[0]!.startMs > maxCueMs;
    if (tooLong || tooSlow) flush();
    current.push(word);
    if (/[.!?…]["»”)]*$/.test(word.text)) flush();
  }
  flush();
  return cues;
}

function wrap(words: string[], maxChars: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if (line && (line + " " + w).length > maxChars) {
      lines.push(line);
      line = w;
    } else {
      line = line ? `${line} ${w}` : w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function formatSrtTime(ms: number): string {
  const total = Math.max(0, Math.round(ms));
  const h = Math.floor(total / 3_600_000);
  const m = Math.floor((total % 3_600_000) / 60_000);
  const s = Math.floor((total % 60_000) / 1000);
  const milli = total % 1000;
  const pad = (n: number, l = 2) => String(n).padStart(l, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(milli, 3)}`;
}

export function toSrt(transcript: Pick<Transcript, "words">, opts?: SrtOptions): string {
  return buildCues(transcript, opts)
    .map((c, i) => `${i + 1}\n${formatSrtTime(c.startMs)} --> ${formatSrtTime(c.endMs)}\n${c.lines.join("\n")}\n`)
    .join("\n");
}
