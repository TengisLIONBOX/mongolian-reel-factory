import React from "react";
import type { CharacterDefinition, Expression, Pose } from "@reel/shared";
import { palette } from "../theme/palette";

/**
 * Parametric, code-drawn 2D character. All characters share this one rig, so
 * proportions, line weight and lighting are identical across every scene —
 * consistency comes from construction, not from prompting.
 *
 * Coordinate space: viewBox 0 0 600 1200, feet at y≈1170, centre x=300.
 * The rig is a pure function of its props; animation lives in <Character/>.
 */
export interface RigState {
  pose: Pose;
  expression: Expression;
  /** 0 = closed, 1 = fully open (lip-sync). */
  mouthOpen: number;
  /** 1 = eyes open, 0 = closed. */
  eyeOpen: number;
  /** -1..1 breathing phase. */
  breath: number;
  /** Small head tilt in degrees. */
  headTilt: number;
  /** -1..1 gaze / three-quarter turn toward facing direction. */
  turn: number;
  /** Extra animated offset for gesturing forearms, degrees. */
  gestureWave: number;
}

interface ArmAngles {
  up: number;
  low: number;
}
const POSES: Record<Pose, { l: ArmAngles; r: ArmAngles }> = {
  idle: { l: { up: 9, low: 10 }, r: { up: 9, low: 10 } },
  gesture: { l: { up: 12, low: 18 }, r: { up: 30, low: 78 } },
  point: { l: { up: 10, low: 12 }, r: { up: 96, low: 6 } },
  thinking: { l: { up: 14, low: 88 }, r: { up: 24, low: 148 } },
  "arms-open": { l: { up: 52, low: -14 }, r: { up: 52, low: -14 } },
  "hand-on-heart": { l: { up: 10, low: 12 }, r: { up: 16, low: 122 } },
};

interface Face {
  browY: number;
  browInner: number; // + raises inner ends (sad/wonder), - lowers (serious)
  eyeScale: number;
  smile: number; // -1..1
  mouthW: number;
}
const FACES: Record<Expression, Face> = {
  neutral: { browY: 0, browInner: 0, eyeScale: 1, smile: 0.15, mouthW: 1 },
  happy: { browY: -4, browInner: 1, eyeScale: 0.82, smile: 1, mouthW: 1.2 },
  serious: { browY: 4, browInner: -6, eyeScale: 0.92, smile: -0.15, mouthW: 0.9 },
  surprised: { browY: -12, browInner: 3, eyeScale: 1.2, smile: 0, mouthW: 0.75 },
  sad: { browY: 0, browInner: 9, eyeScale: 0.9, smile: -0.6, mouthW: 0.9 },
  wonder: { browY: -9, browInner: 5, eyeScale: 1.1, smile: 0.4, mouthW: 0.85 },
  calm: { browY: 2, browInner: 2, eyeScale: 1, smile: 0.45, mouthW: 0.9 },
};

const UPPER = 215;
const LOWER = 195;

