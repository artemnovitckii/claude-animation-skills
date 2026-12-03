#!/usr/bin/env python3
"""/collage-explainer: spec.json -> editorial paper-cut card collage (9:16, 16:9, or 1:1)."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'kit'))
import anim  # noqa: E402

DEFAULTS = {
    'kicker': 'SUMMARY',
    'headline': 'Key Takeaways',
    'cards': [
        {'title': 'Point 1', 'body': 'Core insight explained simply.'},
        {'title': 'Point 2', 'body': 'Supporting fact or impact.'},
        {'title': 'Point 3', 'body': 'Clear takeaway for the viewer.'},
    ],
    'accent': '#ea580c',
    'duration': 6.5,
}


def check(spec):
    if not isinstance(spec.get('cards'), list) or not spec['cards']:
        sys.exit('spec: "cards" must be a non-empty list of {"title", "body"}')


if __name__ == '__main__':
    anim.build(HERE / 'template.html', DEFAULTS, duration=lambda s: float(s.get('duration', 6.5)), check=check)
