import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { TranscriptSchema, type Transcript } from "@reel/shared";
import { alignScriptToTranscript } from "./align-script";
import type { TranscriptionInput, TranscriptionProvider } from "./provider";

/** tools/whisper/transcribe.py relative to this file. */
const SCRIPT = fileURLToPath(new URL("../../../../tools/whisper/transcribe.py", import.meta.url));

export interface WhisperOptions {
  /** faster-whisper model name. large-v3 is the most accurate for Mongolian; "medium" is ~2x faster. */
  model?: string;
  python?: string;
  outPath: string;
}

/**
 * Free, open-source Whisper (faster-whisper / CTranslate2) running on CPU.
 * Runs wherever the pipeline runs: a GitHub Actions runner or a Claude Code
 * cloud session. Model weights are downloaded once from Hugging Face (free).
 */
export function createWhisperProvider(opts: WhisperOptions): TranscriptionProvider {
  return {
    id: "whisper",
    label: `Whisper ${opts.model ?? "large-v3"} (local, free)`,
    paid: false,
    requiredEnv: [],
    async transcribe(input: TranscriptionInput): Promise<Transcript> {
      const args = [SCRIPT, "--audio", input.audioPath, "--out", opts.outPath, "--model", opts.model ?? "large-v3"];
      if (input.script) args.push("--initial-prompt", input.script.slice(0, 800));
      await run(opts.python ?? "python3", args);
      const raw = TranscriptSchema.parse(JSON.parse(await readFile(opts.outPath, "utf8")));
      return input.script ? alignScriptToTranscript(input.script, raw) : raw;
    },
  };
}

function run(cmd: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: "inherit" });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} exited with code ${code}`))));
  });
}
