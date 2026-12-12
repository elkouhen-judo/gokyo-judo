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

// Runs the built service worker against in-memory caches.
function loadWorker(cacheContents) {
  const stores = new Map(Object.entries(cacheContents).map(([name, entries]) => [name, new Map(Object.entries(entries))]));
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      match: async (req) => store.get(new URL(typeof req === "string" ? req : req.url, "http://app.test").pathname),
      put: async (req, res) => store.set(new URL(req.url).pathname, res),
      delete: async (req) => store.delete(new URL(typeof req === "string" ? req : req.url, "http://app.test").pathname),
      keys: async () => [...store.keys()].map((path) => ({ url: `http://app.test${path}` })),
    };
  };
  const caches = {
    open,
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    match: async (req) => {
      for (const name of stores.keys()) { const hit = await (await open(name)).match(req); if (hit) return hit; }
      return undefined;
    },
  };
  const listeners = {};
  const self = { location: new URL("http://app.test/sw.js"), addEventListener: (type, fn) => { listeners[type] = fn; }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
  new Function("self", "caches", "fetch", "Response", sw)(self, caches, async () => { throw new Error("offline"); }, Response);
  return { listeners, stores };
}

test("the current version's files win over an older copy kept at runtime", async () => {
  const version = sw.match(/const VERSION = "(\w+)"/)[1];
  const { listeners } = loadWorker({
    "gokyo-runtime": { "/techniques.json": "old" },
    [`gokyo-shell-${version}`]: { "/techniques.json": "new" },
  });
  let answer;
  listeners.fetch({ request: { method: "GET", url: "http://app.test/techniques.json", mode: "cors" }, respondWith: (p) => { answer = p; } });
  assert.equal(await answer, "new");
});
