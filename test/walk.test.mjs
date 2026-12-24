import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseRecipe } from "../src/core/recipe.js";
import { build, move, trial } from "../src/core/creature.js";
import { learnNow } from "../src/core/learn.js";
import { judge } from "../src/core/report.js";
import { sin, cos } from "../src/core/physics.js";

const dir = new URL("../examples/", import.meta.url), names = fs.readdirSync(dir).map((f) => f.replace(".json", ""));
const load = (n) => parseRecipe(fs.readFileSync(new URL(`${n}.json`, dir), "utf8"));
const learned = new Map(), school = (n) => { if (!learned.has(n)) learned.set(n, learnNow(load(n))); return learned.get(n); };

for (const n of names) test(`${n} learns to walk, and much better than its first tries`, () => {
  const first = learnNow(load(n), { tries: 10 }), best = school(n), r = judge(load(n), best);
  assert.equal(r.works, true); assert.ok(r.meters > 5, `${r.meters} m`); assert.ok(best.far > first.far * 1.3, `${first.far} then ${best.far}`);
  for (const line of Object.values(load(n).narrator)) assert.ok(line.length > 10);
  assert.equal(Object.keys(load(n).narrator).length, 4);
});
test("the same habits always give exactly the same walk", () => {
  const { habits, far } = school("sausage"); assert.equal(trial(load("sausage"), habits).far, far);
});
test("walks don't depend on Math.sin, which differs between browsers", () => {
  for (const f of ["physics", "creature"]) assert.doesNotMatch(fs.readFileSync(new URL(`../src/core/${f}.js`, import.meta.url), "utf8").replace(/\/\/.*/g, ""), /Math\.(sin|cos|tan|atan|exp|log|pow|hypot)/);
  for (let x = -20; x < 20; x += 0.37) { assert.ok(Math.abs(sin(x) - Math.sin(x)) < 1e-6); assert.ok(Math.abs(cos(x) - Math.cos(x)) < 1e-6); }
});
test("bodies hold together and stay on the ground, whatever they try", () => {
  let seed = 5; const u = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (const n of names) for (let k = 0; k < 6; k++) {
    const c = build(load(n)), habits = c.knobs.map(u); let apart = 0, deep = 0;
    for (let i = 0; i < 1200; i++) { move(c, habits); for (const { p, q, ax, ay, bx, by } of c.joints) apart = Math.max(apart, Math.sqrt((q.x + bx - p.x - ax) ** 2 + (q.y + by - p.y - ay) ** 2)); for (const b of c.bones) deep = Math.min(deep, b.y - Math.abs(b.s) * b.h - b.r); }
    assert.ok(apart < 0.35, `${n}: joints ${apart.toFixed(2)} m apart`); assert.ok(deep > -0.25, `${n}: ${deep.toFixed(2)} m into the ground`); assert.ok(c.bones.every((b) => Number.isFinite(b.x + b.y + b.a)));
  }
});
test("no engine: a creature that never moves its muscles gets nowhere", () => {
  const r = load("gerald"), still = build(r).knobs.map((k) => (k.name === "swing" ? 0 : k.name === "feel" || k.name === "lean" ? 0.5 : 0));
  assert.ok(Math.abs(trial(r, still).far) < 2.5);
});
test("strange but allowed bodies don't break anything", () => {
  for (const x of [{ body: { length: 0.4, height: 2 }, legs: [{ length: 0.15 }] }, { body: { length: 4, height: 0.2 }, legs: Array(4).fill({ at: 1, length: 2.5, joints: 3 }), neck: { length: 2.5, joints: 3 }, tail: { length: 3, joints: 4 }, head: { size: 1.5 } }, { body: {}, arms: [{ at: 0.5 }] }]) {
    const r = parseRecipe(x), b = learnNow(r, { tries: 200 }), j = judge(r, b); assert.ok(Number.isFinite(j.meters)); assert.ok(j.works || j.problems.length >= 2);
  }
});
