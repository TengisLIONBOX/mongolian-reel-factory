/**
 * Mongolian (Cyrillic) text utilities: tokenisation, normalisation for
 * transcript comparison, and a syllable-weight heuristic used to estimate
 * word durations when only a script is available.
 */

const VOWELS = new Set("аэиоуөүыеёюя");
const LONG_VOWEL = /(аа|ээ|ии|оо|уу|өө|үү|ай|эй|ой|уй|үй|ый|иа|иу|ио)/g;

/** Splits text into display words, keeping punctuation attached. */
export function tokenize(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter((w) => /[\p{L}\p{N}]/u.test(w));
}

/** Lowercase, strip punctuation, unify look-alike characters. For comparisons only. */
export function normalizeWord(word: string): string {
  return word
    .toLowerCase()
    .normalize("NFC")
    // Latin look-alikes that ASR models sometimes emit instead of Cyrillic.
    .replace(/[aeopcxy]/g, (c) => ({ a: "а", e: "е", o: "о", p: "р", c: "с", x: "х", y: "у" })[c] ?? c)
    .replace(/[^\p{L}\p{N}]/gu, "");
}

/** Relative spoken length of a word. Roughly: number of syllables, long vowels weigh more. */
export function syllableWeight(word: string): number {
  const w = normalizeWord(word);
  if (!w) return 0;
  if (/^\d+$/.test(w)) return w.length * 1.4; // numbers are read out as words
  const longCount = (w.match(LONG_VOWEL) ?? []).length;
  let vowels = 0;
  for (const ch of w) if (VOWELS.has(ch)) vowels++;
  // A long vowel / diphthong = 2 vowel letters but ~1.5 syllable-lengths.
  const syllables = vowels - longCount * 0.5;
  return Math.max(1, syllables);
}

export type PauseKind = "none" | "comma" | "sentence" | "paragraph";

export function pauseAfter(word: string, followedByParagraph = false): PauseKind {
  if (followedByParagraph) return "paragraph";
  if (/[.!?…]["»”)]*$/.test(word)) return "sentence";
  if (/[,;:—–-]["»”)]*$/.test(word)) return "comma";
  return "none";
}

/** Splits into sentences, keeping terminal punctuation. */
export function splitSentences(text: string): string[] {
  return (
    text
      .replace(/\s+/g, " ")
      .match(/[^.!?…]+[.!?…]+["»”)]*|[^.!?…]+$/g)
      ?.map((s) => s.trim())
      .filter(Boolean) ?? []
  );
}
