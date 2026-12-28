import test from "node:test";
import assert from "node:assert/strict";
import { PRESETS, DEFAULT_PRESET, cyclePreset } from "../docs/js/presets.js";
import { step, encode, decode } from "../docs/js/physics.js";

test("default preset exists", () => assert.ok(PRESETS[DEFAULT_PRESET]));

for (const [key, p] of Object.entries(PRESETS)) {
  test(`preset ${key} builds a valid, shareable world`, () => {
    const w = p.build();
    assert.ok(w.stars.length >= 1 && w.stars.length <= 8);
    assert.ok(w.bodies.length >= 1);
    assert.ok(decode(encode(w)), "share code decodes");
  });

  test(`preset ${key} keeps most planets for a while`, () => {
    const w = p.build();
    const n0 = w.bodies.length;
    for (let i = 0; i < 4000; i++) step(w, 0.3);
    const alive = w.bodies.filter((b) => b.alive).length;
    assert.ok(alive >= Math.ceil(n0 * 0.6), `${key}: ${alive}/${n0} alive`);
  });
}

test("builds are fresh worlds, not shared state", () => {
  const a = PRESETS.rosette.build(), b = PRESETS.rosette.build();
  a.bodies[0].x = 9999;
  assert.notEqual(b.bodies[0].x, 9999);
});

test("cyclePreset wraps both ways and starts at the ends from a custom scene", () => {
  const keys = Object.keys(PRESETS);
  assert.equal(cyclePreset(keys[0], 1), keys[1]);
  assert.equal(cyclePreset(keys.at(-1), 1), keys[0]);
  assert.equal(cyclePreset(keys[0], -1), keys.at(-1));
  assert.equal(cyclePreset(null, 1), keys[0]);
  assert.equal(cyclePreset(null, -1), keys.at(-1));
});
