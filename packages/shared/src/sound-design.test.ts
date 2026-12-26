import { describe, expect, it } from "vitest";
import { buildSfxCues, computeTimeline, musicEnvelope, resolveAudioDesign, StoryboardSchema } from "./index";

const explainer = (extra: object = {}) =>
  StoryboardSchema.parse({
    version: 1,
    title: "t",
    durationMs: 4000,
    style: "infographic",
    format: "landscape",
    scenes: [
      {
        id: "s1",
        startMs: 0,
        endMs: 4000,
        narration: "",
        layout: "explainer",
        background: { kind: "procedural", preset: "void" },
        beatsMs: [100, 870, 1180, 2290, 2410],
        explainer: {
          kind: "equation",
          terms: [
            { type: "dots", rows: 4, cols: 6, icon: "person" },
            { type: "number", value: 5000 },
            { type: "goal", value: 1 },
          ],
          operators: ["×", "="],
        },
      },
    ],
    ...extra,
  });

describe("sound design", () => {
  it("is on by default only for the infographic style", () => {
    expect(resolveAudioDesign(explainer())?.sfx).toBe(true);
    expect(resolveAudioDesign(explainer({ style: "minimal-noir" }))).toBeNull();
  });

  it("puts each effect on its visual beat, inside the video, deterministically", () => {
    const sb = explainer();
    const tl = computeTimeline(sb, 30);
    const cues = buildSfxCues(sb, tl);
    expect(cues).toEqual(buildSfxCues(sb, tl));
    expect(cues.every((c) => c.frame >= 0 && c.frame < tl.durationInFrames)).toBe(true);
    const at = (reason: RegExp) => cues.filter((c) => reason.test(c.reason)).map((c) => c.frame);
    expect(at(/term 1 grid appears/)[0]).toBe(3); // 100 ms
    expect(at(/operator ×/)).toEqual([26]); // 870 ms
    expect(at(/term 2 counts/)[0]).toBe(35); // 1180 ms
    expect(at(/goal reached/)[0]).toBe(Math.round(2.41 * 30) + 22);
  });

  it("stops an element's sounds when the next element enters", () => {
    const cues = buildSfxCues(explainer(), computeTimeline(explainer(), 30));
    const lastGridTick = Math.max(...cues.filter((c) => /term 1/.test(c.reason)).map((c) => c.frame));
    expect(lastGridTick).toBeLessThan(35);
  });

  it("can be switched off", () => {
    const sb = explainer({ audio: { sfx: false } });
    expect(buildSfxCues(sb, computeTimeline(sb, 30))).toEqual([]);
  });

  it("ducks music under speech and fades both ends", () => {
    const env = musicEnvelope([{ startMs: 1000, endMs: 3000 }], 150, 30, 0.5);
    expect(env[0]).toBe(0);
    expect(env[149]).toBe(0);
    expect(env[60]).toBeCloseTo(0.5, 2); // 2 s, mid-speech
    expect(env[120]).toBeGreaterThan(0.6); // after speech, released (before the fade)
  });
});
