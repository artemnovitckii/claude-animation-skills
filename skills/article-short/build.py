#!/usr/bin/env python3
"""/article-short: spec.json -> rapid article/URL-to-short summary (9:16, 16:9, or 1:1)."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

DEFAULTS = {
    'source': 'ARTICLE SUMMARY',
    'hook': 'Why this matters right now.',
    'stat': '3x Impact',
    'takeaway': 'Here is what you should do next.',
    'accent': '#8b5cf6',
    'duration': 5.5,
}


def check(spec):
    if not str(spec.get('hook', '')).strip():
        sys.exit('spec: "hook" is required')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: float(s.get('duration', 5.5)), check=check)
