/**
 * Single source of truth for output format, used by every render (GitHub
 * Actions runners or a Claude Code cloud session). Rendering is done by
 * Remotion's open renderer: headless Chromium draws frames, FFmpeg encodes.
 */
export const REEL_FORMAT = {
  width: 1080,
  height: 1920,
  fps: 30,
} as const;

/** Output frame sizes. A storyboard picks one with its `format` field. */
export const FORMATS = {
  reel: { width: 1080, height: 1920, fps: 30 },
  landscape: { width: 1920, height: 1080, fps: 30 },
} as const;
export type FormatName = keyof typeof FORMATS;

/** Subtitle layout per format: landscape keeps lines longer and lower, clear of the edges. */
export const CAPTION_DEFAULTS = {
  reel: { enabled: true, maxChars: 26, maxWords: 4, anchorY: 0.71 },
  landscape: { enabled: true, maxChars: 46, maxWords: 8, anchorY: 0.85 },
} as const;

export interface RenderProfile {
  /** Remotion `scale`: 0.5 renders 540x960 for fast reviews. */
  scale: number;
  codec: "h264";
  /** Lower is higher quality. Remotion's default for h264 is 18. */
  crf: number;
  pixelFormat: "yuv420p";
  audioCodec: "aac";
  audioBitrate: string;
  /** Burned-in timecode / scene id / safe-area guides. */
  debugOverlay: boolean;
}

export const RENDER_PROFILES = {
  /** Fast cloud preview for scene review. */
  preview: { scale: 0.5, codec: "h264", crf: 26, pixelFormat: "yuv420p", audioCodec: "aac", audioBitrate: "128k", debugOverlay: true },
  /** Publish quality: 1080x1920, 30fps, H.264 + AAC, yuv420p (Instagram/TikTok/YouTube Shorts compatible). */
  final: { scale: 1, codec: "h264", crf: 17, pixelFormat: "yuv420p", audioCodec: "aac", audioBitrate: "320k", debugOverlay: false },
} as const satisfies Record<string, RenderProfile>;

export type RenderProfileName = keyof typeof RENDER_PROFILES;

export const COMPOSITION_ID = "Reel";
