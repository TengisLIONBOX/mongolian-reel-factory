import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import type { Motif, Scene } from "@reel/shared";
import { useAbsoluteFrame, useSceneTime } from "../lib/time";
import { Camera, ParallaxLayer } from "../camera/Camera";
import { ease, lerp } from "../theme/easing";
import { fonts } from "../theme/fonts";
import { noir } from "./style";

/**
 * One-idea minimalist motifs. Everything is thin white line-art on black,
 * revealed with slow eased strokes. Content stays in the upper/middle frame
 * (≈ 260–1180 px) so the subtitles below remain clear.
 */
export const MotifView: React.FC<{ scene: Scene }> = ({ scene }) => {
  const { frame, duration } = useSceneTime();
  const { fps } = useVideoConfig();
  const abs = useAbsoluteFrame();
  // Beat times in frames relative to the scene start.
  const beats = scene.beatsMs.map((ms) => (ms / 1000) * fps - (abs - frame));
  const props: MotifProps = { frame, duration, abs, beats, label: scene.label };
  const map: Record<Motif, React.FC<MotifProps>> = {
    "mind-waves": MindWaves,
    "single-wave": SingleWave,
    breath: Breath,
    moonrise: Moonrise,
    awakening: Awakening,
    "two-minds": TwoMinds,
    "theta-compare": ThetaCompare,
    "open-mind": OpenMind,
    "beta-rush": BetaRush,
    overload: Overload,
    healing: Healing,
  };
  const Component = map[scene.motif ?? "breath"];
  return (
    <AbsoluteFill style={{ backgroundColor: noir.black }}>
      <Camera spec={scene.camera}>
        <ParallaxLayer depth={1} bleed={0.04}>
          <Component {...props} />
        </ParallaxLayer>
      </Camera>
    </AbsoluteFill>
  );
};

interface MotifProps {
  frame: number;
  duration: number;
  abs: number;
  /** Beat frames relative to scene start. */
  beats: number[];
  label?: string;
}

const W = 1080;
const H = 1920;
const CY = 760; // visual centre of the motif zone

const Svg: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0, overflow: "visible", ...style }}>
    {children}
  </svg>
);

/** Stroke-draw helper: returns dash props for a path drawn over [start, start+len] frames. */
const draw = (frame: number, start: number, len: number) => {
  const t = lerp(frame, [start, start + len], [0, 1], ease.inOut);
  return { pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - t };
};

/** A sine path across [x0,x1] at y with amplitude/frequency (cycles) and phase. */
function wave(x0: number, x1: number, y: number, amp: number, cycles: number, phase: number, steps = 160) {
  let d = "";
  for (let k = 0; k <= steps; k++) {
    const u = k / steps;
    const x = x0 + (x1 - x0) * u;
    // Taper the ends so lines start and finish softly.
    const taper = Math.sin(Math.PI * u) ** 0.6;
    const yy = y + Math.sin(u * Math.PI * 2 * cycles - phase) * amp * taper;
    d += `${k === 0 ? "M" : "L"} ${x.toFixed(1)} ${yy.toFixed(1)} `;
  }
  return d;
}

const Label: React.FC<{ text: string; y: number; opacity: number }> = ({ text, y, opacity }) => (
  <div
    style={{
      position: "absolute",
      top: y,
      width: "100%",
      textAlign: "center",
      fontFamily: fonts.body,
      fontWeight: 500,
      fontSize: 30,
      letterSpacing: 12,
      color: noir.white,
      opacity: opacity * 0.75,
    }}
  >
    {text}
  </div>
);

// Head profile facing right, in a 400×520 box (drawn once, scaled in place).
const HEAD =
  "M 150 520 L 150 440 C 90 420 50 350 50 260 C 50 140 140 50 250 50 C 330 50 380 100 385 170 " +
  "C 388 200 382 215 386 232 C 392 250 398 262 412 286 C 420 300 414 308 396 310 L 392 322 " +
  "C 400 328 398 336 390 338 C 398 344 396 352 388 356 C 384 366 384 372 388 384 " +
  "C 392 404 378 420 350 424 C 330 428 312 432 306 440 L 304 520";

