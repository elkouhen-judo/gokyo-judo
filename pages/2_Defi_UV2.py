from html import escape
import json
from pathlib import Path

import streamlit as st

from judo_utils import (
    answer_photo,
    current_photo,
    extract_youtube_id,
    draw_techniques_by_category,
    get_theme_styles,
    tab_bar_html,
    new_photo_deck,
    reveal_photo,
    technique_image_uri,
    video_poster_srcdoc,
)


ROOT = Path(__file__).resolve().parent.parent
TECHNIQUES = json.loads((ROOT / "techniques.json").read_text(encoding="utf-8"))
TECHNIQUES_BY_NAME = {item["name"]: item for item in TECHNIQUES}
GROUND_CATEGORIES = {"Osaekomi", "Shime waza", "Kansetsu waza"}
ALL_CATEGORIES = list(dict.fromkeys(item["category"] for item in TECHNIQUES))
STANDING_CATEGORIES = [
    category for category in ALL_CATEGORIES if category not in GROUND_CATEGORIES
]
GROUND_CATEGORY_ORDER = [
    category for category in ALL_CATEGORIES if category in GROUND_CATEGORIES
]


def draw_item_html(index: int, technique: dict) -> str:
    label = escape(technique["name"].replace("-", " "))
    number = f'<span class="draw-number">{index}</span>'
    image = technique_image_uri(technique["name"])
    if image is None:
        return f'<li class="draw-item"><div class="draw-row">{number}<span>{label}</span></div></li>'
    return (
        f'<li class="draw-item"><details>'
        f'<summary class="draw-row">{number}<span class="draw-name">{label}</span>'
        f'<span class="draw-help">💡 Aide</span></summary>'
        f'<img class="draw-photo" src="{image}" alt="Photo de {label}" loading="lazy">'
        f'</details></li>'
    )

def render_photo_mode() -> None:
    deck = st.session_state.setdefault("photo_deck", new_photo_deck(TECHNIQUES))
    st.markdown(
        '<p class="draw-instructions photo-instructions"><strong>Le jeu :</strong> regarde la photo, '
        "retrouve le nom de tête, puis révèle-le. Sois honnête avec toi-même !</p>",
        unsafe_allow_html=True,
    )

    name = current_photo(deck)
    total = len(deck["order"])
    if name is None:
        review_items = "".join(
            f'<li class="draw-item"><div class="draw-row">{escape(item.replace("-", " "))}</div></li>'
            for item in deck["review"]
        ) or '<li class="draw-item"><div class="draw-row">Rien à revoir 🎉</div></li>'
        st.markdown(
            f"""
            <section class="draw-section" aria-label="Bilan">
                <h2>Bravo, paquet terminé : {len(deck["known"])} / {total} reconnues.</h2>
                <p class="photo-subtitle">À revoir</p>
                <ol class="draw-list">{review_items}</ol>
            </section>
            """,
            unsafe_allow_html=True,
        )
        if st.button("🔄  Recommencer", type="primary", use_container_width=True, key="photo_restart"):
            st.session_state.photo_deck = new_photo_deck(TECHNIQUES)
            st.rerun()
        return

    technique = TECHNIQUES_BY_NAME[name]
    image = technique_image_uri(name)
    display_name = name.replace("-", " ")
    photo = (
        f'<img class="draw-photo photo-quiz" src="{image}" alt="Photo de la technique à deviner">'
        if image
        else '<p class="draw-empty">Photo indisponible.</p>'
    )
    answer = ""
    if deck["revealed"]:
        video_id = extract_youtube_id(technique["youtube"])
        poster = video_poster_srcdoc(video_id, image, display_name)
        photo = (
            '<div class="photo-player">'
            f'<iframe class="photo-player-frame" title="Vidéo : {escape(display_name)}" '
            f'srcdoc="{escape(poster, quote=True)}" '
            'allow="accelerometer; autoplay; clipboard-write; encrypted-media; fullscreen; gyroscope; picture-in-picture" '
            "allowfullscreen></iframe></div>"
        )
        answer = (
            '<div class="photo-reveal">'
            f'<span class="photo-kanji">{escape(technique.get("kanji", ""))}</span>'
            f'<div class="photo-answer">{escape(display_name)}</div>'
            f'<span class="photo-family">{escape(technique["category"])}</span>'
            f'<p class="photo-description">{escape(technique["description"])}</p>'
            '<p class="photo-video-hint">▶ Touche la photo pour voir la vidéo ici</p>'
            "</div>"
        )
    st.markdown(
        f"""
        <section class="draw-section photo-stage{" is-revealed" if deck["revealed"] else ""}" aria-label="Photo à reconnaître">
            {photo}
            <p class="photo-counter">Photo {deck["position"] + 1} / {total} · {len(deck["known"])} reconnues</p>
            {answer}
        </section>
        """,
        unsafe_allow_html=True,
    )

    if not deck["revealed"]:
        if st.button("👁  Révéler le nom", type="primary", use_container_width=True, key="photo_reveal"):
            st.session_state.photo_deck = reveal_photo(deck)
            st.rerun()
        return

    with st.container(key="photo_answers"):
        known_col, review_col = st.columns(2)
        if known_col.button("✅  Je savais", use_container_width=True, key="photo_known"):
            st.session_state.photo_deck = answer_photo(deck, True)
            st.rerun()
        if review_col.button("❌  À revoir", use_container_width=True, key="photo_review"):
            st.session_state.photo_deck = answer_photo(deck, False)
            st.rerun()


