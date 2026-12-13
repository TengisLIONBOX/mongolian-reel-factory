#!/usr/bin/env python3
"""Free Mongolian transcription with faster-whisper (open-source Whisper).

Writes a JSON document matching TranscriptSchema in packages/shared:
  {language, source, timing, text, words[{text,startMs,endMs,confidence}], durationMs}

Runs on CPU (GitHub Actions runner or any Linux box). No API keys, no paid
services. Model weights are downloaded once from Hugging Face and cached.
"""
from __future__ import annotations

import argparse
import json
import sys
import time


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--audio", required=True, help="Path to the voiceover (wav/mp3/m4a/flac/ogg)")
    parser.add_argument("--out", required=True, help="Output JSON path")
    parser.add_argument("--model", default="large-v3", help="faster-whisper model (large-v3, medium, small, ...)")
    parser.add_argument("--compute-type", default="int8", help="int8 is fastest on CPU")
    parser.add_argument("--beam-size", type=int, default=5)
    parser.add_argument("--initial-prompt", default=None, help="Text that biases spelling (e.g. the start of your script)")
    args = parser.parse_args()

    from faster_whisper import WhisperModel  # imported late so --help works without the package

    started = time.time()
    model = WhisperModel(args.model, device="cpu", compute_type=args.compute_type)
    segments, info = model.transcribe(
        args.audio,
        language="mn",
        task="transcribe",
        beam_size=args.beam_size,
        word_timestamps=True,
        vad_filter=True,
        condition_on_previous_text=False,
        initial_prompt=args.initial_prompt,
    )

    words = []
    for segment in segments:
        for w in segment.words or []:
            text = w.word.strip()
            if not text:
                continue
            words.append(
                {
                    "text": text,
                    "startMs": round(w.start * 1000, 1),
                    "endMs": round(max(w.end, w.start) * 1000, 1),
                    "confidence": round(float(w.probability), 3),
                }
            )
        print(f"[{segment.start:7.2f}s] {segment.text.strip()}", file=sys.stderr)

    duration_ms = round(info.duration * 1000, 1)
    doc = {
        "language": "mn",
        "source": "whisper",
        "timing": "measured",
        "text": " ".join(w["text"] for w in words),
        "words": words,
        "durationMs": duration_ms,
    }
    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump(doc, fh, ensure_ascii=False, indent=2)

    elapsed = time.time() - started
    print(
        f"Transcribed {info.duration:.1f}s of audio into {len(words)} words in {elapsed:.0f}s "
        f"(model {args.model}, detected language prob {info.language_probability:.2f}).",
        file=sys.stderr,
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
