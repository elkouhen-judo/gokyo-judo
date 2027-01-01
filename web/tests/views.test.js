import { test } from "node:test";
import assert from "node:assert/strict";
import {
  splitDescription,
  techComparisonsHtml,
  embedUrl,
  esc,
  gradePickerHtml,
  lexiconHtml,
  lexiconIntro,
  posterHtml,
  routeKey,
  sealHtml,
  segmentsHtml,
  selectionUrl,
  tabBarHtml,
  techCardHtml
} from "../views.js";

const HARAI = {
  name: "Harai-goshi",
  kanji: "払腰",
  youtube: "https://www.youtube.com/watch?v=abc123",
  description: "Balaie <la> jambe"
};

test("segments mark done and current techniques", () => {
  const html = segmentsHtml(6, 2);
  assert.equal(html.match(/class="seam/g).length, 6);
  assert.equal(html.match(/is-done/g).length, 2);
  assert.equal(html.match(/is-current/g).length, 1);
  assert.equal(segmentsHtml(1, 0).match(/is-current/g).length, 1);
});

test("poster shows name and escaped description over the video thumbnail", () => {
  const html = posterHtml(HARAI);
  assert.match(html, /data-video="abc123"/);
  assert.match(html, /Harai goshi/);
  assert.doesNotMatch(html, /assets\/techniques/);
  assert.match(html, /i\.ytimg\.com\/vi\/abc123\/hqdefault\.jpg/);
  assert.match(html, /Balaie &lt;la&gt; jambe/);
  assert.doesNotMatch(posterHtml(HARAI, { withText: false }), /poster-text/);
});

const DEASHI = {
  name: "De-ashi-harai",
  youtube: "https://www.youtube.com/watch?v=abc123",
  description: "x",
  comparisons: [
    {
      youtube: "https://www.youtube.com/watch?v=ZnnHko8sIQ4",
      techniques: ["De-ashi-harai", "Ko-soto-gari"]
    },
    {
      youtube: "https://www.youtube.com/watch?v=vLY_vhlLh0I",
      techniques: ["De-ashi-harai", "<i>Okuri</i>"]
    }
  ]
};

test("the Techniques poster offers each comparison, outside the poster button", () => {
  const html = posterHtml(DEASHI, { comparisons: true });
  assert.match(html, /<button type="button" class="compare" data-video="ZnnHko8sIQ4"/);
  assert.match(html, /Comparer avec Ko soto gari/);
  assert.match(html, /Comparer avec &lt;i&gt;Okuri&lt;\/i&gt;/);
  assert.ok(
    html.indexOf('class="compare"') > html.indexOf("</button>"),
    "not nested in the poster"
  );
  assert.doesNotMatch(posterHtml(DEASHI), /class="compare"/);
  assert.doesNotMatch(
    posterHtml({ ...DEASHI, comparisons: undefined }, { comparisons: true }),
    /compare/
  );
});

test("a Référentiel card links each comparison to the Techniques page, which plays it", () => {
  const html = techComparisonsHtml(DEASHI, "/?category=Ashi+waza&technique=De-ashi-harai");
  assert.equal(html.match(/<a class="compare-link"/g).length, 2);
  assert.match(
    html,
    /href="\/\?category=Ashi\+waza&amp;technique=De-ashi-harai&amp;video=ZnnHko8sIQ4"/
  );
  assert.match(html, /i\.ytimg\.com\/vi\/vLY_vhlLh0I\/mqdefault\.jpg/);
  assert.match(html, /<b>Ko soto gari<\/b>/);
  assert.doesNotMatch(html, /class="player"/, "no video plays inside the Référentiel");
  assert.equal(techComparisonsHtml({ name: "Uchi-mata" }, "/"), "");
});

test("poster escapes hostile names", () => {
  const html = posterHtml({ ...HARAI, name: "<b>O'goshi</b>" });
  assert.doesNotMatch(html, /<b>O/);
  assert.match(html, /&lt;b&gt;O&#39;goshi/);
});

test("embed autoplays inline and listens for the end of the video", () => {
  const url = embedUrl("abc123", "https://gokyo.test");
  assert.match(url, /youtube-nocookie\.com\/embed\/abc123\?autoplay=1/);
  assert.match(url, /playsinline=1/);
  assert.match(url, /enablejsapi=1/);
  assert.match(url, /origin=https%3A%2F%2Fgokyo\.test/);
});

test("seal writes the kanji, and nothing without kanji", () => {
  assert.match(sealHtml("払腰", "l"), /class="seal seal-l" lang="ja">払腰</);
  assert.equal(sealHtml(""), "");
  assert.equal(esc(null), "");
});

test("tab bar follows the revision path, with the current tab marked", () => {
  const html = tabBarHtml("ref");
  const labels = [...html.matchAll(/<span>([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(labels, ["Référentiel", "Techniques", "Lexique", "Défi"]);
  assert.equal(html.match(/aria-current="page"/g).length, 1);
  assert.match(html, /<a class="tab-link is-current" href="\/referentiel"/);
});

test("routes, including the legacy Streamlit paths", () => {
  assert.equal(routeKey("/"), "home");
  assert.equal(routeKey("/Referentiel/"), "ref");
  assert.equal(routeKey("/lexique"), "lexicon");
  assert.equal(routeKey("/Defi_UV2"), "uv2");
  assert.equal(routeKey("/design"), "design");
  assert.equal(routeKey("/a-propos"), "about");
  assert.equal(routeKey("/A-propos/"), "about");
  assert.equal(routeKey("/nope"), "home");
});

test("each family wears its own belt colour", async () => {
  const { FAMILY_BELTS } = await import("../logic.js");
  const { beltHtml } = await import("../views.js");
  assert.equal(new Set(Object.values(FAMILY_BELTS)).size, Object.keys(FAMILY_BELTS).length);
  assert.match(beltHtml("Koshi waza"), /--belt: var\(--belt-yellow\)/);
  assert.match(beltHtml("Famille inconnue"), /--belt-black/);
});

test("splitDescription separates the translated name from the explanation", () => {
  assert.deepEqual(splitDescription("Hanche balayée : tori charge uke."), {
    lead: "Hanche balayée",
    body: "Tori charge uke."
  });
  assert.deepEqual(splitDescription("Sans titre."), { lead: "", body: "Sans titre." });
  assert.deepEqual(splitDescription(""), { lead: "", body: "" });
});

test("grade picker is one select, hidden with a single grade, on the current grade", () => {
  assert.equal(gradePickerHtml([1], 1), "");
  const html = gradePickerHtml([1, 2, 3], 2);
  assert.equal(html.match(/<select/g).length, 1);
  assert.match(html, /data-grade-pick/);
  assert.match(html, /aria-label="Grade"/);
  assert.equal(html.match(/<option/g).length, 3);
  assert.match(html, /<option value="2" selected>2e dan<\/option>/);
  assert.match(html, /<option value="1">1er dan<\/option>/);
  assert.match(gradePickerHtml([1, 2], 1, "on-media"), /class="grade-pick on-media"/);
});

test("selection links carry the grade only beyond the 1er dan", () => {
  assert.equal(
    selectionUrl("Ashi waza", "O-soto-gari", 1),
    "/?category=Ashi+waza&technique=O-soto-gari"
  );
  assert.equal(
    selectionUrl("Ashi waza", "O-guruma", 2),
    "/?category=Ashi+waza&technique=O-guruma&dan=2"
  );
});

const KOSHI = {
  word: "koshi",
  forms: ["koshi", "goshi"],
  senses: [
    {
      kanji: "腰",
      fr: "hanche",
      example: { technique: { name: "Hane-goshi", category: "Koshi waza", dan: 2 } }
    }
  ]
};
const KATA = {
  word: "kata",
  forms: ["kata"],
  senses: [
    {
      kanji: "肩",
      fr: "épaule",
      example: { technique: { name: "Kata-guruma", category: "Te waza", dan: 1 } }
    },
    { kanji: "片", fr: "<un> seul", example: { family: "Shime <waza>" } }
  ]
};

test("the lexicon shows each word with its forms, kanji and meaning, then the judo terms", () => {
  const html = lexiconHtml(
    new Map([
      [1, [KOSHI, KATA]],
      [2, []]
    ]),
    1
  );
  assert.match(html, /1er dan<span class="count">2 mots<\/span>/);
  assert.match(
    html,
    /koshi · goshi<\/span><span class="lexicon-kanji" lang="ja">腰<\/span><\/dt><dd><span class="lexicon-sense">hanche<span class="lexicon-example">ex\. <a href="\/\?category=Koshi\+waza&amp;technique=Hane-goshi&amp;dan=2">Hane goshi<\/a><\/span><\/span><\/dd>/
  );
  assert.match(
    html,
    /肩 片<\/span><\/dt><dd><span class="lexicon-sense">épaule<span class="lexicon-example">ex\. <a href="\/\?category=Te\+waza&amp;technique=Kata-guruma">Kata guruma<\/a>/
  );
  assert.match(
    html,
    /&lt;un&gt; seul<span class="lexicon-example">ex\. famille Shime &lt;waza&gt;<\/span>/,
    "a family example is text, escaped"
  );
  assert.match(html, /Autres mots à connaître/);
  assert.match(html, />tori<\/span>/);
  assert.match(html, />uke<\/span>/);
});

test("without a search the lexicon keeps to the grade; a search also shows the other grades' words, named", () => {
  const lexicons = new Map([
    [1, [KOSHI]],
    [2, [KATA]]
  ]);
  assert.doesNotMatch(lexiconHtml(lexicons, 2), /hanche/);
  const found = lexiconHtml(lexicons, 2, "Goshi");
  assert.match(found, /1er dan<span class="count">1 mot<\/span>/);
  assert.match(found, /hanche/);
  assert.doesNotMatch(found, /2e dan<span|>tori<|Autres mots/);
  assert.match(lexiconHtml(lexicons, 1, "tori"), />tori<\/span>/);
  assert.match(lexiconHtml(lexicons, 1, "zzz"), /class="empty"/);
});

test("past the 1er dan, the lexicon says it lists only the words the grade adds", () => {
  assert.match(lexiconIntro(1), /des techniques et des familles du 1er dan/);
  assert.match(
    lexiconIntro(2),
    /que le 2e dan ajoute aux noms des techniques ; ceux du 1er dan sont dans son lexique\./
  );
  assert.match(
    lexiconIntro(3),
    /que le 3e dan ajoute .* ceux des grades précédents sont dans leurs lexiques\./
  );
});

test("a technique card shows the seal, name, translation and family, and keeps its two gestures", () => {
  const item = {
    ...HARAI,
    category: "Koshi waza",
    description: "Hanche balayée : tori balaie <la> jambe."
  };
  const html = techCardHtml(item, 2);
  assert.match(
    html,
    /<label class="thumb" for="open-haraigoshi" aria-label="Description de Harai goshi" data-kanji="2">/
  );
  assert.match(html, /class="seal seal-m" lang="ja">払腰</);
  assert.ok(
    html.includes(
      `<a class="tech-link" href="${esc(selectionUrl("Koshi waza", "Harai-goshi", 2))}">`
    )
  );
  assert.match(html, /class="tech-name">Harai goshi</);
  assert.match(html, /class="tech-lead">Hanche balayée</);
  assert.match(html, /class="tech-family"><span class="belt"[^>]*><\/span>Koshi waza</);
  assert.match(html, /Tori balaie &lt;la&gt; jambe\./);
  // The translation is on the card already: the open description does not repeat it.
  assert.equal(html.match(/Hanche balayée/g).length, 1);
  assert.equal(html.match(/払腰/g).length, 1);
});

test("a technique card without a translated name has no empty line", () => {
  assert.doesNotMatch(techCardHtml({ ...HARAI, category: "Koshi waza" }, 1), /tech-lead/);
});
