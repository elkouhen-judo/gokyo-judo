import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  GRADES, GROUND_CATEGORIES, answerPhoto, categoriesOf, currentPhoto, drawByCategory,
  extractYoutubeId, filterTechniques, gradesOf, hasPhoto, imagePath, newPhotoDeck, ofGrade,
  ofDan, parseDan, revealPhoto, techniquesOf, upToGrade,
} from "../logic.js";

const TECHNIQUES = JSON.parse(readFileSync(new URL("../../techniques.json", import.meta.url)));
const CATS = categoriesOf(TECHNIQUES);

test("every technique has a photo and thumbnail, unless it says it has none", () => {
  for (const t of TECHNIQUES.filter(hasPhoto)) {
    assert.ok(existsSync("." + imagePath(t.name)), t.name);
    assert.ok(existsSync("." + imagePath(t.name, true)), t.name);
  }
});

test("youtube ids from watch, youtu.be and shorts", () => {
  assert.equal(extractYoutubeId("https://www.youtube.com/watch?v=abc123&t=3"), "abc123");
  assert.equal(extractYoutubeId("https://youtu.be/xyz789"), "xyz789");
  assert.equal(extractYoutubeId("https://www.youtube.com/shorts/sh0rt/"), "sh0rt");
});

test("search ignores case, accents and dashes", () => {
  const names = (q) => filterTechniques(TECHNIQUES, q).map((t) => t.name);
  assert.ok(names("o soto").includes("O-soto-gari"));
  assert.ok(names("HARAÏ").includes("Harai-goshi"));
  assert.equal(filterTechniques(TECHNIQUES, "  ").length, TECHNIQUES.length);
  assert.equal(filterTechniques(TECHNIQUES, "zzz").length, 0);
});

test("similar techniques sit next to each other", () => {
  const list = techniquesOf(TECHNIQUES, "Ashi waza").map((t) => t.name);
  assert.deepEqual(list.slice(0, 4), ["O-soto-gari", "Ko-soto-gari", "O-uchi-gari", "Ko-uchi-gari"]);
  const shime = techniquesOf(TECHNIQUES, "Shime waza").map((t) => t.name);
  assert.deepEqual(shime.slice(0, 3), ["Nami-juji-jime", "Gyaku-juji-jime", "Kata-juji-jime"]);
});

test("exam draw covers every family without duplicates", () => {
  const standing = CATS.filter((c) => !GROUND_CATEGORIES.has(c));
  const ground = CATS.filter((c) => GROUND_CATEGORIES.has(c));
  for (let i = 0; i < 200; i++) {
    for (const [cats, n] of [[standing, 6], [ground, 4]]) {
      const draw = drawByCategory(TECHNIQUES, cats, n);
      assert.equal(draw.length, n);
      assert.equal(new Set(draw).size, n);
      for (const c of cats) assert.ok(draw.some((t) => t.category === c));
    }
  }
  const two = drawByCategory(TECHNIQUES, standing, 2);
  assert.equal(two.length, 2);
  assert.equal(new Set(two.map((t) => t.category)).size, 2);
});

test("photo deck flow", () => {
  let deck = newPhotoDeck(TECHNIQUES);
  assert.equal(deck.order.length, TECHNIQUES.length);
  assert.equal(new Set(deck.order).size, TECHNIQUES.length);
  const first = currentPhoto(deck);
  deck = revealPhoto(deck);
  assert.ok(deck.revealed);
  deck = answerPhoto(deck, true);
  assert.deepEqual(deck.known, [first]);
  assert.equal(deck.revealed, false);
  while (currentPhoto(deck) !== null) deck = answerPhoto(deck, false);
  assert.equal(deck.review.length, TECHNIQUES.length - 1);
  assert.equal(answerPhoto(deck, true), deck);
});

test("stepTechnique moves through the families as one sequence", async () => {
  const { stepTechnique } = await import("../logic.js");
  const first = techniquesOf(TECHNIQUES, CATS[0]);
  const second = techniquesOf(TECHNIQUES, CATS[1]);
  const last = techniquesOf(TECHNIQUES, CATS.at(-1));
  assert.deepEqual(stepTechnique(TECHNIQUES, CATS, CATS[0], first[0].name, 1), { category: CATS[0], name: first[1].name });
  assert.deepEqual(stepTechnique(TECHNIQUES, CATS, CATS[0], first.at(-1).name, 1), { category: CATS[1], name: second[0].name });
  assert.deepEqual(stepTechnique(TECHNIQUES, CATS, CATS[1], second[0].name, -1), { category: CATS[0], name: first.at(-1).name });
  assert.deepEqual(stepTechnique(TECHNIQUES, CATS, CATS.at(-1), last.at(-1).name, 1), { category: CATS[0], name: first[0].name });
  assert.deepEqual(stepTechnique(TECHNIQUES, CATS, CATS[0], first[0].name, -1), { category: CATS.at(-1), name: last.at(-1).name });
});


const FIX = [
  { name: "A", category: "Koshi waza", dan: 1 }, { name: "B", category: "Te waza", dan: 1 },
  { name: "C", category: "Koshi waza", dan: 2, photo: false }, { name: "D", category: "Ashi waza", dan: 2 },
  { name: "E", category: "Sutemi waza", dan: 2 },
];

test("grades present in the data", () => {
  assert.deepEqual(gradesOf(FIX), [1, 2]);
  assert.deepEqual(ofGrade(FIX, 2).map((t) => t.name), ["C", "D", "E"]);
  assert.deepEqual(upToGrade(FIX, 2).map((t) => t.name), ["A", "B", "C", "D", "E"]);
  assert.deepEqual(upToGrade(FIX, 1).map((t) => t.name), ["A", "B"]);
});

test("parseDan accepts only an available grade", () => {
  assert.equal(parseDan("2", [1, 2]), 2);
  for (const v of ["3", "9", "abc", "", null, "1.5", " 2"]) assert.equal(parseDan(v, [1, 2]), null, String(v));
});

test("hasPhoto is true unless photo is false", () => {
  assert.equal(hasPhoto(FIX[0]), true);
  assert.equal(hasPhoto(FIX[2]), false);
});

test("a draw smaller than the families takes distinct families", () => {
  const cats = ["Koshi waza", "Te waza", "Ashi waza", "Sutemi waza"];
  for (let i = 0; i < 100; i++) {
    const draw = drawByCategory(FIX, cats, 3);
    assert.equal(draw.length, 3);
    assert.equal(new Set(draw.map((t) => t.category)).size, 3);
  }
});

test("grade table matches the 2026-2027 rules", () => {
  assert.deepEqual([1, 2, 3].map((d) => [GRADES[d].standing, GRADES[d].ground]), [[6, 4], [6, 3], [3, 2]]);
  assert.deepEqual([1, 2, 3].map((d) => GRADES[d].label), ["1er dan", "2e dan", "3e dan"]);
});

test("a saved draw or deck counts only for the grade it was made in", () => {
  const draw = { dan: 2, standing: ["A"], ground: ["B"] };
  assert.equal(ofDan(draw, 2), draw);
  assert.equal(ofDan(draw, 1), null);
  assert.equal(ofDan({ standing: [], ground: [] }, 1), null, "saved before grades existed");
  assert.equal(ofDan(null, 1), null);
});
