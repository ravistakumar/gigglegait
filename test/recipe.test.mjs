import test from "node:test";
import assert from "node:assert/strict";
import { parseRecipe, RecipeError, PATTERNS, EARS, MOUTHS, FEET, GROUNDS } from "../src/core/recipe.js";
import { chatPrompt, changePrompt, fixPrompt, GUIDE, EXAMPLE } from "../src/core/prompt.js";

const base = { body: { length: 1 }, legs: [{ at: 0.5 }] }, problems = (r) => { try { parseRecipe(r); return ""; } catch (e) { assert.ok(e instanceof RecipeError, e.stack); return e.problems.join("\n"); } };
test("reads a chatbot's whole answer, with talk, fences, curly quotes and trailing commas", () => {
  for (const t of [`Sure!\n\`\`\`json\n${EXAMPLE}\n\`\`\`\nEnjoy {him}!`, `Here: ${EXAMPLE} Enjoy`, EXAMPLE.replace(/"/g, (_, i) => (i % 2 ? "\u201c" : "\u201d")), EXAMPLE.replace(/\n\}$/, ",\n}")]) assert.equal(parseRecipe(t).name, "Gerald");
});
test("a cut-off answer and a plain text are told apart", () => { assert.match(problems(EXAMPLE.slice(0, 300)), /cut off/); assert.match(problems("I can't do that"), /no creature/); });
test("numbers are kept inside the limits, and words must be known", () => {
  const r = parseRecipe({ ...base, body: { length: 900, height: -1 }, legs: [{ at: 7, length: 99, joints: 9 }] });
  assert.deepEqual([r.body.length, r.body.height, r.legs[0].at, r.legs[0].length, r.legs[0].joints], [4, 0.2, 1, 2.5, 3]);
  for (const [x, m] of [[{ ...base, ground: "lava" }, /grass, sand, ice, moon/], [{ ...base, body: { color: "red" } }, /body: "color" should look like/], [{ ...base, body: { length: "long" } }, /number from 0.4 to 4/], [{ ...base, legs: Array(6).fill({}) }, /at most 4/], [{ ...base, legs: "four" }, /should be a list/], [{ body: {} }, /nothing to push with/], [{ name: "x" }, /needs a "body"/], [{ ...base, legs: [5] }, /Leg 1 should look like/]]) assert.match(problems(x), m);
});
test("strange input never crashes", () => { for (const x of [null, 5, [], "", "{}", { body: 5 }, { body: [] }, { ...base, head: 5, tail: [], neck: "x", narrator: 7, rider: {} }, { ...base, legs: [null, {}] }, { ...base, body: { length: {} } }, { ...base, head: { ears: "constructor" } }]) problems(x); });
test("the guide names every choice, and the prompts carry what they should", () => {
  for (const w of [...PATTERNS, ...EARS, ...MOUTHS, ...FEET, ...GROUNDS]) assert.ok(GUIDE.includes(w), w);
  assert.match(chatPrompt("my dog Biscuit"), /Biscuit/); assert.match(changePrompt("", parseRecipe(EXAMPLE)), /Gerald/); assert.match(fixPrompt(["It fell"], "{broken"), /It fell[^]*\{broken/);
});
