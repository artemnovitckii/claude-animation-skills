#!/usr/bin/env python3
"""/saas-demo: spec.json -> SaaS UI & cursor showcase (9:16, 16:9, or 1:1)."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

DEFAULTS = {
    'product': 'App Studio',
    'headline': 'Automate your workflow in one click.',
    'metric_label': 'Speed Boost',
    'metric_value': '10x Faster',
    'actions': ['Upload PDF', 'Generate Script', 'Export HD'],
    'accent': '#6366f1',
    'duration': 6.0,
}


def check(spec):
    if not str(spec.get('headline', '')).strip():
        sys.exit('spec: "headline" is required')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: float(s.get('duration', 6.0)), check=check)
