import { describe, expect, it } from "vitest";
import { buildCaptionPages, isSpeakingAt, type WordTiming } from "./index";

const words = (texts: string[], gap = 50, len = 300): WordTiming[] =>
  texts.map((text, i) => ({ text, startMs: i * (len + gap), endMs: i * (len + gap) + len, confidence: null }));

describe("buildCaptionPages", () => {
  it("never puts two sentences on one page", () => {
    const pages = buildCaptionPages(words(["Сайн", "байна.", "Өнөөдөр", "бид"]));
    expect(pages.map((p) => p.words.map((w) => w.text).join(" "))).toEqual(["Сайн байна.", "Өнөөдөр бид"]);
  });

  it("respects the character budget", () => {
    const pages = buildCaptionPages(words(["нэгдүгээр", "хоёрдугаар", "гуравдугаар", "дөрөв"]), { maxChars: 22 });
    for (const p of pages) expect(p.words.map((w) => w.text).join(" ").length).toBeLessThanOrEqual(22);
  });

  it("pages are ordered and never overlap", () => {
    const pages = buildCaptionPages(words("а б в г д е ж з и й к л".split(" ")));
    for (let i = 1; i < pages.length; i++) expect(pages[i]!.startMs).toBeGreaterThanOrEqual(pages[i - 1]!.endMs);
  });
});

describe("isSpeakingAt", () => {
  it("finds active words", () => {
    const w = words(["а", "б"], 100, 200);
    expect(isSpeakingAt(w, 100)).toBe(true);
    expect(isSpeakingAt(w, 250)).toBe(false);
  });
});
