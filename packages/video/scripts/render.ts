/**
 * Renders a project with Remotion's open renderer (headless Chromium draws
 * the frames, FFmpeg encodes H.264/AAC). Runs on GitHub Actions runners or in
 * a Claude Code cloud session — never needs your computer, never needs AWS.
 *
 *   tsx scripts/render.ts --mode preview --project projects/demo
 *   tsx scripts/render.ts --mode final   --project projects/my-reel
 *   tsx scripts/render.ts --mode stills  --project projects/my-reel   (one frame per scene)
 *
 * Options: --out <path>  --scene <sceneId>  --concurrency <n>  --browser <chromium path>
 *          --clean (no debug overlay on previews/stills)
 *          --format reel|landscape  (render the project as 9:16 or 16:9, overriding the storyboard)
 *          Sound design (overrides storyboard "audio"):
 *          --no-sfx  --no-music  --music <name>  --voice-volume <x>  --sfx-volume <x>  --music-volume <x>
 */
import { execFileSync } from "node:child_process";
import { copyFile, mkdir, readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import {
  AUDIO_EXTENSIONS,
  AudioDesignSchema,
  resolveAudioDesign,
  CAPTION_DEFAULTS,
  FORMATS,
  COMPOSITION_ID,
  computeTimeline,
  RENDER_PROFILES,
  ReelPropsSchema,
  StoryboardSchema,
  TranscriptSchema,
  validateStoryboard,
  type ReelPropsInput,
} from "@reel/shared";

const here = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.resolve(here, "..");
const repoRoot = path.resolve(pkgRoot, "../..");

const { values: args } = parseArgs({
  options: {
    mode: { type: "string", default: "preview" },
    project: { type: "string", default: "projects/demo" },
    out: { type: "string" },
    scene: { type: "string" },
    concurrency: { type: "string" },
    browser: { type: "string" },
    clean: { type: "boolean", default: false },
    format: { type: "string" },
    "no-sfx": { type: "boolean", default: false },
    "no-music": { type: "boolean", default: false },
    music: { type: "string" },
    "voice-volume": { type: "string" },
    "sfx-volume": { type: "string" },
    "music-volume": { type: "string" },
  },
});

const mode = args.mode as "preview" | "final" | "still" | "stills";
if (!["preview", "final", "still", "stills"].includes(mode)) throw new Error(`Unknown --mode ${mode}`);

const projectDir = path.resolve(repoRoot, args.project!);
const projectId = path.basename(projectDir);
const storyboard = StoryboardSchema.parse(JSON.parse(await readFile(path.join(projectDir, "storyboard.json"), "utf8")));
// ---- Format override: same project, other aspect ratio ---------------------
let formatSuffix = "";
if (args.format) {
  if (args.format !== "reel" && args.format !== "landscape") throw new Error("--format must be reel or landscape");
  if (args.format !== storyboard.format) formatSuffix = args.format === "reel" ? "-9x16" : "-16x9";
  storyboard.format = args.format;
}

// ---- Sound design overrides from the command line --------------------------
{
  const num = (v: string | undefined) => (v === undefined ? undefined : Number(v));
  const overrides = {
    ...(args["no-sfx"] ? { sfx: false } : {}),
    ...(args["no-music"] ? { music: null } : args.music ? { music: args.music } : {}),
    ...(num(args["voice-volume"]) !== undefined ? { voiceVolume: num(args["voice-volume"]) } : {}),
    ...(num(args["sfx-volume"]) !== undefined ? { sfxVolume: num(args["sfx-volume"]) } : {}),
    ...(num(args["music-volume"]) !== undefined ? { musicVolume: num(args["music-volume"]) } : {}),
  };
  if (Object.keys(overrides).length) {
    storyboard.audio = AudioDesignSchema.parse({ ...(resolveAudioDesign(storyboard) ?? { sfx: false, music: null }), ...overrides });
  }
  const design = resolveAudioDesign(storyboard);
  console.log(
    design
      ? `Sound design: sfx ${design.sfx ? `on (×${design.sfxVolume})` : "off"}, music ${design.music ? `${design.music} (×${design.musicVolume}, ducks to ${design.duckTo})` : "off"}, voice ×${design.voiceVolume}`
      : "Sound design: off (voice-over only)",
  );
}
const transcript = TranscriptSchema.parse(JSON.parse(await readFile(path.join(projectDir, "transcript.json"), "utf8")));

// ---- Validate against the master timeline ---------------------------------
const issues = validateStoryboard(storyboard, transcript.durationMs);
for (const i of issues) console.warn(`[${i.severity}] ${i.sceneId ?? "storyboard"}: ${i.message}`);
if (issues.some((i) => i.severity === "error")) {
  console.error("Storyboard has errors; fix storyboard.json before rendering.");
  process.exit(1);
}
if (mode === "final" && transcript.timing !== "measured") {
  console.warn(`WARNING: subtitle timings are ${transcript.timing}, not measured word-by-word. Run Whisper transcription for exact sync.`);
}

// ---- Stage the voiceover into the Remotion public dir ---------------------
const publicDir = path.join(pkgRoot, "public");
const stageDir = path.join(publicDir, "_render", projectId);
await rm(stageDir, { recursive: true, force: true });
let audioSrc: string | null = null;
const files = await readdir(projectDir);
const voice = files.find((f) => AUDIO_EXTENSIONS.some((ext) => f === `voiceover.${ext}`));
if (voice) {
  await mkdir(stageDir, { recursive: true });
  await copyFile(path.join(projectDir, voice), path.join(stageDir, voice));
  audioSrc = `_render/${projectId}/${voice}`;
} else {
  console.warn("No voiceover.* found: rendering silently.");
}

const profile = mode === "final" ? RENDER_PROFILES.final : RENDER_PROFILES.preview;
const inputProps: ReelPropsInput = {
  storyboard,
  transcript,
  audioSrc,
  captions: CAPTION_DEFAULTS[storyboard.format],
  debugOverlay: mode !== "final" && profile.debugOverlay && !args.clean,
};
ReelPropsSchema.parse(inputProps);

// ---- Bundle + select -------------------------------------------------------
console.log("Bundling…");
const serveUrl = await bundle({ entryPoint: path.join(pkgRoot, "src/index.ts"), publicDir });
const browserExecutable = args.browser ?? process.env.REMOTION_BROWSER_EXECUTABLE ?? null;
const composition = await selectComposition({ serveUrl, id: COMPOSITION_ID, inputProps, browserExecutable });
const outDir = path.join(repoRoot, "out", projectId);
await mkdir(outDir, { recursive: true });

const timeline = computeTimeline(storyboard, FORMATS[storyboard.format].fps);

if (mode === "still" || mode === "stills") {
  const entries = timeline.entries.filter((e) => !args.scene || e.scene.id === args.scene);
  const outputs: string[] = [];
  for (const e of entries) {
    const frame = Math.round((e.startFrame + e.endFrame) / 2);
    const output = path.join(outDir, `still${formatSuffix}-${e.scene.id}.jpg`);
    await renderStill({ serveUrl, composition, inputProps, frame, output, imageFormat: "jpeg", jpegQuality: 88, scale: 0.5, browserExecutable });
    outputs.push(output);
    console.log(`Still ${e.scene.id} @ frame ${frame} → ${path.relative(repoRoot, output)}`);
  }
  if (outputs.length > 1) contactSheet(outputs, path.join(outDir, "contact-sheet.jpg"));
} else {
  let frameRange: [number, number] | null = null;
  if (args.scene) {
    const e = timeline.entries.find((x) => x.scene.id === args.scene);
    if (!e) throw new Error(`No scene ${args.scene}`);
    frameRange = [Math.max(0, e.mountFrom), Math.min(timeline.durationInFrames - 1, e.mountFrom + e.mountDuration - 1)];
  }
  const outputLocation = args.out ? path.resolve(repoRoot, args.out) : path.join(outDir, `${projectId}-${mode}${formatSuffix}${args.scene ? `-${args.scene}` : ""}.mp4`);
  const started = Date.now();
  let lastLogged = -10;
  await renderMedia({
    serveUrl,
    composition,
    inputProps,
    codec: profile.codec,
    crf: profile.crf,
    pixelFormat: profile.pixelFormat,
    colorSpace: "bt709",
    audioCodec: profile.audioCodec,
    audioBitrate: profile.audioBitrate,
    scale: profile.scale,
    imageFormat: "jpeg",
    jpegQuality: mode === "final" ? 95 : 85,
    frameRange,
    outputLocation,
    browserExecutable,
    concurrency: args.concurrency ? Number(args.concurrency) : null,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 100);
      if (pct >= lastLogged + 10) {
        lastLogged = pct;
        console.log(`Rendering ${pct}%`);
      }
    },
  });
  const secs = ((Date.now() - started) / 1000).toFixed(0);
  console.log(`Done in ${secs}s → ${path.relative(repoRoot, outputLocation)}`);
}

await rm(stageDir, { recursive: true, force: true });

/** Tiles per-scene stills into one review image with ffmpeg (if installed). */
function contactSheet(inputs: string[], output: string) {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
  } catch {
    return;
  }
  const cols = Math.min(3, inputs.length);
  const rows = Math.ceil(inputs.length / cols);
  const all = [...inputs, ...Array.from({ length: cols * rows - inputs.length }, () => inputs[inputs.length - 1]!)];
  const scaled = all.map((_, i) => `[${i}:v]scale=360:-1[v${i}]`).join(";");
  const layout = all
    .map((_, i) => {
      const x = (i % cols) * 360;
      const row = Math.floor(i / cols);
      const y = row === 0 ? "0" : Array.from({ length: row }, () => "h0").join("+");
      return `${x}_${y}`;
    })
    .join("|");
  const filter = `${scaled};${all.map((_, i) => `[v${i}]`).join("")}xstack=inputs=${all.length}:layout=${layout}`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...all.flatMap((f) => ["-i", f]), "-filter_complex", filter, "-frames:v", "1", output]);
  console.log(`Contact sheet → ${path.relative(repoRoot, output)}`);
}
