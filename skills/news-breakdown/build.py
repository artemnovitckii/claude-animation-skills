#!/usr/bin/env python3
"""/news-breakdown: spec.json -> broadcast news breakdown (9:16, 16:9, or 1:1)."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

DEFAULTS = {
    'tag': 'BREAKING NEWS',
    'headline': 'Major Update Announced',
    'points': ['Key fact one', 'Key fact two', 'What happens next'],
    'ticker': 'LIVE UPDATE  •  VERIFIED REPORT  •  STAY INFORMED',
    'accent': '#dc2626',
    'duration': 6.0,
}


def check(spec):
    if not str(spec.get('headline', '')).strip():
        sys.exit('spec: "headline" is required')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: float(s.get('duration', 6.0)), check=check)
