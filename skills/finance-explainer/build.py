#!/usr/bin/env python3
"""/finance-explainer: spec.json -> KPI comparison bars (9:16, 16:9, or 1:1)."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

DEFAULTS = {
    'title': 'Key Metrics',
    'subtitle': '',
    'bars': [
        {'label': 'Before', 'value': 35, 'display': '35%'},
        {'label': 'After', 'value': 92, 'display': '92%'},
    ],
    'accent': '#10b981',
    'dark': True,
    'duration': 5.5,
}


def check(spec):
    bars = spec.get('bars')
    if not isinstance(bars, list) or len(bars) < 2:
        sys.exit('spec: "bars" must have at least 2 items with {"label", "value"}')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: float(s.get('duration', 5.5)), check=check)
