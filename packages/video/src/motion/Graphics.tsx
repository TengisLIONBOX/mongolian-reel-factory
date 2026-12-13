import React from "react";
import type { MotionGraphic } from "@reel/shared";
import { fonts } from "../theme/fonts";
import { ease, lerp } from "../theme/easing";
import { glow, goldGradientText, palette } from "../theme/palette";
import { GoldLine, RevealText } from "./text";
import { OrnamentFrame } from "./Ornament";

/** Frosted dark-glass panel used behind motion graphics. */
export const Panel: React.FC<{ frame: number; width: number; height: number; children: React.ReactNode }> = ({ frame, width, height, children }) => {
  const t = lerp(frame, [0, 24], [0, 1]);
  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        opacity: t,
        transform: `translateY(${(1 - t) * 40}px) scale(${0.96 + 0.04 * t})`,
        borderRadius: 28,
        background: "linear-gradient(160deg, rgba(43,16,96,0.55), rgba(13,5,32,0.75))",
        boxShadow: `inset 0 0 0 1px rgba(244,194,85,0.18), 0 30px 80px rgba(0,0,0,0.5), 0 0 120px rgba(154,99,255,0.18)`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 60,
        boxSizing: "border-box",
      }}
    >
      <OrnamentFrame frame={frame} width={width} height={height} delay={6} />
      {children}
    </div>
  );
};

export const MotionGraphicView: React.FC<{ graphic: MotionGraphic; frame: number; duration: number }> = ({ graphic, frame, duration }) => {
  switch (graphic.kind) {
    case "stat":
      return <StatCounter {...graphic} frame={frame} duration={duration} />;
    case "quote":
      return <QuoteCard text={graphic.text} attribution={graphic.attribution} frame={frame} />;
    case "list":
      return <ListReveal title={graphic.title} items={graphic.items} frame={frame} duration={duration} />;
    case "emblem":
      return <Emblem symbol={graphic.symbol} label={graphic.label} frame={frame} />;
    case "waves":
      return <Waves title={graphic.title} labels={graphic.labels} highlight={graphic.highlight} frame={frame} />;
  }
};

const StatCounter: React.FC<{ value: number; prefix: string; suffix: string; label: string; frame: number; duration: number }> = ({
  value,
  prefix,
  suffix,
  label,
  frame,
  duration,
}) => {
  const countEnd = Math.min(duration * 0.6, 50);
  const t = lerp(frame, [6, countEnd], [0, 1], ease.out);
  const shown = Math.round(value * t);
  const R = 230;
  const C = 2 * Math.PI * R;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
      <div style={{ position: "relative", width: 560, height: 560, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={560} height={560} viewBox="-280 -280 560 560" style={{ position: "absolute", inset: 0 }}>
          <circle r={R} fill="none" stroke="rgba(244,194,85,0.15)" strokeWidth={10} />
          <circle
            r={R}
            fill="none"
            stroke={palette.gold}
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - t)}
            transform="rotate(-90)"
            style={{ filter: `drop-shadow(0 0 12px ${palette.gold})` }}
          />
          {Array.from({ length: 60 }, (_, i) => (
            <line key={i} x1={0} y1={-R - 26} x2={0} y2={-R - (i % 5 ? 34 : 46)} stroke={palette.goldLight} strokeOpacity={i / 60 <= t ? 0.8 : 0.15} strokeWidth={2} transform={`rotate(${i * 6})`} />
          ))}
        </svg>
        <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 170, ...goldGradientText, filter: "drop-shadow(0 0 20px rgba(244,194,85,0.5))" }}>
          {prefix}
          {shown.toLocaleString("en-US").replace(/,/g, " ")}
          {suffix}
        </div>
      </div>
      <RevealText text={label} frame={frame - 18} size={56} font="body" weight={600} maxWidth={860} />
    </div>
  );
};

const QuoteCard: React.FC<{ text: string; attribution?: string; frame: number }> = ({ text, attribution, frame }) => (
  <Panel frame={frame} width={920} height={760}>
    <div style={{ fontFamily: fonts.display, fontSize: 220, lineHeight: 0.6, height: 100, ...goldGradientText, opacity: lerp(frame, [4, 20], [0, 1]) }}>“</div>
    <RevealText text={text} frame={frame - 10} stagger={3} size={text.length > 60 ? 62 : 76} weight={600} lineHeight={1.18} maxWidth={780} />
    <div style={{ height: 36 }} />
    <GoldLine frame={frame} delay={24} width={300} />
    {attribution && (
      <div style={{ marginTop: 22, fontFamily: fonts.body, fontSize: 34, letterSpacing: 6, color: palette.goldLight, opacity: lerp(frame, [34, 50], [0, 1]) }}>
        {attribution.toUpperCase()}
      </div>
    )}
  </Panel>
);

