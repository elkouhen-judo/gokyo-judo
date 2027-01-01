import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { GROUND_CATEGORIES } from "../logic.js";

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

test("comparison videos name known techniques and appear on each page they compare", () => {
  for (const t of TECHNIQUES) {
    for (const c of t.comparisons || []) {
      assert.match(c.youtube, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/, t.name);
      assert.ok(c.techniques.length > 1 && c.techniques.includes(t.name), t.name);
      for (const name of c.techniques) {
        const other = BY_NAME.get(name);
        assert.ok(other, `${t.name}: unknown technique ${name}`);
        assert.ok(
          (other.comparisons || []).some(
            (p) => p.youtube === c.youtube && p.techniques.join() === c.techniques.join()
          ),
          `${name} lacks the same comparison as ${t.name}`
        );
      }
    }
  }
  assert.equal(BY_NAME.get("De-ashi-harai").comparisons.length, 2);
});

test("every technique belongs to a grade and carries no photo", () => {
  for (const t of TECHNIQUES) {
    assert.ok([1, 2, 3].includes(t.dan), `${t.name}: dan`);
    assert.ok(!("photo" in t), `${t.name}: no photo field`);
  }
  // The FFJudo photos are not ours to publish: none may ship.
  assert.ok(!existsSync("assets/techniques"), "assets/techniques must not exist");
  assert.equal(TECHNIQUES.filter((t) => t.dan === 1).length, 35);
});

test("the 2e dan line has its 29 techniques", () => {
  const line = TECHNIQUES.filter((t) => t.dan === 2);
  assert.equal(line.length, 29);
  assert.equal(line.filter((t) => !GROUND_CATEGORIES.has(t.category)).length, 19);
  assert.equal(BY_NAME.get("Tsuri-goshi").kanji, "釣腰");
  assert.equal(BY_NAME.get("O-guruma").kanji, "大車");
});

test("the 3e dan line has its 26 techniques", () => {
  const line = TECHNIQUES.filter((t) => t.dan === 3);
  assert.equal(line.length, 26);
  assert.equal(line.filter((t) => !GROUND_CATEGORIES.has(t.category)).length, 17);
  assert.equal(BY_NAME.get("Yama-arashi").kanji, "山嵐");
});

test("every grade covers all seven families", () => {
  for (const dan of [1, 2, 3]) {
    assert.equal(
      new Set(TECHNIQUES.filter((t) => t.dan === dan).map((t) => t.category)).size,
      7,
      `dan ${dan}`
    );
  }
});
