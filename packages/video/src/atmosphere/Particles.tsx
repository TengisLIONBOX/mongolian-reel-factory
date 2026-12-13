import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { seededArray } from "../lib/random";

/**
 * Golden dust motes drifting upward with a gentle sway. Rendered as divs with
 * radial gradients (no CSS blur) so it stays fast on CPU-only render runners.
 * Use two instances (background + foreground) for depth.
 */
export const Particles: React.FC<{
  count?: number;
  seed?: string;
  /** Size multiplier: >1 for out-of-focus foreground bokeh. */
  size?: number;
  speed?: number;
  opacity?: number;
  color?: string;
}> = ({ count = 70, seed = "dust", size = 1, speed = 1, opacity = 1, color = "255, 214, 130" }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const motes = useMemo(
    () =>
      seededArray(count, seed, (r) => ({
        x: r("x") * width,
        y: r("y") * height,
        s: r("s", 2, 7) * size,
        rise: r("v", 0.5, 1.8) * speed,
        sway: r("w", 10, 40),
        phase: r("p", 0, Math.PI * 2),
        flicker: r("f", 0.05, 0.15),
        a: r("a", 0.35, 1),
      })),
    [count, seed, size, speed, width, height],
  );
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity }}>
      {motes.map((m, i) => {
        const travel = height + 200;
        const y = ((((m.y - frame * m.rise) % travel) + travel) % travel) - 100;
        const x = m.x + Math.sin(frame * 0.03 + m.phase) * m.sway;
        const alpha = m.a * (0.6 + 0.4 * Math.sin(frame * m.flicker + m.phase));
        const d = m.s * 4;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - d / 2,
              top: y - d / 2,
              width: d,
              height: d,
              borderRadius: "50%",
              opacity: alpha,
              background: `radial-gradient(circle, rgba(255,250,235,1) 0%, rgba(${color},0.85) 18%, rgba(${color},0.25) 42%, rgba(${color},0) 70%)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
