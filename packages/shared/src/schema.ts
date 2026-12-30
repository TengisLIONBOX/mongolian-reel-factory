/**
 * Core data model shared by the pipeline, the Remotion video package and
 * the GitHub Actions workflows. Every artifact the system produces is a JSON
 * document validated against one of these schemas and stored in the project
 * folder (projects/{id}/...).
 *
 * Time is always expressed in milliseconds relative to the start of the
 * master voiceover. Frames are derived from milliseconds only at render time
 * (see timeline.ts), so changing fps never invalidates a storyboard.
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// Transcript
// ---------------------------------------------------------------------------

export const TranscriptSourceSchema = z.enum([
  /** Free, open-source Whisper (faster-whisper) run on a GitHub Actions runner. */
  "whisper",
  /** Whisper word timings re-aligned onto the user's exact script. */
  "whisper+script",
  /** Script anchored to pauses measured in the voiceover (no recogniser). */
  "script+silence",
  /** Optional future paid adapters (disabled; never required). */
  "openai",
  "elevenlabs",
  "manual-script",
  "mock",
]);
export type TranscriptSource = z.infer<typeof TranscriptSourceSchema>;

export const WordTimingSchema = z.object({
  /** The word as it should be displayed (Mongolian Cyrillic, punctuation attached). */
  text: z.string().min(1),
  startMs: z.number().nonnegative(),
  endMs: z.number().nonnegative(),
  /** 0..1 when the provider reports it; null for manual scripts. */
  confidence: z.number().min(0).max(1).nullable().default(null),
});
export type WordTiming = z.infer<typeof WordTimingSchema>;

export const TranscriptSchema = z.object({
  language: z.literal("mn"),
  source: TranscriptSourceSchema,
  /**
   * measured: word timestamps from a recogniser; anchored: phrases pinned to
   * measured pauses, words interpolated; estimated: spread over the duration.
   */
  timing: z.enum(["measured", "anchored", "estimated"]),
  text: z.string(),
  words: z.array(WordTimingSchema),
  durationMs: z.number().positive(),
});
export type Transcript = z.infer<typeof TranscriptSchema>;

// ---------------------------------------------------------------------------
// Visual vocabulary (what the storyboard LLM is allowed to choose from)
// ---------------------------------------------------------------------------

export const BackgroundPresetSchema = z.enum([
  /** Deep purple nebula with drifting golden dust. */
  "nebula",
  /** Night steppe horizon under a violet sky, distant mountains. */
  "steppe-night",
  /** Abstract sacred geometry / temple interior glow. */
  "sanctum",
  /** Dark void with a single golden light source. */
  "void",
  /** Rising sun glow on the horizon, warm gold over purple. */
  "dawn",
]);
export type BackgroundPreset = z.infer<typeof BackgroundPresetSchema>;

export const BackgroundSpecSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("procedural"),
    preset: BackgroundPresetSchema,
  }),
  z.object({
    kind: z.literal("image"),
    /** Path under the Remotion public dir (or URL) of a free/open-licensed image plate. */
    src: z.string().min(1),
    /** Optional foreground cut-out layers for parallax, back to front. */
    layers: z.array(z.object({ src: z.string().min(1), depth: z.number().min(0).max(1) })).default([]),
    /** Procedural preset used behind/around the image and as fallback. */
    fallback: BackgroundPresetSchema.default("nebula"),
    /** Licence / source attribution for the image (required for third-party assets). */
    credit: z.string().optional(),
  }),
]);
export type BackgroundSpec = z.infer<typeof BackgroundSpecSchema>;

export const CameraMoveSchema = z.enum([
  "static",
  "push-in",
  "pull-out",
  "pan-left",
  "pan-right",
  "rise",
  "drift",
]);
export type CameraMove = z.infer<typeof CameraMoveSchema>;

export const CameraSchema = z.object({
  move: CameraMoveSchema.default("drift"),
  /** 0 = barely perceptible, 1 = strong. */
  intensity: z.number().min(0).max(1).default(0.5),
});
export type Camera = z.infer<typeof CameraSchema>;

export const TransitionTypeSchema = z.enum([
  "cut",
  "fade",
  "dip-to-black",
  "slide-up",
  "wipe",
  "zoom-through",
  "light-leak",
  "gold-flash",
]);
export type TransitionType = z.infer<typeof TransitionTypeSchema>;

