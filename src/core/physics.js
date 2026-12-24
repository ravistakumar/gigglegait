// Bones, joints with muscles, and a flat ground. Only plain arithmetic and square roots, no Math.sin,
// so the same creature with the same habits walks the same way in every browser and in Node.
export const STEP = 1 / 120;
const ROUNDS = 6, PI = 3.141592653589793;
export function sin(x) {
  x -= Math.round(x / (2 * PI)) * 2 * PI;
  if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x;
  const q = x * x; return x * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110)))));
}
export const cos = (x) => sin(x + PI / 2);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// A bone is a rod with round ends: half-length h, radius r, middle at (x, y), pointing along angle a.
export function bone(x, y, a, h, r, density = 1) {
  const m = density * (4 * h * r + PI * r * r), i = m * ((2 * h + 1.6 * r) ** 2 + 3 * r * r) / 12;
  return { x, y, a, h, r, m, im: 1 / m, ii: 1 / i, vx: 0, vy: 0, w: 0, c: cos(a), s: sin(a), touch: [0, 0], hit: 0 };
}
// Joins two bones at a point given in each bone's own length: -1 is its start, 1 its end.
export function joint(p, q, u, v, { up = 0, uq = 0, rest = 0, strength = 1, min = -2, max = 2 } = {}) {
  return { p, q, lx: u * p.h, ly: up, mx: v * q.h, my: uq, rest, strength, min, max, target: 0, jx: 0, jy: 0, jw: 0 };
}

export function step(world) {
  const { bones, joints, gravity, grip } = world, dt = STEP;
  for (const b of bones) { b.vy -= gravity * dt; b.vx *= 0.9995; b.vy *= 0.9995; b.w *= 0.998; b.hit = 0; }
  for (const j of joints) {
    const { p, q } = j;
    j.ax = p.c * j.lx - p.s * j.ly; j.ay = p.s * j.lx + p.c * j.ly; j.bx = q.c * j.mx - q.s * j.my; j.by = q.s * j.mx + q.c * j.my;
    const k11 = p.im + q.im + p.ii * j.ay * j.ay + q.ii * j.by * j.by, k12 = -p.ii * j.ax * j.ay - q.ii * j.bx * j.by, k22 = p.im + q.im + p.ii * j.ax * j.ax + q.ii * j.bx * j.bx, d = 1 / (k11 * k22 - k12 * k12);
    j.k11 = k22 * d; j.k12 = -k12 * d; j.k22 = k11 * d; j.kw = 1 / (p.ii + q.ii);
    j.ex = (q.x + j.bx - p.x - j.ax) * 0.2 / dt; j.ey = (q.y + j.by - p.y - j.ay) * 0.2 / dt;
    const bend = q.a - p.a - j.rest; j.speed = clamp((clamp(j.target, j.min, j.max) - bend) * 12, -6.5, 6.5); j.most = j.strength * dt;
    push(p, -j.jx, -j.jy, j.ax, j.ay); push(q, j.jx, j.jy, j.bx, j.by); p.w -= p.ii * j.jw; q.w += q.ii * j.jw;
  }
  const spots = [];
  for (const b of bones) for (let e = 0; e < 2; e++) {
    const side = e ? b.h : -b.h, rx = b.c * side, ry = b.s * side - b.r, low = b.y + ry;
    if (low > 0.01) { b.touch[e] = 0; continue; }
    const c = { b, e, rx, ry, n: b.touch[e], t: 0, kn: 1 / (b.im + b.ii * rx * rx), kt: 1 / (b.im + b.ii * ry * ry), out: low < -0.005 ? (-low - 0.005) * 0.15 / dt : 0 };
    push(b, 0, c.n, rx, ry); spots.push(c); const v = -(b.vy + b.w * rx); if (v > b.hit) b.hit = v;
  }
  for (let r = 0; r < ROUNDS; r++) {
    for (const j of joints) {
      const { p, q } = j, old = j.jw; j.jw = clamp(old + (j.speed - (q.w - p.w)) * j.kw, -j.most, j.most); const w = j.jw - old; p.w -= p.ii * w; q.w += q.ii * w;
      const dx = -(q.vx - q.w * j.by - p.vx + p.w * j.ay + j.ex), dy = -(q.vy + q.w * j.bx - p.vy - p.w * j.ax + j.ey), x = j.k11 * dx + j.k12 * dy, y = j.k12 * dx + j.k22 * dy;
      j.jx += x; j.jy += y; push(p, -x, -y, j.ax, j.ay); push(q, x, y, j.bx, j.by);
    }
    for (const c of spots) {
      const { b } = c, old = c.n; c.n = Math.max(0, old + (c.out - (b.vy + b.w * c.rx)) * c.kn); push(b, 0, c.n - old, c.rx, c.ry);
      const was = c.t, most = grip * c.n; c.t = clamp(was - (b.vx - b.w * c.ry) * c.kt, -most, most); push(b, c.t - was, 0, c.rx, c.ry);
    }
  }
  for (const c of spots) c.b.touch[c.e] = c.n;
  for (const b of bones) { b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; b.c = cos(b.a); b.s = sin(b.a); }
  world.time += dt;
}
function push(b, x, y, rx, ry) { b.vx += x * b.im; b.vy += y * b.im; b.w += (rx * y - ry * x) * b.ii; }
