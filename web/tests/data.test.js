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

test("comparison videos name other techniques and appear on each page they compare", () => {
  for (const t of TECHNIQUES) {
    for (const c of t.comparisons || []) {
      assert.match(c.youtube, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/, t.name);
      assert.ok(c.with.length > 0, t.name);
      for (const other of c.with) {
        assert.notEqual(other, t.name, `${t.name} compares with itself`);
        const partner = BY_NAME.get(other);
        assert.ok(partner, `${t.name}: unknown technique ${other}`);
        assert.ok((partner.comparisons || []).some((p) => p.youtube === c.youtube && p.with.includes(t.name)),
          `${other} lacks the comparison with ${t.name}`);
      }
    }
  }
  assert.equal(BY_NAME.get("De-ashi-harai").comparisons.length, 2);
});
