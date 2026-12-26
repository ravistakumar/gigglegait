import { parseRecipe, RecipeError } from "../core/recipe.js";
import { build, move, watch, note, TRIAL } from "../core/creature.js";
import { STEP } from "../core/physics.js";
import { learn } from "../core/learn.js";
import { judge, GOOD } from "../core/report.js";
import { chatPrompt, changePrompt, fixPrompt } from "../core/prompt.js";
import { surprise, remark, pullHead, pullTail, pullBody, nextHat, nextCoat, moreLegs } from "../core/shape.js";
import { landscape, creature, handles, skyline, subtitle, board, brand, LAND } from "./scene.js";
import { listen, wake, mute, isMuted, tape, tune, cheer, boing, pop } from "./sound.js";
import { copyNow, send, shelfOf, chatTrip } from "./trip.js";
import { EXAMPLES } from "./examples.js";

const $ = (id) => document.getElementById(id), stage = $("stage"), pen = stage.getContext("2d"), online = location.protocol.startsWith("http");
let current = null, rival = null, walked = null, show = null, film = null, problems = [], failed = null, link = "";

function toast(message) { $("toast").textContent = message; $("toast").classList.add("on"); clearTimeout(toast.timer); toast.timer = setTimeout(() => $("toast").classList.remove("on"), 3200); }
const copy = async (value, done) => toast((await copyNow(value)) ? done : "Your browser didn't allow copying."), kept = shelfOf("gigglegait");
function trouble(title, list, { fixable = true } = {}) { const again = /^That isn/.test(title); if (again) list = ["This looks like ordinary chat. If your AI asked you something, answer it there first. Then copy its whole answer and paste it here. If it only chatted, send my request again."]; $("fix").textContent = again ? "Copy my request again" : "Copy a fix request for my AI"; $("fix").dataset.again = again ? "1" : "";
  problems = list; $("fix").hidden = !fixable; $("trouble").hidden = !list.length; $("trouble").querySelector("h3").textContent = title;
  $("trouble").querySelector("ul").replaceChildren(...list.map((p) => Object.assign(document.createElement("li"), { textContent: p })));
}

// A pet is a recipe and everything it has learned: { recipe, best, samples, count, done, report }.
const TRIES = 1600, STAGES = [14, 160, 640, TRIES];
function adopt(recipe, habits = null) {
  const pet = { recipe, first: null, samples: [], bests: [], count: 0, best: null, done: false, report: null, work: null };
  if (habits) { pet.best = { habits, at: TRIES, tries: TRIES }; pet.done = true; pet.known = true; pet.report = judge(recipe, pet.best); pet.count = TRIES; } else pet.work = learn(recipe, { tries: TRIES });
  return pet;
}
// Learns for a few milliseconds at a time, so the picture never stutters.
function study(pet, ms) {
  if (!pet.work) return; const until = performance.now() + ms;
  do {
    const { done, value: e } = pet.work.next();
    if (done) { pet.best = { ...e, tries: TRIES }; pet.done = true; pet.work = null; pet.report = judge(pet.recipe, pet.best); if (pet === current) learned(); return; }
    if (e.count <= 12 && (!pet.first || e.score < pet.first.score)) pet.first = { habits: e.habits, score: e.score, count: e.count }; pet.count = e.count; pet.best = { habits: e.best.habits, far: e.best.far }; if (e.better) pet.bests.push({ count: e.count, habits: e.habits, far: e.far }); if (e.count % 9 === 0) pet.samples.push(e.habits);
  } while (performance.now() < until);
}
function learned() {
  $("share").hidden = online && !current.report.works; makeLink();
}