export const TransitionSchema = z.object({
  type: TransitionTypeSchema.default("fade"),
  durationMs: z.number().min(0).max(2000).default(600),
});
export type Transition = z.infer<typeof TransitionSchema>;

export const PoseSchema = z.enum(["idle", "gesture", "point", "thinking", "arms-open", "hand-on-heart"]);
export type Pose = z.infer<typeof PoseSchema>;

export const ExpressionSchema = z.enum(["neutral", "happy", "serious", "surprised", "sad", "wonder", "calm"]);
export type Expression = z.infer<typeof ExpressionSchema>;

export const CharacterDefinitionSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  palette: z.object({
    skin: z.string(),
    hair: z.string(),
    outfit: z.string(),
    outfitTrim: z.string(),
  }),
  hairStyle: z.enum(["short", "long", "bun", "braid"]).default("short"),
  /** Outfit silhouette. "deel" is a stylised traditional Mongolian robe. */
  outfit: z.enum(["deel", "modern"]).default("deel"),
});
export type CharacterDefinition = z.infer<typeof CharacterDefinitionSchema>;

export const CharacterPlacementSchema = z.object({
  characterId: z.string(),
  pose: PoseSchema.default("idle"),
  expression: ExpressionSchema.default("neutral"),
  position: z.enum(["left", "center", "right"]).default("center"),
  facing: z.enum(["left", "right"]).default("right"),
  /** Speaking characters lip-flap on the narration word timings. */
  speaking: z.boolean().default(false),
  enter: z.enum(["none", "fade", "rise", "slide"]).default("rise"),
});
export type CharacterPlacement = z.infer<typeof CharacterPlacementSchema>;

export const MotionGraphicSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("stat"), value: z.number(), prefix: z.string().default(""), suffix: z.string().default(""), label: z.string() }),
  z.object({ kind: z.literal("quote"), text: z.string(), attribution: z.string().optional() }),
  z.object({ kind: z.literal("list"), title: z.string().optional(), items: z.array(z.string()).min(1).max(5) }),
  z.object({
    kind: z.literal("emblem"),
    symbol: z.enum(["sun", "star", "eye", "infinity", "mountain", "brain", "moon", "lotus"]),
    label: z.string().optional(),
  }),
  /** Stacked animated waveforms (slow → fast), one highlighted in gold. */
  z.object({
    kind: z.literal("waves"),
    title: z.string().optional(),
    labels: z.array(z.string()).min(2).max(6),
    highlight: z.number().int().min(0).optional(),
  }),
]);
export type MotionGraphic = z.infer<typeof MotionGraphicSchema>;

export const SceneLayoutSchema = z.enum([
  /** Full-bleed environment, no characters: establishing shots, atmosphere. */
  "environment",
  /** One or two characters in an environment. */
  "character",
  /** Motion-graphic panel (stat, quote, list, emblem) over an environment. */
  "motion-graphic",
  /** Kinetic typography title card. */
  "title",
  /** A single minimalist motif (see MotifSchema); used by the "minimal-noir" style. */
  "motif",
  /** An infographic template (see ExplainerSchema); used by the "infographic" style. */
  "explainer",
]);
export type SceneLayout = z.infer<typeof SceneLayoutSchema>;

/** Minimalist line-art motifs, one clear visual idea each. */
export const MotifSchema = z.enum([
  /** Head profile; five waves appear inside the mind. */
  "mind-waves",
  /** Five lines become one: a single slow wave across the frame, with a label. */
  "single-wave",
  /** The wave settles into a line; a breathing circle with slow ripples. */
  "breath",
  /** Night horizon, crescent moon rising over a resting figure. */
  "moonrise",
  /** Seated figure; inner light grows, thoughts settle into a halo that opens. */
  "awakening",
  /** A child's and an adult's head profile; knowledge flows into the child faster. */
  "two-minds",
  /** The same two heads: a strong Theta wave in the child, a faint one in the adult. */
  "theta-compare",
  /** A circle opens, a calm wave settles inside, new points are absorbed. */
  "open-mind",
  /** A figure grows from child to adult while the wave tightens from Theta to Beta. */
  "beta-rush",
  /** Head profile filling with a tangle of thought-lines, one per beat. */
  "overload",
  /** The tangle unravels into one smooth wave; light grows inside the head. */
  "healing",
  /** A figure at a desk; the idea bulb above stays dark. */
  "desk",
  /** Shower: water lines fall over a head; the bulb begins to glow. */
  "shower",
  /** A figure walking on a horizon; the bulb lights up with rays. */
  "walk",
  /** Head profile: a tangle calms, then thoughts flow through as parallel streams. */
  "flow",
  /** Two waves, Alpha then Theta, each with a label; both glow together. */
  "alpha-theta",
  /** A breathing circle with a calm wave; places appear around it, then a clock ring sweeps. */
  "anywhere",
  /** Head profile; points of light ignite inside and link into a constellation. */
  "ideas",
]);
export type Motif = z.infer<typeof MotifSchema>;

