import { test } from "node:test";
import assert from "node:assert/strict";
import { descriptionHtml, techComparisonsHtml, embedUrl, esc, posterHtml, routeKey, sealHtml, segmentsHtml, tabBarHtml } from "../views.js";

const HARAI = { name: "Harai-goshi", kanji: "払腰", youtube: "https://www.youtube.com/watch?v=abc123", description: "Balaie <la> jambe" };

test("segments mark done and current techniques", () => {
  const html = segmentsHtml(6, 2);
  assert.equal(html.match(/class="seam/g).length, 6);
  assert.equal(html.match(/is-done/g).length, 2);
  assert.equal(html.match(/is-current/g).length, 1);
  assert.equal(segmentsHtml(1, 0).match(/is-current/g).length, 1);
});

test("poster shows name and escaped description over the photo", () => {
  const html = posterHtml(HARAI);
  assert.match(html, /data-video="abc123"/);
  assert.match(html, /Harai goshi/);
  assert.match(html, /\/assets\/techniques\/harai-goshi\.jpg/);
  assert.match(html, /i\.ytimg\.com\/vi\/abc123\/hqdefault\.jpg/);
  assert.match(html, /Balaie &lt;la&gt; jambe/);
  assert.doesNotMatch(posterHtml(HARAI, { withText: false }), /poster-text/);
});

test("a technique card lists each comparison, captioned with the other techniques", () => {
  const deashi = { name: "De-ashi-harai", comparisons: [
    { youtube: "https://www.youtube.com/watch?v=ZnnHko8sIQ4", techniques: ["De-ashi-harai", "Ko-soto-gari"] },
    { youtube: "https://www.youtube.com/watch?v=vLY_vhlLh0I", techniques: ["De-ashi-harai", "<i>Okuri</i>"] },
  ] };
  const html = techComparisonsHtml(deashi);
  assert.equal(html.match(/class="compare-card"/g).length, 2);
  assert.match(html, /class="player" data-video="ZnnHko8sIQ4"/);
  assert.match(html, /i\.ytimg\.com\/vi\/vLY_vhlLh0I\/hqdefault\.jpg/);
  assert.match(html, /<p class="compare-caption">Avec Ko soto gari<\/p>/);
  assert.match(html, /Avec &lt;i&gt;Okuri&lt;\/i&gt;/);
  assert.match(html, /aria-label="Lire la comparaison : De ashi harai et Ko soto gari"/);
  assert.doesNotMatch(html, /poster-text/, "nothing written over the Kodokan thumbnail");
  assert.equal(techComparisonsHtml({ name: "Uchi-mata" }), "");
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

test("tab bar has three tabs with the current one marked", () => {
  const html = tabBarHtml("ref");
  assert.equal(html.match(/class="tab-link/g).length, 3);
  assert.equal(html.match(/aria-current="page"/g).length, 1);
  assert.match(html, /<a class="tab-link is-current" href="\/referentiel"/);
});

test("routes, including the legacy Streamlit paths", () => {
  assert.equal(routeKey("/"), "home");
  assert.equal(routeKey("/Referentiel/"), "ref");
  assert.equal(routeKey("/Defi_UV2"), "uv2");
  assert.equal(routeKey("/design"), "design");
  assert.equal(routeKey("/nope"), "home");
});

test("each family wears its own belt colour", async () => {
  const { FAMILY_BELTS } = await import("../logic.js");
  const { beltHtml } = await import("../views.js");
  assert.equal(new Set(Object.values(FAMILY_BELTS)).size, Object.keys(FAMILY_BELTS).length);
  assert.match(beltHtml("Koshi waza"), /--belt: var\(--belt-yellow\)/);
  assert.match(beltHtml("Famille inconnue"), /--belt-black/);
});

test("description puts the translated name above the explanation", () => {
  const html = descriptionHtml("Hanche balayée : tori <charge> uke.");
  assert.match(html, /<b class="desc-lead">Hanche balayée<\/b>/);
  assert.match(html, /<span class="desc-body">Tori &lt;charge&gt; uke\.<\/span>/);
  assert.equal(descriptionHtml("Sans titre."), '<span class="desc-body">Sans titre.</span>');
  assert.equal(descriptionHtml(""), "");
});
