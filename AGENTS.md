# Gokyo : consignes de l'agent

Lire d'abord [`socle/REGLES.md`](socle/REGLES.md), commun à Ayumi, Gokyo et Tanren. Ce qui suit est propre à Gokyo.

- **Technique** : HTML, CSS et JavaScript sans framework ni dépendance, sans serveur. Les outils de `devDependencies` servent seulement aux contrôles.
- **Langue du code** : noms et commentaires en anglais ; textes, documents et commits en français.
- **Style** : `web/styles.css` n'utilise que les tokens de `web/tokens.css`. Règles dans `docs/design-system.md`.
- **Contenu** : `techniques.json` et `web/lexicon.js`. Ne pas inventer une technique, un kanji ou une traduction : partir de l'annexe officielle de la FFJudo.
- **Hors connexion** : l'appli doit marcher sans réseau, sauf les vidéos. Le build calcule seul la liste des fichiers gardés et la version.
- **iPhone** : vérifier aussi dans Chrome, où la barre du navigateur peut cacher le menu du bas.
- **Documents** : `PRD.md` (utilisateurs et parcours), `spec.md` (données et architecture).