// THE SHOW. meet → first → crowd → final → done
const actor = (pet, habits, back = 0) => { const c = build(pet.recipe); for (const b of c.bones) b.x -= back; return { c, habits, w: watch(c), heard: new Map(), back }; };
function begin(pet, part = "meet", others = null) { document.body.classList.toggle("moon", current.recipe.ground === "moon"); document.body.classList.remove("won"); const s = { pet, rival: others, part: "", t: 0, ahead: 0, actors: [], cam: null, round: 0 }; enter(s, part); return s; }
function enter(s, part) {
  s.part = part; s.t = 0; s.ahead = 0; const p = s.pet;
  if (part === "meet") s.actors = [actor(p, null)];
  if (part === "first") s.actors = [actor(p, p.first.habits)];
  if (part === "crowd") crowd(s);
  if (part === "final") { s.actors = [actor(p, p.best.habits)]; if (s.rival) s.actors.unshift(actor(s.rival, s.rival.best.habits)); s.cam = null; if (s === show) main("Start again", s.rival ? race : walk); }
  if (part === "done" && s === show) finish();
}
function crowd(s) { const l = s.pet.samples, from = Math.floor((STAGES[Math.min(2, s.round)] / 9)); s.actors = Array.from({ length: 7 }, (_, i) => actor(s.pet, l[(from + i) % l.length], (6 - i) * 0.35)); s.round++; s.actors.push(actor(s.pet, bestAt(s).habits)); }
// The practice is shown in three parts. The counter never runs ahead of what has really been tried.
const seen = (s) => { const i = Math.min(3, s.round); return Math.max(14, Math.min(s.pet.count, Math.round(STAGES[i - 1] + (STAGES[i] - STAGES[i - 1]) * Math.min(1, s.t / (times(s).crowd - 0.2))))); };
const bestAt = (s) => s.pet.bests.findLast((b) => b.count <= seen(s)) ?? s.pet.best;
const TIMES = { first: 4.2, crowd: 3.4, final: TRIAL }, FILM = { first: 3.6, crowd: 2.7, final: TRIAL }, times = (s) => (s.filmed ? FILM : TIMES);
function play(s, dt) {
  const clock = s.part === "final" ? s.actors.at(-1).c.time : 0, quick = s.filmed && clock > 3.5 && clock < 7.5; // a video hurries through the middle of the walk
  s.t += dt; s.ahead = quick ? s.ahead + dt * 5 : Math.min(0.1, s.ahead + dt);
  while (s.ahead >= STEP) {
    s.ahead -= STEP; if (s.part === "meet") continue;
    s.actors.forEach((a, i) => { const lead = i === s.actors.length - 1; if (s.part === "done") return; if (s.part === "final" && a.c.time >= TRIAL - 1e-9) return; move(a.c, a.habits); note(a.c, a.w); if (lead && !quick) listen(a.c, a.heard); });
  }
  const lead = s.actors.at(-1);
  if (s.part === "first" && s.t > times(s).first) enter(s, "crowd");
  else if (s.part === "crowd" && s.t > times(s).crowd) { if (s.round >= 3 && s.pet.done) enter(s, "final"); else enter(s, "crowd"); }
  else if (s.part === "final" && lead.c.time >= TRIAL - 1e-6) enter(s, "done");
}
function words(s, narrow) {
  const n = s.pet.recipe.narrator, r = s.pet.report, name = s.pet.recipe.name;
  if (s.part === "meet") return { say: held || s.pet.shaped && s.t < 5 ? remark(s.pet.recipe, s.pet.touched) : s.t > 3.5 && !s.filmed && !s.pet.known ? how(s.pet.recipe) : n.meet, big: name, small: s.pet.shared ? `A friend sent you this. Beat ${r.meters} m!` : s.pet.known ? s.pet.recipe.species : s.pet.before ? `New body. The old one walked ${s.pet.before} m` : `${s.pet.recipe.species && !narrow ? `${s.pet.recipe.species}, ` : ""}has never walked before` };
  if (s.part === "first") return { say: n.first_try, big: `Try ${s.pet.first.count}`, small: `${Math.max(0, s.actors[0].w.far).toFixed(1)} m` };
  if (s.part === "crowd") return { say: n.learning, big: `Try ${seen(s).toLocaleString("en")}`, small: `Best so far: ${Math.max(0, bestAt(s).far).toFixed(1)} m` };
  const a = s.actors.at(-1), far = a.w.far, line = r.works ? n.walks : "";
  if (s.part === "final") return { say: s.t > 0.8 && s.t < 6 ? line : "", big: `${Math.max(0, far).toFixed(1)} m`, small: s.rival ? `${s.rival.recipe.name === name ? "The old one" : s.rival.recipe.name}: ${Math.max(0, s.actors[0].w.far).toFixed(1)} m` : `${Math.min(TRIAL, a.c.time).toFixed(1)} of ${TRIAL} seconds` };
  if (s.rival) { const won = r.meters - s.rival.report.meters; return { say: "", big: won > 0 ? (name === s.rival.recipe.name ? "The new one wins" : `${name} wins`) : won < 0 ? (name === s.rival.recipe.name ? "The old one wins" : `${s.rival.recipe.name} wins`) : "A draw", small: `${r.meters} m against ${s.rival.report.meters} m` }; }
  return { say: s.filmed && s.t > 1.8 ? "Describe yours to any AI and watch it learn: gigglegait" : r.works ? (s.pet.before && !s.filmed && s.t > 3 && rival && rival !== s.pet ? "Race the old body?" : `${name} invented ${r.gait}.`) : `${name} needs a different body.`, big: `${r.meters} m`, small: `in ${TRIAL} seconds${gain(s.pet)}` };
}

