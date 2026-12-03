#!/usr/bin/env python3
"""/science-explainer: spec.json -> animated process/science flow (9:16, 16:9, or 1:1)."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

DEFAULTS = {
    'title': 'How It Works',
    'steps': [
        {'name': 'Input', 'detail': 'Raw data enters the pipeline.'},
        {'name': 'Process', 'detail': 'Engine transforms and optimizes.'},
        {'name': 'Output', 'detail': 'Clean result delivered instantly.'},
    ],
    'accent': '#06b6d4',
    'duration': 6.0,
}


def check(spec):
    steps = spec.get('steps')
    if not isinstance(steps, list) or len(steps) < 2:
        sys.exit('spec: "steps" must have at least 2 items with {"name", "detail"}')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: float(s.get('duration', 6.0)), check=check)
