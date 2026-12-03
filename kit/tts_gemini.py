#!/usr/bin/env python3
"""Generate voiceover using Gemini TTS (pure Python stdlib, zero extra dependencies).

Primary model : gemini-3.8-flash-tts  (override via GEMINI_TTS_MODEL)
Fallback model: gemini-2.5-flash-preview-tts (override via GEMINI_TTS_FALLBACK_MODEL)
Supports multi-key round-robin via comma-separated GEMINI_API_KEY / GEMINI_API_KEYS.

Usage:
    python3 kit/tts_gemini.py [options]
    python3 kit/tts_gemini.py --script script.json --out audio/vo_gemini.wav
    python3 kit/tts_gemini.py --text "Halo dunia!" --persona laki_dewasa --style explainer --lang id
"""
import argparse
import base64
import json
import os
import re
import subprocess
import sys
import wave
from pathlib import Path

KIT = Path(__file__).resolve().parent
if str(KIT) not in sys.path:
    sys.path.insert(0, str(KIT))

import gemini_keys  # noqa: E402

DEFAULT_PRIMARY_MODEL = 'gemini-3.8-flash-tts'
DEFAULT_FALLBACK_MODEL = 'gemini-2.5-flash-preview-tts'

# Prebuilt Gemini voices mapped to user-facing Indonesian persona choices
PERSONAS = [
    (
        'anak_laki',
        'Anak laki-laki',
        'Puck',
        'a cheerful young boy (around 8-10 years old), bright, youthful, and natural voice',
    ),
    (
        'anak_perempuan',
        'Anak perempuan',
        'Leda',
        'a young girl (around 8-10 years old), bright, sweet, and youthful voice',
    ),
    (
        'laki_dewasa',
        'Laki-laki dewasa',
        'Charon',
        'an adult male narrator, clear, warm, and confident voice',
    ),
    (
        'perempuan_dewasa',
        'Perempuan dewasa',
        'Kore',
        'an adult female narrator, clear, natural, and articulate voice',
    ),
    (
        'orang_tua_laki',
        'Orang tua laki-laki',
        'Fenrir',
        'an elderly man, mature, wise, slightly raspy, and warm voice',
    ),
    (
        'orang_tua_perempuan',
        'Orang tua perempuan',
        'Aoede',
        'an elderly woman, mature, gentle, warm, and wise voice',
    ),
    (
        'custom',
        'Custom (misalnya suara robot)',
        'Puck',
        '',
    ),
]

STYLES = [
    ('ceria', 'Ceria', 'cheerful, upbeat, bright, and joyful delivery'),
    ('berwibawa', 'Berwibawa', 'authoritative, composed, deep, and commanding delivery'),
    ('lucu', 'Lucu', 'playful, humorous, and witty delivery with lively comedic timing'),
    ('ekspresif', 'Ekspresif', 'highly expressive, dynamic, and emotionally engaging delivery'),
    ('bersemangat', 'Bersemangat', 'energetic, enthusiastic, and high-energy pace'),
    ('explainer', 'Explainer', 'clear, crisp short-form explainer narrator tone with steady engaging pace'),
    ('story_ceria', 'Story teller ceria', 'warm, cheerful storyteller tone, vivid and captivating'),
    ('story_tegang', 'Story teller tegang', 'suspenseful, dramatic storyteller tone, building tension'),
    ('custom', 'Custom', ''),
]

PERSONA_MAP = {p[0]: p for p in PERSONAS}
STYLE_MAP = {s[0]: s for s in STYLES}


def _prompt_menu(title: str, items: list[tuple], default_idx: int) -> tuple[str, str, str]:
    """Prompt user to choose from a numbered menu. Returns (key, label, custom_or_desc)."""
    print(f'\n{title}', file=sys.stderr)
    for i, item in enumerate(items, 1):
        marker = ' (default)' if i == default_idx else ''
        print(f'  {i}. {item[1]}{marker}', file=sys.stderr)
    while True:
        try:
            ans = input(f'Pilih [1-{len(items)}] (Enter = {default_idx}): ').strip()
        except (EOFError, KeyboardInterrupt):
            ans = ''
        if not ans:
            choice = items[default_idx - 1]
            break
        if ans.isdigit() and 1 <= int(ans) <= len(items):
            choice = items[int(ans) - 1]
            break
        # Also allow matching by key name
        low = ans.lower()
        matched = next((it for it in items if it[0] == low), None)
        if matched:
            choice = matched
            break
        print(f'Pilihan tidak valid. Masukkan angka 1-{len(items)}.', file=sys.stderr)

    key = choice[0]
    if key == 'custom':
        hint = 'contoh: suara robot futuristik' if 'VO' in title else 'contoh: bisik-bisik misterius'
        try:
            custom_val = input(f'Masukkan deskripsi custom ({hint}): ').strip()
        except (EOFError, KeyboardInterrupt):
            custom_val = ''
        return key, choice[1], custom_val or 'natural expressive voice'
    return key, choice[1], choice[-1]


