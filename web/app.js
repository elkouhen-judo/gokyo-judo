import {
  CATEGORY_DESCRIPTIONS,
  GROUND_CATEGORIES,
  answerPhoto,
  categoriesOf,
  currentPhoto,
  drawByCategory,
  extractYoutubeId,
  filterTechniques,
  formatName,
  imagePath,
  newPhotoDeck,
  revealPhoto,
  techniquesOf,
} from "./logic.js";

const OFFICIAL_PDF_URL = "https://www.ffjudo.com/resource-file/document/1789035361_068de2d2976847c37f5a.pdf";
const OFFICIAL_RULES_URL = "https://www.ffjudo.com/resource-file/document/1790927392_ff301db31bacdcbb3b21.pdf";
const THEME_KEY = "gokyo-theme";

const app = document.getElementById("app");
const TECHNIQUES = await (await fetch("/techniques.json")).json();
const BY_NAME = new Map(TECHNIQUES.map((t) => [t.name, t]));
const CATEGORIES = categoriesOf(TECHNIQUES);
const STANDING = CATEGORIES.filter((c) => !GROUND_CATEGORIES.has(c));
const GROUND = CATEGORIES.filter((c) => GROUND_CATEGORIES.has(c));
const MARK_SVG = await (await fetch("/assets/judo_mark.svg")).text();

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/* ---------- Session state (survives navigation between tabs) ---------- */

const store = {
  get(key) {
    try { return JSON.parse(sessionStorage.getItem(`gokyo-${key}`)); } catch { return null; }
  },
  set(key, value) {
    try { sessionStorage.setItem(`gokyo-${key}`, JSON.stringify(value)); } catch { /* private mode */ }
  },
};

/* ---------- Theme ---------- */

function effectiveTheme() {
  const forced = document.documentElement.dataset.theme;
  if (forced) return forced;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* private mode */ }
  document.querySelectorAll(".theme-toggle").forEach(paintThemeToggle);
}

function paintThemeToggle(button) {
  const next = effectiveTheme() === "dark" ? "light" : "dark";
  button.dataset.next = next;
  button.setAttribute("aria-label", next === "light" ? "Activer le thème clair" : "Activer le thème sombre");
  button.innerHTML = next === "light"
    ? '<span aria-hidden="true">☀</span><span class="theme-label"> Clair</span>'
    : '<span aria-hidden="true">☾</span><span class="theme-label"> Sombre</span>';
}

const themeToggle = (extra = "") => `<button type="button" class="theme-toggle ${extra}"></button>`;

matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () =>
  document.querySelectorAll(".theme-toggle").forEach(paintThemeToggle));

{
  const requested = new URLSearchParams(location.search).get("theme");
  if (requested === "light" || requested === "dark") setTheme(requested);
}

/* ---------- Router ---------- */

const ROUTES = {
  home: { match: (p) => p === "/" || p === "/index.html", render: renderHome, title: "Gokyo - nomenclature judo" },
  ref: { match: (p) => p === "/referentiel", render: renderReferentiel, title: "Référentiel des techniques - Gokyo" },
  uv2: { match: (p) => p === "/defi" || p === "/defi_uv2", render: renderDefi, title: "Défi UV2 - Gokyo" },
};

function currentRoute() {
  const path = location.pathname.replace(/\/+$/, "").toLowerCase() || "/";
  return Object.entries(ROUTES).find(([, r]) => r.match(path)) || ["home", ROUTES.home];
}

