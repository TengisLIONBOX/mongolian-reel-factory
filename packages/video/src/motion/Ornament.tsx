import React from "react";
import { lerp } from "../theme/easing";
import { palette } from "../theme/palette";

/** Art-deco corner ornaments that draw themselves around a panel. */
export const OrnamentFrame: React.FC<{ frame: number; width: number; height: number; delay?: number }> = ({ frame, width, height, delay = 0 }) => {
  const t = lerp(frame - delay, [0, 30], [0, 1]);
  const len = 160;
  const corner = (x: number, y: number, sx: number, sy: number, k: number) => (
    <g key={k} transform={`translate(${x} ${y}) scale(${sx} ${sy})`}>
      <path d={`M 0 ${len} L 0 18 Q 0 0 18 0 L ${len} 0`} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t} />
      <path d={`M 14 ${len * 0.6} L 14 30 Q 14 14 30 14 L ${len * 0.6} 14`} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t} strokeOpacity={0.5} />
      <rect x={-5} y={-5} width={10} height={10} transform="rotate(45)" fill={palette.goldLight} stroke="none" opacity={t} />
    </g>
  );
  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <g fill="none" stroke={palette.gold} strokeWidth={2.2} style={{ filter: `drop-shadow(0 0 6px ${palette.gold})` }}>
        {corner(0, 0, 1, 1, 0)}
        {corner(width, 0, -1, 1, 1)}
        {corner(0, height, 1, -1, 2)}
        {corner(width, height, -1, -1, 3)}
      </g>
    </svg>
  );
};
