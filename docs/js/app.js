import { makeWorld, addStar, addBody, step, accel, encode, decode, mirrored, MIRRORS, MAX_BODIES } from "./physics.js";
import { PRESETS, DEFAULT_PRESET, cyclePreset } from "./presets.js";

const $ = (id) => document.getElementById(id);
const sky = $("sky"), loom = $("loom"), fx = $("fx");
const sctx = sky.getContext("2d"), lctx = loom.getContext("2d"), fctx = fx.getContext("2d");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

const st = {
  world: null, preset: DEFAULT_PRESET, tool: "fling", mirror: 1, paused: false,
  fade: 0.0045, themeSet: false, fadeAcc: 0, selfHash: "", speed: 1, hue: 190, drag: null, dpr: 1, W: 0, H: 0, scale: 1,
  light: matchMedia("(prefers-color-scheme: light)").matches,
};

// ---------- view ----------
const toScreen = (x, y) => [st.W / 2 + x * st.scale, st.H / 2 + y * st.scale];
const toWorld = (px, py) => [(px - st.W / 2) / st.scale, (py - st.H / 2) / st.scale];

function resize() {
  st.dpr = Math.min(devicePixelRatio || 1, 2);
  st.W = innerWidth; st.H = innerHeight;
  st.scale = Math.min(st.W, (st.H - 150) * 1.1) / 860;
  for (const c of [sky, loom, fx]) {
    c.width = Math.round(st.W * st.dpr); c.height = Math.round(st.H * st.dpr);
    c.style.width = st.W + "px"; c.style.height = st.H + "px";
    c.getContext("2d").setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
  }
  paintSky(); clearLoom();
}

function paintSky() {
  const g = sctx.createRadialGradient(st.W * 0.5, st.H * 0.45, 0, st.W * 0.5, st.H * 0.5, Math.max(st.W, st.H) * 0.75);
  if (st.light) { g.addColorStop(0, "#fff7ec"); g.addColorStop(0.6, "#f6e6dc"); g.addColorStop(1, "#e9d6e6"); }
  else { g.addColorStop(0, "#1c1734"); g.addColorStop(0.55, "#0e0c1d"); g.addColorStop(1, "#06050c"); }
  sctx.fillStyle = g; sctx.fillRect(0, 0, st.W, st.H);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const n = Math.round((st.W * st.H) / 2600);
  for (let i = 0; i < n; i++) {
    const r = rnd() * 1.1 + 0.2;
    sctx.fillStyle = st.light ? `rgba(120,80,140,${rnd() * 0.18})` : `rgba(255,255,255,${rnd() * 0.55})`;
    sctx.beginPath(); sctx.arc(rnd() * st.W, rnd() * st.H, r, 0, 7); sctx.fill();
  }
}

const clearLoom = () => lctx.clearRect(0, 0, st.W, st.H);

// ---------- world ----------
function load(world, presetKey = null) {
  st.world = world; st.preset = presetKey;
  clearLoom(); syncPresetUI(); updateCount();
}

function loadPreset(key) { load(PRESETS[key].build(), key); writeHash(); }

function writeHash() {
  const theme = st.themeSet ? (st.light ? "&light" : "&dark") : "";
  const mirror = st.mirror > 1 ? "&m=" + st.mirror : "";
  st.selfHash = "#" + (st.preset ? "p=" + st.preset : "w=" + encodeURIComponent(encode(st.world))) + mirror + theme;
  history.replaceState(null, "", st.selfHash);
}

function readHash() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.has("light")) { st.light = true; st.themeSet = true; }
  if (h.has("dark")) { st.light = false; st.themeSet = true; }
  st.mirror = MIRRORS.includes(+h.get("m")) ? +h.get("m") : 1;
  syncMirrorUI();
  if (h.get("p") && PRESETS[h.get("p")]) return loadPreset(h.get("p"));
  const w = h.get("w") && decode(h.get("w"));
  if (w) return load(w);
  loadPreset(DEFAULT_PRESET);
}

// ---------- drawing ----------
const col = (hue, a, l = st.light ? 42 : 66) => `hsla(${hue}, ${st.light ? 70 : 92}%, ${l}%, ${a})`;

