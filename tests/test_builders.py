import importlib.util
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'kit'))

# skill -> extra fields needed to make its DEFAULTS a valid spec
VALID = {
    'anthropic': {},
    'breakdown': {},
    'dan-koe': {},
    'graph': {'values': [0, 50, 100], 'labels': ['a', 'b', 'c'], 'final': 100},
    'kurzgesagt': {},
    'low-poly': {},
    'map-route': {'destination': 'Gym', 'minutes': 12, 'distance': 2.8},
    'minecraft': {},
    'minimalistic-graphics': {},
    'ps2': {},
    'roblox': {},
    'sims': {},
    'vox': {},
}

# skill -> one spec that must be rejected by its check()
INVALID = {
    'dan-koe': {'depth': 11},
    'graph': {'values': [0, 0]},
    'map-route': {'destination': 'Gym', 'minutes': 12, 'distance': 2.8, 'places': 'home'},
    'ps2': {'stars': 6},
    'roblox': {'board': ['~not allowed~']},
    'vox': {'to': None},
}


def load(name):
    p = ROOT / 'skills' / name / 'build.py'
    spec = importlib.util.spec_from_file_location(f'skill_build_{name}', p)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


class Builders(unittest.TestCase):
    def test_defaults_pass_check(self):
        for name, extra in VALID.items():
            with self.subTest(skill=name):
                mod = load(name)
                mod.check({**mod.DEFAULTS, **extra})

    def test_bad_specs_are_rejected(self):
        for name, extra in INVALID.items():
            with self.subTest(skill=name):
                mod = load(name)
                with self.assertRaises(SystemExit):
                    mod.check({**mod.DEFAULTS, **extra})


if __name__ == '__main__':
    unittest.main()