st.set_page_config(
    page_title="Défi UV2 - Gokyo",
    page_icon="🥋",
    layout="centered",
)

theme_mode = st.query_params.get("theme", "system")
if theme_mode not in {"dark", "light"}:
    theme_mode = "system"

st.markdown(get_theme_styles(theme_mode), unsafe_allow_html=True)
st.markdown(
    f"""
    <style>
        [data-testid="stHeader"], [data-testid="stToolbar"],
        [data-testid="stSidebar"], [data-testid="stSidebarCollapsedControl"] {{
            display:none !important;
        }}
        .block-container {{ max-width:760px; padding:1.1rem 1rem 3rem; }}
        .challenge-header {{
            display:flex; align-items:center; justify-content:space-between;
            gap:.7rem; margin:0 0 1.5rem;
        }}
        .challenge-brand {{ color:var(--ink); font-weight:850; font-size:1rem; }}
        .challenge-actions {{ display:flex; align-items:center; gap:.4rem; }}
        .challenge-link {{
            display:inline-flex; align-items:center; justify-content:center;
            min-height:2.75rem; padding:.2rem .8rem;
            border:1px solid var(--line); border-radius:999px;
            background:var(--panel); color:var(--ink)!important;
            font-size:.82rem; font-weight:800; text-decoration:none!important;
            white-space:nowrap;
        }}
        .challenge-theme-toggle {{ display:flex; gap:.25rem; }}
        .challenge-theme-light, .challenge-theme-dark {{ display:none; }}
        .challenge-theme-toggle.is-system .challenge-theme-dark {{ display:inline-flex; }}
        @media (prefers-color-scheme:dark) {{
            .challenge-theme-toggle.is-system .challenge-theme-light {{ display:inline-flex; }}
            .challenge-theme-toggle.is-system .challenge-theme-dark {{ display:none; }}
        }}
        .challenge-hero {{ margin:0 0 1.25rem; }}
        .challenge-kicker {{
            margin:0 0 .4rem; color:var(--accent); font-size:.74rem;
            font-weight:900; letter-spacing:.1em; text-transform:uppercase;
        }}
        .challenge-title {{
            margin:0; color:var(--ink); font-size:clamp(2rem,8vw,2.7rem);
            font-weight:900; letter-spacing:-.045em; line-height:1.05;
        }}
        .challenge-intro {{
            max-width:38rem; margin:.65rem 0 0; color:var(--muted);
            font-size:.96rem; line-height:1.5;
        }}
        .draw-instructions {{
            margin:0 0 1rem; padding:.85rem 1rem;
            border:1px solid var(--line); border-radius:14px;
            background:var(--panel); color:var(--muted);
            font-size:.88rem; line-height:1.5;
        }}
        .draw-instructions strong {{ color:var(--ink); }}
        [data-testid="stButton"] button {{
            min-height:3rem; border-radius:999px; font-weight:850;
        }}
        .draw-section {{
            margin:1rem 0; padding:1rem;
            border:1px solid var(--line); border-radius:18px;
            background:var(--panel); box-shadow:var(--shadow-soft);
        }}
        .draw-section h2 {{
            margin:0 0 .75rem; color:var(--ink);
            font-size:1.15rem; font-weight:850;
        }}
        .draw-list {{
            display:grid; grid-template-columns:repeat(2,minmax(0,1fr));
            gap:.55rem; margin:0 !important; padding:0 !important; list-style:none;
        }}
        .draw-list {{ align-items:start; }}
        .draw-item {{
            margin:0 !important; padding:0 !important;
            border:1px solid var(--line); border-radius:12px;
            color:var(--ink); font-size:.9rem; font-weight:700;
        }}
        .draw-row {{
            display:flex; align-items:center; gap:.65rem;
            min-height:3rem; padding:.55rem .7rem; list-style:none; cursor:pointer;
        }}
        .draw-row::-webkit-details-marker {{ display:none; }}
        .draw-name {{ flex:1 1 auto; }}
        .draw-help {{
            flex:0 0 auto; padding:.25rem .6rem; border-radius:999px;
            background:var(--accent-soft); color:var(--accent);
            font-size:.75rem; font-weight:800;
        }}
        details[open] .draw-help {{ background:var(--accent); color:#fff; }}
        .draw-photo {{
            display:block; width:100%; max-height:22rem; object-fit:contain;
            border-radius:0 0 11px 11px; background:var(--surface);
        }}
        .draw-number {{
            display:grid; flex:0 0 auto; place-items:center;
            width:1.65rem; height:1.65rem; border-radius:50%;
            background:var(--accent-soft); color:var(--accent);
            font-size:.78rem; font-weight:900;
        }}
        [data-testid="stBaseButton-segmented_control"] {{
            background:var(--panel) !important; color:var(--ink) !important;
            border-color:var(--line) !important;
        }}
        [data-testid="stBaseButton-segmented_controlActive"] {{
            background:var(--accent-soft) !important; color:var(--accent) !important;
            border-color:var(--accent) !important;
        }}
        .photo-quiz {{ max-height:26rem; border-radius:12px; }}
        .photo-counter {{
            margin:.75rem 0 0; color:var(--muted);
            font-size:.85rem; font-weight:700; text-align:center;
        }}
        .photo-player {{
            position:relative; width:100%; max-width:24rem; margin:0 auto;
            aspect-ratio:4/5; max-height:30rem; overflow:hidden;
            border-radius:16px; background:#000; box-shadow:var(--shadow-soft);
        }}
        .photo-player-frame {{ position:absolute; inset:0; width:100%; height:100%; border:0; }}
        .photo-reveal {{ margin:.9rem 0 0; text-align:center; }}
        .photo-kanji {{
            display:block; color:var(--accent); font-size:1rem;
            font-weight:800; letter-spacing:.18em;
        }}
        .photo-answer {{
            margin:.15rem 0 .35rem; color:var(--ink);
            font-size:1.75rem; font-weight:900; letter-spacing:-.03em; line-height:1.05;
        }}
        .photo-family {{
            display:inline-block; padding:.2rem .65rem; border-radius:999px;
            background:var(--accent-soft); color:var(--accent);
            font-size:.72rem; font-weight:850; letter-spacing:.08em; text-transform:uppercase;
        }}
        .photo-description {{
            max-width:30rem; margin:.75rem auto 0; color:var(--muted);
            font-size:.95rem; line-height:1.5;
        }}
        .photo-video-hint {{
            margin:.6rem 0 0; color:var(--muted); font-size:.8rem; font-weight:700;
        }}
        .photo-subtitle {{ margin:0 0 .5rem; color:var(--muted); font-weight:800; }}
        .draw-empty {{
            margin:0; padding:1rem; border:1px dashed var(--line);
            border-radius:14px; color:var(--muted); line-height:1.5;
        }}
        @media (max-width:480px) {{
            .challenge-header {{ gap:.4rem; }}
            .challenge-actions {{ gap:.25rem; }}
            .challenge-link {{ width:2.75rem; padding:.2rem; font-size:1rem; }}
            .challenge-link-label {{ display:none; }}
            .draw-list {{ grid-template-columns:1fr; }}
        }}
        @media (max-width:640px) {{
            .block-container {{
                padding:calc(env(safe-area-inset-top,0px) + .5rem) .75rem
                    calc(env(safe-area-inset-bottom,0px) + 5.75rem) !important;
            }}
            .challenge-header {{ margin:0 0 .6rem; }}
            .challenge-brand {{ font-size:1.15rem; font-weight:900; }}
            .challenge-hero, .photo-instructions {{ display:none; }}
            .photo-stage {{
                position:relative; margin:.6rem 0 .75rem; padding:0;
                border:0; background:transparent; box-shadow:none;
            }}
            .photo-stage .photo-quiz {{
                width:100%; height:calc(100dvh - 21rem); max-height:none;
                object-fit:cover; border-radius:22px;
            }}
            .photo-stage .photo-counter {{
                position:absolute; top:.7rem; left:.7rem; margin:0;
                padding:.3rem .7rem; border-radius:999px;
                background:rgba(17,17,17,.7); color:#f4efe6; font-size:.78rem;
            }}
            .photo-stage.is-revealed .photo-counter {{
                position:static; display:block; width:max-content; margin:.6rem auto 0;
            }}
            .photo-stage .photo-player {{
                max-width:none; aspect-ratio:auto; height:38dvh; max-height:none; border-radius:22px;
            }}
            .photo-reveal {{ margin-top:.7rem; }}
            .photo-answer {{ font-size:1.55rem; }}
            .photo-description {{ margin-top:.5rem; font-size:.9rem; }}
            .st-key-photo_answers [data-testid="stHorizontalBlock"] {{ flex-wrap:nowrap !important; gap:.6rem; }}
            .st-key-photo_answers [data-testid="stColumn"] {{ min-width:0 !important; width:auto !important; flex:1 1 0 !important; }}
        }}
    </style>
    """,
    unsafe_allow_html=True,
)

