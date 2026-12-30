/**
 * Project pipeline CLI (free tools only). Run from the repo root:
 *
 *   npm run reel -- new <id> "<title>"      create projects/<id>/
 *   npm run reel -- transcribe <id>          Whisper → transcript.json + subtitles.srt
 *   npm run reel -- storyboard <id> [--force] first-draft storyboard.json
 *   npm run reel -- validate <id>            check storyboard against the voiceover
 *
 * Transcription options:
 *   --engine whisper   faster-whisper + alignment to script.txt (default)
 *   --engine silence   script.txt anchored to pauses measured with ffmpeg (fast, no model download)
 *                      --noise -35 (dB) and --min-pause 0.18 (s) tune pause detection; for a
 *                      narrator who barely pauses try --noise=-30 --min-pause 0.12
 *   --engine estimate  script.txt spread evenly (drafts only)
 *   --model large-v3|medium|small
 *   --compare-only     run Whisper, report accuracy vs script.txt and timing drift vs the
 *                      current transcript.json, write transcript.whisper.json only
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  AUDIO_EXTENSIONS,
  projectPaths,
  ProjectSchema,
  StoryboardSchema,
  TranscriptSchema,
  validateStoryboard,
  type Transcript,
} from "@reel/shared";
import {
  compareToScript,
  createWhisperProvider,
  DEFAULT_CAST,
  alignScriptToSilences,
  estimateTimingsFromScript,
  speechFromSilencedetect,
  generateHeuristicStoryboard,
  toSrt,
} from "../src/index";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    force: { type: "boolean", default: false },
    model: { type: "string", default: "large-v3" },
    engine: { type: "string", default: "whisper" },
    "compare-only": { type: "boolean", default: false },
    noise: { type: "string", default: "-35" },
    "min-pause": { type: "string", default: "0.18" },
  },
});
const [command, id, ...rest] = positionals;
if (!command || !id) {
  console.error("Usage: npm run reel -- <new|transcribe|storyboard|validate> <project-id> [...]");
  process.exit(1);
}
const p = projectPaths(path.join(repoRoot, "projects"), id);
const readJson = async (file: string) => JSON.parse(await readFile(file, "utf8"));
const writeJson = (file: string, data: unknown) => writeFile(file, JSON.stringify(data, null, 2) + "\n");
const rel = (f: string) => path.relative(repoRoot, f);

async function loadProject() {
  if (!existsSync(p.project)) throw new Error(`No project at ${rel(p.dir)}. Run: npm run reel -- new ${id} "Title"`);
  return ProjectSchema.parse(await readJson(p.project));
}

async function findVoiceover(): Promise<string | null> {
  const files = await readdir(p.dir);
  const f = files.find((name) => AUDIO_EXTENSIONS.some((ext) => name === `voiceover.${ext}`));
  return f ? path.join(p.dir, f) : null;
}

function probeDurationMs(file: string): number {
  const out = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  const secs = Number(out.trim());
  if (!Number.isFinite(secs) || secs <= 0) throw new Error(`Could not read duration of ${file}`);
  return Math.round(secs * 1000);
}

/** Speech segments from ffmpeg silencedetect (defaults: pauses ≥ 180 ms below −35 dB). */
function detectSpeech(file: string, durationMs: number) {
  const noise = Number(values.noise);
  const minPause = Number(values["min-pause"]);
  if (!Number.isFinite(noise) || !Number.isFinite(minPause)) throw new Error("--noise and --min-pause must be numbers");
  const res = spawnSync("ffmpeg", ["-hide_banner", "-i", file, "-af", `silencedetect=noise=${noise}dB:d=${minPause}`, "-f", "null", "-"], { encoding: "utf8" });
  if (res.status !== 0) throw new Error(`ffmpeg failed: ${res.stderr.slice(-400)}`);
  const speech = speechFromSilencedetect(res.stderr, durationMs);
  // Measure the hiss at each speech edge (fricatives such as ш ж с ч), so the
  // aligner can tell which side of a pause a word like «биш» belongs to.
  const pcm = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], { maxBuffer: 1 << 30 });
  if (pcm.status === 0 && pcm.stdout?.length) {
    const x = new Int16Array(pcm.stdout.buffer, pcm.stdout.byteOffset, Math.floor(pcm.stdout.length / 2));
    const hiss = (fromMs: number, toMs: number) => {
      const a = Math.max(1, Math.round((fromMs / 1000) * 16000));
      const b = Math.min(x.length, Math.round((toMs / 1000) * 16000));
      let e = 0;
      let d = 0;
      for (let i = a; i < b; i++) {
        e += x[i]! * x[i]!;
        d += (x[i]! - x[i - 1]!) ** 2;
      }
      return e > 0 ? d / e / 4 : 0;
    };
    for (const seg of speech) {
      seg.hissStart = hiss(seg.startMs, seg.startMs + 60);
      seg.hissEnd = hiss(seg.endMs - 60, seg.endMs);
    }
  }
  return speech;
}

async function touch(update: Partial<ReturnType<typeof ProjectSchema.parse>>) {
  const project = await loadProject();
  await writeJson(p.project, { ...project, ...update, updatedAt: new Date().toISOString() });
}

