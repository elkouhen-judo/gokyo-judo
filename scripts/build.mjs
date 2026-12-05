// Builds the static site for Vercel: web/ + data + photos -> dist/
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
cpSync("web", "dist", { recursive: true, filter: (src) => !src.startsWith("web/tests") });
cpSync("techniques.json", "dist/techniques.json");
cpSync("assets", "dist/assets", { recursive: true });

// Subset the kanji font to the characters the app actually shows.
const techniques = JSON.parse(readFileSync("techniques.json", "utf8"));
const kanji = [...new Set(techniques.map((t) => t.kanji || "").join(""))].join("");
const html = readFileSync("dist/index.html", "utf8").replaceAll("KANJI_SUBSET", encodeURIComponent(kanji));
writeFileSync("dist/index.html", html);
console.log(`dist/ ready (${kanji.length} kanji in the font subset)`);
