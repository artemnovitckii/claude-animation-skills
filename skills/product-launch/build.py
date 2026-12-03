#!/usr/bin/env python3
"""/product-launch: spec.json -> sleek product showcase (9:16, 16:9, or 1:1, 6 s default)."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

DEFAULTS = {
    'badge': 'NEW RELEASE',
    'title': 'Product Name',
    'subtitle': 'Built to solve real problems faster and cleaner.',
    'features': ['Fast Setup', 'Smart Automation', 'Reliable Support'],
    'cta': 'Learn More',
    'accent': '#3b82f6',
    'dark': True,
    'duration': 6.0,
}


def check(spec):
    if not str(spec.get('title', '')).strip():
        sys.exit('spec: "title" is required')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: float(s.get('duration', 6.0)), check=check)
