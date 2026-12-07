import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const TECHNIQUES = JSON.parse(readFileSync(new URL("../../techniques.json", import.meta.url)));
const BY_NAME = new Map(TECHNIQUES.map((t) => [t.name, t]));

test("every technique is complete", () => {
  for (const t of TECHNIQUES) {
    for (const field of ["category", "name", "kanji", "youtube", "description"]) {
      assert.ok(String(t[field] || "").trim(), `${t.name}: ${field}`);
    }
  }
  assert.equal(BY_NAME.size, TECHNIQUES.length, "names are unique");
});

test("known kanji", () => {
  assert.equal(BY_NAME.get("Harai-goshi").kanji, "払腰");
  assert.equal(BY_NAME.get("Uchi-mata").kanji, "内股");
});

test("every description starts with the translated name", () => {
  for (const t of TECHNIQUES) assert.match(t.description, /^[^:]+ : \S/, t.name);
});
