# Mode « Reconnaître la photo » — design

## Intention
Deuxième mode de gamification dans la page Défi UV2 : une photo de technique s'affiche seule, il faut retrouver son nom de tête, puis s'auto-évaluer.

## Approches
- **Sélecteur de mode dans Défi UV2 (retenu)** : « Tirage examen » / « Reconnaître la photo » en haut de la page.
- Page séparée : écartée, ajoute un 4ᵉ bouton dans un en-tête déjà serré sur mobile.
- Mélanger photo et tirage dans la même liste : écarté, brouille le tirage d'examen.

Mode de réponse choisi par l'utilisateur : auto-évaluation (pas de QCM, pas de saisie).

## Comportement
- Paquet : les 35 techniques de `techniques.json` (toutes ont une photo dans `assets/techniques/`) mélangées, parcourues sans répétition ; remélange à la fin.
- Écran : photo seule → bouton « Révéler le nom » → nom + famille → « ✅ Je savais » / « ❌ À revoir » → photo suivante.
- Compteur discret en session : « Photo n / 35 · k reconnues ». Pas de chrono.
- Fin du paquet : liste des techniques « À revoir » + bouton « Recommencer ».
- Mode « Tirage examen » inchangé.

## Non-objectifs
Filtre debout/sol, persistance entre visites, saisie du nom, QCM.

## Laissé au builder (mes choix)
- État en `st.session_state` ; logique de paquet (mélange, avance, bilan) dans `judo_utils.py`, testée par pytest avec un `Random` injecté.
- Style aligné sur les classes existantes de la page (`draw-section`, `draw-photo`).
