// Says what a creature learned, in words. Everything here is measured, nothing is made up.
import { trial, TRIAL } from "./creature.js";

export const GOOD = 2; // metres in one trial. Less than this doesn't count as walking.
export function gait(w, recipe) {
  const p = (k) => w[k] / w.steps, turns = Math.abs(w.turned) / 6.283;
  if (turns > 1.5) return "the endless somersault";
  if (p("belly") > 0.4) return "the belly scoot";
  if (p("face") > 0.25) return "the face plough";
  if (turns > 0.7) return "the one-time tumble";
  if (p("belly") > 0.12) return "the flop and go";
  if (p("face") > 0.08) return "the nod walk";
  if (recipe.ground === "moon" && p("air") > 0.45) return "the moon bounce";
  if (!recipe.legs.length) return p("air") > 0.25 ? "the inchworm hop" : "the slither";
  const feet = recipe.legs.reduce((a, l) => a + (l.pair ? 2 : 1), 0);
  if (p("air") > 0.45) return feet === 1 ? "the grand hop" : feet === 2 ? "the leaping run" : "the flying gallop";
  if (p("air") > 0.18) return feet === 1 ? "the pogo" : feet === 2 ? "the skip" : "the bouncy trot";
  return Math.abs(w.far) / TRIAL < 0.6 ? "the shuffle" : feet === 1 ? "the solo hop" : feet === 2 ? "the strut" : "the stroll";
}
export function judge(recipe, best) {
  const w = trial(recipe, best.habits), works = w.far >= GOOD, problems = []; // walk it once more, so the number is one anybody can repeat
  if (!works) {
    problems.push(`After ${best.tries ?? best.at} tries, ${recipe.name} still gets only ${Math.max(0, w.far).toFixed(1)} metres in ${TRIAL} seconds.`);
    if (!recipe.legs.length && !recipe.tail) problems.push("It has no legs and no tail to push with. Give it some.");
    else if (w.belly / w.steps > 0.5) problems.push("Its body drags over the ground most of the time. Give it longer legs, or put them nearer to the ends of the body.");
    else if (w.fell && w.fell < 4) problems.push(`Even its best try falls over after ${w.fell.toFixed(1)} seconds. Shorten the neck, make the head smaller, or spread the legs further apart.`);
    if (recipe.ground === "ice") problems.push("Ice is hard to push against. Try grass.");
    if (problems.length === 1) problems.push("It hardly finds anything to push with. Longer legs, one more leg, or a longer tail would help.");
  }
  return { name: recipe.name, works, meters: Math.round(w.far * 10) / 10, seconds: TRIAL, gait: gait(w, recipe), problems };
}