/**
 * Infographic building blocks for the "infographic" style (16:9 explainers).
 * Elements appear on the scene's beatsMs, in order (element i on beat i).
 * On-screen text should be taken from the script; it is never narration.
 */
export const ExplainerTermSchema = z.discriminatedUnion("type", [
  /** Grid of dots or person icons that light up progressively. */
  z.object({ type: z.literal("dots"), rows: z.number().int().min(1).max(30), cols: z.number().int().min(1).max(40), icon: z.enum(["dot", "person"]).default("dot"), lit: z.number().min(0).max(1).default(1), label: z.string().optional() }),
  /** A number that counts up. */
  z.object({ type: z.literal("number"), value: z.number(), from: z.number().default(0), prefix: z.string().default(""), suffix: z.string().default(""), label: z.string().optional() }),
  /** A goal ring that fills to `value` (0..1) and shows a check at full. */
  z.object({ type: z.literal("goal"), value: z.number().min(0).max(1).default(1), label: z.string().optional() }),
  /** Plain bold text. */
  z.object({ type: z.literal("text"), text: z.string(), label: z.string().optional() }),
]);
export type ExplainerTerm = z.infer<typeof ExplainerTermSchema>;

export const ExplainerSchema = z.discriminatedUnion("kind", [
  /** Big headline; `highlight` words glow cyan. */
  z.object({ kind: z.literal("headline"), text: z.string(), highlight: z.array(z.string()).default([]), kicker: z.string().optional() }),
  /** Terms joined by operators, e.g. people × amount = goal. operators.length = terms.length - 1. */
  z.object({ kind: z.literal("equation"), terms: z.array(ExplainerTermSchema).min(1).max(4), operators: z.array(z.string()).default([]), kicker: z.string().optional() }),
  /** A single large term (counter, grid or goal) with an optional caption. */
  z.object({ kind: z.literal("focus"), term: ExplainerTermSchema, kicker: z.string().optional() }),
  /** Horizontal bars for a comparison. */
  z.object({ kind: z.literal("bars"), items: z.array(z.object({ label: z.string(), value: z.number().nonnegative(), display: z.string().optional() })).min(1).max(6), kicker: z.string().optional() }),
]);
export type Explainer = z.infer<typeof ExplainerSchema>;

export const SceneSchema = z.object({
  id: z.string().min(1),
  startMs: z.number().nonnegative(),
  endMs: z.number().positive(),
  /** The narration covered by this scene (copied from the transcript). */
  narration: z.string(),
  layout: SceneLayoutSchema,
  background: BackgroundSpecSchema,
  camera: CameraSchema.default({ move: "drift", intensity: 0.5 }),
  characters: z.array(CharacterPlacementSchema).max(2).default([]),
  graphic: MotionGraphicSchema.optional(),
  /** Headline text for "title" scenes or an optional overlay on others. */
  title: z.string().optional(),
  subtitle: z.string().optional(),
  /** Transition INTO this scene from the previous one (ignored on scene 0). */
  transitionIn: TransitionSchema.default({ type: "fade", durationMs: 600 }),
  motif: MotifSchema.optional(),
  /** Infographic template for layout "explainer". */
  explainer: ExplainerSchema.optional(),
  /** Small caption-like label for a motif (e.g. "ТЕТА · 4–8 Гц"). */
  label: z.string().optional(),
  /** Absolute times (ms) of narration beats the animation should hit, in order. */
  beatsMs: z.array(z.number().nonnegative()).default([]),
  /** Free-text art direction (notes for the reviewer / for Claude when editing). */
  artDirection: z.string().optional(),
  status: z.enum(["draft", "approved"]).default("draft"),
});
export type Scene = z.infer<typeof SceneSchema>;