export const CharacterRig: React.FC<{ def: CharacterDefinition; state: RigState; id: string }> = ({ def, state, id }) => {
  const { skin, hair, outfit, outfitTrim } = def.palette;
  const pose = POSES[state.pose];
  const face = FACES[state.expression];
  const b = state.breath;
  const shoulderLift = b * 3;
  const rim = `rim-${id}`;
  const skinG = `skin-${id}`;
  const robeG = `robe-${id}`;
  const shade = `shade-${id}`;

  const arm = (side: "l" | "r") => {
    const a = pose[side];
    const sign = side === "l" ? 1 : -1;
    const sx = side === "l" ? 300 - 118 : 300 + 118;
    const wave = side === "r" ? state.gestureWave : 0;
    return (
      <g transform={`translate(${sx} ${428 - shoulderLift}) rotate(${sign * a.up})`}>
        {/* upper sleeve */}
        <path d={`M -34 -10 Q -40 ${UPPER / 2} -30 ${UPPER} L 30 ${UPPER} Q 40 ${UPPER / 2} 34 -10 Z`} fill={`url(#${robeG})`} />
        <path d={`M -34 -10 Q -40 ${UPPER / 2} -30 ${UPPER}`} fill="none" stroke={`url(#${rim})`} strokeWidth={3} />
        <g transform={`translate(0 ${UPPER}) rotate(${-sign * (a.low + wave)})`}>
          {/* forearm sleeve, flaring cuff */}
          <path d={`M -31 -6 Q -36 ${LOWER * 0.55} -38 ${LOWER} L 38 ${LOWER} Q 34 ${LOWER * 0.55} 31 -6 Z`} fill={`url(#${robeG})`} />
          <circle r={31} fill={`url(#${robeG})`} />
          <path d={`M -38 ${LOWER - 2} L 38 ${LOWER - 2}`} stroke={outfitTrim} strokeWidth={14} strokeLinecap="round" />
          <path d={`M -38 ${LOWER - 9} L 38 ${LOWER - 9}`} stroke={palette.goldLight} strokeOpacity={0.6} strokeWidth={2} />
          {/* hand */}
          <ellipse cx={0} cy={LOWER + 30} rx={23} ry={29} fill={`url(#${skinG})`} />
          <ellipse cx={sign * 14} cy={LOWER + 20} rx={8} ry={13} fill={skin} transform={`rotate(${sign * -25} ${sign * 14} ${LOWER + 20})`} />
        </g>
      </g>
    );
  };

  // Face geometry (three-quarter turn shifts features toward facing side).
  const fx = state.turn * 16;
  const eyeY = 268 + face.browY * 0.1;
  const eyeH = 15 * face.eyeScale * Math.max(0.06, state.eyeOpen);
  const mouthY = 338;
  const mw = 26 * face.mouthW;
  const open = state.mouthOpen;
  const curve = face.smile * 12;

  return (
    <svg viewBox="0 0 600 1200" width="100%" height="100%" style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id={rim} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={palette.gold} stopOpacity="0" />
          <stop offset="0.55" stopColor={palette.gold} stopOpacity="0" />
          <stop offset="1" stopColor={palette.goldLight} stopOpacity="0.95" />
        </linearGradient>
        <radialGradient id={skinG} cx="0.62" cy="0.35" r="0.8">
          <stop offset="0" stopColor={lighten(skin, 0.12)} />
          <stop offset="0.7" stopColor={skin} />
          <stop offset="1" stopColor={darken(skin, 0.25)} />
        </radialGradient>
        <linearGradient id={robeG} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={darken(outfit, 0.45)} />
          <stop offset="0.55" stopColor={outfit} />
          <stop offset="1" stopColor={lighten(outfit, 0.18)} />
        </linearGradient>
        <linearGradient id={shade} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
      </defs>

      {/* contact shadow + warm floor bounce */}
      <ellipse cx={300} cy={1172} rx={210} ry={26} fill="rgba(5,2,12,0.7)" />
      <ellipse cx={300} cy={1168} rx={260} ry={40} fill="rgba(244,194,85,0.07)" />

      {/* hair behind head */}
      <HairBack style={def.hairStyle} color={hair} rimId={rim} />

      {/* back arm */}
      {arm("l")}

      {/* body: deel robe */}
      <g transform={`translate(300 ${420 - shoulderLift}) scale(${1 + b * 0.006} ${1 + b * 0.01}) translate(-300 -420)`}>
        {/* boots */}
        <path d="M 222 1120 L 280 1120 L 284 1172 L 200 1172 Q 196 1150 222 1120 Z" fill="#1a0d10" />
        <path d="M 320 1120 L 378 1120 Q 404 1150 400 1172 L 316 1172 Z" fill="#1a0d10" />
        <path d="M 200 1172 Q 190 1160 196 1150" stroke={palette.goldDeep} strokeWidth={4} fill="none" />
        <path d="M 400 1172 Q 410 1160 404 1150" stroke={palette.goldDeep} strokeWidth={4} fill="none" />
        {/* robe silhouette */}
        <path
          d="M 186 420 Q 300 392 414 420 Q 432 520 426 640 Q 470 900 488 1130 Q 300 1150 112 1130 Q 130 900 174 640 Q 168 520 186 420 Z"
          fill={`url(#${robeG})`}
        />
        <path d="M 174 640 Q 130 900 112 1130 Q 300 1150 488 1130 Q 470 900 426 640" fill={`url(#${shade})`} opacity={0.6} />
        {/* hem trim */}
        <path d="M 114 1118 Q 300 1138 486 1118" stroke={outfitTrim} strokeWidth={18} fill="none" />
        <path d="M 116 1104 Q 300 1124 484 1104" stroke={palette.goldLight} strokeOpacity={0.55} strokeWidth={2} fill="none" />
        {/* diagonal deel closure with trim (from collar across to right side) */}
        <path d="M 262 410 Q 300 470 378 512 Q 396 560 392 640" stroke={outfitTrim} strokeWidth={16} fill="none" strokeLinecap="round" />
        <path d="M 262 410 Q 300 470 378 512 Q 396 560 392 640" stroke={palette.goldLight} strokeOpacity={0.5} strokeWidth={2} fill="none" />
        {/* knot buttons */}
        {[0, 1, 2].map((i) => (
          <circle key={i} cx={318 + i * 26} cy={478 + i * 16} r={6} fill={palette.gold} />
        ))}
        {/* sash (büs) */}
        <path d="M 172 628 Q 300 650 428 628 L 430 690 Q 300 712 170 690 Z" fill={outfitTrim} />
        <path d="M 172 640 Q 300 662 428 640" stroke={palette.goldLight} strokeOpacity={0.5} strokeWidth={2} fill="none" />
        <path d="M 404 690 Q 420 760 398 830 L 380 826 Q 398 760 386 694 Z" fill={darken(outfitTrim, 0.15)} />
        {/* rim light along body */}
        <path d="M 414 420 Q 432 520 426 640 Q 470 900 488 1130" stroke={`url(#${rim})`} strokeWidth={4} fill="none" />
        <path d="M 300 420 L 414 420 Q 432 520 426 640 Q 470 900 488 1130" stroke={palette.goldLight} strokeOpacity={0.35} strokeWidth={2} fill="none" />
        {/* collar */}
        <path d="M 236 404 Q 300 440 364 404 L 356 380 Q 300 408 244 380 Z" fill={outfitTrim} />
      </g>

      {/* neck */}
      <path d="M 272 345 L 328 345 L 332 408 Q 300 420 268 408 Z" fill={darken(skin, 0.12)} />

      {/* head */}
      <g transform={`rotate(${state.headTilt} 300 380)`}>
        <path
          d="M 300 150 C 372 150 410 205 408 270 C 406 330 372 392 300 402 C 228 392 194 330 192 270 C 190 205 228 150 300 150 Z"
          fill={`url(#${skinG})`}
        />
        <path d="M 300 150 C 372 150 410 205 408 270 C 406 330 372 392 300 402" stroke={`url(#${rim})`} strokeWidth={4} fill="none" />
        {/* ears */}
        <ellipse cx={194 - fx * 0.3} cy={282} rx={14} ry={24} fill={darken(skin, 0.1)} />
        <ellipse cx={406 - fx * 0.3} cy={282} rx={14} ry={24} fill={skin} />
        {/* cheeks */}
        <ellipse cx={246 + fx} cy={318} rx={24} ry={13} fill="#e0707a" opacity={0.28 + Math.max(0, face.smile) * 0.12} />
        <ellipse cx={354 + fx} cy={318} rx={24} ry={13} fill="#e0707a" opacity={0.28 + Math.max(0, face.smile) * 0.12} />
        {/* brows */}
        <g stroke={darken(hair, 0.1)} strokeWidth={7} strokeLinecap="round" fill="none">
          <path d={`M ${232 + fx} ${236 + face.browY} Q ${252 + fx} ${226 + face.browY} ${276 + fx} ${234 + face.browY - face.browInner}`} />
          <path d={`M ${324 + fx} ${234 + face.browY - face.browInner} Q ${348 + fx} ${226 + face.browY} ${368 + fx} ${236 + face.browY}`} />
        </g>
        {/* eyes (calm = peacefully closed) */}
        {state.expression === "calm" ? (
          [254, 346].map((ex, i) => (
            <g key={i} stroke="#140818" strokeWidth={4.5} fill="none" strokeLinecap="round">
              <path d={`M ${ex + fx - 18} ${eyeY - 2} Q ${ex + fx} ${eyeY + 10} ${ex + fx + 18} ${eyeY - 2}`} />
              <path d={`M ${ex + fx + 14} ${eyeY + 3} l 6 5 M ${ex + fx - 14} ${eyeY + 3} l -6 5`} strokeWidth={2.5} />
            </g>
          ))
        ) : [254, 346].map((ex, i) => (
          <g key={i}>
            <ellipse cx={ex + fx} cy={eyeY} rx={17} ry={eyeH} fill="#1a0c22" />
            {state.eyeOpen > 0.35 && (
              <>
                <ellipse cx={ex + fx + state.turn * 4} cy={eyeY + 1} rx={9} ry={Math.min(eyeH, 11)} fill="#3a1d12" />
                <circle cx={ex + fx + 5 + state.turn * 4} cy={eyeY - 5} r={4.2} fill="#fff8e8" />
                <circle cx={ex + fx - 4 + state.turn * 4} cy={eyeY + 5} r={1.8} fill="#fff8e8" opacity={0.7} />
              </>
            )}
            {/* upper lid line */}
            <path
              d={`M ${ex + fx - 20} ${eyeY - eyeH * 0.2} Q ${ex + fx} ${eyeY - eyeH - 4} ${ex + fx + 20} ${eyeY - eyeH * 0.2}`}
              stroke="#140818"
              strokeWidth={4}
              fill="none"
              strokeLinecap="round"
            />
          </g>
        ))}
        {/* nose */}
        <path d={`M ${300 + fx * 1.2} 288 Q ${308 + fx * 1.4} 306 ${298 + fx * 1.2} 312`} stroke={darken(skin, 0.3)} strokeWidth={4} fill="none" strokeLinecap="round" />
        {/* mouth */}
        {open > 0.08 ? (
          <g>
            <ellipse cx={300 + fx} cy={mouthY + 4 * open} rx={mw * (0.75 + 0.15 * open)} ry={3 + 11 * open} fill="#3b0f1d" />
            <ellipse cx={300 + fx} cy={mouthY + 7 * open + 4} rx={mw * 0.42} ry={3 * open + 1} fill="#c2505e" opacity={0.8} />
          </g>
        ) : (
          <path
            d={`M ${300 + fx - mw} ${mouthY} Q ${300 + fx} ${mouthY + curve} ${300 + fx + mw} ${mouthY}`}
            stroke="#7a2a35"
            strokeWidth={5}
            fill="none"
            strokeLinecap="round"
          />
        )}
        <HairFront style={def.hairStyle} color={hair} rimId={rim} />
      </g>

      {/* front arm */}
      {arm("r")}
    </svg>
  );
};

