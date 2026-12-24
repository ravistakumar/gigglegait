// Turns a recipe into a body, and a list of habits (plain numbers) into movement.
import { bone, joint, step, sin, cos, STEP } from "./physics.js";

export const GROUND = { grass: { grip: 1, gravity: 9.8 }, sand: { grip: 0.7, gravity: 9.8 }, ice: { grip: 0.12, gravity: 9.8 }, moon: { grip: 0.9, gravity: 1.9 } };
export const TRIAL = 10; // seconds
const D = Math.PI / 180;

export function build(recipe) {
  const bones = [], joints = [], limbs = [], knobs = [], b = recipe.body, half = b.length / 2, r = b.height / 2;
  const torso = bone(0, 0, 0, Math.max(0.02, half - r), r, 0.7); torso.role = "body"; bones.push(torso);
  const knob = (name, min, max, like) => knobs.push({ name, min, max, like }) - 1;
  const pace = knob("pace", 0.5, 2.1, 1.3);
  // A limb is a chain of bones. "at" is a place along the body, 0 at the tail end and 1 at the head end.
  const limb = (role, part, { at, up, angle, bend, side = 0, share = null, reach }) => {
    const n = part.joints, len = part.length / n, spot = (at * 2 - 1) * half * 0.86, chain = []; let from = torso, x = spot, y = up * r * 0.55, a = angle;
    const link = { role, side, part, bones: chain, knobs: [] };
    for (let i = 0; i < n; i++) {
      const thick = part.thick / 2 * (1 - 0.3 * (i / n)), k = bone(x + cos(a) * len / 2, y + sin(a) * len / 2, a, len / 2, thick, role === "leg" ? 1 : 0.5); k.role = role; k.last = i === n - 1;
      const j = i ? joint(from, k, 1, -1) : joint(torso, k, spot / torso.h, -1, { up: up * r * 0.55 }); if (!i) j.lx = spot;
      j.rest = a - from.a; j.min = -(i ? 1.7 : reach); j.max = i ? 1.7 : reach; if (role === "leg" && i) { j[i % 2 ? "min" : "max"] = 0; }
      j.knobs = share ? share[i] : { swing: knob("swing", 0, i ? 1 : 1.1, 0.4), when: knob("when", 0, 1, 0.5), lean: knob("lean", -0.8, 0.8, 0), feel: i || role !== "leg" ? -1 : knob("feel", -1.5, 1.5, 0) };
      j.shift = -1; link.knobs.push(j.knobs); joints.push(j); bones.push(k); chain.push(k);
      x += cos(a) * len; y += sin(a) * len; a += bend; from = k;
    }
    limbs.push(link); return link;
  };
  for (const l of recipe.legs) {
    const near = limb("leg", l, { at: l.at, up: -1, angle: -90 * D - 0.12, bend: l.joints > 1 ? 0.24 : 0, reach: 1.1 });
    if (l.pair) { const shift = knob("shift", 0, 1, 0.5), far = limb("leg", l, { at: l.at, up: -1, angle: -90 * D - 0.12, bend: l.joints > 1 ? 0.24 : 0, reach: 1.1, side: 1, share: near.knobs }); for (const k of far.bones) joints.find((j) => j.q === k).shift = shift; }
  }
  for (const l of recipe.arms) limb("arm", l, { at: l.at, up: 0.4, angle: 5 * D, bend: 0.35, reach: 1.4 });
  if (recipe.tail) limb("tail", recipe.tail, { at: 0, up: 0.3, angle: 155 * D, bend: -0.2, reach: 0.9 });
  const h = recipe.head; let hold = torso, hx = half * 0.86, hy = r * 0.5, grip = null;
  if (recipe.neck) { const n = limb("neck", recipe.neck, { at: 1, up: 0.5, angle: recipe.neck.angle * D, bend: 0, reach: 0.5 }).bones.at(-1); hold = n; hx = n.x + cos(n.a) * n.h; hy = n.y + sin(n.a) * n.h; grip = 1; }
  const s = h.size / 2, head = bone(hx + (grip ? s * 0.35 : s * 0.8), hy + s * 0.6, 0, s * 0.35, s * 0.8, 0.35); head.role = "head"; bones.push(head);
  const j = joint(hold, head, 1, 0); const dx = hx - hold.x, dy = hy - hold.y; j.lx = dx * hold.c + dy * hold.s; j.ly = -dx * hold.s + dy * hold.c; j.mx = hx - head.x; j.my = hy - head.y; j.rest = -hold.a; j.min = -0.5; j.max = 0.5; j.knobs = null; joints.push(j);
  // Muscles are as strong as the body is heavy, so big and small creatures have the same chance.
  const g = GROUND[recipe.ground] ?? GROUND.grass, weight = bones.reduce((a, k) => a + k.m, 0) * 9.8, tall = Math.max(0.3, ...recipe.legs.map((l) => l.length));
  for (const k of joints) k.strength = weight * (k.q.role === "leg" ? tall * 0.34 : k.q.role === "head" ? 0.25 : 0.3 * (k.q.h * 2 + 0.3));
  const low = Math.min(...bones.flatMap((k) => [k.y - k.s * k.h - k.r, k.y + k.s * k.h - k.r]));
  for (const k of bones) k.y -= low;
  return { recipe, bones, joints, limbs, torso, head, knobs, pace, time: 0, ...g };
}

// habits: one number from 0 to 1 for every knob.
export function move(c, habits) {
  const v = (i) => c.knobs[i].min + habits[i] * (c.knobs[i].max - c.knobs[i].min), start = Math.min(1, c.time * 2), beat = c.time * v(c.pace);
  for (const j of c.joints) if (j.knobs) {
    const k = j.knobs; let when = v(k.when); if (j.shift >= 0) when += v(j.shift);
    j.target = start * (v(k.lean) + v(k.swing) * sin(6.283185307179586 * (beat + when)) + (k.feel < 0 ? 0 : v(k.feel) * c.torso.a));
  }
  step(c);
}
const down = (b) => b.touch[0] > 0 || b.touch[1] > 0;
// Watches a creature for one trial and says how it went.
export function watch(c) { return { x0: c.torso.x, far: 0, belly: 0, face: 0, air: 0, feet: 0, steps: 0, turned: 0, fell: 0 }; }
export function note(c, w) {
  w.steps++; const belly = down(c.torso), face = down(c.head); let feet = 0; for (const b of c.bones) if (b.role === "leg" && down(b)) feet++;
  if (belly) w.belly++; if (face) w.face++; if (feet) w.feet++; if (!belly && !face && !feet && !c.bones.some(down)) w.air++;
  if (!w.fell && (belly || face)) w.fell = c.time;
  w.far = c.torso.x - w.x0; w.turned = c.torso.a;
}
export function trial(recipe, habits, seconds = TRIAL) {
  const c = build(recipe), w = watch(c), n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) { move(c, habits); note(c, w); if (i === 240 && w.far < -1) break; }
  return w;
}
export const score = (w) => { const s = 1 - Math.max(w.belly, w.face) / w.steps, spin = Math.min(1, Math.abs(w.turned) / 6.3); return w.far * (w.far > 0 ? (0.35 + 0.65 * s) * (1 - 0.4 * spin) : 1); };