const how = (r) => `Pull its ${r.tail ? "head, body or tail" : "head or body"}. Tap it for a new hat, coat or legs.`;
// The camera keeps the creature a little left of the middle.
const gain = (p) => { const d = Math.round((p.report.meters - (p.before ?? 0)) * 10) / 10; return !p.before || !p.report.works ? "" : d > 0 ? `, ${d} m further than before` : d < 0 ? `, ${-d} m less than before` : ", the same as before"; };
function camera(s, canvas, dpr, inset, dt) {
  const w = canvas.width, h = canvas.height, left = (inset.left ?? 0) * dpr, bottom = inset.bottom * dpr, b = s.pet.recipe.body, all = s.actors.flatMap((a) => a.c.bones), lead = s.actors.at(-1).c;
  const c0 = (s.size ??= (() => { const k = [build(s.pet.recipe), ...(s.rival ? [build(s.rival.recipe)] : [])].flatMap((c) => c.bones); return { tall: Math.max(...k.map((x) => x.y + x.r + x.h)) + s.pet.recipe.head.size, wide: Math.max(...k.map((x) => x.x)) - Math.min(...k.map((x) => x.x)) + 1 }; })());
  const gy = h - bottom, talk = s.pet.recipe.narrator, room = Math.max(h * 0.2, gy - (inset.sky ? (s.low ??= skyline(pen, { w, left, dpr, sky: true, top: inset.top * dpr }, [talk.meet, s.filmed || s.pet.known ? "" : how(s.pet.recipe), talk.first_try, talk.learning, talk.walks])) : (inset.top + 74) * dpr)), scale0 = Math.min(150 * dpr, room / (c0.tall * 1.18), (w - left) / (c0.wide * (s.part === "crowd" ? 2.1 : 1.75)));
  let x = lead.torso.x + (s.part === "meet" || s.part === "done" ? 0.15 : 0.35) * b.length, scale = scale0;
  // In a race everything from the last tail to the first nose stays in the picture, with a little air on both sides.
  let most = Infinity, span = null; if (s.rival && s.part !== "meet") { const ends = s.actors.map((a) => { const l = a.c.bones, air = (a.r ?? s.pet.recipe).head?.size ?? 0.3; return [Math.min(...l.map((q) => q.x - q.r - q.h)), Math.max(...l.map((q) => q.x + q.r + q.h)) + air * 0.6]; }), from = Math.min(...ends.map((e) => e[0])), to = Math.max(...ends.map((e) => e[1])); most = (w - left) * 0.9 / (to - from); scale = Math.max(scale0 * 0.2, Math.min(scale0, most)); x = (from + to) / 2; span = [from, to]; }
  if (!s.cam) s.cam = { x, scale }; const k = 1 - Math.exp(-dt * 6); s.cam.x += (x - s.cam.x) * k; s.cam.scale += (scale - s.cam.scale) * k * 0.6; if (s.cam.scale > most * 1.06) s.cam.scale = most * 1.06; if (span) { const half = (w - left) * 0.48 / s.cam.scale; s.cam.x = Math.min(span[0] + half, Math.max(span[1] - half, s.cam.x)); }
  const v = { w, h, dpr, left, gy, x: s.cam.x, scale: s.cam.scale, say: h - (inset.say ?? 30) * dpr, sky: inset.sky, brand: inset.brand, top: (inset.top ?? 0) * dpr, tall: c0.tall }, mid = left + (w - left) / 2;
  v.sx = (m) => mid + (m - v.x) * v.scale; v.sy = (m) => gy - m * v.scale; v.wx = (p) => (p - mid) / v.scale + v.x; return v;
}
const lane = (v, down) => { const gy = v.gy + down * v.dpr; return { ...v, gy, sy: (m) => gy - m * v.scale }; };
function paint(ctx, canvas, s, dpr, inset, dt, now) {
  const v = camera(s, canvas, dpr, inset, dt), t = words(s, inset.sky), r = s.pet.report; landscape(ctx, v, s.pet.recipe.ground, { start: s.part !== "meet", finish: s.part === "done" && r.works ? r.meters : null });
  s.actors.forEach((a, i) => { const lead = i === s.actors.length - 1, low = a.c.head.touch[0] > 0 || a.c.head.touch[1] > 0; if (low) a.ouch = a.c.time; creature(ctx, lane(v, !s.rival ? 0 : lead ? 24 : -14), a.c, { alpha: lead || s.rival ? 1 : 0.3, now: lead ? now : 0, mood: a.c.time - (a.ouch ?? -9) < 0.6 ? "fell" : "" }); });
  s.view = v; if (s === show && !film && canShape()) s.spots = handles(ctx, v, s.actors[0].c, held?.part, now); board(ctx, v, t.big, t.small); if (inset.brand) brand(ctx, v, "gigglegait"); subtitle(ctx, v, t.say);
}
let last = 0;
function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(stage.clientWidth * dpr), H = Math.round(stage.clientHeight * dpr), wide = innerWidth > 820;
  if (stage.width !== W || stage.height !== H) { stage.width = W; stage.height = H; if (show) show.cam = null; }
  if (show && !film) { play(show, dt); tune(show.part === "meet" ? "" : show.part); }
  if (show) paint(pen, stage, show, dpr, wide ? { left: 372, top: 20, bottom: 272, say: 192 } : { top: 36, bottom: 196, sky: true }, dt, now);
  if (film) film.tick(dt, now);
  if (current?.work && show && show.part !== "meet") study(current, film ? 3 : 8);
  requestAnimationFrame(tick);
}

