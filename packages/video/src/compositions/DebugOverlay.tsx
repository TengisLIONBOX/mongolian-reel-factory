import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { Timeline } from "@reel/shared";

/** Burned into preview renders: scene id, timecode, safe areas. */
export const DebugOverlay: React.FC<{ timeline: Timeline }> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const entry = timeline.entries.find((e) => frame >= e.startFrame && frame < e.endFrame);
  const s = frame / fps;
  const tc = `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, "0")}`;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily: "monospace" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 220, background: "rgba(255,0,80,0.08)", borderBottom: "2px dashed rgba(255,80,120,0.5)" }} />
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 370, background: "rgba(255,0,80,0.08)", borderTop: "2px dashed rgba(255,80,120,0.5)" }} />
      <div style={{ position: "absolute", top: 240, left: 30, padding: "10px 18px", borderRadius: 10, background: "rgba(0,0,0,0.65)", color: "#fff", fontSize: 30, lineHeight: 1.35 }}>
        <div>
          {entry?.scene.id ?? "—"} · {entry?.scene.layout} · {entry?.scene.status}
        </div>
        <div>
          {tc} · f{frame} / {timeline.durationInFrames}
        </div>
      </div>
      <div style={{ position: "absolute", top: height - 360, right: 30, color: "rgba(255,120,150,0.9)", fontSize: 24 }}>platform UI zone</div>
    </AbsoluteFill>
  );
};