if theme_mode == "dark":
    theme_toggle_links = (
        '<a class="challenge-link" href="?theme=light" '
        'aria-label="Activer le thème clair">☀</a>'
    )
    theme_toggle_class = ""
elif theme_mode == "light":
    theme_toggle_links = (
        '<a class="challenge-link" href="?theme=dark" '
        'aria-label="Activer le thème sombre">☾</a>'
    )
    theme_toggle_class = ""
else:
    theme_toggle_links = (
        '<a class="challenge-link challenge-theme-light" href="?theme=light" '
        'aria-label="Activer le thème clair">☀</a>'
        '<a class="challenge-link challenge-theme-dark" href="?theme=dark" '
        'aria-label="Activer le thème sombre">☾</a>'
    )
    theme_toggle_class = " is-system"

st.markdown(
    f"""
    <header class="challenge-header">
        <span class="challenge-brand">Défi UV2</span>
        <div class="challenge-actions">
            <nav class="challenge-theme-toggle{theme_toggle_class}" aria-label="Thème">{theme_toggle_links}</nav>
        </div>
    </header>
    <section class="challenge-hero">
        <p class="challenge-kicker">Entraînement à l’examen</p>
        <h1 class="challenge-title">Défi UV2</h1>
        <p class="challenge-intro">Tire les techniques comme le jour de l’examen, puis essaie de les réaliser dans ton dojo.</p>
    </section>
    """,
    unsafe_allow_html=True,
)

