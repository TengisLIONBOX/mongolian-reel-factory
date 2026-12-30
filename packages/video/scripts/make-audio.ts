/**
 * Generates the sound-design library: every SFX and the ambient music bed are
 * synthesized here from code, so they are original, royalty-free and need no
 * downloads, licences or paid services. Output (committed, reproducible):
 *
 *   public/audio/sfx/<name>.wav      48 kHz mono 16-bit, short one-shots
 *   public/audio/music/ambient-calm.mp3   seamless 32 s loop (needs ffmpeg)
 *
 *   npm run make-audio -w @reel/video
 *
 * Design rules: soft attacks, no harsh highs, nothing louder than about
 * -6 dBFS peak before mixing; variants differ slightly in pitch and colour so
 * repeated events never sound copy-pasted.
 */
import { execFileSync } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SR = 48_000;
const here = path.dirname(fileURLToPath(import.meta.url));
const outRoot = path.resolve(here, "../public/audio");

// ---------------------------------------------------------------------------
// DSP helpers
// ---------------------------------------------------------------------------

/** Deterministic noise so regenerating gives identical files. */
function makeNoise(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 4294967296) * 2 - 1;
  };
}

const buf = (sec: number) => new Float32Array(Math.round(sec * SR));
const TAU = Math.PI * 2;

/** Exponential decay envelope with a short raised-cosine attack. */
function env(t: number, attack: number, decay: number) {
  const a = t < attack ? 0.5 - 0.5 * Math.cos((Math.PI * t) / attack) : 1;
  return a * Math.exp(-Math.max(0, t - attack) / decay);
}

/** One-pole low-pass, in place. */
function lowpass(x: Float32Array, cutoff: number | ((i: number) => number)) {
  let y = 0;
  for (let i = 0; i < x.length; i++) {
    const fc = typeof cutoff === "number" ? cutoff : cutoff(i);
    const a = 1 - Math.exp((-TAU * fc) / SR);
    y += a * (x[i]! - y);
    x[i] = y;
  }
  return x;
}

/** State-variable band-pass with a time-varying centre, returns new buffer. */
function bandpass(x: Float32Array, centre: (i: number) => number, q = 1.2) {
  const out = new Float32Array(x.length);
  let low = 0;
  let band = 0;
  for (let i = 0; i < x.length; i++) {
    const f = 2 * Math.sin((Math.PI * Math.min(centre(i), SR / 6)) / SR);
    const high = x[i]! - low - band / q;
    band += f * high;
    low += f * band;
    out[i] = band;
  }
  return out;
}

/** Fade the last `sec` seconds to silence (prevents clicks). */
function tailFade(x: Float32Array, sec = 0.02) {
  const n = Math.min(x.length, Math.round(sec * SR));
  for (let i = 0; i < n; i++) x[x.length - 1 - i]! *= i / n;
  return x;
}

/** Scale so the peak sits at `dbfs`. */
function normalize(x: Float32Array, dbfs: number) {
  let peak = 0;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  const g = peak > 0 ? 10 ** (dbfs / 20) / peak : 1;
  for (let i = 0; i < x.length; i++) x[i]! *= g;
  return x;
}

function wav(channels: Float32Array[]): Buffer {
  const n = channels[0]!.length;
  const ch = channels.length;
  const b = Buffer.alloc(44 + n * ch * 2);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + n * ch * 2, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(ch, 22);
  b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * ch * 2, 28);
  b.writeUInt16LE(ch * 2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(n * ch * 2, 40);
  for (let i = 0; i < n; i++)
    for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, channels[c]![i]!));
      b.writeInt16LE(Math.round(v * 32767), 44 + (i * ch + c) * 2);
    }
  return b;
}

// ---------------------------------------------------------------------------
// Sounds
// ---------------------------------------------------------------------------

