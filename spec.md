# Spécification technique

## Portée

Ce document décrit les contraintes d’implémentation de Gokyo. Les objectifs produit, les utilisateurs et les parcours sont décrits dans [PRD.md](PRD.md). L’apparence est décrite dans [docs/design-system.md](docs/design-system.md).

## Architecture

- Application web statique en JavaScript natif (modules ES), sans framework ni dépendance.
- `scripts/build.mjs` copie `web/`, `techniques.json` et `assets/` dans `dist/`, et limite la police des kanji aux caractères utilisés.
- Vercel publie `dist/` et renvoie toutes les adresses hors `/assets/` vers `index.html`.
- Le routeur (`web/app.js`) sert `/` (Techniques), `/referentiel`, `/defi` et `/design`. Les anciennes adresses Streamlit (`/Referentiel`, `/Defi_UV2`) restent valides.
- Application web progressive : `web/manifest.webmanifest` la rend installable, `web/sw.js` la fait marcher hors ligne. Le service worker précache toute l’appli et `techniques.json`, répond à toute navigation avec la coquille en cache, et garde les polices Google en cache. Les vidéos YouTube ne sont pas mises en cache ; hors ligne, le lecteur explique qu’elles ont besoin d’internet.
- Pas de backend. La lecture des vidéos dépend de YouTube (`youtube-nocookie.com`). Les polices viennent de Google Fonts.
- L’état de session (sélection, recherche, tirage) est gardé dans `sessionStorage`. Le thème et le grade choisis sont gardés dans `localStorage` (`gokyo-theme`, `gokyo-dan`). Le paramètre `dan` de l’URL l’emporte sur le grade gardé ; un lien sans `dan` qui nomme une technique ouvre le grade de cette technique ; sinon c’est le grade gardé, puis le 1er dan.

## Modèle de données

Chaque entrée de `techniques.json` comporte :

- `category` : famille de la technique ;
- `name` : nom de la technique, avec tirets ;
- `dan` : le grade dont la ligne de l’annexe 1 contient la technique (1, 2 ou 3) ;
- `kanji` : écriture japonaise ;
- `youtube` : URL YouTube ;
- `description` : résumé pédagogique ;
- `comparisons` (facultatif) : vidéos du Kodokan qui comparent la technique à des techniques proches de l’UV2, chacune avec `youtube` et `techniques`, les techniques comparées dans l’ordre du titre Kodokan. Une comparaison figure sur la page de chacune des techniques comparées ; les tests le vérifient.

L’appli ne publie aucune photo de technique : les photos des fiches FFJudo ne sont pas libres de droits, et on n’intègre aucune image sans l’autorisation de son auteur. Chaque technique est représentée par son sceau kanji, et l’affiche de la vidéo par la vignette YouTube. Les tests vérifient qu’aucune photo n’est livrée. Les règles de chaque grade (nombre de techniques tirées, texte de l’épreuve) sont dans `GRADES` (`web/logic.js`). Un grade sans technique dans les données n’est pas proposé.

## Règles d’affichage

- Les familles et les techniques sont générées à partir de `techniques.json`. Les techniques d’une famille sont présentées par ordre alphabétique.
- La page Techniques affiche une technique à la fois, son rang dans la famille, et propose la précédente, la suivante et un menu pour changer de famille. À la dernière technique, l’action principale mène au Défi. Les flèches du clavier changent de technique.
- Les liens du Référentiel ouvrent la page Techniques avec les paramètres `category` et `technique` dans l’URL.
- Le Référentiel filtre en direct par nom ou famille, sans distinction de casse, d’accent ou de tiret, et explique quoi faire quand rien ne correspond.
- Le Défi tire 6 techniques debout et 4 au sol, sans doublon, avec au moins une technique de chaque famille. Le tirage reste affiché jusqu’au suivant.
- Sur la page Techniques, un bouton « Comparer avec … » par vidéo de comparaison, sous la description, lance la vidéo dans le même lecteur.
- Dans le Référentiel, la carte dépliée d’une technique liste ses comparaisons. Chacune ouvre la page Techniques avec le paramètre `video`, qui lance la comparaison puis disparaît de l’URL.
- Le lecteur accepte les formats YouTube `watch`, `youtu.be` et `shorts`. Au toucher, il passe en plein écran et en paysage quand le navigateur le permet, sinon il joue sur place. Un bouton « Retour » et la fin de la vidéo ramènent à l’affiche sans perdre l’état de la page.
- Chaque page propose un bouton de thème clair ou sombre. Le thème suit la préférence système tant que rien n’est choisi.

## Mise en page responsive

- L’interface est conçue d’abord pour les téléphones (référence : 390 × 844).
- Sous 640 px de large, l’affiche de la vidéo occupe tout l’écran au-dessus des commandes et de la barre d’onglets, et aucun texte n’est caché par elles.
- La barre d’onglets est ancrée en bas de l’écran et respecte les zones sûres.
- En paysage sur téléphone, la vidéo occupe tout l’écran ; seules les flèches précédente et suivante restent visibles.
- Toutes les commandes font au moins 44 px de côté et ont un nom accessible.

## Tests

`npm test` lance les tests `node --test` de `web/tests/` : logique (recherche, tirage), composants HTML, données, et règles du design system (aucune couleur brute dans les composants, tous les tokens définis).
