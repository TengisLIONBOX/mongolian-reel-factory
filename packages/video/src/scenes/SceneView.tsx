import React from "react";
import { AbsoluteFill } from "remotion";
import type { CharacterDefinition, Scene } from "@reel/shared";
import { Camera, ParallaxLayer } from "../camera/Camera";
import { Environment, ForegroundAtmosphere } from "../atmosphere/Environment";
import { Character } from "../characters/Character";
import { MotionGraphicView } from "../motion/Graphics";
import { GoldLine, RevealText } from "../motion/text";
import { useSceneTime } from "../lib/time";
import { lerp } from "../theme/easing";
import { fonts } from "../theme/fonts";
import { palette } from "../theme/palette";

/**
 * Renders one storyboard scene: environment + layout-specific foreground,
 * all inside the scene's virtual camera. Layout safe zones (1080x1920):
 *   - top 0–220px: keep clear (Reels header)
 *   - graphics/titles: 260–1100px
 *   - captions: around 0.71 × height
 *   - bottom 1550–1920px: platform UI overlaps
 */
export const SceneView: React.FC<{ scene: Scene; characters: CharacterDefinition[] }> = ({ scene, characters }) => {
  const { frame, duration } = useSceneTime();
  const byId = new Map(characters.map((c) => [c.id, c]));

  return (
    <AbsoluteFill style={{ backgroundColor: palette.ink }}>
      <Camera spec={scene.camera}>
        <Environment spec={scene.background} />

        {scene.layout === "character" && (
          <ParallaxLayer depth={0.9} bleed={0.05}>
            {scene.characters.map((p, i) => {
              const def = byId.get(p.characterId);
              if (!def) return null;
              const scale = scene.characters.length > 1 ? 0.9 : 1;
              return <Character key={i} def={def} placement={p} heightPx={1320 * scale} feetY={1.06} />;
            })}
            {scene.title && (
              <AbsoluteFill style={{ top: 260, alignItems: "center" }}>
                <RevealText text={scene.title} frame={frame - 6} size={84} gold />
              </AbsoluteFill>
            )}
          </ParallaxLayer>
        )}

        {scene.layout === "motion-graphic" && scene.graphic && (
          <ParallaxLayer depth={0.85} bleed={0.05}>
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 380 }}>
              <MotionGraphicView graphic={scene.graphic} frame={frame} duration={duration} />
            </AbsoluteFill>
          </ParallaxLayer>
        )}

        {scene.layout === "title" && (
          <ParallaxLayer depth={0.85} bleed={0.05}>
            <TitleCard title={scene.title ?? ""} subtitle={scene.subtitle} frame={frame} />
          </ParallaxLayer>
        )}

        {scene.layout === "environment" && scene.title && (
          <ParallaxLayer depth={0.85} bleed={0.05}>
            <AbsoluteFill style={{ top: 430, alignItems: "center" }}>
              <RevealText text={scene.title} frame={frame - 8} size={92} gold />
            </AbsoluteFill>
          </ParallaxLayer>
        )}

        <ForegroundAtmosphere density={scene.layout === "character" ? 1 : 0.6} />
      </Camera>
    </AbsoluteFill>
  );
};

const TitleCard: React.FC<{ title: string; subtitle?: string; frame: number }> = ({ title, subtitle, frame }) => {
  const kicker = lerp(frame, [0, 18], [0, 1]);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 420, gap: 34 }}>
      <div style={{ fontFamily: fonts.body, fontWeight: 500, fontSize: 30, letterSpacing: 14, color: palette.goldLight, opacity: kicker * 0.85 }}>
        ✦ ✦ ✦
      </div>
      <RevealText text={title} frame={frame} stagger={5} size={title.length > 18 ? 112 : 136} gold lineHeight={1.02} maxWidth={960} />
      <GoldLine frame={frame} delay={14} width={460} />
      {subtitle && <RevealText text={subtitle} frame={frame - 22} size={44} font="body" weight={500} maxWidth={820} />}
    </AbsoluteFill>
  );
};
