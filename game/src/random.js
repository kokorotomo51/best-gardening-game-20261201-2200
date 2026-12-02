// A small seeded random source (mulberry32) so a fixed ?seed= replays the same weather
// and the same staged screenshots, while an ordinary visit plays something new.

export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    // Whole number in [0, max); a non-positive max always yields 0.
    int(max) {
      if (!(max > 0)) return 0;
      return Math.floor(this.next() * max);
    },
    // True with probability p.
    chance(p) {
      return this.next() < p;
    },
    // Pick one element of a non-empty array.
    pick(items) {
      return items[this.int(items.length)];
    },
  };
}
