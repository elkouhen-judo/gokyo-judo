# Design system « Tatami »

Gokyo se révise au dojo, téléphone posé au bord du tapis. Le design emprunte ses couleurs au judo : les ceintures, qu’on gagne une à une, et le vermillon des sceaux japonais (*shu*) pour les kanji. La page vivante est sur `/design`.

Deux thèmes :

- **Ceintures** (clair, par défaut) : un dojo lumineux, fond blanc chaud, actions en bleu, et une couleur de ceinture par famille.
- **Tatami** (sombre) : le dojo de nuit, vert très foncé, actions couleur paille. Les familles gardent leur couleur de ceinture.

## Principes

1. **La photo d’abord.** Sur téléphone, la technique occupe l’écran. Les commandes restent dessous et ne la recouvrent jamais.
2. **La couleur dit la famille.** Chaque famille porte une ceinture : une barrette de couleur, et une teinte légère sur ses cartes (`--belt-wash`). Le repère de la technique en cours prend aussi cette couleur.
3. **Le sceau reste unique.** Le kanji de la technique, écrit de haut en bas dans un cartouche rouge ; ce rouge ne sert à rien d’autre.
4. **Une action principale par écran**, en bleu (paille en thème sombre). Les autres actions sont en contour.
5. **Des mots simples.** Casse de phrase, verbes d’action (« Voir la réponse », « Tirer 10 techniques »), pas de majuscules espacées, pas de flèches ni d’emojis dans les boutons.

## Tokens

Tous les tokens sont dans `web/tokens.css`. Les composants (`web/styles.css`) n’utilisent que les **tokens sémantiques** ; les **primitives** (`--p-*`) servent seulement à les définir. `web/tests/design.test.js` fait respecter ces règles.

### Couleurs

| Token | Ceintures (clair) | Tatami (sombre) | Usage |
| --- | --- | --- | --- |
| `--color-bg` | `#FFFDF7` | `#101A15` | fond de page |
| `--color-surface` | `#FFFFFF` | `#18251E` | cartes, champs, barre d’onglets |
| `--color-sunken` | `#F3EFE4` | `#0B130F` | creux : contrôle segmenté, fond des photos |
| `--color-text` | `#1D1D1F` | `#ECE7CF` | texte |
| `--color-text-muted` | `#5B5B63` | `#A7AE9F` | légendes, compteurs |
| `--color-primary` | bleu `#2F6FD6` | paille `#D8CE9A` | action principale, onglet actif |
| `--color-seal` | `#D7263D` | `#D9482D` | sceau du kanji |
| `--color-on-media` | coton `#FBFAF4` | identique | texte posé sur une photo |
| `--color-scrim` | vert très sombre translucide | identique | voile sous le texte des photos |

### Ceintures

| Famille | Token | Couleur |
| --- | --- | --- |
| Koshi waza | `--belt-yellow` | `#F5B700` |
| Te waza | `--belt-orange` | `#F28C28` |
| Ashi waza | `--belt-green` | `#2E9E5B` |
| Sutemi waza | `--belt-blue` | `#2F6FD6` |
| Osaekomi | `--belt-brown` | `#8B5A2B` |
| Shime waza | `--belt-black` | `#1D1D1F` (`#4A4A50` en sombre) |
| Kansetsu waza | `--belt-red` | `#C8323C` |

La correspondance famille → ceinture est dans `FAMILY_BELTS` (`web/logic.js`). Un composant reçoit sa couleur par `style="--belt: var(--belt-…)"`, posé par `beltStyle()` (`web/views.js`).

Le thème sombre redéfinit les mêmes tokens deux fois : pour `data-theme="dark"` et pour la préférence système. Un test vérifie que les deux listes sont identiques.

### Typographie

- **Archivo**, police variable en largeur. Étroite (75 %) et très grasse pour les noms de techniques et les titres de page, demi-étroite (88 %) pour les titres de section et les familles, normale pour le texte.
- **Shippori Mincho B1** pour les kanji. Le build ne télécharge que les caractères présents dans `techniques.json`.
- Échelle en tierce majeure sur 16 px : `--step--2` à `--step-5`.

### Espace, formes et mouvement

- Grille de 4 px : `--space-1` (4 px) à `--space-7` (48 px).
- Trois rayons hiérarchisés : `--radius-s` (6 px) pour les marques (sceau, puces, vignettes), `--radius-m` (12 px) pour les contrôles, `--radius-l` (20 px) pour les médias et les familles.
- Cible tactile minimale : `--tap` (48 px).
- Durées `--dur-fast` et `--dur-base`, ramenées à zéro si l’utilisateur réduit les animations.

## Composants

| Classe | Rôle |
| --- | --- |
| `.btn`, `.btn-primary`, `.btn-square` | boutons : secondaire, principal, carré pour une icône |
| `.icon-button` (+ `.on-media`) | bouton d’icône, par exemple le thème ; version posée sur une photo |
| `.seal` + `.seal-l`, `-m`, `-s` | sceau vertical du kanji |
| `.belt`, `.belt-tall`, `.chip-belt` | barrette de ceinture et étiquette teintée d’une famille |
| `.chip`, `.count` | étiquette (famille, action dépliante) et compteur discret |
| `.segmented` | choix exclusif entre deux modes |
| `.field`, `.search` | champs de formulaire et recherche |
| `.note` | consigne ou citation, bordée de vert à gauche |
| `.player`, `.poster` | affiche photo et lecteur vidéo |
| `.stage`, `.seams` | scène plein écran de la page Techniques et barre de progression |
| `.family`, `.tech-card` | famille dépliable et carte de technique du Référentiel : sceau, nom, traduction, famille ; contour à la couleur de ceinture quand elle est ouverte |
| `.tab-bar`, `.tab-link` | barre d’onglets ancrée |

Les icônes sont des SVG au trait, dessinés sur une grille de 24 px dans `web/views.js` (`icon(name)`). Elles prennent la couleur du texte.

## Ajouter un composant

1. Réutiliser les tokens sémantiques ; s’il manque une valeur, l’ajouter dans `tokens.css`, dans les deux thèmes si elle change en sombre.
2. Écrire le HTML dans `views.js` s’il est réutilisé, avec un test dans `web/tests/views.test.js`.
3. L’ajouter à la page `/design` (`renderDesign` dans `app.js`).
4. Vérifier à 390 × 844, en clair et en sombre.
