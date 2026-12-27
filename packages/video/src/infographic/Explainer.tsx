import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { explainerElementFrames, type Explainer, type ExplainerTerm, type Scene } from "@reel/shared";
import { useAbsoluteFrame, useSceneTime } from "../lib/time";
import { Camera } from "../camera/Camera";
import { ease, lerp } from "../theme/easing";
import { fonts } from "../theme/fonts";
import { groupDigits, info } from "./style";

/**
 * 16:9 infographic scenes. Content lives in the upper ~75 % of the frame so
 * the subtitles at the bottom stay clear. Elements enter on the scene's
 * beats (element i on beatsMs[i]); missing beats are spread evenly.
 */
export const ExplainerView: React.FC<{ scene: Scene }> = ({ scene }) => {
  const { frame, duration } = useSceneTime();
  const { fps } = useVideoConfig();
  const abs = useAbsoluteFrame();
  const sceneStartAbs = abs - frame;
  const spec = scene.explainer!;
  // Same clock as the sound design (see explainerElementFrames).
  const beats = explainerElementFrames(scene, sceneStartAbs, duration, fps).map((f) => f - sceneStartAbs);
  return (
    <AbsoluteFill>
      <Backdrop frame={abs} />
      <Camera spec={scene.camera}>
        <AbsoluteFill>
          {spec.kicker && <Kicker text={spec.kicker} frame={frame} />}
          {spec.kind === "equation" && <Equation spec={spec} frame={frame} beats={beats} />}
          {spec.kind === "focus" && (
            <Centered>
              <Term term={spec.term} frame={frame} at={beats[0]!} scale={1.5} />
            </Centered>
          )}
          {spec.kind === "headline" && <Headline spec={spec} frame={frame} at={beats[0]!} />}
          {spec.kind === "bars" && <Bars spec={spec} frame={frame} beats={beats} />}
        </AbsoluteFill>
      </Camera>
    </AbsoluteFill>
  );
};

/**
 * Frame-aware layout: 16:9 lays equations out left→right; 9:16 stacks them
 * top→bottom in a narrower column. Content stays above the subtitles.
 */
function useLayout() {
  const { width, height } = useVideoConfig();
  const vertical = height > width;
  return {
    vertical,
    width,
    /** Vertical centre of the content zone (16:9 subtitles ≈ 0.85 H, 9:16 ≈ 0.71 H). */
    cy: vertical ? 710 : 470,
    /** Side margin for text blocks. */
    side: vertical ? 90 : 200,
  };
}
/** Column widths for equation terms and operators. */
const TERM_W = 440;
const OP_W = 110;
/** Stacked heights (9:16): a term column (body + label) and an operator row. */
const TERM_H = 330;
const OP_H = 90;