const MindWaves: React.FC<MotifProps> = ({ frame, beats }) => {
  const s = 1.55;
  const ox = W / 2 - 232 * s;
  const oy = CY - 290 * s;
  const firstWave = beats[0] ?? 30;
  const drift = 1 + 0.025 * ease.inOut(Math.min(1, frame / 120));
  return (
    <AbsoluteFill style={{ transform: `scale(${drift})` }}>
      <Svg style={{ filter: noir.bloom }}>
        <defs>
          <clipPath id="head-clip">
            <path d={HEAD + " Z"} transform={`translate(${ox} ${oy}) scale(${s})`} />
          </clipPath>
        </defs>
        <path d={HEAD} transform={`translate(${ox} ${oy}) scale(${s})`} fill="none" stroke={noir.line} strokeWidth={noir.stroke / s} {...draw(frame, 0, 40)} />
        <g clipPath="url(#head-clip)">
          {[0, 1, 2, 3, 4].map((i) => {
            // Five waves in the brain area, slow (top) to fast (bottom).
            const y = oy + (125 + i * 38) * s;
            const appear = lerp(frame, [firstWave + i * 5, firstWave + i * 5 + 24], [0, 1]);
            return (
              <path
                key={i}
                d={wave(ox + 70 * s, ox + 350 * s, y, 7 + i * 0.6, 1.2 + i * 1.1, frame * (0.04 + i * 0.025))}
                fill="none"
                stroke={noir.line}
                strokeWidth={1.8}
                opacity={appear * 0.7}
              />
            );
          })}
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const SingleWave: React.FC<MotifProps> = ({ frame, beats, label }) => {
  // Continuity with the previous scene: five lines, four fade away, one remains.
  const settle = lerp(frame, [0, 26], [0, 1], ease.inOut);
  const labelAt = beats[0] ?? 22;
  return (
    <AbsoluteFill>
      <Svg style={{ filter: noir.bloom }}>
        {[0, 1, 2, 3, 4].map((i) => {
          const isTheta = i === 1;
          const yFrom = CY - 180 + i * 90;
          const y = isTheta ? yFrom + (CY - yFrom) * settle : yFrom;
          const amp = isTheta ? 18 + 52 * settle : 16;
          const cycles = isTheta ? 3 - 1 * settle : 2 + i * 1.4;
          const opacity = isTheta ? 0.95 : 0.6 * (1 - settle);
          return (
            <path
              key={i}
              d={wave(120, 960, y, amp, cycles, frame * (isTheta ? 0.05 : 0.05 + i * 0.03), 220)}
              fill="none"
              stroke={noir.line}
              strokeWidth={isTheta ? 3.2 : 2}
              opacity={opacity}
            />
          );
        })}
      </Svg>
      {label && <Label text={label} y={CY + 130} opacity={lerp(frame, [labelAt, labelAt + 18], [0, 1])} />}
    </AbsoluteFill>
  );
};

const Breath: React.FC<MotifProps> = ({ frame }) => {
  // The wave lies down into a still line, then a circle breathes.
  const flatten = lerp(frame, [0, 30], [0, 1], ease.inOut);
  const circleIn = lerp(frame, [14, 50], [0, 1], ease.out);
  const breathe = 1 + 0.06 * Math.sin((frame / 30) * ((Math.PI * 2) / 4)); // 4-second breath
  const r = 170 * breathe;
  return (
    <AbsoluteFill>
      <Svg style={{ filter: noir.bloom }}>
        <path d={wave(120, 960, CY, 70 * (1 - flatten), 2, frame * 0.05, 220)} fill="none" stroke={noir.line} strokeWidth={2.6} opacity={1 - 0.75 * circleIn} />
        {/* slow ripples */}
        {[0, 1, 2].map((k) => {
          const p = ((frame - 20 + k * 40) / 120) % 1;
          if (frame < 20 + k * 10) return null;
          return <circle key={k} cx={W / 2} cy={CY} r={180 + p * 260} fill="none" stroke={noir.white} strokeWidth={1.5} opacity={(1 - p) * 0.25 * circleIn} />;
        })}
        <circle cx={W / 2} cy={CY} r={r} fill="rgba(242,240,235,0.04)" stroke={noir.line} strokeWidth={noir.stroke} {...draw(frame, 14, 40)} transform={`rotate(-90 ${W / 2} ${CY})`} />
        <circle cx={W / 2} cy={CY} r={6} fill={noir.white} opacity={circleIn * (0.6 + 0.4 * breathe - 0.4)} />
      </Svg>
    </AbsoluteFill>
  );
};

const Moonrise: React.FC<MotifProps> = ({ frame, duration }) => {
  const horizonY = 1010;
  const rise = lerp(frame, [0, duration], [0, 1], ease.sine);
  const moonY = 760 - 150 * rise;
  const appear = lerp(frame, [0, 30], [0, 1]);
  const stars = [
    [230, 420], [820, 360], [690, 520], [330, 610], [900, 640], [160, 760], [560, 330],
  ] as const;
  return (
    <AbsoluteFill>
      <Svg style={{ filter: noir.bloom }}>
        {stars.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={2.2} fill={noir.white} opacity={appear * (0.35 + 0.3 * Math.sin(frame * 0.05 + i * 2))} />
        ))}
        {/* crescent moon */}
        <path
          d={`M ${680 + 20} ${moonY - 80} A 80 80 0 1 0 ${680 + 20} ${moonY + 80} A 62 62 0 1 1 ${680 + 20} ${moonY - 80} Z`}
          fill="rgba(242,240,235,0.06)"
          stroke={noir.line}
          strokeWidth={noir.stroke}
          {...draw(frame, 6, 40)}
        />
        {/* horizon */}
        <line x1={80} x2={1000} y1={horizonY} y2={horizonY} stroke={noir.line} strokeWidth={2} {...draw(frame, 0, 36)} />
        {/* resting figure: head + body lying on the horizon, breathing slowly */}
        <g opacity={lerp(frame, [20, 50], [0, 1])} transform={`translate(0 ${-1.5 * Math.sin(frame * 0.05)})`}>
          <circle cx={360} cy={horizonY - 30} r={24} fill="none" stroke={noir.line} strokeWidth={noir.stroke} />
          <path d={`M 392 ${horizonY - 6} C 430 ${horizonY - 44} 520 ${horizonY - 40} 600 ${horizonY - 30} C 650 ${horizonY - 26} 690 ${horizonY - 20} 720 ${horizonY - 6}`} fill="none" stroke={noir.line} strokeWidth={noir.stroke} strokeLinecap="round" />
        </g>
        {/* the theta wave passing quietly above the sleeper */}
        <path d={wave(160, 920, 860, 22, 2, frame * 0.04, 200)} fill="none" stroke={noir.white} strokeWidth={1.6} opacity={0.28 * lerp(frame, [40, 80], [0, 1])} />
      </Svg>
    </AbsoluteFill>
  );
};

