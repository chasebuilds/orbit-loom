import { makeWorld, addStar, addBody, circularSpeed } from "./physics.js";

// Each preset builds a world centred on (0, 0). Hues are picked per preset palette.
const ring = (w, n, r, hue0, hueStep, speedMul = 1, m = 1, cx = 0, cy = 0, dir = 1) => {
  const v = circularSpeed(r, m) * speedMul;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    addBody(w, cx + Math.cos(a) * r, cy + Math.sin(a) * r, -Math.sin(a) * v * dir, Math.cos(a) * v * dir, hue0 + i * hueStep);
  }
};

export const PRESETS = {
  rosette: {
    label: "Rosette",
    build() {
      const w = addStar(makeWorld(), 0, 0, 1.4);
      ring(w, 7, 120, 320, 12, 1.2, 1.4);
      return w;
    },
  },
  binary: {
    label: "Binary",
    build() {
      const w = addStar(addStar(makeWorld(), -90, 0, 1), 90, 0, 1);
      ring(w, 6, 260, 180, 22, 1.0, 2);
      return w;
    },
  },
  lace: {
    label: "Lace",
    build() {
      const w = addStar(makeWorld(), 0, 0, 1);
      ring(w, 12, 110, 30, 6, 1.3);
      ring(w, 12, 210, 200, 6, 0.8, 1, 0, 0, -1);
      return w;
    },
  },
  trio: {
    label: "Trio",
    build() {
      const w = makeWorld();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
        addStar(w, Math.cos(a) * 130, Math.sin(a) * 130, 0.8);
      }
      ring(w, 8, 300, 260, 14, 1.05, 2.4);
      return w;
    },
  },
  comet: {
    label: "Comets",
    build() {
      const w = addStar(makeWorld(), 0, 0, 1.6);
      for (let i = 0; i < 9; i++) addBody(w, -340, -200 + i * 22, 3.2 + i * 0.18, 0, 40 + i * 9);
      return w;
    },
  },
};

export const DEFAULT_PRESET = "rosette";

// Next/previous preset key, wrapping. From a custom scene (cur null) it starts at the ends.
export function cyclePreset(cur, dir) {
  const keys = Object.keys(PRESETS), i = keys.indexOf(cur);
  if (i < 0) return keys[dir > 0 ? 0 : keys.length - 1];
  return keys[(i + dir + keys.length) % keys.length];
}
