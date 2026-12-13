import type { Transcript, TranscriptSource } from "@reel/shared";

export interface TranscriptionInput {
  /** Local path of the master voiceover on the machine running the pipeline. */
  audioPath: string;
  durationMs: number;
  /** Exact script if the user supplied one; providers may use it as a prompt / for alignment. */
  script?: string;
  /** Domain vocabulary (names, places) to bias recognition. */
  vocabulary?: string[];
}

export interface TranscriptionProvider {
  readonly id: TranscriptSource;
  readonly label: string;
  /** True if this provider calls a paid external API. */
  readonly paid: boolean;
  /** Environment variables the provider needs (names only). */
  readonly requiredEnv: readonly string[];
  transcribe(input: TranscriptionInput): Promise<Transcript>;
}

export class ProviderNotEnabledError extends Error {
  constructor(providerId: string, reason: string) {
    super(`Transcription provider "${providerId}" is not enabled: ${reason}`);
    this.name = "ProviderNotEnabledError";
  }
}