// Canvas alpha is 8-bit: tiny per-frame erases round to zero and leave a haze.
// Bank the fade (scaled by frame time) and erase in steps of at least 2/255.
function weave(prev, dt) {
  st.fadeAcc += st.fade * (dt / 16.7);
  if (st.fadeAcc >= 2 / 255) {
    lctx.globalCompositeOperation = "destination-out";
    lctx.fillStyle = `rgba(0,0,0,${Math.min(1, st.fadeAcc)})`;
    lctx.fillRect(0, 0, st.W, st.H);
    st.fadeAcc = 0;
  }
  lctx.globalCompositeOperation = st.light ? "source-over" : "lighter";
  lctx.lineCap = "round";
  st.world.bodies.forEach((b, i) => {
    if (!b.alive || !prev[i]) return;
    const [x0, y0] = toScreen(prev[i][0], prev[i][1]), [x1, y1] = toScreen(b.x, b.y);
    const sp = Math.hypot(b.vx, b.vy);
    lctx.strokeStyle = col(b.hue + sp * 2, st.light ? 0.16 : 0.2);
    lctx.lineWidth = Math.max(0.6, 1.5 - sp * 0.05) * Math.max(0.7, st.scale);
    lctx.beginPath(); lctx.moveTo(x0, y0); lctx.lineTo(x1, y1); lctx.stroke();
  });
  lctx.globalCompositeOperation = "source-over";
}

function drawFx(t) {
  fctx.clearRect(0, 0, st.W, st.H);
  for (const s of st.world.stars) {
    const [x, y] = toScreen(s.x, s.y);
    const r = (10 + s.m * 6) * Math.max(0.7, st.scale);
    const pulse = reduced ? 1 : 1 + Math.sin(t / 700 + s.x) * 0.06;
    const g = fctx.createRadialGradient(x, y, 0, x, y, r * 4 * pulse);
    g.addColorStop(0, st.light ? "rgba(255,190,90,0.95)" : "rgba(255,236,200,1)");
    g.addColorStop(0.18, st.light ? "rgba(255,150,70,0.55)" : "rgba(255,196,120,0.55)");
    g.addColorStop(1, "rgba(255,140,60,0)");
    fctx.fillStyle = g; fctx.beginPath(); fctx.arc(x, y, r * 4 * pulse, 0, 7); fctx.fill();
    fctx.fillStyle = st.light ? "#fff4dc" : "#fffaf0"; fctx.beginPath(); fctx.arc(x, y, r * 0.55, 0, 7); fctx.fill();
  }
  for (const b of st.world.bodies) {
    if (!b.alive) continue;
    const [x, y] = toScreen(b.x, b.y);
    fctx.fillStyle = col(b.hue, 0.25); fctx.beginPath(); fctx.arc(x, y, 7, 0, 7); fctx.fill();
    fctx.fillStyle = col(b.hue, 1, st.light ? 40 : 80); fctx.beginPath(); fctx.arc(x, y, 2.6, 0, 7); fctx.fill();
  }
  if (st.drag) drawAim();
}

// Slingshot: pull back from where you pressed; the dotted arc is the predicted path.
function drawAim() {
  const { x0, y0, x1, y1 } = st.drag;
  if (st.tool === "star") return;
  const [vx, vy] = launchVelocity();
  fctx.strokeStyle = col(st.hue, 0.8); fctx.lineWidth = 1.5; fctx.setLineDash([2, 5]);
  fctx.beginPath(); fctx.moveTo(x0, y0); fctx.lineTo(x1, y1); fctx.stroke(); fctx.setLineDash([]);
  const [wx, wy] = toWorld(x0, y0);
  const copies = mirrored(st.world, wx, wy, vx, vy, st.mirror);
  const ghost = { stars: st.world.stars, bodies: copies.map((c) => ({ ...c, alive: true, age: 0 })), t: 0 };
  for (let i = 0; i < 160 && ghost.bodies.some((b) => b.alive); i++) {
    for (let k = 0; k < 3; k++) step(ghost, 0.35);
    if (i % 2) continue;
    ghost.bodies.forEach((b, j) => {
      if (!b.alive) return;
      const [px, py] = toScreen(b.x, b.y);
      fctx.fillStyle = col(copyHue(j), 0.9);
      fctx.globalAlpha = (1 - i / 170) * (j ? 0.55 : 1); fctx.beginPath(); fctx.arc(px, py, j ? 1.2 : 1.6, 0, 7); fctx.fill();
    });
  }
  fctx.globalAlpha = 1;
  copies.forEach((c, j) => {
    const [px, py] = toScreen(c.x, c.y);
    fctx.fillStyle = col(copyHue(j), 1); fctx.beginPath(); fctx.arc(px, py, j ? 3.5 : 5, 0, 7); fctx.fill();
  });
}