const Awakening: React.FC<MotifProps> = ({ frame, duration, beats }) => {
  const [bThoughts = duration * 0.22, bCalm = duration * 0.585, bChange = duration * 0.73] = beats;
  const cx = W / 2;
  const headY = 600;
  const heartY = 790;
  // Phase 1: figure draws in. Phase 2: thought-lines orbit. Phase 3: they settle into a halo. Phase 4: halo opens, light grows.
  const thoughts = lerp(frame, [bThoughts, bThoughts + 30], [0, 1]);
  const calm = lerp(frame, [bCalm, bCalm + 40], [0, 1], ease.inOut);
  const change = lerp(frame, [bChange, duration], [0, 1], ease.inOut);
  const halo = 150 + 300 * change;
  const light = 6 + 10 * thoughts + 40 * change;
  return (
    <AbsoluteFill>
      <Svg>
        <defs>
          <radialGradient id="inner-light">
            <stop offset="0" stopColor="rgba(242,240,235,0.95)" />
            <stop offset="0.4" stopColor="rgba(242,240,235,0.25)" />
            <stop offset="1" stopColor="rgba(242,240,235,0)" />
          </radialGradient>
        </defs>
        {/* growing inner light */}
        <circle cx={cx} cy={heartY} r={light * 4} fill="url(#inner-light)" opacity={0.25 + 0.75 * Math.max(thoughts * 0.4, change)} />
        <g style={{ filter: noir.bloom }} fill="none" stroke={noir.line} strokeWidth={noir.stroke} strokeLinecap="round">
          {/* seated figure: head, shoulders/torso, arms resting in the lap, crossed legs */}
          <circle cx={cx} cy={headY} r={56} {...draw(frame, 0, 30)} />
          <path
            d={`M ${cx - 22} ${headY + 62} C ${cx - 60} ${headY + 78} ${cx - 112} ${headY + 92} ${cx - 124} ${headY + 150} C ${cx - 136} ${headY + 220} ${cx - 140} ${headY + 300} ${cx - 150} ${headY + 360} C ${cx - 60} ${headY + 385} ${cx + 60} ${headY + 385} ${cx + 150} ${headY + 360} C ${cx + 140} ${headY + 300} ${cx + 136} ${headY + 220} ${cx + 124} ${headY + 150} C ${cx + 112} ${headY + 92} ${cx + 60} ${headY + 78} ${cx + 22} ${headY + 62}`}
            {...draw(frame, 8, 40)}
          />
          <path d={`M ${cx - 112} ${headY + 175} C ${cx - 100} ${headY + 265} ${cx - 60} ${headY + 330} ${cx} ${headY + 336} C ${cx + 60} ${headY + 330} ${cx + 100} ${headY + 265} ${cx + 112} ${headY + 175}`} strokeWidth={2.2} {...draw(frame, 16, 40)} />
          <path d={`M ${cx - 250} ${headY + 410} C ${cx - 150} ${headY + 350} ${cx + 150} ${headY + 350} ${cx + 250} ${headY + 410} C ${cx + 120} ${headY + 440} ${cx - 120} ${headY + 440} ${cx - 250} ${headY + 410} Z`} {...draw(frame, 22, 40)} />
          {/* halo: drawn as calm arrives, then opens with change */}
          <circle cx={cx} cy={headY + 120} r={halo} strokeWidth={2} opacity={calm * (1 - 0.65 * change)} {...draw(frame, bCalm, 40)} transform={`rotate(-90 ${cx} ${headY + 120})`} />
        </g>
        {/* thought lines orbiting, slowing and fading as calm arrives */}
        {[0, 1, 2, 3, 4].map((i) => {
          const speed = 0.03 * (1 - 0.85 * calm);
          const a = i * 1.257 + frame * speed;
          const r = 150 + 22 * Math.sin(i * 1.7 + frame * 0.02);
          const x = cx + Math.cos(a) * r;
          const y = headY + Math.sin(a) * r * 0.55 - 10;
          const len = 34;
          return (
            <line
              key={i}
              x1={x - Math.sin(a) * len}
              y1={y + Math.cos(a) * len * 0.55}
              x2={x + Math.sin(a) * len}
              y2={y - Math.cos(a) * len * 0.55}
              stroke={noir.white}
              strokeWidth={2.2}
              strokeLinecap="round"
              opacity={thoughts * (1 - calm) * 0.8}
            />
          );
        })}
        {/* horizon of change */}
        <line x1={cx - 420 * change} x2={cx + 420 * change} y1={headY + 470} y2={headY + 470} stroke={noir.white} strokeWidth={2} opacity={0.8 * change} />
      </Svg>
    </AbsoluteFill>
  );
};

