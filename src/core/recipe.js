// Reads what a chatbot wrote and turns it into a clean creature, or a list of things to fix.
export class RecipeError extends Error { constructor(problems) { super(problems.join("\n")); this.problems = problems; } }
const COLOR = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
export const PATTERNS = ["plain", "spots", "stripes"];
export const EARS = ["none", "round", "pointy", "long"];
export const MOUTHS = ["smile", "beak", "teeth", "trunk"];
export const FEET = ["none", "shoes", "hooves", "paws", "flippers"];
export const GROUNDS = ["grass", "sand", "ice", "moon"];
export const MOMENTS = ["meet", "first_try", "learning", "walks"];

// Every whole { ... } in the text, newest first: a copied chat starts with the request, and the example in it is not the answer.
// Small ones are left out, because an AI may quote a piece of its recipe afterwards. An object that never ends means the answer was cut off.
function objects(text) {
  const all = []; let start = -1, depth = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; continue; }
    if (depth && c === '"') quoted = true;
    else if (c === "{") { if (depth || /^\{\s*["\u201c\u201d]/.test(text.slice(i, i + 80))) { if (!depth++) start = i; } }
    else if (c === "}" && depth && !--depth) all.push(text.slice(start, i + 1));
  }
  const keys = (t) => { try { return Object.keys(JSON.parse(t)); } catch { return []; } }, most = all.reduce((a, t) => (t.length > a.length ? t : a), ""), like = keys(most);
  return { whole: all.filter((t) => t.length > most.length * 0.3 || keys(t).filter((k) => like.includes(k)).length > 2).reverse(), cut: depth > 0 && all.length > 0 && text.length - start > 40 };
}
function readJson(input) {
  if (input && typeof input === "object") return input;
  const text = String(input ?? "");
  if (text.length > 200000) throw new RecipeError(["That is far too long to be a creature."]);
  const { whole, cut } = objects(text), tries = [text, ...(cut ? [] : [...whole, ...[...text.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)].map((m) => m[1]).reverse(), text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)])];
  for (const t of tries) for (const fix of [(x) => x, (x) => x.replace(/[\u201c\u201d]/g, '"').replace(/,(\s*[}\]])/g, "$1")]) {
    try { const v = JSON.parse(fix(t.trim())); if (v && typeof v === "object") return v; } catch { /* try the next one */ }
  }
  throw new RecipeError([text.includes("{") ? "The answer is cut off or has a typing mistake in it. Ask your AI to send the whole recipe again as one JSON code block." : "There is no creature in this text. Copy your AI's whole answer, with the part between { and }."]);
}
const text = (v, max) => (typeof v === "string" || typeof v === "number" ? String(v).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").trim().slice(0, max) : "");
const emoji = (v) => { const t = text(v, 40); return /^[\w\s]*$/.test(t) ? "" : [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(t)][0]?.segment ?? ""; };

export function parseRecipe(input) {
  const raw = readJson(input), problems = [], obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);
  const num = (o, key, where, min, max, usual) => { if (o[key] === undefined || o[key] === null) return usual; const v = Number(o[key]); if (!Number.isFinite(v) || typeof o[key] === "object") { problems.push(`${where}: "${key}" should be a number from ${min} to ${max}.`); return usual; } return Math.round(Math.min(max, Math.max(min, v)) * 1000) / 1000; };
  const color = (o, key, where, usual) => { if (o[key] === undefined) return usual; if (COLOR(o[key])) return o[key].toLowerCase(); problems.push(`${where}: "${key}" should look like "#e09f3e".`); return usual; };
  const one = (o, key, where, list, usual) => { if (o[key] === undefined || o[key] === null) return usual; const v = text(o[key], 20).toLowerCase(); if (list.includes(v)) return v; problems.push(`${where}: "${key}" should be one of: ${list.join(", ")}.`); return usual; };
  const limb = (o, where, max, usual) => ({ length: num(o, "length", where, 0.15, max, usual), joints: Math.round(num(o, "joints", where, 1, 4, 2)), thick: num(o, "thick", where, 0.06, 0.6, 0.18) });
  const b = obj(raw.body);
  if (!b) throw new RecipeError(['The recipe needs a "body", for example "body": { "length": 1.5, "height": 0.6, "color": "#e09f3e" }.']);
  const base = color(b, "color", "body", "#e09f3e"), body = { length: num(b, "length", "body", 0.4, 4, 1.4), height: num(b, "height", "body", 0.2, 2, 0.6), color: base, pattern: one(b, "pattern", "body", PATTERNS, "plain"), pattern_color: color(b, "pattern_color", "body", "#ffffff") };
  const recipe = { name: text(raw.name, 40) || "Something unnamed", species: text(raw.species, 60), ground: one(raw, "ground", "The recipe", GROUNDS, "grass"), body, legs: [], arms: [] };
  const many = (key, most) => { const l = raw[key] === undefined || raw[key] === null ? [] : raw[key]; if (!Array.isArray(l)) { problems.push(`"${key}" should be a list.`); return []; } if (l.length > most) problems.push(`"${key}" can hold at most ${most}. A leg with "pair": true already counts for two.`); return l.slice(0, most); };
  many("legs", 4).forEach((l, i) => { const o = obj(l), w = `Leg ${i + 1}`; if (!o) { problems.push(`${w} should look like { "at": 0.1, "length": 0.9 }.`); return; } recipe.legs.push({ at: num(o, "at", w, 0, 1, 0.5), ...limb(o, w, 2.5, 0.8), pair: o.pair !== false, color: color(o, "color", w, base), feet: one(o, "feet", w, FEET, "paws"), feet_color: color(o, "feet_color", w, "#3a2a22") }); if (recipe.legs.at(-1).joints > 3) recipe.legs.at(-1).joints = 3; });
  many("arms", 3).forEach((l, i) => { const o = obj(l), w = `Arm ${i + 1}`; if (!o) { problems.push(`${w} should look like { "at": 0.8, "length": 0.8 }.`); return; } recipe.arms.push({ at: num(o, "at", w, 0, 1, 0.8), ...limb(o, w, 2, 0.8), color: color(o, "color", w, base), holds: emoji(o.holds) }); });
  const tail = obj(raw.tail), neck = obj(raw.neck), h = obj(raw.head) ?? {};
  recipe.tail = tail ? { ...limb(tail, "tail", 3, 0.8), color: color(tail, "color", "tail", base) } : null;
  recipe.neck = neck ? { ...limb(neck, "neck", 2.5, 0.8), angle: num(neck, "angle", "neck", 0, 110, 60), color: color(neck, "color", "neck", base) } : null;
  if (recipe.neck && recipe.neck.joints > 3) recipe.neck.joints = 3;
  recipe.head = { size: num(h, "size", "head", 0.25, 1.5, 0.55), color: color(h, "color", "head", base), eyes: Math.round(num(h, "eyes", "head", 1, 4, 2)), ears: one(h, "ears", "head", EARS, "none"), mouth: one(h, "mouth", "head", MOUTHS, "smile"), hat: emoji(h.hat) };
  recipe.rider = emoji(raw.rider);
  const n = obj(raw.narrator) ?? {}; recipe.narrator = {};
  for (const m of MOMENTS) { const line = text(n[m], 160); if (line) recipe.narrator[m] = line; }
  if (!recipe.legs.length && !recipe.tail && !recipe.arms.length) problems.push("It has no legs, arms or tail, so it has nothing to push with. Give it at least one.");
  if (problems.length) throw new RecipeError(problems);
  return recipe;
}
