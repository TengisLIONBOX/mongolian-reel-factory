import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

/** Cinematic vignette. */
export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.85 }) => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background: `radial-gradient(120% 90% at 50% 45%, rgba(0,0,0,0) 45%, rgba(3,1,8,${0.55 * strength}) 80%, rgba(3,1,8,${strength}) 100%)`,
    }}
  />
);

/**
 * Animated film grain. Drawn at half resolution and scaled up (fast), with a
 * new noise seed every 2 frames.
 */
export const FilmGrain: React.FC<{ opacity?: number }> = ({ opacity = 0.07 }) => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 2) % 97;
  return (
    <AbsoluteFill style={{ opacity, mixBlendMode: "overlay", pointerEvents: "none" }}>
      <svg width="100%" height="100%" viewBox="0 0 540 960" preserveAspectRatio="none">
        <filter id={`grain-${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="540" height="960" filter={`url(#grain-${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};
