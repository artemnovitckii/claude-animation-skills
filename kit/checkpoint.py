#!/usr/bin/env python3
"""Simpan dan baca checkpoint proyek video (satu file Markdown human-readable + machine-readable).
Dirancang agar pengguna Claude Free bisa berhenti kapan saja saat kuota habis dan melanjutkan
di chat/akun baru cukup dengan mengunggah CHECKPOINT-<slug>.md lalu mengetik "lanjutkan proyek".

Pemakaian:
  python3 kit/checkpoint.py save CHECKPOINT-nama.md patch.json   # gabungkan patch ke state & tulis ulang file
  python3 kit/checkpoint.py show CHECKPOINT-nama.md              # ringkasan state untuk melanjutkan
  python3 kit/checkpoint.py show CHECKPOINT-nama.md --vo         # teks VO utuh (gabungan semua adegan)
  python3 kit/checkpoint.py show CHECKPOINT-nama.md --key naskah # tampilkan satu bagian state saja

Patch adalah JSON berisi bagian yang berubah saja:
  - Dict digabung secara rekursif
  - List dan nilai skalar diganti utuh
  - Kunci bernilai null dihapus
  - Revisi 1 adegan saja tanpa tulis ulang seluruh naskah:
      {"ubah_adegan": {"2": {"vo": "Kalimat baru"}}}

Catatan keamanan: API key (GEMINI_API_KEY / ELEVENLABS_API_KEY / pola AIza...) otomatis disaring
dan tidak pernah ditulis ke dalam file checkpoint.
"""
import datetime
import json
import pathlib
import re
import sys

TAHAP = {
    0: 'Analisis & Keputusan',
    1: 'Naskah Disetujui',
    2: 'Voice Over & Timing',
    3: 'Animasi & Preview',
    4: 'Render Final MP4',
}

BLOK = re.compile(r'<!-- STATE\n(.*?)\nSTATE -->', re.S)
SECRET_KEY_NAMES = {'gemini_api_key', 'gemini_api_keys', 'elevenlabs_api_key', 'api_key', 'api_keys'}
SECRET_VALUE_RE = re.compile(r'AIza[0-9A-Za-z_\-]{20,}')


def sanitize(obj):
    """Strip any accidental API keys before writing to a shareable checkpoint file."""
    if isinstance(obj, dict):
        cleaned = {}
        for k, v in obj.items():
            if str(k).strip().lower() in SECRET_KEY_NAMES:
                continue
            cleaned[k] = sanitize(v)
        return cleaned
    if isinstance(obj, list):
        return [sanitize(x) for x in obj]
    if isinstance(obj, str) and SECRET_VALUE_RE.search(obj):
        return SECRET_VALUE_RE.sub('[REDACTED_API_KEY]', obj)
    return obj


def load(path):
    p = pathlib.Path(path)
    if not p.exists():
        return {}
    m = BLOK.search(p.read_text(encoding='utf-8'))
    if not m:
        sys.exit(f'Blok STATE tidak ditemukan di {path}. File checkpoint rusak atau bukan file checkpoint.')
    return json.loads(m.group(1))


def merge(a, b):
    for k, v in b.items():
        if v is None:
            a.pop(k, None)
        elif isinstance(v, dict) and isinstance(a.get(k), dict):
            merge(a[k], v)
        else:
            a[k] = v
    return a


def apply_scene_edits(st, edits):
    sc = st.get('naskah', {}).get('scenes', [])
    for no, ch in edits.items():
        hit = [x for x in sc if str(x.get('no')) == str(no)]
        if not hit:
            sys.exit(f'Adegan {no} tidak ada di naskah.')
        merge(hit[0], ch)


def vo_text(st):
    sc = st.get('naskah', {}).get('scenes', [])
    if sc:
        return '\n\n'.join(str(s.get('vo', '')).strip() for s in sc if str(s.get('vo', '')).strip())
    return str(st.get('naskah', {}).get('vo_utuh', '')).strip()


def cell(x):
    return str(x if x not in (None, '') else '-').replace('|', '/').replace('\n', ' ')


