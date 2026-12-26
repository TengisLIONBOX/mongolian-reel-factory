/**
 * Storyboard for projects/dono-1: a 16:9 infographic explainer clip.
 * One sentence → one idea, shown as an equation that builds with the words:
 * everyone watching × 5 000 төгрөг = this money, reached.
 * On-screen labels are words from the script; nothing is added to the narration.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { StoryboardSchema, TranscriptSchema, validateStoryboard } from "@reel/shared";

const dir = fileURLToPath(new URL("../../../projects/dono-1/", import.meta.url));
const transcript = TranscriptSchema.parse(JSON.parse(await readFile(dir + "transcript.json", "utf8")));
const W = transcript.words;
const clean = (t: string) => t.replace(/[^\p{L}\p{N}]/gu, "");
const word = (text: string) => {
  const w = W.find((x) => clean(x.text) === text);
  if (!w) throw new Error(`word ${text} not found`);
  return w;
};

const storyboard = StoryboardSchema.parse({
  version: 1,
  title: "Хандив",
  durationMs: transcript.durationMs,
  style: "infographic",
  format: "landscape",
  characters: [],
  scenes: [
    {
      id: "s01",
      startMs: 0,
      endMs: transcript.durationMs,
      narration: W.map((w) => w.text).join(" "),
      layout: "explainer",
      background: { kind: "procedural", preset: "void" },
      camera: { move: "push-in", intensity: 0.08 },
      explainer: {
        kind: "equation",
        terms: [
          { type: "dots", rows: 4, cols: 6, icon: "person", lit: 1, label: "Хүн бүр" },
          { type: "number", value: 5000, label: "төгрөг" },
          { type: "goal", value: 1, label: "Энэ мөнгө" },
        ],
        operators: ["×", "="],
      },
      // term, op, term, op, term — each on the word that says it.
      beatsMs: [
        word("Энийг").startMs + 100, // people grid: "Энийг үзэж буй хүн бүр"
        word("ердөө").startMs, // ×
        word("5").startMs, // 5 000 counts up: "5 мянган төгрөг"
        word("хандивласнаар").endMs - 120, // =
        word("энэ").startMs, // goal ring fills, check on "бүрдэж чадна"
      ],
      artDirection:
        "IDEA: small gifts from everyone add up. A grid of 24 people lights up on «Энийг үзэж буй хүн бүр»; «×» on «ердөө»; «5 000» counts up on «5 мянган төгрөг»; «=» after «хандивласнаар»; a goal ring fills on «энэ мөнгө» and completes with a check on «бүрдэж чадна».",
      status: "draft",
    },
  ],
});
const issues = validateStoryboard(storyboard, transcript.durationMs);
for (const i of issues) console.log(`[${i.severity}] ${i.sceneId ?? ""} ${i.message}`);
if (issues.some((i) => i.severity === "error")) process.exit(1);
await writeFile(dir + "storyboard.json", JSON.stringify(storyboard, null, 2) + "\n");
console.log("beats", storyboard.scenes[0]!.beatsMs.map((b) => (b / 1000).toFixed(2)).join(", "));
