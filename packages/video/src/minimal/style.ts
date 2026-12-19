/**
 * "Minimal Noir" style bible: near-black ground, restrained white line-art,
 * one idea per scene, slow eased motion. No colour accents.
 */
export const noir = {
  black: "#050505",
  ink: "#000000",
  white: "#f2f0eb",
  /** Line art default. */
  line: "rgba(242, 240, 235, 0.92)",
  dim: "rgba(242, 240, 235, 0.35)",
  faint: "rgba(242, 240, 235, 0.12)",
  /** Hairline stroke width at 1080 px wide. */
  stroke: 3,
  /** Very soft bloom so lines feel lit, not printed. */
  bloom: "drop-shadow(0 0 6px rgba(242,240,235,0.35))",
} as const;
