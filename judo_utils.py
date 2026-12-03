from __future__ import annotations

import base64
from functools import lru_cache
from html import escape
from pathlib import Path
from random import Random
import unicodedata
from urllib.parse import parse_qs, urlparse


LIGHT_THEME = (
    "--ink:#111111;--muted:#6b6358;--line:rgba(17,17,17,.12);"
    "--panel:rgba(255,252,246,.97);--surface:#f4efe6;--page-top:#faf7f1;"
    "--accent:#e0483e;--accent-soft:rgba(224,72,62,.12);"
    "--shadow-soft:0 12px 30px rgba(17,17,17,.08);"
    "--field-bg:#fffcf6;--field-bg-end:#f9f4ea;--menu-bg:#fffcf6;"
    "--navigation-bg:rgba(255,252,246,.86);"
    "--navigation-button-bg:rgba(255,252,246,.98);--icon-bg:#f6dcd8;"
    "--icon-outline:#111111;--landscape-nav-bg:rgba(255,252,246,.94);"
    "--divider:#ebe4d7;--exam-bg:rgba(255,252,246,.97);"
    "--quote-bg:rgba(255,252,246,.75);--tab-bg:rgba(255,252,246,.94);"
)
DARK_THEME = (
    "--ink:#f4efe6;--muted:#a8a091;--line:rgba(244,239,230,.14);"
    "--panel:rgba(28,27,26,.97);--surface:#111111;--page-top:#181614;"
    "--accent:#e0483e;--accent-soft:rgba(224,72,62,.16);"
    "--shadow-soft:0 12px 30px rgba(0,0,0,.35);"
    "--field-bg:#1c1b1a;--field-bg-end:#181716;--menu-bg:#1c1b1a;"
    "--navigation-bg:rgba(28,27,26,.9);"
    "--navigation-button-bg:rgba(36,35,33,.98);--icon-bg:#2a1a18;"
    "--icon-outline:#f4efe6;--landscape-nav-bg:rgba(17,17,17,.94);"
    "--divider:rgba(244,239,230,.1);--exam-bg:rgba(28,27,26,.97);"
    "--quote-bg:rgba(36,35,33,.82);--tab-bg:rgba(40,39,37,.94);"
)


def get_theme_styles(theme_mode: str) -> str:
    forced_theme = ""
    if theme_mode == "light":
        forced_theme = f".stApp {{{LIGHT_THEME}color-scheme:light;}}"
    elif theme_mode == "dark":
        forced_theme = f".stApp {{{DARK_THEME}color-scheme:dark;}}"

    return f"""
        <style>
            {TAB_BAR_CSS}
            :root {{{LIGHT_THEME}color-scheme:light;}}
            [data-theme="dark"] {{{DARK_THEME}color-scheme:dark;}}
            @media (prefers-color-scheme:dark) {{
                :root:not([data-theme="light"]) {{{DARK_THEME}color-scheme:dark;}}
            }}
            .stApp {{
                color:var(--ink);
                background:
                    radial-gradient(ellipse at 90% 0%,rgba(224,72,62,.08),transparent 42%),
                    linear-gradient(180deg,var(--page-top) 0%,var(--surface) 100%);
            }}
            {forced_theme}
        </style>
    """


def normalize_search_text(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value.casefold())
    return "".join(
        character
        for character in decomposed
        if not unicodedata.combining(character)
    ).replace("-", " ")


def filter_techniques(
    techniques: list[dict[str, str]],
    query: str,
) -> list[dict[str, str]]:
    normalized_query = normalize_search_text(query.strip())
    if not normalized_query:
        return techniques

    return [
        technique
        for technique in techniques
        if normalized_query
        in normalize_search_text(
            f"{technique['name']} {technique['category']}"
        )
    ]


def draw_techniques_by_category(
    techniques: list[dict[str, str]],
    categories: list[str],
    count: int,
    rng: Random | None = None,
) -> list[dict[str, str]]:
    if count < len(categories):
        raise ValueError("The draw count must cover every requested category.")

    techniques_by_category = {
        category: [
            technique
            for technique in techniques
            if technique["category"] == category
        ]
        for category in categories
    }
    if any(not items for items in techniques_by_category.values()):
        raise ValueError("Every requested category must contain techniques.")

    if count > sum(len(items) for items in techniques_by_category.values()):
        raise ValueError("The draw count cannot exceed the available techniques.")

    chooser = rng or Random()
    draw = [chooser.choice(items) for items in techniques_by_category.values()]
    draw_ids = {id(technique) for technique in draw}
    remaining = [
        technique
        for category_items in techniques_by_category.values()
        for technique in category_items
        if id(technique) not in draw_ids
    ]
    draw.extend(chooser.sample(remaining, count - len(draw)))
    return draw


