#!/usr/bin/env python3
"""Package this repository into self-contained .zip distributions for:
  1. Claude (Claude.ai Skills / Claude API / Claude Code) -> dist/animo-maker-claude.zip
  2. Gemini (Google Antigravity Plugin & Gemini CLI)    -> dist/animo-maker-gemini.zip
  3. OpenAI / ChatGPT (Unified Plugin / Codex Skill)    -> dist/animo-maker-openai.zip

All skill/plugin names start with `animo-maker`.
Never includes .env, API keys, projects/, .git/, node_modules/, .venv/, or models/.

Usage:
  python3 kit/package_zips.py
"""
import json
import re
import shutil
import tempfile
import zipfile
from pathlib import Path

KIT = Path(__file__).resolve().parent
REPO = KIT.parent
DIST = REPO / 'dist'

KIT_SCRIPTS = [
    'anim.py',
    'checkpoint.py',
    'gemini_keys.py',
    'ingest.py',
    'kais_bot.js',
    'sfx.py',
    'tts_gemini.py',
    'words.py',
]

VENDOR_FILES = [
    'gsap.min.js',
    'anime.min.js',
    'animate.min.css',
    'spinkit.min.css',
]


def build_animo_maker_skill_md() -> str:
    src = (REPO / 'skills' / 'video-studio' / 'SKILL.md').read_text(encoding='utf-8').replace('\r\n', '\n')
    # Replace frontmatter name with animo-maker
    src = re.sub(r'^name:\s*video-studio', 'name: animo-maker', src, flags=re.M)
    src = src.replace('# /video-studio', '# /animo-maker (Animo Maker Studio)')
    note = (
        '\n> **Self-Contained Package (`animo-maker`):** Semua helper (`scripts/`), '
        'template HTML + aset (`assets/`), dan referensi (`references/`) sudah dibundel '
        'mandiri di dalam folder skill ini.\n'
    )
    return src.replace('# /animo-maker (Animo Maker Studio)\n', '# /animo-maker (Animo Maker Studio)\n' + note, 1)


def populate_skill_dir(skill_dir: Path) -> None:
    """Populate a self-contained animo-maker/ skill directory."""
    scripts_dir = skill_dir / 'scripts'
    assets_dir = skill_dir / 'assets'
    refs_dir = skill_dir / 'references'
    scripts_dir.mkdir(parents=True, exist_ok=True)
    assets_dir.mkdir(parents=True, exist_ok=True)
    refs_dir.mkdir(parents=True, exist_ok=True)

    # 1. SKILL.md
    (skill_dir / 'SKILL.md').write_text(build_animo_maker_skill_md(), encoding='utf-8')

    # 2. Core kit scripts
    for name in KIT_SCRIPTS:
        p = KIT / name
        if p.exists():
            shutil.copy2(p, scripts_dir / name)

    # 3. Vendor assets & fonts
    v_dst = assets_dir / 'vendor'
    v_dst.mkdir(parents=True, exist_ok=True)
    for vf in VENDOR_FILES:
        src = KIT / 'vendor' / vf
        if src.exists():
            shutil.copy2(src, v_dst / vf)

    f_dst = assets_dir / 'fonts'
    f_dst.mkdir(parents=True, exist_ok=True)
    for ff in (KIT / 'fonts').glob('*.woff2'):
        shutil.copy2(ff, f_dst / ff.name)

    # 4. Quick-skill templates & build scripts
    tpl_root = assets_dir / 'templates'
    builds_root = scripts_dir / 'builds'
    tpl_root.mkdir(parents=True, exist_ok=True)
    builds_root.mkdir(parents=True, exist_ok=True)
    for d in sorted((REPO / 'skills').iterdir()):
        if not d.is_dir():
            continue
        tpl = d / 'template.html'
        bld = d / 'build.py'
        sk = d / 'SKILL.md'
        if tpl.exists():
            td = tpl_root / d.name
            td.mkdir(parents=True, exist_ok=True)
            shutil.copy2(tpl, td / 'template.html')
        if bld.exists():
            shutil.copy2(bld, builds_root / f'{d.name}_build.py')
        if sk.exists() and d.name != 'video-studio':
            shutil.copy2(sk, refs_dir / f'{d.name}.md')

    # 5. Top-level README reference
    if (REPO / 'README.md').exists():
        shutil.copy2(REPO / 'README.md', refs_dir / 'README.md')