// ─────────────────────────────────────────────────────────────────────────
// Theta 2 motifs
// ─────────────────────────────────────────────────────────────────────────

/** Deterministic pseudo-random in [0,1). */
const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Smooth path through points (Catmull-Rom → cubic Bézier). */
function smooth(pts: Array<[number, number]>) {
  if (pts.length < 2) return "";
  let d = `M ${pts[0]![0].toFixed(1)} ${pts[0]![1].toFixed(1)} `;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C ${c1[0]!.toFixed(1)} ${c1[1]!.toFixed(1)} ${c2[0]!.toFixed(1)} ${c2[1]!.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} `;
  }
  return d;
}

/** Placement of a HEAD profile: box origin and scale, plus its brain centre. */
interface HeadPos {
  ox: number;
  oy: number;
  s: number;
}
const brain = (h: HeadPos) => ({ x: h.ox + 215 * h.s, y: h.oy + 205 * h.s, rx: 140 * h.s, ry: 105 * h.s });

const HeadOutline: React.FC<{ h: HeadPos; frame: number; start?: number; opacity?: number; glow?: number }> = ({
  h,
  frame,
  start = 0,
  opacity = 1,
  glow = 0,
}) => (
  <path
    d={HEAD}
    transform={`translate(${h.ox} ${h.oy}) scale(${h.s})`}
    fill="none"
    stroke={noir.line}
    strokeWidth={noir.stroke / h.s}
    opacity={opacity}
    style={glow > 0 ? { filter: `drop-shadow(0 0 ${6 + 18 * glow}px rgba(242,240,235,${0.35 + 0.4 * glow}))` } : undefined}
    {...draw(frame, start, 40)}
  />
);

const HeadClip: React.FC<{ id: string; h: HeadPos }> = ({ id, h }) => (
  <clipPath id={id}>
    <path d={HEAD + " Z"} transform={`translate(${h.ox} ${h.oy}) scale(${h.s})`} />
  </clipPath>
);

// Child (left, small) and adult (right, large), standing on one baseline.
const BASE = 1140;
const CHILD: HeadPos = { ox: 96, oy: BASE - 520 * 0.8, s: 0.8 };
const ADULT: HeadPos = { ox: 470, oy: BASE - 520 * 1.15, s: 1.15 };

const SvgLabel: React.FC<{ text: string; x: number; y: number; opacity: number }> = ({ text, x, y, opacity }) => (
  <text
    x={x}
    y={y}
    textAnchor="middle"
    fontFamily={fonts.body}
    fontWeight={500}
    fontSize={28}
    letterSpacing={10}
    fill={noir.white}
    opacity={opacity * 0.75}
  >
    {text}
  </text>
);

/** Falling points that settle into a head's brain area; `rate` = how quickly they arrive. */
const Absorb: React.FC<{ h: HeadPos; frame: number; start: number; rate: number; seed: number; count: number }> = ({
  h,
  frame,
  start,
  rate,
  seed,
  count,
}) => {
  const b = brain(h);
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const delay = start + (i * 9) / rate;
        const t = lerp(frame, [delay, delay + 46 / rate], [0, 1], ease.inOut);
        if (t <= 0) return null;
        const tx = b.x + (rand(seed + i) - 0.5) * b.rx * 1.2;
        const ty = b.y + (rand(seed + i + 50) - 0.5) * b.ry * 1.1;
        const sx = tx + (rand(seed + i + 90) - 0.5) * 120;
        const sy = h.oy - 220 - rand(seed + i + 130) * 160;
        const x = lerp(t, [0, 1], [sx, tx]);
        const y = lerp(t, [0, 1], [sy, ty]);
        return <circle key={i} cx={x} cy={y} r={t < 1 ? 3 : 2.4} fill={noir.white} opacity={t < 1 ? 0.85 : 0.5 + 0.2 * Math.sin(frame * 0.08 + i)} />;
      })}
    </>
  );
};

const TwoMinds: React.FC<MotifProps> = ({ frame, beats }) => {
  // On "хурдан" (faster) the child fills with points quickly, the adult slowly.
  const flow = beats[0] ?? 40;
  return (
    <AbsoluteFill>
      <Svg style={{ filter: noir.bloom }}>
        <HeadOutline h={CHILD} frame={frame} start={0} />
        <HeadOutline h={ADULT} frame={frame} start={8} />
        <line x1={80} x2={1000} y1={BASE + 6} y2={BASE + 6} stroke={noir.faint} strokeWidth={2} {...draw(frame, 10, 40)} />
        <Absorb h={CHILD} frame={frame} start={Math.min(flow - 40, 36)} rate={2.2} seed={1} count={14} />
        <Absorb h={ADULT} frame={frame} start={Math.min(flow - 40, 36)} rate={0.7} seed={7} count={14} />
      </Svg>
    </AbsoluteFill>
  );
};

const ThetaCompare: React.FC<MotifProps> = ({ frame, beats, label }) => {
  const labelAt = beats[0] ?? 30;
  const grow = lerp(frame, [labelAt - 10, labelAt + 40], [0, 1], ease.inOut);
  const cb = brain(CHILD);
  const ab = brain(ADULT);
  return (
    <AbsoluteFill>
      <Svg style={{ filter: noir.bloom }}>
        <defs>
          <HeadClip id="tc-child" h={CHILD} />
          <HeadClip id="tc-adult" h={ADULT} />
        </defs>
        <HeadOutline h={CHILD} frame={frame + 60} glow={0.5 * grow} />
        <HeadOutline h={ADULT} frame={frame + 60} opacity={1 - 0.45 * grow} />
        <line x1={80} x2={1000} y1={BASE + 6} y2={BASE + 6} stroke={noir.faint} strokeWidth={2} />
        <g clipPath="url(#tc-child)">
          {/* strong, slow theta wave dominates the child's mind */}
          <path d={wave(cb.x - cb.rx, cb.x + cb.rx, cb.y, 10 + 30 * grow, 1.6, frame * 0.06, 160)} fill="none" stroke={noir.white} strokeWidth={2.6} opacity={0.55 + 0.4 * grow} />
        </g>
        <g clipPath="url(#tc-adult)">
          {/* only a faint trace in the adult */}
          <path d={wave(ab.x - ab.rx, ab.x + ab.rx, ab.y, 12 - 6 * grow, 1.6, frame * 0.06, 160)} fill="none" stroke={noir.white} strokeWidth={1.6} opacity={0.5 - 0.3 * grow} />
        </g>
        {label && <SvgLabel text={label} x={CHILD.ox + 225 * CHILD.s} y={BASE + 80} opacity={lerp(frame, [labelAt, labelAt + 18], [0, 1])} />}
      </Svg>
    </AbsoluteFill>
  );
};

const OpenMind: React.FC<MotifProps> = ({ frame, duration, beats }) => {
  const [bOpen = duration * 0.4, bCalm = duration * 0.5, bInfo = duration * 0.62] = beats;
  const cx = W / 2;
  const r = 230;
  const open = lerp(frame, [bOpen - 6, bOpen + 30], [0, 1], ease.inOut);
  const calm = lerp(frame, [bCalm - 6, bCalm + 40], [0, 1], ease.inOut);
  const breathe = 1 + 0.03 * Math.sin((frame / 30) * ((Math.PI * 2) / 4));
  // The ring: a full circle that opens a gap at the top.
  const gap = 0.16 * open; // fraction of circumference
  const circ = 2 * Math.PI * r * breathe;
  const drawIn = lerp(frame, [0, 40], [0, 1], ease.inOut);
  const visible = (1 - gap) * drawIn;
  // Points of new information, absorbed through the opening.
  const pts = Array.from({ length: 16 }, (_, i) => {
    const d0 = bInfo + i * 7;
    const t = lerp(frame, [d0, d0 + 40], [0, 1], ease.inOut);
    if (t <= 0) return null;
    const sx = cx + (rand(i + 3) - 0.5) * 360;
    const sy = CY - r - 260 - rand(i + 40) * 120;
    const tx = cx + (rand(i + 70) - 0.5) * r * 0.9;
    const ty = CY + (rand(i + 99) - 0.5) * r * 0.7;
    // Funnel through the opening at the top of the ring.
    const mx = cx + (sx - cx) * 0.15;
    const my = CY - r;
    const u = t;
    const x = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * tx;
    const y = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * ty;
    return <circle key={i} cx={x} cy={y} r={3} fill={noir.white} opacity={t < 1 ? 0.9 : 0.45} />;
  });
  const absorbed = lerp(frame, [bInfo + 30, duration], [0, 1]);
  return (
    <AbsoluteFill>
      <Svg style={{ filter: noir.bloom }}>
        <defs>
          <radialGradient id="om-core">
            <stop offset="0" stopColor="rgba(242,240,235,0.5)" />
            <stop offset="1" stopColor="rgba(242,240,235,0)" />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={CY} r={r * 0.9} fill="url(#om-core)" opacity={0.15 + 0.5 * absorbed} />
        {/* ring, gap centred at the top (rotate so the dash starts after the gap) */}
        <circle
          cx={cx}
          cy={CY}
          r={r * breathe}
          fill="none"
          stroke={noir.line}
          strokeWidth={noir.stroke}
          strokeLinecap="round"
          strokeDasharray={`${visible * circ} ${circ}`}
          transform={`rotate(${-90 + (gap * 360) / 2} ${cx} ${CY})`}
        />
        {/* restless line inside → calm, slow wave */}
        <path
          d={wave(cx - r * 0.8, cx + r * 0.8, CY, 34 - 14 * calm, 5 - 3.4 * calm, frame * (0.16 - 0.11 * calm), 160)}
          fill="none"
          stroke={noir.white}
          strokeWidth={2.4}
          opacity={0.35 + 0.5 * drawIn}
        />
        {pts}
      </Svg>
    </AbsoluteFill>
  );
};

const BetaRush: React.FC<MotifProps> = ({ frame, duration, beats, label }) => {
  const [bGrow = 0, bBeta = duration * 0.55] = beats;
  const grow = lerp(frame, [bGrow, bGrow + 70], [0, 1], ease.inOut);
  const beta = lerp(frame, [bBeta - 20, bBeta + 20], [0, 1], ease.inOut);
  const cx = W / 2;
  const s = 0.7 + 0.45 * grow;
  const headR = 58;
  // Figure (bust) anchored at the baseline, scaling from child to adult.
  const base = 1150;
  const torso = `M ${-150} 0 C ${-150} ${-90} ${-120} ${-150} ${-40} ${-170} L ${-22} ${-190} M ${22} ${-190} L ${40} ${-170} C ${120} ${-150} ${150} ${-90} ${150} 0`;
  // The wave above tightens: slow theta → fast, restless beta.
  const amp = 46 - 26 * beta;
  const cycles = 2 + 9 * beta;
  const speed = 0.05 + 0.3 * beta;
  const jitter = beta * 4;
  let d = "";
  for (let k = 0; k <= 260; k++) {
    const u = k / 260;
    const x = 110 + 860 * u;
    const taper = Math.sin(Math.PI * u) ** 0.6;
    const y = 560 + (Math.sin(u * Math.PI * 2 * cycles - frame * speed) * amp + Math.sin(k * 2.3 + frame * 0.9) * jitter) * taper;
    d += `${k === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return (
    <AbsoluteFill>
      <Svg style={{ filter: noir.bloom }}>
        <path d={d} fill="none" stroke={noir.white} strokeWidth={2.4} opacity={0.85} {...draw(frame, 0, 30)} />
        <g transform={`translate(${cx} ${base}) scale(${s})`} fill="none" stroke={noir.line} strokeWidth={noir.stroke / s} strokeLinecap="round">
          <circle cx={0} cy={-190 - headR - 8} r={headR} {...draw(frame, 4, 30)} />
          <path d={torso} {...draw(frame, 10, 34)} />
        </g>
        <line x1={80} x2={1000} y1={base + 6} y2={base + 6} stroke={noir.faint} strokeWidth={2} />
        {label && <SvgLabel text={label} x={cx} y={680} opacity={lerp(frame, [bBeta, bBeta + 18], [0, 1])} />}
      </Svg>
    </AbsoluteFill>
  );
};

// One centred head shared by the last two scenes, for continuity.
const SOLO: HeadPos = { ox: W / 2 - 232 * 1.5, oy: CY - 290 * 1.5, s: 1.5 };

/** Three tangles inside the head, as point lists (deterministic). */
function tangle(seed: number, n = 34) {
  const b = brain(SOLO);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    pts.push([b.x + (rand(seed + i * 3.1) - 0.5) * b.rx * 1.8, b.y + (rand(seed + i * 7.7) - 0.5) * b.ry * 1.7]);
  }
  return pts;
}
const TANGLES = [tangle(11), tangle(23), tangle(37)];

