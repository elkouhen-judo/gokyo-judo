import {
  CATEGORY_DESCRIPTIONS,
  GRADES,
  GROUND_CATEGORIES,
  answerPhoto,
  beltOf,
  categoriesOf,
  currentPhoto,
  drawByCategory,
  extractYoutubeId,
  filterTechniques,
  formatName,
  gradesOf,
  hasPhoto,
  imagePath,
  newPhotoDeck,
  ofDan,
  ofGrade,
  parseDan,
  revealPhoto,
  stepTechnique,
  techniquesOf,
  upToGrade,
} from "./logic.js";
import { beltHtml, beltStyle, descriptionHtml, embedUrl, esc, gradeSwitchHtml, icon, plural, posterHtml, routeKey, sealHtml, segmentsHtml, selectionUrl, tabBarHtml, techComparisonsHtml } from "./views.js";

const OFFICIAL_PDF_URL = "https://www.ffjudo.com/resource-file/document/1789035361_068de2d2976847c37f5a.pdf";
const OFFICIAL_RULES_URL = "https://www.ffjudo.com/resource-file/document/1790927392_ff301db31bacdcbb3b21.pdf";
const CONTACT_EMAIL = "m-judo.elkouhen@proton.me";
const THEME_KEY = "gokyo-theme";
const DAN_KEY = "gokyo-dan";

const app = document.getElementById("app");
const tabBar = document.querySelector(".tab-bar");
const TECHNIQUES = await (await fetch("/techniques.json")).json();
const BY_NAME = new Map(TECHNIQUES.map((t) => [t.name, t]));
const CATEGORIES = categoriesOf(TECHNIQUES);
const GRADE_LIST = gradesOf(TECHNIQUES);
const MARK_SVG = await (await fetch("/assets/judo_mark.svg")).text();

/* ---------- Session state (survives navigation between tabs) ---------- */

const store = {
  get(key) {
    try { return JSON.parse(sessionStorage.getItem(`gokyo-${key}`)); } catch { return null; }
  },
  set(key, value) {
    try { sessionStorage.setItem(`gokyo-${key}`, JSON.stringify(value)); } catch { /* private mode */ }
  },
};

/* ---------- Grade ---------- */

function saveDan(dan) {
  try { localStorage.setItem(DAN_KEY, String(dan)); } catch { /* private mode */ }
}

// The grade the pages show: the URL's, else the grade of the technique an older link names,
// else the one chosen last time, else the first.
function currentDan() {
  const params = new URLSearchParams(location.search);
  let dan = parseDan(params.get("dan"), GRADE_LIST);
  if (!dan && routeKey(location.pathname) === "home" && BY_NAME.has(params.get("technique"))) {
    dan = BY_NAME.get(params.get("technique")).dan;
  }
  if (dan) {
    saveDan(dan);
    return dan;
  }
  let saved = null;
  try { saved = localStorage.getItem(DAN_KEY); } catch { /* private mode */ }
  return parseDan(saved, GRADE_LIST) || GRADE_LIST[0];
}

// What a page shows for a grade: its own line of techniques, and every technique its jury may ask.
function scope(dan = currentDan()) {
  const line = ofGrade(TECHNIQUES, dan);
  const pool = upToGrade(TECHNIQUES, dan);
  return { dan, line, pool, categories: categoriesOf(line), poolCategories: categoriesOf(pool) };
}

/* ---------- Theme ---------- */

function effectiveTheme() {
  const forced = document.documentElement.dataset.theme;
  if (forced) return forced;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* private mode */ }
  paintThemeToggles();
}

function paintThemeToggles() {
  // The status bar follows the app's theme, not only the phone's.
  const bg = getComputedStyle(document.body).backgroundColor;
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => { meta.content = bg; });
  const next = effectiveTheme() === "dark" ? "light" : "dark";
  document.querySelectorAll(".theme-toggle").forEach((button) => {
    button.dataset.next = next;
    button.setAttribute("aria-label", next === "light" ? "Passer au thème clair" : "Passer au thème sombre");
    button.innerHTML = icon(next === "light" ? "sun" : "moon");
  });
}

const themeToggle = (extra = "") => `<button type="button" class="icon-button theme-toggle ${extra}"></button>`;

matchMedia("(prefers-color-scheme: dark)").addEventListener("change", paintThemeToggles);