/** Soft digital tick: a short sine "glint" with a tiny filtered transient. */
function tick(freq: number, seed: number) {
  const x = buf(0.07);
  const rnd = makeNoise(seed);
  const n = lowpass(Float32Array.from(x, () => rnd()), 6000);
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    x[i] = Math.sin(TAU * freq * t) * env(t, 0.0015, 0.012) * 0.8 + n[i]! * env(t, 0.0005, 0.002) * 0.25;
  }
  return normalize(tailFade(x), -9);
}

/** Subtle pop: rounded sine with a quick downward glide. */
function pop(f0: number, f1: number) {
  const x = buf(0.12);
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const f = f1 + (f0 - f1) * Math.exp(-t / 0.018);
    ph += (TAU * f) / SR;
    x[i] = Math.sin(ph) * env(t, 0.002, 0.03);
  }
  return normalize(tailFade(x), -9);
}

/** Interface blip: two soft partials, gentle attack. */
function blip(f: number) {
  const x = buf(0.16);
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    x[i] = (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * f * 1.5 * t)) * env(t, 0.004, 0.04);
  }
  return normalize(tailFade(x), -10);
}

/** Air whoosh: band-passed noise swept up then down, smooth envelope. */
function whoosh(sec: number, lo: number, hi: number, seed: number) {
  const x = buf(sec);
  const rnd = makeNoise(seed);
  for (let i = 0; i < x.length; i++) x[i] = rnd();
  const N = x.length;
  const y = bandpass(x, (i) => lo + (hi - lo) * Math.sin((Math.PI * i) / N) ** 1.5, 0.9);
  for (let i = 0; i < N; i++) {
    const u = i / N;
    y[i]! *= Math.sin(Math.PI * u ** 0.8) ** 2;
  }
  return normalize(lowpass(y, 7000), -8);
}

/** Rising sweep: soft sine glide with an airy noise layer, swells and fades. */
function riser(sec: number, f0: number, f1: number, seed: number) {
  const x = buf(sec);
  const rnd = makeNoise(seed);
  const air = bandpass(Float32Array.from(x, () => rnd()), (i) => 1500 + 4000 * (i / x.length), 1.5);
  let ph = 0;
  let ph2 = 0;
  for (let i = 0; i < x.length; i++) {
    const u = i / x.length;
    const f = f0 * (f1 / f0) ** u;
    ph += (TAU * f) / SR;
    ph2 += (TAU * f * 2.003) / SR;
    const swell = u ** 1.6 * (u < 0.88 ? 1 : (1 - u) / 0.12);
    x[i] = (Math.sin(ph) * 0.6 + Math.sin(ph2) * 0.2 + air[i]! * 0.5) * swell;
  }
  return normalize(tailFade(x, 0.03), -10);
}

/** Gentle cinematic impact: sub thump with pitch drop + soft low noise. */
function impact(f0: number, seed: number) {
  const x = buf(1.3);
  const rnd = makeNoise(seed);
  const body = lowpass(Float32Array.from(x, () => rnd()), 400);
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const f = 42 + (f0 - 42) * Math.exp(-t / 0.08);
    ph += (TAU * f) / SR;
    x[i] = Math.sin(ph) * env(t, 0.004, 0.35) + body[i]! * env(t, 0.002, 0.06) * 1.6;
  }
  return normalize(tailFade(x, 0.1), -7);
}

/** Soft accent chime: bell-like inharmonic partials, long gentle tail. */
function chime(f: number) {
  const x = buf(1.8);
  const partials = [
    [1, 1, 0.9],
    [2.0, 0.45, 0.6],
    [2.76, 0.25, 0.4],
    [5.4, 0.08, 0.2],
  ] as const;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    let v = 0;
    for (const [m, a, d] of partials) v += a * Math.sin(TAU * f * m * t) * env(t, 0.003, d);
    x[i] = v;
  }
  return normalize(tailFade(x, 0.2), -12);
}

/** Connection pulse: short tone with tremolo, like a signal linking up. */
function pulse(f: number) {
  const x = buf(0.32);
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const trem = 0.6 + 0.4 * Math.sin(TAU * 28 * t);
    x[i] = Math.sin(TAU * f * t) * trem * env(t, 0.01, 0.08) + 0.3 * Math.sin(TAU * f * 2 * t) * env(t, 0.005, 0.03);
  }
  return normalize(tailFade(x), -11);
}

