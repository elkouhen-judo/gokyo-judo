import re
from unittest import TestCase, main

from judo_utils import TAB_BAR_CSS, tab_bar_html


class TabBarTest(TestCase):
    def test_tab_bar_has_three_tabs(self) -> None:
        html = tab_bar_html("home", "system")
        self.assertEqual(html.count('class="tab-link'), 3)
        self.assertIn('href="/"', html)
        self.assertIn("/Referentiel", html)
        self.assertIn("/Defi_UV2", html)

    def test_current_tab_is_marked(self) -> None:
        html = tab_bar_html("ref", "system")
        self.assertEqual(html.count('aria-current="page"'), 1)
        current = re.search(r'<a [^>]*aria-current="page"[^>]*>', html).group(0)
        self.assertIn('href="/Referentiel"', current)

    def test_theme_is_kept_in_links(self) -> None:
        self.assertIn("/Defi_UV2?theme=dark", tab_bar_html("home", "dark"))
        self.assertNotIn("?theme=", tab_bar_html("home", "system"))

    def test_tab_bar_hidden_in_landscape(self) -> None:
        landscape = TAB_BAR_CSS.split("(orientation: landscape)", 1)
        self.assertEqual(len(landscape), 2)
        self.assertRegex(landscape[1], r"\.tab-bar\s*\{[^}]*display:\s*none")


if __name__ == "__main__":
    main()
