import React, { createContext, useContext } from "react";
import { AbsoluteFill } from "remotion";
import type { Camera as CameraSpec } from "@reel/shared";
import { ease } from "../theme/easing";
import { useSceneTime } from "../lib/time";

interface CameraState {
  /** Translation in px at depth 1. */
  x: number;
  y: number;
  /** Zoom at depth 1. */
  scale: number;
  rotate: number;
}

const CameraContext = createContext<CameraState>({ x: 0, y: 0, scale: 1, rotate: 0 });

/** Computes the virtual camera for this scene from its move + progress. */
function cameraAt(spec: CameraSpec, t: number): CameraState {
  const k = 0.35 + spec.intensity * 0.9; // overall strength
  const e = ease.inOut(t);
  const s = ease.sine(t);
  switch (spec.move) {
    case "push-in":
      return { x: 0, y: -20 * k * e, scale: 1 + 0.16 * k * e, rotate: 0 };
    case "pull-out":
      return { x: 0, y: 20 * k * e, scale: 1 + 0.16 * k * (1 - e), rotate: 0 };
    case "pan-left":
      return { x: 120 * k * (0.5 - e), y: 0, scale: 1.06, rotate: 0 };
    case "pan-right":
      return { x: -120 * k * (0.5 - e), y: 0, scale: 1.06, rotate: 0 };
    case "rise":
      return { x: 0, y: 140 * k * (e - 0.5), scale: 1.05 + 0.05 * k * e, rotate: 0 };
    case "drift":
      return { x: 40 * k * Math.sin(s * Math.PI), y: -30 * k * s, scale: 1.03 + 0.06 * k * s, rotate: 0.6 * k * (s - 0.5) };
    case "static":
    default:
      return { x: 0, y: 0, scale: 1, rotate: 0 };
  }
}

/** Provides the camera to its ParallaxLayer children. */
export const Camera: React.FC<{ spec: CameraSpec; children: React.ReactNode }> = ({ spec, children }) => {
  const { motion } = useSceneTime();
  return (
    <CameraContext.Provider value={cameraAt(spec, motion)}>
      <AbsoluteFill style={{ overflow: "hidden" }}>{children}</AbsoluteFill>
    </CameraContext.Provider>
  );
};

/**
 * A layer at a given depth: 0 = infinitely far (does not move), 1 = the focal
 * plane, >1 = foreground (moves more than the focal plane).
 */
export const ParallaxLayer: React.FC<{ depth: number; children: React.ReactNode; style?: React.CSSProperties; bleed?: number }> = ({
  depth,
  children,
  style,
  bleed = 0.12,
}) => {
  const cam = useContext(CameraContext);
  const scale = 1 + (cam.scale - 1) * depth;
  return (
    <AbsoluteFill
      style={{
        inset: `${-bleed * 100}%`,
        width: "auto",
        height: "auto",
        transform: `translate3d(${cam.x * depth}px, ${cam.y * depth}px, 0) scale(${scale}) rotate(${cam.rotate * depth}deg)`,
        transformOrigin: "50% 50%",
        ...style,
      }}
    >
      {/* Re-pad so children are laid out in the original frame. */}
      <AbsoluteFill style={{ inset: `${(bleed / (1 + 2 * bleed)) * 100}%`, width: "auto", height: "auto" }}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
