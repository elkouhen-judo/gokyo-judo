# gokyo

Gokyo aide les judokas à réviser sur leur téléphone les techniques de l’UV2 (programme du 1er dan). C’est une application web statique, sans backend, déployée sur Vercel.

- **Techniques** : une technique par écran, avec sa photo, son kanji, sa description et sa vidéo.
- **Référentiel** : les 35 techniques rangées par famille, avec une recherche et le lien vers l’annexe officielle de la FFJudo.
- **Défi UV2** : un tirage de 10 techniques comme le jour de l’examen, ou un quiz pour reconnaître les techniques en photo.

Le [PRD](PRD.md) décrit les utilisateurs et les parcours. La [spécification technique](spec.md) décrit les données et l’architecture. Le [design system « Tatami »](docs/design-system.md) décrit les couleurs, la typographie et les composants.

## Lancer en local

Il faut Node 20 ou plus récent.

```bash
npm run dev     # construit dist/ et le sert sur http://localhost:3000
npm test        # tests unitaires (node --test)
npm run build   # construit seulement dist/
```

La page http://localhost:3000/design présente le design system en direct.

## Organisation

```
web/
  index.html      coquille de l’application
  tokens.css      tokens du design system (couleurs, typographie, espacements)
  styles.css      composants, qui n’utilisent que des tokens
  logic.js        fonctions pures : recherche, tirage, quiz photo
  views.js        composants HTML purs : affiche vidéo, sceau, barre d’onglets
  app.js          routeur et pages
  tests/          tests node --test
techniques.json   les techniques : famille, nom, kanji, vidéo YouTube, description
assets/           logo et photos des techniques (grandes et vignettes)
scripts/build.mjs copie web/, les données et les photos dans dist/
```

## Déploiement

Le site est en ligne sur https://gokyo-dojo.vercel.app (projet Vercel `gokyo`). Vercel exécute `npm run build` et publie `dist/` (voir `vercel.json`). Toutes les adresses hors `/assets/` renvoient vers `index.html`, et le routeur choisit la page.
