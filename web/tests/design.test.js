// Guards the « Tatami » design system: components use tokens, tokens exist.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const TOKENS = read("../tokens.css");
const STYLES = read("../styles.css");
const APP = read("../app.js");
const VIEWS = read("../views.js");
// Global tokens, plus variables a component scopes to itself in styles.css (--player-bar)
// or receives from views.js through its style attribute (--belt).
const defined = new Set([...(TOKENS + STYLES + VIEWS).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));

test("components use no raw colours", () => {
  const css = STYLES.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.deepEqual(css.match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi), null);
});

test("every token used by components and pages is defined", () => {
  const used = [...(STYLES + APP + VIEWS).matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
  // A name ending in "-" is a prefix completed at run time (var(--belt-${belt})), checked below.
  assert.deepEqual([...new Set(used)].filter((t) => !t.endsWith("-") && !defined.has(t)), []);
});

test("every family belt has a colour token", async () => {
  const { FAMILY_BELTS } = await import("../logic.js");
  for (const belt of Object.values(FAMILY_BELTS)) assert.ok(defined.has(`--belt-${belt}`), belt);
});

test("components never reach for primitives", () => {
  assert.deepEqual(STYLES.match(/var\(--p-/g), null);
});

test("the dark theme overrides the same tokens in both places", () => {
  const block = (re) => [...TOKENS.match(re)[1].matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]).sort();
  const forced = block(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/);
  const system = block(/:root:not\(\[data-theme="light"\]\)\s*\{([^}]*)\}/);
  assert.deepEqual(forced, system);
});

test("labels avoid shouty caps", () => {
  assert.doesNotMatch(STYLES, /text-transform:\s*uppercase/);
});
