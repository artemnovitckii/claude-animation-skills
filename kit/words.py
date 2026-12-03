#!/usr/bin/env python3
"""Word timings for a voiceover, supporting both:
  - Gemini API (Indonesian & English, zero local model download, multi-key round-robin)
  - NVIDIA Parakeet via sherpa-onnx (English-only local model via kit/setup.sh --voice)

Usage:
    words.py <voiceover.wav|mp3|m4a> [script.txt | script.json] [--aligner auto|gemini|parakeet] [--lang auto|id|en]

Prints one sentence per line as word@seconds and writes <voiceover name>.words.json next to it
(audio.m4a -> audio.words.json), a list of {"w", "s", "e"}.
With a script, the words are spelled as in the script; the timings still come from the audio.
"""
import argparse
import base64
import difflib
import glob
import json
import os
import re
import subprocess
import sys

KIT = os.path.dirname(os.path.realpath(__file__))
if KIT not in sys.path:
    sys.path.insert(0, KIT)

SR = 16000
DEFAULT_ALIGN_PRIMARY = 'gemini-2.5-flash'
DEFAULT_ALIGN_FALLBACK = 'gemini-2.0-flash'


def audio_duration(path):
    r = subprocess.run(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(r.stdout.strip())


def has_parakeet():
    if not glob.glob(os.path.join(KIT, 'models', 'sherpa-onnx-nemo-parakeet*')):
        return False
    try:
        import numpy  # noqa: F401
        import sherpa_onnx  # noqa: F401
        return True
    except ImportError:
        return False


def choose_aligner(aligner='auto', lang='auto'):
    aligner = (aligner or os.environ.get('ALIGNER') or 'auto').strip().lower()
    lang = (lang or os.environ.get('VO_LANG') or os.environ.get('GEMINI_LANG') or 'auto').strip().lower()
    if aligner in ('gemini', 'parakeet'):
        return aligner
    if lang == 'id':
        return 'gemini'
    if has_parakeet() and lang == 'en':
        return 'parakeet'
    # Auto: prefer Gemini if API key is configured or Parakeet is unavailable
    import gemini_keys
    gemini_keys.load_dotenv()
    if os.environ.get('GEMINI_API_KEYS') or os.environ.get('GEMINI_API_KEY'):
        return 'gemini'
    if has_parakeet():
        return 'parakeet'
    return 'gemini'


def recognizer():
    import sherpa_onnx
    d = glob.glob(os.path.join(KIT, 'models', 'sherpa-onnx-nemo-parakeet*'))
    if not d:
        sys.exit(f'the word-timing model is missing: run  bash "{KIT}/setup.sh" --voice  (or use --aligner gemini)')
    d = d[0]
    return sherpa_onnx.OfflineRecognizer.from_transducer(
        encoder=f'{d}/encoder.int8.onnx', decoder=f'{d}/decoder.int8.onnx', joiner=f'{d}/joiner.int8.onnx',
        tokens=f'{d}/tokens.txt', model_type='nemo_transducer')


def load_pcm_f32(path):
    import numpy as np
    raw = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32)


def recognise_parakeet(path):
    """[[word, start], ...] as heard by local Parakeet (English)."""
    a = load_pcm_f32(path)
    rec = recognizer()
    s = rec.create_stream()
    s.accept_waveform(SR, a)
    rec.decode_stream(s)
    r = s.result
    words = []
    for tok, ts in zip(r.tokens, r.timestamps):
        if tok.startswith((' ', '▁')) or not words:
            words.append([tok.strip(' ▁'), float(ts)])
        else:
            words[-1][0] += tok
    return [w for w in words if w[0]], len(a) / SR


def _parse_gemini_words_json(text):
    cleaned = text.strip()
    if cleaned.startswith('```'):
        cleaned = re.sub(r'^```(?:json)?\s*', '', cleaned)
        cleaned = re.sub(r'\s*```$', '', cleaned)
    data = json.loads(cleaned)
    if isinstance(data, dict):
        items = data.get('words') or data.get('items') or []
    elif isinstance(data, list):
        items = data
    else:
        items = []
    heard = []
    for it in items:
        if isinstance(it, dict) and 'w' in it and 's' in it:
            w = str(it['w']).strip()
            try:
                t = float(it['s'])
            except (TypeError, ValueError):
                continue
            if w:
                heard.append([w, t])
        elif isinstance(it, (list, tuple)) and len(it) >= 2:
            w = str(it[0]).strip()
            try:
                t = float(it[1])
            except (TypeError, ValueError):
                continue
            if w:
                heard.append([w, t])
    return heard


