import json
from pathlib import Path
from unittest import TestCase, main

TECHNIQUES = json.loads(
    (Path(__file__).resolve().parent.parent / "techniques.json").read_text(encoding="utf-8")
)


class TechniquesDataTest(TestCase):
    def test_every_technique_has_kanji(self) -> None:
        for item in TECHNIQUES:
            with self.subTest(name=item["name"]):
                self.assertTrue(item.get("kanji", "").strip())

    def test_known_kanji(self) -> None:
        by_name = {item["name"]: item for item in TECHNIQUES}
        self.assertEqual(by_name["Harai-goshi"]["kanji"], "払腰")
        self.assertEqual(by_name["Uchi-mata"]["kanji"], "内股")


if __name__ == "__main__":
    main()