/**
 * Sound design: SFX tied to the animation plus an optional music bed, each
 * with its own volume (linear gain; 1 = as generated). The voice-over is
 * never altered beyond its own volume.
 */
export const AudioDesignSchema = z.object({
  /** Sound effects synchronized with the visuals. */
  sfx: z.boolean().default(true),
  /**
   * clicks: only clicky/tappy sounds (ticks, pops, blips);
   * full: adds whooshes, risers, soft impacts, chimes and pulses.
   */
  sfxPalette: z.enum(["clicks", "full"]).default("clicks"),
  /** Music bed file in public/audio/music (without extension), e.g. "ambient-calm", or null for none. */
  music: z.string().nullable().default(null),
  voiceVolume: z.number().min(0).max(2).default(1),
  sfxVolume: z.number().min(0).max(2).default(0.3),
  musicVolume: z.number().min(0).max(2).default(0.14),
  /** Music level while the narrator speaks, as a fraction of musicVolume. */
  duckTo: z.number().min(0).max(1).default(0.5),
});
export type AudioDesign = z.infer<typeof AudioDesignSchema>;

export const StoryboardSchema = z.object({
  version: z.literal(1),
  title: z.string(),
  /** Length of the master voiceover; the video is exactly this long. */
  durationMs: z.number().positive(),
  /** mystic-gold: purple/gold illustrated; minimal-noir: black, restrained white line-art. */
  style: z.enum(["mystic-gold", "minimal-noir", "infographic"]).default("mystic-gold"),
  /** reel: 1080×1920 vertical; landscape: 1920×1080 (YouTube, presentations). */
  format: z.enum(["reel", "landscape"]).default("reel"),
  /** Sound design. Absent: on for the "infographic" style, off for the others. */
  audio: AudioDesignSchema.optional(),
  characters: z.array(CharacterDefinitionSchema).default([]),
  scenes: z.array(SceneSchema).min(1),
});
export type Storyboard = z.infer<typeof StoryboardSchema>;

// ---------------------------------------------------------------------------
// Composition input props
// ---------------------------------------------------------------------------

export const CaptionStyleSchema = z.object({
  enabled: z.boolean().default(true),
  /** Character budget per caption page. */
  maxChars: z.number().min(8).max(60).default(26),
  maxWords: z.number().min(1).max(10).default(4),
  /** Vertical anchor as a fraction of frame height (keeps clear of Reels UI). */
  anchorY: z.number().min(0.4).max(0.85).default(0.71),
});
export type CaptionStyle = z.infer<typeof CaptionStyleSchema>;

export const ReelPropsSchema = z.object({
  storyboard: StoryboardSchema,
  transcript: TranscriptSchema,
  /** Master voiceover, relative to the Remotion public dir (staticFile) or a URL. Null = silent. */
  audioSrc: z.string().nullable().default(null),
  captions: CaptionStyleSchema.default({ enabled: true, maxChars: 26, maxWords: 4, anchorY: 0.71 }),
  /** Draws scene ids, timecodes and safe-area guides. For preview renders only. */
  debugOverlay: z.boolean().default(false),
});
export type ReelProps = z.infer<typeof ReelPropsSchema>;
export type ReelPropsInput = z.input<typeof ReelPropsSchema>;

// ---------------------------------------------------------------------------
// Project & render jobs (persisted as projects/{id}/project.json)
// ---------------------------------------------------------------------------

export const RenderJobSchema = z.object({
  id: z.string(),
  kind: z.enum(["preview", "final"]),
  status: z.enum(["queued", "rendering", "done", "failed"]),
  createdAt: z.string(),
  /** GitHub Actions run that produced it. */
  runUrl: z.string().optional(),
  /** Where the MP4 was delivered (workflow artifact or release asset URL). */
  outputUrl: z.string().optional(),
  error: z.string().optional(),
});
export type RenderJob = z.infer<typeof RenderJobSchema>;

export const ProjectSchema = z.object({
  id: z.string(),
  title: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  audio: z
    .object({ path: z.string(), durationMs: z.number().positive() })
    .optional(),
  /** Optional script supplied by the user (exact text of the voiceover). */
  script: z.string().optional(),
  renders: z.array(RenderJobSchema).default([]),
});
export type Project = z.infer<typeof ProjectSchema>;
