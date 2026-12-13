import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

/** Volumetric god-rays from a light source, slowly rotating. */
export const LightRays: React.FC<{ x?: number; y?: number; opacity?: number; color?: string; spread?: number }> = ({
  x = 50,
  y = 20,
  opacity = 0.5,
  color = "255, 214, 140",
  spread = 1,
}) => {
  const frame = useCurrentFrame();
  const rot = frame * 0.05;
  const rays = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * 360;
    const w = 3 + ((i * 7) % 5);
    return `rgba(${color}, ${0.18 + ((i * 13) % 7) / 40}) ${a}deg, rgba(${color},0) ${a + w * spread}deg`;
  }).join(", ");
  return (
    <AbsoluteFill
      style={{
        opacity,
        mixBlendMode: "screen",
        background: `conic-gradient(from ${rot}deg at ${x}% ${y}%, ${rays})`,
        WebkitMaskImage: `radial-gradient(70% 60% at ${x}% ${y}%, black 0%, rgba(0,0,0,0.5) 40%, transparent 80%)`,
        maskImage: `radial-gradient(70% 60% at ${x}% ${y}%, black 0%, rgba(0,0,0,0.5) 40%, transparent 80%)`,
      }}
    />
  );
};