{
  const requested = new URLSearchParams(location.search).get("theme");
  if (requested === "light" || requested === "dark") setTheme(requested);
}

/* ---------- Router ---------- */

const ROUTES = {
  home: { render: renderHome, title: "Gokyo - nomenclature judo" },
  ref: { render: renderReferentiel, title: "Référentiel des techniques - Gokyo" },
  uv2: { render: renderDefi, title: "Défi UV2 - Gokyo" },
  design: { render: renderDesign, title: "Design system - Gokyo" },
};

function render() {
  stopPlayers();
  const key = routeKey(location.pathname);
  document.title = ROUTES[key].title;
  document.body.dataset.page = key;
  tabBar.innerHTML = tabBarHtml(key);
  ROUTES[key].render();
  paintThemeToggles();
}

function navigate(url, { replace = false } = {}) {
  const target = new URL(url, location.href);
  if (target.href === location.href && !replace) return;
  history[replace ? "replaceState" : "pushState"](null, "", target.pathname + target.search);
  render();
  window.scrollTo(0, 0);
}

document.addEventListener("click", (event) => {
  const toggle = event.target.closest(".theme-toggle");
  if (toggle) {
    setTheme(toggle.dataset.next);
    return;
  }
  const link = event.target.closest("a[href]");
  if (!link || link.target === "_blank" || event.metaKey || event.ctrlKey || event.shiftKey) return;
  const url = new URL(link.href);
  if (url.origin !== location.origin || url.pathname.startsWith("/assets/")) return;
  event.preventDefault();
  navigate(url.href);
});

window.addEventListener("popstate", render);

// Switching grade starts the pages afresh: a draw or a selection belongs to the grade it was made in.
document.addEventListener("click", (event) => {
  const button = event.target.closest(".grade-switch [data-dan]");
  if (!button) return;
  const dan = Number(button.dataset.dan);
  if (dan === currentDan()) return;
  saveDan(dan);
  // The draw and the photo deck carry their grade and are dropped wherever the grade changes.
  for (const key of ["selection", "search", "families"]) store.set(key, null);
  const home = routeKey(location.pathname) === "home";
  navigate(home ? (dan === 1 ? "/" : `/?dan=${dan}`) : location.pathname, { replace: true });
});

/* ---------- Video player ---------- */

function fullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement;
}

function stopPlayers() {
  document.querySelectorAll(".player.is-playing").forEach(restorePoster);
}

function restorePoster(player) {
  if (!player.dataset.poster) return;
  try { screen.orientation.unlock(); } catch { /* unsupported */ }
  player.classList.remove("is-playing");
  player.innerHTML = player.dataset.poster;
  delete player.dataset.poster;
  delete player.dataset.heard;
  delete player.dataset.started;
}

function closePlayer(player) {
  if (fullscreenElement() === player) {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  } else {
    restorePoster(player);
  }
}

function play(player, video = player.dataset.video) {
  player.dataset.poster = player.innerHTML;
  player.classList.add("is-playing");
  if (!navigator.onLine) {
    player.innerHTML = `<p class="player-offline">La vidéo a besoin d’internet. Les photos, les fiches et le défi marchent hors ligne.</p>
      <button type="button" class="player-back">${icon("back")}Retour</button>`;
    return;
  }
  player.innerHTML = `<iframe class="player-frame" src="${esc(embedUrl(video, location.origin))}" title="Vidéo YouTube"
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>
    <button type="button" class="player-back">${icon("back")}Retour</button>`;
  const frame = player.querySelector("iframe");
  frame.addEventListener("load", () => {
    // Phones (iOS above all) refuse to start a video with sound inside a frame: the tap on the poster
    // would only show YouTube's own play button, so a second tap was needed. If the video has not
    // started shortly after loading, start it muted; YouTube then shows its « unmute » button.
    setTimeout(() => {
      if (!frame.isConnected || player.dataset.started) return;
      for (const func of ["mute", "playVideo"]) {
        frame.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");
      }
    }, 1500);
    // Subscribe to the YouTube player's state so the poster comes back when the video ends.
    let tries = 0;
    const hello = () => frame.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*");
    hello();
    const timer = setInterval(() => {
      if (player.dataset.heard || ++tries > 40 || !frame.isConnected) return clearInterval(timer);
      hello();
    }, 250);
  });

  const request = player.requestFullscreen || player.webkitRequestFullscreen;
  if (request && matchMedia("(pointer: coarse)").matches) {
    Promise.resolve(request.call(player))
      .then(() => screen.orientation?.lock?.("landscape"))
      .catch(() => {});
  }
}

