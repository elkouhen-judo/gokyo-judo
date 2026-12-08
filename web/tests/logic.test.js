import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  GROUND_CATEGORIES, answerPhoto, categoriesOf, currentPhoto, drawByCategory,
  extractYoutubeId, familyComparisons, filterTechniques, imagePath, newPhotoDeck, revealPhoto, techniquesOf,
} from "../logic.js";

const TECHNIQUES = JSON.parse(readFileSync(new URL("../../techniques.json", import.meta.url)));
const CATS = categoriesOf(TECHNIQUES);

test("every technique has a photo and thumbnail", () => {
  for (const t of TECHNIQUES) {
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
  assert.throws(() => drawByCategory(TECHNIQUES, standing, 2));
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

test("a family lists each comparison once, with every technique it shows", () => {
  const ashi = familyComparisons(techniquesOf(TECHNIQUES, "Ashi waza"));
  assert.equal(ashi.length, 3);
  assert.equal(new Set(ashi.map((c) => c.youtube)).size, 3);
  const deashi = ashi.filter((c) => c.names.includes("De-ashi-harai"));
  assert.deepEqual(deashi.map((c) => c.names.length), [2, 2]);
  assert.deepEqual(familyComparisons(techniquesOf(TECHNIQUES, "Koshi waza")).map((c) => c.names), [["Uki-goshi", "O-goshi"]], "Kodokan order");
  assert.deepEqual(familyComparisons(techniquesOf(TECHNIQUES, "Shime waza")), []);
});

test("a search keeps comparisons of the techniques it finds", () => {
  const found = familyComparisons(filterTechniques(TECHNIQUES, "hiza"));
  assert.deepEqual(found.map((c) => c.names.sort()), [["Hiza-guruma", "Sasae-tsurikomi-ashi"]]);
});
