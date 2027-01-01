// The Japanese words the technique and family names are made of. No DOM access: tested with `node --test`.
// A word keyed by its plain form lists the forms it takes inside a name (koshi becomes goshi after
// another word); a word written with two kanji has a sense for each, and a technique keeps the one in its kanji.
import { normalizeSearchText } from "./logic.js";

export const LEXICON = {
  arashi: { senses: [{ kanji: "嵐", fr: "tempête" }] },
  ashi: {
    senses: [
      { kanji: "足", fr: "pied, jambe" },
      { kanji: "脚", fr: "jambe" }
    ]
  },
  daki: { senses: [{ kanji: "抱", fr: "serrer dans ses bras" }] },
  de: { senses: [{ kanji: "出", fr: "qui avance" }] },
  eri: { senses: [{ kanji: "襟", fr: "col, revers de la veste" }] },
  gyaku: { senses: [{ kanji: "逆", fr: "inversé" }] },
  ha: { senses: [{ kanji: "羽", fr: "aile" }] },
  hadaka: { senses: [{ kanji: "裸", fr: "nu, sans saisir la veste" }] },
  hane: { senses: [{ kanji: "跳", fr: "ressort, rebond" }] },
  hara: { senses: [{ kanji: "腹", fr: "ventre, abdomen" }] },
  harai: { forms: ["harai", "barai"], senses: [{ kanji: "払", fr: "balayer" }] },
  hishigi: { senses: [{ kanji: "挫", fr: "briser, écraser" }] },
  hiza: { senses: [{ kanji: "膝", fr: "genou" }] },
  hon: { senses: [{ kanji: "本", fr: "de base, principal" }] },
  ippon: { senses: [{ kanji: "一本", fr: "un seul (bras)" }] },
  juji: { senses: [{ kanji: "十字", fr: "croix" }] },
  kaeshi: { forms: ["kaeshi", "gaeshi"], senses: [{ kanji: "返", fr: "renverser, contrer" }] },
  kake: { forms: ["kake", "gake"], senses: [{ kanji: "掛", fr: "accrocher, attaquer" }] },
  kami: { senses: [{ kanji: "上", fr: "supérieur, par le haut" }] },
  kansetsu: { senses: [{ kanji: "関節", fr: "articulation" }] },
  karami: { forms: ["karami", "garami"], senses: [{ kanji: "緘", fr: "enrouler, emmêler" }] },
  kari: { forms: ["kari", "gari"], senses: [{ kanji: "刈", fr: "faucher" }] },
  kata: {
    senses: [
      { kanji: "肩", fr: "épaule" },
      { kanji: "片", fr: "un seul, à moitié" }
    ]
  },
  katame: { forms: ["katame", "gatame"], senses: [{ kanji: "固", fr: "contrôle, tenir ferme" }] },
  kesa: {
    forms: ["kesa", "gesa"],
    senses: [{ kanji: "袈裟", fr: "écharpe (en travers du buste)" }]
  },
  kibisu: { senses: [{ kanji: "踵", fr: "talon" }] },
  ko: { senses: [{ kanji: "小", fr: "petit" }] },
  koshi: { forms: ["koshi", "goshi"], senses: [{ kanji: "腰", fr: "hanche" }] },
  kubi: { senses: [{ kanji: "首", fr: "cou" }] },
  kuchiki: { senses: [{ kanji: "朽木", fr: "arbre mort, bois pourri" }] },
  kuruma: { forms: ["kuruma", "guruma"], senses: [{ kanji: "車", fr: "roue" }] },
  kuzure: { senses: [{ kanji: "崩", fr: "variante (forme modifiée)" }] },
  makikomi: { senses: [{ kanji: "巻込", fr: "enrouler, entraîner en s’enroulant" }] },
  makura: { senses: [{ kanji: "枕", fr: "oreiller" }] },
  mata: { senses: [{ kanji: "股", fr: "cuisse" }] },
  morote: {
    senses: [
      { kanji: "諸手", fr: "les deux mains" },
      { kanji: "双手", fr: "les deux mains" }
    ]
  },
  nage: { senses: [{ kanji: "投", fr: "projection, projeter" }] },
  nami: { senses: [{ kanji: "並", fr: "normal, ordinaire" }] },
  o: { senses: [{ kanji: "大", fr: "grand" }] },
  okuri: { senses: [{ kanji: "送", fr: "glisser, accompagner" }] },
  osaekomi: { senses: [{ kanji: "抑込", fr: "immobilisation" }] },
  otoshi: { senses: [{ kanji: "落", fr: "faire tomber" }] },
  ryo: { senses: [{ kanji: "両", fr: "les deux" }] },
  sankaku: { senses: [{ kanji: "三角", fr: "triangle" }] },
  sasae: { senses: [{ kanji: "支", fr: "bloquer, soutenir" }] },
  seoi: { senses: [{ kanji: "背負", fr: "porter sur le dos" }] },
  shiho: { senses: [{ kanji: "四方", fr: "quatre coins" }] },
  shime: { forms: ["shime", "jime"], senses: [{ kanji: "絞", fr: "étranglement, étrangler" }] },
  sode: { senses: [{ kanji: "袖", fr: "manche" }] },
  soto: { senses: [{ kanji: "外", fr: "extérieur" }] },
  sukashi: { senses: [{ kanji: "すかし", fr: "esquive (faire passer dans le vide)" }] },
  sukui: { senses: [{ kanji: "掬", fr: "cueillir, ramasser" }] },
  sumi: { senses: [{ kanji: "隅", fr: "coin, angle" }] },
  sutemi: { senses: [{ kanji: "捨身", fr: "sacrifice (tori va au sol pour projeter)" }] },
  tai: { senses: [{ kanji: "体", fr: "corps" }] },
  tani: { senses: [{ kanji: "谷", fr: "vallée" }] },
  taoshi: { senses: [{ kanji: "倒", fr: "renverser" }] },
  tate: { senses: [{ kanji: "縦", fr: "vertical, à cheval" }] },
  tawara: { senses: [{ kanji: "俵", fr: "sac de riz" }] },
  te: { senses: [{ kanji: "手", fr: "main" }] },
  tomoe: { senses: [{ kanji: "巴", fr: "cercle, tourbillon" }] },
  tsubame: { senses: [{ kanji: "燕", fr: "hirondelle" }] },
  tsukkomi: { senses: [{ kanji: "突込", fr: "enfoncer, pousser" }] },
  tsuri: { senses: [{ kanji: "釣", fr: "soulever (comme on pêche)" }] },
  tsurikomi: { senses: [{ kanji: "釣込", fr: "soulever et tirer vers soi" }] },
  uchi: { senses: [{ kanji: "内", fr: "intérieur" }] },
  ude: { senses: [{ kanji: "腕", fr: "bras" }] },
  uki: { senses: [{ kanji: "浮", fr: "flottant" }] },
  ura: { senses: [{ kanji: "裏", fr: "arrière, dos" }] },
  ushiro: { senses: [{ kanji: "後", fr: "arrière, derrière" }] },
  utsuri: { senses: [{ kanji: "移", fr: "changer, transférer" }] },
  wakare: { senses: [{ kanji: "分", fr: "se séparer" }] },
  waki: { senses: [{ kanji: "腋", fr: "aisselle" }] },
  waza: { senses: [{ kanji: "技", fr: "technique" }] },
  yama: { senses: [{ kanji: "山", fr: "montagne" }] },
  yoko: { senses: [{ kanji: "横", fr: "côté, sur le côté" }] }
};

