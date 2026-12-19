/**
 * "Minimal Noir" redesign of projects/theta-1: five scenes, one per
 * sentence, one visual idea each. Voiceover, timing and script unchanged.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { StoryboardSchema, TranscriptSchema, validateStoryboard } from "@reel/shared";

const dir = fileURLToPath(new URL("../../../projects/theta-1/", import.meta.url));
const transcript = TranscriptSchema.parse(JSON.parse(await readFile(dir + "transcript.json", "utf8")));
const W = transcript.words;
const clean = (t: string) => t.replace(/[^\p{L}\p{N}]/gu, "");
const idx = (text: string, from = 0) => {
  const i = W.findIndex((w, k) => k >= from && clean(w.text) === text);
  if (i < 0) throw new Error(`word ${text} not found`);
  return i;
};
const at = (text: string, from = 0) => W[idx(text, from)]!.startMs;

// One scene per sentence: boundaries in the pauses after each sentence end.
const starts = [0, idx("Тэдний"), idx("Энэ"), idx("Бидний"), idx("Харин")];
const bound = (i: number) => (i === 0 ? 0 : Math.round((W[starts[i]! - 1]!.endMs + W[starts[i]!]!.startMs) / 2));
const span = (i: number) => ({ startMs: bound(i), endMs: i + 1 < starts.length ? bound(i + 1) : transcript.durationMs });
const narration = (i: number) => W.slice(starts[i], starts[i + 1] ?? W.length).map((w) => w.text).join(" ");
const bg = { kind: "procedural", preset: "void" } as const;

const scenes = [
  {
    motif: "mind-waves",
    camera: { move: "static", intensity: 0 },
    beatsMs: [at("5")],
    artDirection: "IDEA: five waves live inside your mind. A head profile draws itself in one white line; on “5” five fine waves appear inside it, slow to fast.",
  },
  {
    motif: "single-wave",
    label: "ТЕТА · 4–8 Гц",
    camera: { move: "push-in", intensity: 0.2 },
    beatsMs: [at("Тета")],
    transitionIn: { type: "fade", durationMs: 500 },
    artDirection: "IDEA: one of them. Four lines fade away; the Theta wave remains, grows and slows across the frame. A small spaced label appears on “Тета”.",
  },
  {
    motif: "breath",
    camera: { move: "static", intensity: 0 },
    transitionIn: { type: "fade", durationMs: 600 },
    artDirection: "IDEA: deep rest. The wave lies down into a still line; a single circle draws itself and breathes on a 4-second cycle, with faint ripples.",
  },
  {
    motif: "moonrise",
    camera: { move: "drift", intensity: 0.15 },
    transitionIn: { type: "dip-to-black", durationMs: 900 },
    artDirection: "IDEA: before sleep. Dip to black; a horizon line, a resting figure breathing, a crescent moon slowly rising, the Theta wave passing faintly above.",
  },
  {
    motif: "awakening",
    camera: { move: "push-in", intensity: 0.2 },
    beatsMs: [at("өөрийн", idx("Харин")), at("сэтгэл"), at("амьдралдаа")],
    transitionIn: { type: "fade", durationMs: 1000 },
    artDirection:
      "IDEA: inner light grows. A seated figure draws in. On “өөрийн дотоод итгэл үнэмшил” thought-lines orbit the head; on “сэтгэл санаагаа тайвшруулж” they slow and settle into a halo; on “амьдралдаа … өөрчлөлтөө” the halo opens wide, the inner light brightens and a horizon line extends.",
  },
].map((s, i) => ({
  id: `s${String(i + 1).padStart(2, "0")}`,
  ...span(i),
  narration: narration(i),
  layout: "motif",
  background: bg,
  status: "draft",
  ...s,
}));

const storyboard = StoryboardSchema.parse({
  version: 1,
  title: "Тета долгион",
  durationMs: transcript.durationMs,
  style: "minimal-noir",
  characters: [],
  scenes,
});
const issues = validateStoryboard(storyboard, transcript.durationMs);
for (const i of issues) console.log(`[${i.severity}] ${i.sceneId ?? ""} ${i.message}`);
if (issues.some((i) => i.severity === "error")) process.exit(1);
await writeFile(dir + "storyboard.json", JSON.stringify(storyboard, null, 2) + "\n");
for (const s of storyboard.scenes)
  console.log(`${s.id} ${(s.startMs / 1000).toFixed(2)}–${(s.endMs / 1000).toFixed(2)}s ${s.motif?.padEnd(12)} beats=${s.beatsMs.map((b) => (b / 1000).toFixed(2)).join(",")}`);
