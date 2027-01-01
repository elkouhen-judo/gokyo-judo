// Pure HTML builders shared by the pages. No DOM access: tested with `node --test`.
import { GRADES, beltOf, extractYoutubeId, formatName } from "./logic.js";
import { JUDO_TERMS, filterLexicon } from "./lexicon.js";

export const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );

/* Stroke icons drawn on a 24px grid; they inherit the text colour. */
const ICON_PATHS = {
  techniques:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M10 9.2v5.6l4.6-2.8z" fill="currentColor"/>',
  referentiel: '<path d="M4 5h16M4 10h16M4 15h10M4 20h7"/>',
  lexique:
    '<path d="M12 6.5C10 5 7 4.5 3.5 4.5v13.5c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2V4.5C17 4.5 14 5 12 6.5zM12 6.5V20"/>',
  defi: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/>',
  arrowLeft: '<path d="M11 5l-7 7 7 7M4 12h16"/>',
  arrowRight: '<path d="M13 5l7 7-7 7M20 12H4"/>',
  prev: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>',
  external:
    '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  zoom: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M11 8v6M8 11h6"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M11 5l-7 7 7 7M4 12h16"/>',
  chevronDown: '<path d="M6 9l6 6 6-6"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".6" fill="currentColor"/>'
};

export function icon(name, className = "icon") {
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
}

// The vermilion hanko: the technique's kanji written top to bottom.
export function sealHtml(kanji, size = "m") {
  if (!kanji) return "";
  return `<span class="seal seal-${size}" lang="ja">${esc(kanji)}</span>`;
}

// Sets the family's belt colour on a component: style="--belt: …".
export function beltStyle(category) {
  return `--belt: var(--belt-${beltOf(category)})`;
}

// A short belt bar in the family's colour.
export function beltHtml(category) {
  return `<span class="belt" style="${beltStyle(category)}" aria-hidden="true"></span>`;
}

// One seam per technique of the family: done, current, to come.
export function segmentsHtml(total, index) {
  return Array.from(
    { length: total },
    (_, i) => `<i class="seam ${i < index ? "is-done" : i === index ? "is-current" : ""}"></i>`
  ).join("");
}

// "Hanche balayée : tori charge…" -> the translated name, and the explanation as a sentence.
export function splitDescription(text = "") {
  const at = text.indexOf(" : ");
  const body = at > 0 ? text.slice(at + 3) : text;
  return {
    lead: at > 0 ? text.slice(0, at) : "",
    body: body.charAt(0).toUpperCase() + body.slice(1)
  };
}

export function posterHtml(technique, { withText = true, comparisons = false } = {}) {
  const id = extractYoutubeId(technique.youtube);
  const name = formatName(technique.name);
  const text = withText
    ? `<span class="poster-text"><b class="poster-name">${esc(name)}</b><span class="poster-desc">${esc(technique.description)}</span></span>`
    : "";
  return `<div class="player" data-video="${esc(id)}">
    <button type="button" class="poster" aria-label="${esc(`Lire la vidéo : ${name}`)}"
      style="background-image:url('https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg')">
      <span class="poster-play" aria-hidden="true"></span>${text}
    </button>${comparisons ? compareButtonsHtml(technique) : ""}
  </div>`;
}

// The other techniques a comparison sets this one against: "Ko soto gari", "Uki goshi et O goshi".
function othersOf(technique, comparison) {
  return comparison.techniques
    .filter((name) => name !== technique.name)
    .map(formatName)
    .join(" et ");
}

// On the Techniques page: one button per Kodokan comparison, played in the stage's player.
function compareButtonsHtml(technique) {
  const buttons = (technique.comparisons || [])
    .map(
      (c) =>
        `<button type="button" class="compare" data-video="${esc(extractYoutubeId(c.youtube))}"><span class="compare-play" aria-hidden="true"></span>Comparer avec ${esc(othersOf(technique, c))}</button>`
    )
    .join("");
  return buttons ? `<div class="compare-list">${buttons}</div>` : "";
}

// In a Référentiel card: each comparison links to the Techniques page, which plays it.
export function techComparisonsHtml(technique, techniqueUrl) {
  const comparisons = technique.comparisons || [];
  if (!comparisons.length) return "";
  const links = comparisons
    .map((c) => {
      const id = extractYoutubeId(c.youtube);
      return `<a class="compare-link" href="${esc(`${techniqueUrl}&video=${encodeURIComponent(id)}`)}">
      <span class="compare-thumb"><img src="https://i.ytimg.com/vi/${esc(id)}/mqdefault.jpg" alt="" loading="lazy"></span>
      <span class="compare-text"><b>${esc(othersOf(technique, c))}</b><span>Vidéo du Kodokan</span></span>
    </a>`;
    })
    .join("");
  return `<div class="tech-compares"><p class="compares-title">Comparer avec</p>${links}</div>`;
}

// One card per technique in the Référentiel: the seal opens the description, the text leads to the video.
export function techCardHtml(item, dan = 1) {
  const id = `open-${item.name.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
  const name = formatName(item.name);
  const url = selectionUrl(item.category, item.name, dan);
  const { lead, body } = splitDescription(item.description);
  return `<div class="tech-card" style="${beltStyle(item.category)}">
    <input type="checkbox" class="zoom-toggle" id="${id}">
    <label class="thumb" for="${id}" aria-label="${esc(`Description de ${name}`)}" data-kanji="${[...(item.kanji || "")].length}">
      ${sealHtml(item.kanji, "m")}
      <span class="thumb-badge" aria-hidden="true">${icon("zoom", "icon when-closed")}${icon("close", "icon when-open")}</span>
    </label>
    <label class="tech-big" for="${id}"><span class="tech-desc">${esc(body)}</span></label>
    ${techComparisonsHtml(item, url)}
    <a class="tech-link" href="${esc(url)}">
      <span class="tech-name">${esc(name)}</span>${lead ? `<span class="tech-lead">${esc(lead)}</span>` : ""}
      <span class="tech-family">${beltHtml(item.category)}${esc(item.category)}</span>
    </a>
  </div>`;
}

export function embedUrl(id, origin) {
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(origin)}`;
}

