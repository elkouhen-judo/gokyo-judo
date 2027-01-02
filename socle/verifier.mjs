// Compare le socle de ce dépôt avec celui des autres applis, rangées dans le même dossier parent.
// Autres emplacements possibles : node socle/verifier.mjs <dossier> <dossier>
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const racine = dirname(dirname(fileURLToPath(import.meta.url)));
const voisins = ["competitions-judo", "gokyo-judo", "musculation", "users-dojo"].map((nom) =>
  join(racine, "..", nom)
);
const dossiers = (process.argv.length > 2 ? process.argv.slice(2) : voisins)
  .map((dossier) => resolve(dossier))
  .filter((dossier) => dossier !== racine);

const lire = (chemin) => (existsSync(chemin) ? readFileSync(chemin, "utf8") : null);
const fichiers = (dossier) =>
  existsSync(join(dossier, "socle"))
    ? readdirSync(join(dossier, "socle")).filter((f) => !f.startsWith("."))
    : [];
let ecarts = 0;

for (const dossier of dossiers) {
  if (!existsSync(dossier)) {
    console.log(`absent, non comparé : ${dossier}`);
    continue;
  }
  const noms = new Set([...fichiers(racine), ...fichiers(dossier)]);
  const communs = [...noms].map((nom) => `socle/${nom}`).concat(".prettierrc.json");
  // Ayumi publie avec ses propres scripts : ce fichier n'est comparé que s'il existe des deux côtés.
  const publier = "scripts/publier.mjs";
  if (existsSync(join(racine, publier)) && existsSync(join(dossier, publier)))
    communs.push(publier);

  const differents = communs.filter((f) => lire(join(racine, f)) !== lire(join(dossier, f)));
  ecarts += differents.length;
  console.log(`${differents.length ? "ÉCART" : "identique"} : ${dossier}`);
  for (const fichier of differents) console.log(`  ${fichier}`);
}
process.exit(ecarts ? 1 : 0);
