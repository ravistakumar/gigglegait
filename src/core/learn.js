// Learning by trying: hundreds of slightly different habits, keep what got furthest, repeat.
// (A small evolution strategy that also learns how much to vary every single habit.)
import { build, trial, score } from "./creature.js";

export function dice(seed) { let x = (seed * 7919 + 13) % 2147483647 || 1; const u = () => { x = (x * 48271) % 2147483647; return x / 2147483647; }; return { u, n: () => { let s = 0; for (let i = 0; i < 6; i++) s += u(); return (s - 3) * 1.4142; } }; }
const wrap = (v) => v - Math.floor(v), edge = (v) => (v < 0 ? Math.min(1, -v) : v > 1 ? Math.max(0, 2 - v) : v);

// A generator that yields after every try, so a page can go on drawing in between.
export function* learn(recipe, { tries = 1600, seed = 1 } = {}) {
  const { knobs } = build(recipe), n = knobs.length, r = dice(seed), round = knobs.map((k) => k.name === "when" || k.name === "shift"), best = { habits: null, score: -1e9, far: 0, at: 0 }, firsts = 120, group = 16, keep = 5;
  let count = 0;
  function* attempt(raw) {
    const habits = raw.map((v, i) => Math.round((round[i] ? wrap(v) : edge(v)) * 1000) / 1000), w = trial(recipe, habits), s = score(w), better = s > best.score; count++;
    if (better) Object.assign(best, { habits, score: s, far: w.far, watch: w, at: count });
    yield { count, tries, habits, far: w.far, score: s, better, best }; return { raw, s };
  }
  const pool = [];
  for (let i = 0; i < firsts; i++) pool.push(yield* attempt(knobs.map((k, j) => (round[j] || i % 3 ? r.u() : (k.like - k.min) / (k.max - k.min) + r.n() * 0.12))));
  pool.sort((a, b) => b.s - a.s);
  const starts = 3, share = Math.floor((tries - firsts) / (starts + 3)); let top = null; // three promising beginnings, then the best one gets the rest of the time
  const run = function* (from, budget) {
    let { mean, dev } = from, s = from.s;
    for (let used = 0; used + group <= budget; used += group) {
      const kids = []; for (let i = 0; i < group; i++) kids.push(yield* attempt(mean.map((m, j) => m + dev[j] * r.n())));
      kids.sort((a, b) => b.s - a.s); const good = kids.slice(0, keep), w = good.map((_, i) => keep - i), all = w.reduce((a, b) => a + b);
      const now = mean.map((_, j) => good.reduce((a, k, i) => a + k.raw[j] * w[i], 0) / all);
      dev = dev.map((d, j) => Math.min(0.3, Math.max(0.008, Math.sqrt(0.75 * d * d + 0.25 * (good.reduce((a, k) => a + (k.raw[j] - mean[j]) ** 2, 0) / keep) * 1.15)))); mean = now;
      if (kids[0].s > s) s = kids[0].s;
    }
    return { mean, dev, s };
  };
  for (let i = 0; i < starts; i++) { const e = yield* run({ mean: pool[i].raw, dev: knobs.map(() => 0.13), s: pool[i].s }, share); if (!top || e.s > top.s) top = e; }
  yield* run({ ...top, dev: top.dev.map((d) => Math.max(d, 0.03)) }, tries - count);
  return best;
}
export function learnNow(recipe, options, each) { const g = learn(recipe, options); for (;;) { const { done, value } = g.next(); if (done) return value; each?.(value); } }