// The order follows how a judoka works: see the programme, revise, look a word up, then test oneself.
export const TABS = [
  { key: "ref", href: "/referentiel", label: "Référentiel", icon: "referentiel" },
  { key: "home", href: "/", label: "Techniques", icon: "techniques" },
  { key: "lexicon", href: "/lexique", label: "Lexique", icon: "lexique" },
  { key: "uv2", href: "/defi", label: "Défi", icon: "defi" }
];

export function tabBarHtml(current) {
  return TABS.map((tab) => {
    const on = tab.key === current;
    return `<a class="tab-link${on ? " is-current" : ""}" href="${tab.href}" data-tab="${tab.key}"${on ? ' aria-current="page"' : ""}>${icon(tab.icon, "tab-icon")}<span>${tab.label}</span></a>`;
  }).join("");
}

export function routeKey(pathname) {
  const path = pathname.replace(/\/+$/, "").toLowerCase() || "/";
  if (path === "/referentiel") return "ref";
  if (path === "/lexique") return "lexicon";
  if (path === "/defi" || path === "/defi_uv2") return "uv2";
  if (path === "/design") return "design";
  if (path === "/a-propos") return "about";
  return "home";
}

export function plural(count, word) {
  return `${count} ${word}${count > 1 ? "s" : ""}`;
}

// The link to a technique on the Techniques page; the grade is written only beyond the 1er dan,
// so links shared before grades existed keep their meaning.
export function selectionUrl(category, name, dan = 1) {
  const params = new URLSearchParams({ category, technique: name });
  if (dan !== 1) params.set("dan", dan);
  return `/?${params}`;
}

// The grade picker; nothing when the data holds a single grade.
// The one grade control, in the same corner of every page.
export function gradePickerHtml(grades, current, extra = "") {
  if (grades.length < 2) return "";
  const options = grades
    .map(
      (dan) =>
        `<option value="${dan}"${dan === current ? " selected" : ""}>${esc(GRADES[dan].label)}</option>`
    )
    .join("");
  return `<label class="grade-pick${extra ? ` ${extra}` : ""}"><select data-grade-pick aria-label="Grade">${options}</select>${icon("chevronDown", "icon grade-pick-chevron")}</label>`;
}

export function lexiconIntro(dan) {
  if (dan === 1)
    return `Les mots japonais qui composent les noms des techniques et des familles du ${GRADES[1].label}.`;
  const below =
    dan === 2
      ? `ceux du ${GRADES[1].label} sont dans son lexique`
      : "ceux des grades précédents sont dans leurs lexiques";
  return `Les mots japonais que le ${GRADES[dan].label} ajoute aux noms des techniques ; ${below}.`;
}

// A lexicon sense's example: a link to the technique, or the family when only a family name uses the word.
function lexiconExampleHtml(example) {
  if (!example) return "";
  const { technique, family } = example;
  const body = technique
    ? `<a href="${esc(selectionUrl(technique.category, technique.name, technique.dan))}">${esc(formatName(technique.name))}</a>`
    : `famille ${esc(family)}`;
  return `<span class="lexicon-example">ex. ${body}</span>`;
}

function lexiconRowHtml(term, kanji, fr) {
  return (
    `<div class="lexicon-row"><dt><span class="lexicon-word">${term}</span>` +
    `<span class="lexicon-kanji" lang="ja">${esc(kanji)}</span></dt><dd>${fr}</dd></div>`
  );
}

function lexiconSectionHtml(title, rows, count = "") {
  return `<section class="lexicon"><h2 class="section-title">${esc(title)}${count && `<span class="count">${count}</span>`}</h2>
    <dl class="lexicon-list">${rows.join("")}</dl></section>`;
}

// The Lexique page's words: those the grade adds to the names, then the judo terms. `lexicons` maps each
// grade to its entries (from lexiconOf). A search also shows the other grades' matches, after the current grade's.
export function lexiconHtml(lexicons, dan, query = "") {
  const searching = Boolean(query.trim());
  const grades = searching ? [dan, ...[...lexicons.keys()].filter((d) => d !== dan)] : [dan];
  const sections = grades
    .map((d) => [d, filterLexicon(lexicons.get(d), query)])
    .filter(([, entries]) => entries.length)
    .map(([d, entries]) =>
      lexiconSectionHtml(
        GRADES[d].label,
        entries.map((e) =>
          lexiconRowHtml(
            e.forms.map(esc).join(" · "),
            e.senses.map((s) => s.kanji).join(" "),
            e.senses
              .map(
                (s) =>
                  `<span class="lexicon-sense">${esc(s.fr)}${lexiconExampleHtml(s.example)}</span>`
              )
              .join("")
          )
        ),
        plural(entries.length, "mot")
      )
    );
  const terms = filterLexicon(JUDO_TERMS, query);
  if (terms.length) {
    sections.push(
      lexiconSectionHtml(
        "Autres mots à connaître",
        terms.map((t) => lexiconRowHtml(esc(t.word), t.kanji, esc(t.fr)))
      )
    );
  }
  return (
    sections.join("") ||
    '<p class="empty">Aucun mot ne correspond. Essaie un mot japonais, par exemple « gari », ou français, par exemple « hanche ».</p>'
  );
}
