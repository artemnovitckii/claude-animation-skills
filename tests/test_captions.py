import importlib.util
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load(name, rel):
    p = ROOT / rel
    spec = importlib.util.spec_from_file_location(name, p)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class Chunks(unittest.TestCase):
    def setUp(self):
        self.captions = load('captions_mod', 'skills/zach-d-films/engine/captions.py')

    def test_breaks_on_punctuation(self):
        words = [{'w': 'hello', 's': 0, 'e': 1}, {'w': 'world.', 's': 1, 'e': 2}, {'w': 'next', 's': 2, 'e': 3}]
        groups = self.captions.chunks(words)
        self.assertEqual([[w['w'] for w in g] for g in groups], [['hello', 'world.'], ['next']])

    def test_max_three_words(self):
        words = [{'w': str(i), 's': i, 'e': i + 1} for i in range(5)]
        groups = self.captions.chunks(words)
        self.assertTrue(all(len(g) <= 3 for g in groups))

    def test_dangling_small_word_stays_with_the_next_caption(self):
        words = [{'w': 'the', 's': 0, 'e': 1}, {'w': 'end.', 's': 1, 'e': 2}]
        groups = self.captions.chunks(words)
        self.assertEqual([[w['w'] for w in g] for g in groups], [['the', 'end.']])


class WordsScript(unittest.TestCase):
    def setUp(self):
        try:
            self.words = load('words_mod', 'kit/words.py')
        except ModuleNotFoundError as e:
            self.skipTest(f'numpy not installed: {e}')

    def test_follow_script_respells_and_keeps_timings(self):
        heard = [['hello', 1.0], ['wrld', 2.0]]
        out = self.words.follow_script(heard, 'hello world')
        self.assertEqual([w for w, _ in out], ['hello', 'world'])
        self.assertEqual([t for _, t in out], [1.0, 2.0])


if __name__ == '__main__':
    unittest.main()
