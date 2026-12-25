export interface Prng {
  /** Returns a float in [0, 1). */
  next: () => number;
  /** Returns an integer in [min, max] inclusive. */
  int: (min: number, max: number) => number;
  /** Returns a float in [min, max). */
  float: (min: number, max: number) => number;
  /** Picks one element from a non-empty array. */
  pick: <T>(items: readonly T[]) => T;
  /** Picks up to count unique elements from an array without mutating it. */
  pickMany: <T>(items: readonly T[], count: number) => T[];
  /** Returns true with the given probability in [0, 1]. */
  chance: (probability: number) => boolean;
}

/**
 * Deterministic Mulberry32 seeded PRNG.
 * Used instead of Math.random() so every seed run produces identical data.
 */
export function createPrng(seed: number): Prng {
  let state = seed >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const int = (min: number, max: number): number => {
    if (max < min) {
      throw new Error(`Invalid int range: [${min}, ${max}]`);
    }
    return Math.floor(next() * (max - min + 1)) + min;
  };

  const float = (min: number, max: number): number => {
    if (max < min) {
      throw new Error(`Invalid float range: [${min}, ${max}]`);
    }
    return min + next() * (max - min);
  };

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new Error('Cannot pick an element from an empty array.');
    }
    const index = int(0, items.length - 1);
    const item = items[index];
    if (item === undefined) {
      throw new Error(`Index ${index} out of bounds for array of length ${items.length}.`);
    }
    return item;
  };

  const pickMany = <T>(items: readonly T[], count: number): T[] => {
    if (count <= 0 || items.length === 0) {
      return [];
    }
    const pool = [...items];
    const target = Math.min(count, pool.length);
    for (let i = 0; i < target; i++) {
      const swapIndex = int(i, pool.length - 1);
      const current = pool[i];
      const chosen = pool[swapIndex];
      if (current === undefined || chosen === undefined) {
        throw new Error('Unexpected undefined element while shuffling pool.');
      }
      pool[i] = chosen;
      pool[swapIndex] = current;
    }
    return pool.slice(0, target);
  };

  const chance = (probability: number): boolean => next() < probability;

  return { next, int, float, pick, pickMany, chance };
}