document.addEventListener("click", (event) => {
  const poster = event.target.closest(".poster");
  if (poster) return play(poster.closest(".player"));
  const compare = event.target.closest(".compare");
  if (compare) return play(compare.closest(".player"), compare.dataset.video);
  const back = event.target.closest(".player-back");
  if (back) closePlayer(back.closest(".player"));
});

for (const name of ["fullscreenchange", "webkitfullscreenchange"]) {
  document.addEventListener(name, () => {
    if (!fullscreenElement()) document.querySelectorAll(".player.is-playing").forEach(restorePoster);
  });
}

window.addEventListener("message", (event) => {
  let host;
  try { host = new URL(event.origin).hostname; } catch { return; }
  if (!/(^|\.)youtube(-nocookie)?\.com$/.test(host)) return;
  let data;
  try { data = typeof event.data === "string" ? JSON.parse(event.data) : event.data; } catch { return; }
  const player = [...document.querySelectorAll(".player.is-playing")]
    .find((p) => p.querySelector("iframe")?.contentWindow === event.source);
  if (!player || !data) return;
  if (data.event) player.dataset.heard = "1";
  if (data.info?.playerState === 1 || data.info?.playerState === 3) player.dataset.started = "1";
  if (data.info?.playerState === 0) closePlayer(player);
});

/* ---------- Progressive web app ---------- */

let installPrompt = window.gokyoInstallPrompt || null;

if ("serviceWorker" in navigator) {
  // A new version takes over in the background: reload once so the page runs it.
  // Not on the first install, when there was no previous worker.
  const hadWorker = Boolean(navigator.serviceWorker.controller);
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadWorker || reloaded) return;
    reloaded = true;
    location.reload();
  });
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  document.querySelectorAll(".install").forEach((el) => { el.hidden = false; });
});

window.addEventListener("appinstalled", () => {
  installPrompt = null;
  document.querySelectorAll(".install").forEach((el) => { el.hidden = true; });
});

document.addEventListener("click", async (event) => {
  if (!event.target.closest(".install-button") || !installPrompt) return;
  const prompt = installPrompt;
  installPrompt = null;
  await prompt.prompt();
  document.querySelectorAll(".install").forEach((el) => { el.hidden = true; });
});

// Offered only where the browser can install the app (Chrome, Edge, Android).
const installHtml = () => `<div class="install note"${installPrompt ? "" : " hidden"}>
    <p>Installe Gokyo sur ton téléphone : il s’ouvre comme une appli et marche sans réseau, sauf les vidéos.</p>
    <button type="button" class="btn btn-primary install-button">Installer Gokyo</button>
  </div>`;

/* ---------- Shared chrome ---------- */

function topbar(left = `<a class="brand" href="/"><span class="brand-mark" aria-hidden="true">${MARK_SVG}</span>Gokyo</a>`) {
  return `<header class="topbar">${left}${themeToggle()}</header>`;
}

/* ---------- Page: Techniques ---------- */

function currentSelection({ line, categories }) {
  const params = new URLSearchParams(location.search);
  const saved = store.get("selection");
  let category = params.get("category");
  if (!categories.includes(category)) {
    category = saved && categories.includes(saved.category) ? saved.category : categories[0];
  }
  const list = techniquesOf(line, category);
  const names = list.map((t) => t.name);
  let name = params.get("technique");
  if (!names.includes(name)) name = saved && names.includes(saved.name) ? saved.name : names[0];
  store.set("selection", { category, name });
  return { category, list, index: names.indexOf(name) };
}

