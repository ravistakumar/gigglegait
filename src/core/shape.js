// Changing a creature by hand, and making up a new one, without any AI.
import { parseRecipe } from "./recipe.js";
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), copy = (r) => JSON.parse(JSON.stringify(r)), D = Math.PI / 180;
export const HATS = ["🎩", "👑", "🎀", "🍄", "🌵", "🥐", "🧢", "🌻", "🍕", ""];
export const COATS = [["#f2b632", "#a65a1c", "spots"], ["#ff7d5c", "#ffd9c2", "stripes"], ["#7cc6e8", "#2b5f8a", "spots"], ["#b48be0", "#f6e27f", "stripes"], ["#8fd06a", "#2f6b3a", "spots"], ["#f59ac0", "#ffffff", "plain"], ["#f7f3e8", "#23202a", "stripes"]];

// Where the neck begins and the tail ends, in metres from the middle of the body.
const front = (r) => [(r.body.length / 2) * 0.86, r.body.height * 0.25], back = (r) => [-(r.body.length / 2) * 0.86, r.body.height * 0.08];

// Pulls the head to a place. A short pull gives no neck at all.
export function pullHead(recipe, [x, y]) {
  const r = copy(recipe), f = front(r), dx = x - f[0], dy = y - f[1], far = Math.hypot(dx, dy) - r.head.size * 0.4;
  if (far < 0.2) { r.neck = null; return parseRecipe(r); }
  r.neck = { joints: 2, thick: 0.2, color: r.body.color, ...r.neck, length: clamp(far, 0.2, 2.5), angle: clamp(Math.atan2(dy, dx) / D, 0, 110) }; return parseRecipe(r);
}
export function pullTail(recipe, [x, y]) {
  const r = copy(recipe), b = back(r); r.tail = { joints: 2, thick: 0.12, color: r.body.color, ...r.tail, length: clamp(Math.hypot(x - b[0], y - b[1]), 0.15, 3) }; return parseRecipe(r);
}
// Lifting the body makes every leg longer. Pulling it sideways makes it longer.
export function pullBody(recipe, up, out) {
  const r = copy(recipe), tall = Math.max(0, ...r.legs.map((l) => l.length)), k = tall ? clamp(tall + up, 0.2, 2.5) / tall : 1;
  for (const l of r.legs) l.length = clamp(l.length * k, 0.15, 2.5); r.body.length = clamp(r.body.length + out, 0.4, 4); return parseRecipe(r);
}
const next = (list, at) => list[(at + 1) % list.length];
export function nextHat(recipe) { const r = copy(recipe); r.head.hat = next(HATS, HATS.indexOf(r.head.hat)); return parseRecipe(r); }
export function nextCoat(recipe) {
  const r = copy(recipe), old = r.body.color, [color, pattern_color, pattern] = next(COATS, COATS.findIndex((c) => c[0] === old && c[2] === r.body.pattern));
  for (const part of [r.head, r.neck, r.tail, ...r.legs, ...r.arms]) if (part?.color === old) part.color = color; Object.assign(r.body, { color, pattern_color, pattern }); return parseRecipe(r);
}
// One pair of legs, then two, three, four, and back to one.
export function moreLegs(recipe) {
  const r = copy(recipe), n = (r.legs.length % 4) + 1, like = r.legs[0] ?? { length: 0.8, joints: 2, thick: 0.16, pair: true, feet: "shoes", color: r.body.color };
  r.legs = Array.from({ length: n }, (_, i) => ({ ...(r.legs[i] ?? like), pair: true, at: n === 1 ? 0.5 : 0.08 + (0.84 * i) / (n - 1) })); return parseRecipe(r);
}

