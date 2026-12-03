#!/usr/bin/env python3
"""Unified source ingestion for /video-studio (pure Python stdlib + ffmpeg + optional yt-dlp).

Supports:
  - Web URLs (articles, blogs, product pages, news)
  - YouTube URLs (via Gemini multimodal URL or yt-dlp)
  - Public Social Media URLs (Instagram Reels, TikTok, Threads, Facebook, X/Twitter via yt-dlp)
  - Local / Uploaded Video files (.mp4, .mov, .webm, .mkv, .avi, .m4v)

Roles (--role):
  - bahan    : extract facts, product details, and key points for the script
  - gaya     : analyze hook, pacing, tone, and visual structure as a style reference
  - keduanya : extract both content facts and style analysis (default)

Outputs a token-efficient Markdown brief (default: sumber_materi.md) that works directly
in Claude Code OR can be uploaded into a Claude Free web chat.

Usage:
  python3 kit/ingest.py <url_or_video_path> [--role bahan|gaya|keduanya] [--out sumber_materi.md]
"""
import argparse
import base64
import html
import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

KIT = Path(__file__).resolve().parent
if str(KIT) not in sys.path:
    sys.path.insert(0, str(KIT))

import gemini_keys  # noqa: E402

VIDEO_EXTS = {'.mp4', '.mov', '.webm', '.mkv', '.avi', '.m4v'}
SOCIAL_HOSTS = (
    'tiktok.com', 'instagram.com', 'threads.net', 'threads.com',
    'facebook.com', 'fb.watch', 'x.com', 'twitter.com',
)
YOUTUBE_HOSTS = ('youtube.com', 'youtu.be', 'm.youtube.com', 'music.youtube.com')
DEFAULT_MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash']


def detect_source_type(target: str) -> str:
    p = Path(target)
    if p.exists() and p.is_file():
        if p.suffix.lower() in VIDEO_EXTS:
            return 'video_file'
        return 'text_file'
    parsed = urllib.parse.urlparse(target)
    if parsed.scheme in ('http', 'https'):
        host = parsed.netloc.lower().lstrip('www.')
        if any(host == h or host.endswith('.' + h) for h in YOUTUBE_HOSTS):
            return 'youtube'
        if any(host == h or host.endswith('.' + h) for h in SOCIAL_HOSTS):
            return 'social'
        return 'web'
    sys.exit(f'Sumber tidak dikenali atau file tidak ditemukan: {target}')


def role_instruction(role: str) -> str:
    if role == 'bahan':
        return (
            'Fokus sebagai BAHAN MATERI: ekstrak judul/topik utama, fakta-fakta kunci, angka/data penting, '
            'keunggulan/fitur (jika produk), dan ringkasan alur informasi secara akurat dalam Bahasa Indonesia.'
        )
    if role == 'gaya':
        return (
            'Fokus sebagai REFERENSI GAYA: analisis cara hook pembuka (3 detik pertama), tempo/pacing, '
            'tone penyampaian, struktur visual, transisi, dan sarankan 2 style animasi terbaik dari /video-studio '
            '(mis. product-launch, collage-explainer, kinetic-typography, stick-figure, zach-d-films, news-breakdown, saas-demo, dll).'
        )
    return (
        'Lakukan KEDUANYA (BAHAN MATERI + REFERENSI GAYA):\n'
        '1. Ringkasan Bahan Materi (topik, fakta kunci, data/angka, poin utama).\n'
        '2. Analisis Referensi Gaya (hook 3 detik pertama, pacing, tone, struktur visual, dan rekomendasi 2 style /video-studio yang cocok).'
    )


