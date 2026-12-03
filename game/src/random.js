// A tiny seeded random generator (mulberry32) so a board can be replayed
// exactly from a number, and so screenshots are deterministic.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// An integer in [0, n) from the generator.
export function roll(rng, n) {
  return Math.floor(rng() * n);
}

// A random item from an array.
export function pick(rng, list) {
  return list[roll(rng, list.length)];
}

// A shuffled copy of an array (Fisher-Yates).
export function shuffled(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = roll(rng, i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
