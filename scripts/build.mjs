// Builds the static site for Vercel: web/ + data + icons -> dist/
import {
  cpSync,
  rmSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  statSync
} from "node:fs";
import { createHash } from "node:crypto";
import { join, relative, sep } from "node:path";
import { JUDO_TERMS, LEXICON } from "../web/lexicon.js";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
cpSync("web", "dist", { recursive: true, filter: (src) => !src.startsWith("web/tests") });
cpSync("techniques.json", "dist/techniques.json");
cpSync("assets", "dist/assets", { recursive: true });

// Subset the kanji font to the characters the app actually shows: the techniques' and the lexicon's.
const techniques = JSON.parse(readFileSync("techniques.json", "utf8"));
const lexiconKanji = [...Object.values(LEXICON).flatMap((e) => e.senses), ...JUDO_TERMS].map(
  (s) => s.kanji
);
const kanji = [
  ...new Set([...techniques.map((t) => t.kanji || ""), ...lexiconKanji].join(""))
].join("");
const html = readFileSync("dist/index.html", "utf8").replaceAll(
  "KANJI_SUBSET",
  encodeURIComponent(kanji)
);
writeFileSync("dist/index.html", html);

// Precache every file but the service worker; its version changes whenever a file does.
const files = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
const precache = files("dist")
  .filter(
    (path) =>
      path !== join("dist", "sw.js") && !path.endsWith(".DS_Store") && !path.endsWith("icon.svg")
  )
  .sort();
const hash = createHash("sha256").update(readFileSync("web/sw.js"));
for (const path of precache) hash.update(path).update(readFileSync(path));
const version = hash.digest("hex").slice(0, 12);
// The shell is cached as "/" (some servers redirect /index.html), and served for every page.
const urls = precache
  .map((path) => "/" + relative("dist", path).split(sep).join("/"))
  .map((url) => (url === "/index.html" ? "/" : url));
const sw = readFileSync("dist/sw.js", "utf8")
  .replace("__VERSION__", version)
  .replace("__PRECACHE__", JSON.stringify(urls, null, 2));
writeFileSync("dist/sw.js", sw);

console.log(
  `dist/ ready: ${kanji.length} kanji in the font subset, ${urls.length} files precached, version ${version}`
);