def fetch_web_text(url: str) -> tuple[str, str]:
    req = urllib.request.Request(
        url,
        headers={'User-Agent': 'Mozilla/5.0 (compatible; VideoStudioBot/1.0)'},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read().decode('utf-8', errors='replace')
    except Exception as e:
        sys.exit(f'Gagal mengambil URL web ({url}): {e}')

    title_m = re.search(r'<title[^>]*>(.*?)</title>', raw, re.I | re.S)
    title = html.unescape(re.sub(r'\s+', ' ', title_m.group(1))).strip() if title_m else url

    cleaned = re.sub(r'<(script|style|noscript|svg|nav|footer|header)[^>]*>.*?</\1>', ' ', raw, flags=re.I | re.S)
    cleaned = re.sub(r'<[^>]+>', ' ', cleaned)
    cleaned = html.unescape(re.sub(r'\s+', ' ', cleaned)).strip()
    return title, cleaned[:18000]


def download_with_ytdlp(url: str, out_dir: Path) -> Path:
    ytdlp = shutil.which('yt-dlp')
    if not ytdlp:
        sys.exit(
            'yt-dlp belum terinstall di komputer Anda (dibutuhkan untuk mengunduh URL sosmed/YouTube).\n'
            'Install cepat:\n'
            '  - Windows: winget install yt-dlp   atau   pip install yt-dlp\n'
            '  - macOS  : brew install yt-dlp\n'
            '  - Linux  : pip install yt-dlp\n'
            'Atau unduh videonya secara manual lalu upload/berikan path file .mp4-nya langsung.'
        )

    out_tpl = str(out_dir / 'source.%(ext)s')
    cmd = [
        ytdlp, '--no-playlist', '--no-warnings',
        '-f', 'bv*[height<=720]+ba/b[height<=720]/b',
        '--merge-output-format', 'mp4',
        '-o', out_tpl,
        url,
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        err = (res.stderr or res.stdout or '').strip()[-600:]
        sys.exit(
            f'Gagal mengunduh video dari URL publik ini.\nDetail yt-dlp: {err}\n\n'
            'Catatan: Jika konten private, butuh login, atau diblokir proteksi anti-bot platform,\n'
            'unduh videonya secara manual lalu kirim/upload file .mp4-nya langsung ke /video-studio.'
        )
    files = sorted(out_dir.glob('source.*'))
    if not files:
        sys.exit('yt-dlp selesai tetapi file video output tidak ditemukan.')
    return files[0]


def _extract_gemini_text(resp: dict) -> str:
    out = []
    for cand in resp.get('candidates') or []:
        for part in (cand.get('content') or {}).get('parts') or []:
            if part.get('text'):
                out.append(part['text'])
    return '\n'.join(out).strip()


def analyze_video_with_gemini(video_path: Path, role: str, source_label: str) -> str:
    keys = gemini_keys.get_api_keys(interactive=True)
    size = video_path.stat().st_size
    mime = mimetypes.guess_type(str(video_path))[0] or 'video/mp4'
    prompt = (
        f'Analisis video dari sumber: {source_label}\n'
        f'{role_instruction(role)}\n\n'
        'Tulis hasil dalam format Markdown yang ringkas, rapi, dan siap dijadikan materi video.'
    )

    # For small videos (< 12 MB), use inlineData directly; otherwise trim/re-encode audio+low-res clip or extract audio
    target_path = video_path
    tmp_small = None
    if size > 12 * 1024 * 1024 and shutil.which('ffmpeg'):
        tmp_small = video_path.with_suffix('.compact.mp4')
        subprocess.run(
            [
                'ffmpeg', '-v', 'error', '-y', '-i', str(video_path),
                '-vf', 'scale=480:-2,fps=2', '-c:v', 'libx264', '-crf', '30',
                '-c:a', 'aac', '-b:a', '64k', str(tmp_small),
            ],
            check=True,
        )
        if tmp_small.exists() and tmp_small.stat().st_size <= 14 * 1024 * 1024:
            target_path = tmp_small
            mime = 'video/mp4'

    try:
        b64 = base64.b64encode(target_path.read_bytes()).decode('ascii')
    finally:
        if tmp_small and tmp_small.exists():
            tmp_small.unlink()

    payload = {
        'contents': [{
            'parts': [
                {'text': prompt},
                {'inlineData': {'mimeType': mime, 'data': b64}},
            ]
        }],
        'generationConfig': {'temperature': 0.2},
    }
    resp, model_used, key_num = gemini_keys.generate_content(DEFAULT_MODELS, payload, keys=keys, timeout=240)
    print(f'analyzed video via Gemini ({model_used}, key#{key_num})', file=sys.stderr)
    return _extract_gemini_text(resp)


def analyze_youtube_with_gemini(url: str, role: str) -> str:
    keys = gemini_keys.get_api_keys(interactive=True)
    prompt = (
        f'Analisis video YouTube berikut: {url}\n'
        f'{role_instruction(role)}\n\n'
        'Tulis hasil dalam format Markdown yang ringkas, rapi, dan siap dijadikan materi video.'
    )
    payload = {
        'contents': [{
            'parts': [
                {'text': prompt},
                {'fileData': {'fileUri': url}},
            ]
        }],
        'generationConfig': {'temperature': 0.2},
    }
    try:
        resp, model_used, key_num = gemini_keys.generate_content(DEFAULT_MODELS, payload, keys=keys, timeout=240)
        print(f'analyzed YouTube via Gemini ({model_used}, key#{key_num})', file=sys.stderr)
        txt = _extract_gemini_text(resp)
        if txt:
            return txt
    except SystemExit:
        pass

    # Fallback to yt-dlp if direct YouTube fileData failed
    with tempfile.TemporaryDirectory() as td:
        vid = download_with_ytdlp(url, Path(td))
        return analyze_video_with_gemini(vid, role, url)


def analyze_web_with_gemini(url: str, title: str, text: str, role: str) -> str:
    keys = gemini_keys.get_api_keys(interactive=True)
    prompt = (
        f'Sumber Halaman Web: {title} ({url})\n'
        f'{role_instruction(role)}\n\n'
        f'Tulis hasil dalam format Markdown yang ringkas dan rapi.\n\nIsi Halaman:\n{text}'
    )
    payload = {
        'contents': [{'parts': [{'text': prompt}]}],
        'generationConfig': {'temperature': 0.2},
    }
    resp, model_used, key_num = gemini_keys.generate_content(DEFAULT_MODELS, payload, keys=keys, timeout=120)
    print(f'analyzed web page via Gemini ({model_used}, key#{key_num})', file=sys.stderr)
    return _extract_gemini_text(resp)


def ingest(target: str, role: str = 'keduanya', out_path: str = 'sumber_materi.md', no_llm: bool = False) -> Path:
    kind = detect_source_type(target)
    if kind == 'web':
        title, text = fetch_web_text(target)
        body = f'## Teks Terambil\n\n{text[:4000]}' if no_llm else analyze_web_with_gemini(target, title, text, role)
    elif kind == 'youtube':
        if no_llm:
            with tempfile.TemporaryDirectory() as td:
                vid = download_with_ytdlp(target, Path(td))
                body = f'Video diunduh ke file sementara ({vid.name}). Jalankan tanpa --no-llm untuk ringkasan otomatis.'
        else:
            body = analyze_youtube_with_gemini(target, role)
    elif kind == 'social':
        with tempfile.TemporaryDirectory() as td:
            vid = download_with_ytdlp(target, Path(td))
            body = f'Video sosmed terunduh ({vid.stat().st_size} bytes).' if no_llm else analyze_video_with_gemini(vid, role, target)
    elif kind == 'video_file':
        p = Path(target)
        body = f'Video lokal ({p.name}, {p.stat().st_size} bytes).' if no_llm else analyze_video_with_gemini(p, role, p.name)
    else:
        body = Path(target).read_text(encoding='utf-8', errors='replace')

    out = Path(out_path)
    md = (
        f'# Sumber Materi Video\n\n'
        f'- **Sumber:** `{target}`\n'
        f'- **Jenis:** `{kind}`\n'
        f'- **Peran:** `{role}`\n\n'
        f'> File ini bisa langsung dipakai oleh `/video-studio` atau di-upload ke chat Claude Free.\n\n'
        f'{body}\n'
    )
    out.write_text(md, encoding='utf-8')
    print(f'wrote {out} (kind={kind}, role={role})')
    return out


def main() -> None:
    p = argparse.ArgumentParser(description='Ingest Web URL, YouTube, Social Media URL, or Video file into sumber_materi.md')
    p.add_argument('target', help='URL (web, YouTube, Reels, TikTok, Threads, FB) or local video path')
    p.add_argument('--role', default='keduanya', choices=['bahan', 'gaya', 'keduanya'], help='Peran sumber (default: keduanya)')
    p.add_argument('--out', '-o', default='sumber_materi.md', help='Output markdown file (default: sumber_materi.md)')
    p.add_argument('--no-llm', action='store_true', help='Skip Gemini analysis (useful for testing web extraction)')
    args = p.parse_args()
    ingest(args.target, role=args.role, out_path=args.out, no_llm=args.no_llm)


if __name__ == '__main__':
    main()