// PULL AND TAP. The body can be changed by hand until the lessons begin.
let held = null;
const canShape = () => show?.part === "meet" && !current.known;
function reshape(recipe, touched) {
  const old = current, size = show.size; if (walked === old && !rival?.shared) rival = old; // the one that already walked is the one to beat
  current = adopt(recipe); current.shaped = true; current.touched = touched; current.before = old.before; link = ""; show.pet = current; show.actors = [actor(current, null)]; show.t = 0; if (held) show.size = size; else { show.size = show.low = null; }
  $("facts").textContent = `${recipe.name} is waiting for you to teach it.`; for (const b of $("shelf").children) b.setAttribute("aria-current", "false");
}
const spot = (e) => { const box = stage.getBoundingClientRect(), k = stage.width / box.width; return [(e.clientX - box.left) * k, (e.clientY - box.top) * k]; };
// What is under the finger? A handle first, then the nearest part of the body.
function grip([x, y]) {
  const v = show.view, c = show.actors[0].c, d = v.dpr; const near = Object.entries(show.spots ?? {}).map(([k, p]) => [k, Math.hypot(p[0] - x, p[1] - y)]).sort((a, b) => a[1] - b[1])[0]; if (near?.[1] < 26 * d) return near[0];
  let best = null, far = 16 * d; for (const b of c.bones) { const dx = x - v.sx(b.x), dy = v.sy(b.y) - y, along = Math.max(-b.h * v.scale, Math.min(b.h * v.scale, dx * b.c + dy * b.s)), gap = Math.hypot(dx - along * b.c, dy - along * b.s) - b.r * v.scale; if (gap < far) { far = gap; best = b.role; } }
  return best === "neck" ? "head" : best === "arm" ? "body" : best;
}
const place = ([x, y]) => { const v = show.view, t = show.actors[0].c.torso; return [v.wx(x) - t.x, (v.gy - y) / v.scale - t.y]; };
stage.addEventListener("touchstart", (e) => { if (canShape() && !film && show.view && grip(spot(e.touches[0]))) e.preventDefault(); }, { passive: false }); // pulling a creature must not scroll the page
stage.addEventListener("pointerdown", (e) => {
  if (!canShape() || film || held || !show.view || e.button) return; const at = spot(e), part = grip(at); if (!part) return; wake(); stage.setPointerCapture(e.pointerId);
  const c = show.actors[0].c, tail = c.limbs.find((l) => l.role === "tail")?.bones.at(-1), from = place(at), end = part === "head" ? [c.head.x - c.torso.x, c.head.y - c.torso.y] : tail ? [tail.x + tail.c * tail.h - c.torso.x, tail.y + tail.s * tail.h - c.torso.y] : from;
  held = { id: e.pointerId, part: part === "leg" ? "body" : part, tapped: part, at, from, off: [end[0] - from[0], end[1] - from[1]], recipe: current.recipe, moved: false, sang: 0 };
});
stage.addEventListener("pointermove", (e) => {
  if (!held) { if (e.pointerType === "mouse") stage.style.cursor = canShape() && show.view && !film && grip(spot(e)) ? "grab" : ""; return; } if (e.pointerId !== held.id || !canShape()) return;
  const p = spot(e), v = show.view; if (!held.moved && Math.hypot(p[0] - held.at[0], p[1] - held.at[1]) < 7 * v.dpr) return; held.moved = true; stage.style.cursor = "grabbing";
  const q = place(p), to = [q[0] + held.off[0], q[1] + held.off[1]];
  if (held.part === "head") reshape(pullHead(held.recipe, to), "head"); else if (held.part === "tail") reshape(pullTail(held.recipe, to), "tail");
  else reshape(pullBody(held.recipe, (held.at[1] - p[1]) / v.scale, ((p[0] - held.at[0]) / v.scale) * (held.from[0] < -0.2 * held.recipe.body.length ? -2 : 2)), "body");
  if (performance.now() - held.sang > 70) { held.sang = performance.now(); boing(Math.min(2, Math.hypot(p[0] - held.at[0], p[1] - held.at[1]) / (120 * v.dpr))); }
});
const release = (e) => {
  if (!held || e.pointerId !== held.id) return; const h = held; held = null; stage.style.cursor = ""; if (!canShape()) return;
  if (h.moved) { show.size = show.low = null; pop(); return; } if (e.type !== "pointerup") return;
  if (h.tapped !== "tail") { reshape(...(h.tapped === "head" ? [nextHat(current.recipe), "hat"] : h.tapped === "leg" ? [moreLegs(current.recipe), "legs"] : [nextCoat(current.recipe), "coat"])); pop(current.recipe.legs.length); }
};
stage.addEventListener("pointerup", release); stage.addEventListener("pointercancel", release);
// Back to the drawing board after a walk, and a made-up creature for people without an idea.
function redraw() { if (film) return; const p = current; if (p.shared) { current = adopt(p.recipe); link = ""; } else { current = adopt(p.recipe); if (p.report?.works) walked = p; if (walked && !rival?.shared) rival = walked; } if (p.report?.works) current.before = p.report.meters; show = begin(current); show.t = 9; $("shape").hidden = $("race").hidden = true; highlight(false); lesson(); }
function roll() { if (film) return; wake(); history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(surprise(Math.floor(Math.random() * 1e6)), { key: "dice" }); current.shaped = true; show.t = 9; pop(Math.floor(Math.random() * 5)); if (innerWidth <= 820) scrollTo({ top: 0, behavior: "smooth" }); }

