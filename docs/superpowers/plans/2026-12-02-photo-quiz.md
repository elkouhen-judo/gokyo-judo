# Mode « Reconnaître la photo » Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ajouter à la page Défi UV2 un mode où l'on voit une photo de technique, on révèle le nom, puis on s'auto-évalue.

**Architecture:** Logique de paquet pure (dicts immuables, `Random` injectable) dans `judo_utils.py`, testée par unittest. La page `pages/2_Defi_UV2.py` gagne un sélecteur de mode ; l'état du paquet vit dans `st.session_state["photo_deck"]`.

**Tech Stack:** Python 3.13, Streamlit ≥ 1.58, unittest.

**Spec:** `docs/superpowers/specs/2026-12-02-photo-quiz-design.md`

## Global Constraints

- Textes de l'interface en français, tutoiement (comme le reste de la page).
- Mode « Tirage examen » inchangé (comportement et HTML).
- Pas de chrono ; compteur seulement en session.
- Photos : `assets/techniques/<name.lower()>.jpg`, servies via `technique_image_uri` existant.
- Tests : `.venv/bin/python -m unittest discover tests -v`.

## Review Focus

- Double clic / rerun Streamlit sur « Je savais » après la dernière photo → `answer_photo` ne doit pas dépasser la fin ni compter deux fois (test dans Task 1).
- Liste de techniques vide → `new_photo_deck` lève `ValueError` (test dans Task 1).
- « Recommencer » remet compteur, reconnues et « À revoir » à zéro (test dans Task 1).
- Changer de mode puis revenir conserve la progression du paquet (vérif manuelle Task 2).
- Le nom affiché remplace les tirets par des espaces, comme dans le tirage (vérif manuelle Task 2).

---

### Task 1: Logique du paquet de photos

**Files:**
- Modify: `judo_utils.py` (ajout après `draw_techniques_by_category`)
- Test: `tests/test_photo_deck.py`

**Interfaces:**
- Produces:
  - `new_photo_deck(techniques: list[dict[str, str]], rng: Random | None = None) -> dict` → `{"order": list[str] (noms mélangés, chaque technique une fois), "position": 0, "revealed": False, "known": [], "review": []}`. Lève `ValueError` si `techniques` est vide.
  - `current_photo(deck: dict) -> str | None` → nom à `position`, `None` si paquet fini.
  - `reveal_photo(deck: dict) -> dict` → copie avec `revealed=True`.
  - `answer_photo(deck: dict, known: bool) -> dict` → copie : nom courant ajouté à `known` ou `review`, `position+1`, `revealed=False`. Si paquet fini : renvoie le deck inchangé.
  - Aucune fonction ne mute son argument.

- [ ] **Step 1: Write the failing tests** in `tests/test_photo_deck.py` (classe `PhotoDeckTest(TestCase)`, techniques fictives A/B/C de catégories différentes) :
  - `test_new_deck_contains_each_technique_once` : `sorted(deck["order"]) == ["A","B","C"]`, `position == 0`, `revealed is False`, `known == review == []`.
  - `test_new_deck_is_shuffled_with_injected_rng` : deux decks avec `Random(1)` ont le même `order`.
  - `test_new_deck_rejects_empty_list` : `assertRaises(ValueError)`.
  - `test_answer_records_and_advances` : reveal puis `answer_photo(deck, True)` → `known == [premier]`, `position == 1`, `revealed is False` ; puis `answer_photo(..., False)` → `review == [second]`.
  - `test_answer_does_not_mutate_input` : le deck d'origine garde `position == 0` et `known == []`.
  - `test_answer_after_end_is_noop` : après 3 réponses, `current_photo(deck) is None` et une 4ᵉ `answer_photo` renvoie un deck égal (`known`+`review` de longueur 3).
  - `test_new_deck_resets_progress` : un nouveau `new_photo_deck` après des réponses a `known == review == []`.

- [ ] **Step 2: Run and verify failure**
  Run: `.venv/bin/python -m unittest tests.test_photo_deck -v`
  Expected: ImportError sur `new_photo_deck`.

- [ ] **Step 3: Implement the four functions** in `judo_utils.py`. Mélange via `(rng or Random()).sample(names, len(names))` ; copies via `{**deck, "known": [...]}`.

- [ ] **Step 4: Run all tests**
  Run: `.venv/bin/python -m unittest discover tests -v`
  Expected: tous PASS (y compris `test_youtube_utils`).

- [ ] **Step 5: Commit**
  ```bash
  git add judo_utils.py tests/test_photo_deck.py docs/superpowers
  git commit -m "Add photo deck logic for the recognition quiz"
  ```

### Task 2: Mode « Reconnaître la photo » dans Défi UV2

**Files:**
- Modify: `pages/2_Defi_UV2.py`

**Interfaces:**
- Consumes: `new_photo_deck`, `current_photo`, `reveal_photo`, `answer_photo` (Task 1) ; `technique_image_uri(name)` existant.

- [ ] **Step 1: Sélecteur de mode** après le hero : `st.segmented_control("Mode", ["Tirage examen", "Reconnaître la photo"], default="Tirage examen", key="challenge_mode", label_visibility="collapsed")`. Le bloc `draw-instructions` + bouton + tirage existants ne s'affichent qu'en mode « Tirage examen » (`None` retombe sur ce mode).

- [ ] **Step 2: Rendu du mode photo**
  - Paquet créé à la première visite : `st.session_state.setdefault("photo_deck", new_photo_deck(TECHNIQUES))`.
  - Consigne (`draw-instructions`) : « **Le jeu :** regarde la photo, retrouve le nom de tête, puis révèle-le. Sois honnête avec toi-même ! »
  - Photo en cours dans une `draw-section` : `<img class="draw-photo">` avec `alt="Photo de la technique à deviner"` (ne pas divulguer le nom).
  - Compteur : « Photo {position+1} / {len(order)} · {len(known)} reconnues ».
  - Non révélé : bouton primaire « 👁  Révéler le nom » → `reveal_photo`, `st.rerun()`.
  - Révélé : nom (tirets → espaces) + catégorie, puis deux colonnes « ✅ Je savais » / « ❌ À revoir » → `answer_photo(deck, True|False)`, `st.rerun()`.
  - Fini (`current_photo is None`) : « Bravo, paquet terminé : k / n reconnues. », liste `draw-list` des noms `review` sous « À revoir » (ou « Rien à revoir 🎉 »), bouton « 🔄 Recommencer » → nouveau `new_photo_deck(TECHNIQUES)`.
  - Toutes les clés de boutons préfixées `photo_`.

- [ ] **Step 3: Vérifier dans l'app**
  Run: `.venv/bin/streamlit run prises_judo.py`, ouvrir `/Defi_UV2`.
  Expected : tirage examen identique à avant ; mode photo : photo sans nom, révéler, répondre, compteur qui avance ; basculer de mode et revenir conserve la position ; à la fin la liste « À revoir » et « Recommencer » remet à 1 / 35.

- [ ] **Step 4: Contrôle mobile**
  Run: `.venv/bin/python tests/mobile_layout_check.py`
  Expected : passe comme avant.

- [ ] **Step 5: Commit**
  ```bash
  git add pages/2_Defi_UV2.py
  git commit -m "Add photo recognition mode to the UV2 challenge"
  ```
