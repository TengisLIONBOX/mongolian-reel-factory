/**
 * "Mystic Gold" style bible — every component pulls colour from here so the
 * whole Reel stays visually consistent. Deep purple atmosphere, glowing gold
 * accents, warm ivory text.
 */
export const palette = {
  ink: "#05020c",
  night: "#0d0520",
  deep: "#170a33",
  purple900: "#1f0c45",
  purple800: "#2b1060",
  purple700: "#3b177d",
  purple500: "#6a2fc0",
  violet: "#9a63ff",
  lilac: "#c7a6ff",
  magenta: "#c247c9",
  gold: "#f4c255",
  goldLight: "#ffe5a3",
  goldDeep: "#c98a1d",
  amber: "#ff9e3d",
  ivory: "#fff6e3",
  ivoryDim: "rgba(255, 246, 227, 0.72)",
} as const;

export const glow = {
  /** Soft golden bloom for text. */
  goldText: `0 0 18px rgba(244, 194, 85, 0.55), 0 0 48px rgba(244, 194, 85, 0.25)`,
  ivoryText: `0 2px 10px rgba(5, 2, 12, 0.85), 0 0 28px rgba(154, 99, 255, 0.35)`,
} as const;

export const goldGradientText = {
  backgroundImage: `linear-gradient(180deg, ${"#fff3cf"} 0%, ${"#ffd77a"} 38%, ${"#e9a93a"} 70%, ${"#b8781a"} 100%)`,
  WebkitBackgroundClip: "text" as const,
  backgroundClip: "text" as const,
  color: "transparent",
};
