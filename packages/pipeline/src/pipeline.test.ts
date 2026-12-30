import { describe, expect, it } from "vitest";
import { validateStoryboard, type Transcript } from "@reel/shared";
import {
  alignScriptToTranscript,
  compareToScript,
  DEFAULT_CAST,
  estimateTimingsFromScript,
  formatSrtTime,
  generateHeuristicStoryboard,
  normalizeWord,
  syllableWeight,
  toSrt,
} from "./index";

const SCRIPT = "Эрт урьдын цагт, их талын дээгүүр алтан од гэрэлтэж байжээ. Нүүдэлчид түүнийг замын хөтөч гэж нэрлэдэг байв.";

describe("Mongolian text", () => {
  it("weights long words more than short ones", () => {
    expect(syllableWeight("гэрэлтэж")).toBeGreaterThan(syllableWeight("од"));
    expect(syllableWeight("Өнөөдөр")).toBeGreaterThan(1);
  });
  it("normalises Latin look-alikes and punctuation", () => {
    expect(normalizeWord("Тэнгэр,")).toBe("тэнгэр");
    expect(normalizeWord("oд")).toBe("од"); // Latin o
  });
});

describe("estimateTimingsFromScript", () => {
  const t = estimateTimingsFromScript(SCRIPT, 12_000);
  it("keeps words ordered, non-overlapping and inside the voiceover", () => {
    expect(t.words.length).toBe(17);
    for (let i = 0; i < t.words.length; i++) {
      const w = t.words[i]!;
      expect(w.endMs).toBeGreaterThan(w.startMs);
      if (i > 0) expect(w.startMs).toBeGreaterThanOrEqual(t.words[i - 1]!.endMs);
    }
    expect(t.words[t.words.length - 1]!.endMs).toBeLessThanOrEqual(12_000);
    expect(t.timing).toBe("estimated");
  });
});

describe("alignScriptToTranscript", () => {
  it("keeps script spelling and takes timings from Whisper words", () => {
    const asr: Transcript = {
      language: "mn",
      source: "whisper",
      timing: "measured",
      text: "",
      durationMs: 4000,
      words: [
        { text: "сайн", startMs: 100, endMs: 500, confidence: 0.9 },
        { text: "байна", startMs: 600, endMs: 1000, confidence: 0.8 },
        // Whisper misspelled and missed a word:
        { text: "монголчууд", startMs: 2000, endMs: 2600, confidence: 0.5 },
      ],
    };
    const aligned = alignScriptToTranscript("Сайн байна уу, монголчууд!", asr);
    expect(aligned.words.map((w) => w.text)).toEqual(["Сайн", "байна", "уу,", "монголчууд!"]);
    expect(aligned.words[0]).toMatchObject({ startMs: 100, endMs: 500 });
    expect(aligned.words[3]).toMatchObject({ startMs: 2000, endMs: 2600 });
    // Missing word interpolated between neighbours.
    expect(aligned.words[2]!.startMs).toBeGreaterThanOrEqual(1000);
    expect(aligned.words[2]!.endMs).toBeLessThanOrEqual(2000);
  });
});

describe("compareToScript", () => {
  it("computes word error rate", () => {
    const t = estimateTimingsFromScript("нэг хоёр гурав дөрөв", 4000);
    t.words[1]!.text = "хоер"; // substitution
    t.words.pop(); // deletion
    const c = compareToScript(t, "нэг хоёр гурав дөрөв");
    expect(c.substitutions).toBe(1);
    expect(c.deletions).toBe(1);
    expect(c.wer).toBeCloseTo(0.5);
  });
});

describe("subtitles", () => {
  it("formats SRT timestamps", () => {
    expect(formatSrtTime(3_723_456)).toBe("01:02:03,456");
  });
  it("produces numbered cues", () => {
    const srt = toSrt(estimateTimingsFromScript(SCRIPT, 12_000));
    expect(srt.startsWith("1\n00:00:00,")).toBe(true);
    expect(srt).toContain("-->");
  });
});

describe("generateHeuristicStoryboard", () => {
  it("produces a storyboard that passes validation against the voiceover", () => {
    const transcript = estimateTimingsFromScript(SCRIPT.repeat(3), 40_000);
    const sb = generateHeuristicStoryboard(transcript, { title: "Тест", characters: DEFAULT_CAST });
    expect(validateStoryboard(sb, 40_000).filter((i) => i.severity === "error")).toEqual([]);
    expect(sb.scenes[0]!.layout).toBe("title");
  });
});

describe("alignScriptToSilences", () => {
  it("anchors sentence ends to measured pauses and keeps words out of pauses", async () => {
    const { alignScriptToSilences, speechFromSilencedetect } = await import("./index");
    const stderr = "silence_start: 2.0\nsilence_end: 2.6\nsilence_start: 3.1\nsilence_end: 3.3\n";
    const speech = speechFromSilencedetect(stderr, 6000);
    expect(speech).toEqual([
      { startMs: 0, endMs: 2000 },
      { startMs: 2600, endMs: 3100 },
      { startMs: 3300, endMs: 6000 },
    ]);
    const t = alignScriptToSilences("Сайн байна уу? Өнөөдөр бид их талын тухай ярина.", 6000, speech);
    expect(t.words[2]).toMatchObject({ text: "уу?", endMs: 2000 });
    expect(t.words[3]!.startMs).toBe(2600);
    for (const w of t.words) expect(w.startMs >= 2000 && w.endMs <= 2600 && w.startMs < w.endMs).toBe(false);
    expect(t.timing).toBe("anchored");
  });

  it("uses the hiss at a pause to pick the side a fricative-final word is on", async () => {
    const { alignScriptToSilences } = await import("./index");
    // "… дээр биш | ихэвчлэн …": a mid-sentence pause with a clear «ш» hiss before it.
    const script = "Сайн санаа ажил дээр биш ихэвчлэн усанд орж байхад ирдэг.";
    const seg = (startMs: number, endMs: number, hissStart: number, hissEnd: number) => ({ startMs, endMs, hissStart, hissEnd });
    const withHiss = alignScriptToSilences(script, 5000, [seg(0, 1900, 0.05, 0.75), seg(2100, 5000, 0.03, 0.05)]);
    const bish = withHiss.words.find((w) => w.text === "биш")!;
    expect(bish.endMs).toBe(1900);
    // Same pause, but the audio before it is a vowel: «биш» must not end there.
    const noHiss = alignScriptToSilences(script, 5000, [seg(0, 1900, 0.05, 0.03), seg(2100, 5000, 0.03, 0.05)]);
    expect(noHiss.words.find((w) => w.text === "биш")!.endMs).not.toBe(1900);
  });
});
