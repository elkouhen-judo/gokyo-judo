# Refonte mobile « Tatami » Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Appliquer la direction « Tatami » (maquette C) : palette encre/crème/rouge sur les 3 pages, barre d'onglets en pilule, page Techniques en grande carte avec progression en segments.

**Architecture:** Helpers HTML purs et testés dans `judo_utils.py` (palette, barre d'onglets, segments, poster vidéo) ; les pages Streamlit les assemblent. Le CSS paysage existant de `prises_judo.py` (`@media (orientation: landscape) and (max-width: 950px) and (max-height: 500px) and (pointer: coarse)`) n'est pas modifié ; la vidéo garde la classe `.video-wrapper` qu'il cible.

**Tech Stack:** Python 3.13, Streamlit 1.58, unittest, Claude in Chrome pour la vérification visuelle.

**Spec:** `docs/superpowers/specs/2026-12-02-mobile-redesign-design.md`

## Global Constraints

- Paysage inchangé : vidéo plein écran, flèches latérales actuelles (`landscape_previous_button` / `landscape_next_button`, `render_landscape_navigation_overlay`) conservées ; aucune surimpression ajoutée.
- Palette sombre : fond `#111`, texte `#f4efe6`, accent `#e0483e`. Palette claire « papier » : fond crème `#f4efe6`, texte `#111`, accent `#e0483e`.
- Barre d'onglets : 🥋 Techniques · 📖 Référentiel · 🎯 Défi ; masquée dans la media query paysage ci-dessus.
- Bascule clair/sombre conservée (`?theme=light|dark`).
- Textes en français. Contenu de Référentiel et Défi UV2 inchangé.
- Tests : `.venv/bin/python -m unittest discover tests -v`. Vérif visuelle : Claude in Chrome, fenêtre ~400×860.

## Review Focus

- Technique dont le nom contient une apostrophe ou des caractères HTML dans le poster `srcdoc` → doit rester échappé (test Task 3).
- Famille à une seule technique : segments = 1 rempli, bouton rouge = « Passer au défi » (test Task 3).
- Lien d'onglet avec thème forcé : le paramètre `theme` est conservé en changeant de page (test Task 2).
- Paysage : la barre d'onglets ne doit jamais recouvrir la vidéo plein écran (vérif CSS Task 2, vérif utilisateur sur téléphone).
- Choix d'une technique via ☰ puis rechargement par lien ← / → : la sélection reste cohérente avec l'URL (vérif Chrome Task 4).

---

### Task 1: Noms en kanji

**Files:**
- Modify: `techniques.json` (champ `kanji` sur chaque entrée)
- Test: `tests/test_techniques_data.py`

**Interfaces:**
- Produces: chaque technique a `technique["kanji"]: str` non vide.

- [ ] **Step 1: Test** `TechniquesDataTest.test_every_technique_has_kanji` : charge `techniques.json`, pour chaque entrée `assertTrue(item.get("kanji", "").strip())` (subTest par nom) ; `test_known_kanji` : `Harai-goshi` → `払腰`, `Uchi-mata` → `内股`.
- [ ] **Step 2:** Run `.venv/bin/python -m unittest tests.test_techniques_data -v` → FAIL.
- [ ] **Step 3: Ajouter `kanji`** (après `name`), valeurs exactes :
  Uki-goshi 浮腰 · Koshi-guruma 腰車 · O-goshi 大腰 · Tsurikomi-goshi 釣込腰 · Kubi-nage 首投 · Harai-goshi 払腰 · Uki-otoshi 浮落 · Ippon-seoi-nage 一本背負投 · Tai-otoshi 体落 · Kata-guruma 肩車 · Morote-seoi-nage 諸手背負投 · O-soto-gari 大外刈 · Ko-soto-gari 小外刈 · Ko-uchi-gari 小内刈 · Sasae-tsurikomi-ashi 支釣込足 · O-uchi-gari 大内刈 · Uchi-mata 内股 · Okuri-ashi-barai 送足払 · Hiza-guruma 膝車 · De-ashi-harai 出足払 · Tomoe-nage 巴投 · Sumi-gaeshi 隅返 · Hon-gesa-gatame 本袈裟固 · Yoko-shiho-gatame 横四方固 · Kami-shiho-gatame 上四方固 · Tate-shiho-gatame 縦四方固 · Ushiro-gesa-gatame 後袈裟固 · Gyaku-juji-jime 逆十字絞 · Nami-juji-jime 並十字絞 · Kata-juji-jime 片十字絞 · Hadaka-jime 裸絞 · Okuri-eri-jime 送襟絞 · Ude-garami 腕緘 · Ude-hishigi-juji-gatame 腕挫十字固 · Ude-hishigi-ude-gatame 腕挫腕固.
  Écrire en UTF-8 sans échappement (`ensure_ascii=False`), indentation 2 comme l'existant.
- [ ] **Step 4:** Run all tests → PASS.
- [ ] **Step 5: Commit** `Add kanji names to techniques`.

### Task 2: Palette Tatami et barre d'onglets partagées

**Files:**
- Modify: `judo_utils.py` (`LIGHT_THEME`, `DARK_THEME`, remplacement de `nav_links_html`/`NAV_CSS`)
- Modify: `prises_judo.py`, `pages/1_Referentiel.py`, `pages/2_Defi_UV2.py` (en-têtes)
- Test: `tests/test_tab_bar.py`

**Interfaces:**
- Produces: `tab_bar_html(current: str, theme_mode: str) -> str` avec `current ∈ {"home","ref","uv2"}` ; `TAB_BAR_CSS: str` inclus par `get_theme_styles`. `nav_links_html` et `NAV_CSS` supprimés.

- [ ] **Step 1: Tests** :
  - `test_tab_bar_has_three_tabs` : `html.count('class="tab-link') == 3`, contient `/Referentiel`, `/Defi_UV2`, `href="/"`.
  - `test_current_tab_is_marked` : `tab_bar_html("ref","system")` contient exactement une fois `aria-current="page"`, et sur le lien `/Referentiel`.
  - `test_theme_is_kept_in_links` : `tab_bar_html("home","dark")` contient `/Defi_UV2?theme=dark` ; `tab_bar_html("home","system")` ne contient pas `?theme=`.
  - `test_tab_bar_hidden_in_landscape` : `"(orientation: landscape)" in TAB_BAR_CSS` et `.tab-bar` y est `display:none`.
- [ ] **Step 2:** Run → FAIL (ImportError).
- [ ] **Step 3: Implémenter** : `<nav class="tab-bar" aria-label="Navigation">` en `position:fixed` bas, pilule centrée (`left/right ~50px`, `bottom: calc(env(safe-area-inset-bottom) + 14px)`), icône au-dessus du libellé, onglet courant en `--ink` et autres en `--muted`. Ajouter `padding-bottom` au `.block-container` pour ne pas masquer le bas des pages. Media query paysage identique à celle de `prises_judo.py`. Remplacer les valeurs de `LIGHT_THEME`/`DARK_THEME` par la palette des Global Constraints (garder les mêmes noms de variables ; `--accent-soft` = `rgba(224,72,62,.14)`).
- [ ] **Step 4: Pages** : retirer `nav_links_html(...)` des en-têtes, garder le bouton thème ; ajouter `st.markdown(tab_bar_html("<page>", theme_mode), unsafe_allow_html=True)` en fin de rendu de chaque page (avant `st.stop()` éventuel dans Défi UV2 → le placer juste après l'en-tête pour qu'il soit rendu dans les deux modes).
- [ ] **Step 5:** Run all tests → PASS. Vérif Chrome des 3 pages en ~400×860 et thèmes clair/sombre : onglets visibles, aucun texte bleu restant de l'ancienne palette dans les en-têtes.
- [ ] **Step 6: Commit** `Apply Tatami palette and bottom tab bar`.

### Task 3: Helpers de la carte Techniques

**Files:**
- Modify: `judo_utils.py`
- Test: `tests/test_technique_card.py`

**Interfaces:**
- Produces:
  - `progress_segments_html(total: int, current_index: int) -> str` : `total` éléments `<i class="seg ...">`, classe `done` pour les index `< current_index`, `on` pour `current_index`.
  - `video_poster_srcdoc(video_id: str, image_uri: str | None, title: str) -> str` : document HTML pour l'attribut `srcdoc` d'une iframe — image de fond (`image_uri`, sinon `https://i.ytimg.com/vi/<id>/hqdefault.jpg`), bouton lecture rond centré, et un lien plein cadre vers `https://www.youtube.com/embed/<id>?autoplay=1&rel=0&modestbranding=1`. Valeur renvoyée **non** échappée pour attribut ; l'appelant l'échappe avec `html.escape(..., quote=True)`.
  - `next_action(current_index: int, total: int) -> str` : `"defi"` si `current_index == total - 1`, sinon `"next"`.

- [ ] **Step 1: Tests** :
  - `test_segments_mark_done_and_current` : `progress_segments_html(6, 2)` → 2 × `seg done`, 1 × `seg on`, 6 × `class="seg`.
  - `test_single_technique_family` : `progress_segments_html(1, 0)` → 1 `seg on` ; `next_action(0, 1) == "defi"`.
  - `test_next_action` : `next_action(0, 6) == "next"`, `next_action(5, 6) == "defi"`.
  - `test_poster_links_to_autoplay_embed` : `"youtube.com/embed/abc123?autoplay=1" in video_poster_srcdoc("abc123", None, "Harai goshi")` et `"i.ytimg.com/vi/abc123/hqdefault.jpg"` présent.
  - `test_poster_escapes_title` : `video_poster_srcdoc("x", None, "<b>O'goshi</b>")` ne contient pas `<b>` et contient `&lt;b&gt;`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3: Implémenter** les trois fonctions.
- [ ] **Step 4:** Run all tests → PASS.
- [ ] **Step 5: Commit** `Add technique card helpers`.

### Task 4: Page Techniques en carte Tatami

**Files:**
- Modify: `prises_judo.py`

**Interfaces:**
- Consumes: Task 1 `kanji` ; Task 2 `tab_bar_html` ; Task 3 `progress_segments_html`, `video_poster_srcdoc`, `next_action`.

- [ ] **Step 1: Haut de page** : en-tête réduit à la ligne « FAMILLE » (rouge, majuscules) à gauche et « {i+1} / {n} » + bouton thème à droite, précédé de `progress_segments_html`. Retirer le titre « Gokyo - Judo » de cette page.
- [ ] **Step 2: Carte** : bloc `.tech-card` arrondi (~26px), hauteur ~60vh, contenant `.video-wrapper` avec l'iframe existante dont `src` est remplacé par `srcdoc="{escape(video_poster_srcdoc(...), quote=True)}"` (garder `allow` + `allowfullscreen`, ajouter `fullscreen` dans `allow`). Photo via un helper `technique_image_uri` équivalent à celui de `pages/2_Defi_UV2.py` (le déplacer dans `judo_utils.py` et l'importer dans les deux pages). Texte en bas sur dégradé : kanji (rouge), nom (`format_technique_name`), description.
- [ ] **Step 3: Contrôles** sous la carte : lien rond ← (technique précédente, URL existante `get_selection_url`), gros lien rouge « Suivante → » ou « 🎯 Passer au défi » (`/Defi_UV2` + thème) selon `next_action`, et `st.popover("☰")` contenant les deux `st.selectbox` existants (Catégorie, Technique) avec leurs `key`/`on_change` inchangés. Supprimer l'ancienne `.standard-navigation` du panneau.
- [ ] **Step 4: Paysage** : vérifier que le CSS paysage masque segments, ligne famille, texte de carte, contrôles et popover (ajouter leurs sélecteurs à la règle `display:none` existante) ; ne pas toucher aux règles de `.video-wrapper` ni aux boutons paysage.
- [ ] **Step 5:** Run all tests → PASS. Vérif Chrome ~400×860, thèmes clair et sombre : carte visible sans défiler, tap lecture lance la vidéo dans la carte, ← / Suivante changent de technique, dernière technique → « Passer au défi » mène à Défi UV2, ☰ permet de changer de famille et de technique.
- [ ] **Step 6: Commit** `Redesign the techniques page as a Tatami card`.
