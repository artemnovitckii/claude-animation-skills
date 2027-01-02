import io
import json
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stderr
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'kit'))
import anim  # noqa: E402


class LoadSpec(unittest.TestCase):
    def test_defaults_fill_and_unknown_goes_to_stderr(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 's.json'
            p.write_text(json.dumps({'title': 'Hi', 'bogus': 1}), encoding='utf-8')
            err = io.StringIO()
            with redirect_stderr(err):
                spec = anim.load_spec(p, {'title': 'x', 'hold': 0})
            self.assertEqual(spec['title'], 'Hi')
            self.assertEqual(spec['hold'], 0)
            self.assertIn('bogus', err.getvalue())


class ParseArgs(unittest.TestCase):
    def test_plain(self):
        self.assertEqual(anim.parse_args(['build.py', 'spec.json']), (Path('spec.json').resolve(), None))

    def test_snap(self):
        path, snap = anim.parse_args(['build.py', 'spec.json', '--snap', '1, 2.5'])
        self.assertEqual(path, Path('spec.json').resolve())
        self.assertEqual(snap, [1.0, 2.5])

    def test_snap_without_value_is_a_usage_error(self):
        with self.assertRaises(SystemExit):
            anim.parse_args(['build.py', 'spec.json', '--snap'])

    def test_no_args_is_a_usage_error(self):
        with self.assertRaises(SystemExit):
            anim.parse_args(['build.py'])


class Duration(unittest.TestCase):
    def test_valid(self):
        r = subprocess.CompletedProcess([], 0, stdout='2.5\n')
        with mock.patch.object(anim.subprocess, 'run', return_value=r):
            self.assertEqual(anim.duration('x.mp4'), 2.5)

    def test_zero_is_rejected(self):
        r = subprocess.CompletedProcess([], 0, stdout='0\n')
        with mock.patch.object(anim.subprocess, 'run', return_value=r):
            with self.assertRaises(SystemExit):
                anim.duration('x.mp4')


if __name__ == '__main__':
    unittest.main()
