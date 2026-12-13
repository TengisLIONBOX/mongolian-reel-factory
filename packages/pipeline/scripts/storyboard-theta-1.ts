/**
 * Hand-directed storyboard for projects/theta-1 ("Тета долгион").
 * Scene boundaries are placed in the measured pauses between phrases
 * (midpoint between the last word of one scene and the first of the next).
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { StoryboardSchema, TranscriptSchema, validateStoryboard } from "@reel/shared";
import { DEFAULT_CAST } from "../src/index";

const dir = fileURLToPath(new URL("../../../projects/theta-1/", import.meta.url));
const transcript = TranscriptSchema.parse(JSON.parse(await readFile(dir + "transcript.json", "utf8")));
const W = transcript.words;

/** Index of the first word of each scene (scene 0 starts at word 0). */
const firstWord = (text: string, from = 0) => {
  const i = W.findIndex((w, k) => k >= from && w.text.replace(/[^\p{L}\p{N}]/gu, "") === text);
  if (i < 0) throw new Error(`word ${text} not found`);
  return i;
};
const starts = [0, firstWord("Тэдний"), firstWord("Энэ"), firstWord("Бидний"), firstWord("Харин"), firstWord("өөрийн", 40), firstWord("сэтгэл"), firstWord("амьдралдаа")];
const bound = (i: number) => (i === 0 ? 0 : Math.round((W[starts[i]! - 1]!.endMs + W[starts[i]!]!.startMs) / 2));
const span = (i: number) => ({ startMs: bound(i), endMs: i + 1 < starts.length ? bound(i + 1) : transcript.durationMs });
const narration = (i: number) => W.slice(starts[i], starts[i + 1] ?? W.length).map((w) => w.text).join(" ");

const scenes = [
  {
    // HOOK — a glowing brain emblem with orbiting sparks; the camera pushes in.
    layout: "motion-graphic",
    background: { kind: "procedural", preset: "nebula" },
    camera: { move: "push-in", intensity: 0.7 },
    graphic: { kind: "emblem", symbol: "brain", label: "5 долгион" },
    artDirection: "Hook. The brain outline draws itself in gold while sparks orbit; '5 долгион' reveals as the number is spoken.",
  },
  {
    // The five brainwaves; Theta lifts out in gold as it is named.
    layout: "motion-graphic",
    background: { kind: "procedural", preset: "void" },
    camera: { move: "drift", intensity: 0.4 },
    graphic: { kind: "waves", labels: ["Дельта", "Тета", "Альфа", "Бета", "Гамма"], highlight: 1 },
    transitionIn: { type: "zoom-through", durationMs: 600 },
    artDirection: "Dive into the brain: five waves draw in, slow to fast; Theta brightens to gold, the others dim.",
  },
  {
    // Deep rest: Нараа with eyes peacefully closed, slow pull-out.
    layout: "character",
    background: { kind: "procedural", preset: "nebula" },
    camera: { move: "pull-out", intensity: 0.5 },
    characters: [{ characterId: "naraa", pose: "hand-on-heart", expression: "calm", position: "center", facing: "right", speaking: false, enter: "fade" }],
    title: "Гүн амралт",
    transitionIn: { type: "light-leak", durationMs: 900 },
    artDirection: "Stillness. Eyes closed, gentle breathing, warm light leak washes in.",
  },
  {
    // Before sleep: night steppe, glowing gers, moon; slow drift.
    layout: "environment",
    background: { kind: "procedural", preset: "steppe-night" },
    camera: { move: "pan-left", intensity: 0.45 },
    title: "Унтахын өмнө",
    transitionIn: { type: "dip-to-black", durationMs: 800 },
    artDirection: "Night falls (dip to black). Wide steppe under the moon, ger doors flickering — the moment before sleep.",
  },
  {
    // Turn of the story ("Харин"): Бат thinking, inner-world sanctum.
    layout: "character",
    background: { kind: "procedural", preset: "sanctum" },
    camera: { move: "push-in", intensity: 0.55 },
    characters: [{ characterId: "bat", pose: "thinking", expression: "wonder", position: "center", facing: "left", speaking: true, enter: "rise" }],
    transitionIn: { type: "wipe", durationMs: 700 },
    artDirection: "The turn: a golden wipe reveals the inner world; Бат considers what this state makes possible.",
  },
  {
    // Inner beliefs and thoughts listed on a golden panel.
    layout: "motion-graphic",
    background: { kind: "procedural", preset: "sanctum" },
    camera: { move: "drift", intensity: 0.4 },
    graphic: { kind: "list", title: "Дотоод ертөнц", items: ["Итгэл үнэмшил", "Бодол санаа"] },
    transitionIn: { type: "slide-up", durationMs: 600 },
    artDirection: "Each item appears as it is spoken.",
  },
  {
    // Calming the mind: lotus emblem.
    layout: "motion-graphic",
    background: { kind: "procedural", preset: "nebula" },
    camera: { move: "rise", intensity: 0.35 },
    graphic: { kind: "emblem", symbol: "lotus", label: "Тайван сэтгэл" },
    transitionIn: { type: "fade", durationMs: 500 },
    artDirection: "A lotus blooms in gold line-work — calm.",
  },
  {
    // Change: dawn rises, Нараа opens her arms.
    layout: "character",
    background: { kind: "procedural", preset: "dawn" },
    camera: { move: "rise", intensity: 0.55 },
    characters: [{ characterId: "naraa", pose: "arms-open", expression: "happy", position: "center", facing: "right", speaking: true, enter: "rise" }],
    title: "Өөрчлөлт",
    transitionIn: { type: "gold-flash", durationMs: 600 },
    artDirection: "Climax: gold flash into sunrise; open, hopeful ending.",
  },
].map((s, i) => ({ id: `s${String(i + 1).padStart(2, "0")}`, ...span(i), narration: narration(i), status: "draft", ...s }));

const storyboard = StoryboardSchema.parse({
  version: 1,
  title: "Тета долгион",
  durationMs: transcript.durationMs,
  style: "mystic-gold",
  characters: DEFAULT_CAST,
  scenes,
});
const issues = validateStoryboard(storyboard, transcript.durationMs);
for (const i of issues) console.log(`[${i.severity}] ${i.sceneId ?? ""} ${i.message}`);
if (issues.some((i) => i.severity === "error")) process.exit(1);
await writeFile(dir + "storyboard.json", JSON.stringify(storyboard, null, 2) + "\n");
for (const s of storyboard.scenes) console.log(`${s.id} ${(s.startMs / 1000).toFixed(2)}–${(s.endMs / 1000).toFixed(2)}s ${s.layout.padEnd(14)} ${s.narration}`);
