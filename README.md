# gokyo

Gokyo aide les judokas à réviser sur leur téléphone les techniques de l’UV2, du 1er au 3e dan. C’est une application web statique, sans backend, déployée sur Vercel.

- **Techniques** : une technique par écran, avec son kanji, sa description et sa vidéo.
- **Grade** : le judoka choisit son grade (1er, 2e ou 3e dan) ; toutes les pages le suivent.
- **Référentiel** : les techniques du grade rangées par famille, avec une recherche et le lien vers l’annexe officielle de la FFJudo.
- **Lexique** : les mots japonais que le grade ajoute aux noms, avec leur sens, un exemple et une recherche en japonais ou en français.
- **Défi UV2** : un tirage comme le jour de l’examen, selon le grade (6 + 4 au 1er dan, 6 + 3 au 2e, 3 + 2 au 3e).
- **À propos** (`/a-propos`, bouton ⓘ en haut de chaque page) : l’objectif de l’appli, l’origine des contenus, les données et le contact.

Gokyo forme un ensemble avec Ayumi et Tanren : voir les [règles communes](socle/REGLES.md) et [AGENTS.md](AGENTS.md).

Le [PRD](PRD.md) décrit les utilisateurs et les parcours. La [spécification technique](spec.md) décrit les données et l’architecture. Le [design system « Tatami »](docs/design-system.md) décrit les couleurs, la typographie et les composants.

## Appli installable (PWA)

Gokyo s’installe sur l’écran d’accueil et marche sans réseau, sauf les vidéos YouTube.

- **Android, Chrome, Edge** : bouton « Installer Gokyo » dans le Référentiel, ou menu du navigateur, « Installer l’application ».
- **iPhone, iPad** : dans Safari, bouton Partager, puis « Sur l’écran d’accueil ».

Le service worker (`web/sw.js`) met en cache toute l’appli et les données à la première visite. Le build y écrit la liste des fichiers et un numéro de version calculé sur leur contenu : chaque déploiement remplace le cache à la visite suivante.

## Lancer en local

Il faut Node 20 ou plus récent, puis `npm install` une fois pour les outils de contrôle. L’appli elle-même n’a aucune dépendance.

```bash
npm run dev     # construit dist/ et le sert sur http://localhost:3000
npm test        # tests unitaires (node --test)
                # le service worker s’active aussi en local : en cas de doute, rechargement forcé
npm run build   # construit seulement dist/
npm run check   # analyse du code et format (lancé avant chaque commit)
npm run format  # remet le code au format
npm run socle   # compare les règles communes avec Ayumi et Tanren
```

La page http://localhost:3000/design présente le design system en direct.

## Organisation

```
web/
  index.html      coquille de l’application
  tokens.css      tokens du design system (couleurs, typographie, espacements)
  styles.css      composants, qui n’utilisent que des tokens
  logic.js        fonctions pures : recherche, tirage
  views.js        composants HTML purs : affiche vidéo, sceau, barre d’onglets
  app.js          routeur et pages
  sw.js           service worker : cache hors ligne
  manifest.webmanifest  nom, icônes et couleurs de l’appli installée
  tests/          tests node --test
techniques.json   les techniques : famille, nom, kanji, vidéo YouTube, description
assets/           logo, icônes et police de l’appli
scripts/build.mjs copie web/, les données et les icônes dans dist/
```

## Déploiement

Le site est en ligne sur https://gokyo-dojo.vercel.app (projet Vercel `gokyo`). `npm run app:deploy:prod` contrôle, teste, publie et vérifie le site. Vercel exécute `npm run build` et publie `dist/` (voir `vercel.json`). Toutes les adresses hors `/assets/` renvoient vers `index.html`, et le routeur choisit la page.
