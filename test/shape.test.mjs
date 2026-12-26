import test from "node:test";
import assert from "node:assert/strict";
import { parseRecipe } from "../src/core/recipe.js";
import { build } from "../src/core/creature.js";
import { learnNow } from "../src/core/learn.js";
import { judge } from "../src/core/report.js";
import { surprise, remark, pullHead, pullTail, pullBody, nextHat, nextCoat, moreLegs, HATS, COATS } from "../src/core/shape.js";

const base = parseRecipe({ name: "Test", body: { length: 1.4, height: 0.6 }, legs: [{ at: 0.1, length: 1 }, { at: 0.9, length: 0.5 }], tail: { length: 0.5 } });
test("the dice always make a creature that can be built", () => {
  for (let i = 0; i < 300; i++) { const r = surprise(i); assert.deepEqual(parseRecipe(r), r); assert.ok(build(r).bones.every((b) => Number.isFinite(b.x + b.y))); assert.ok(r.narrator.meet && remark(r)); }
  assert.deepEqual(surprise(7), surprise(7)); assert.ok(new Set(Array.from({ length: 60 }, (_, i) => surprise(i).name)).size > 8);
});
test("creatures from the dice learn to walk", () => { for (const i of [1, 2, 3]) assert.equal(judge(surprise(i), learnNow(surprise(i))).works, true, surprise(i).name); });
test("pulling the head makes a neck that ends there, and pushing it back takes the neck away", () => {
  const r = pullHead(base, [1.4, 1.6]), c = build(r); assert.ok(Math.abs(c.head.x - c.torso.x - 1.4) < 0.25 && Math.abs(c.head.y - c.torso.y - 1.6) < 0.35, `${c.head.x - c.torso.x}, ${c.head.y - c.torso.y}`);
  assert.equal(pullHead(r, [0.7, 0.2]).neck, null); assert.equal(pullHead(base, [50, 50]).neck.length, 2.5); assert.equal(base.neck, null);
});
test("pulling the body and the tail stays inside the limits and keeps the legs in proportion", () => {
  const r = pullBody(base, 0.5, 0.6); assert.equal(r.legs[0].length, 1.5); assert.equal(r.legs[1].length, 0.75); assert.equal(r.body.length, 2);
  assert.equal(pullBody(base, 99, 99).body.length, 4); assert.equal(pullBody(base, -99, -99).body.length, 0.4); assert.equal(pullTail(base, [-99, 0]).tail.length, 3); assert.equal(pullTail({ ...base, tail: null }, [-1.6, 0]).tail.joints, 2);
});
test("taps go round hats, coats and legs", () => {
  let r = base; const hats = new Set(), coats = new Set(), legs = []; for (let i = 0; i < 12; i++) { r = moreLegs(nextCoat(nextHat(r))); hats.add(r.head.hat); coats.add(r.body.color); legs.push(r.legs.length); }
  assert.equal(hats.size, HATS.length); assert.equal(coats.size, COATS.length); assert.deepEqual(legs.slice(0, 5), [3, 4, 1, 2, 3]); assert.equal(r.head.color, r.body.color);
});
test("the joke is always about the part that was changed", () => {
  assert.match(remark(pullTail(base, [-3, 0]), "tail"), /tail/i); assert.match(remark(pullHead(base, [1.4, 1.9]), "head"), /neck/); assert.match(remark(moreLegs(base), "legs"), /Six legs/);
  let r = base; for (let i = 0; i < HATS.length; i++) { r = nextHat(r); assert.notEqual(remark(r, "hat"), "What a hat."); assert.ok(remark(nextCoat(r), "coat")); }
});