def resolve_persona(raw: str | None, interactive: bool) -> tuple[str, str, str]:
    """Returns (persona_key, prebuilt_voice_name, persona_direction)."""
    if raw:
        low = raw.strip().lower()
        if low in PERSONA_MAP and low != 'custom':
            _, _, voice, desc = PERSONA_MAP[low]
            return low, voice, desc
        if low.isdigit() and 1 <= int(low) <= len(PERSONAS):
            p = PERSONAS[int(low) - 1]
            if p[0] != 'custom':
                return p[0], p[2], p[3]
        # Treat any other string as a custom persona description (e.g. "suara robot")
        return 'custom', 'Puck', raw.strip()

    if interactive and sys.stdin.isatty():
        key, _, desc = _prompt_menu('Pilih Karakter Voice Over (VO):', PERSONAS, default_idx=3)
        voice = PERSONA_MAP[key][2]
        return key, voice, desc

    _, _, voice, desc = PERSONA_MAP['laki_dewasa']
    return 'laki_dewasa', voice, desc


def resolve_style(raw: str | None, interactive: bool) -> tuple[str, str]:
    """Returns (style_key, style_direction)."""
    if raw:
        low = raw.strip().lower()
        if low in STYLE_MAP and low != 'custom':
            return low, STYLE_MAP[low][2]
        if low.isdigit() and 1 <= int(low) <= len(STYLES):
            s = STYLES[int(low) - 1]
            if s[0] != 'custom':
                return s[0], s[2]
        # Treat any other string as a custom style description
        return 'custom', raw.strip()

    if interactive and sys.stdin.isatty():
        key, _, desc = _prompt_menu('Pilih Style Penyampaian:', STYLES, default_idx=6)
        return key, desc

    return 'explainer', STYLE_MAP['explainer'][2]


def load_text(script_path: str | None, text_arg: str | None) -> str:
    if text_arg:
        return text_arg.strip()
    path = Path(script_path or 'script.json')
    if not path.exists():
        sys.exit(f'File script tidak ditemukan: {path}. Berikan --script <file> atau --text "<teks>".')
    raw = path.read_text(encoding='utf-8').strip()
    if path.suffix.lower() == '.json':
        data = json.loads(raw)
        if isinstance(data, list):
            return ' '.join(str(x).strip() for x in data if str(x).strip())
        if isinstance(data, dict) and 'text' in data:
            return str(data['text']).strip()
        return str(data)
    return raw


def build_tts_prompt(text: str, persona_desc: str, style_desc: str, lang: str) -> str:
    lang_hint = ''
    if lang == 'id':
        lang_hint = ' Speak naturally in Indonesian (Bahasa Indonesia).'
    elif lang == 'en':
        lang_hint = ' Speak naturally in English.'
    return (
        f'Read the following script aloud in one continuous take as {persona_desc}, '
        f'using a {style_desc}.{lang_hint} '
        f'Do not add extra words, commentary, or sound-effect descriptions. '
        f'Speak only the script text:\n\n{text}'
    )


def extract_audio_bytes(resp: dict) -> tuple[bytes, str]:
    candidates = resp.get('candidates') or []
    for cand in candidates:
        parts = (cand.get('content') or {}).get('parts') or []
        for part in parts:
            inline = part.get('inlineData') or part.get('inline_data')
            if inline and inline.get('data'):
                mime = inline.get('mimeType') or inline.get('mime_type') or 'audio/L16;rate=24000'
                return base64.b64decode(inline['data']), mime
    sys.exit(f'Respons Gemini TTS tidak mengandung audio: {json.dumps(resp)[:500]}')