function renderHome() {
  const sc = scope();
  const { dan, line, categories } = sc;
  const { category, list, index } = currentSelection(sc);
  const technique = list[index];
  const total = list.length;
  const prev = stepTechnique(line, categories, category, technique.name, -1);
  const next = stepTechnique(line, categories, category, technique.name, 1);
  const prevUrl = esc(selectionUrl(prev.category, prev.name, dan));
  const nextUrl = esc(selectionUrl(next.category, next.name, dan));

  const familyOptions = categories
    .map((c) => `<option value="${esc(c)}"${c === category ? " selected" : ""}>${esc(c)} (${esc(CATEGORY_DESCRIPTIONS[c] || "")})</option>`)
    .join("");
  const techniqueOptions = list
    .map((t, i) => `<option value="${esc(t.name)}"${i === index ? " selected" : ""}>${esc(formatName(t.name))}</option>`)
    .join("");

  app.innerHTML = `
    <div class="home">
      <h1 class="sr-only">${esc(formatName(technique.name))}, technique ${index + 1} sur ${total} en ${esc(category)}</h1>
      <div class="stage" style="${beltStyle(category)}">
        ${posterHtml(technique, { comparisons: true })}
        <header class="stage-top">
          <div class="seams" aria-hidden="true">${segmentsHtml(total, index)}</div>
          <div class="stage-line">
            <span class="stage-family"><b>${beltHtml(category)}${esc(category)}</b><span>${index + 1} sur ${total}</span></span>
            ${themeToggle("on-media")}
          </div>
        </header>
        <div class="stage-seal" aria-hidden="true">${sealHtml(technique.kanji, "l")}</div>
      </div>
      <nav class="controls" aria-label="Techniques">
        <a class="btn btn-square" href="${prevUrl}" aria-label="Technique précédente">${icon("arrowLeft")}</a>
        <button type="button" class="btn" id="menu-open" aria-haspopup="dialog">${icon("menu")}Choisir une technique</button>
        <a class="btn btn-square btn-primary" href="${nextUrl}" aria-label="Technique suivante">${icon("arrowRight")}</a>
      </nav>
      <a class="landscape-arrow is-prev" href="${prevUrl}" aria-label="Technique précédente">${icon("arrowLeft")}</a>
      <a class="landscape-arrow is-next" href="${nextUrl}" aria-label="Technique suivante">${icon("arrowRight")}</a>
      <dialog class="menu-sheet" id="menu" aria-labelledby="menu-title">
        <form method="dialog">
          <h2 id="menu-title" tabindex="-1" autofocus>Aller à une technique</h2>
          ${gradeSwitchHtml(GRADE_LIST, dan)}
          <label class="field">Famille<select id="pick-family">${familyOptions}</select></label>
          <label class="field">Technique<select id="pick-technique">${techniqueOptions}</select></label>
          <button class="btn" value="close">Fermer</button>
        </form>
      </dialog>
    </div>`;

  // A comparison chosen in the Référentiel: play it right away, then drop it from the URL
  // so that going back or reloading shows the photo again.
  const params = new URLSearchParams(location.search);
  const video = params.get("video");
  if (video) {
    params.delete("video");
    history.replaceState(null, "", `${location.pathname}?${params}`);
    const ids = (technique.comparisons || []).map((c) => extractYoutubeId(c.youtube));
    if (ids.includes(video)) play(app.querySelector(".stage .player"), video);
  }

  const menu = document.getElementById("menu");
  document.getElementById("menu-open").addEventListener("click", () => {
    menu.showModal();
    // Focus the title, not the first select: on phones a focused select opens its picker by itself.
    document.getElementById("menu-title").focus({ preventScroll: true });
  });
  menu.addEventListener("click", (e) => { if (e.target === menu) menu.close(); });
  document.getElementById("pick-family").addEventListener("change", (e) => {
    menu.close();
    navigate(selectionUrl(e.target.value, techniquesOf(line, e.target.value)[0].name, dan));
  });
  document.getElementById("pick-technique").addEventListener("change", (e) => {
    menu.close();
    navigate(selectionUrl(category, e.target.value, dan));
  });
}

document.addEventListener("keydown", (event) => {
  if (document.body.dataset.page !== "home" || event.target.closest("input, select, textarea, dialog")) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const sc = scope();
  const { category, list, index } = currentSelection(sc);
  const target = stepTechnique(sc.line, sc.categories, category, list[index].name, event.key === "ArrowLeft" ? -1 : 1);
  navigate(selectionUrl(target.category, target.name, sc.dan));
});

/* ---------- Page: Référentiel ---------- */

