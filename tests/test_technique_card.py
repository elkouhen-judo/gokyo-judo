from pathlib import Path
from unittest import TestCase, main

from judo_utils import next_action, progress_segments_html, video_poster_srcdoc


class TechniqueCardTest(TestCase):
    def test_segments_mark_done_and_current(self) -> None:
        html = progress_segments_html(6, 2)
        self.assertEqual(html.count('class="seg'), 6)
        self.assertEqual(html.count("seg done"), 2)
        self.assertEqual(html.count("seg on"), 1)

    def test_single_technique_family(self) -> None:
        self.assertEqual(progress_segments_html(1, 0).count("seg on"), 1)
        self.assertEqual(next_action(0, 1), "defi")

    def test_next_action(self) -> None:
        self.assertEqual(next_action(0, 6), "next")
        self.assertEqual(next_action(5, 6), "defi")

    def test_poster_links_to_autoplay_embed(self) -> None:
        doc = video_poster_srcdoc("abc123", None, "Harai goshi")
        self.assertIn("youtube.com/embed/abc123?autoplay=1", doc)
        self.assertIn("i.ytimg.com/vi/abc123/hqdefault.jpg", doc)

    def test_poster_uses_given_image(self) -> None:
        doc = video_poster_srcdoc("abc123", "data:image/jpeg;base64,AAA", "X")
        self.assertIn("data:image/jpeg;base64,AAA", doc)
        self.assertNotIn("i.ytimg.com", doc)

    def test_poster_escapes_title(self) -> None:
        doc = video_poster_srcdoc("x", None, "<b>O'goshi</b>")
        self.assertNotIn("<b>", doc)
        self.assertIn("&lt;b&gt;", doc)

    def test_poster_shows_kanji_and_escaped_description(self) -> None:
        doc = video_poster_srcdoc("x", None, "Harai goshi", "払腰", "Balaie <la> jambe")
        self.assertIn("払腰", doc)
        self.assertIn("Harai goshi", doc)
        self.assertIn("Balaie &lt;la&gt; jambe", doc)

    def test_poster_starts_player_on_tap(self) -> None:
        doc = video_poster_srcdoc("abc123", None, "Harai goshi")
        self.assertIn("createElement('iframe')", doc)
        self.assertIn("autoplay", doc)
        self.assertIn("allowFullscreen=true", doc)

    def test_player_goes_fullscreen_with_back_button(self) -> None:
        doc = video_poster_srcdoc("abc123", None, "Harai goshi")
        self.assertIn("requestFullscreen", doc)
        self.assertIn("webkitRequestFullscreen", doc)
        self.assertIn("exitFullscreen", doc)
        self.assertIn("← Retour", doc)
        self.assertIn("enablejsapi=1", doc)

    def test_player_returns_to_poster_and_exits_at_end(self) -> None:
        doc = video_poster_srcdoc("abc123", None, "Harai goshi")
        self.assertIn("fullscreenchange", doc)
        self.assertIn("playerState", doc)
        self.assertIn("orientation", doc)

    def test_poster_text_hidden_in_landscape(self) -> None:
        doc = video_poster_srcdoc("x", None, "Harai goshi", "払腰", "desc")
        landscape = doc.split("@media (orientation:landscape)", 1)
        self.assertEqual(len(landscape), 2)
        self.assertRegex(landscape[1], r"\.t[^{]*\{display:none")

    def test_menu_popover_hidden_in_landscape(self) -> None:
        page = (Path(__file__).resolve().parent.parent / "prises_judo.py").read_text(encoding="utf-8")
        landscape = page.split("(pointer: coarse) {", 1)[1]
        self.assertIn('div[data-baseweb="popover"]', landscape.split("@media", 1)[0])

    def test_back_button_shown_even_without_fullscreen(self) -> None:
        doc = video_poster_srcdoc("abc123", None, "Harai goshi")
        self.assertLess(doc.index("createElement('button')"), doc.index("if (request)"))

    def test_youtube_handshake_retries_on_widget_channel(self) -> None:
        doc = video_poster_srcdoc("abc123", None, "Harai goshi")
        self.assertIn("channel: 'widget'", doc)
        self.assertIn("setInterval", doc)

    def test_quiz_counter_never_covers_the_player(self) -> None:
        page = (Path(__file__).resolve().parent.parent / "pages" / "2_Defi_UV2.py").read_text(encoding="utf-8")
        self.assertIn(".photo-stage.is-revealed .photo-counter", page)


if __name__ == "__main__":
    main()
