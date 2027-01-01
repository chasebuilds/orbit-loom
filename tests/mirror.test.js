import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { makeWorld, addStar, addBody, step, centre, mirrored, MIRRORS } from "../docs/js/physics.js";

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);

test("mirror off returns the launch itself", () => {
  const w = addStar(makeWorld(), 40, -10, 1);
  assert.deepEqual(mirrored(w, 100, 20, 1, 2, 1), [{ x: 100, y: 20, vx: 1, vy: 2 }]);
});

test("centre is weighted by star mass, and the origin when there are no stars", () => {
  assert.deepEqual(centre(makeWorld()), [0, 0]);
  const [x, y] = centre(addStar(addStar(makeWorld(), 0, 0, 1), 100, 40, 3));
  near(x, 75); near(y, 30);
});

test("copies keep distance from the centre and launch speed, evenly turned", () => {
  const w = addStar(makeWorld(), 30, 50, 1.2);
  for (const n of MIRRORS) {
    const c = mirrored(w, 180, 50, 0.5, 2, n);
    assert.equal(c.length, n);
    c.forEach((b, i) => {
      near(Math.hypot(b.x - 30, b.y - 50), 150);
      near(Math.hypot(b.vx, b.vy), Math.hypot(0.5, 2));
      near(Math.cos(Math.atan2(b.y - 50, b.x - 30) - (i / n) * Math.PI * 2), 1);
    });
  }
});

test("around one star the copies stay in step for thousands of steps", () => {
  const w = addStar(makeWorld(), 30, 50, 1.2);
  for (const c of mirrored(w, 180, 50, 0.5, 6, 6)) addBody(w, c.x, c.y, c.vx, c.vy);
  for (let i = 0; i < 4000; i++) step(w, 0.3);
  assert.ok(w.bodies.every((b) => b.alive));
  const a = w.bodies[0];
  w.bodies.forEach((b, i) => {
    const t = (i / 6) * Math.PI * 2, dx = a.x - 30, dy = a.y - 50;
    near(b.x, 30 + dx * Math.cos(t) - dy * Math.sin(t), 1e-3);
    near(b.y, 50 + dx * Math.sin(t) + dy * Math.cos(t), 1e-3);
  });
});

test("M steps Mirror like the button, and the README says so", () => {
  const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
  assert.match(read("docs/js/app.js"), /k === "m"\) \$\("mirror"\)\.click\(\)/);
  assert.match(read("docs/index.html"), /id="mirror"/);
  assert.match(read("README.md"), /`M` steps Mirror/);
});