switch (command) {
  case "new": {
    if (existsSync(p.project)) throw new Error(`${rel(p.project)} already exists.`);
    await mkdir(p.dir, { recursive: true });
    const now = new Date().toISOString();
    await writeJson(p.project, ProjectSchema.parse({ id, title: rest.join(" ") || id, createdAt: now, updatedAt: now }));
    console.log(`Created ${rel(p.dir)}/. Next: add voiceover.(wav|mp3|m4a) and, ideally, script.txt.`);
    break;
  }

  case "transcribe": {
    await loadProject();
    const voice = await findVoiceover();
    if (!voice) throw new Error(`Add ${rel(p.dir)}/voiceover.(${AUDIO_EXTENSIONS.join("|")}) first.`);
    const durationMs = probeDurationMs(voice);
    const script = existsSync(p.script) ? (await readFile(p.script, "utf8")).trim() : undefined;

    let transcript: Transcript;
    if (values.engine === "estimate") {
      if (!script) throw new Error("--engine estimate needs script.txt");
      transcript = estimateTimingsFromScript(script, durationMs);
      console.log("Estimated timings from script.txt (no Whisper).");
    } else if (values.engine === "silence") {
      if (!script) throw new Error("--engine silence needs script.txt");
      const speech = detectSpeech(voice, durationMs);
      transcript = alignScriptToSilences(script, durationMs, speech);
      console.log(`Anchored script.txt to ${speech.length} speech segments measured in the voiceover.`);
    } else if (values["compare-only"]) {
      const whisper = createWhisperProvider({ model: values.model, outPath: p.whisperTranscript });
      const aligned = await whisper.transcribe({ audioPath: voice, durationMs, script });
      const raw = TranscriptSchema.parse(await readJson(p.whisperTranscript));
      if (script) {
        const score = compareToScript(raw, script);
        console.log(`Whisper (${values.model}) vs script: WER ${(score.wer * 100).toFixed(1)}% (${score.referenceWords} words).`);
      }
      if (existsSync(p.transcript)) {
        const current = TranscriptSchema.parse(await readJson(p.transcript));
        const n = Math.min(current.words.length, aligned.words.length);
        const diffs = Array.from({ length: n }, (_, i) => Math.abs(current.words[i]!.startMs - aligned.words[i]!.startMs));
        const mean = diffs.reduce((a, b) => a + b, 0) / Math.max(1, n);
        console.log(`Word start difference vs current transcript.json (${current.source}): mean ${mean.toFixed(0)} ms, max ${Math.max(...diffs).toFixed(0)} ms.`);
      }
      console.log("Compare-only: transcript.json was not changed.");
      break;
    } else if (values.engine === "whisper") {
      const whisper = createWhisperProvider({ model: values.model, outPath: p.whisperTranscript });
      transcript = await whisper.transcribe({ audioPath: voice, durationMs, script });
      if (script) {
        const raw = TranscriptSchema.parse(await readJson(p.whisperTranscript));
        const score = compareToScript(raw, script);
        console.log(
          `Whisper vs script: WER ${(score.wer * 100).toFixed(1)}% ` +
            `(${score.substitutions} substituted, ${score.deletions} missed, ${score.insertions} extra of ${score.referenceWords} words). ` +
            `Subtitles use your script's spelling with Whisper's timings.`,
        );
      } else {
        console.log("No script.txt: subtitles use Whisper's text. Review transcript.json before the final render.");
      }
    } else {
      throw new Error(`Unknown --engine ${values.engine}`);
    }
    // The audio file is the master clock, whatever engine produced the words.
    transcript = { ...transcript, durationMs };
    await writeJson(p.transcript, transcript);
    await writeFile(p.subtitles, toSrt(transcript));
    await touch({ audio: { path: rel(voice), durationMs } });
    console.log(`Wrote ${rel(p.transcript)} and ${rel(p.subtitles)} (${transcript.words.length} words, ${(durationMs / 1000).toFixed(1)}s).`);
    break;
  }

  case "storyboard": {
    const project = await loadProject();
    if (existsSync(p.storyboard) && !values.force) {
      console.log(`${rel(p.storyboard)} exists; keeping your edits (use --force to regenerate).`);
      break;
    }
    const transcript = TranscriptSchema.parse(await readJson(p.transcript));
    const sb = generateHeuristicStoryboard(transcript, { title: project.title, characters: DEFAULT_CAST });
    await writeJson(p.storyboard, sb);
    console.log(`Wrote ${rel(p.storyboard)} with ${sb.scenes.length} scenes.`);
    break;
  }

  case "validate": {
    const transcript = TranscriptSchema.parse(await readJson(p.transcript));
    const sb = StoryboardSchema.parse(await readJson(p.storyboard));
    const issues = validateStoryboard(sb, transcript.durationMs);
    for (const i of issues) console.log(`[${i.severity}] ${i.sceneId ?? "storyboard"}: ${i.message}`);
    const approved = sb.scenes.filter((s) => s.status === "approved").length;
    console.log(`${sb.scenes.length} scenes, ${approved} approved, ${issues.length} issue(s). Timing: ${transcript.timing}.`);
    if (issues.some((i) => i.severity === "error")) process.exit(1);
    break;
  }

  default:
    console.error(`Unknown command "${command}"`);
    process.exit(1);
}
