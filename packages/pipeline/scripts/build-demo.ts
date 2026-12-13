/**
 * Builds the demo project (projects/demo) used for Phase 0 previews.
 * No voiceover yet: timings are estimated from the script, and the preview
 * renders silently. Replace with your own voiceover to get measured timings.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { projectPaths, StoryboardSchema, validateStoryboard, type Scene } from "@reel/shared";
import { DEFAULT_CAST, estimateTimingsFromScript, generateHeuristicStoryboard, toSrt } from "../src/index";

const ROOT = fileURLToPath(new URL("../../../projects", import.meta.url));
const paths = projectPaths(ROOT, "demo");

const SCRIPT = `Эрт урьдын цагт, их талын дээгүүр алтан од гэрэлтэж байжээ.
Нүүдэлчид түүнийг замын хөтөч гэж нэрлэдэг байв.
Шөнө бүр тэд гэрийнхээ хаалгыг нээж, тэнгэр өөд харна.
Од тэдэнд гурван зүйлийг заажээ: тэвчээр, итгэл, эр зориг.
1000 жил өнгөрсөн ч тэр гэрэл унтарсангүй.
Өнөөдөр ч гэсэн тэр од чиний зүрхэнд гэрэлтсээр байна.`;

const DURATION_MS = 30000;

const transcript = estimateTimingsFromScript(SCRIPT, DURATION_MS);
const draft = generateHeuristicStoryboard(transcript, { title: "Алтан Од", characters: DEFAULT_CAST });

// Hand-direct the demo so it shows every building block once.
const direct: Record<number, Partial<Scene>> = {
  0: { layout: "title", title: "Алтан Од", subtitle: "Их талын домог", background: { kind: "procedural", preset: "nebula" }, camera: { move: "push-in", intensity: 0.6 } },
  1: {
    layout: "character",
    background: { kind: "procedural", preset: "steppe-night" },
    camera: { move: "pan-right", intensity: 0.5 },
    characters: [{ characterId: "naraa", pose: "gesture", expression: "wonder", position: "center", facing: "right", speaking: true, enter: "rise" }],
    transitionIn: { type: "light-leak", durationMs: 900 },
  },
  2: {
    layout: "environment",
    background: { kind: "procedural", preset: "steppe-night" },
    camera: { move: "rise", intensity: 0.6 },
    title: "Тэнгэр өөд",
    transitionIn: { type: "slide-up", durationMs: 700 },
  },
  3: {
    layout: "motion-graphic",
    background: { kind: "procedural", preset: "sanctum" },
    graphic: { kind: "list", title: "Гурван сургаал", items: ["Тэвчээр", "Итгэл", "Эр зориг"] },
    camera: { move: "drift", intensity: 0.5 },
    transitionIn: { type: "wipe", durationMs: 800 },
  },
  4: {
    layout: "motion-graphic",
    background: { kind: "procedural", preset: "void" },
    graphic: { kind: "stat", value: 1000, prefix: "", suffix: "", label: "жилийн турш гэрэлтсэн" },
    camera: { move: "push-in", intensity: 0.4 },
    transitionIn: { type: "zoom-through", durationMs: 700 },
  },
  5: {
    layout: "character",
    background: { kind: "procedural", preset: "dawn" },
    camera: { move: "pull-out", intensity: 0.5 },
    characters: [{ characterId: "bat", pose: "hand-on-heart", expression: "happy", position: "center", facing: "left", speaking: true, enter: "fade" }],
    transitionIn: { type: "gold-flash", durationMs: 600 },
  },
};

const scenes = draft.scenes.map((s, i) => ({ ...s, ...(direct[i] ?? {}) }));
const storyboard = StoryboardSchema.parse({ ...draft, scenes });

const issues = validateStoryboard(storyboard, transcript.durationMs);
for (const issue of issues) console.warn(`[${issue.severity}] ${issue.sceneId ?? ""} ${issue.message}`);
if (issues.some((i) => i.severity === "error")) process.exit(1);

await mkdir(paths.dir, { recursive: true });
const now = new Date().toISOString().slice(0, 10);
await writeFile(paths.script, SCRIPT + "\n");
await writeFile(paths.transcript, JSON.stringify(transcript, null, 2) + "\n");
await writeFile(paths.subtitles, toSrt(transcript));
await writeFile(paths.storyboard, JSON.stringify(storyboard, null, 2) + "\n");
await writeFile(
  paths.project,
  JSON.stringify({ id: "demo", title: "Алтан Од (demo)", createdAt: now, updatedAt: now, renders: [] }, null, 2) + "\n",
);
console.log(`Demo project written to ${paths.dir}: ${storyboard.scenes.length} scenes, ${transcript.words.length} words.`);