function techRowHtml(category, item, dan) {
  const id = `zoom-${item.name.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
  const name = formatName(item.name);
  if (!hasPhoto(item)) {
    return `<div class="tech-row">
    <span class="thumb thumb-seal" aria-hidden="true">${sealHtml(item.kanji, "s")}</span>
    ${techComparisonsHtml(item, selectionUrl(category, item.name, dan))}
    <a class="tech-link" href="${esc(selectionUrl(category, item.name, dan))}">
      <span class="tech-name">${esc(name)}</span><span class="tech-kanji" lang="ja">${esc(item.kanji || "")}</span>
    </a>
  </div>`;
  }
  return `<div class="tech-row">
    <input type="checkbox" class="zoom-toggle" id="${id}">
    <label class="thumb" for="${id}">
      <img src="${esc(imagePath(item.name, true))}" alt="Agrandir la photo de ${esc(name)}" loading="lazy" width="44" height="44">
      <span class="thumb-badge" aria-hidden="true">${icon("zoom", "icon when-closed")}${icon("close", "icon when-open")}</span>
    </label>
    <label class="tech-big" for="${id}"><img src="${esc(imagePath(item.name))}" alt="Photo de ${esc(name)}" loading="lazy"><span class="tech-desc">${descriptionHtml(item.description)}</span></label>
    ${techComparisonsHtml(item, selectionUrl(category, item.name, dan))}
    <a class="tech-link" href="${esc(selectionUrl(category, item.name, dan))}">
      <span class="tech-name">${esc(name)}</span><span class="tech-kanji" lang="ja">${esc(item.kanji || "")}</span>
    </a>
  </div>`;
}

function familyHtml(category, items, open, dan) {
  return `<details class="family" data-category="${esc(category)}" style="${beltStyle(category)}"${open ? " open" : ""}>
    <summary>
      <span class="belt belt-tall" aria-hidden="true"></span>
      <span class="family-text">
        <span class="family-name">${esc(category)}</span>
        <span class="family-desc">${esc(CATEGORY_DESCRIPTIONS[category] || "Techniques de judo")}</span>
      </span>
      <span class="count">${items.length}</span>
      ${icon("next", "family-chevron")}
    </summary>
    <div class="family-body">${items.map((item) => techRowHtml(category, item, dan)).join("")}</div>
  </details>`;
}

function groupHtml(title, categories, techniques, expandAll, dan) {
  if (!categories.length) return "";
  const count = techniques.filter((t) => categories.includes(t.category)).length;
  // Families the user opened stay open when they come back from a technique.
  const opened = store.get("families");
  const isOpen = (c, i) => expandAll || (Array.isArray(opened) ? opened.includes(c) : i === 0);
  const families = categories
    .map((c, i) => familyHtml(c, techniquesOf(techniques, c), isOpen(c, i), dan))
    .join("");
  return `<section class="group"><h2 class="section-title">${esc(title)}<span class="count">${plural(count, "technique")}</span></h2><div class="families">${families}</div></section>`;
}

function referentielResultsHtml(query, { line, dan }) {
  const filtered = filterTechniques(line, query);
  if (!filtered.length) return '<p class="empty">Aucune technique ne porte ce nom. Essaie une partie du nom, par exemple « gari » ou « jime ».</p>';
  const cats = categoriesOf(filtered);
  const expand = Boolean(query.trim());
  return `<p class="hint">${icon("zoom")}Touche une photo pour l’agrandir.</p>`
    + groupHtml("Debout", cats.filter((c) => !GROUND_CATEGORIES.has(c)), filtered, expand, dan)
    + groupHtml("Au sol", cats.filter((c) => GROUND_CATEGORIES.has(c)), filtered, expand, dan);
}

function renderReferentiel() {
  const sc = scope();
  const query = store.get("search") || "";
  app.innerHTML = `
    <div class="page">
      ${topbar()}
      <h1 class="title">Référentiel UV2</h1>
      ${gradeSwitchHtml(GRADE_LIST, sc.dan)}
      <p class="lede">Les ${sc.line.length} techniques du programme du ${GRADES[sc.dan].label}, rangées par famille.</p>
      <a class="link-out" href="${esc(OFFICIAL_PDF_URL)}" target="_blank" rel="noopener noreferrer">Annexe technique officielle (PDF)${icon("external")}</a>
      ${installHtml()}
      <label class="search">${icon("search")}
        <span class="sr-only">Rechercher une technique ou une famille</span>
        <input type="search" id="search" placeholder="Rechercher, par exemple o soto gari" autocomplete="off" value="${esc(query)}">
      </label>
      <div id="results">${referentielResultsHtml(query, sc)}</div>
      <section class="exam" aria-labelledby="exam-title">
        <h2 class="section-title" id="exam-title">Le jour de l’UV2</h2>
        <ul>${GRADES[sc.dan].exam.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>
        ${sc.dan === 1 ? "<blockquote class=\"note\"><p>« Modalités : pour les techniques en nage-waza et ne-waza, le jury impose des techniques qui couvriront l’ensemble des familles. »</p></blockquote>" : ""}
        <a class="link-out" href="${esc(OFFICIAL_RULES_URL)}" target="_blank" rel="noopener noreferrer">Règlement des grades 2026-2027, page 98${icon("external")}</a>
      </section>
      <section class="contact" aria-labelledby="contact-title">
        <h2 class="section-title" id="contact-title">Contact</h2>
        <p>Une erreur, une suggestion ? Écris-moi.</p>
        <p class="contact-email">${icon("mail")}<span>${CONTACT_EMAIL}</span></p>
      </section>
    </div>`;

  // "toggle" does not bubble: listen in the capture phase.
  document.getElementById("results").addEventListener("toggle", () => {
    if ((store.get("search") || "").trim()) return; // a search opens every family: not the user's choice
    store.set("families", [...document.querySelectorAll("#results details.family[open]")].map((d) => d.dataset.category));
  }, true);

  document.getElementById("search").addEventListener("input", (e) => {
    store.set("search", e.target.value);
    document.getElementById("results").innerHTML = referentielResultsHtml(e.target.value, sc);
  });
}

/* ---------- Page: Défi UV2 ---------- */

function drawItemHtml(index, technique) {
  const label = esc(formatName(technique.name));
  if (!hasPhoto(technique)) {
    return `<li class="draw-item" style="${beltStyle(technique.category)}"><div class="draw-row"><span class="draw-number">${index}</span>${beltHtml(technique.category)}<span class="draw-name">${label}</span></div></li>`;
  }
  return `<li class="draw-item" style="${beltStyle(technique.category)}"><details>
    <summary class="draw-row"><span class="draw-number">${index}</span>${beltHtml(technique.category)}<span class="draw-name">${label}</span><span class="chip"><span class="when-closed">Voir la photo</span><span class="when-open">Masquer</span></span></summary>
    <img class="draw-photo" src="${esc(imagePath(technique.name))}" alt="Photo de ${label}" loading="lazy">
  </details></li>`;
}

function renderExamMode(container, sc) {
  const { pool, poolCategories } = sc;
  const { standing, ground, drawNote } = GRADES[sc.dan];
  const draw = ofDan(store.get("exam-draw"), sc.dan);
  const sections = draw
    ? [["Debout", "standing"], ["Au sol", "ground"]]
      .map(([title, key]) => `<section class="draw" aria-label="${title}">
        <h2 class="section-title">${title}<span class="count">${plural(draw[key].length, "technique")}</span></h2>
        <ol class="draw-list">${draw[key].map((name, i) => drawItemHtml(i + 1, BY_NAME.get(name))).join("")}</ol></section>`)
      .join("")
    : "";
  container.innerHTML = `
    <p class="note">${esc(drawNote)}</p>
    <button type="button" class="btn btn-primary" id="new-draw">${draw ? "Refaire un tirage" : `Tirer ${standing + ground} techniques`}</button>
    ${sections}`;
  container.querySelector("#new-draw").addEventListener("click", () => {
    store.set("exam-draw", {
      dan: sc.dan,
      standing: drawByCategory(pool, poolCategories.filter((c) => !GROUND_CATEGORIES.has(c)), standing).map((t) => t.name),
      ground: drawByCategory(pool, poolCategories.filter((c) => GROUND_CATEGORIES.has(c)), ground).map((t) => t.name),
    });
    renderExamMode(container, sc);
  });
}

function renderPhotoMode(container, sc) {
  const photos = sc.pool.filter(hasPhoto);
  const names = new Set(photos.map((t) => t.name));
  const freshDeck = () => ({ ...newPhotoDeck(photos), dan: sc.dan });
  let deck = ofDan(store.get("photo-deck"), sc.dan);
  if (!deck || deck.order.some((n) => !names.has(n))) deck = freshDeck();
  const update = (next) => {
    store.set("photo-deck", next);
    renderPhotoMode(container, sc);
  };
  store.set("photo-deck", deck);
  const intro = '<p class="note note-photo">Regarde la photo, dis le nom de la technique à voix haute, puis vérifie.</p>';
  const name = currentPhoto(deck);
  const total = deck.order.length;

  if (name === null) {
    const review = deck.review.length
      ? `<ol class="draw-list">${deck.review.map((n, i) => drawItemHtml(i + 1, BY_NAME.get(n))).join("")}</ol>`
      : '<p class="empty">Rien à revoir : tu as reconnu toutes les photos.</p>';
    container.innerHTML = `
      <section aria-labelledby="score-title">
        <p class="score" id="score-title">${deck.known.length} sur ${total}</p>
        <p class="lede">photos reconnues sur ce paquet.</p>
      </section>
      <section class="draw"><h2 class="section-title">À revoir<span class="count">${deck.review.length}</span></h2>${review}</section>
      <div class="quiz-actions single"><button type="button" class="btn btn-primary" id="photo-restart">Mélanger et recommencer</button></div>`;
    container.querySelector("#photo-restart").addEventListener("click", () => update(freshDeck()));
    return;
  }

  const technique = BY_NAME.get(name);
  const counter = `<span class="chip on-media quiz-counter">${deck.position + 1} sur ${total}</span>`;
  if (!deck.revealed) {
    container.innerHTML = `${intro}
      <section class="quiz-stage" aria-label="Photo à reconnaître">
        <img class="quiz-photo" src="${esc(imagePath(name))}" alt="Photo de la technique à reconnaître">
        ${counter}
      </section>
      <div class="quiz-actions single"><button type="button" class="btn btn-primary" id="photo-reveal">Voir la réponse</button></div>`;
    container.querySelector("#photo-reveal").addEventListener("click", () => update(revealPhoto(deck)));
    return;
  }

  container.innerHTML = `${intro}
    <section class="quiz-stage" aria-label="Réponse">
      <div class="quiz-player">${posterHtml(technique, { withText: false })}</div>
      ${counter}
    </section>
    <div class="quiz-answer">
      ${sealHtml(technique.kanji, "m")}
      <div class="quiz-answer-text">
        <h2 class="quiz-name">${esc(formatName(name))}</h2>
        <div class="quiz-meta"><span class="chip chip-belt" style="${beltStyle(technique.category)}">${beltHtml(technique.category)}${esc(technique.category)}</span><span class="count">${deck.known.length} reconnue${deck.known.length > 1 ? "s" : ""}</span></div>
        <p class="quiz-desc">${descriptionHtml(technique.description)}</p>
      </div>
    </div>
    <div class="quiz-actions">
      <button type="button" class="btn" id="photo-review">À revoir</button>
      <button type="button" class="btn btn-primary" id="photo-known">Je savais</button>
    </div>`;
  container.querySelector("#photo-known").addEventListener("click", () => update(answerPhoto(deck, true)));
  container.querySelector("#photo-review").addEventListener("click", () => update(answerPhoto(deck, false)));
}

function renderDefi() {
  const sc = scope();
  const mode = store.get("challenge-mode") === "photo" ? "photo" : "exam";
  app.innerHTML = `
    <div class="page">
      ${topbar('<h1 class="title title-bar">Défi UV2</h1>')}
      ${gradeSwitchHtml(GRADE_LIST, sc.dan)}
      <p class="lede">Entraîne-toi comme le jour de l’examen : tire des techniques ou reconnais-les sur photo.</p>
      <div class="segmented" role="tablist" aria-label="Mode d’entraînement">
        <button type="button" role="tab" data-mode="exam" aria-selected="${mode === "exam"}">Tirage d’examen</button>
        <button type="button" role="tab" data-mode="photo" aria-selected="${mode === "photo"}">Quiz photo</button>
      </div>
      <div class="mode" id="mode" role="tabpanel"></div>
    </div>`;
  paintThemeToggles();
  const container = document.getElementById("mode");
  (mode === "photo" ? renderPhotoMode : renderExamMode)(container, sc);
  app.querySelectorAll(".segmented [data-mode]").forEach((button) =>
    button.addEventListener("click", () => {
      store.set("challenge-mode", button.dataset.mode);
      renderDefi();
    }));
}

/* ---------- Page: Design system ---------- */

function renderDesign() {
  const sample = BY_NAME.get("Harai-goshi") || TECHNIQUES[0];
  const swatch = (token, label) => `<div class="swatch"><i style="background:var(${token})"></i><span><b>${label}</b><br><code>${token}</code></span></div>`;
  const types = [["--step-5", "Score"], ["--step-4", "Nom de technique"], ["--step-3", "Titre de page"], ["--step-2", "Titre de section"], ["--step-1", "Famille"], ["--step-0", "Texte courant"], ["--step--1", "Légende et compteur"]];
  app.innerHTML = `
    <div class="page">
      ${topbar()}
      <h1 class="title">Tatami</h1>
      <p class="lede">Le design system de Gokyo. Deux thèmes : « Ceintures », clair et coloré, et « Tatami », le dojo de nuit. Chaque famille porte la couleur d’une ceinture, le rouge du sceau est réservé au kanji. Toutes les valeurs viennent de <code>web/tokens.css</code>.</p>

      <section class="ds-section"><h2 class="section-title">Couleurs</h2>
        <p>Thème actif. Le bouton en haut à droite bascule les tokens sémantiques.</p>
        <div class="swatches">
          ${swatch("--color-bg", "Fond")}${swatch("--color-surface", "Surface")}${swatch("--color-sunken", "Creux")}
          ${swatch("--color-text", "Texte")}${swatch("--color-text-muted", "Texte discret")}${swatch("--color-primary", "Action")}
          ${swatch("--color-primary-soft", "Action douce")}${swatch("--color-seal", "Sceau")}${swatch("--color-media-bg", "Fond média")}
        </div>
      </section>

      <section class="ds-section"><h2 class="section-title">Ceintures</h2>
        <p>Une couleur par famille, dans l’ordre des ceintures : debout du jaune au bleu, au sol du marron au rouge. Elle marque la famille d’une barrette et teinte légèrement ses cartes.</p>
        <div class="families">${CATEGORIES.map((c) => `<div class="draw-item" style="${beltStyle(c)}"><div class="draw-row">${beltHtml(c)}<span class="draw-name">${esc(c)}</span><code class="count">--belt-${esc(beltOf(c))}</code></div></div>`).join("")}</div>
      </section>

      <section class="ds-section"><h2 class="section-title">Typographie</h2>
        <p>Archivo, étroite et grasse pour les noms, normale pour le texte. Shippori Mincho pour les kanji. Échelle en tierce majeure sur 16 px.</p>
        ${types.map(([t, label]) => `<div class="type-row"><code>${t}</code><span style="font-size:var(${t});font-weight:${t === "--step-0" || t === "--step--1" ? 500 : 850};font-stretch:${t === "--step-0" || t === "--step--1" ? "100%" : "75%"};line-height:1.1">${label}</span></div>`).join("")}
      </section>

      <section class="ds-section"><h2 class="section-title">Sceau</h2>
        <p>Le seul élément rouge : le kanji de la technique, écrit de haut en bas. Trois tailles.</p>
        <div class="ds-row">${sealHtml(sample.kanji, "l")}${sealHtml(sample.kanji, "m")}${sealHtml(sample.kanji, "s")}</div>
      </section>

      <section class="ds-section"><h2 class="section-title">Actions</h2>
        <p>Une seule action principale par écran. Rayon moyen pour les contrôles, grand pour les médias, petit pour les marques.</p>
        <div class="ds-row">
          <button type="button" class="btn btn-primary">Technique suivante</button>
          <button type="button" class="btn">À revoir</button>
          <button type="button" class="btn btn-square" aria-label="Menu">${icon("menu")}</button>
          ${themeToggle()}
        </div>
        <div class="ds-row" style="margin-top:var(--space-4)"><span class="chip">Koshi waza</span><span class="chip"><span class="when-closed">Voir la photo</span><span class="when-open">Masquer</span></span><span class="count">6 techniques</span></div>
        <div class="segmented" style="margin-top:var(--space-4)" role="tablist" aria-label="Exemple">
          <button type="button" role="tab" aria-selected="true">Tirage d’examen</button><button type="button" role="tab" aria-selected="false">Quiz photo</button>
        </div>
        <p class="note" style="margin-top:var(--space-4)">Une note donne une consigne ou cite un texte officiel.</p>
      </section>

      <section class="ds-section"><h2 class="section-title">Média</h2>
        <p>Photo bord à bord, texte posé sur un voile sombre identique dans les deux thèmes.</p>
        <div class="quiz-player">${posterHtml(sample)}</div>
      </section>
    </div>`;
}

render();