const NAMES = ["Brenda", "Sir Wobble", "Pudding", "Kevin", "Doris", "Captain Knees", "Biscuit", "Olga", "Tiny Steve", "Mildred", "Professor Leg", "Waffles", "Gus", "Lady Plod", "Turnip", "Boris"];
const KINDS = ["the long-legged sofa", "the garden-variety wobbler", "the lesser spotted trouble", "the great northern noodle", "the common hallway strider", "the pocket mammoth", "the two-minute egg beast", "the short-sighted stomper", "the Tuesday goat", "the very late pigeon"];
const SAYS = [
  ["It arrived in a box marked 'do not open'.", "It has a plan. The plan is falling over.", "It is taking notes. The notes are mostly crossed out.", "Look at that. The neighbours have come out to watch."],
  ["It has never needed to go anywhere. Until now.", "One foot. Then the other foot. Then the floor.", "It asked a chair for advice. The chair stood still.", "It walks like nobody else, and nobody else would want to."],
  ["Scientists have one question. The question is why.", "That was not walking. That was an argument with the ground.", "Slowly, the ground begins to lose.", "Science has no name for this. It has already left."],
];
// Makes up a creature from a number. The same number always gives the same one.
export function surprise(seed) {
  let x = (Math.abs(Math.round(seed)) * 7919 + 17) % 2147483647 || 1; const u = () => (x = (x * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) u();
  const pick = (l) => l[Math.floor(u() * l.length)], size = (a, b) => a + (b - a) * u(), [color, pattern_color, pattern] = pick(COATS), n = pick([1, 2, 2, 2, 3, 4]), long = size(0.5, 1.7), feet = pick(["shoes", "hooves", "paws", "flippers"]), feet_color = pick(["#2b2b33", "#d94f3d", "#3a6ea5"]), says = pick(SAYS);
  return parseRecipe({
    name: pick(NAMES), species: pick(KINDS), ground: pick(["grass", "grass", "sand", "moon"]), body: { length: size(0.9, 2.4), height: size(0.45, 0.95), color, pattern, pattern_color },
    legs: Array.from({ length: n }, (_, i) => ({ at: n === 1 ? 0.5 : 0.08 + (0.84 * i) / (n - 1), length: long, joints: 2, thick: size(0.12, 0.24), feet, feet_color })),
    neck: u() < 0.6 ? { length: size(0.4, 1.7), joints: 2, thick: size(0.16, 0.3), angle: size(40, 90) } : null, tail: u() < 0.7 ? { length: size(0.4, 1.4), joints: 2, thick: size(0.08, 0.2) } : null,
    head: { size: size(0.5, 0.9), ears: pick(["none", "round", "pointy", "long"]), eyes: pick([1, 2, 2, 2, 3]), mouth: pick(["smile", "beak", "teeth", "trunk"]), hat: pick(HATS) },
    narrator: { meet: says[0], first_try: says[1], learning: says[2], walks: says[3] },
  });
}
// What a proud owner would say about the part that was just changed.
const m = (v) => `${v.toFixed(1)} m`, HAT_SAYS = { "🎩": "Now it has a job interview.", "👑": "It would like to be called Your Majesty.", "🎀": "Very smart. Very smart indeed.", "🍄": "Nobody told it that this is a mushroom.", "🌵": "Do not hug it.", "🥐": "Breakfast has never been this tall.", "🧢": "It is on holiday now.", "🌻": "Bees have started to follow it.", "🍕": "It is saving that for later.", "": "No hat. It feels the wind." };
const COAT_SAYS = ["It got dressed in the dark.", "That colour was on sale.", "It has never looked faster.", "The neighbours will talk."];
export function remark(r, part = "") {
  const tall = Math.max(0, ...r.legs.map((l) => l.length)), neck = r.neck?.length ?? 0, tail = r.tail?.length ?? 0, long = r.body.length;
  if (part === "hat") return HAT_SAYS[r.head.hat] ?? "What a hat.";
  if (part === "coat") return COAT_SAYS[Math.max(0, COATS.findIndex((c) => c[0] === r.body.color)) % COAT_SAYS.length];
  if (part === "legs") return ["Two legs. The classic.", "Four legs. One for each corner.", "Six legs. Shoes are getting expensive.", "Eight legs. That is a lot of shoes."][r.legs.length - 1] ?? "No legs. Bold.";
  if (part === "head") return neck > 1.9 ? `A neck of ${m(neck)}. It can see tomorrow.` : neck > 0.9 ? `A neck of ${m(neck)}. Scarves are now a problem.` : neck ? "A short neck. Fewer things can go wrong." : "No neck at all. It turns around to look around.";
  if (part === "tail") return tail > 2 ? `A tail of ${m(tail)}. The tail arrives later.` : tail > 1 ? `A tail of ${m(tail)}. Vases are not safe.` : "A small tail, for small opinions.";
  if (part === "body") return long > 2.8 ? `${m(long)} long. It needs two parking spaces.` : tall > 1.9 ? `Legs of ${m(tall)}. It has never met its own feet.` : tall && tall < 0.4 ? "Very short legs. The ground is right there." : long < 0.7 ? "Compact. It fits in a lift." : tall > 1.2 ? `Legs of ${m(tall)}. Stairs hold no fear.` : `${m(long)} long, on ${m(tall)} legs. Very sensible. This will not help.`;
  return "Lovely. Now teach it to walk.";
}