const ListReveal: React.FC<{ title?: string; items: string[]; frame: number; duration: number }> = ({ title, items, frame, duration }) => {
  const step = Math.max(8, Math.min(24, (duration * 0.6) / items.length));
  return (
    <Panel frame={frame} width={920} height={260 + items.length * 120}>
      {title && <RevealText text={title} frame={frame} size={72} gold />}
      <div style={{ height: 30 }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 34, width: "100%" }}>
        {items.map((item, i) => {
          const t = lerp(frame - 14 - i * step, [0, 18], [0, 1]);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 28, opacity: t, transform: `translateX(${(1 - t) * -50}px)` }}>
              <div style={{ width: 22, height: 22, transform: "rotate(45deg)", background: palette.gold, boxShadow: `0 0 18px ${palette.gold}`, flexShrink: 0 }} />
              <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 54, color: palette.ivory, textShadow: glow.ivoryText }}>{item}</div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
};

type SymbolName = "sun" | "star" | "eye" | "infinity" | "mountain" | "brain" | "moon" | "lotus";
const SYMBOLS: Record<SymbolName, string> = {
  sun: "M 0 -60 A 60 60 0 1 1 -0.1 -60 Z",
  star: "M 0 -95 L 22 -22 L 95 0 L 22 22 L 0 95 L -22 22 L -95 0 L -22 -22 Z",
  eye: "M -100 0 Q 0 -80 100 0 Q 0 80 -100 0 Z M 0 -30 A 30 30 0 1 1 -0.1 -30 Z",
  infinity: "M 0 0 C -30 -50 -100 -50 -100 0 C -100 50 -30 50 0 0 C 30 -50 100 -50 100 0 C 100 50 30 50 0 0 Z",
  mountain: "M -110 60 L -40 -40 L -10 0 L 30 -80 L 110 60 Z",
  brain:
    "M -112 12 C -124 -48 -76 -100 -14 -96 C 40 -112 104 -82 114 -28 C 128 12 102 52 62 56 C 50 78 18 82 -2 66 C -32 82 -84 72 -98 46 C -118 40 -118 26 -112 12 Z " +
    "M -64 -64 C -40 -46 -72 -22 -42 -2 M -4 -94 C -14 -62 18 -52 8 -20 M 62 -74 C 40 -52 72 -32 50 -6 " +
    "M -86 22 C -54 8 -32 42 0 24 C 32 8 52 38 88 20 M -2 66 C 0 50 -6 40 -2 30",
  moon: "M 40 -95 A 100 100 0 1 0 40 95 A 78 78 0 1 1 40 -95 Z",
  lotus:
    "M 0 62 C -36 22 -30 -42 0 -84 C 30 -42 36 22 0 62 Z " +
    "M 0 62 C -62 42 -104 -8 -98 -46 C -60 -40 -18 -8 0 62 Z M 0 62 C 62 42 104 -8 98 -46 C 60 -40 18 -8 0 62 Z " +
    "M 0 62 C -84 72 -134 40 -146 8 C -104 -2 -42 20 0 62 Z M 0 62 C 84 72 134 40 146 8 C 104 -2 42 20 0 62 Z " +
    "M -96 82 Q 0 104 96 82",
};

