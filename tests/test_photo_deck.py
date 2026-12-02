from random import Random
from unittest import TestCase, main

from judo_utils import answer_photo, current_photo, new_photo_deck, reveal_photo


class PhotoDeckTest(TestCase):
    techniques = [
        {"name": "A", "category": "Ashi waza"},
        {"name": "B", "category": "Te waza"},
        {"name": "C", "category": "Osaekomi"},
    ]

    def test_new_deck_contains_each_technique_once(self) -> None:
        deck = new_photo_deck(self.techniques)
        self.assertEqual(sorted(deck["order"]), ["A", "B", "C"])
        self.assertEqual(deck["position"], 0)
        self.assertIs(deck["revealed"], False)
        self.assertEqual(deck["known"], [])
        self.assertEqual(deck["review"], [])

    def test_new_deck_is_shuffled_with_injected_rng(self) -> None:
        self.assertEqual(
            new_photo_deck(self.techniques, Random(1))["order"],
            new_photo_deck(self.techniques, Random(1))["order"],
        )

    def test_new_deck_rejects_empty_list(self) -> None:
        with self.assertRaises(ValueError):
            new_photo_deck([])

    def test_answer_records_and_advances(self) -> None:
        deck = new_photo_deck(self.techniques, Random(1))
        first, second = deck["order"][0], deck["order"][1]
        self.assertEqual(current_photo(deck), first)

        deck = answer_photo(reveal_photo(deck), True)
        self.assertEqual(deck["known"], [first])
        self.assertEqual(deck["position"], 1)
        self.assertIs(deck["revealed"], False)

        deck = answer_photo(reveal_photo(deck), False)
        self.assertEqual(deck["review"], [second])
        self.assertEqual(current_photo(deck), deck["order"][2])

    def test_reveal_and_answer_do_not_mutate_input(self) -> None:
        deck = new_photo_deck(self.techniques)
        reveal_photo(deck)
        answer_photo(deck, True)
        self.assertEqual(deck["position"], 0)
        self.assertIs(deck["revealed"], False)
        self.assertEqual(deck["known"], [])

    def test_answer_after_end_is_noop(self) -> None:
        deck = new_photo_deck(self.techniques)
        for _ in range(3):
            deck = answer_photo(deck, True)
        self.assertIsNone(current_photo(deck))

        after = answer_photo(deck, False)
        self.assertEqual(after, deck)
        self.assertEqual(len(after["known"]) + len(after["review"]), 3)

    def test_new_deck_resets_progress(self) -> None:
        deck = answer_photo(new_photo_deck(self.techniques), False)
        self.assertEqual(len(deck["review"]), 1)
        fresh = new_photo_deck(self.techniques)
        self.assertEqual(fresh["known"], [])
        self.assertEqual(fresh["review"], [])
        self.assertEqual(fresh["position"], 0)


if __name__ == "__main__":
    main()