const HairBack: React.FC<{ style: CharacterDefinition["hairStyle"]; color: string; rimId: string }> = ({ style, color, rimId }) => {
  if (style === "long")
    return <path d="M 190 250 Q 170 470 206 560 L 394 560 Q 430 470 410 250 Z" fill={darken(color, 0.15)} stroke={`url(#${rimId})`} strokeWidth={3} />;
  if (style === "braid")
    return (
      <g fill={darken(color, 0.1)}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <ellipse key={i} cx={398 + i * 3} cy={350 + i * 46} rx={22 - i * 1.5} ry={28} />
        ))}
        <rect x={398} y={612} width={20} height={14} rx={4} fill={palette.gold} />
      </g>
    );
  return null;
};

const HairFront: React.FC<{ style: CharacterDefinition["hairStyle"]; color: string; rimId: string }> = ({ style, color, rimId }) => (
  <g>
    <path
      d="M 190 268 C 186 180 236 138 300 138 C 366 138 416 180 410 268 C 396 232 372 206 338 198 C 318 214 262 222 228 212 C 210 228 198 246 190 268 Z"
      fill={color}
    />
    <path d="M 300 138 C 366 138 416 180 410 268" stroke={`url(#${rimId})`} strokeWidth={4} fill="none" />
    <path d="M 252 158 Q 300 146 350 160" stroke={lighten(color, 0.25)} strokeWidth={5} fill="none" opacity={0.5} strokeLinecap="round" />
    {style === "bun" && (
      <>
        <circle cx={300} cy={122} r={40} fill={color} />
        <path d="M 262 132 Q 300 150 338 132" stroke={palette.gold} strokeWidth={6} fill="none" />
      </>
    )}
  </g>
);

// Small colour helpers (hex only).
function shift(hex: string, amt: number) {
  const n = parseInt(hex.replace("#", ""), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}
export const lighten = (hex: string, amt: number) => shift(hex, Math.abs(amt));
export const darken = (hex: string, amt: number) => shift(hex, -Math.abs(amt));