def save_audio_wav(audio_bytes: bytes, mime: str, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    low = mime.lower()
    if 'wav' in low or audio_bytes[:4] == b'RIFF':
        out_path.write_bytes(audio_bytes)
        return
    if 'l16' in low or 'pcm' in low or low == 'audio/raw':
        m = re.search(r'rate=(\d+)', low)
        sample_rate = int(m.group(1)) if m else 24000
        with wave.open(str(out_path), 'wb') as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)  # 16-bit signed PCM
            wf.setframerate(sample_rate)
            wf.writeframes(audio_bytes)
        return
    # Encoded audio (e.g. mp3/ogg/opus) -> convert to WAV with ffmpeg
    tmp = out_path.with_suffix('.raw_audio')
    tmp.write_bytes(audio_bytes)
    try:
        subprocess.run(
            ['ffmpeg', '-v', 'error', '-y', '-i', str(tmp), '-ac', '1', '-ar', '44100', str(out_path)],
            check=True,
        )
    finally:
        if tmp.exists():
            tmp.unlink()


def synthesize(
    text: str,
    out_path: str | Path = 'audio/vo_gemini.wav',
    persona: str | None = None,
    style: str | None = None,
    voice_override: str | None = None,
    lang: str = 'auto',
    interactive: bool = True,
) -> Path:
    gemini_keys.load_dotenv()
    keys = gemini_keys.get_api_keys(interactive=interactive)

    persona_key, default_voice, persona_desc = resolve_persona(
        persona or os.environ.get('GEMINI_PERSONA'), interactive=interactive
    )
    style_key, style_desc = resolve_style(
        style or os.environ.get('GEMINI_STYLE'), interactive=interactive
    )
    voice_name = (voice_override or os.environ.get('GEMINI_VOICE') or default_voice).strip()
    lang_val = (lang or os.environ.get('GEMINI_LANG') or 'auto').strip().lower()

    primary = os.environ.get('GEMINI_TTS_MODEL', DEFAULT_PRIMARY_MODEL).strip()
    fallback = os.environ.get('GEMINI_TTS_FALLBACK_MODEL', DEFAULT_FALLBACK_MODEL).strip()
    models = [primary] if primary == fallback else [primary, fallback]

    prompt = build_tts_prompt(text, persona_desc, style_desc, lang_val)
    payload = {
        'contents': [{'parts': [{'text': prompt}]}],
        'generationConfig': {
            'responseModalities': ['AUDIO'],
            'speechConfig': {
                'voiceConfig': {
                    'prebuiltVoiceConfig': {
                        'voiceName': voice_name,
                    }
                }
            },
        },
    }

    print(
        f'Gemini TTS: persona={persona_key} ({voice_name}), style={style_key}, '
        f'lang={lang_val}, models={models[0]} -> {models[-1]} ({len(keys)} key)',
        file=sys.stderr,
    )
    resp, model_used, key_num = gemini_keys.generate_content(
        models=models, payload=payload, keys=keys, timeout=180, interactive=interactive
    )
    audio_bytes, mime = extract_audio_bytes(resp)
    out = Path(out_path)
    save_audio_wav(audio_bytes, mime, out)
    print(f'wrote {out} ({len(text)} chars, model={model_used}, key#{key_num}, voice={voice_name})')
    return out


def main() -> None:
    p = argparse.ArgumentParser(description='Generate voiceover using Gemini TTS (primary + fallback, multi-key round-robin).')
    p.add_argument('out_pos', nargs='?', help='Optional output WAV path (default: audio/vo_gemini.wav)')
    p.add_argument('--script', '-s', help='Path to script.json or script.txt (default: script.json)')
    p.add_argument('--text', '-t', help='Direct text to speak (overrides --script)')
    p.add_argument('--out', '-o', help='Output WAV path (default: audio/vo_gemini.wav)')
    p.add_argument('--persona', help='Karakter VO: anak_laki, anak_perempuan, laki_dewasa, perempuan_dewasa, orang_tua_laki, orang_tua_perempuan, atau teks custom')
    p.add_argument('--style', help='Style: ceria, berwibawa, lucu, ekspresif, bersemangat, explainer, story_ceria, story_tegang, atau teks custom')
    p.add_argument('--voice', help='Override Gemini prebuilt voiceName (e.g. Puck, Charon, Kore, Fenrir, Aoede, Leda, Zephyr)')
    p.add_argument('--lang', default='auto', help='Bahasa: auto, id, en (default: auto)')
    p.add_argument('--non-interactive', action='store_true', help='Jangan tampilkan menu interaktif, gunakan argumen/default')
    args = p.parse_args()

    out_path = args.out or args.out_pos or 'audio/vo_gemini.wav'
    text = load_text(args.script, args.text)
    synthesize(
        text=text,
        out_path=out_path,
        persona=args.persona,
        style=args.style,
        voice_override=args.voice,
        lang=args.lang,
        interactive=not args.non_interactive,
    )


if __name__ == '__main__':
    main()
