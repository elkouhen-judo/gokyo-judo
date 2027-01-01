// Publie l'appli : dépôt propre et poussé, contrôles, tests, mise en ligne, puis vérification du site.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const { homepage } = JSON.parse(readFileSync("package.json", "utf8"));

function arreter(message) {
  console.error(`Publication arrêtée : ${message}`);
  process.exit(1);
}
function git(...args) {
  const r = spawnSync("git", args, { encoding: "utf8", timeout: 30_000 });
  if (r.status !== 0) arreter(`git ${args[0]} a échoué. ${(r.stderr ?? "").trim()}`);
  return r.stdout.trim();
}
function lancer(commande, ...args) {
  if (spawnSync(commande, args, { stdio: "inherit" }).status !== 0)
    arreter(`${commande} ${args.join(" ")} a échoué.`);
}

if (git("status", "--porcelain", "--untracked-files=no"))
  arreter("des modifications ne sont pas commitées.");
if (git("rev-parse", "--abbrev-ref", "HEAD") !== "main") arreter("la publication part de main.");
git("fetch", "--quiet", "origin", "main");
if (git("rev-parse", "HEAD") !== git("rev-parse", "origin/main"))
  arreter("main et origin/main diffèrent.");

lancer("npm", "run", "--silent", "check");
lancer("npm", "test");

// Vercel peut refuser une publication en l'écrivant seulement dans sa réponse : on lit les deux.
const vercel = spawnSync("vercel", ["deploy", "--prod", "--yes"], {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"]
});
const reponse = `${vercel.stdout ?? ""}${vercel.stderr ?? ""}`;
console.log(reponse);
if (vercel.status !== 0 || /"status":\s*"error"/.test(reponse))
  arreter("Vercel a refusé la mise en ligne.");

for (const chemin of ["/", "/manifest.webmanifest", "/sw.js"]) {
  const r = await fetch(new URL(chemin, homepage), { signal: AbortSignal.timeout(15_000) });
  if (r.status !== 200) arreter(`${homepage}${chemin} répond ${r.status}.`);
  console.log(`200 ${homepage}${chemin}`);
}
