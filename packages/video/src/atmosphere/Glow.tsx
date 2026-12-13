import React from "react";
import { useCurrentFrame } from "remotion";

/** A pulsing light source (sun, lantern, magic). */
export const GlowOrb: React.FC<{ x: number; y: number; size: number; color?: string; core?: string; pulse?: number; opacity?: number }> = ({
  x,
  y,
  size,
  color = "244, 194, 85",
  core = "255, 248, 225",
  pulse = 0.06,
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const s = size * (1 + pulse * Math.sin(frame * 0.06));
  return (
    <div
      style={{
        position: "absolute",
        left: x - s / 2,
        top: y - s / 2,
        width: s,
        height: s,
        borderRadius: "50%",
        opacity,
        mixBlendMode: "screen",
        background: `radial-gradient(circle, rgba(${core},1) 0%, rgba(${core},0.9) 8%, rgba(${color},0.75) 16%, rgba(${color},0.28) 34%, rgba(${color},0.08) 55%, rgba(${color},0) 72%)`,
      }}
    />
  );
};
