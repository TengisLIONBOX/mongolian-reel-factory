/**
 * OPTIONAL, DISABLED extension points. The system never requires a paid
 * service; these stubs only show where a paid provider would plug in behind
 * the same interface. They make no network calls and always throw.
 */
import { ProviderNotEnabledError, type TranscriptionProvider } from "./provider";

export const openAiTranscription: TranscriptionProvider = {
  id: "openai",
  label: "OpenAI transcription",
  paid: true,
  requiredEnv: ["OPENAI_API_KEY"],
  async transcribe() {
    throw new ProviderNotEnabledError("openai", "paid providers are disabled in this free-only setup.");
  },
};

export const elevenLabsScribe: TranscriptionProvider = {
  id: "elevenlabs",
  label: "ElevenLabs Scribe",
  paid: true,
  requiredEnv: ["ELEVENLABS_API_KEY"],
  async transcribe() {
    throw new ProviderNotEnabledError("elevenlabs", "paid providers are disabled in this free-only setup.");
  },
};
