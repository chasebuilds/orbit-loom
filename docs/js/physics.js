// Pure gravity model. No DOM, so tests run in node.
// Units: pixels in world space, G folded into star mass.

export const MAX_BODIES = 200;
export const SOFTEN = 900; // squared softening, keeps close passes finite

export function makeWorld() {
  return { stars: [], bodies: [], t: 0 };
}

export function addStar(w, x, y, m = 1) {
  w.stars.push({ x, y, m });
  return w;
}

export function addBody(w, x, y, vx, vy, hue = 200) {
  w.bodies.push({ x, y, vx, vy, hue, alive: true, age: 0 });
  return w;
}

export function accel(w, x, y) {
  let ax = 0, ay = 0;
  for (const s of w.stars) {
    const dx = s.x - x, dy = s.y - y;
    const r2 = dx * dx + dy * dy + SOFTEN;
    const inv = (s.m * 9000) / (r2 * Math.sqrt(r2));
    ax += dx * inv; ay += dy * inv;
  }
  return [ax, ay];
}

// Velocity Verlet (kick-drift-kick). Symplectic, so orbits do not spiral out.
export function step(w, dt, bounds = 6000) {
  for (const b of w.bodies) {
    if (!b.alive) continue;
    let [ax, ay] = accel(w, b.x, b.y);
    b.vx += ax * dt * 0.5; b.vy += ay * dt * 0.5;
    b.x += b.vx * dt; b.y += b.vy * dt;
    [ax, ay] = accel(w, b.x, b.y);
    b.vx += ax * dt * 0.5; b.vy += ay * dt * 0.5;
    b.age += dt;
    for (const s of w.stars) {
      const dx = s.x - b.x, dy = s.y - b.y;
      if (dx * dx + dy * dy < 36 * s.m) b.alive = false; // fell in
    }
    if (Math.abs(b.x) > bounds || Math.abs(b.y) > bounds) b.alive = false;
  }
  w.t += dt;
  return w;
}

export function energy(w, b) {
  let pe = 0;
  for (const s of w.stars) {
    const dx = s.x - b.x, dy = s.y - b.y;
    pe -= (s.m * 9000) / Math.sqrt(dx * dx + dy * dy + SOFTEN);
  }
  return 0.5 * (b.vx * b.vx + b.vy * b.vy) + pe;
}

// Speed for a circular orbit at radius r around a lone star of mass m.
export function circularSpeed(r, m = 1) {
  const r2 = r * r + SOFTEN;
  return Math.sqrt((m * 9000 * r * r) / (r2 * Math.sqrt(r2)));
}

// How many planets one gesture launches. 1 is off.
export const MIRRORS = [1, 3, 4, 6, 8];

// Centre of mass of the stars, the point a mirrored launch turns around.
export function centre(w) {
  const m = w.stars.reduce((a, s) => a + s.m, 0);
  if (!m) return [0, 0];
  return [w.stars.reduce((a, s) => a + s.x * s.m, 0) / m, w.stars.reduce((a, s) => a + s.y * s.m, 0) / m];
}

// One launch turned n times around the centre. The first copy is the launch itself, untouched.
export function mirrored(w, x, y, vx, vy, n) {
  const [cx, cy] = centre(w), out = [{ x, y, vx, vy }];
  for (let i = 1; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy;
    out.push({ x: cx + dx * c - dy * s, y: cy + dx * s + dy * c, vx: vx * c - vy * s, vy: vx * s + vy * c });
  }
  return out;
}

// Share links: compact, versioned, round-trippable.
const r1 = (v) => Math.round(v * 10) / 10;
export function encode(w) {
  const s = w.stars.map((s) => [r1(s.x), r1(s.y), r1(s.m)].join(",")).join(";");
  const b = w.bodies.filter((b) => b.alive).map((b) => [r1(b.x), r1(b.y), r1(b.vx), r1(b.vy), Math.round(b.hue)].join(",")).join(";");
  return "v1|" + s + "|" + b;
}

export function decode(str) {
  const w = makeWorld();
  if (typeof str !== "string" || !str.startsWith("v1|")) return null;
  const [, s = "", b = ""] = str.split("|");
  const nums = (part) => part.split(",").map(Number);
  for (const p of s.split(";").filter(Boolean)) {
    const [x, y, m] = nums(p);
    if (![x, y, m].every(Number.isFinite) || m <= 0 || m > 20) return null;
    addStar(w, x, y, m);
  }
  for (const p of b.split(";").filter(Boolean)) {
    const [x, y, vx, vy, h] = nums(p);
    if (![x, y, vx, vy, h].every(Number.isFinite)) return null;
    addBody(w, x, y, vx, vy, h);
  }
  if (w.stars.length > 8 || w.bodies.length > MAX_BODIES) return null;
  return w;
}
