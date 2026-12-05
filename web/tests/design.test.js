// Guards the « Tatami » design system: components use tokens, tokens exist.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const TOKENS = read("../tokens.css");
const STYLES = read("../styles.css");
const APP = read("../app.js");
// Global tokens, plus variables a component scopes to itself in styles.css (e.g. --player-bar).
const defined = new Set([...(TOKENS + STYLES).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));

test("components use no raw colours", () => {
  const css = STYLES.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.deepEqual(css.match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi), null);
});

test("every token used by components and pages is defined", () => {
  const used = [...(STYLES + APP).matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(used)].filter((t) => !defined.has(t)), []);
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
