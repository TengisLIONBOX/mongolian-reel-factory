import { manualScriptProvider } from "./manual-script";
import { elevenLabsScribe, openAiTranscription } from "./paid-providers";
import type { TranscriptionProvider } from "./provider";

export * from "./provider";
export * from "./manual-script";
export * from "./compare";
export * from "./align-script";
export * from "./whisper";
export * from "./silence-align";
export { openAiTranscription, elevenLabsScribe };

/**
 * Free providers that need no configuration. Whisper is created with
 * createWhisperProvider() because it needs an output path and model choice.
 * The paid stubs are listed separately and are never selected by default.
 */
export const freeTranscriptionProviders: Record<string, TranscriptionProvider> = {
  [manualScriptProvider.id]: manualScriptProvider,
};

export const optionalPaidProviders: Record<string, TranscriptionProvider> = {
  [openAiTranscription.id]: openAiTranscription,
  [elevenLabsScribe.id]: elevenLabsScribe,
};