def render(st):
    k = st.get('keputusan', {})
    vo = st.get('vo', {})
    kb = st.get('kais_bot', {})
    t = int(st.get('tahap', 0))

    out = [
        f"# CHECKPOINT: {st.get('judul', 'Proyek Video')}",
        '',
        f"**Tahap selesai:** {t} dari 4 ({TAHAP.get(t, '?')})  ",
        f"**Diperbarui:** {st.get('diperbarui', '-')}  ",
        f"**Langkah berikutnya:** {st.get('next', '-')}",
        '',
    ]

    perlu = [x for x in st.get('unggah_berikutnya', []) if not str(x).startswith('CHECKPOINT')]
    resume_line = '> **Cara melanjutkan (jika token/kuota habis):** buka **chat baru** (atau ganti akun), unggah file ini'
    if perlu:
        resume_line += ' bersama: ' + ', '.join(f'`{x}`' for x in perlu)
    resume_line += ', lalu ketik **"lanjutkan proyek"**.'
    out.append(resume_line)

    out += ['', '## Keputusan Proyek', '']
    fields = [
        ('Style animasi', k.get('style_animasi')),
        ('Aspek rasio', k.get('rasio')),
        ('Jenis video', k.get('jenis_video')),
        ('Bahasa', k.get('bahasa') or vo.get('lang')),
        ('Provider VO', vo.get('provider')),
        ('Karakter VO', vo.get('persona')),
        ('Style VO', vo.get('style')),
        ('KAIS Bot', 'aktif' if kb and kb.get('enabled', True) else ('tidak' if kb is False else None)),
    ]
    for label, val in fields:
        if val not in (None, ''):
            out.append(f'- **{label}:** {val}')
    if kb and isinstance(kb, dict) and kb.get('enabled', True):
        out.append(f"  - Posisi awal: `{kb.get('position', 'bottom-right')}`, ekspresi default: `{kb.get('default_expression', 'happy')}`")
    if st.get('audio', {}).get('duration'):
        out.append(f"- **Durasi audio VO:** {float(st['audio']['duration']):.2f} dtk")

    if st.get('sumber_fakta'):
        out += ['', '## Ringkasan Materi / Fakta Sumber', '']
        out += [f'- {x}' for x in st['sumber_fakta']]

    sc = st.get('naskah', {}).get('scenes', [])
    if sc:
        out += ['', '## Naskah', '', '| No | Bagian | Waktu | VO | Teks Layar | Visual / KAIS Bot |', '|---|---|---|---|---|---|']
        for s in sc:
            out.append('| %s | %s | %s | %s | %s | %s |' % tuple(map(cell, (
                s.get('no'), s.get('bagian'), s.get('waktu'), s.get('vo'), s.get('teks'), s.get('visual')
            ))))
    elif st.get('naskah', {}).get('vo_utuh'):
        out += ['', '## Naskah VO', '', st['naskah']['vo_utuh']]

    files = st.get('files', {})
    if files:
        out += ['', '## File Proyek (simpan & unggah bila perlu)', '']
        out += [f'- **{a}:** `{b}`' for a, b in files.items()]

    if st.get('catatan'):
        out += ['', '## Catatan', '']
        out += [f'- {c}' for c in st['catatan']]

    out += [
        '',
        '<!-- Jangan ubah blok di bawah ini. Isinya dibaca AI untuk melanjutkan proyek. -->',
        '<!-- STATE',
        json.dumps(st, ensure_ascii=False, indent=1),
        'STATE -->',
        '',
    ]
    return '\n'.join(out)


def main():
    a = sys.argv[1:]
    if len(a) >= 3 and a[0] == 'save':
        patch = sanitize(json.loads(pathlib.Path(a[2]).read_text(encoding='utf-8')))
        edits = patch.pop('ubah_adegan', None)
        st = merge(load(a[1]), patch)
        if edits:
            apply_scene_edits(st, edits)
        st = sanitize(st)
        st['diperbarui'] = datetime.datetime.now().strftime('%Y-%m-%d %H:%M')
        p = pathlib.Path(a[1])
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(render(st), encoding='utf-8')
        print(f"Checkpoint tersimpan: {a[1]} (tahap {st.get('tahap', 0)}: {TAHAP.get(int(st.get('tahap', 0)), '?')})")
    elif len(a) >= 2 and a[0] == 'show':
        st = load(a[1])
        if not st:
            sys.exit('File checkpoint tidak ditemukan: ' + a[1])
        if '--vo' in a:
            print(vo_text(st))
        elif '--key' in a:
            key = a[a.index('--key') + 1]
            print(json.dumps(st.get(key), ensure_ascii=False, indent=1))
        else:
            t = int(st.get('tahap', 0))
            print(f"Tahap selesai: {t} ({TAHAP.get(t, '?')}) | Berikutnya: {st.get('next', '-')}")
            brief = {x: st[x] for x in st if x != 'naskah'}
            print(json.dumps(brief, ensure_ascii=False, indent=1))
            sc = st.get('naskah', {}).get('scenes', [])
            print(f'Naskah: {len(sc)} adegan (pakai --key naskah atau --vo untuk isinya)')
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main()
