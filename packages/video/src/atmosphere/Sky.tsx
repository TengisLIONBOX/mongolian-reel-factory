import React from "react";
import { AbsoluteFill } from "remotion";
import type { BackgroundPreset } from "@reel/shared";
import { palette } from "../theme/palette";

const skies: Record<BackgroundPreset, string> = {
  nebula: `radial-gradient(120% 80% at 50% 35%, ${palette.purple800} 0%, ${palette.deep} 45%, ${palette.ink} 100%)`,
  "steppe-night": `linear-gradient(180deg, ${palette.ink} 0%, ${palette.deep} 35%, ${palette.purple800} 62%, #4a1d6e 74%, ${palette.deep} 100%)`,
  sanctum: `radial-gradient(90% 60% at 50% 42%, #3a1466 0%, ${palette.night} 60%, ${palette.ink} 100%)`,
  void: `radial-gradient(70% 50% at 50% 45%, #1c0a38 0%, ${palette.ink} 75%)`,
  dawn: `linear-gradient(180deg, ${palette.night} 0%, ${palette.purple800} 38%, #7a2f7f 58%, #d0704a 70%, ${palette.purple900} 100%)`,
};

export const Sky: React.FC<{ preset: BackgroundPreset }> = ({ preset }) => <AbsoluteFill style={{ background: skies[preset] }} />;