def zip_folder(src_folder: Path, zip_path: Path) -> None:
    zip_path.parent.mkdir(parents=True, exist_ok=True)
    if zip_path.exists():
        zip_path.unlink()
    parent = src_folder.parent
    with zipfile.ZipFile(zip_path, 'w', compression=zipfile.ZIP_DEFLATED) as zf:
        for file in sorted(src_folder.rglob('*')):
            if file.is_file():
                zf.write(file, arcname=file.relative_to(parent).as_posix())


def make_claude_zip(tmp: Path) -> Path:
    root = tmp / 'claude' / 'animo-maker'
    populate_skill_dir(root)
    (root / 'references' / 'INSTALL-CLAUDE.md').write_text(
        '# Animo Maker for Claude\n\n'
        '- **Claude.ai (Web):** Buka Settings / Customize > Skills, lalu upload `animo-maker-claude.zip`.\n'
        '- **Claude Code (Lokal):** Unzip ke `~/.claude/skills/animo-maker/` lalu panggil `/animo-maker`.\n',
        encoding='utf-8',
    )
    out = DIST / 'animo-maker-claude.zip'
    zip_folder(root, out)
    return out


def make_gemini_zip(tmp: Path) -> tuple[Path, Path]:
    plugin_root = tmp / 'gemini' / 'animo-maker-plugin'
    plugin_root.mkdir(parents=True, exist_ok=True)
    manifest = {
        '$schema': 'https://antigravity.google/schemas/v1/plugin.json',
        'name': 'animo-maker-plugin',
        'displayName': 'Animo Maker',
        'version': '1.0.0',
        'description': 'Interactive animated video studio (21 styles, 9:16/16:9/1:1, Gemini TTS ID/EN, KAIS Bot presenter, and auto-checkpoint).',
        'suggestedPrompts': [
            'Buatkan video promosi dari brosur PDF produk ini',
            'Buat video explainer 16:9 untuk YouTube dengan KAIS Bot',
        ],
    }
    (plugin_root / 'plugin.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8')
    (plugin_root / 'README.md').write_text(
        '# Animo Maker Plugin (Gemini / Antigravity)\n\n'
        'Install lokal di Antigravity:\n'
        '```bash\n'
        'agy plugin install ./animo-maker-plugin\n'
        '```\n'
        'Atau untuk Gemini CLI: salin folder `skills/animo-maker` ke `~/.gemini/skills/animo-maker`.\n',
        encoding='utf-8',
    )
    populate_skill_dir(plugin_root / 'skills' / 'animo-maker')
    out = DIST / 'animo-maker-gemini.zip'
    zip_folder(plugin_root, out)
    return out, plugin_root


def make_openai_zip(tmp: Path) -> Path:
    root = tmp / 'openai' / 'animo-maker'
    populate_skill_dir(root)
    (root / 'references' / 'INSTALL-OPENAI.md').write_text(
        '# Animo Maker for ChatGPT / OpenAI Codex\n\n'
        '1. Standar OpenAI Unified Plugins & Codex Skills memakai format folder `animo-maker/` dengan `SKILL.md`.\n'
        '2. Upload `animo-maker-openai.zip` ke OpenAI Skills / Plugin environment atau ekstrak ke direktori skills Codex.\n',
        encoding='utf-8',
    )
    out = DIST / 'animo-maker-openai.zip'
    zip_folder(root, out)
    return out


def main() -> None:
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        c_zip = make_claude_zip(tmp)
        g_zip, g_dir = make_gemini_zip(tmp)
        o_zip = make_openai_zip(tmp)

        for zp in (c_zip, g_zip, o_zip):
            with zipfile.ZipFile(zp, 'r') as zf:
                names = zf.namelist()
                assert not any('.env' in n or 'AIza' in n or 'AQ.Ab' in n for n in names), f'Secret leaked in {zp}'
                print(f'wrote {zp.relative_to(REPO)} ({zp.stat().st_size // 1024} KB, {len(names)} files)')

        # Check plugin.json validity
        pj = json.loads((g_dir / 'plugin.json').read_text(encoding='utf-8'))
        assert pj['name'].startswith('animo-maker')


if __name__ == '__main__':
    main()
