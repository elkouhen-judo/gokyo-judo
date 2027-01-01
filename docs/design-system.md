# Design system « Tatami »

Gokyo se révise au dojo, téléphone posé au bord du tapis. Un seul thème, de nuit, commun avec les applis Ayumi et Tanren : mêmes fonds, même police, même en-tête, même menu du bas. Gokyo garde trois signes à lui : la paille du tatami pour les actions, les ceintures pour les familles, le vermillon des sceaux japonais (*shu*) pour les kanji. La page vivante est sur `/design`.

## Principes

1. **La photo d’abord.** Sur téléphone, la technique occupe l’écran. Les commandes restent dessous et ne la recouvrent jamais.
2. **La couleur dit la famille.** Chaque famille porte une ceinture : une barrette de couleur, et une teinte légère sur ses cartes (`--belt-wash`). Le repère de la technique en cours prend aussi cette couleur.
3. **Le sceau reste unique.** Le kanji de la technique, écrit de haut en bas dans un cartouche rouge ; ce rouge ne sert à rien d’autre.
4. **Une action principale par écran**, en paille. Les autres actions ont un fond gris de nuit.
5. **Des mots simples.** Casse de phrase, verbes d’action (« Voir la réponse », « Tirer 10 techniques »), pas de majuscules espacées, pas de flèches ni d’emojis dans les boutons.

## Tokens

Tous les tokens sont dans `web/tokens.css`. Les composants (`web/styles.css`) n’utilisent que les **tokens sémantiques** ; les **primitives** (`--p-*`) servent seulement à les définir. `web/tests/design.test.js` fait respecter ces règles.

### Couleurs

| Token | Valeur | Usage |
| --- | --- | --- |
| `--color-bg` | `#0A0C14` | fond de page |
| `--color-surface` | `#141824` | cartes, champs, contrôle segmenté |
| `--color-raised` | `#1C2131` | menu du bas, fenêtres |
| `--color-control` | `#262C3C` | boutons secondaires, boutons ronds, état pressé |
| `--color-text` | `#FFFFFF` | texte |
| `--color-text-muted` | `#B4BAC9` | légendes, compteurs |
| `--color-border-strong` | `#6D7488` | contour des champs |
| `--color-primary` | paille `#D8CE9A` | action principale |
| `--color-seal` | `#D9482D` | sceau du kanji |
| `--color-on-media` | coton `#FBFAF4` | texte posé sur une photo |
| `--color-scrim` | nuit translucide | voile sous le texte des photos |

### Ceintures

| Famille | Token | Couleur |
| --- | --- | --- |
| Koshi waza | `--belt-yellow` | `#F5B700` |
| Te waza | `--belt-orange` | `#F28C28` |
| Ashi waza | `--belt-green` | `#2E9E5B` |
| Sutemi waza | `--belt-blue` | `#4A84E0` |
| Osaekomi | `--belt-brown` | `#A66F3A` |
| Shime waza | `--belt-black` | `#7A7F8A` |
| Kansetsu waza | `--belt-red` | `#DB4650` |

La correspondance famille → ceinture est dans `FAMILY_BELTS` (`web/logic.js`). Un composant reçoit sa couleur par `style="--belt: var(--belt-…)"`, posé par `beltStyle()` (`web/views.js`).

Le bleu, le marron, le noir et le rouge sont éclaircis pour rester visibles la nuit. Un test vérifie le contraste des textes (4,5) et des ceintures (3).

### Typographie

- **Sofia Sans**, servie par l’appli (`assets/fonts/`) : elle s’affiche aussi sans réseau. Très grasse pour les noms et les titres, normale pour le texte.
- **Shippori Mincho B1** pour les kanji. Le build ne télécharge que les caractères présents dans `techniques.json`.
- Échelle en tierce majeure sur 16 px : `--step--2` à `--step-5`. Deux tailles communes avec Ayumi et Tanren s’y ajoutent : `--step-title` (32 px) et `--step-tab` (13 px).

### Espace, formes et mouvement

- Grille de 4 px : `--space-1` (4 px) à `--space-7` (48 px).
- Trois rayons hiérarchisés : `--radius-s` (6 px) pour les marques (sceau, puces, vignettes), `--radius-m` (12 px) pour les contrôles, `--radius-l` (16 px) pour les médias et les familles, plus `--radius-pill` pour l’en-tête et l’onglet actif.
- Cible tactile minimale : `--tap` (48 px) ; boutons : `--control-h` (52 px).
- Les cartes n’ont pas de bordure ; une carte ouverte prend le contour de sa ceinture.
- Durées `--dur-fast` et `--dur-base`, ramenées à zéro si l’utilisateur réduit les animations.

## Composants

| Classe | Rôle |
| --- | --- |
| `.btn`, `.btn-primary`, `.btn-square` | boutons : secondaire, principal, carré pour une icône |
| `.icon-button` (+ `.on-media`) | bouton d’icône rond de 44 px, par exemple « À propos » ; version posée sur une photo |
| `.seal` + `.seal-l`, `-m`, `-s` | sceau vertical du kanji |
| `.belt`, `.belt-tall`, `.chip-belt` | barrette de ceinture et étiquette teintée d’une famille |
| `.chip`, `.count` | étiquette (famille, action dépliante) et compteur discret |
| `.segmented` | choix exclusif entre deux modes |
| `.field`, `.search` | champs de formulaire et recherche |
| `.note` | consigne ou citation, bordée de paille à gauche |
| `.player`, `.poster` | affiche photo et lecteur vidéo |
| `.stage`, `.seams` | scène plein écran de la page Techniques et barre de progression |
| `.family`, `.tech-card` | famille dépliable et carte de technique du Référentiel : sceau, nom, traduction, famille ; contour à la couleur de ceinture quand elle est ouverte |
| `.topbar`, `.brand` | en-tête commun : logo de 36 px, nom, commandes rondes |
| `.tab-bar`, `.tab-link` | menu du bas commun : onglets de 60 px, pastille blanche sous l’icône active |

Les icônes sont des SVG au trait, dessinés sur une grille de 24 px dans `web/views.js` (`icon(name)`). Elles prennent la couleur du texte.

## Ajouter un composant

1. Réutiliser les tokens sémantiques ; s’il manque une valeur, l’ajouter dans `tokens.css`.
2. Écrire le HTML dans `views.js` s’il est réutilisé, avec un test dans `web/tests/views.test.js`.
3. L’ajouter à la page `/design` (`renderDesign` dans `app.js`).
4. Vérifier à 320, 375 px et sur ordinateur.
