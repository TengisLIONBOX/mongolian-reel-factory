import React from "react";
import { AbsoluteFill } from "remotion";
import type { TransitionType } from "@reel/shared";
import { ease } from "../theme/easing";
import { palette } from "../theme/palette";

/**
 * Transitions are centred on the scene boundary (see shared/timeline.ts).
 * Each transition defines how the outgoing and incoming scenes are styled for
 * progress p ∈ [0,1], plus an optional overlay drawn above both scenes.
 * The incoming scene is always rendered on top of the outgoing one.
 */
export interface TransitionDef {
  outgoing: (p: number) => React.CSSProperties;
  incoming: (p: number) => React.CSSProperties;
  Overlay?: React.FC<{ p: number }>;
}

const none = () => ({});
const hide = (visible: boolean): React.CSSProperties => (visible ? {} : { opacity: 0 });

const LightLeakOverlay: React.FC<{ p: number }> = ({ p }) => {
  const a = Math.sin(Math.PI * p);
  const x = -30 + 160 * ease.inOut(p);
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen", opacity: a }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(60% 45% at ${x}% 40%, rgba(255,226,160,0.95) 0%, rgba(255,150,70,0.55) 30%, rgba(194,71,201,0.25) 60%, transparent 80%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(40% 30% at ${100 - x}% 70%, rgba(154,99,255,0.6) 0%, rgba(154,99,255,0) 70%)`,
        }}
      />
    </AbsoluteFill>
  );
};

const GoldFlashOverlay: React.FC<{ p: number }> = ({ p }) => {
  // Sharp attack, softer decay, peaking at the cut.
  const a = p < 0.5 ? Math.pow(p / 0.5, 2.2) : Math.pow((1 - p) / 0.5, 1.4);
  return (
    <AbsoluteFill
      style={{
        opacity: a,
        mixBlendMode: "screen",
        background: `radial-gradient(70% 55% at 50% 45%, rgba(255,250,235,1) 0%, rgba(255,226,150,0.9) 35%, rgba(244,194,85,0.5) 65%, rgba(201,138,29,0.15) 100%)`,
      }}
    />
  );
};

const DipOverlay: React.FC<{ p: number }> = ({ p }) => <AbsoluteFill style={{ background: palette.ink, opacity: Math.sin(Math.PI * p) }} />;

const WipeEdge: React.FC<{ p: number }> = ({ p }) => {
  const e = ease.inOut(p);
  const y = 130 - e * 160; // edge travels bottom → top (in %)
  return (
    <AbsoluteFill style={{ opacity: Math.sin(Math.PI * p) }}>
      <div
        style={{
          position: "absolute",
          left: "-20%",
          width: "140%",
          top: `${y}%`,
          height: 6,
          transform: "rotate(-12deg)",
          background: `linear-gradient(90deg, transparent, ${palette.goldLight}, ${palette.gold}, transparent)`,
          boxShadow: `0 0 30px 8px rgba(244,194,85,0.55)`,
        }}
      />
    </AbsoluteFill>
  );
};

export const TRANSITIONS: Record<TransitionType, TransitionDef> = {
  cut: { outgoing: none, incoming: none },
  fade: {
    outgoing: none,
    incoming: (p) => ({ opacity: ease.inOut(p) }),
  },
  "dip-to-black": {
    outgoing: (p) => hide(p < 0.5),
    incoming: (p) => hide(p >= 0.5),
    Overlay: DipOverlay,
  },
  "slide-up": {
    outgoing: (p) => ({ transform: `translateY(${-ease.inOut(p) * 28}%) scale(${1 - 0.06 * ease.inOut(p)})`, filter: `brightness(${1 - 0.5 * p})` }),
    incoming: (p) => ({ transform: `translateY(${(1 - ease.inOut(p)) * 100}%)`, boxShadow: "0 -40px 80px rgba(0,0,0,0.6)" }),
  },
  wipe: {
    outgoing: none,
    incoming: (p) => {
      const e = ease.inOut(p);
      const y = 130 - e * 160;
      // Diagonal reveal from bottom to top, matching WipeEdge's angle.
      return { clipPath: `polygon(0% ${y + 11}%, 100% ${y - 11}%, 100% 100%, 0% 100%)` };
    },
    Overlay: WipeEdge,
  },
  "zoom-through": {
    outgoing: (p) => ({ transform: `scale(${1 + 0.9 * ease.in(p)})`, opacity: 1 - ease.inOut(p) }),
    incoming: (p) => ({ transform: `scale(${0.82 + 0.18 * ease.out(p)})`, opacity: ease.inOut(p) }),
  },
  "light-leak": {
    outgoing: none,
    incoming: (p) => ({ opacity: ease.inOut(p) }),
    Overlay: LightLeakOverlay,
  },
  "gold-flash": {
    outgoing: (p) => hide(p < 0.5),
    incoming: (p) => hide(p >= 0.5),
    Overlay: GoldFlashOverlay,
  },
};
