import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { noise2D } from "@remotion/noise";
import { palette } from "../theme/palette";

const W = 1080;
const H = 1920;

/**
 * Procedural mountain ridge silhouette (seeded noise → SVG path) with a thin
 * golden rim light along the crest.
 */
export const Ridge: React.FC<{
  seed: string;
  /** Baseline as fraction of height. */
  base: number;
  /** Peak amplitude in px. */
  amplitude: number;
  roughness?: number;
  fill: string;
  rim?: string;
  rimOpacity?: number;
}> = ({ seed, base, amplitude, roughness = 1, fill, rim = palette.gold, rimOpacity = 0.6 }) => {
  const d = useMemo(() => {
    const pts: string[] = [];
    const step = 12;
    for (let x = -40; x <= W + 40; x += step) {
      const n =
        noise2D(seed, x * 0.0018 * roughness, 0) * 0.65 +
        noise2D(seed + "b", x * 0.006 * roughness, 1) * 0.25 +
        noise2D(seed + "c", x * 0.02 * roughness, 2) * 0.1;
      pts.push(`${x},${(base * H - (n + 0.6) * amplitude).toFixed(1)}`);
    }
    return pts;
  }, [seed, base, amplitude, roughness]);
  const crest = `M ${d.join(" L ")}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0 }} preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id={`rg-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={fill} stopOpacity="1" />
          <stop offset="1" stopColor={palette.ink} stopOpacity="1" />
        </linearGradient>
      </defs>
      <path d={`${crest} L ${W + 40},${H} L -40,${H} Z`} fill={`url(#rg-${seed})`} />
      <path d={crest} fill="none" stroke={rim} strokeOpacity={rimOpacity} strokeWidth={2.2} />
    </svg>
  );
};

/** A Mongolian ger (yurt) silhouette with a warm glowing doorway. */
export const Ger: React.FC<{ x: number; y: number; scale?: number; glow?: number; seed?: number }> = ({ x, y, scale = 1, glow = 1, seed = 0 }) => {
  const frame = useCurrentFrame();
  const flicker = 0.85 + 0.15 * Math.sin(frame * 0.35 + seed) * Math.sin(frame * 0.13 + seed * 2);
  return (
    <svg
      viewBox="0 0 200 130"
      width={200 * scale}
      height={130 * scale}
      style={{ position: "absolute", left: x - 100 * scale, top: y - 130 * scale, overflow: "visible" }}
    >
      <defs>
        <radialGradient id={`door-${seed}`} cx="0.5" cy="0.8" r="0.8">
          <stop offset="0" stopColor="#fff1c4" />
          <stop offset="0.5" stopColor={palette.amber} />
          <stop offset="1" stopColor={palette.goldDeep} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="128" rx={120} ry={22} fill={`rgba(255,170,70,${0.18 * glow * flicker})`} />
      {/* roof + wall */}
      <path d="M100 18 L182 62 L182 66 L18 66 L18 62 Z" fill="#160a2b" />
      <rect x="22" y="64" width="156" height="62" rx="4" fill="#120824" />
      <path d="M18 62 L182 62" stroke={palette.gold} strokeOpacity={0.45} strokeWidth="2" />
      <path d="M100 18 L182 62 M100 18 L18 62" stroke={palette.gold} strokeOpacity={0.35} strokeWidth="1.5" />
      <rect x="22" y="84" width="156" height="5" fill={palette.goldDeep} opacity="0.35" />
      {/* toono (crown) */}
      <circle cx="100" cy="18" r="6" fill="#211038" stroke={palette.gold} strokeOpacity={0.5} />
      {/* door */}
      <rect x="86" y="88" width="28" height="38" rx="2" fill={`url(#door-${seed})`} opacity={glow * flicker} />
      <rect x="86" y="88" width="28" height="38" rx="2" fill="none" stroke={palette.goldLight} strokeOpacity={0.6} />
    </svg>
  );
};

/** Rotating sacred-geometry mandala, drawn with golden hairlines. */
export const SacredGeometry: React.FC<{ size?: number; opacity?: number; x?: number; y?: number }> = ({ size = 1300, opacity = 0.5, x = 540, y = 820 }) => {
  const frame = useCurrentFrame();
  const r = size / 2;
  const ring = (k: number) => r * (0.3 + k * 0.17);
  return (
    <svg
      viewBox={`${-r} ${-r} ${size} ${size}`}
      width={size}
      height={size}
      style={{ position: "absolute", left: x - r, top: y - r, opacity, mixBlendMode: "screen" }}
    >
      <g transform={`rotate(${frame * 0.12})`} stroke={palette.gold} fill="none" strokeOpacity="0.6">
        {[0, 1, 2, 3].map((k) => (
          <circle key={k} r={ring(k)} strokeWidth={k === 3 ? 2 : 1.2} strokeDasharray={k % 2 ? "4 10" : undefined} />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <line key={i} x1={0} y1={-ring(0)} x2={0} y2={-ring(3)} transform={`rotate(${i * 30})`} strokeWidth="1" strokeOpacity="0.4" />
        ))}
      </g>
      <g transform={`rotate(${-frame * 0.2})`} stroke={palette.goldLight} fill="none" strokeOpacity="0.55" strokeWidth="1.4">
        {[0, 1].map((k) => (
          <polygon
            key={k}
            points={Array.from({ length: 3 }, (_, i) => {
              const a = (i / 3) * Math.PI * 2 + (k * Math.PI) / 3 - Math.PI / 2;
              return `${Math.cos(a) * ring(2)},${Math.sin(a) * ring(2)}`;
            }).join(" ")}
          />
        ))}
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return <circle key={i} cx={Math.cos(a) * ring(0)} cy={Math.sin(a) * ring(0)} r={ring(0)} strokeOpacity="0.25" />;
        })}
      </g>
    </svg>
  );
};

export const Ground: React.FC<{ y: number; color?: string }> = ({ y, color = palette.night }) => (
  <AbsoluteFill style={{ top: `${y}%`, background: `linear-gradient(180deg, ${color} 0%, ${palette.ink} 100%)` }} />
);