const short = (name) => (name.length < (innerWidth > 820 ? 16 : innerWidth > 350 ? 11 : 9) ? name : "it"), lesson = () => main(`Teach ${short(current.recipe.name)} to walk`, teach);
function main(label, fn) { $("go").textContent = label; $("go").onclick = fn; }
function teach() { if (film) return; wake(); while (current.work && current.count < 12) study(current, 1); // the clumsiest of the first twelve is the one to watch
  held = null; $("shape").hidden = true; $("facts").textContent = `${current.recipe.name} is practising…`; show = begin(current, "first"); $("race").hidden = true; main("Skip to the walk", skip); }
function skip() { if (film) return; toast(current.done ? "" : "Still learning…"); if (!current.done) { while (current.work) study(current, 50); } $("toast").classList.remove("on"); walk(); }
function walk() { if (film) return; wake(); show = begin(current, "final"); $("race").hidden = true; main("Start again", walk); }
function race() { if (film) return; wake(); show = begin(current, "final", rival); $("race").hidden = true; main("Start again", race); }
const highlight = (on) => { $("share").classList.toggle("main", on && online); $("film").classList.toggle("main", on && !online); };
function finish() {
  highlight(true);
  const r = current.report; $("facts").textContent = r.works ? `${r.name}: ${r.meters} metres in ${r.seconds} seconds. It invented ${r.gait}.` : `${r.name} hasn't found a way to walk.`;
  if (!r.works) trouble("It can't get going", r.problems); else if (!current.shared) walked = current;
  cheer(show.rival ? current.report.meters >= show.rival.report.meters : current.report.works); main("Walk again", walk);
  $("shape").hidden = false; if (current.shaped && r.works) { kept.keep({ name: current.recipe.name, text: JSON.stringify(current.recipe), far: r.meters }); showMine("mine0"); }
  document.body.classList.toggle("won", r.works); $("race").hidden = !rival || rival === current; if (rival) $("race").textContent = show.rival ? (innerWidth > 820 ? "Race again" : "Rematch") : rival.recipe.name === current.recipe.name ? (innerWidth > 820 ? "Race the old one" : "Race") : `Race ${short(rival.recipe.name)}`;
}

