import React, { useMemo } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import type { CaptionStyle, Transcript } from "@reel/shared";
import { buildCaptionPages } from "@reel/shared";
import { useAbsoluteFrame } from "../lib/time";
import { fonts } from "../theme/fonts";
import { lerp } from "../theme/easing";
import { palette } from "../theme/palette";

/**
 * Word-highlighted subtitles. Pages are sentence-aware (see
 * buildCaptionPages); the active word turns gold, pops slightly and glows. Positioned above the
 * bottom area that Instagram/TikTok cover with their UI.
 */
export const CaptionTrack: React.FC<{ transcript: Transcript; style: CaptionStyle; variant?: "gold" | "minimal" | "cyan" }> = ({
  transcript,
  style,
  variant = "gold",
}) => {
  const { fps, height, width } = useVideoConfig();
  // Keep lines well inside the frame: 6.5 % side margins on vertical, 14 % on 16:9.
  const side = Math.round(width * (width > height ? 0.14 : 0.065));
  const frame = useAbsoluteFrame();
  const timeMs = (frame / fps) * 1000;

  const pages = useMemo(
    () => buildCaptionPages(transcript.words, { maxChars: style.maxChars, maxWords: style.maxWords }),
    [transcript.words, style.maxChars, style.maxWords],
  );

  const page = pages.find((p) => timeMs >= p.startMs && timeMs < p.endMs);
  if (!page) return null;

  const sincePage = ((timeMs - page.startMs) / 1000) * fps;
  const enter = lerp(sincePage, [0, 7], [0, 1]);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: side,
          right: side,
          top: style.anchorY * height,
          transform: `translateY(-50%) translateY(${(1 - enter) * 18}px)`,
          opacity: enter,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          rowGap: 6,
          fontFamily: fonts.body,
          fontWeight: variant === "minimal" ? 600 : variant === "cyan" ? 700 : 800,
          fontSize: variant === "minimal" ? 58 : variant === "cyan" ? (height > width ? 60 : 48) : 66,
          columnGap: variant === "cyan" ? 16 : 24,
          lineHeight: 1.15,
          textAlign: "center",
        }}
      >
        {page.words.map((word, i) => {
          const active = timeMs >= word.startMs && timeMs < word.endMs;
          const past = timeMs >= word.endMs;
          const pop = active ? lerp(((timeMs - word.startMs) / 1000) * fps, [0, 4], [1.0, 1.05]) : 1;
          if (variant === "cyan") {
            // Explainer subtitles: white, the spoken word in cyan; upcoming words dimmed.
            return (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  color: active ? "#38e1ff" : past ? "#f4f8fb" : "rgba(244,248,251,0.5)",
                  textShadow: active ? "0 0 18px rgba(56,225,255,0.55), 0 2px 10px rgba(0,0,0,0.9)" : "0 2px 10px rgba(0,0,0,0.9)",
                }}
              >
                {word.text}
              </span>
            );
          }
          if (variant === "minimal") {
            // Clean white type: spoken words at full white, upcoming words dimmed. No glow, no pop.
            return (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  color: active || past ? "rgba(242,240,235,1)" : "rgba(242,240,235,0.42)",
                  textShadow: "0 2px 12px rgba(0,0,0,0.9)",
                  letterSpacing: 0.5,
                }}
              >
                {word.text}
              </span>
            );
          }
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                transform: `scale(${pop})`,
                color: active ? palette.goldLight : past ? palette.ivory : "rgba(255,246,227,0.78)",
                WebkitTextStroke: "2px rgba(8,3,20,0.85)",
                paintOrder: "stroke fill",
                textShadow: active
                  ? `0 0 24px rgba(244,194,85,0.85), 0 0 50px rgba(244,194,85,0.4), 0 4px 10px rgba(0,0,0,0.8)`
                  : `0 4px 12px rgba(0,0,0,0.85)`,
              }}
            >
              {word.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
