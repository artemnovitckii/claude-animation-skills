import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
QUICK = ['anthropic', 'breakdown', 'dan-koe', 'graph', 'kurzgesagt', 'low-poly', 'map-route',
         'minecraft', 'minimalistic-graphics', 'ps2', 'roblox', 'sims', 'vox']


class Templates(unittest.TestCase):
    def test_quick_templates_take_spec_and_duration(self):
        for name in QUICK:
            with self.subTest(skill=name):
                html = (ROOT / 'skills' / name / 'template.html').read_text(encoding='utf-8')
                self.assertIn('__SPEC__', html)
                self.assertIn('__DURATION__', html)

    def test_pacing_constants_come_from_the_spec(self):
        for name in ('dan-koe', 'minimalistic-graphics'):
            with self.subTest(skill=name):
                html = (ROOT / 'skills' / name / 'template.html').read_text(encoding='utf-8')
                for key in ('SPEC.t0', 'SPEC.step', 'SPEC.grow'):
                    self.assertIn(key, html, f'{name} should read {key} instead of redefining it')

    def test_graph_guards_a_zero_last_value(self):
        html = (ROOT / 'skills' / 'graph' / 'template.html').read_text(encoding='utf-8')
        self.assertIn('last !== 0', html)

    def test_chest_lid_is_not_degenerate(self):
        js = (ROOT / 'skills/stick-figure/engine/template/web/chars.js').read_text(encoding='utf-8')
        self.assertNotIn('* 2 * 0', js)


class Skills(unittest.TestCase):
    def test_every_skill_folder_has_matching_frontmatter(self):
        for d in sorted((ROOT / 'skills').iterdir()):
            md = d / 'SKILL.md'
            if not md.exists():
                continue
            with self.subTest(skill=d.name):
                head = md.read_text(encoding='utf-8').splitlines()[:5]
                self.assertTrue(any(line.strip() == f'name: {d.name}' for line in head), head)

    def test_plugin_metadata_says_fifteen(self):
        for rel in ('.claude-plugin/plugin.json', '.claude-plugin/marketplace.json'):
            with self.subTest(file=rel):
                text = (ROOT / rel).read_text(encoding='utf-8')
                self.assertNotIn('Sixteen', text)
                self.assertIn('Fifteen', text)


if __name__ == '__main__':
    unittest.main()
