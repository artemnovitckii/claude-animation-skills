#!/usr/bin/env python3
"""Shared Gemini API key manager (multi-key round-robin, .env support, interactive setup)
and HTTP caller with automatic key rotation + model fallback. Pure Python stdlib only.
"""
import getpass
import json
import os
import sys
import tempfile
import urllib.error
import urllib.request
from pathlib import Path

KIT = Path(__file__).resolve().parent
REPO_ROOT = KIT.parent
RR_STATE_FILE = Path(tempfile.gettempdir()) / 'claude_anim_gemini_rr.json'
API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

API_KEY_GUIDE = """
====================================================================
  CARA MENDAPATKAN GEMINI API KEY (STEP-BY-STEP)
====================================================================
  1. Buka browser dan kunjungi: https://aistudio.google.com/apikey
  2. Login menggunakan akun Google Anda.
  3. Klik tombol "Create API key" (Buat kunci API).
  4. Pilih Google Cloud project yang ada, atau biarkan AI Studio
     membuatkan project baru secara otomatis.
  5. Salin API key yang muncul (biasanya diawali "AIza...").
  6. (Opsional - Multi-Key Round-Robin):
     Anda bisa memasukkan lebih dari 1 API key dipisahkan koma
     agar kuota otomatis bergantian (round-robin):
     Contoh: AIzaKeySatu,AIzaKeyDua,AIzaKeyTiga
====================================================================
""".strip('\n')


