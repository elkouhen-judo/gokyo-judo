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

// Each comparison video of these techniques once, with all the techniques it sets side by side.
export function familyComparisons(techniques) {
  const byVideo = new Map();
  for (const t of techniques) {
    for (const c of t.comparisons || []) {
      if (!byVideo.has(c.youtube)) byVideo.set(c.youtube, { youtube: c.youtube, names: c.techniques });
    }
  }
  return [...byVideo.values()];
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

// Draws `count` techniques with at least one from each category, without duplicates.
export function drawByCategory(techniques, categories, count, random = Math.random) {
  if (count < categories.length) throw new Error("The draw count must cover every requested category.");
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
