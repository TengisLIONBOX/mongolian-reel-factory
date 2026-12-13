import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { seededArray } from "../lib/random";

/** Twinkling starfield (cheap: plain divs with radial gradients). */
export const Stars: React.FC<{ count?: number; seed?: string; maxY?: number; opacity?: number }> = ({
  count = 140,
  seed = "stars",
  maxY = 1,
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const stars = useMemo(
    () =>
      seededArray(count, seed, (r) => ({
        x: r("x") * 100,
        y: Math.pow(r("y"), 1.4) * maxY * 100,
        size: r("s") < 0.92 ? r("a", 1.2, 2.6) : r("b", 3, 5.5),
        phase: r("p", 0, Math.PI * 2),
        speed: r("v", 0.04, 0.12),
        gold: r("g") > 0.8,
      })),
    [count, seed, maxY],
  );
  return (
    <AbsoluteFill style={{ opacity }}>
      {stars.map((s, i) => {
        const tw = 0.55 + 0.45 * Math.sin(frame * s.speed + s.phase);
        const color = s.gold ? "255, 220, 150" : "235, 225, 255";
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.size * 3,
              height: s.size * 3,
              marginLeft: -s.size * 1.5,
              marginTop: -s.size * 1.5,
              borderRadius: "50%",
              opacity: tw,
              background: `radial-gradient(circle, rgba(${color},1) 0%, rgba(${color},0.5) 22%, rgba(${color},0) 60%)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