/** Rotating golden emblem with self-drawing symbol and pulse. */
export const Emblem: React.FC<{ symbol: SymbolName; label?: string; frame: number }> = ({ symbol, label, frame }) => {
  const draw = lerp(frame, [4, 40], [0, 1]);
  const appear = lerp(frame, [0, 20], [0, 1]);
  const pulse = 1 + 0.03 * Math.sin(frame * 0.12);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
      <svg width={620} height={620} viewBox="-310 -310 620 620" style={{ overflow: "visible", opacity: appear, transform: `scale(${(0.85 + 0.15 * appear) * pulse})` }}>
        <defs>
          <radialGradient id="emblem-glow">
            <stop offset="0" stopColor="rgba(255,236,180,0.55)" />
            <stop offset="0.5" stopColor="rgba(244,194,85,0.15)" />
            <stop offset="1" stopColor="rgba(244,194,85,0)" />
          </radialGradient>
        </defs>
        <circle r={300} fill="url(#emblem-glow)" />
        <g transform={`rotate(${frame * 0.4})`} fill="none" stroke={palette.gold}>
          <circle r={250} strokeWidth={2} strokeDasharray="2 12" />
          <circle r={225} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
        </g>
        <g transform={`rotate(${-frame * 0.25})`} stroke={palette.goldLight} strokeOpacity={0.7}>
          {Array.from({ length: 24 }, (_, i) => (
            <line key={i} x1={0} y1={-190} x2={0} y2={i % 2 ? -172 : -160} strokeWidth={3} transform={`rotate(${i * 15})`} />
          ))}
        </g>
        {symbol === "brain" &&
          Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2 + frame * 0.02;
            const r = 150 + 14 * Math.sin(frame * 0.1 + i);
            return <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r * 0.8} r={5} fill={palette.goldLight} opacity={draw * (0.5 + 0.5 * Math.sin(frame * 0.15 + i * 1.7))} />;
          })}
        {symbol === "sun" &&
          Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M 0 -78 L 9 -120 L 0 -150 L -9 -120 Z" fill={palette.gold} opacity={draw} transform={`rotate(${i * 30 + frame * 0.3}) scale(${0.6 + 0.4 * draw})`} />
          ))}
        <path
          d={SYMBOLS[symbol]}
          fill={symbol === "sun" ? palette.gold : "none"}
          fillOpacity={symbol === "sun" ? draw : 0}
          stroke={palette.goldLight}
          strokeWidth={5}
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - draw}
          style={{ filter: `drop-shadow(0 0 14px ${palette.gold})` }}
        />
      </svg>
      {label && <RevealText text={label} frame={frame - 22} size={66} gold maxWidth={900} />}
    </div>
  );
};

/**
 * Stacked brainwave-style oscillations, slow (top) to fast (bottom). Each
 * draws in left→right and scrolls continuously; the highlighted one is gold,
 * thicker and glowing while the others dim.
 */
export const Waves: React.FC<{ title?: string; labels: string[]; highlight?: number; frame: number }> = ({ title, labels, highlight, frame }) => {
  const W = 620;
  const rowH = 118;
  const focus = highlight === undefined ? 0 : lerp(frame, [18, 38], [0, 1]);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
      {title && <RevealText text={title} frame={frame} size={82} gold />}
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {labels.map((label, i) => {
          const isHi = i === highlight;
          const appear = lerp(frame - 4 - i * 4, [0, 18], [0, 1]);
          const dim = isHi ? 1 : 1 - 0.65 * focus;
          const freq = 1.2 + i * 1.35; // cycles across the width
          const amp = 34 - i * 3 + (isHi ? 8 * focus : 0);
          const phase = frame * (0.05 + i * 0.03);
          const pts = Array.from({ length: 121 }, (_, k) => {
            const x = (k / 120) * W;
            const y = rowH / 2 + Math.sin((k / 120) * Math.PI * 2 * freq - phase) * amp * (0.75 + 0.25 * Math.sin(k / 9 + i));
            return `${k === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
          }).join(" ");
          const color = isHi ? palette.goldLight : palette.lilac;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 24, opacity: appear * dim, transform: `scale(${isHi ? 1 + 0.06 * focus : 1})` }}>
              <div
                style={{
                  width: 220,
                  textAlign: "right",
                  fontFamily: fonts.body,
                  fontWeight: isHi ? 800 : 600,
                  fontSize: isHi ? 48 : 40,
                  color: isHi ? palette.goldLight : palette.ivoryDim,
                  textShadow: isHi ? glow.goldText : undefined,
                }}
              >
                {label}
              </div>
              <svg width={W} height={rowH} style={{ overflow: "visible" }}>
                <path
                  d={pts}
                  fill="none"
                  stroke={color}
                  strokeWidth={isHi ? 6 : 3.5}
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={1 - appear}
                  style={{ filter: isHi ? `drop-shadow(0 0 10px ${palette.gold}) drop-shadow(0 0 22px ${palette.gold})` : `drop-shadow(0 0 6px ${palette.violet})` }}
                />
              </svg>
            </div>
          );
        })}
      </div>
    </div>
  );
};