def _load_dotenv_file(path: Path) -> None:
    if not path.exists():
        return
    try:
        for raw in path.read_text(encoding='utf-8').splitlines():
            line = raw.strip()
            if not line or line.startswith('#') or '=' not in line:
                continue
            k, v = line.split('=', 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k and v:
                os.environ.setdefault(k, v)
    except OSError:
        pass


def load_dotenv() -> None:
    """Load .env from current working directory first, then repo root."""
    _load_dotenv_file(Path.cwd() / '.env')
    _load_dotenv_file(REPO_ROOT / '.env')


def parse_keys(raw: str) -> list[str]:
    """Parse comma-separated Gemini API keys, deduplicating while preserving order."""
    seen = set()
    keys = []
    for part in (raw or '').split(','):
        k = part.strip().strip('"').strip("'")
        if k and k not in seen:
            seen.add(k)
            keys.append(k)
    return keys


def mask_key(key: str) -> str:
    if len(key) <= 10:
        return '***'
    return f'{key[:6]}...{key[-4:]}'


def _save_keys_to_dotenv(keys_csv: str, target: Path) -> None:
    lines = []
    replaced = False
    if target.exists():
        for line in target.read_text(encoding='utf-8').splitlines():
            if line.strip().startswith('GEMINI_API_KEY='):
                lines.append(f'GEMINI_API_KEY={keys_csv}')
                replaced = True
            else:
                lines.append(line)
    if not replaced:
        lines.append(f'GEMINI_API_KEY={keys_csv}')
    target.write_text('\n'.join(lines) + '\n', encoding='utf-8')


def get_api_keys(interactive: bool = True) -> list[str]:
    """Return list of Gemini API keys from env/.env, or prompt user with step-by-step guide."""
    load_dotenv()
    raw = os.environ.get('GEMINI_API_KEYS') or os.environ.get('GEMINI_API_KEY') or ''
    keys = parse_keys(raw)
    if keys:
        return keys

    print(API_KEY_GUIDE, file=sys.stderr)
    if not interactive or not sys.stdin.isatty():
        sys.exit(
            'GEMINI_API_KEY belum diset.\n'
            'Set environment variable GEMINI_API_KEY (boleh multi-key dipisah koma: key1,key2)\n'
            'atau simpan di file .env: GEMINI_API_KEY=AIza...,AIza...'
        )

    print('\nMasukkan Gemini API Key Anda (bisa 1 key atau banyak key dipisah koma).', file=sys.stderr)
    print('Catatan: input disembunyikan demi keamanan, tekan Enter setelah paste.', file=sys.stderr)
    try:
        entered = getpass.getpass('Gemini API Key: ').strip()
    except (EOFError, KeyboardInterrupt):
        sys.exit('\nDibatalkan oleh user.')
    except Exception:
        entered = input('Gemini API Key: ').strip()

    keys = parse_keys(entered)
    if not keys:
        sys.exit('API Key kosong. Silakan jalankan ulang dan masukkan API Key yang valid.')

    keys_csv = ','.join(keys)
    os.environ['GEMINI_API_KEY'] = keys_csv

    try:
        save = input(f'Simpan {len(keys)} API key ke {REPO_ROOT / ".env"} agar tidak perlu input ulang? [Y/n]: ').strip().lower()
    except (EOFError, KeyboardInterrupt):
        save = 'n'
    if save in ('', 'y', 'yes', 'ya'):
        _save_keys_to_dotenv(keys_csv, REPO_ROOT / '.env')
        print(f'Tersimpan di {REPO_ROOT / ".env"} (sudah masuk .gitignore).', file=sys.stderr)

    return keys


def next_round_robin_index(num_keys: int) -> int:
    """Return the starting key index for this call and persist the next index."""
    if num_keys <= 1:
        return 0
    idx = 0
    try:
        if RR_STATE_FILE.exists():
            data = json.loads(RR_STATE_FILE.read_text(encoding='utf-8'))
            idx = int(data.get('index', 0)) % num_keys
    except Exception:
        idx = 0
    try:
        RR_STATE_FILE.write_text(json.dumps({'index': (idx + 1) % num_keys}), encoding='utf-8')
    except OSError:
        pass
    return idx


def generate_content(
    models: list[str],
    payload: dict,
    keys: list[str] | None = None,
    timeout: int = 180,
    interactive: bool = True,
) -> tuple[dict, str, int]:
    """Call Gemini generateContent across models (primary -> fallback) and keys (round-robin).

    Returns (response_json, model_used, key_index_1based).
    """
    if not keys:
        keys = get_api_keys(interactive=interactive)

    start_idx = next_round_robin_index(len(keys))
    body = json.dumps(payload).encode('utf-8')
    errors: list[str] = []

    for model in models:
        url = f'{API_BASE}/{model}:generateContent'
        for offset in range(len(keys)):
            k_idx = (start_idx + offset) % len(keys)
            key = keys[k_idx]
            label = f'model={model}, key#{k_idx + 1} ({mask_key(key)})'
            req = urllib.request.Request(
                url,
                data=body,
                headers={
                    'x-goog-api-key': key,
                    'Content-Type': 'application/json',
                },
                method='POST',
            )
            try:
                with urllib.request.urlopen(req, timeout=timeout) as resp:
                    data = json.loads(resp.read().decode('utf-8'))
                    return data, model, k_idx + 1
            except urllib.error.HTTPError as e:
                detail = e.read().decode('utf-8', errors='replace')[:400]
                msg = f'[{label}] HTTP {e.code}: {detail}'
                errors.append(msg)
                print(f'warn: {msg}', file=sys.stderr)
                if e.code == 404:
                    # Model not found / unavailable on this endpoint -> jump to fallback model
                    print(f'info: model {model} tidak tersedia (404), mencoba fallback...', file=sys.stderr)
                    break
                if e.code in (401, 403, 429, 500, 502, 503, 504):
                    if offset + 1 < len(keys):
                        print(f'info: rotasi ke API key berikutnya...', file=sys.stderr)
                    continue
                # Other 4xx (e.g. 400 bad request): try fallback model in case payload differs
                break
            except urllib.error.URLError as e:
                msg = f'[{label}] Network error: {e.reason}'
                errors.append(msg)
                print(f'warn: {msg}', file=sys.stderr)
                break
            except TimeoutError:
                msg = f'[{label}] Request timeout ({timeout}s)'
                errors.append(msg)
                print(f'warn: {msg}', file=sys.stderr)
                continue

        if model != models[-1]:
            print(f'info: fallback dari {model} ke {models[models.index(model) + 1]}...', file=sys.stderr)

    summary = '\n  - '.join(errors[-6:])
    sys.exit(f'Semua percobaan Gemini API gagal:\n  - {summary}')
