import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { hasPhoto } from "../logic.js";

execFileSync("node", ["scripts/build.mjs"]);
const TECHNIQUES = JSON.parse(readFileSync("techniques.json", "utf8"));
const html = readFileSync("dist/index.html", "utf8");
const sw = readFileSync("dist/sw.js", "utf8");
const precache = JSON.parse(sw.match(/const PRECACHE = (\[[\s\S]*?\]);/)[1]);

test("build subsets the kanji font to the techniques' kanji", () => {
  assert.doesNotMatch(html, /KANJI_SUBSET/);
  assert.match(html, new RegExp(`text=[^"]*${encodeURIComponent("払")}`));
});

test("service worker precaches the shell, the data and every photo", () => {
  assert.doesNotMatch(sw, /__VERSION__|__PRECACHE__/);
  for (const url of ["/", "/app.js", "/logic.js", "/views.js", "/tokens.css", "/styles.css", "/techniques.json", "/manifest.webmanifest"]) {
    assert.ok(precache.includes(url), url);
  }
  for (const t of TECHNIQUES.filter(hasPhoto)) {
    const name = t.name.toLowerCase();
    assert.ok(precache.includes(`/assets/techniques/${name}.jpg`), name);
    assert.ok(precache.includes(`/assets/techniques/thumbs/${name}.jpg`), name);
  }
  assert.ok(!precache.includes("/sw.js"));
  for (const url of precache) assert.ok(existsSync("dist" + (url === "/" ? "/index.html" : url)), url);
});

test("manifest makes the app installable", () => {
  const manifest = JSON.parse(readFileSync("dist/manifest.webmanifest", "utf8"));
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/");
  const sizes = manifest.icons.map((i) => `${i.sizes} ${i.purpose}`);
  assert.ok(sizes.includes("192x192 any") && sizes.includes("512x512 any") && sizes.includes("512x512 maskable"));
  for (const icon of manifest.icons) assert.ok(existsSync("dist" + icon.src), icon.src);
  assert.match(html, /<link rel="manifest" href="\/manifest.webmanifest">/);
  assert.match(html, /apple-touch-icon/);
});