def recognise_gemini(path, script=None, lang='auto'):
    """[[word, start], ...] aligned via Gemini API (supports Indonesian & English)."""
    import gemini_keys

    dur = audio_duration(path)
    wav_bytes = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'wav', '-ac', '1', '-ar', str(SR), 'pipe:1'],
        capture_output=True, check=True,
    ).stdout
    b64 = base64.b64encode(wav_bytes).decode('ascii')

    lang_note = ''
    if lang == 'id':
        lang_note = 'The audio is in Indonesian (Bahasa Indonesia). '
    elif lang == 'en':
        lang_note = 'The audio is in English. '

    if script:
        prompt = (
            f'You are a precise audio forced-alignment tool. {lang_note}'
            f'The total audio duration is {dur:.3f} seconds. '
            f'Listen carefully to the attached audio and return the exact start time in seconds (float between 0.0 and {dur:.3f}) '
            f'for EVERY word in the following script, in the exact same order.\n'
            f'Return ONLY valid JSON with this exact shape: {{"words": [{{"w": "word", "s": 0.12}}, ...]}}\n\n'
            f'Script:\n{script}'
        )
    else:
        prompt = (
            f'You are a precise speech-to-text alignment tool. {lang_note}'
            f'The total audio duration is {dur:.3f} seconds. '
            f'Transcribe every spoken word in order with its exact start time in seconds (float between 0.0 and {dur:.3f}).\n'
            f'Return ONLY valid JSON with this exact shape: {{"words": [{{"w": "word", "s": 0.12}}, ...]}}'
        )

    primary = os.environ.get('GEMINI_ALIGN_MODEL', DEFAULT_ALIGN_PRIMARY).strip()
    fallback = os.environ.get('GEMINI_ALIGN_FALLBACK_MODEL', DEFAULT_ALIGN_FALLBACK).strip()
    models = [primary] if primary == fallback else [primary, fallback]

    payload = {
        'contents': [{
            'parts': [
                {'text': prompt},
                {'inlineData': {'mimeType': 'audio/wav', 'data': b64}},
            ]
        }],
        'generationConfig': {
            'temperature': 0.0,
            'responseMimeType': 'application/json',
        },
    }

    resp, model_used, key_num = gemini_keys.generate_content(models=models, payload=payload, timeout=180)
    text_parts = []
    for cand in resp.get('candidates') or []:
        for part in (cand.get('content') or {}).get('parts') or []:
            if part.get('text'):
                text_parts.append(part['text'])
    raw_json = ''.join(text_parts).strip()
    heard = _parse_gemini_words_json(raw_json) if raw_json else []
    print(f'aligned via Gemini ({model_used}, key#{key_num}): {len(heard)} words, dur={dur:.2f}s', file=sys.stderr)

    # Clamp & enforce non-decreasing timestamps
    prev = 0.0
    for item in heard:
        t = max(prev, min(dur, float(item[1])))
        item[1] = t
        prev = t
    return heard, dur


def follow_script(heard, script, dur=None):
    """Respell the heard words as the script has them, keeping the heard timings."""
    norm = lambda w: re.sub(r'[^a-z0-9]', '', w.lower())  # noqa: E731
    sw = script.split()
    if not sw:
        return []
    sm = difflib.SequenceMatcher(a=[norm(w) for w in sw], b=[norm(w[0]) for w in heard], autojunk=False)
    start = [None] * len(sw)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            start[blk.a + k] = heard[blk.b + k][1]

    # If very few words matched (e.g. ASR missed), spread evenly across duration
    if all(s is None for s in start):
        total = dur if dur is not None else max(1.0, len(sw) * 0.35)
        step = total / max(1, len(sw))
        return [[w, round(i * step, 3)] for i, w in enumerate(sw)]

    for i in range(len(sw)):  # words the recogniser missed: spread between neighbours
        if start[i] is None:
            lo = next((j for j in range(i - 1, -1, -1) if start[j] is not None), None)
            hi = next((j for j in range(i + 1, len(sw)) if start[j] is not None), None)
            if lo is not None and hi is not None:
                start[i] = start[lo] + (start[hi] - start[lo]) * (i - lo) / (hi - lo)
            elif lo is not None:
                end_t = dur if dur is not None else (start[lo] + 0.3 * (len(sw) - lo))
                rem = max(1, len(sw) - lo)
                start[i] = min(end_t, start[lo] + (end_t - start[lo]) * (i - lo) / rem)
            else:
                start[i] = max(0.0, start[hi] * (i / hi)) if hi else 0.0
    return [[w, t] for w, t in zip(sw, start)]


def timings(path, script=None, aligner='auto', lang='auto'):
    mode = choose_aligner(aligner=aligner, lang=lang)
    if mode == 'parakeet':
        words, dur = recognise_parakeet(path)
    else:
        words, dur = recognise_gemini(path, script=script, lang=lang)

    if script:
        words = follow_script(words, script, dur=dur)

    out = []
    for i, (w, t) in enumerate(words):
        e = words[i + 1][1] if i + 1 < len(words) else dur
        out.append({'w': w, 's': round(t, 3), 'e': round(min(e, t + 1.2), 3)})
    return out


def main():
    p = argparse.ArgumentParser(description='Word timings for a voiceover (Gemini API or local Parakeet).')
    p.add_argument('audio', help='Path to voiceover audio (.wav, .mp3, .m4a)')
    p.add_argument('script', nargs='?', help='Optional script.json or script.txt')
    p.add_argument('--aligner', default='auto', choices=['auto', 'gemini', 'parakeet'], help='Aligner backend (default: auto)')
    p.add_argument('--lang', default='auto', choices=['auto', 'id', 'en'], help='Language hint (default: auto)')
    args = p.parse_args()

    script = None
    if args.script:
        raw = open(args.script, encoding='utf-8').read()
        script = ' '.join(json.loads(raw)) if args.script.endswith('.json') else raw

    ws = timings(args.audio, script, aligner=args.aligner, lang=args.lang)
    out = os.path.splitext(args.audio)[0] + '.words.json'
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(ws, f, indent=0, ensure_ascii=False)
    line = []
    for w in ws:
        line.append(f"{w['w']}@{w['s']:.2f}")
        if w['w'].endswith(('.', '?', '!')):
            print(' '.join(line))
            line = []
    if line:
        print(' '.join(line))
    print(f'wrote {out}')


if __name__ == '__main__':
    main()
