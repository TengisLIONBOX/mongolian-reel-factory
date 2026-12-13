import React from "react";
import { fonts } from "../theme/fonts";
import { lerp } from "../theme/easing";
import { glow, goldGradientText, palette } from "../theme/palette";

/**
 * Word-by-word cinematic text reveal: each word rises, un-blurs and fades in
 * with a stagger. `frame` is relative to when the reveal should start.
 */
export const RevealText: React.FC<{
  text: string;
  frame: number;
  stagger?: number;
  size: number;
  font?: "display" | "body";
  weight?: number;
  gold?: boolean;
  align?: "center" | "left";
  lineHeight?: number;
  letterSpacing?: number;
  maxWidth?: number;
}> = ({ text, frame, stagger = 4, size, font = "display", weight = 700, gold = false, align = "center", lineHeight = 1.1, letterSpacing = 0, maxWidth = 920 }) => {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <div
      style={{
        fontFamily: fonts[font],
        fontWeight: weight,
        fontSize: size,
        lineHeight,
        letterSpacing,
        textAlign: align,
        maxWidth,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: align === "center" ? "center" : "flex-start",
        columnGap: size * 0.28,
      }}
    >
      {words.map((w, i) => {
        const f = frame - i * stagger;
        const t = lerp(f, [0, 22], [0, 1]);
        const blur = t < 1 ? `blur(${((1 - t) * 10).toFixed(2)}px)` : "";
        const look: React.CSSProperties = gold
          ? { ...goldGradientText, filter: `${blur} drop-shadow(0 0 14px rgba(244,194,85,0.45))` }
          : { color: palette.ivory, textShadow: glow.ivoryText, filter: blur || undefined };
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: t,
              transform: `translateY(${(1 - t) * size * 0.45}px) scale(${0.94 + 0.06 * t})`,
              ...look,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

/** A golden hairline that draws itself from the centre outward, with a bright spark. */
export const GoldLine: React.FC<{ frame: number; width?: number; delay?: number }> = ({ frame, width = 420, delay = 0 }) => {
  const t = lerp(frame - delay, [0, 26], [0, 1]);
  return (
    <div style={{ position: "relative", width, height: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          width: width * t,
          height: 2,
          background: `linear-gradient(90deg, transparent, ${palette.gold} 20%, ${palette.goldLight} 50%, ${palette.gold} 80%, transparent)`,
          boxShadow: `0 0 12px ${palette.gold}`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 10,
          height: 10,
          transform: "rotate(45deg)",
          background: palette.goldLight,
          boxShadow: `0 0 16px ${palette.gold}, 0 0 30px ${palette.gold}`,
          opacity: t,
        }}
      />
    </div>
  );
};
