import test from "node:test";
import assert from "node:assert/strict";
import { makeWorld, addStar, addBody, step, energy, circularSpeed, encode, decode, accel } from "../docs/js/physics.js";

test("acceleration points toward the star", () => {
  const w = addStar(makeWorld(), 0, 0, 1);
  const [ax, ay] = accel(w, 100, 0);
  assert.ok(ax < 0);
  assert.equal(ay, 0);
});

test("a circular-speed body stays near its radius for many orbits", () => {
  const w = addStar(makeWorld(), 0, 0, 1);
  const r = 150, v = circularSpeed(r);
  addBody(w, r, 0, 0, v);
  let lo = Infinity, hi = 0;
  for (let i = 0; i < 20000; i++) {
    step(w, 0.3);
    const d = Math.hypot(w.bodies[0].x, w.bodies[0].y);
    lo = Math.min(lo, d); hi = Math.max(hi, d);
  }
  assert.ok(w.bodies[0].alive);
  assert.ok(lo > r * 0.97 && hi < r * 1.03, `radius drifted ${lo}..${hi}`);
});

test("energy is conserved on an eccentric orbit (symplectic integrator)", () => {
  const w = addStar(makeWorld(), 0, 0, 1);
  addBody(w, 140, 0, 0, circularSpeed(140) * 1.25);
  const e0 = energy(w, w.bodies[0]);
  for (let i = 0; i < 20000; i++) step(w, 0.3);
  const e1 = energy(w, w.bodies[0]);
  assert.ok(Math.abs((e1 - e0) / e0) < 0.01, `energy drift ${e0} -> ${e1}`);
});

test("a body aimed at the star falls in", () => {
  const w = addStar(makeWorld(), 0, 0, 1);
  addBody(w, 200, 0, -2, 0);
  for (let i = 0; i < 2000 && w.bodies[0].alive; i++) step(w, 0.3);
  assert.equal(w.bodies[0].alive, false);
});

test("an escaping body is retired at the bounds", () => {
  const w = addStar(makeWorld(), 0, 0, 1);
  addBody(w, 200, 0, 40, 0);
  for (let i = 0; i < 3000 && w.bodies[0].alive; i++) step(w, 0.3);
  assert.equal(w.bodies[0].alive, false);
});

test("share code round-trips stars and bodies", () => {
  const w = addStar(addStar(makeWorld(), -90, 0, 1), 90, 0.5, 1.5);
  addBody(w, 10.04, -20, 3.33, -1.2, 210);
  const back = decode(encode(w));
  assert.equal(back.stars.length, 2);
  assert.deepEqual(back.stars[1], { x: 90, y: 0.5, m: 1.5 });
  assert.equal(back.bodies[0].x, 10);
  assert.equal(back.bodies[0].vx, 3.3);
  assert.equal(back.bodies[0].hue, 210);
});

test("decode rejects junk and oversized links", () => {
  for (const bad of [null, "", "v2|0,0,1|", "v1|a,b,c|", "v1|0,0,-1|", "v1|0,0,99|", "v1|0,0,1|1,2,3"]) assert.equal(decode(bad), null, String(bad));
  const many = "v1|" + Array(9).fill("0,0,1").join(";") + "|";
  assert.equal(decode(many), null);
});

test("dead bodies are left out of share codes", () => {
  const w = addStar(makeWorld(), 0, 0, 1);
  addBody(w, 50, 0, 0, 1); w.bodies[0].alive = false;
  addBody(w, 150, 0, 0, circularSpeed(150));
  assert.equal(decode(encode(w)).bodies.length, 1);
});

test("app cap and share-link cap are the same number", async () => {
  const { MAX_BODIES } = await import("../docs/js/physics.js");
  const w = addStar(makeWorld(), 0, 0, 1);
  for (let i = 0; i < MAX_BODIES; i++) addBody(w, 100 + i, 0, 0, 5);
  assert.ok(decode(encode(w)), "a full world still shares");
  addBody(w, 1, 1, 0, 0);
  assert.equal(decode(encode(w)), null);
});

test("tap-orbit velocity (circular speed at the tap) keeps the planet bound", () => {
  const w = addStar(makeWorld(), 40, -30, 1.3);
  const [ax, ay] = accel(w, 200, 50), a = Math.hypot(ax, ay), r = Math.hypot(160, 80), v = Math.sqrt(a * r);
  addBody(w, 200, 50, (-ay / a) * v, (ax / a) * v);
  for (let i = 0; i < 10000; i++) step(w, 0.3);
  assert.ok(w.bodies[0].alive);
});

test("decode ignores a trailing segment but still rejects bad numbers", () => {
  assert.ok(decode("v1|0,0,1|10,0,0,5,200|extra"));
  assert.equal(decode("v1|0,0,1|10,0,x,5,200"), null);
});