function launchVelocity() {
  const { x0, y0, x1, y1 } = st.drag;
  const k = 0.06 / st.scale;
  return [(x0 - x1) * k, (y0 - y1) * k];
}

// ---------- loop ----------
let last = performance.now();
function frame(t) {
  const dt = Math.min(50, t - last); last = t;
  if (!st.paused && st.world) {
    const prev = st.world.bodies.map((b) => [b.x, b.y]);
    const n = Math.max(1, Math.round((dt / 16.7) * 8 * st.speed));
    for (let i = 0; i < n; i++) step(st.world, 0.3);
    weave(prev, dt);
    if (st.world.bodies.length > MAX_BODIES) st.world.bodies = st.world.bodies.filter((b) => b.alive);
  }
  drawFx(t);
  requestAnimationFrame(frame);
}

// ---------- input ----------
fx.addEventListener("pointerdown", (e) => {
  if (st.drag) return; // one finger at a time; a pinch must not launch a stray planet
  fx.setPointerCapture(e.pointerId);
  st.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY, t: performance.now() };
});
fx.addEventListener("pointermove", (e) => { if (st.drag?.id === e.pointerId) { st.drag.x1 = e.clientX; st.drag.y1 = e.clientY; } });
function dropInOrbit(wx, wy) {
  const [ax, ay] = accel(st.world, wx, wy), a = Math.hypot(ax, ay) || 1;
  const near = st.world.stars.reduce((m, s) => Math.min(m, Math.hypot(s.x - wx, s.y - wy)), Infinity);
  const v = Math.sqrt(a * (Number.isFinite(near) ? near : 1));
  return [(-ay / a) * v, (ax / a) * v];
}
// Mirrored copies share a family of colours instead of one flat hue.
const copyHue = (i) => (st.hue + i * 9) % 360;
function spawn(wx, wy, vx, vy) {
  mirrored(st.world, wx, wy, vx, vy, st.mirror).forEach((c, i) => spawnOne(c, copyHue(i)));
  st.hue = (st.hue + 23) % 360;
}
function spawnOne({ x, y, vx, vy }, hue) {
  if (st.world.bodies.length >= MAX_BODIES) st.world.bodies = st.world.bodies.filter((b) => b.alive);
  if (st.world.bodies.length >= MAX_BODIES) st.world.bodies.shift(); // oldest makes room
  addBody(st.world, x, y, vx, vy, hue);
}
const release = (e) => {
  if (!st.drag || (e && e.pointerId !== st.drag.id)) return;
  const d = st.drag;
  if (st.tool === "star") {
    const [wx, wy] = toWorld(d.x1, d.y1);
    if (st.world.stars.length < 8) addStar(st.world, wx, wy, 1);
  } else {
    const [wx, wy] = toWorld(d.x0, d.y0);
    // A tap (small move, or short press with little move) drops into orbit; anything else is a fling.
    const moved = Math.hypot(d.x1 - d.x0, d.y1 - d.y0);
    const tap = moved < 12 || (moved < 24 && performance.now() - d.t < 200);
    const [vx, vy] = tap ? dropInOrbit(wx, wy) : launchVelocity();
    spawn(wx, wy, vx, vy);
  }
  st.drag = null; st.preset = null; syncPresetUI(); updateCount(); writeHash();
};
fx.addEventListener("pointerup", release);
fx.addEventListener("pointercancel", (e) => { if (st.drag?.id === e.pointerId) st.drag = null; });

