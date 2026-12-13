import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import type { BackgroundPreset, BackgroundSpec } from "@reel/shared";
import { ParallaxLayer } from "../camera/Camera";
import { palette } from "../theme/palette";
import { Fog } from "./Fog";
import { GlowOrb } from "./Glow";
import { Ger, Ridge, SacredGeometry } from "./Landscape";
import { LightRays } from "./LightRays";
import { Nebula } from "./Nebula";
import { Particles } from "./Particles";
import { Sky } from "./Sky";
import { Stars } from "./Stars";

/**
 * Code-generated cinematic environments. Every preset is built from the same
 * layer vocabulary (sky → stars/nebula → light → far ridges → fog → near
 * ridges → particles), each in its own parallax plane, so any camera move
 * produces real depth.
 *
 * Foreground particles are rendered separately (<ForegroundAtmosphere/>) so
 * they can sit in front of characters.
 */
export const Environment: React.FC<{ spec: BackgroundSpec }> = ({ spec }) => {
  if (spec.kind === "image") {
    return (
      <>
        <PresetLayers preset={spec.fallback} />
        <ParallaxLayer depth={0.4}>
          <Img src={resolveSrc(spec.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </ParallaxLayer>
        {spec.layers.map((l, i) => (
          <ParallaxLayer key={i} depth={0.4 + l.depth}>
            <Img src={resolveSrc(l.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </ParallaxLayer>
        ))}
      </>
    );
  }
  return <PresetLayers preset={spec.preset} />;
};

const resolveSrc = (src: string) => (/^https?:\/\//.test(src) ? src : staticFile(src));

const PresetLayers: React.FC<{ preset: BackgroundPreset }> = ({ preset }) => {
  switch (preset) {
    case "steppe-night":
      return (
        <>
          <ParallaxLayer depth={0.05}>
            <Sky preset={preset} />
            <Stars count={180} seed="steppe" maxY={0.6} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.15}>
            <Nebula intensity={0.55} />
            <GlowOrb x={760} y={420} size={260} color="230, 220, 255" core="255,255,250" pulse={0.02} opacity={0.9} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.3}>
            <Ridge seed="far" base={0.62} amplitude={220} fill="#2a1155" rimOpacity={0.25} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.45}>
            <Fog y={63} height={14} opacity={0.6} />
            <Ridge seed="mid" base={0.7} amplitude={140} roughness={1.4} fill="#1a0a38" rimOpacity={0.45} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.7}>
            <Ridge seed="near" base={0.84} amplitude={60} roughness={0.6} fill="#0f0624" rimOpacity={0.35} />
            <Ger x={300} y={1390} scale={1.25} seed={1} />
            <Ger x={520} y={1400} scale={0.9} seed={2} />
            <Ger x={860} y={1375} scale={0.7} seed={3} glow={0.7} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.8}>
            <Particles count={45} seed="steppe-dust" speed={0.6} opacity={0.8} />
          </ParallaxLayer>
        </>
      );
    case "sanctum":
      return (
        <>
          <ParallaxLayer depth={0.05}>
            <Sky preset={preset} />
            <Stars count={80} seed="sanctum" opacity={0.6} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.25}>
            <Nebula intensity={0.8} />
            <LightRays x={50} y={30} opacity={0.55} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.45}>
            <SacredGeometry size={1400} opacity={0.55} y={760} />
            <GlowOrb x={540} y={760} size={520} pulse={0.08} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.7}>
            <Fog y={88} height={24} opacity={0.5} color="154, 99, 255" />
            <Particles count={70} seed="sanctum-dust" />
          </ParallaxLayer>
        </>
      );
    case "void":
      return (
        <>
          <ParallaxLayer depth={0.05}>
            <Sky preset={preset} />
            <Stars count={60} seed="void" opacity={0.5} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.3}>
            <LightRays x={50} y={8} opacity={0.4} spread={0.7} />
            <GlowOrb x={540} y={140} size={420} pulse={0.03} opacity={0.7} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.6}>
            <Particles count={50} seed="void-dust" speed={0.5} />
          </ParallaxLayer>
        </>
      );
    case "dawn":
      return (
        <>
          <ParallaxLayer depth={0.05}>
            <Sky preset={preset} />
            <Stars count={90} seed="dawn" maxY={0.35} opacity={0.7} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.2}>
            <GlowOrb x={540} y={1180} size={1100} color="255, 150, 70" core="255, 236, 190" pulse={0.02} />
            <LightRays x={50} y={61} opacity={0.45} color="255, 190, 120" />
          </ParallaxLayer>
          <ParallaxLayer depth={0.35}>
            <Ridge seed="dawn-far" base={0.66} amplitude={240} fill="#4a1d6e" rim={palette.amber} rimOpacity={0.7} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.55}>
            <Fog y={68} height={16} opacity={0.55} color="255, 160, 120" />
            <Ridge seed="dawn-mid" base={0.76} amplitude={150} roughness={1.3} fill="#2b1050" rim={palette.gold} rimOpacity={0.55} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.75}>
            <Ridge seed="dawn-near" base={0.9} amplitude={90} roughness={0.7} fill="#170833" rimOpacity={0.4} />
            <Particles count={40} seed="dawn-dust" speed={0.5} />
          </ParallaxLayer>
        </>
      );
    case "nebula":
    default:
      return (
        <>
          <ParallaxLayer depth={0.05}>
            <Sky preset="nebula" />
            <Stars count={200} seed="nebula" />
          </ParallaxLayer>
          <ParallaxLayer depth={0.2}>
            <Nebula />
          </ParallaxLayer>
          <ParallaxLayer depth={0.35}>
            <GlowOrb x={560} y={330} size={300} pulse={0.07} opacity={0.85} />
            <LightRays x={52} y={17} opacity={0.35} />
          </ParallaxLayer>
          <ParallaxLayer depth={0.6}>
            <Particles count={70} seed="nebula-dust" />
          </ParallaxLayer>
        </>
      );
  }
};

/** Out-of-focus bokeh that sits in front of characters and graphics. */
export const ForegroundAtmosphere: React.FC<{ density?: number }> = ({ density = 1 }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <ParallaxLayer depth={1.3}>
      <Particles count={Math.round(10 * density)} seed="fg-bokeh" size={3.2} speed={1.4} opacity={0.45} />
    </ParallaxLayer>
  </AbsoluteFill>
);

export { palette };