function open(input, { key = null, shared = false } = {}) {
  let recipe, habits = null;
  try {
    let data = input; if (typeof input === "string" && shared) data = JSON.parse(input);
    if (shared && data?.recipe) { habits = Array.isArray(data.habits) ? data.habits.map(Number) : null; data = data.recipe; }
    recipe = parseRecipe(data); if (habits && (habits.length !== build(recipe).knobs.length || habits.some((h) => !(h >= 0 && h <= 1)))) habits = null;
  } catch (e) {
    if (!(e instanceof RecipeError)) console.error(e); failed = shared ? null : input;
    trouble(typeof input === "string" && !/\{\s*["\u201c\u201d]/.test(input) ? "That isn't a creature yet" : "Your AI slipped up. Send it this:", e instanceof RecipeError ? e.problems : ["gigglegait couldn't build this creature. Ask your AI for a simpler one."], { fixable: !shared }); return false;
  }
  if (walked && !rival?.shared && walked.recipe.name !== recipe.name) rival = walked; // race the last creature that walked, or the one a friend sent
  current = adopt(recipe, habits); $("share").hidden = false; highlight(false); held = null; $("shape").hidden = true; failed = null; link = ""; trouble("", []); $("race").hidden = true; show = begin(current);
  document.body.style.background = LAND[recipe.ground].ground; document.title = `${recipe.name}, a gigglegait creature`;
  stage.setAttribute("aria-label", `${recipe.name}${recipe.species ? `, ${recipe.species}` : ""}. ${Object.values(recipe.narrator).join(" ")}`);
  $("facts").textContent = `${recipe.name} is waiting for you to teach it.`; for (const b of $("shelf").children) b.setAttribute("aria-current", String(b.dataset.key === key));
  if (habits) { learned(); if (shared && online) { rival = current; current.shared = true; } main("Watch it walk", walk); } else lesson();
  return true;
}

const mode = () => document.querySelector("[name=mode]:checked").value, hints = { new: "My brother Tom, who is very tall and always late", change: "Give it one more leg and put it on the moon" };
document.querySelectorAll("[name=mode]").forEach((r) => (r.onchange = () => { $("wish").placeholder = hints[mode()]; })); $("wish").placeholder = hints.new;
const travel = chatTrip({ shelf: kept, say: toast, request: () => mode() === "change" && current ? changePrompt($("wish").value, current.recipe) : chatPrompt($("wish").value), answer: async (t) => { $("answer").value = t; await readAnswer(); if (!$("trouble").hidden) $("trouble").scrollIntoView({ block: "center" }); } });
$("fix").onclick = () => travel.leave($("fix").dataset.again ? chatPrompt($("wish").value) : fixPrompt(problems, failed ?? current?.recipe));
let typing;
function readAnswer() {
  if (film) return; if (!$("answer").value.trim()) { trouble("", []); return; }
  if (travel.own($("answer").value)) return;
  if (open($("answer").value)) { travel.home(!problems.length); if (!problems.length) { kept.keep({ name: String(current?.name ?? current?.recipe?.name ?? document.title), text: $("answer").value }); showMine("mine0"); } history.replaceState(null, "", location.pathname + location.search); if (innerWidth <= 820) scrollTo({ top: 0, behavior: "smooth" }); toast("It's alive. Teach it to walk."); }
}
$("answer").addEventListener("paste", () => setTimeout(readAnswer));
$("answer").addEventListener("input", (e) => { clearTimeout(typing); if (e.inputType !== "insertFromPaste") typing = setTimeout(readAnswer, 700); });
$("race").onclick = race; $("tell").onclick = () => $("share").click(); $("shape").onclick = redraw;
const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${d}"/></svg>`, ON = SVG("M16.5 8.5a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"), OFF = SVG("m17 9 5 6m0-6-5 6");
$("sound").innerHTML = ON;
$("sound").onclick = () => { const m = !isMuted(); mute(m); $("sound").innerHTML = m ? OFF : ON; $("sound").setAttribute("aria-label", m ? "Turn the sound on" : "Turn the sound off"); };

// Films the whole story in a square, with sound, right here in the browser.
const kind = typeof MediaRecorder === "undefined" ? null : ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
if (!kind || !stage.captureStream) $("film").hidden = true;
const slug = (n) => n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "creature";
function save(url, name) { const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
$("film").onclick = () => {
  if (film) { film.cancel(); return; } if (!current) return; wake(); while (current.work) study(current, 100);
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1080; const ctx = canvas.getContext("2d"), pet = current, s = Object.assign(begin(pet, "meet"), { filmed: true }), sound = tape(), chunks = [];
  const rec = new MediaRecorder(new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...sound.stream.getAudioTracks()]), { mimeType: kind, videoBitsPerSecond: 8e6 }); let dropped = false, begun = false;
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => { film = null; sound.stop(); $("film").textContent = "Save a video"; $("go").disabled = false; show = begin(pet); main("Watch it walk", walk); if (dropped) return; save(URL.createObjectURL(new Blob(chunks, { type: kind.split(";")[0] })), `${slug(pet.recipe.name)}.${kind.includes("mp4") ? "mp4" : "webm"}`); toast("Your video is saved."); };
  film = {
    cancel() { dropped = true; rec.stop(); toast("Filming stopped."); },
    tick(dt, now) {
      play(s, dt); tune(s.part); if (s.part === "meet" && s.t > 3.2) { enter(s, pet.first ? "first" : "final"); s.cam = null; }
      paint(ctx, canvas, s, 1.7, { top: 14, bottom: 150, say: 42, brand: true }, dt, now); if (!begun) { rec.start(500); begun = true; }
      s.total = (s.total ?? 0) + dt; $("film").textContent = `Stop filming (${Math.round(s.total)} s)`; if (s.part === "done" && s.t > 4.4 && rec.state === "recording") rec.stop();
    },
  };
  $("go").disabled = true; show = s; toast("Filming. Keep this page open.");
};

// A link holds the creature and what it learned after the #, which browsers never send to a server.
const squeeze = async (stream, bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function pack(data) { const z = await squeeze(new CompressionStream("deflate-raw"), new TextEncoder().encode(JSON.stringify(data))); return btoa(String.fromCharCode(...z)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
async function unpack(s) {
  const bytes = Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), decoder = new TextDecoder(); let out = "";
  for (let part; !(part = await reader.read()).done;) { out += decoder.decode(part.value, { stream: true }); if (out.length > 60000) { reader.cancel(); throw new Error("too long"); } }
  return out + decoder.decode();
}
// The link is made as soon as the learning is over, because Safari only allows copying right at the click.
function makeLink() { const pet = current; if (online) pack({ recipe: pet.recipe, habits: pet.best.habits }).then((z) => { if (pet === current) link = `${location.origin}${location.pathname}#pet=${z}`; }, () => {}); }
if (!online) { $("share").textContent = "Copy the recipe"; }
$("share").onclick = () => { if (link) send({ title: document.title, url: link, copied: "Link copied. Can they beat it?", say: toast }); else if (!online && current) send({ title: document.title, text: JSON.stringify(current.recipe, null, 2), copied: "Copied. Your friend can paste it into step 2.", say: toast }); else toast("Teach it to walk first."); };
const brokenLink = () => trouble("This link is broken", ["Part of the link is missing. Ask for it again, or start a new creature."], { fixable: false });
async function fromLink() {
  if (!location.hash.startsWith("#pet=")) return false; const found = location.hash.match(/^#pet=([\w-]+)$/) ?? [];
  try { if (!found[1] || found[1].length > 20000) throw new Error("too long"); if (!open(await unpack(found[1]), { shared: true })) return false; if (rival) $("facts").textContent = `${rival.report.name} walks ${rival.report.meters} metres in ${TRIAL} seconds. Can you make one that beats it?`; return true; } catch { brokenLink(); return false; }
}
addEventListener("hashchange", fromLink);

// Your own come first. They are kept in this browser only.
function showMine(now = "") {
  $("shelf").querySelectorAll("[data-mine]").forEach((b) => b.remove()); $("forget").hidden = !kept.list().length && !kept.wish;
  const at = $("shelf").querySelector("button:not(#begin, #dice)"); if (now) for (const b of $("shelf").querySelectorAll("button")) b.setAttribute("aria-current", "false");
  kept.list().filter((o) => typeof o.text === "string" && typeof o.name === "string").forEach((o, i) => {
    const b = document.createElement("button"); b.dataset.key = b.dataset.mine = `mine${i}`; b.title = o.name; b.setAttribute("aria-label", o.name); b.append(Object.assign(document.createElement("span"), { textContent: o.far > 0 ? `${Math.round(o.far * 10) / 10} m` : "⭐", className: o.far > 0 ? "far" : "" })); b.append(true ? o.name : Object.assign(document.createElement("small"), { textContent: o.name }));
    b.setAttribute("aria-current", String(b.dataset.key === now)); b.onclick = () => { if (film) return; history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(o.text, { key: b.dataset.key }); scrollTo({ top: 0 }); }; $("shelf").insertBefore(b, at);
  });
}
$("forget").onclick = () => { kept.clear(); $("wish").value = ""; travel.home(); showMine(); travel.clean(); toast("Forgotten. Nothing of yours is kept here now."); };
for (const [key, r] of Object.entries(EXAMPLES)) {
  const b = document.createElement("button"); b.dataset.key = key; b.append(Object.assign(document.createElement("span"), { textContent: { gerald: "🦒", sausage: "🌭", monday: "☕", noodle: "🧣", hop: "🐔" }[key] }), r.name);
  b.onclick = () => { if (film) return; history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(r, { key }); if (innerWidth <= 820) scrollTo({ top: 0, behavior: "smooth" }); }; $("shelf").append(b);
}
// On a phone the first screen starts with a way to make your own.
{ const b = document.createElement("button"); b.id = "begin"; b.setAttribute("aria-label", "Make your own"); b.append(Object.assign(document.createElement("span"), { textContent: "+" }), "Make your own"); b.onclick = () => { $("wish").scrollIntoView({ block: "center" }); $("wish").focus({ preventScroll: true }); }; $("shelf").prepend(b); }
{ const b = document.createElement("button"); b.id = b.dataset.key = "dice"; b.append(Object.assign(document.createElement("span"), { textContent: "🎲" }), "Surprise me"); b.onclick = roll; if ($("begin")) $("begin").after(b); else $("shelf").prepend(b); }
showMine();
const given = $("creature-recipe"); // set when an AI agent saved this page with a creature inside
if (!(await fromLink())) { const [key, r] = Object.entries(EXAMPLES)[0]; if (!(given && open(given.textContent, { shared: true }))) open(r, { key }); if (location.hash.startsWith("#pet=")) brokenLink(); }
requestAnimationFrame(tick);
window.gigglegait = { get show() { return show; }, get pet() { return current; } };
