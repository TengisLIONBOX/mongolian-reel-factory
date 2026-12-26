/**
 * "Infographic" style bible (16:9 explainers): dark navy / near-black ground,
 * bright cyan–turquoise accents with soft glow, bold modern type, clean
 * spacing. One idea per scene; every animation carries information.
 */
export const info = {
  bgCenter: "#0b1a2e",
  bgEdge: "#03070d",
  navy: "#0a1424",
  white: "#f4f8fb",
  dim: "rgba(244, 248, 251, 0.55)",
  cyan: "#38e1ff",
  turquoise: "#2ff3d0",
  cyanSoft: "rgba(56, 225, 255, 0.14)",
  cyanLine: "rgba(56, 225, 255, 0.35)",
  glow: (strength = 1) => `0 0 ${18 * strength}px rgba(56,225,255,${0.55 * strength}), 0 0 ${48 * strength}px rgba(56,225,255,${0.25 * strength})`,
  svgGlow: "drop-shadow(0 0 8px rgba(56,225,255,0.6)) drop-shadow(0 0 22px rgba(56,225,255,0.25))",
} as const;

/** Thousands with a thin space, e.g. 5000 → "5 000". */
export const groupDigits = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u2009");
