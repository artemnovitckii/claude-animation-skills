#!/usr/bin/env python3
"""/slide-deck: spec.json -> multi-slide branded presentation (9:16, 16:9, or 1:1)."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

DEFAULTS = {
    'deck_title': 'Presentation',
    'slides': [
        {'title': 'Overview', 'bullets': ['Core problem', 'Our solution']},
        {'title': 'Next Steps', 'bullets': ['Implementation', 'Launch']},
    ],
    'accent': '#2563eb',
    'dark': False,
    'duration': 7.0,
}


def check(spec):
    sl = spec.get('slides')
    if not isinstance(sl, list) or not sl:
        sys.exit('spec: "slides" must be a non-empty list')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: float(s.get('duration', max(5.0, len(s.get('slides', [])) * 2.6))), check=check)
