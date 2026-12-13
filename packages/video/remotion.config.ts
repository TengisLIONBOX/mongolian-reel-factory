import { Config } from "@remotion/cli/config";

// Settings for `remotion studio` / CLI renders. Programmatic renders
// (scripts/render.ts) take their settings from @reel/shared RENDER_PROFILES.
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(92);
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
