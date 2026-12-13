import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

/** Low drifting mist bands; place between parallax layers for depth. */
export const Fog: React.FC<{ y?: number; height?: number; opacity?: number; color?: string; speed?: number }> = ({
  y = 70,
  height = 30,
  opacity = 0.5,
  color = "122, 70, 200",
  speed = 1,
}) => {
  const frame = useCurrentFrame();
  const shift = (frame * 0.6 * speed) % 2000;
  return (
    <AbsoluteFill style={{ opacity, mixBlendMode: "screen", pointerEvents: "none" }}>
      {[0, 1].map((k) => (
        <div
          key={k}
          style={{
            position: "absolute",
            top: `${y - height / 2 + k * height * 0.3}%`,
            left: -1000 + ((shift * (k ? -0.7 : 1)) % 1000),
            width: 4000,
            height: `${height}%`,
            background: `repeating-radial-gradient(ellipse 600px 120px at 50% 50%, rgba(${color},0.35) 0%, rgba(${color},0.12) 40%, rgba(${color},0) 70%)`,
            WebkitMaskImage: "linear-gradient(180deg, transparent, black 40%, black 60%, transparent)",
            maskImage: "linear-gradient(180deg, transparent, black 40%, black 60%, transparent)",
          }}
        />
      ))}
    </AbsoluteFill>
  );
};
