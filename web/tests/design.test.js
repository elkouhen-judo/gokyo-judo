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
const defined = new Set(
  [...(TOKENS + STYLES + VIEWS).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])
);

test("components use no raw colours", () => {
  const css = STYLES.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.deepEqual(css.match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi), null);
});

test("every token used by components and pages is defined", () => {
  const used = [...(STYLES + APP + VIEWS).matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
  // A name ending in "-" is a prefix completed at run time (var(--belt-${belt})), checked below.
  assert.deepEqual(
    [...new Set(used)].filter((t) => !t.endsWith("-") && !defined.has(t)),
    []
  );
});

test("every family belt has a colour token", async () => {
  const { FAMILY_BELTS } = await import("../logic.js");
  for (const belt of Object.values(FAMILY_BELTS)) assert.ok(defined.has(`--belt-${belt}`), belt);
});

test("components never reach for primitives", () => {
  assert.deepEqual(STYLES.match(/var\(--p-/g), null);
});

test("there is one night theme, whatever the phone's preference", () => {
  assert.doesNotMatch(
    TOKENS + STYLES + APP + read("../index.html"),
    /data-theme|dataset\.theme|prefers-color-scheme/
  );
  assert.match(TOKENS, /color-scheme: dark;/);
});

// Resolves a token to its hex value, then compares luminances (WCAG 2).
const hex = (token) => {
  const value = TOKENS.match(new RegExp(`${token}:\\s*([^;]+);`))[1];
  return value.startsWith("var(") ? hex(value.slice(4, -1)) : value;
};
const luminance = (token) =>
  hex(token)
    .match(/[0-9a-f]{2}/gi)
    .map((c) => parseInt(c, 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("texts and belts stay readable on the night backgrounds", () => {
  for (const bg of ["--color-bg", "--color-surface", "--color-raised", "--color-control"]) {
    for (const text of ["--color-text", "--color-text-muted"])
      assert.ok(contrast(text, bg) >= 4.5, `${text} on ${bg}`);
  }
  assert.ok(contrast("--color-on-primary", "--color-primary") >= 4.5);
  for (const belt of ["yellow", "orange", "green", "blue", "brown", "black", "red"]) {
    assert.ok(contrast(`--belt-${belt}`, "--color-surface") >= 3, belt);
  }
});

test("the look shared with Ayumi and Tanren is respected", () => {
  const theme = JSON.parse(read("../../socle/theme.json"));
  const couleurs = {
    fond: hex("--color-bg"),
    carte: hex("--color-surface"),
    menu: hex("--color-raised"),
    bouton: hex("--color-control"),
    texte: hex("--color-text"),
    texteDoux: hex("--color-text-muted"),
    contour: hex("--color-border-strong")
  };
  for (const [nom, valeur] of Object.entries(theme.couleurs))
    assert.equal(couleurs[nom].toLowerCase(), valeur, nom);
  const px = (token) => parseFloat(TOKENS.match(new RegExp(`${token}:\\s*([^;]+);`))[1]) * 16;
  assert.equal(px("--step-title"), theme.taillesPx.titre);
  assert.equal(px("--step-tab"), theme.taillesPx.onglet);
  assert.ok(TOKENS.includes(`--font-ui: "${theme.police}"`));
});

test("labels avoid shouty caps", () => {
  assert.doesNotMatch(STYLES, /text-transform:\s*uppercase/);
});
