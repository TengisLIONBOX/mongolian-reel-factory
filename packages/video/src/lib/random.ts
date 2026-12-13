import { random } from "remotion";

/** Deterministic pseudo-random helpers (renders must be reproducible frame by frame). */
export const rand = (seed: string | number, min = 0, max = 1) => min + random(seed) * (max - min);

export function seededArray<T>(count: number, seed: string, make: (r: (k: string, min?: number, max?: number) => number, i: number) => T): T[] {
  return Array.from({ length: count }, (_, i) => make((k, min = 0, max = 1) => rand(`${seed}-${i}-${k}`, min, max), i));
}
