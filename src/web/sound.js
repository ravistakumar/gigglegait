// Every sound is made here from plain waves. There are no audio files.
let ctx = null, out = null, end = null, noise = null, muted = false;
export const isMuted = () => muted;
export function mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 1; }
export function wake() {
  if (!ctx) {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : 1; const press = ctx.createDynamicsCompressor(); press.threshold.value = -20; press.ratio.value = 6; press.attack.value = 0.002; press.release.value = 0.15; const stop = ctx.createDynamicsCompressor(); stop.threshold.value = -9; stop.knee.value = 0; stop.ratio.value = 20; stop.attack.value = 0; stop.release.value = 0.08; end = ctx.createGain(); end.gain.value = 0.72; out.connect(press).connect(stop).connect(end).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
}
export function tape() { // for the video. The hum is far too quiet to hear, but some recorders cut off a silent ending
  wake(); const d = ctx.createMediaStreamDestination(), hum = ctx.createOscillator(), g = ctx.createGain();
  g.gain.value = 0.0001; hum.connect(g).connect(d); hum.start(); end.connect(d);
  return { stream: d.stream, stop: () => { hum.stop(); end.disconnect(d); } };
}
function tone(f, loud, long, { type = "sine", to = f, wait = 0 } = {}) {
  const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + long * 0.7);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(out); o.start(t); o.stop(t + long);
}
function hiss(loud, long, f) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), q = ctx.createBiquadFilter(), t = ctx.currentTime; s.buffer = noise; q.type = "lowpass"; q.frequency.value = f;
  g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + long); s.connect(q).connect(g).connect(out); s.start(t, Math.random() * 0.5, long);
}
// Footsteps, bumps and a small voice. Call after every step of the physics.
export function listen(c, state) {
  if (!ctx) return; let n = 0;
  for (const b of c.bones) if (b.hit > 0.7 && c.time - (state.get(b) ?? -1) > 0.13 && n++ < 3) {
    state.set(b, c.time); const loud = Math.min(1, b.hit / 5), size = Math.min(2, c.recipe.body.length * c.recipe.body.height);
    if (b.role === "leg") { tone(230 - 60 * size + 40 * (c.bones.indexOf(b) % 3), 0.32 * loud, 0.1, { to: 90 }); hiss(0.1 * loud, 0.05, 2400); }
    else if (b.role === "body" || b.role === "head") { tone(120, 0.5 * loud, 0.2, { to: 50 }); hiss(0.25 * loud, 0.12, 700); if (b.hit > 1.6 && c.time - (state.voice ?? -9) > 1.4) { state.voice = c.time; const f = 620 - 170 * size; tone(f, 0.16, 0.3, { type: "triangle", to: f * 0.55 }); tone(f * 1.5, 0.05, 0.28, { type: "sawtooth", to: f * 0.8 }); } }
    else hiss(0.05 * loud, 0.06, 1800);
  }
}
const NOTE = (i) => 196 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][i] / 12), TUNES = { meet: [0, -1, 4, -1, 2, -1, 3, -1], first: [0, -1, 2, -1, 1, -1, -1, -1], crowd: [0, 2, 4, 2, 1, 3, 5, 3], final: [0, 4, 5, 4, 7, 5, 4, 2, 1, 4, 5, 4, 8, 7, 5, 4] };
let beat = 0, due = 0;
// A plucked tune that gets more confident as the creature does. Call once per frame.
export function tune(part) {
  if (!ctx || !TUNES[part]) { due = 0; return; } const t = ctx.currentTime; if (!due || due < t - 0.5) { due = t + 0.05; beat = 0; }
  while (due < t + 0.12) { const l = TUNES[part], n = l[beat % l.length], wait = due - t; if (n >= 0) { tone(NOTE(n), 0.13, 0.32, { type: "triangle", wait }); tone(NOTE(n) * 2, 0.04, 0.16, { wait }); } if (part !== "first" && part !== "meet" && beat % 4 === 0) tone(NOTE(beat % 8 ? 3 : 0) / 2, 0.2, 0.4, { type: "triangle", wait }); beat++; due += part === "final" ? 0.17 : 0.21; }
}
// A rubber band: the longer it gets, the higher it sings.
export function boing(v) { if (ctx) tone(180 + 260 * v, 0.14, 0.12, { type: "triangle", to: 200 + 300 * v }); }
export function pop(n = 0) { if (ctx) { tone(420 + 60 * (n % 5), 0.25, 0.14, { to: 840 + 90 * (n % 5) }); hiss(0.06, 0.04, 3000); } }
export function cheer(good) { if (!ctx) return; (good ? [0, 2, 3, 5, 7] : [4, 3, 1, 0]).forEach((n, i) => tone(NOTE(n) * 2, 0.3, good ? 1.6 : 0.6, { type: "triangle", wait: i * (good ? 0.09 : 0.22) })); }
