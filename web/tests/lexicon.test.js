import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LEXICON, baseOf, lexiconOf } from "../lexicon.js";
import { ofGrade } from "../logic.js";

const TECHNIQUES = JSON.parse(readFileSync(new URL("../../techniques.json", import.meta.url)));
const words = (text) => text.toLowerCase().split(/[\s-]+/);

test("every word of every technique and family name is in the lexicon", () => {
  for (const t of TECHNIQUES) {
    for (const w of [...words(t.name), ...words(t.category)]) assert.ok(baseOf(w), `${w} (${t.name}) is missing`);
  }
});

test("each word of a name has a sense written in the technique's kanji", () => {
  for (const t of TECHNIQUES) {
    for (const w of words(t.name)) {
      assert.ok(LEXICON[baseOf(w)].senses.some((s) => t.kanji.includes(s.kanji)), `${w} has no kanji in ${t.name} ${t.kanji}`);
    }
  }
});

test("the lexicon lists a grade's words once, alphabetical, with the forms its names use", () => {
  const first = lexiconOf(ofGrade(TECHNIQUES, 1));
  const list = first.map((e) => e.word);
  const shown = first.map((e) => e.forms[0]);
  assert.deepEqual(shown, [...shown].sort((a, b) => a.localeCompare(b)), "sorted as displayed: gari next to gatame, not under k");
  assert.equal(new Set(list).size, list.length);
  const koshi = first.find((e) => e.word === "koshi");
  assert.deepEqual(koshi.forms, ["koshi", "goshi"]);
  assert.deepEqual(first.find((e) => e.word === "kari").forms, ["gari"]);
  assert.ok(!list.includes("tsubame"), "a 2e dan word stays out of the 1er dan");
  for (const e of first) assert.ok(e.senses.length >= 1, `${e.word} lost its senses`);
});

test("a word written two ways keeps only the kanji of the grade's techniques", () => {
  const kata1 = lexiconOf(ofGrade(TECHNIQUES, 1)).find((e) => e.word === "kata");
  assert.deepEqual(kata1.senses.map((s) => s.kanji).sort(), ["片", "肩"].sort());
  const kata3 = lexiconOf(ofGrade(TECHNIQUES, 3)).find((e) => e.word === "kata");
  assert.deepEqual(kata3.senses.map((s) => s.kanji), ["肩"]);
  const ashi1 = lexiconOf(ofGrade(TECHNIQUES, 1)).find((e) => e.word === "ashi");
  assert.deepEqual(ashi1.senses.map((s) => s.kanji), ["足"]);
});

test("past the 1er dan, the lexicon keeps only the words, or kanji, the grades below lack", () => {
  const second = lexiconOf(ofGrade(TECHNIQUES, 2), ofGrade(TECHNIQUES, 1));
  const added = second.map((e) => e.word);
  assert.ok(added.includes("tsubame") && added.includes("kuzure"));
  assert.ok(!added.includes("koshi") && !added.includes("kari") && !added.includes("waza"), "1er dan words stay in its lexicon");
  const third = lexiconOf(ofGrade(TECHNIQUES, 3), TECHNIQUES.filter((t) => t.dan < 3));
  const ashi = third.find((e) => e.word === "ashi");
  assert.deepEqual(ashi.senses.map((s) => s.kanji), ["脚"], "a known word comes back only with its new kanji");
  assert.ok(!third.some((e) => e.word === "kata"), "kata adds no kanji at the 3e dan");
  // Each grade's lexicon, together, covers every word of every name.
  const all = new Set([1, 2, 3].flatMap((d) => lexiconOf(ofGrade(TECHNIQUES, d), TECHNIQUES.filter((t) => t.dan < d)).map((e) => e.word)));
  for (const t of TECHNIQUES) for (const w of words(t.name)) assert.ok(all.has(baseOf(w)), w);
});
