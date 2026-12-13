import { describe, expect, it } from "vitest";
import { computeTimeline, StoryboardSchema, validateStoryboard, type Storyboard } from "./index";

const sb = (bounds: number[], transitionMs = 600): Storyboard =>
  StoryboardSchema.parse({
    version: 1,
    title: "t",
    durationMs: bounds[bounds.length - 1],
    scenes: bounds.slice(0, -1).map((start, i) => ({
      id: `s${i}`,
      startMs: start,
      endMs: bounds[i + 1],
      narration: "",
      layout: "environment",
      background: { kind: "procedural", preset: "nebula" },
      transitionIn: { type: "fade", durationMs: transitionMs },
    })),
  });

describe("computeTimeline", () => {
  it("makes the video exactly as long as the voiceover", () => {
    const t = computeTimeline(sb([0, 4000, 9000, 31_234]), 30);
    expect(t.durationInFrames).toBe(Math.round(31.234 * 30));
    expect(t.entries[t.entries.length - 1]!.endFrame).toBe(t.durationInFrames);
  });

  it("centres transitions on scene boundaries", () => {
    const t = computeTimeline(sb([0, 4000, 9000]), 30);
    const b = t.entries[1]!;
    expect(b.startFrame).toBe(120);
    expect(b.transitionIn).toEqual({ type: "fade", frames: 18, startFrame: 111 });
    expect(t.entries[0]!.transitionOut?.startFrame).toBe(111);
    // Outgoing scene stays mounted until the end of the transition.
    expect(t.entries[0]!.mountFrom + t.entries[0]!.mountDuration).toBe(129);
  });

  it("never lets a transition exceed half of a short scene", () => {
    const t = computeTimeline(sb([0, 600, 5000], 1500), 30);
    expect(t.entries[1]!.transitionIn!.frames).toBeLessThanOrEqual(9);
  });

  it("treats cuts as zero-length", () => {
    const s = sb([0, 3000, 6000]);
    s.scenes[1]!.transitionIn = { type: "cut", durationMs: 0 };
    expect(computeTimeline(s, 30).entries[1]!.transitionIn).toBeNull();
  });
});

describe("validateStoryboard", () => {
  it("accepts a contiguous storyboard", () => {
    expect(validateStoryboard(sb([0, 4000, 8000]), 8000).filter((i) => i.severity === "error")).toEqual([]);
  });

  it("flags gaps, overlaps and timeline mismatch", () => {
    const s = sb([0, 4000, 8000]);
    s.scenes[1]!.startMs = 4200;
    const msgs = validateStoryboard(s, 9000).map((i) => i.message).join("\n");
    expect(msgs).toMatch(/Gap of 200ms/);
    expect(msgs).toMatch(/does not match voiceover/);
    s.scenes[1]!.startMs = 3800;
    expect(validateStoryboard(s).map((i) => i.message).join("\n")).toMatch(/Overlaps previous scene/);
  });

  it("requires content for each layout", () => {
    const s = sb([0, 4000]);
    s.scenes[0]!.layout = "character";
    expect(validateStoryboard(s).some((i) => /at least one character/.test(i.message))).toBe(true);
  });
});
