# Gokyo pour le 2e et le 3e dan

## Intention

Gokyo aide aujourd’hui à réviser l’UV2 du 1er dan. On veut que les judokas qui préparent le 2e dan, puis le 3e, s’en servent de la même façon. Le 2e dan vient d’abord. Le 3e dan suivra : ajouter un grade ne doit demander que des données, pas de code.

## Objectifs

- Le judoka choisit son grade une fois. Toutes les pages suivent ce choix : Techniques, Référentiel et Défi.
- Chaque grade a ses techniques, sa description de l’épreuve et son tirage d’examen.
- Les utilisateurs actuels ne voient aucun changement tant qu’ils ne touchent pas au sélecteur.

## Hors périmètre

- Les UV autres que l’UV2 (kata, efficacité, engagement).
- Le contenu du 3e dan dans ce premier temps. Le mécanisme le prévoit, les fiches viendront plus tard.
- Les défenses jujitsu : le règlement 2026-2027 les a retirées de l’UV2.

## Ce qui ferait échouer le projet

- Un lien partagé avant ce changement ouvre une autre technique que prévu, ou une erreur.
- Le 1er dan change de comportement : tirage, ordre, textes.
- Ajouter le 3e dan oblige à toucher aux pages.

## Sources

- Règlement : Textes officiels FFJDA 2026-2027, § 3.3.2 et 3.3.3, page 98.
- Liste des techniques : l’annexe 1 « Programme technique judo pour l’UV2 du 1er au 3e dan ». Le PDF fédéral répond par une erreur 500 ; la liste vient de sa reprise par JudoLink (judolink.app/uv2-2e-dan-judo, uv2-3e-dan-judo). Il faudra la comparer au PDF fédéral dès qu’il sera de nouveau en ligne.
- Ligne du 2e dan : 29 techniques, 19 debout et 10 au sol. Ligne du 3e dan : 26 techniques, 17 debout et 9 au sol. Toutes les familles sont représentées dans chaque ligne.

## Épreuves (partie tirée par le jury)

| Grade | Debout | Au sol | Ce que dit le règlement en plus |
|---|---|---|---|
| 1er dan | 6 | 4 | toutes les familles couvertes, 1 méconnaissance admise par domaine |
| 2e dan | 6 | 3 | précédée de 1 technique debout et 1 au sol au choix du candidat (3 à 4 min) |
| 3e dan | 3 | 2 | précédée de 3 techniques debout et 2 au sol au choix du candidat (8 min max) |

## Approches envisagées

1. **Une appli, le grade comme réglage** (retenue). Un sélecteur « 1er dan | 2e dan | 3e dan », un seul fichier de données, des règles par grade. Une seule appli à installer et à maintenir.
2. **Une appli par grade.** Trois déploiements presque identiques à maintenir, et le judoka qui passe au grade suivant doit en installer une autre.
3. **Le grade dans le chemin** (`/2dan/...`). Casse les liens déjà partagés et double les routes, pour un gain nul par rapport à `?dan=2`.

## Conception

### Données

- `techniques.json` reste un seul fichier. Chaque entrée reçoit `dan` : 1, 2 ou 3, la ligne de l’annexe où elle figure.
- Les règles de chaque grade vivent à un seul endroit, dans `web/logic.js` : nombre de techniques debout et au sol, et texte de l’épreuve pour le Référentiel.
- Photo et vignette restent obligatoires pour le 1er dan. Pour les 2e et 3e dans, elles sont facultatives : sans photo, la carte de la page Techniques et le Référentiel montrent le sceau kanji, et le quiz photo ne propose pas la technique. Les tests vérifient qu’une photo existe dès que le fichier est attendu, et que chaque technique sans photo est bien d’un grade 2 ou 3.
- Les comparaisons Kodokan peuvent relier deux techniques de grades différents. Le lien ouvre la technique dans son propre grade.

### Choix du grade

- Un contrôle segmenté « 1er dan | 2e dan | 3e dan » en haut des pages Techniques, Référentiel et Défi. Sur la page Techniques, il se place dans la feuille « Choisir une technique », pour ne pas couvrir la photo.
- Le grade choisi est gardé dans `localStorage`, comme le thème. Sans choix, c’est le 1er dan.
- Le paramètre `dan` de l’URL l’emporte sur le choix gardé, et le remplace. Les liens de partage et les liens internes le portent quand le grade n’est pas le 1er dan. Un lien sans `dan` ouvre le 1er dan : les liens déjà partagés gardent leur sens.
- Un grade sans aucune technique dans les données n’apparaît pas dans le sélecteur. Tant que le 3e dan n’a pas de fiches, le sélecteur montre deux choix.

### Pages

- **Techniques** : parcourt la ligne du grade choisi, famille par famille, avec les mêmes flèches et le même menu.
- **Référentiel** : titre « Référentiel UV2 », chapeau « Les 29 techniques du programme du 2e dan ». La recherche reste dans le grade. « Le jour de l’UV2 » décrit l’épreuve du grade.
- **Défi, tirage** : pioche dans le grade choisi et dans les grades précédents, car le jury peut demander toute technique de l’annexe 1. Les nombres suivent le tableau ci-dessus. Le tirage couvre toutes les familles quand le nombre le permet (1er et 2e dan) ; sinon il prend des familles différentes (3e dan : 3 familles debout sur 4, 2 au sol sur 3). Changer de grade efface le tirage affiché.
- **Défi, quiz photo** : même périmètre que le tirage, limité aux techniques qui ont une photo. Changer de grade recommence le paquet.
- Textes fixes à rendre dépendants du grade : le chapeau du Référentiel, « Le jour de l’UV2 », la note du tirage, le libellé du bouton (« Tirer 9 techniques »), la balise meta et la description du manifeste (« 1er au 3e dan »).

### Contenu du 2e dan

Pour chacune des 29 techniques : nom, famille, kanji, vidéo de démonstration du Kodokan, description qui commence par le nom traduit (« Hanche soulevée : … »), et si possible photo et vignette. Les photos du 1er dan viennent des fiches d’évaluation FFJDA : on cherchera celles du 2e dan dans les fiches d’évaluation du 2e dan. Les techniques proches se suivent dans le fichier, comme pour le 1er dan.

## Ordre de travail

1. Le mécanisme des grades, avec les seules données du 1er dan. Aucun changement visible, le sélecteur reste caché puisqu’un seul grade a des fiches.
2. Le contenu du 2e dan. Le sélecteur apparaît.
3. Plus tard, le 3e dan, sans toucher au code.

## Laissé au constructeur

- Le libellé exact des textes d’épreuve, en reprenant le règlement.
- Le choix des vidéos Kodokan et la rédaction des descriptions, sur le modèle du 1er dan.
- La mise à jour du PRD, de la spécification et du README.
