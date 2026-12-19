/**
 * Storyboard for projects/theta-2 in the "minimal-noir" style: six scenes,
 * one per sentence, one visual idea each, cut on the pauses between sentences.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { StoryboardSchema, TranscriptSchema, validateStoryboard } from "@reel/shared";

const dir = fileURLToPath(new URL("../../../projects/theta-2/", import.meta.url));
const transcript = TranscriptSchema.parse(JSON.parse(await readFile(dir + "transcript.json", "utf8")));
const W = transcript.words;
const clean = (t: string) => t.replace(/[^\p{L}\p{N}]/gu, "");
const idx = (text: string, from = 0) => {
  const i = W.findIndex((w, k) => k >= from && clean(w.text) === text);
  if (i < 0) throw new Error(`word ${text} not found`);
  return i;
};
const at = (text: string, from = 0) => W[idx(text, from)]!.startMs;

const starts = [0, idx("Судлаачид"), idx("Тэгвэл"), idx("Харин"), idx("Ажил"), idx("Бид")];
const bound = (i: number) => (i === 0 ? 0 : Math.round((W[starts[i]! - 1]!.endMs + W[starts[i]!]!.startMs) / 2));
const span = (i: number) => ({ startMs: bound(i), endMs: i + 1 < starts.length ? bound(i + 1) : transcript.durationMs });
const narration = (i: number) => W.slice(starts[i], starts[i + 1] ?? W.length).map((w) => w.text).join(" ");
const bg = { kind: "procedural", preset: "void" } as const;

const scenes = [
  {
    motif: "two-minds",
    camera: { move: "static", intensity: 0 },
    beatsMs: [at("хурдан")],
    artDirection:
      "IDEA: who learns faster? A child's and an adult's head profile draw themselves side by side on one baseline. Toward “хурдан” points of light fall in: the child's head fills quickly, the adult's slowly.",
  },
  {
    motif: "theta-compare",
    label: "ТЕТА",
    camera: { move: "push-in", intensity: 0.15 },
    beatsMs: [at("Тета")],
    transitionIn: { type: "fade", durationMs: 400 },
    artDirection:
      "IDEA: Theta dominates the child's brain. Same two heads. On “Тета” a large, slow wave swells inside the child's head, whose outline glows; the adult's wave shrinks to a faint trace and its outline dims. Label “ТЕТА” under the child.",
  },
  {
    motif: "open-mind",
    camera: { move: "static", intensity: 0 },
    beatsMs: [at("нээлттэй"), at("тайван"), at("шинэ")],
    transitionIn: { type: "fade", durationMs: 600 },
    artDirection:
      "IDEA: open, calm, absorbing. A breathing ring with a restless line inside. On “нээлттэй” the ring opens at the top; on “тайван” the line slows into a calm wave; on “шинэ мэдээллийг” points of light funnel in through the opening and the centre brightens.",
  },
  {
    motif: "beta-rush",
    label: "БЕТА · 13–30 Гц",
    camera: { move: "push-in", intensity: 0.12 },
    beatsMs: [at("өсөж"), at("Бета")],
    transitionIn: { type: "fade", durationMs: 600 },
    artDirection:
      "IDEA: growing up into Beta. A small figure grows into an adult on “өсөж томрохын”, while the slow wave above it tightens into a fast, restless Beta line on “Бета”. Label “БЕТА · 13–30 Гц”.",
  },
  {
    motif: "overload",
    camera: { move: "push-in", intensity: 0.25 },
    beatsMs: [at("Ажил"), at("санаа"), at("стресс")],
    transitionIn: { type: "fade", durationMs: 300 },
    artDirection:
      "IDEA: overload. One large head profile. A tangle of thought-lines scribbles itself inside on each word: “Ажил”, “санаа зовнил”, “стресс”. The head trembles slightly as the tangle thickens.",
  },
  {
    motif: "healing",
    camera: { move: "drift", intensity: 0.1 },
    beatsMs: [at("анагааж")],
    transitionIn: { type: "fade", durationMs: 600 },
    artDirection:
      "IDEA: healing from within. The same head: the three tangles unravel and merge into one smooth Theta wave. On “анагааж” a soft light grows inside the head, the outline glows and quiet ripples spread outward.",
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
  title: "Хүүхдийн тархи ба Тета",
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
  console.log(`${s.id} ${(s.startMs / 1000).toFixed(2)}–${(s.endMs / 1000).toFixed(2)}s ${s.motif?.padEnd(14)} beats=${s.beatsMs.map((b) => (b / 1000).toFixed(2)).join(",")}`);