// ---------------------------------------------------------------------------
// Foley: small real-world sounds for illustrated actions.
// ---------------------------------------------------------------------------

/** Soft footstep: a low heel thump plus a short, dull scuff. */
function footstep(f0: number, scuffHz: number, seed: number) {
  const x = buf(0.22);
  const rnd = makeNoise(seed);
  const scuff = lowpass(Float32Array.from(x, () => rnd()), scuffHz);
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    const f = 55 + (f0 - 55) * Math.exp(-t / 0.02);
    ph += (TAU * f) / SR;
    const scuffEnv = env(Math.max(0, t - 0.012), 0.004, 0.035);
    x[i] = Math.sin(ph) * env(t, 0.003, 0.045) * 0.9 + scuff[i]! * scuffEnv * 1.4;
  }
  return normalize(tailFade(x, 0.04), -10);
}

/** Shower water: steady soft hiss, a low body and scattered droplets. */
function shower(sec: number, seed: number) {
  const x = buf(sec);
  const rnd = makeNoise(seed);
  const white = Float32Array.from(x, () => rnd());
  const hiss = bandpass(white, (i) => 3200 + 600 * Math.sin((TAU * i) / SR / 1.7), 0.8);
  const body = lowpass(Float32Array.from(x, () => rnd()), 350);
  for (let i = 0; i < x.length; i++) x[i] = hiss[i]! * 0.7 + body[i]! * 1.2;
  // Droplets: tiny pitched pings at random moments.
  const drops = makeNoise(seed + 7);
  for (let k = 0; k < sec * 40; k++) {
    const at = Math.floor(((drops() + 1) / 2) * (x.length - 2000));
    const f = 1800 + ((drops() + 1) / 2) * 2600;
    const a = 0.08 + ((drops() + 1) / 2) * 0.12;
    for (let j = 0; j < 1500; j++) {
      const t = j / SR;
      x[at + j]! += a * Math.sin(TAU * f * t) * env(t, 0.0005, 0.006);
    }
  }
  // Gentle fade at both ends; cues add their own fades on top.
  const n = Math.round(0.15 * SR);
  for (let i = 0; i < n; i++) {
    x[i]! *= i / n;
    x[x.length - 1 - i]! *= i / n;
  }
  return normalize(lowpass(x, 7000), -12);
}

/** Keyboard tap: a short plastic click with a soft low "thock". */
function keytap(clickHz: number, seed: number) {
  const x = buf(0.08);
  const rnd = makeNoise(seed);
  const n = Float32Array.from(x, () => rnd());
  const click = bandpass(n, () => clickHz, 1.5);
  for (let i = 0; i < x.length; i++) {
    const t = i / SR;
    x[i] = click[i]! * env(t, 0.0005, 0.006) * 2 + Math.sin(TAU * 180 * t) * env(t, 0.001, 0.012) * 0.5;
  }
  return normalize(tailFade(x), -11);
}

// ---------------------------------------------------------------------------
// Ambient music bed: seamless loop, calm and slightly futuristic.
// ---------------------------------------------------------------------------

