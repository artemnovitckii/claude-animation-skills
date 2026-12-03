#!/usr/bin/env python3
"""/social-card: spec.json -> viral post/quote card (9:16, 16:9, or 1:1)."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

DEFAULTS = {
    'author': 'Creator',
    'handle': '@creator',
    'quote': 'Simple ideas executed consistently beat complex plans.',
    'highlight': '',
    'footer': 'Verified Insight',
    'accent': '#1d9bf0',
    'dark': True,
    'duration': 5.5,
}


def check(spec):
    if not str(spec.get('quote', '')).strip():
        sys.exit('spec: "quote" is required')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: float(s.get('duration', 5.5)), check=check)