const Overload: React.FC<MotifProps> = ({ frame, duration, beats }) => {
  const bs = [beats[0] ?? 4, beats[1] ?? duration * 0.35, beats[2] ?? duration * 0.7];
  const stress = lerp(frame, [bs[2]!, duration], [0, 1]);
  const shake = 1.5 + 3 * stress;
  return (
    <AbsoluteFill>
      <Svg style={{ filter: noir.bloom }}>
        <defs>
          <HeadClip id="ov-head" h={SOLO} />
        </defs>
        <g transform={`translate(${Math.sin(frame * 1.7) * shake * 0.4} ${Math.cos(frame * 1.3) * shake * 0.3})`}>
          <HeadOutline h={SOLO} frame={frame * 2.5} start={0} />
          <g clipPath="url(#ov-head)">
            {TANGLES.map((pts, i) => {
              const moved = pts.map(([x, y], k) => [x + Math.sin(frame * 0.2 + k + i) * shake, y + Math.cos(frame * 0.23 + k * 1.3) * shake] as [number, number]);
              return (
                <path
                  key={i}
                  d={smooth(moved)}
                  fill="none"
                  stroke={noir.white}
                  strokeWidth={1.8}
                  opacity={0.65}
                  {...draw(frame, bs[i]! - 4, 26)}
                />
              );
            })}
          </g>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const Healing: React.FC<MotifProps> = ({ frame, duration, beats }) => {
  const [bHeal = duration * 0.55] = beats;
  // 0 → 1: the three tangles unravel into one smooth theta wave.
  const untangle = lerp(frame, [6, 70], [0, 1], ease.inOut);
  const light = lerp(frame, [bHeal - 10, duration], [0, 1], ease.inOut);
  const b = brain(SOLO);
  const N = 34;
  const wavePt = (k: number): [number, number] => {
    const u = k / (N - 1);
    return [b.x - b.rx + 2 * b.rx * u, b.y + Math.sin(u * Math.PI * 2 * 1.5 - frame * 0.05) * 30 * Math.sin(Math.PI * u) ** 0.6];
  };
  return (
    <AbsoluteFill>
      <Svg>
        <defs>
          <HeadClip id="he-head" h={SOLO} />
          <radialGradient id="he-light">
            <stop offset="0" stopColor="rgba(242,240,235,0.85)" />
            <stop offset="0.45" stopColor="rgba(242,240,235,0.18)" />
            <stop offset="1" stopColor="rgba(242,240,235,0)" />
          </radialGradient>
        </defs>
        <g clipPath="url(#he-head)">
          <ellipse cx={b.x} cy={b.y} rx={b.rx * (0.4 + 1.2 * light)} ry={b.ry * (0.4 + 1.4 * light)} fill="url(#he-light)" opacity={light} />
        </g>
        <g style={{ filter: noir.bloom }}>
          <HeadOutline h={SOLO} frame={frame + 60} glow={light} />
          <g clipPath="url(#he-head)">
            {TANGLES.map((pts, i) => {
              const merged = pts.map((p, k) => {
                const w = wavePt(k);
                const jitter = (1 - untangle) * 1.5;
                return [
                  lerp(untangle, [0, 1], [p[0] + Math.sin(frame * 0.2 + k + i) * jitter, w[0]]),
                  lerp(untangle, [0, 1], [p[1] + Math.cos(frame * 0.23 + k * 1.3) * jitter, w[1]]),
                ] as [number, number];
              });
              return (
                <path
                  key={i}
                  d={smooth(merged)}
                  fill="none"
                  stroke={noir.white}
                  strokeWidth={1.8 + 0.8 * untangle}
                  opacity={i === 0 ? 0.65 + 0.3 * untangle : 0.65 * (1 - untangle)}
                />
              );
            })}
          </g>
          {/* healing ripples radiating outward */}
          {[0, 1, 2].map((k) => {
            const p = ((frame - bHeal + k * 30) / 90) % 1;
            if (frame < bHeal + k * 10 || p < 0) return null;
            return (
              <ellipse key={k} cx={b.x} cy={b.y + 40} rx={200 + p * 340} ry={170 + p * 300} fill="none" stroke={noir.white} strokeWidth={1.4} opacity={(1 - p) * 0.22 * light} />
            );
          })}
        </g>
      </Svg>
    </AbsoluteFill>
  );
};
