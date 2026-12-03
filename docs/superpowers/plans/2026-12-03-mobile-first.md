# Mobile first Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** Média unique plein écran sur chaque page, vidéo en vrai plein écran avec retour facile.
**Spec:** `docs/superpowers/specs/2026-12-03-mobile-first-design.md`

## Global Constraints
- Breakpoint mobile : `@media (max-width: 640px)`. Paysage existant (`pointer: coarse`) inchangé.
- Tests : `.venv/bin/python -m unittest discover tests -v`. Vérif : `phones.html` 390×844 dans Chrome.

## Review Focus
- Sortie du plein écran (bouton, geste, fin de vidéo) → retour à l'aperçu, état du jeu intact.
- Navigateur sans Fullscreen API → la vidéo joue quand même sur place.
- Textes du média jamais cachés par les contrôles ou la barre d'onglets à 390×844.

### Task 1: Lecteur plein écran dans `video_poster_srcdoc` (`judo_utils.py`, `tests/test_technique_card.py`)
- Tests : le document contient `requestFullscreen`, `exitFullscreen`, `enablejsapi=1`, le libellé `← Retour`, et un repli sans plein écran (lecture sur place).
- Implémenter : au tap, remplace le contenu par l'iframe YouTube (autoplay, enablejsapi) + bouton « ← Retour » ; demande le plein écran (préfixe webkit) et `screen.orientation.lock('landscape')` en try/catch ; `fullscreenchange` sortie ou bouton → restaure l'aperçu ; message YouTube `playerState` 0 → sortie.
- Commit.

### Task 2: Techniques en scène plein écran (`prises_judo.py`)
- ≤ 640px : `.block-container` sans marges, scène bord à bord de hauteur `calc(100dvh - contrôles - onglets)`, ligne du haut en surimpression, contrôles dessous. Vérif phones.html. Commit.

### Task 3: Défi et Référentiel mobile (`pages/2_Defi_UV2.py`, `pages/1_Referentiel.py`)
- ≤ 640px : en-tête d'une ligne, héros masqués ; mode photo : photo plein écran + compteur en surimpression, révélé : photo réduite + panneau + boutons visibles sans défiler. Vérif phones.html. Commit.
