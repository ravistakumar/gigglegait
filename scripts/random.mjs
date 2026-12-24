// Lets random bodies learn, and counts how many can walk. This is where the number in the README comes from.
import { parseRecipe } from "../src/core/recipe.js";
import { learnNow, dice } from "../src/core/learn.js";
import { judge } from "../src/core/report.js";

const { u } = dice(2026), pick = (a, b) => a + (b - a) * u(), count = Number(process.argv[2] ?? 100), far = [];
for (let k = 0; k < count; k++) {
  const legs = Math.floor(u() * 4), limb = () => ({ at: u(), length: pick(0.2, 2), joints: 1 + Math.floor(u() * 3), thick: pick(0.08, 0.4) });
  const recipe = parseRecipe({ name: `Creature ${k + 1}`, body: { length: pick(0.4, 3), height: pick(0.2, 1.6) }, legs: Array.from({ length: legs }, () => ({ ...limb(), pair: u() < 0.8 })), arms: u() < 0.3 ? [limb()] : [], tail: !legs || u() < 0.5 ? limb() : null, neck: u() < 0.4 ? { ...limb(), angle: pick(0, 100) } : null, head: { size: pick(0.3, 1.2) }, ground: ["grass", "sand", "ice", "moon"][Math.floor(u() * 4)] });
  far.push(judge(recipe, learnNow(recipe)));
}
far.sort((a, b) => a.meters - b.meters);
console.log(`${far.filter((r) => r.works).length} of ${count} random creatures learned to walk. Middle one: ${far[count >> 1].meters} m, best: ${far.at(-1).meters} m, worst: ${far[0].meters} m.`);
const names = {}; for (const r of far) names[r.gait] = (names[r.gait] ?? 0) + 1; console.log(names);
