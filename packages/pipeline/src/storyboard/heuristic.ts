import type {
  BackgroundPreset,
  CameraMove,
  CharacterDefinition,
  Scene,
  Storyboard,
  Transcript,
  TransitionType,
  WordTiming,
} from "@reel/shared";

/**
 * Free, deterministic first-draft storyboard. It cuts the voiceover into
 * scenes on sentence boundaries and assigns layouts, environments, camera
 * moves and transitions in a cinematic rhythm. The draft is then refined by
 * editing storyboard.json (by hand or by asking Claude Code, included in your
 * Claude plan): no LLM API is needed.
 */
export interface HeuristicOptions {
  title: string;
  characters: CharacterDefinition[];
  /** Target scene length; scenes are merged/split around it. */
  targetSceneMs?: number;
  maxSceneMs?: number;
}

interface Chunk {
  words: WordTiming[];
}

export function generateHeuristicStoryboard(transcript: Transcript, opts: HeuristicOptions): Storyboard {
  const target = opts.targetSceneMs ?? 4200;
  const max = opts.maxSceneMs ?? 7500;
  const chunks = chunkWords(transcript.words, target, max);
  const narrator = opts.characters[0];

  const backgrounds: BackgroundPreset[] = ["nebula", "steppe-night", "sanctum", "dawn", "void"];
  const cameras: CameraMove[] = ["push-in", "pan-right", "drift", "rise", "pull-out", "pan-left"];
  const transitions: TransitionType[] = ["fade", "slide-up", "light-leak", "zoom-through", "wipe", "fade", "gold-flash"];

  // Boundaries in the silence between chunks.
  const bounds: number[] = [0];
  for (let i = 1; i < chunks.length; i++) {
    const prevEnd = last(chunks[i - 1]!.words).endMs;
    const nextStart = chunks[i]!.words[0]!.startMs;
    bounds.push(Math.round((prevEnd + nextStart) / 2));
  }
  bounds.push(transcript.durationMs);

  const scenes: Scene[] = chunks.map((chunk, i) => {
    const narration = chunk.words.map((w) => w.text).join(" ");
    const isFirst = i === 0;
    const isLast = i === chunks.length - 1;
    const number = narration.match(/\d[\d\s,.]*/)?.[0]?.replace(/[\s,]/g, "");
    const rhythm = i % 4; // environment → character → graphic → character

    let scene: Scene = {
      id: `s${String(i + 1).padStart(2, "0")}`,
      startMs: bounds[i]!,
      endMs: bounds[i + 1]!,
      narration,
      layout: "environment",
      background: { kind: "procedural", preset: backgrounds[i % backgrounds.length]! },
      camera: { move: cameras[i % cameras.length]!, intensity: 0.5 },
      characters: [],
      transitionIn: { type: transitions[i % transitions.length]!, durationMs: 700 },
      beatsMs: [],
      status: "draft",
    };

    if (isFirst) {
      scene = { ...scene, layout: "title", title: opts.title, subtitle: shorten(narration, 48), camera: { move: "push-in", intensity: 0.6 } };
    } else if (isLast) {
      scene = { ...scene, layout: "motion-graphic", graphic: { kind: "emblem", symbol: "sun", label: shorten(narration, 40) }, transitionIn: { type: "light-leak", durationMs: 900 } };
    } else if (number && rhythm === 2) {
      scene = { ...scene, layout: "motion-graphic", graphic: { kind: "stat", value: Number(number), prefix: "", suffix: "", label: shorten(narration, 40) } };
    } else if (rhythm === 2) {
      scene = { ...scene, layout: "motion-graphic", graphic: { kind: "quote", text: shorten(narration, 90) } };
    } else if ((rhythm === 1 || rhythm === 3) && narrator) {
      scene = {
        ...scene,
        layout: "character",
        characters: [
          {
            characterId: narrator.id,
            pose: (["gesture", "arms-open", "thinking", "hand-on-heart", "point"] as const)[i % 5]!,
            expression: (["serious", "wonder", "happy", "neutral"] as const)[i % 4]!,
            position: "center",
            facing: i % 2 === 0 ? "right" : "left",
            speaking: true,
            enter: i < 3 ? "rise" : "fade",
          },
        ],
      };
    }
    return scene;
  });

  return { version: 1, title: opts.title, durationMs: transcript.durationMs, style: "mystic-gold", format: "reel", characters: opts.characters, scenes };
}

function chunkWords(words: WordTiming[], target: number, max: number): Chunk[] {
  // 1) sentences
  const sentences: WordTiming[][] = [];
  let cur: WordTiming[] = [];
  for (const w of words) {
    cur.push(w);
    if (/[.!?…]["»”)]*$/.test(w.text)) {
      sentences.push(cur);
      cur = [];
    }
  }
  if (cur.length) sentences.push(cur);

  // 2) split over-long sentences at commas (or the middle)
  const pieces: WordTiming[][] = [];
  for (const s of sentences) pieces.push(...splitLong(s, max));

  // 3) merge short neighbours toward the target length
  const chunks: Chunk[] = [];
  for (const p of pieces) {
    const prev = chunks[chunks.length - 1];
    if (prev && span(prev.words) < target * 0.6 && span([...prev.words, ...p]) <= max) prev.words.push(...p);
    else chunks.push({ words: [...p] });
  }
  return chunks;
}

function splitLong(ws: WordTiming[], max: number): WordTiming[][] {
  if (span(ws) <= max || ws.length < 4) return [ws];
  let cut = -1;
  let best = Infinity;
  ws.forEach((w, i) => {
    if (i === 0 || i >= ws.length - 1) return;
    const balance = Math.abs(span(ws.slice(0, i + 1)) - span(ws.slice(i + 1)));
    const score = balance - (/[,;:—–]$/.test(w.text) ? 2000 : 0);
    if (score < best) {
      best = score;
      cut = i;
    }
  });
  return [...splitLong(ws.slice(0, cut + 1), max), ...splitLong(ws.slice(cut + 1), max)];
}

const span = (ws: WordTiming[]) => (ws.length ? last(ws).endMs - ws[0]!.startMs : 0);
const last = <T>(a: T[]): T => a[a.length - 1]!;
const shorten = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`);
