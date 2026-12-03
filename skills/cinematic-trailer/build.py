#!/usr/bin/env python3
"""/cinematic-trailer: spec.json -> dramatic sci-fi/cinematic reveal (9:16, 16:9, or 1:1)."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

DEFAULTS = {
    'eyebrow': 'COMING SOON',
    'title': 'THE NEXT CHAPTER',
    'tagline': 'Everything changes now.',
    'accent': '#38bdf8',
    'duration': 5.5,
}


def check(spec):
    if not str(spec.get('title', '')).strip():
        sys.exit('spec: "title" is required')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: float(s.get('duration', 5.5)), check=check)
