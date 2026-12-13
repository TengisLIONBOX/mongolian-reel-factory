import React from "react";
import { AbsoluteFill } from "remotion";
import type { CharacterDefinition, Expression, Pose } from "@reel/shared";
import { CharacterRig } from "../characters/CharacterRig";
import { Sky } from "../atmosphere/Sky";
import { loadFonts, fonts } from "../theme/fonts";
import { palette } from "../theme/palette";

loadFonts();

const POSES: Pose[] = ["idle", "gesture", "point", "thinking", "arms-open", "hand-on-heart"];
const EXPRESSIONS: Expression[] = ["neutral", "happy", "serious", "surprised", "sad", "wonder"];

/** Model sheet for reviewing a character's consistency across poses and expressions. */
export const CharacterSheet: React.FC<{ character: CharacterDefinition }> = ({ character }) => {
  loadFonts();
  return (
    <AbsoluteFill>
      <Sky preset="nebula" />
      <div style={{ position: "absolute", top: 70, width: "100%", textAlign: "center", fontFamily: fonts.display, fontWeight: 700, fontSize: 72, color: palette.goldLight }}>
        {character.name} — model sheet
      </div>
      <div style={{ position: "absolute", top: 190, left: 40, right: 40, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", rowGap: 30 }}>
        {POSES.map((pose, i) => (
          <div key={pose} style={{ height: 820, position: "relative" }}>
            <CharacterRig
              id={`sheet-${i}`}
              def={character}
              state={{ pose, expression: EXPRESSIONS[i]!, mouthOpen: i === 1 ? 0.7 : 0, eyeOpen: 1, breath: 0, headTilt: 0, turn: i % 2 ? -0.55 : 0.55, gestureWave: 0 }}
            />
            <div style={{ position: "absolute", bottom: -6, width: "100%", textAlign: "center", fontFamily: fonts.body, fontSize: 26, color: palette.ivoryDim }}>
              {pose} · {EXPRESSIONS[i]}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
