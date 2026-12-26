// Draws the landscape and the creatures. World metres go up, screen pixels go down.
const INK = "#1f1a24", TAU = Math.PI * 2;
export const LAND = {
  grass: { sky: ["#8fd3e8", "#f7efc9"], hills: ["#a9d3a0", "#7fbf86"], ground: "#4f9d5d", edge: "#3b7f4a", sun: "#fff3b0", tuft: "#3b7f4a" },
  sand: { sky: ["#f6b26b", "#fde8b8"], hills: ["#eec27f", "#dea55e"], ground: "#d9984a", edge: "#b87a35", sun: "#fff2c4", tuft: "#b87a35" },
  ice: { sky: ["#5f8fc4", "#dcefF5"], hills: ["#b7d9ea", "#93c3de"], ground: "#e4f4fa", edge: "#a9d2e4", sun: "#ffffff", tuft: "#b9dcea" },
  moon: { sky: ["#0d1026", "#2a2f55"], hills: ["#3d4268", "#555b85"], ground: "#8b90ad", edge: "#6b7092", sun: "#7fc4ef", tuft: "#6b7092" },
};
const noise = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const dark = (hex, k) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).join(",")})`;

export function landscape(ctx, v, ground, { finish = null, start = true } = {}) {
  const L = LAND[ground], { w, h, dpr: d } = v, gy = v.gy, sky = ctx.createLinearGradient(0, 0, 0, gy);
  sky.addColorStop(0, L.sky[0]); sky.addColorStop(1, L.sky[1]); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  if (ground === "moon") { ctx.fillStyle = "#fff"; for (let i = 0; i < 90; i++) { ctx.globalAlpha = 0.3 + 0.6 * noise(i + 9); ctx.beginPath(); ctx.arc(noise(i) * w, noise(i + 200) * gy * 0.8, (0.6 + noise(i + 400)) * d, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  ctx.fillStyle = L.sun; ctx.beginPath(); ctx.arc(v.left + (w - v.left) * 0.8, gy * 0.3, 38 * d, 0, TAU); ctx.fill();
  if (ground === "moon") { ctx.fillStyle = "#5fa56b"; ctx.beginPath(); ctx.ellipse(v.left + (w - v.left) * 0.8 - 8 * d, gy * 0.3 - 6 * d, 16 * d, 11 * d, 0.5, 0, TAU); ctx.fill(); }
  L.hills.forEach((c, k) => { // two rows of hills that pass more slowly than the ground
    const move = v.x * v.scale * (0.08 + 0.14 * k), size = (300 - 90 * k) * d, first = Math.floor((move - size) / size); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, gy);
    for (let i = first; i * size - move < w + size; i++) { const x = i * size - move, t = gy - (50 + 80 * noise(i * 3 + k * 50)) * d * (1 - k * 0.4); if (ground === "ice") { ctx.lineTo(x, gy - 14 * d); ctx.lineTo(x + size * 0.5, t - 24 * d); ctx.lineTo(x + size, gy - 14 * d); } else ctx.bezierCurveTo(x + size * 0.25, t, x + size * 0.75, t, x + size, gy - 10 * d); }
    ctx.lineTo(w, gy); ctx.fill();
  });
  ctx.fillStyle = L.ground; ctx.fillRect(0, gy, w, h - gy); ctx.fillStyle = L.edge; ctx.fillRect(0, gy, w, 5 * d);
  const from = Math.floor(v.wx(0)) - 1, to = Math.ceil(v.wx(w)) + 1, gap = v.scale < 34 * d ? 10 : 5;
  ctx.fillStyle = ctx.strokeStyle = L.tuft; ctx.lineWidth = 2.5 * d; ctx.lineCap = "round";
  for (let i = from; i < to; i++) { // grass, stones or craters
    const x = v.sx(i + noise(i + 70) * 0.8), y = gy + (16 + noise(i + 30) * 0.8 * Math.min(90 * d, h - gy)), s = (4 + 5 * noise(i + 11)) * d;
    ctx.beginPath(); if (ground === "grass") { ctx.moveTo(x - s, y - s); ctx.lineTo(x, y); ctx.lineTo(x + s * 0.2, y - s * 1.5); ctx.moveTo(x, y); ctx.lineTo(x + s, y - s); ctx.stroke(); } else { ctx.ellipse(x, y, s * 1.7, s * 0.6, 0, 0, TAU); ctx.fill(); }
  }
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if (finish !== null) { // a flag at the exact distance
    const x = v.sx(finish), up = Math.min(v.gy - v.top - 90 * d, v.tall * v.scale + 40 * d), s = 9 * d; ctx.beginPath(); ctx.moveTo(x, gy + 4 * d); ctx.lineTo(x, gy - up); for (const [c, t] of [["#fffdf4", 7], [INK, 3.5]]) { ctx.strokeStyle = c; ctx.lineWidth = t * d; ctx.stroke(); }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { ctx.fillStyle = (i + j) % 2 ? INK : "#fffdf4"; ctx.fillRect(x + i * s, gy - up + j * s, s, s); } ctx.lineWidth = 2 * d; ctx.strokeRect(x, gy - up, 6 * s, 4 * s);
  }
  for (let m = Math.ceil(from / gap) * gap; m <= to; m += gap) { // a sign every few metres
    if (m === 0 && !start || finish !== null && Math.abs(m - finish) * v.scale < 40 * d) continue;
    const x = v.sx(m), up = 34 * d; ctx.strokeStyle = INK; ctx.lineWidth = 3 * d; ctx.beginPath(); ctx.moveTo(x, gy + 4 * d); ctx.lineTo(x, gy - up); ctx.stroke();
    ctx.font = `800 ${13 * d}px ${FONT}`; const t = `${m} m`, tw = ctx.measureText(t).width + 14 * d; ctx.fillStyle = m === 0 ? "#ffd23f" : "#fffdf4"; ctx.lineWidth = 2 * d; ctx.beginPath(); ctx.roundRect(x - tw / 2, gy - up - 12 * d, tw, 23 * d, 5 * d); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.fillText(t, x, gy - up + 0.5 * d);
  }
}
export const FONT = '"Avenir Next", "Nunito Sans", "Segoe UI", system-ui, sans-serif';

const end = (b, s) => [b.x + b.c * b.h * s, b.y + b.s * b.h * s];
function limb(ctx, v, link, color, line) {
  const thick = link.part.thick * v.scale, pts = [end(link.bones[0], -1), ...link.bones.map((b) => end(b, 1))].map(([x, y]) => [v.sx(x), v.sy(y)]);
  const path = () => { ctx.beginPath(); ctx.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], [o] = [pts[i - 1]], k = 0.72; ctx.lineTo(o[0] + (a[0] - o[0]) * k, o[1] + (a[1] - o[1]) * k); ctx.quadraticCurveTo(a[0], a[1], a[0] + (b[0] - a[0]) * (1 - k), a[1] + (b[1] - a[1]) * (1 - k)); } ctx.lineTo(...pts.at(-1)); };
  ctx.lineCap = ctx.lineJoin = "round"; path(); ctx.strokeStyle = INK; ctx.lineWidth = thick + line * 2; ctx.stroke(); path(); ctx.strokeStyle = color; ctx.lineWidth = thick; ctx.stroke();
  return pts;
}
function foot(ctx, v, link, shade, line) {
  const { feet, feet_color, thick } = link.part, b = link.bones.at(-1); if (feet === "none") return;
  const [x, y] = end(b, 1), t = Math.max(0.09, thick) * v.scale; ctx.save(); ctx.translate(v.sx(x), v.sy(y)); ctx.rotate(-(b.a + Math.PI / 2) * 0.75); ctx.fillStyle = dark(feet_color, shade); ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.beginPath();
  const drop = t * 0.42;
  if (feet === "shoes") { ctx.moveTo(-t * 0.65, drop); ctx.lineTo(-t * 0.65, -t * 0.55); ctx.lineTo(t * 0.5, -t * 0.55); ctx.quadraticCurveTo(t * 1.6, -t * 0.35, t * 1.5, drop); ctx.closePath(); }
  else if (feet === "hooves") { ctx.moveTo(-t * 0.5, -t * 0.4); ctx.lineTo(t * 0.5, -t * 0.4); ctx.lineTo(t * 0.8, drop); ctx.lineTo(-t * 0.6, drop); ctx.closePath(); }
  else if (feet === "flippers") { ctx.moveTo(-t * 0.4, -t * 0.4); ctx.lineTo(t * 2.3, drop * 0.2); ctx.lineTo(t * 1.9, drop); ctx.lineTo(-t * 0.6, drop); ctx.closePath(); }
  else ctx.ellipse(t * 0.3, 0, t * 0.95, drop * 1.15, 0, 0, TAU);
  ctx.fill(); ctx.stroke(); if (feet === "shoes") { ctx.fillStyle = "#fffdf4"; ctx.fillRect(-t * 0.6, drop * 0.55, t * 2.05, drop * 0.38); }
  ctx.restore();
}
function sticker(ctx, e, x, y, size, turn = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillStyle = "#000"; ctx.fillText(e, 0, 0); ctx.restore(); }

export function creature(ctx, v, c, { alpha = 1, now = 0, mood = "" } = {}) {
  const r = c.recipe, line = Math.max(1.5 * v.dpr, 0.028 * v.scale), S = v.scale, t = c.torso; ctx.save(); ctx.globalAlpha = alpha;
  const lift = Math.max(0, Math.min(...c.bones.map((b) => b.y - b.r))), wide = r.body.length * S * 0.55 / (1 + lift); // the shadow shrinks when it jumps
  ctx.fillStyle = "#0003"; ctx.beginPath(); ctx.ellipse(v.sx(t.x), v.gy + 7 * v.dpr, wide, 6 * v.dpr, 0, 0, TAU); ctx.fill();
  const of = (role, side) => c.limbs.filter((l) => l.role === role && l.side === side), leg = (l, shade) => { limb(ctx, v, l, dark(l.part.color, shade), line); foot(ctx, v, l, shade, line); };
  for (const l of of("leg", 1)) leg(l, 0.72);
  for (const l of of("tail", 0)) limb(ctx, v, l, l.part.color, line);
  for (const l of of("neck", 0)) limb(ctx, v, l, l.part.color, line);
  ctx.save(); ctx.translate(v.sx(t.x), v.sy(t.y)); ctx.rotate(-t.a); // the body
  const L = Math.max(r.body.length / 2, t.h + t.r) * S, R = t.r * S; 
  if (r.rider) sticker(ctx, r.rider, -L * 0.15, -R + 0.06 * S, Math.min(0.8, r.body.length * 0.5) * S);
  const shape = () => { ctx.beginPath(); ctx.roundRect(-L, -R, L * 2, R * 2, Math.min(R, L)); };
  shape(); ctx.fillStyle = r.body.color; ctx.fill(); ctx.save(); ctx.clip();
  ctx.fillStyle = r.body.pattern_color;
  if (r.body.pattern === "stripes") for (let x = -L + R * 0.5; x < L; x += R * 0.8) { ctx.beginPath(); ctx.moveTo(x, -R); ctx.lineTo(x + R * 0.32, -R); ctx.lineTo(x + R * 0.12, R * 0.9); ctx.fill(); }
  if (r.body.pattern === "spots") for (let i = 0; i < Math.round((L / R) * 7); i++) { ctx.beginPath(); ctx.ellipse((noise(i + 5) * 2 - 1) * L * 0.95, (noise(i + 55) * 1.7 - 1) * R, R * (0.13 + 0.14 * noise(i + 90)), R * (0.11 + 0.1 * noise(i + 70)), noise(i) * 3, 0, TAU); ctx.fill(); }
  ctx.fillStyle = "#ffffff30"; ctx.fillRect(-L, -R, L * 2, R * 0.35); ctx.fillStyle = "#00000022"; ctx.fillRect(-L, R * 0.55, L * 2, R); ctx.restore();
  shape(); ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.stroke(); ctx.restore();
  for (const l of of("leg", 0)) leg(l, 1);
  for (const l of of("arm", 0)) { const p = limb(ctx, v, l, l.part.color, line).at(-1); if (l.part.holds) sticker(ctx, l.part.holds, p[0], p[1] + 0.13 * S, Math.max(0.42, l.part.thick * 2) * S); }
  head(ctx, v, c, line, now, mood); // last, so nothing it holds ever hides its face
  ctx.restore();
}
function head(ctx, v, c, line, now, mood) {
  const h = c.head, r = c.recipe.head, s = r.size / 2 * v.scale; ctx.save(); ctx.translate(v.sx(h.x), v.sy(h.y)); ctx.rotate(-h.a); ctx.strokeStyle = INK; ctx.lineWidth = line; ctx.lineJoin = "round"; const flap = Math.max(-0.7, Math.min(0.7, h.vy * 0.12));
  const fill = (color) => { ctx.fillStyle = color; ctx.fill(); ctx.stroke(); };
  const ears = (x, shade) => { ctx.save(); ctx.translate(x, -s * 0.72); ctx.beginPath(); if (r.ears === "round") ctx.arc(0, -s * 0.1, s * 0.34, 0, TAU); else if (r.ears === "pointy") { ctx.moveTo(-s * 0.32, s * 0.2); ctx.lineTo(-s * 0.05, -s * 0.75); ctx.lineTo(s * 0.32, s * 0.15); ctx.closePath(); } else { ctx.rotate(0.5 + flap); ctx.ellipse(-s * 0.1, s * 0.6, s * 0.27, s * 0.78, 0, 0, TAU); } fill(dark(r.color, shade)); ctx.restore(); };
  if (r.ears !== "none" && r.ears !== "long") { ears(s * 0.35, 0.75); ears(-s * 0.42, 0.92); }
  if (r.mouth === "trunk") { ctx.lineCap = "round"; const p = () => { ctx.beginPath(); ctx.moveTo(s * 0.75, s * 0.15); ctx.quadraticCurveTo(s * 1.6, s * 0.2, s * 1.5, s * (1.2 + flap)); ctx.quadraticCurveTo(s * 1.5, s * (1.6 + flap), s * 1.9, s * (1.5 + flap)); }; p(); ctx.lineWidth = s * 0.42 + line * 2; ctx.stroke(); p(); ctx.strokeStyle = r.color; ctx.lineWidth = s * 0.42; ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = line; }
  if (r.mouth === "beak") { const open = 0.12 + Math.abs(flap) * 0.5; ctx.beginPath(); ctx.moveTo(s * 0.75, -s * 0.1); ctx.lineTo(s * 1.75, s * (0.22 - open)); ctx.lineTo(s * 0.8, s * 0.3); ctx.closePath(); fill("#f39b2d"); ctx.beginPath(); ctx.moveTo(s * 0.8, s * 0.28); ctx.lineTo(s * 1.5, s * (0.3 + open)); ctx.lineTo(s * 0.7, s * 0.6); ctx.closePath(); fill("#d97e16"); }
  ctx.beginPath(); ctx.ellipse(0, 0, s * 1.08, s, 0, 0, TAU); fill(r.color);
  if (r.ears === "long") ears(-s * 0.45, 0.72);
  if (r.mouth === "smile" || r.mouth === "teeth") {
    const worry = mood === "fell"; ctx.beginPath(); if (worry) ctx.ellipse(s * 0.6, s * 0.48, s * 0.17, s * 0.2, 0, 0, TAU); else { ctx.moveTo(s * 0.12, s * 0.38); ctx.quadraticCurveTo(s * 0.55, s * 0.78, s * 0.93, s * 0.3); if (r.mouth === "teeth") ctx.closePath(); }
    if (worry || r.mouth === "teeth") { ctx.fillStyle = "#5b1f2b"; ctx.fill(); } ctx.stroke(); if (r.mouth === "teeth" && !worry) { ctx.fillStyle = "#fffdf4"; for (const x of [0.3, 0.62]) { ctx.beginPath(); ctx.moveTo(s * x, s * 0.4); ctx.lineTo(s * (x + 0.09), s * 0.58); ctx.lineTo(s * (x + 0.18), s * 0.38); ctx.fill(); } }
  }
  const n = r.eyes, big = s * (n === 1 ? 0.46 : n === 2 ? 0.34 : 0.26), blink = now && (now / 1000) % 3.7 < 0.12; // googly eyes: the pupils lag behind the movement
  for (let i = 0; i < n; i++) { const x = s * (n === 1 ? 0.4 : 0.05 + (0.68 * i) / (n - 1)), y = -s * (0.26 + 0.14 * (i % 2 && n > 2 ? 1 : 0)); ctx.beginPath(); ctx.arc(x, y, big, 0, TAU); fill("#fffef8"); const lx = Math.max(-1, Math.min(1, 0.35 - h.vx * 0.05 - h.w * 0.12)), ly = Math.max(-1, Math.min(1, 0.1 + h.vy * 0.22)); if (blink) { ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(x, y, big, 0, TAU); ctx.fill(); ctx.stroke(); } else { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + lx * big * 0.45, y + ly * big * 0.45, big * 0.48, 0, TAU); ctx.fill(); } }
  if (r.hat) sticker(ctx, r.hat, -s * 0.12, -s * 0.72, s * 1.35, -0.12);
  ctx.restore();
}

// Three round handles that say: pull here. Returns where they are, in pixels.
export function handles(ctx, v, c, held, now) {
  const d = v.dpr, t = c.torso, tail = c.limbs.find((l) => l.role === "tail")?.bones.at(-1), at = { head: [v.sx(c.head.x), v.sy(c.head.y) - (c.recipe.head.size / 2) * v.scale * 0.1], body: [v.sx(t.x), v.sy(t.y) - t.r * v.scale] };
  if (tail) at.tail = [v.sx(tail.x + tail.c * tail.h), v.sy(tail.y + tail.s * tail.h)];
  for (const [k, [x, y]] of Object.entries(at)) { // the face stays free: its handle sits beside the head
    const px = k === "head" ? x + ((c.recipe.head.size / 2) * v.scale * (["beak", "trunk"].includes(c.recipe.head.mouth) ? 2 : 1.1) + 17 * d) : x, r = (held === k ? 17 : (v.scale < 60 * d ? 10.5 : 13) + 1.5 * Math.sin(now / 260)) * d; at[k] = [px, y];
    ctx.beginPath(); ctx.arc(px, y, r, 0, TAU); ctx.fillStyle = held === k ? "#ffd23f" : "#fffef8"; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5 * d; ctx.stroke();
    ctx.lineWidth = 2 * d; ctx.lineCap = ctx.lineJoin = "round"; for (const turn of [0, 1, 2, 3]) { ctx.save(); ctx.translate(px, y); ctx.rotate((turn * Math.PI) / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.62, 0); ctx.moveTo(r * 0.4, -r * 0.2); ctx.lineTo(r * 0.62, 0); ctx.lineTo(r * 0.4, r * 0.2); ctx.stroke(); ctx.restore(); }
  }
  return at;
}

// Words over the picture, broken into lines that fit.
export function lines(ctx, text, max) { const out = [""]; for (const w of text.split(" ")) { const t = `${out.at(-1)} ${w}`.trim(); if (ctx.measureText(t).width > max && out.at(-1)) out.push(w); else out[out.length - 1] = t; } return out; }
// The same number of lines, but of about the same length, so no word is left alone at the end.
export function even(ctx, text, max) { const n = lines(ctx, text, max).length; let lo = max * 0.4, hi = max; for (let i = 0; i < 8; i++) { const m = (lo + hi) / 2; if (lines(ctx, text, m).length > n) lo = m; else hi = m; } return lines(ctx, text, hi); }
const tiny = (v) => (v.sky ? Math.min(20 * v.dpr, (v.w - v.left) / 22) : Math.min(23 * v.dpr, (v.w - v.left) / 19));
// How far down the longest of these texts reaches when the words are in the sky.
export function skyline(ctx, v, texts) { const s = tiny(v); ctx.font = `600 ${s}px ${FONT}`; const n = Math.max(1, ...texts.filter(Boolean).map((t) => even(ctx, t, Math.min(620 * v.dpr, (v.w - v.left) * 0.86)).length)); return v.top + 78 * v.dpr + s * (1.4 + (n - 1) * 1.32); }
export function subtitle(ctx, v, text) {
  if (!text) return; const d = v.dpr, size = tiny(v), mid = v.left + (v.w - v.left) / 2; ctx.font = `600 ${size}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  const l = even(ctx, text, Math.min((v.sky ? 620 : 840) * d, (v.w - v.left) * 0.86)), step = size * 1.32, wide = Math.max(...l.map((t) => ctx.measureText(t).width)) + size * 1.5, y = v.sky ? v.top + 78 * d + size : v.say - (l.length - 1) * step; // on a phone the words go in the sky
  ctx.fillStyle = "#1a2224"; ctx.beginPath(); ctx.roundRect(mid - wide / 2, y - size * 1.25, wide, l.length * step + size * 0.6, size * 0.5); ctx.fill();
  ctx.fillStyle = "#fff"; l.forEach((t, i) => ctx.fillText(t, mid, y + i * step));
}
export function board(ctx, v, big, small) {
  if (!big) return; const d = v.dpr, x = v.left + 20 * d, y = v.top; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.lineJoin = "round";
  for (const [t, size, dy] of [[big, 34, 34], [small, 16, 58]]) { let fit = size * d; ctx.font = `800 ${fit}px ${FONT}`; const room = (v.w - x) * (v.brand && dy < 40 ? 0.6 : 0.95), wide = ctx.measureText(t).width; if (wide > room) { fit *= room / wide; ctx.font = `800 ${fit}px ${FONT}`; } // long names shrink to fit
    ctx.strokeStyle = "#101418d9"; ctx.lineWidth = (size > 20 ? 6 : 4) * d; ctx.strokeText(t, x, y + dy * d); ctx.fillStyle = size > 20 ? "#ffd23f" : "#fff"; ctx.fillText(t, x, y + dy * d); }
}
export function brand(ctx, v, text) { const d = v.dpr; ctx.font = `800 ${17 * d}px ${FONT}`; ctx.textAlign = "right"; ctx.textBaseline = "alphabetic"; ctx.lineJoin = "round"; ctx.strokeStyle = "#101418d9"; ctx.lineWidth = 4 * d; ctx.strokeText(text, v.w - 20 * d, v.top + 32 * d); ctx.fillStyle = "#fff"; ctx.fillText(text, v.w - 20 * d, v.top + 32 * d); }
