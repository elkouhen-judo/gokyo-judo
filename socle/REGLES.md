# Socle commun : Ayumi, Gokyo, Tanren, Comptes

Ces applis forment un même ensemble. Ce dossier est **identique dans les quatre dépôts**. Les règles propres à une appli sont dans son `AGENTS.md` ; en cas de conflit, c'est lui qui gagne.

| Appli | Dépôt | Adresse | Rôle |
|---|---|---|---|
| Ayumi | `competitions-judo` | https://ayumi-dojo.vercel.app | suivi des compétitions du club |
| Gokyo | `gokyo-judo` | https://gokyo-dojo.vercel.app | révision des techniques de judo |
| Tanren | `musculation` | https://tanren-dojo.vercel.app | musculation et footing |
| Comptes | `users-dojo` | https://users-dojo.vercel.app | personnes, clubs et accès à Ayumi et Tanren |

## Travailler

1. Comprendre le besoin avant le code. Si la demande est ambiguë, poser la question avant de modifier.
2. Changer le minimum. Garder les habitudes du dépôt, éviter les dépendances, retirer le code devenu inutile.
3. Concevoir pour le téléphone d'abord, puis vérifier sur ordinateur.
4. Après un changement d'écran, comparer des captures avant/après à 375 px et sur ordinateur.
5. Dire ce qui a été vérifié, ce qui ne l'a pas été et ce qui a échoué.
6. Demander l'accord avant de pousser ou de publier. Décrire d'abord ce qui change.

## Commandes, les mêmes partout

| Commande | Effet |
|---|---|
| `npm run check` | analyse du code et format |
| `npm test` | tous les tests |
| `npm run format` | remet le code au format |
| `npm run app:deploy:prod` | contrôle, teste, publie, puis vérifie le site |
| `npm run socle` | compare le socle avec les autres dépôts |

- `check` tourne avant chaque commit et `npm test` avant chaque push (`.githooks/`, activés par `npm install`).
- `--no-verify` est réservé aux urgences, avec l'accord de l'utilisateur.
- La publication part de `main`, poussée et sans modification en attente.

## Écrire

- Commits en français, sur `main` : ce qui change et pourquoi.
- Textes d'écran : mots simples, verbes d'action, casse de phrase.
- Gokyo et Tanren tutoient. Ayumi vouvoie, car elle s'adresse aussi aux parents ; Comptes aussi.
- Mêmes mots pour les mêmes gestes : « Se connecter avec Google », « Se déconnecter ».
- Aucun secret ni donnée personnelle dans le code, les tests ou les commits.

## Look commun

`theme.json` fixe la police, les fonds, les textes et les tailles communs. Dans chaque appli, un test échoue si sa feuille de style s'en écarte. Les accents de couleur restent propres à chaque appli.

## Changer le socle

Modifier `socle/` dans un dépôt, recopier le dossier dans les autres, puis lancer `npm run socle`. Le format du code (`.prettierrc.json`) et `scripts/publier.mjs` (Gokyo, Tanren et Comptes) suivent la même règle.
