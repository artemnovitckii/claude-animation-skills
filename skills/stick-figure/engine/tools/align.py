# Align one continuous VO take (audio/vo.wav) to the script, word by word.
# Supports both Gemini API (Indonesian & English, zero local model needed) and local Parakeet (English).
# Writes audio/words_new.json, audio/warp.json, web/words.js and web/warp.js.
import difflib
import json
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
KIT = os.path.realpath(os.path.join(ROOT, '..', '..', '..', 'kit'))
if KIT not in sys.path:
    sys.path.insert(0, KIT)

import words as kit_words  # noqa: E402

src = sys.argv[1] if len(sys.argv) > 1 else 'audio/vo.wav'
aligner = os.environ.get('ALIGNER', 'auto')
lang = os.environ.get('VO_LANG') or os.environ.get('GEMINI_LANG') or 'auto'

lines = json.load(open('script.json', encoding='utf-8'))
REPL = json.load(open('captions.json', encoding='utf-8')) if os.path.exists('captions.json') else {}
script = []
for li, L in enumerate(lines):
    for k, v in REPL.items():
        L = L.replace(k, v)
    for w in L.split():
        script.append((w, li))

full_script = ' '.join(w for w, _ in script)
mode = kit_words.choose_aligner(aligner=aligner, lang=lang)
if mode == 'parakeet':
    asr, dur = kit_words.recognise_parakeet(src)
else:
    asr, dur = kit_words.recognise_gemini(src, script=full_script, lang=lang)

norm = lambda w: re.sub(r'[^a-z0-9]', '', w.lower())  # noqa: E731
A = [norm(w[0]) for w in asr]
S = [norm(w) for w, _ in script]
S2 = ['99' if x == '99' else x for x in S]
sm = difflib.SequenceMatcher(a=S2, b=A, autojunk=False)
start = [None] * len(script)
for blk in sm.get_matching_blocks():
    for k in range(blk.size):
        start[blk.a + k] = asr[blk.b + k][1]

if all(x is None for x in start):
    step = dur / max(1, len(script))
    start = [i * step for i in range(len(script))]
else:
    for i, (w, _) in enumerate(script):
        if start[i] is None:
            lo = next((j for j in range(i - 1, -1, -1) if start[j] is not None), None)
            hi = next((j for j in range(i + 1, len(script)) if start[j] is not None), None)
            if lo is not None and hi is not None:
                start[i] = start[lo] + (start[hi] - start[lo]) * (i - lo) / (hi - lo)
            elif lo is not None:
                start[i] = min(dur, start[lo] + 0.3 * (i - lo))
            else:
                start[i] = max(0.0, start[hi] * (i / hi)) if hi else 0.0

words = []
for i, (w, li) in enumerate(script):
    e = start[i + 1] if i + 1 < len(script) else dur
    words.append({'w': w, 's': round(start[i], 3), 'e': round(min(e, start[i] + 1.2), 3), 'line': li})

os.makedirs('audio', exist_ok=True)
os.makedirs('web', exist_ok=True)
json.dump(words, open('audio/words_new.json', 'w', encoding='utf-8'), indent=0, ensure_ascii=False)
if not os.path.exists('audio/words_ref.json'):
    shutil.copy('audio/words_new.json', 'audio/words_ref.json')  # new reel: this voice becomes the timing reference
old = json.load(open('audio/words_ref.json', encoding='utf-8'))
assert len(old) == len(words), (
    f'script changed since the animation was timed ({len(old)} vs {len(words)} words): '
    f're-time shots.js or delete audio/words_ref.json'
)
anchors = [[o['s'], n['s']] for o, n in zip(old, words)]
# keep strictly increasing
clean = [anchors[0]]
for p in anchors[1:]:
    if p[0] > clean[-1][0] + 1e-3 and p[1] > clean[-1][1] + 1e-3:
        clean.append(p)
json.dump({'anchors': clean, 'old_end': old[-1]['e'], 'new_end': dur}, open('audio/warp.json', 'w', encoding='utf-8'))
matched = sum(1 for b in sm.get_matching_blocks() for _ in range(b.size))
print('matched', matched, 'of', len(script), 'dur', round(dur, 2), f'(aligner={mode})')
print(' '.join(f"{w['w']}@{w['s']:.2f}" for w in words[:20]))

open('web/words.js', 'w', encoding='utf-8').write('const WORDS=' + json.dumps(words, ensure_ascii=False) + ';')
open('web/warp.js', 'w', encoding='utf-8').write('window.WARP=' + json.dumps(json.load(open('audio/warp.json', encoding='utf-8'))) + ';')