function render() {
  stopPlayers();
  const [key, route] = currentRoute();
  document.title = route.title;
  document.body.dataset.page = key;
  document.querySelectorAll(".tab-link").forEach((link) => {
    const current = link.dataset.tab === key;
    link.classList.toggle("is-current", current);
    if (current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  route.render();
  document.querySelectorAll(".theme-toggle").forEach(paintThemeToggle);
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

/* ---------- Video player ---------- */

function posterHtml(technique, { withText = true } = {}) {
  const id = extractYoutubeId(technique.youtube);
  const image = imagePath(technique.name);
  const name = formatName(technique.name);
  const text = withText
    ? `<span class="poster-text"><small>${esc(technique.kanji || "")}</small><b>${esc(name)}</b><span class="poster-desc">${esc(technique.description)}</span></span>`
    : "";
  return `<div class="player" data-video="${esc(id)}">
    <button type="button" class="poster" aria-label="${esc(`Lire la vidéo : ${name}`)}"
      style="background-image:url('${esc(image)}'), url('https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg')">
      <span class="poster-play" aria-hidden="true"></span>${text}
    </button>
  </div>`;
}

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
}

function closePlayer(player) {
  if (fullscreenElement() === player) {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  } else {
    restorePoster(player);
  }
}

function play(player) {
  const id = player.dataset.video;
  const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
  player.dataset.poster = player.innerHTML;
  player.classList.add("is-playing");
  player.innerHTML = `<iframe class="player-frame" src="${esc(src)}" title="Vidéo YouTube"
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>
    <button type="button" class="player-back">← Retour</button>`;
  const frame = player.querySelector("iframe");
  frame.addEventListener("load", () => {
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
  const back = event.target.closest(".player-back");
  if (back) closePlayer(back.closest(".player"));
});

for (const name of ["fullscreenchange", "webkitfullscreenchange"]) {
  document.addEventListener(name, () => {
    if (!fullscreenElement()) document.querySelectorAll(".player.is-playing").forEach(restorePoster);
  });
}

window.addEventListener("message", (event) => {
  if (!/youtube(-nocookie)?\.com$/.test(new URL(event.origin).hostname)) return;
  let data;
  try { data = typeof event.data === "string" ? JSON.parse(event.data) : event.data; } catch { return; }
  const player = [...document.querySelectorAll(".player.is-playing")]
    .find((p) => p.querySelector("iframe")?.contentWindow === event.source);
  if (!player || !data) return;
  if (data.event) player.dataset.heard = "1";
  if (data.info?.playerState === 0) closePlayer(player);
});

/* ---------- Page: Techniques ---------- */

function selectionUrl(category, name) {
  return `/?${new URLSearchParams({ category, technique: name })}`;
}

function currentSelection() {
  const params = new URLSearchParams(location.search);
  let category = params.get("category");
  let saved = store.get("selection");
  if (!CATEGORIES.includes(category)) {
    category = saved && CATEGORIES.includes(saved.category) ? saved.category : CATEGORIES[0];
  }
  const list = techniquesOf(TECHNIQUES, category);
  const names = list.map((t) => t.name);
  let name = params.get("technique");
  if (!names.includes(name)) name = saved && names.includes(saved.name) ? saved.name : names[0];
  store.set("selection", { category, name });
  return { category, list, index: names.indexOf(name) };
}

function renderHome() {
  const { category, list, index } = currentSelection();
  const technique = list[index];
  const total = list.length;
  const prev = list[(index - 1 + total) % total];
  const next = list[(index + 1) % total];
  const isLast = index === total - 1;
  const segments = list
    .map((_, i) => `<i class="seg ${i < index ? "done" : i === index ? "on" : "todo"}"></i>`)
    .join("");

  const familyOptions = CATEGORIES
    .map((c) => `<option value="${esc(c)}"${c === category ? " selected" : ""}>${esc(c)}</option>`)
    .join("");
  const techniqueOptions = list
    .map((t, i) => `<option value="${esc(t.name)}"${i === index ? " selected" : ""}>${esc(formatName(t.name))}</option>`)
    .join("");

  app.innerHTML = `
    <div class="home">
      <header class="tatami-top">
        <div class="tatami-segments" aria-hidden="true">${segments}</div>
        <div class="tatami-line">
          <span class="tatami-family">${esc(category)}</span>
          <span class="tatami-meta">
            <span class="tatami-position">${index + 1} / ${total}</span>
            ${themeToggle("on-photo")}
          </span>
        </div>
      </header>
      <h1 class="sr-only">${esc(formatName(technique.name))}, technique ${index + 1} sur ${total} dans ${esc(category)}</h1>
      <div class="tech-card">${posterHtml(technique)}</div>
      <div class="tatami-controls">
        <a class="tatami-round" href="${esc(selectionUrl(category, prev.name))}" aria-label="Technique précédente">←</a>
        ${isLast
          ? '<a class="tatami-next" href="/defi">🎯 Passer au défi</a>'
          : `<a class="tatami-next" href="${esc(selectionUrl(category, next.name))}">Suivante →</a>`}
        <button type="button" class="tatami-round" id="menu-open" aria-haspopup="dialog" aria-label="Choisir une famille ou une technique">☰</button>
      </div>
      <a class="landscape-arrow is-prev" href="${esc(selectionUrl(category, prev.name))}" aria-label="Technique précédente">←</a>
      <a class="landscape-arrow is-next" href="${esc(selectionUrl(category, next.name))}" aria-label="Technique suivante">→</a>
      <dialog class="menu-sheet" id="menu" aria-label="Choisir une technique">
        <form method="dialog">
          <label class="field">Famille<select id="pick-family">${familyOptions}</select></label>
          <label class="field">Technique<select id="pick-technique">${techniqueOptions}</select></label>
          <button class="sheet-close" value="close">Fermer</button>
        </form>
      </dialog>
    </div>`;

  const menu = document.getElementById("menu");
  document.getElementById("menu-open").addEventListener("click", () => menu.showModal());
  menu.addEventListener("click", (e) => { if (e.target === menu) menu.close(); });
  document.getElementById("pick-family").addEventListener("change", (e) => {
    menu.close();
    navigate(selectionUrl(e.target.value, techniquesOf(TECHNIQUES, e.target.value)[0].name));
  });
  document.getElementById("pick-technique").addEventListener("change", (e) => {
    menu.close();
    navigate(selectionUrl(category, e.target.value));
  });
}

document.addEventListener("keydown", (event) => {
  if (document.body.dataset.page !== "home" || event.target.closest("input, select, textarea, dialog")) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  const { category, list, index } = currentSelection();
  const step = event.key === "ArrowLeft" ? -1 : 1;
  navigate(selectionUrl(category, list[(index + step + list.length) % list.length].name));
});

/* ---------- Page: Référentiel ---------- */

function renderCategory(category, items, open) {
  const rows = items
    .map((item) => {
      const href = selectionUrl(category, item.name);
      const zoomId = `zoom-${item.name.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
      return `<div class="ref-tech-row">
        <input type="checkbox" class="ref-zoom" id="${zoomId}">
        <label class="ref-photo" for="${zoomId}" title="Agrandir la photo">
          <img src="${esc(imagePath(item.name, true))}" alt="Agrandir la photo de ${esc(item.name)}" loading="lazy" width="40" height="40">
        </label>
        <label class="ref-big" for="${zoomId}"><img src="${esc(imagePath(item.name))}" alt="Photo de ${esc(item.name)}" loading="lazy"></label>
        <a class="ref-tech" href="${esc(href)}"><span class="ref-tech-name">${esc(item.name)}</span><span class="ref-tech-arrow" aria-hidden="true">→</span></a>
      </div>`;
    })
    .join("");
  return `<details class="ref-category"${open ? " open" : ""}>
    <summary>
      <span class="ref-category-icon" aria-hidden="true">${esc(category[0].toUpperCase())}</span>
      <span class="ref-category-text">
        <span class="ref-category-name">${esc(category)}</span>
        <span class="ref-category-description">${esc(CATEGORY_DESCRIPTIONS[category] || "Techniques de judo")}</span>
      </span>
      <span class="ref-category-count">${items.length}</span>
      <span class="ref-category-chevron" aria-hidden="true">⌄</span>
    </summary>
    <div class="ref-techniques">${rows}</div>
  </details>`;
}

function renderGroup(title, categories, techniques, expandAll) {
  if (!categories.length) return "";
  const count = techniques.filter((t) => categories.includes(t.category)).length;
  const cards = categories
    .map((c, i) => renderCategory(c, techniques.filter((t) => t.category === c).sort((a, b) => a.name.localeCompare(b.name)), expandAll || i === 0))
    .join("");
  return `<section class="ref-group"><div class="ref-group-head"><h2>${esc(title)}</h2><span>${count} techniques</span></div><div class="ref-grid">${cards}</div></section>`;
}

function renderReferentielResults(query) {
  const filtered = filterTechniques(TECHNIQUES, query);
  if (!filtered.length) return '<p class="ref-empty">Aucune technique ne correspond à cette recherche.</p>';
  const cats = categoriesOf(filtered);
  const expand = Boolean(query.trim());
  return '<p class="ref-hint">🔍 Touche une photo pour l’agrandir.</p>'
    + renderGroup("Debout", cats.filter((c) => !GROUND_CATEGORIES.has(c)), filtered, expand)
    + renderGroup("Au sol", cats.filter((c) => GROUND_CATEGORIES.has(c)), filtered, expand);
}

function renderReferentiel() {
  const query = store.get("search") || "";
  app.innerHTML = `
    <div class="page">
      <div class="page-topbar">
        <span class="brand"><span class="brand-icon" aria-hidden="true">${MARK_SVG}</span>Gokyo</span>
        ${themeToggle()}
      </div>
      <section class="ref-hero">
        <p class="eyebrow">UV2 · 1er dan</p>
        <h1 class="page-title">Référentiel UV2</h1>
        <p class="intro">${TECHNIQUES.length} techniques, classées par famille. Ouvre une famille pour choisir une technique.</p>
        <a class="ref-pdf" href="${esc(OFFICIAL_PDF_URL)}" target="_blank" rel="noopener noreferrer"><span>Annexe technique officielle</span><span aria-hidden="true">↗</span></a>
      </section>
      <label class="search">
        <span>Rechercher une technique ou une famille</span>
        <input type="search" id="search" placeholder="Ex. O-soto-gari" autocomplete="off" value="${esc(query)}">
      </label>
      <div id="results">${renderReferentielResults(query)}</div>
      <section class="ref-exam" aria-labelledby="ref-exam-title">
        <h2 id="ref-exam-title">Le jour de l’UV2</h2>
        <ul>
          <li>Le jury demande 6 techniques debout (nage-waza) et 4 au sol (ne-waza), une par une, en couvrant toutes les familles.</li>
          <li>Montre les projections en déplacement et les techniques au sol en situation d’étude (renversement ou position quadrupédique).</li>
          <li>Une méconnaissance est admise dans chacun des deux domaines. L’épreuve dure 5 minutes au maximum.</li>
        </ul>
        <blockquote><p>« Modalités : pour les techniques en nage-waza et ne-waza, le jury impose des techniques qui couvriront l’ensemble des familles. »</p></blockquote>
        <a class="ref-exam-source" href="${esc(OFFICIAL_RULES_URL)}" target="_blank" rel="noopener noreferrer">Texte exact · Textes officiels 2026/2027, règlement des grades, p. 98 ↗</a>
      </section>
    </div>`;

  document.getElementById("search").addEventListener("input", (e) => {
    store.set("search", e.target.value);
    document.getElementById("results").innerHTML = renderReferentielResults(e.target.value);
  });
}

/* ---------- Page: Défi UV2 ---------- */

function drawItemHtml(index, technique) {
  const label = esc(formatName(technique.name));
  return `<li class="draw-item"><details>
    <summary class="draw-row"><span class="draw-number">${index}</span><span class="draw-name">${label}</span><span class="draw-help">💡 Aide</span></summary>
    <img class="draw-photo" src="${esc(imagePath(technique.name))}" alt="Photo de ${label}" loading="lazy">
  </details></li>`;
}

function renderExamMode(container) {
  const draw = store.get("exam-draw");
  const sections = draw
    ? [["Debout · 6 techniques", "standing"], ["Au sol · 4 techniques", "ground"]]
      .map(([title, key]) => `<section class="draw-section" aria-label="${title}"><h2>${title}</h2>
        <ol class="draw-list">${draw[key].map((name, i) => drawItemHtml(i + 1, BY_NAME.get(name))).join("")}</ol></section>`)
      .join("")
    : '<p class="draw-empty">Appuie sur « Nouveau tirage » pour obtenir tes 10 techniques.</p>';
  container.innerHTML = `
    <p class="draw-instructions"><strong>Le tirage :</strong> 6 techniques debout et 4 au sol.
      Chaque famille est représentée. Pas de chrono ni de score : à toi de jouer.</p>
    <button type="button" class="btn btn-primary" id="new-draw">🎲  Nouveau tirage</button>
    ${sections}`;
  container.querySelector("#new-draw").addEventListener("click", () => {
    store.set("exam-draw", {
      standing: drawByCategory(TECHNIQUES, STANDING, 6).map((t) => t.name),
      ground: drawByCategory(TECHNIQUES, GROUND, 4).map((t) => t.name),
    });
    renderExamMode(container);
  });
}

function renderPhotoMode(container) {
  let deck = store.get("photo-deck");
  if (!deck || deck.order.some((n) => !BY_NAME.has(n))) deck = newPhotoDeck(TECHNIQUES);
  const update = (next) => {
    store.set("photo-deck", next);
    renderPhotoMode(container);
  };
  store.set("photo-deck", deck);
  const intro = '<p class="draw-instructions photo-instructions"><strong>Le jeu :</strong> regarde la photo, retrouve le nom de tête, puis révèle-le. Sois honnête avec toi-même !</p>';
  const name = currentPhoto(deck);
  const total = deck.order.length;

  if (name === null) {
    const review = deck.review.map((n) => `<li class="draw-item"><div class="draw-row">${esc(formatName(n))}</div></li>`).join("")
      || '<li class="draw-item"><div class="draw-row">Rien à revoir 🎉</div></li>';
    container.innerHTML = `${intro}
      <section class="draw-section" aria-label="Bilan">
        <h2>Bravo, paquet terminé : ${deck.known.length} / ${total} reconnues.</h2>
        <p class="photo-subtitle">À revoir</p>
        <ol class="draw-list">${review}</ol>
      </section>
      <button type="button" class="btn btn-primary" id="photo-restart">🔄  Recommencer</button>`;
    container.querySelector("#photo-restart").addEventListener("click", () => update(newPhotoDeck(TECHNIQUES)));
    return;
  }

  const technique = BY_NAME.get(name);
  const display = formatName(name);
  const counter = `<p class="photo-counter">Photo ${deck.position + 1} / ${total} · ${deck.known.length} reconnues</p>`;
  if (!deck.revealed) {
    container.innerHTML = `${intro}
      <section class="draw-section photo-stage" aria-label="Photo à reconnaître">
        <img class="photo-quiz" src="${esc(imagePath(name))}" alt="Photo de la technique à deviner">
        ${counter}
      </section>
      <button type="button" class="btn btn-primary" id="photo-reveal">👁  Révéler le nom</button>`;
    container.querySelector("#photo-reveal").addEventListener("click", () => update(revealPhoto(deck)));
    return;
  }

  container.innerHTML = `${intro}
    <section class="draw-section photo-stage is-revealed" aria-label="Photo à reconnaître">
      <div class="photo-player">${posterHtml(technique, { withText: false })}</div>
      ${counter}
      <div class="photo-reveal">
        <span class="photo-kanji">${esc(technique.kanji || "")}</span>
        <div class="photo-answer">${esc(display)}</div>
        <span class="photo-family">${esc(technique.category)}</span>
        <p class="photo-description">${esc(technique.description)}</p>
        <p class="photo-video-hint">▶ Touche la photo pour voir la vidéo ici</p>
      </div>
    </section>
    <div class="photo-answers">
      <button type="button" class="btn" id="photo-known">✅  Je savais</button>
      <button type="button" class="btn" id="photo-review">❌  À revoir</button>
    </div>`;
  container.querySelector("#photo-known").addEventListener("click", () => update(answerPhoto(deck, true)));
  container.querySelector("#photo-review").addEventListener("click", () => update(answerPhoto(deck, false)));
}

function renderDefi() {
  const mode = store.get("challenge-mode") === "photo" ? "photo" : "exam";
  app.innerHTML = `
    <div class="page">
      <header class="page-topbar">
        <span class="brand challenge-brand">Défi UV2</span>
        ${themeToggle()}
      </header>
      <section class="challenge-hero">
        <p class="eyebrow plain">Entraînement à l’examen</p>
        <h1 class="page-title">Défi UV2</h1>
        <p class="intro">Tire les techniques comme le jour de l’examen, puis essaie de les réaliser dans ton dojo.</p>
      </section>
      <div class="segmented" role="tablist" aria-label="Mode">
        <button type="button" role="tab" data-mode="exam" aria-selected="${mode === "exam"}">Tirage examen</button>
        <button type="button" role="tab" data-mode="photo" aria-selected="${mode === "photo"}">Reconnaître la photo</button>
      </div>
      <div id="mode"></div>
    </div>`;
  app.querySelectorAll(".theme-toggle").forEach(paintThemeToggle);
  const container = document.getElementById("mode");
  (mode === "photo" ? renderPhotoMode : renderExamMode)(container);
  app.querySelectorAll(".segmented [data-mode]").forEach((button) =>
    button.addEventListener("click", () => {
      store.set("challenge-mode", button.dataset.mode);
      renderDefi();
    }));
}

render();
