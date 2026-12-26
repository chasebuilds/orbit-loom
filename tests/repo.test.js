import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
const EM = String.fromCharCode(0x2014);
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".git", "media"].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(js|html|css|md|json|yml)$/.test(e.name)) out.push(p);
  }
  return out;
}

test("no em dashes in tracked text files", () => {
  for (const f of walk(root)) assert.ok(!fs.readFileSync(f, "utf8").includes(EM), "em dash in " + f);
});

test("page has the controls the app wires up", () => {
  const html = fs.readFileSync(path.join(root, "docs", "index.html"), "utf8");
  for (const id of ["sky", "loom", "fx", "presets", "tools", "trail", "speed", "pause", "clear", "theme", "share", "count"]) assert.match(html, new RegExp(`id="${id}"`), id);
});

test("fade is banked so the trail layer can reach zero alpha", () => {
  const app = fs.readFileSync(path.join(root, "docs", "js", "app.js"), "utf8");
  assert.match(app, /fadeAcc >= 2 \/ 255/);
  assert.doesNotMatch(app, /aria-live/);
});

test("held toggle keys do not auto-repeat and shortcuts ignore caps lock", () => {
  const app = fs.readFileSync(path.join(root, "docs", "js", "app.js"), "utf8");
  assert.match(app, /if \(e\.repeat && k !== "p" && k !== "Enter"\)/);
  assert.match(app, /e\.key\.toLowerCase\(\)/);
});

test("theme button names the theme it switches to", () => {
  const html = fs.readFileSync(new URL("../docs/index.html", import.meta.url), "utf8");
  const app = fs.readFileSync(new URL("../docs/js/app.js", import.meta.url), "utf8");
  assert.match(html, /id="theme" aria-label="Switch to light theme"/);
  assert.match(app, /setAttribute\("aria-label", `Switch to \$\{next\.toLowerCase\(\)\} theme`\)/);
});

test("C clears the sky like the Clear button and the README says so", () => {
  const app = fs.readFileSync(path.join(root, "docs/js/app.js"), "utf8");
  assert.match(app, /k === "c"\) \$\("clear"\)\.click\(\)/);
  assert.match(fs.readFileSync(path.join(root, "README.md"), "utf8"), /`C` clears the sky/);
});

test("T flips the theme like the Light/Dark button and the README says so", () => {
  const app = fs.readFileSync(path.join(root, "docs/js/app.js"), "utf8");
  assert.match(app, /k === "t"\) \$\("theme"\)\.click\(\)/);
  assert.match(fs.readFileSync(path.join(root, "README.md"), "utf8"), /`T` flips light and dark/);
});