// Words the descriptions and the exam rules use, whatever the grade.
export const JUDO_TERMS = [
  { word: "tori", kanji: "取", fr: "celui qui fait la technique" },
  { word: "uke", kanji: "受", fr: "celui qui la reçoit (et se défend)" },
  { word: "nage-waza", kanji: "投技", fr: "techniques de projection" },
  { word: "ne-waza", kanji: "寝技", fr: "techniques au sol" }
];

const BY_FORM = new Map(
  Object.entries(LEXICON).flatMap(([base, entry]) =>
    (entry.forms || [base]).map((form) => [form, base])
  )
);

const wordsOf = (text) =>
  text
    .toLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean);

// The base word of a form found in a name ("gari" -> "kari"), or null when the lexicon lacks it.
export function baseOf(form) {
  return BY_FORM.get(form.toLowerCase()) ?? null;
}

// The words of these techniques' names and families, alphabetical by the form shown first. Each keeps the forms the names use
// and, for a word with several kanji, only the senses these techniques write; each sense carries an example, the first
// technique that writes it ({ technique }), or its family when only a family name uses the word ({ family }).
// Given the techniques of the grades below, it keeps only what they lack: a new word, or a known word with a new kanji
// (ashi written 脚 at the 3e dan).
export function lexiconOf(techniques, known = []) {
  const found = new Map(); // base -> { forms: Set, examples: Map(kanji -> example) }
  const add = (form, kanji, example) => {
    const base = baseOf(form);
    if (!base) return;
    const entry = found.get(base) || { forms: new Set(), examples: new Map() };
    entry.forms.add(form);
    const senses = LEXICON[base].senses;
    // A family name has no kanji in the data: it takes the word's first sense.
    for (const sense of kanji === null
      ? senses.slice(0, 1)
      : senses.filter((s) => kanji.includes(s.kanji))) {
      const current = entry.examples.get(sense.kanji);
      if (!current || (current.family && example.technique))
        entry.examples.set(sense.kanji, example);
    }
    found.set(base, entry);
  };
  for (const t of techniques) {
    for (const form of wordsOf(t.name)) add(form, t.kanji || "", { technique: t });
    for (const form of wordsOf(t.category)) add(form, null, { family: t.category });
  }
  const seen = new Set(
    known.length ? lexiconOf(known).flatMap((e) => e.senses.map((s) => `${e.word} ${s.kanji}`)) : []
  );
  return [...found.entries()]
    .map(([base, { forms, examples }]) => ({
      word: base,
      forms: (LEXICON[base].forms || [base]).filter((f) => forms.has(f)),
      senses: LEXICON[base].senses
        .filter((s) => examples.has(s.kanji) && !seen.has(`${base} ${s.kanji}`))
        .map((s) => ({ ...s, example: examples.get(s.kanji) }))
    }))
    .filter((e) => e.senses.length)
    .sort((a, b) => a.forms[0].localeCompare(b.forms[0])); // in the order a reader looks them up
}

// The entries, or judo terms, a search matches: by any form of the word, its kanji or its meaning.
export function filterLexicon(entries, query) {
  const q = normalizeSearchText(query.trim());
  if (!q) return entries;
  return entries.filter((e) => {
    const senses = e.senses || [e];
    const texts = [
      e.word,
      ...(LEXICON[e.word]?.forms || []),
      ...senses.flatMap((s) => [s.kanji, s.fr])
    ];
    return texts.some((text) => normalizeSearchText(text).includes(q));
  });
}
