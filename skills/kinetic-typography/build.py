#!/usr/bin/env python3
"""/kinetic-typography: spec.json -> rhythmic typographic motion (9:16, 16:9, or 1:1)."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

DEFAULTS = {
    'tag': '',
    'lines': ['Stop waiting.', 'Start building.', 'Today.'],
    'accent': '#ef4444',
    'dark': True,
    'duration': 5.0,
}


def check(spec):
    lines = spec.get('lines')
    if not isinstance(lines, list) or not lines:
        sys.exit('spec: "lines" must be a non-empty list of strings')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: float(s.get('duration', max(4.0, len(s.get('lines', [])) * 1.15))), check=check)
