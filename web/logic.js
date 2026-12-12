// Pure functions shared by the pages. No DOM access: tested with `node --test`.

export const GROUND_CATEGORIES = new Set(["Osaekomi", "Shime waza", "Kansetsu waza"]);

export const CATEGORY_DESCRIPTIONS = {
  "Koshi waza": "Techniques de hanche",
  "Te waza": "Techniques de bras",
  "Ashi waza": "Techniques de jambe",
  "Sutemi waza": "Techniques de sacrifice",
  "Osaekomi": "Immobilisations",
  "Shime waza": "Étranglements",
  "Kansetsu waza": "Clés de coude",
};

// Each family wears a belt colour, in the order of the French belts: standing yellow to blue, ground brown to red.
export const FAMILY_BELTS = {
  "Koshi waza": "yellow",
  "Te waza": "orange",
  "Ashi waza": "green",
  "Sutemi waza": "blue",
  "Osaekomi": "brown",
  "Shime waza": "black",
  "Kansetsu waza": "red",
};

// The UV2 of each grade, from the 2026-2027 official texts (§ 3.3): what the jury draws, and how the exam goes.
export const GRADES = {
  1: {
    label: "1er dan", standing: 6, ground: 4,
    exam: [
      "Le jury demande 6 techniques debout (nage-waza) et 4 au sol (ne-waza), une par une, en couvrant toutes les familles.",
      "Montre les projections en déplacement et les techniques au sol en situation d’étude (renversement ou position quadrupédique).",
      "Une méconnaissance est admise dans chacun des deux domaines. L’épreuve dure 5 minutes au maximum.",
    ],
    drawNote: "Comme le jour de l’examen : 6 techniques debout et 4 au sol, toutes les familles représentées. Réalise-les dans l’ordre, sans chrono.",
  },
  2: {
    label: "2e dan", standing: 6, ground: 3,
    exam: [
      "Tu commences par 1 technique debout et 1 au sol de ton choix, pendant 3 à 4 minutes.",
      "Le jury demande ensuite 6 techniques debout (nage-waza) et 3 au sol (ne-waza), différentes des tiennes.",
      "Montre les projections dans un contexte dynamique (déplacements, enchaînements) et les techniques au sol en situation d’étude. L’épreuve du jury dure 5 minutes au maximum.",
    ],
    drawNote: "Comme la partie du jury : 6 techniques debout et 3 au sol, tirées dans les programmes du 1er et du 2e dan. Réalise-les dans l’ordre, sans chrono.",
  },
  3: {
    label: "3e dan", standing: 3, ground: 2,
    exam: [
      "Tu commences par 3 techniques debout de ton choix, dans des directions différentes, et 2 au sol à partir de situations de combat : 8 minutes au maximum.",
      "Le jury demande ensuite 3 techniques debout et 2 au sol, en 5 minutes au maximum.",
    ],
    drawNote: "Comme la partie du jury : 3 techniques debout et 2 au sol, de familles différentes, tirées dans les programmes du 1er au 3e dan. Réalise-les dans l’ordre, sans chrono.",
  },
};

// The grades that have techniques in the data, ascending.
export function gradesOf(techniques) {
  return [...new Set(techniques.map((t) => t.dan))].sort((a, b) => a - b);
}

// The techniques a grade adds (its line of the official annex).
export function ofGrade(techniques, dan) {
  return techniques.filter((t) => t.dan === dan);
}

// Everything the jury of a grade may ask: its line and the lines of the grades below.
export function upToGrade(techniques, dan) {
  return techniques.filter((t) => t.dan <= dan);
}

export function parseDan(value, available) {
  if (!/^\d+$/.test(value ?? "")) return null;
  const dan = Number(value);
  return available.includes(dan) ? dan : null;
}

// A draw or a photo deck saved in the session belongs to the grade it was made in.
export function ofDan(saved, dan) {
  return saved && saved.dan === dan ? saved : null;
}

export function hasPhoto(technique) {
  return technique.photo !== false;
}

export function beltOf(category) {
  return FAMILY_BELTS[category] || "black";
}

export function formatName(name) {
  return name.replaceAll("-", " ");
}

export function categoriesOf(techniques) {
  return [...new Set(techniques.map((t) => t.category))];
}

// Keeps the order of techniques.json, where similar techniques sit next to each other.
export function techniquesOf(techniques, category) {
  return techniques.filter((t) => t.category === category);
}

export function normalizeSearchText(value) {
  return value
    .toLocaleLowerCase("fr")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replaceAll("-", " ");
}

export function filterTechniques(techniques, query) {
  const q = normalizeSearchText(query.trim());
  if (!q) return techniques;
  return techniques.filter((t) => normalizeSearchText(`${t.name} ${t.category}`).includes(q));
}

export function extractYoutubeId(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (parsed.hostname.endsWith("youtu.be")) return parsed.pathname.replace(/^\//, "").split("/")[0];
  if (parsed.pathname.includes("/shorts/")) return parsed.pathname.split("/shorts/")[1].split("/")[0];
  return parsed.searchParams.get("v") || url;
}

export function imagePath(name, thumb = false) {
  return `/assets/techniques/${thumb ? "thumbs/" : ""}${name.toLowerCase()}.jpg`;
}

function sample(items, count, random) {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function shuffle(items, random = Math.random) {
  return sample(items, items.length, random);
}

// Draws `count` techniques without duplicates, with at least one from each category.
// When there are fewer techniques to draw than categories, they come from distinct categories.
export function drawByCategory(techniques, categories, count, random = Math.random) {
  if (count < categories.length) categories = sample(categories, count, random);
  const byCategory = categories.map((c) => techniques.filter((t) => t.category === c));
  if (byCategory.some((items) => items.length === 0)) throw new Error("Every requested category must contain techniques.");
  const total = byCategory.reduce((n, items) => n + items.length, 0);
  if (count > total) throw new Error("The draw count cannot exceed the available techniques.");

  const draw = byCategory.map((items) => items[Math.floor(random() * items.length)]);
  const remaining = byCategory.flat().filter((t) => !draw.includes(t));
  return [...draw, ...sample(remaining, count - draw.length, random)];
}

export function newPhotoDeck(techniques, random = Math.random) {
  if (!techniques.length) throw new Error("The photo deck needs at least one technique.");
  return { order: shuffle(techniques.map((t) => t.name), random), position: 0, revealed: false, known: [], review: [] };
}

export function currentPhoto(deck) {
  return deck.position < deck.order.length ? deck.order[deck.position] : null;
}

export function revealPhoto(deck) {
  return { ...deck, revealed: true };
}

export function answerPhoto(deck, known) {
  const name = currentPhoto(deck);
  if (name === null) return deck;
  const pile = known ? "known" : "review";
  return { ...deck, [pile]: [...deck[pile], name], position: deck.position + 1, revealed: false };
}

// The technique `step` places away (-1 or +1) in one continuous sequence:
// after the last technique of a family comes the first of the next family, and round.
export function stepTechnique(techniques, categories, category, name, step) {
  const sequence = categories.flatMap((c) => techniquesOf(techniques, c).map((t) => ({ category: c, name: t.name })));
  const at = sequence.findIndex((t) => t.category === category && t.name === name);
  return sequence[(at + step + sequence.length) % sequence.length];
}
