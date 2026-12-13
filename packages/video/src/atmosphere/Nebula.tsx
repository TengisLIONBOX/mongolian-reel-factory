import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { palette } from "../theme/palette";

const clouds = [
  { x: 22, y: 26, w: 900, h: 700, c: "154, 99, 255", a: 0.35, sx: 0.0011, sy: 0.0009 },
  { x: 78, y: 40, w: 1000, h: 820, c: "194, 71, 201", a: 0.22, sx: 0.0008, sy: 0.0012 },
  { x: 50, y: 62, w: 1200, h: 900, c: "59, 23, 125", a: 0.6, sx: 0.0006, sy: 0.0007 },
  { x: 35, y: 78, w: 900, h: 600, c: "244, 194, 85", a: 0.1, sx: 0.0013, sy: 0.001 },
];

/** Slowly breathing nebula clouds; screen-blended radial gradients. */
export const Nebula: React.FC<{ intensity?: number }> = ({ intensity = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen" }}>
      {clouds.map((c, i) => {
        const dx = Math.sin(frame * c.sx * 6 + i) * 40;
        const dy = Math.cos(frame * c.sy * 6 + i * 2) * 30;
        const breathe = 1 + 0.06 * Math.sin(frame * 0.02 + i);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${c.x}%`,
              top: `${c.y}%`,
              width: c.w,
              height: c.h,
              transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(${breathe})`,
              background: `radial-gradient(closest-side, rgba(${c.c}, ${c.a * intensity}) 0%, rgba(${c.c}, ${c.a * 0.4 * intensity}) 45%, rgba(${c.c}, 0) 100%)`,
            }}
          />
        );
      })}
      <AbsoluteFill style={{ background: `radial-gradient(60% 40% at 50% 40%, ${palette.violet}18, transparent 70%)` }} />
    </AbsoluteFill>
  );
};