def new_photo_deck(
    techniques: list[dict[str, str]],
    rng: Random | None = None,
) -> dict:
    if not techniques:
        raise ValueError("The photo deck needs at least one technique.")

    names = [technique["name"] for technique in techniques]
    return {
        "order": (rng or Random()).sample(names, len(names)),
        "position": 0,
        "revealed": False,
        "known": [],
        "review": [],
    }


def current_photo(deck: dict) -> str | None:
    if deck["position"] >= len(deck["order"]):
        return None
    return deck["order"][deck["position"]]


def reveal_photo(deck: dict) -> dict:
    return {**deck, "revealed": True}


def answer_photo(deck: dict, known: bool) -> dict:
    name = current_photo(deck)
    if name is None:
        return deck

    pile = "known" if known else "review"
    return {
        **deck,
        pile: [*deck[pile], name],
        "position": deck["position"] + 1,
        "revealed": False,
    }


def extract_youtube_id(url: str) -> str:
    parsed_url = urlparse(url)

    if parsed_url.netloc.endswith("youtu.be"):
        return parsed_url.path.lstrip("/").split("/")[0]

    if "/shorts/" in parsed_url.path:
        return parsed_url.path.split("/shorts/", 1)[1].split("/", 1)[0]

    video_ids = parse_qs(parsed_url.query).get("v")
    if video_ids:
        return video_ids[0]

    return url


TAB_PAGES = (
    ("home", "/", "Techniques", "🥋"),
    ("ref", "/Referentiel", "Référentiel", "📖"),
    ("uv2", "/Defi_UV2", "Défi", "🎯"),
)


def tab_bar_html(current: str, theme_mode: str) -> str:
    query = f"?theme={theme_mode}" if theme_mode in {"dark", "light"} else ""
    links = "".join(
        f'<a class="tab-link{" is-current" if key == current else ""}" '
        f'href="{path}{query}" target="_self"'
        f'{' aria-current="page"' if key == current else ""}>'
        f'<span class="tab-icon" aria-hidden="true">{icon}</span>{label}</a>'
        for key, path, label, icon in TAB_PAGES
    )
    return f'<nav class="tab-bar" aria-label="Navigation">{links}</nav>'


TAB_BAR_CSS = """
        .block-container { padding-bottom:6.5rem !important; }
        .tab-bar {
            position:fixed; z-index:8000; left:50%; transform:translateX(-50%);
            bottom:calc(env(safe-area-inset-bottom, 0px) + 14px);
            display:flex; justify-content:space-around; gap:.25rem;
            width:min(19rem, calc(100vw - 4rem)); padding:.45rem .5rem;
            border:1px solid var(--line); border-radius:999px;
            background:var(--tab-bg); box-shadow:var(--shadow-soft);
            backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px);
        }
        .tab-link {
            display:flex; flex:1 1 0; flex-direction:column; align-items:center; gap:.1rem;
            min-height:2.9rem; justify-content:center; border-radius:999px;
            color:var(--muted) !important; font-size:.68rem; font-weight:800;
            text-decoration:none !important; -webkit-tap-highlight-color:transparent;
        }
        .tab-link .tab-icon { font-size:1.2rem; line-height:1; filter:grayscale(1); opacity:.7; }
        .tab-link.is-current { color:var(--ink) !important; }
        .tab-link.is-current .tab-icon { filter:none; opacity:1; }
        .tab-link:focus-visible { outline:2px solid var(--accent); outline-offset:2px; }
        @media (orientation: landscape) and (max-width: 950px) and (max-height: 500px) and (pointer: coarse) {
            .tab-bar { display:none !important; }
        }
"""


def progress_segments_html(total: int, current_index: int) -> str:
    segments = []
    for index in range(total):
        state = "done" if index < current_index else "on" if index == current_index else "todo"
        segments.append(f'<i class="seg {state}"></i>')
    return "".join(segments)


def next_action(current_index: int, total: int) -> str:
    return "defi" if current_index == total - 1 else "next"