function ambient(loopSec = 32) {
  const N = Math.round(loopSec * SR);
  const L = new Float32Array(N);
  const R = new Float32Array(N);
  // Round a frequency so it completes whole cycles in the loop → seamless.
  const q = (f: number) => Math.round(f * loopSec) / loopSec;
  const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);
  // Am9 → Fmaj7 → Cadd9 → G6sus, 8 s each, soft voicings.
  const chords = [
    [45, 57, 60, 64, 67, 71],
    [41, 57, 60, 64, 65, 69],
    [48, 55, 60, 62, 64, 67],
    [43, 55, 59, 62, 64, 69],
  ];
  const seg = loopSec / chords.length;
  const rnd = makeNoise(99);
  for (let c = 0; c < chords.length; c++) {
    for (const [v, m] of chords[c]!.entries()) {
      const isBass = v === 0;
      const f = q(midi(m));
      const detune = q(f * 1.003);
      const amp = isBass ? 0.16 : 0.07;
      for (let i = 0; i < N; i++) {
        const t = i / SR;
        // Chord window with long crossfades, wrapped around the loop.
        let d = t - c * seg;
        if (d < -seg) d += loopSec;
        if (d > loopSec - seg) d -= loopSec;
        const w = d < -2.5 || d > seg + 2.5 ? 0 : Math.sin((Math.PI * (d + 2.5)) / (seg + 5)) ** 2;
        if (w === 0) continue;
        const breathe = 0.8 + 0.2 * Math.sin(TAU * (1 / 8) * t + v);
        const s = isBass ? Math.sin(TAU * f * t) : Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * 2 * f * t);
        const s2 = isBass ? 0 : Math.sin(TAU * detune * t + v);
        L[i]! += amp * w * breathe * (s + 0.6 * s2);
        R[i]! += amp * w * breathe * (s * 0.9 + 0.7 * s2);
      }
    }
  }
  // Gentle airy texture with a slow filter sweep (period = loop length).
  const air = Float32Array.from({ length: N }, () => rnd());
  const airF = bandpass(air, (i) => 2200 + 1200 * Math.sin((TAU * i) / N), 2);
  for (let i = 0; i < N; i++) {
    L[i]! += airF[i]! * 0.02;
    R[i]! += airF[(i + 977) % N]! * 0.02;
  }
  // Soften highs and normalise.
  lowpass(L, 3500);
  lowpass(R, 3500);
  let peak = 0;
  for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]!), Math.abs(R[i]!));
  const g = 10 ** (-6 / 20) / peak;
  for (let i = 0; i < N; i++) {
    L[i]! *= g;
    R[i]! *= g;
  }
  return [L, R];
}

// ---------------------------------------------------------------------------

const sfx: Record<string, Float32Array> = {
  "tick-1": tick(2400, 1),
  "tick-2": tick(2700, 2),
  "tick-3": tick(3000, 3),
  "tick-4": tick(3400, 4),
  "pop-1": pop(900, 480),
  "pop-2": pop(1050, 560),
  "pop-3": pop(820, 430),
  "blip-1": blip(1180),
  "blip-2": blip(1400),
  "whoosh-1": whoosh(0.6, 400, 3200, 11),
  "whoosh-2": whoosh(0.75, 300, 2600, 12),
  "riser-1": riser(0.95, 260, 1050, 21),
  "impact-1": impact(90, 31),
  "impact-2": impact(75, 32),
  "chime-1": chime(880),
  "chime-2": chime(988),
  "pulse-1": pulse(520),
  "pulse-2": pulse(660),
  "step-1": footstep(95, 900, 41),
  "step-2": footstep(85, 1100, 42),
  "step-3": footstep(100, 800, 43),
  "step-4": footstep(90, 1000, 44),
  "shower-1": shower(4, 51),
  "key-1": keytap(2600, 61),
  "key-2": keytap(3100, 62),
  "key-3": keytap(2300, 63),
};

await rm(path.join(outRoot, "sfx"), { recursive: true, force: true });
await mkdir(path.join(outRoot, "sfx"), { recursive: true });
await mkdir(path.join(outRoot, "music"), { recursive: true });
for (const [name, x] of Object.entries(sfx)) await writeFile(path.join(outRoot, "sfx", `${name}.wav`), wav([x]));
console.log(`Wrote ${Object.keys(sfx).length} SFX to ${path.relative(process.cwd(), path.join(outRoot, "sfx"))}`);

const tmp = path.join(outRoot, "music", "ambient-calm.wav");
await writeFile(tmp, wav(ambient()));
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", tmp, "-c:a", "libmp3lame", "-b:a", "160k", path.join(outRoot, "music", "ambient-calm.mp3")]);
await rm(tmp);
console.log("Wrote music/ambient-calm.mp3 (32 s seamless loop)");