st.markdown(tab_bar_html("uv2", theme_mode), unsafe_allow_html=True)

EXAM_MODE = "Tirage examen"
PHOTO_MODE = "Reconnaître la photo"
mode = st.segmented_control(
    "Mode",
    [EXAM_MODE, PHOTO_MODE],
    default=EXAM_MODE,
    required=True,
    key="challenge_mode",
    label_visibility="collapsed",
)
if mode == PHOTO_MODE:
    render_photo_mode()
    st.stop()

st.markdown(
    """
    <p class="draw-instructions">
        <strong>Le tirage :</strong> 6 techniques debout et 4 au sol.
        Chaque famille est représentée. Pas de chrono ni de score : à toi de jouer.
    </p>
    """,
    unsafe_allow_html=True,
)

if st.button(
    "🎲  Nouveau tirage",
    type="primary",
    use_container_width=True,
    key="draw_uv2_exam",
):
    st.session_state.exam_draw = {
        "standing": draw_techniques_by_category(
            TECHNIQUES,
            STANDING_CATEGORIES,
            6,
        ),
        "ground": draw_techniques_by_category(
            TECHNIQUES,
            GROUND_CATEGORY_ORDER,
            4,
        ),
    }

exam_draw = st.session_state.get("exam_draw")
if exam_draw is None:
    st.markdown(
        '<p class="draw-empty">Appuie sur « Nouveau tirage » pour obtenir tes 10 techniques.</p>',
        unsafe_allow_html=True,
    )
else:
    for title, key in (("Debout · 6 techniques", "standing"), ("Au sol · 4 techniques", "ground")):
        techniques = exam_draw[key]
        items = "".join(
            draw_item_html(index, technique)
            for index, technique in enumerate(techniques, start=1)
        )
        st.markdown(
            f"""
            <section class="draw-section" aria-label="{title}">
                <h2>{title}</h2>
                <ol class="draw-list">{items}</ol>
            </section>
            """,
            unsafe_allow_html=True,
        )