PLAYER_SCRIPT = """
var original = document.body.innerHTML;
var heard = false;
function fsElement() {
  return document.fullscreenElement || document.webkitFullscreenElement;
}
function restorePoster() {
  try { screen.orientation.unlock(); } catch (x) {}
  document.body.innerHTML = original;
}
function back() {
  if (fsElement()) {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  } else {
    restorePoster();
  }
}
function play(e, a) {
  e.preventDefault();
  var root = document.documentElement;
  var request = root.requestFullscreen || root.webkitRequestFullscreen;
  var f = document.createElement('iframe');
  f.src = a.href;
  f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
  f.allowFullscreen=true;
  f.className = 'player';
  f.onload = function () {
    var hello = function () {
      try {
        f.contentWindow.postMessage(
          JSON.stringify({event: 'listening', id: 1, channel: 'widget'}), '*'
        );
      } catch (x) {}
    };
    hello();
    var tries = 0;
    var timer = setInterval(function () {
      if (heard || ++tries > 40 || !f.isConnected) { clearInterval(timer); return; }
      hello();
    }, 250);
  };
  var b = document.createElement('button');
  b.className = 'back';
  b.textContent = '\u2190 Retour';
  b.onclick = back;
  heard = false;
  document.body.replaceChildren(f, b);
  if (request) {
    var pending = request.call(root);
    var lock = function () {
      try { screen.orientation.lock('landscape').catch(function () {}); } catch (x) {}
    };
    if (pending && pending.then) { pending.then(lock).catch(function () {}); } else { lock(); }
  }
}
function onFullscreenChange() { if (!fsElement()) { restorePoster(); } }
document.addEventListener('fullscreenchange', onFullscreenChange);
document.addEventListener('webkitfullscreenchange', onFullscreenChange);
window.addEventListener('message', function (ev) {
  try {
    var d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
    if (d && d.event) { heard = true; }
    if (d && d.info && d.info.playerState === 0) { back(); }
  } catch (x) {}
});
"""


def video_poster_srcdoc(
    video_id: str,
    image_uri: str | None,
    title: str,
    kanji: str = "",
    description: str = "",
) -> str:
    image = image_uri or f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg"
    embed = (
        f"https://www.youtube.com/embed/{video_id}"
        "?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1"
    )
    label = escape(f"Lire la vidéo : {title}", quote=True)
    text = ""
    if kanji or description:
        text = (
            "<div class='t'>"
            f"<small>{escape(kanji)}</small><b>{escape(title)}</b>"
            f"<p>{escape(description)}</p></div>"
        )
    return (
        "<style>"
        "*{margin:0;box-sizing:border-box}html,body{height:100%;background:#000;"
        "font-family:-apple-system,'Source Sans Pro',system-ui,sans-serif}"
        "a{position:absolute;inset:0;display:block;background:#000 center/cover no-repeat;"
        "color:#f4efe6;text-decoration:none;-webkit-tap-highlight-color:transparent}"
        "a::after{content:'';position:absolute;inset:0;"
        "background:linear-gradient(180deg,transparent 45%,rgba(0,0,0,.85))}"
        "span{position:absolute;z-index:1;left:50%;top:42%;width:74px;height:74px;margin:-37px 0 0 -37px;"
        "border-radius:50%;background:rgba(255,255,255,.92);box-shadow:0 8px 24px rgba(0,0,0,.35)}"
        "span::before{content:'';position:absolute;left:29px;top:22px;"
        "border-left:24px solid #111;border-top:15px solid transparent;border-bottom:15px solid transparent}"
        ".t{position:absolute;z-index:1;left:20px;right:20px;bottom:20px}"
        "small{display:block;color:#e0483e;font-size:15px;font-weight:800;letter-spacing:.15em}"
        "b{display:block;margin:4px 0 8px;font-size:32px;line-height:1;letter-spacing:-.03em}"
        ".t p{color:#d8d0c2;font-size:14px;line-height:1.4}"
        "@media (orientation:landscape) and (max-height:500px) and (pointer:coarse)"
        "{.t,a::after{display:none}}"
        ".player{position:absolute;inset:0;width:100%;height:100%;border:0}"
        ".back{position:absolute;z-index:2;top:max(14px,env(safe-area-inset-top));"
        "left:max(14px,env(safe-area-inset-left));padding:10px 16px;border:0;border-radius:999px;"
        "background:rgba(17,17,17,.78);color:#f4efe6;font:800 15px -apple-system,system-ui,sans-serif}"
        "</style>"
        f'<a href="{escape(embed, quote=True)}" aria-label="{label}" onclick="play(event,this)" '
        f"style=\"background-image:url('{escape(image, quote=True)}')\"><span></span>{text}</a>"
        f"<script>{PLAYER_SCRIPT}</script>"
    )


TECHNIQUE_IMAGES_PATH = Path(__file__).resolve().parent / "assets" / "techniques"


@lru_cache(maxsize=None)
def technique_image_uri(name: str) -> str | None:
    path = TECHNIQUE_IMAGES_PATH / f"{name.lower()}.jpg"
    if not path.exists():
        return None
    return "data:image/jpeg;base64," + base64.b64encode(path.read_bytes()).decode()