/** Navy gradient, a faint drifting dot grid and a slow cyan glow. */
const Backdrop: React.FC<{ frame: number }> = ({ frame }) => {
  const { width, cy } = useLayout();
  const drift = (frame * 0.15) % 48;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 70% at 50% 44%, ${info.bgCenter} 0%, ${info.navy} 45%, ${info.bgEdge} 100%)` }}>
      <AbsoluteFill
        style={{
          backgroundImage: "radial-gradient(rgba(56,225,255,0.10) 1.4px, transparent 1.6px)",
          backgroundSize: "48px 48px",
          backgroundPosition: `${drift}px ${drift * 0.5}px`,
          maskImage: "radial-gradient(ellipse 70% 65% at 50% 45%, black 20%, transparent 85%)",
          WebkitMaskImage: "radial-gradient(ellipse 70% 65% at 50% 45%, black 20%, transparent 85%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: width / 2 - 520 + Math.sin(frame / 90) * 60,
          top: cy - 300,
          width: 1040,
          height: 600,
          borderRadius: "50%",
          background: "radial-gradient(closest-side, rgba(56,225,255,0.10), transparent)",
        }}
      />
    </AbsoluteFill>
  );
};

const Centered: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: useLayout().cy, transform: "translateY(-50%)", display: "flex", justifyContent: "center", alignItems: "center" }}>
    {children}
  </div>
);

const Kicker: React.FC<{ text: string; frame: number }> = ({ text, frame }) => {
  const t = lerp(frame, [0, 18], [0, 1], ease.out);
  return (
    <div style={{ position: "absolute", top: 120, width: "100%", textAlign: "center", opacity: t, transform: `translateY(${(1 - t) * 14}px)` }}>
      <span style={{ fontFamily: fonts.body, fontWeight: 700, fontSize: 28, letterSpacing: 10, color: info.cyan, textTransform: "uppercase" }}>{text}</span>
      <div style={{ margin: "18px auto 0", height: 2, width: 120 * t, background: info.cyan, boxShadow: info.glow(0.6) }} />
    </div>
  );
};

/** Pop-in helper: 0→1 over ~14 frames after `at`, with a soft overshoot. */
const enter = (frame: number, at: number, len = 14) => lerp(frame, [at, at + len], [0, 1], ease.out);

const Equation: React.FC<{ spec: Extract<Explainer, { kind: "equation" }>; frame: number; beats: number[] }> = ({ spec, frame, beats }) => {
  const { vertical, cy } = useLayout();
  const items: React.ReactNode[] = [];
  spec.terms.forEach((term, i) => {
    items.push(<Term key={`t${i}`} term={term} frame={frame} at={beats[i * 2]!} />);
    const op = spec.operators[i];
    if (op !== undefined && i < spec.terms.length - 1) {
      const at = beats[i * 2 + 1]!;
      const t = enter(frame, at);
      items.push(
        <div
          key={`o${i}`}
          style={{
            fontFamily: fonts.body,
            fontWeight: 500,
            fontSize: 96,
            color: info.white,
            opacity: 0.75 * t,
            transform: `scale(${0.6 + 0.4 * t})`,
            width: OP_W,
            textAlign: "center",
            marginTop: vertical ? 0 : -40,
            height: vertical ? OP_H : undefined,
            lineHeight: vertical ? `${OP_H}px` : undefined,
          }}
        >
          {op}
        </div>,
      );
    }
  });
  // Keep what is visible centred: slide the row (or column) as each element enters.
  const GAP = vertical ? 6 : 28;
  const sizes = items.map((_, i) => (i % 2 === 0 ? (vertical ? TERM_H : TERM_W) : vertical ? OP_H : OP_W));
  const shift = sizes.reduce((acc, w, i) => acc + ((w + GAP) * (1 - lerp(frame, [beats[i]!, beats[i]! + 20], [0, 1], ease.inOut))) / 2, 0);
  // A stacked column of three terms is taller than the content zone: scale it to fit.
  const total = sizes.reduce((a, b) => a + b, 0) + GAP * (sizes.length - 1);
  const fit = vertical ? Math.min(1, 1100 / total) : 1;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: cy,
        transform: vertical
          ? `translateY(-50%) scale(${fit}) translateY(${shift}px)`
          : `translateY(-50%) translateX(${shift}px)`,
        flexDirection: vertical ? "column" : "row",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: GAP,
      }}
    >
      {items}
    </div>
  );
};

const Label: React.FC<{ text?: string; t: number }> = ({ text, t }) =>
  text ? (
    <div
      style={{
        marginTop: 34,
        fontFamily: fonts.body,
        fontWeight: 700,
        fontSize: 28,
        letterSpacing: 7,
        textTransform: "uppercase",
        color: info.cyan,
        opacity: 0.9 * t,
        transform: `translateY(${(1 - t) * 10}px)`,
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  ) : null;

/** One term, sized to a ~440 px column. */
const Term: React.FC<{ term: ExplainerTerm; frame: number; at: number; scale?: number }> = ({ term, frame, at, scale = 1 }) => {
  const { vertical } = useLayout();
  const t = enter(frame, at, 16);
  const labelT = enter(frame, at + 10, 14);
  let body: React.ReactNode = null;
  if (term.type === "dots") body = <DotGrid term={term} frame={frame} at={at} />;
  if (term.type === "number") body = <Counter term={term} frame={frame} at={at} />;
  if (term.type === "goal") body = <Goal term={term} frame={frame} at={at} />;
  if (term.type === "text")
    body = <div style={{ fontFamily: fonts.body, fontWeight: 800, fontSize: 96, color: info.white, textShadow: info.glow(0.5) }}>{term.text}</div>;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: TERM_W * scale,
        opacity: t,
        transform: `translateY(${(1 - t) * 24}px) scale(${scale})`,
      }}
    >
      <div style={{ height: vertical ? 260 : 320, display: "flex", alignItems: "center", justifyContent: "center" }}>{body}</div>
      <Label text={term.label} t={labelT} />
    </div>
  );
};

const DotGrid: React.FC<{ term: Extract<ExplainerTerm, { type: "dots" }>; frame: number; at: number }> = ({ term, frame, at }) => {
  const { rows, cols, icon, lit } = term;
  const cell = Math.min(380 / cols, 300 / rows);
  const n = rows * cols;
  const width = cols * cell;
  const height = rows * cell;
  // Dots appear row by row, then light up progressively to `lit`.
  const litCount = Math.round(n * lit * lerp(frame, [at + 8, at + 44], [0, 1], ease.inOut));
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: "visible", filter: info.svgGlow }}>
      {Array.from({ length: n }, (_, k) => {
        const r = Math.floor(k / cols);
        const c = k % cols;
        // Diagonal reveal sweep.
        const appear = lerp(frame, [at + (r + c) * 1.2, at + (r + c) * 1.2 + 10], [0, 1], ease.out);
        const on = k < litCount;
        const cx = c * cell + cell / 2;
        const cy = r * cell + cell / 2;
        const color = on ? info.cyan : "rgba(244,248,251,0.22)";
        if (icon === "person") {
          const s = (cell / 40) * (0.7 + 0.3 * appear);
          return (
            <g key={k} transform={`translate(${cx} ${cy}) scale(${s})`} opacity={appear} fill={color}>
              <circle cx={0} cy={-9} r={7} />
              <path d="M -13 16 C -13 4 -7 0 0 0 C 7 0 13 4 13 16 Z" />
            </g>
          );
        }
        return <circle key={k} cx={cx} cy={cy} r={(cell * 0.22) * appear} fill={color} />;
      })}
    </svg>
  );
};

const Counter: React.FC<{ term: Extract<ExplainerTerm, { type: "number" }>; frame: number; at: number }> = ({ term, frame, at }) => {
  const p = lerp(frame, [at, at + 26], [0, 1], ease.out);
  const value = term.from + (term.value - term.from) * p;
  const settle = lerp(frame, [at + 22, at + 34], [0, 1]);
  return (
    <div
      style={{
        fontFamily: fonts.body,
        fontWeight: 800,
        fontSize: 150,
        letterSpacing: -2,
        color: info.white,
        textShadow: info.glow(0.6 + 0.6 * settle),
        fontVariantNumeric: "tabular-nums",
        whiteSpace: "nowrap",
      }}
    >
      {term.prefix}
      {groupDigits(value)}
      {term.suffix}
    </div>
  );
};

const Goal: React.FC<{ term: Extract<ExplainerTerm, { type: "goal" }>; frame: number; at: number }> = ({ term, frame, at }) => {
  const r = 130;
  const circ = 2 * Math.PI * r;
  const fill = term.value * lerp(frame, [at + 2, at + 26], [0, 1], ease.inOut);
  const done = term.value >= 1 ? lerp(frame, [at + 22, at + 34], [0, 1], ease.out) : 0;
  const pulse = done > 0 ? 1 + 0.03 * Math.sin((frame - at) / 6) : 1;
  return (
    <svg width={340} height={340} viewBox="-170 -170 340 340" style={{ overflow: "visible", filter: info.svgGlow, transform: `scale(${pulse})` }}>
      <circle r={r} fill="none" stroke={info.cyanSoft} strokeWidth={14} />
      <circle r={r} fill="none" stroke={info.cyan} strokeWidth={14} strokeLinecap="round" strokeDasharray={`${fill * circ} ${circ}`} transform="rotate(-90)" />
      <circle r={r - 34} fill={`rgba(56,225,255,${0.08 + 0.12 * done})`} />
      <path
        d="M -46 2 L -14 34 L 52 -34"
        fill="none"
        stroke={info.white}
        strokeWidth={16}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - done}
      />
    </svg>
  );
};

const Headline: React.FC<{ spec: Extract<Explainer, { kind: "headline" }>; frame: number; at: number }> = ({ spec, frame, at }) => {
  const layout = useLayout();
  const words = spec.text.split(/\s+/);
  const isHi = (w: string) => spec.highlight.some((h) => w.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase() === h.toLowerCase());
  return (
    <div style={{ position: "absolute", left: layout.side, right: layout.side, top: layout.cy, transform: "translateY(-50%)", display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 30, rowGap: 8 }}>
      {words.map((w, i) => {
        const t = enter(frame, at + i * 3, 16);
        const hi = isHi(w);
        return (
          <span
            key={i}
            style={{
              fontFamily: fonts.body,
              fontWeight: 800,
              fontSize: layout.vertical ? 92 : 104,
              lineHeight: 1.1,
              color: hi ? info.cyan : info.white,
              textShadow: hi ? info.glow(1) : "none",
              opacity: t,
              transform: `translateY(${(1 - t) * 30}px)`,
              display: "inline-block",
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

const Bars: React.FC<{ spec: Extract<Explainer, { kind: "bars" }>; frame: number; beats: number[] }> = ({ spec, frame, beats }) => {
  const layout = useLayout();
  const max = Math.max(...spec.items.map((x) => x.value), 1);
  return (
    <div style={{ position: "absolute", left: layout.vertical ? 70 : 360, right: layout.vertical ? 70 : 360, top: layout.cy, transform: "translateY(-50%)", display: "flex", flexDirection: "column", gap: 34 }}>
      {spec.items.map((item, i) => {
        const at = beats[i]!;
        const t = enter(frame, at);
        const grow = lerp(frame, [at, at + 30], [0, 1], ease.inOut);
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 28, opacity: t }}>
            <div style={{ width: layout.vertical ? 220 : 300, textAlign: "right", fontFamily: fonts.body, fontWeight: 700, fontSize: 34, color: info.white }}>{item.label}</div>
            <div style={{ flex: 1, height: 44, background: info.cyanSoft, borderRadius: 22, overflow: "hidden" }}>
              <div style={{ width: `${(item.value / max) * 100 * grow}%`, height: "100%", background: `linear-gradient(90deg, ${info.turquoise}, ${info.cyan})`, borderRadius: 22, boxShadow: info.glow(0.6) }} />
            </div>
            <div style={{ width: 200, fontFamily: fonts.body, fontWeight: 800, fontSize: 40, color: info.cyan, textShadow: info.glow(0.5) }}>
              {item.display ?? groupDigits(item.value * grow)}
            </div>
          </div>
        );
      })}
    </div>
  );
};
