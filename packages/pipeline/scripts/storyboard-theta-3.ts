/**
 * Storyboard for projects/theta-3 in the "minimal-noir" style: seven scenes,
 * one visual idea each. A small story runs through the first three: the idea
 * bulb is dark at the desk, starts to glow in the shower and lights up on a walk.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { StoryboardSchema, TranscriptSchema, validateStoryboard } from "@reel/shared";

const dir = fileURLToPath(new URL("../../../projects/theta-3/", import.meta.url));
const transcript = TranscriptSchema.parse(JSON.parse(await readFile(dir + "transcript.json", "utf8")));
const W = transcript.words;
const clean = (t: string) => t.replace(/[^\p{L}\p{N}]/gu, "");
const idx = (text: string, from = 0) => {
  const i = W.findIndex((w, k) => k >= from && clean(w.text) === text);
  if (i < 0) throw new Error(`word ${text} not found`);
  return i;
};
const at = (text: string, from = 0) => W[idx(text, from)]!.startMs;

// Scene starts (word indices). Cuts sit midway between the neighbouring words.
const starts = [0, idx("ихэвчлэн"), idx("эсвэл"), idx("Учир"), idx("Альфа"), idx("Та"), idx("тархиа")];
const bound = (i: number) => (i === 0 ? 0 : Math.round((W[starts[i]! - 1]!.endMs + W[starts[i]!]!.startMs) / 2));
const span = (i: number) => ({ startMs: bound(i), endMs: i + 1 < starts.length ? bound(i + 1) : transcript.durationMs });
const narration = (i: number) => W.slice(starts[i], starts[i + 1] ?? W.length).map((w) => w.text).join(" ");
const bg = { kind: "procedural", preset: "void" } as const;

const scenes = [
  {
    motif: "desk",
    camera: { move: "static", intensity: 0 },
    beatsMs: [at("санаа"), at("биш")],
    artDirection:
      "IDEA: not at work. A head profile faces a monitor with restless lines on a desk. On «санаа» an idea bulb draws itself above the head and flickers weakly; on «биш» it goes out.",
  },
  {
    motif: "shower",
    camera: { move: "push-in", intensity: 0.1 },
    beatsMs: [at("усанд")],
    transitionIn: { type: "fade", durationMs: 300 },
    artDirection: "IDEA: in the shower. A shower head; water lines fall over the head (on «усанд»). The bulb above begins to glow softly.",
  },
  {
    motif: "walk",
    camera: { move: "static", intensity: 0 },
    beatsMs: [at("алхаж"), at("орж", idx("алхаж"))],
    transitionIn: { type: "fade", durationMs: 300 },
    artDirection: "IDEA: on a walk. A line figure walks along a horizon, ground dashes sliding past. On «орж ирдэг» the bulb lights fully and rays open.",
  },
  {
    motif: "flow",
    camera: { move: "push-in", intensity: 0.12 },
    beatsMs: [at("тайвширч"), at("бодлууд")],
    transitionIn: { type: "fade", durationMs: 500 },
    artDirection:
      "IDEA: the mind relaxes, thoughts flow. A tangle inside a head profile stops trembling on «тайвширч»; on «бодлууд урсах» it unravels into four parallel streams that flow out of the head.",
  },
  {
    motif: "alpha-theta",
    camera: { move: "static", intensity: 0 },
    beatsMs: [at("Альфа"), at("Тета"), at("давамгайлдаг")],
    transitionIn: { type: "fade", durationMs: 400 },
    artDirection:
      "IDEA: Alpha and Theta. On «Альфа» a quicker wave appears (label «АЛЬФА · 8–12 Гц»); on «Тета» a slower, larger wave below (label «ТЕТА · 4–8 Гц»); on «давамгайлдаг» both glow brighter.",
  },
  {
    motif: "anywhere",
    camera: { move: "push-in", intensity: 0.1 },
    beatsMs: [at("гүн"), at("хаана"), at("хүссэн")],
    transitionIn: { type: "fade", durationMs: 500 },
    artDirection:
      "IDEA: understand it, use it anywhere, anytime. A breathing circle holds one calm wave. On «гүн ойлгож» rings ripple inward toward it (going deeper); on «хаана ч» location pins appear all around; on «хүссэн үедээ» a clock ring sweeps once around the circle.",
  },
  {
    motif: "ideas",
    camera: { move: "drift", intensity: 0.1 },
    beatsMs: [at("шинэ"), at("санаануудыг"), at("боломжтой")],
    transitionIn: { type: "fade", durationMs: 500 },
    artDirection:
      "IDEA: new ideas. A calm head profile. On «шинэ содон» the first points of light ignite inside; on «санаануудыг» more ignite and link into a constellation; on «боломжтой» the head glows.",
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
  title: "Санаа хаанаас ирдэг вэ",
  durationMs: transcript.durationMs,
  style: "minimal-noir",
  // Quiet foley only (typing, shower, footsteps, soft taps on ideas); no music.
  audio: { sfx: true, music: null },
  characters: [],
  scenes,
});
const issues = validateStoryboard(storyboard, transcript.durationMs);
for (const i of issues) console.log(`[${i.severity}] ${i.sceneId ?? ""} ${i.message}`);
if (issues.some((i) => i.severity === "error")) process.exit(1);
await writeFile(dir + "storyboard.json", JSON.stringify(storyboard, null, 2) + "\n");
for (const s of storyboard.scenes)
  console.log(`${s.id} ${(s.startMs / 1000).toFixed(2)}–${(s.endMs / 1000).toFixed(2)}s ${s.motif?.padEnd(12)} beats=${s.beatsMs.map((b) => (b / 1000).toFixed(2)).join(",")}`);
