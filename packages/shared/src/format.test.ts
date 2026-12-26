import { describe, expect, it } from "vitest";
import { CAPTION_DEFAULTS, CaptionStyleSchema, FORMATS, StoryboardSchema, validateStoryboard } from "./index";

const base = {
  version: 1,
  title: "t",
  durationMs: 4000,
  scenes: [{ id: "s1", startMs: 0, endMs: 4000, narration: "", layout: "explainer", background: { kind: "procedural", preset: "void" } }],
};

describe("formats", () => {
  it("defaults to the vertical reel format", () => {
    const sb = StoryboardSchema.parse({ ...base, scenes: [{ ...base.scenes[0], layout: "title" }] });
    expect(sb.format).toBe("reel");
    expect(FORMATS[sb.format]).toEqual({ width: 1080, height: 1920, fps: 30 });
  });

  it("supports 16:9 landscape at 1920×1080, 30 fps", () => {
    const sb = StoryboardSchema.parse({ ...base, style: "infographic", format: "landscape", scenes: [{ ...base.scenes[0], explainer: { kind: "headline", text: "Тест" } }] });
    expect(FORMATS[sb.format]).toEqual({ width: 1920, height: 1080, fps: 30 });
    expect(validateStoryboard(sb, 4000).filter((i) => i.severity === "error")).toEqual([]);
  });

  it("caption defaults for both formats are valid", () => {
    expect(() => CaptionStyleSchema.parse(CAPTION_DEFAULTS.landscape)).not.toThrow();
    expect(() => CaptionStyleSchema.parse(CAPTION_DEFAULTS.reel)).not.toThrow();
  });

  it("requires an explainer spec for the explainer layout", () => {
    const sb = StoryboardSchema.parse({ ...base, format: "landscape" });
    expect(validateStoryboard(sb, 4000).some((i) => i.severity === "error" && /explainer/i.test(i.message))).toBe(true);
  });
});
