import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

test("build subsets the kanji font to the techniques' kanji", () => {
  execFileSync("node", ["scripts/build.mjs"]);
  const html = readFileSync("dist/index.html", "utf8");
  assert.doesNotMatch(html, /KANJI_SUBSET/);
  assert.match(html, new RegExp(`text=[^"]*${encodeURIComponent("払")}`));
});