// ---------- UI ----------
function syncPresetUI() {
  for (const b of $("presets").children) { const on = b.dataset.p === st.preset; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }
}
function syncToolUI() {
  for (const b of $("tools").children) { const on = b.dataset.t === st.tool; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }
}
function syncMirrorUI() {
  const on = st.mirror > 1, b = $("mirror");
  b.textContent = on ? `Mirror ×${st.mirror}` : "Mirror";
  b.classList.toggle("on", on);
  b.setAttribute("aria-label", on ? `Mirror: each launch makes ${st.mirror} planets` : "Mirror: off");
}
function updateCount() {
  const n = st.world.bodies.filter((b) => b.alive).length;
  $("count").textContent = `${n} planet${n === 1 ? "" : "s"} · ${st.world.stars.length} star${st.world.stars.length === 1 ? "" : "s"}`;
}
function applyTheme() {
  document.documentElement.dataset.theme = st.light ? "light" : "dark";
  themeLabel();
  paintSky(); clearLoom();
}

for (const [k, p] of Object.entries(PRESETS)) {
  const b = document.createElement("button");
  b.className = "pill"; b.dataset.p = k; b.textContent = p.label;
  b.onclick = () => loadPreset(k);
  $("presets").append(b);
}
for (const b of $("tools").children) b.onclick = () => { st.tool = b.dataset.t; syncToolUI(); };
$("mirror").onclick = () => { st.mirror = MIRRORS[(MIRRORS.indexOf(st.mirror) + 1) % MIRRORS.length]; syncMirrorUI(); writeHash(); };
$("pause").onclick = () => { st.paused = !st.paused; $("pause").textContent = st.paused ? "Play" : "Pause"; $("pause").setAttribute("aria-pressed", String(st.paused)); };
$("clear").onclick = () => { load(addStar(makeWorld(), 0, 0, 1.2)); writeHash(); };
function themeLabel() { const next = st.light ? "Dark" : "Light"; $("theme").textContent = next; $("theme").setAttribute("aria-label", `Switch to ${next.toLowerCase()} theme`); }
$("theme").onclick = () => { st.light = !st.light; st.themeSet = true; applyTheme(); writeHash(); };
$("share").onclick = async () => {
  writeHash();
  try { await navigator.clipboard.writeText(location.href); $("share").textContent = "Copied"; }
  catch { $("share").textContent = "Link in URL"; }
  setTimeout(() => ($("share").textContent = "Share"), 1400);
};
$("trail").oninput = (e) => { st.fade = 0.05 * Math.pow(1 - e.target.value / 100, 2) + 0.0015; };
$("speed").oninput = (e) => { st.speed = +e.target.value; };
setInterval(updateCount, 500);

addEventListener("keydown", (e) => {
  if (e.target.closest("input,button") || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  // Holding a toggle key must not flicker it; holding P keeps adding planets on purpose.
  if (e.repeat && k !== "p" && k !== "Enter") { if (k === " ") e.preventDefault(); return; }
  if (k === " ") { e.preventDefault(); $("pause").click(); }
  else if (k === "p" || k === "Enter") {
    const s = st.world.stars[Math.floor(Math.random() * st.world.stars.length)];
    if (!s) return;
    const a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 160;
    const wx = s.x + Math.cos(a) * r, wy = s.y + Math.sin(a) * r;
    spawn(wx, wy, ...dropInOrbit(wx, wy));
    st.preset = null; syncPresetUI(); updateCount(); writeHash();
  }
  else if (k === "c") $("clear").click();
  else if (k === "m") $("mirror").click();
  else if (k === "t") $("theme").click();
  else if (k === "s") { st.tool = st.tool === "star" ? "fling" : "star"; syncToolUI(); }
  else if (/^[1-5]$/.test(k)) loadPreset(Object.keys(PRESETS)[+k - 1]);
  else if (k === "[" || k === "]") loadPreset(cyclePreset(st.preset, k === "]" ? 1 : -1));
});
addEventListener("hashchange", () => { if (location.hash !== st.selfHash) { readHash(); applyTheme(); } });
// Phones fire resize when the address bar slides; only clear trails on a real size change.
addEventListener("resize", () => { if (Math.abs(innerWidth - st.W) > 2 || Math.abs(innerHeight - st.H) > 120) resize(); });

readHash();
syncToolUI();
document.documentElement.dataset.theme = st.light ? "light" : "dark";
themeLabel();
resize();
requestAnimationFrame(frame);
