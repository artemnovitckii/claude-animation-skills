#!/usr/bin/env python3
"""Shared helpers for the animation skills. Standard library only (plus ffmpeg and npx on the PATH).

A builder fills a skill's template.html with its spec and renders it with HyperFrames:
    anim.build(template, defaults, duration=lambda spec: 4.0, three=False)

From the command line:
    python3 kit/anim.py sheet <video.mp4> <out.jpg> [n]     # contact sheet; the red frame is Instagram's safe area
    python3 kit/anim.py still <video.mp4> <t> <out.jpg>     # one frame
"""
import json
import math
import os
import re
import shutil
import struct
import subprocess
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parent
HYPERFRAMES = 'hyperframes@0.8.34'
W, H, FPS = 1080, 1920, 30
RATIOS = {
    '9:16': (1080, 1920),
    '16:9': (1920, 1080),
    '1:1': (1080, 1080),
}
SAFE_TOP, SAFE_BOTTOM, SAFE_SIDE = 220, 1500, 100      # Instagram covers the top ~220 px and the bottom ~420 px


def resolve_ratio(ratio):
    r = str(ratio or '9:16').strip()
    if r not in RATIOS:
        sys.exit(f'unsupported aspect ratio "{r}". Choose from: {", ".join(RATIOS)}')
    return r, RATIOS[r]


def run(cmd, **kw):
    return subprocess.run([str(c) for c in cmd], check=True, **kw)


def media_duration(video):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(video)],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


duration = media_duration


def link(src, dst):
    dst.parent.mkdir(parents=True, exist_ok=True)
    try:
        os.link(src, dst)
    except OSError:
        shutil.copy(src, dst)


def check_setup(three):
    missing = []
    if not (KIT / 'vendor' / 'gsap.min.js').exists():
        missing.append('GSAP')
    if three and not (KIT / 'node_modules' / 'three' / 'build' / 'three.module.js').exists():
        missing.append('three.js')
    if missing:
        sys.exit(f'{" and ".join(missing)} not found: run  bash "{KIT}/setup.sh"  once, then build again')


def load_spec(path, defaults):
    spec = json.loads(Path(path).read_text(encoding='utf-8'))
    for k, v in defaults.items():
        spec.setdefault(k, v)
    unknown = sorted(set(spec) - set(defaults) - {'out', 'hold', 'template', 'voiceover', 'aspect_ratio', 'ratio', 'kais_bot', 'assets', 'sfx'})
    if unknown:
        print(f'note: ignoring unknown spec fields: {", ".join(unknown)}')
    return spec


def extract_audio_envelope(audio_path, fps=30):
    """Extract normalized [0..1] RMS amplitude envelope at `fps` using ffmpeg + stdlib."""
    sr = 16000
    raw = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', str(audio_path), '-f', 's16le', '-ac', '1', '-ar', str(sr), '-'],
        capture_output=True, check=True,
    ).stdout
    n_samples = len(raw) // 2
    if n_samples == 0:
        return []
    samples = struct.unpack(f'<{n_samples}h', raw)
    step = max(1, int(sr / fps))
    rms = []
    for i in range(0, n_samples, step):
        chunk = samples[i:i + step]
        if not chunk:
            break
        val = math.sqrt(sum(x * x for x in chunk) / len(chunk)) / 32768.0
        rms.append(val)
    if not rms:
        return []
    sorted_rms = sorted(rms)
    ref_peak = sorted_rms[min(len(sorted_rms) - 1, int(len(sorted_rms) * 0.95))]
    if ref_peak < 1e-4:
        return [0.0] * len(rms)
    out = []
    for v in rms:
        norm = min(1.0, v / ref_peak)
        if norm < 0.08:
            out.append(0.0)
        else:
            out.append(round(min(1.0, ((norm - 0.08) / 0.92) ** 0.65), 3))
    return out


def auto_kais_cues(text, dur):
    """Infer dynamic KAIS Bot expressions & gestures from script sentences (default: happy/ceria)."""
    if not text or not str(text).strip():
        return [
            {'t': 0.0, 'expression': 'happy', 'gesture': 'wave', 'head': 'nod'},
            {'t': min(1.2, dur * 0.25), 'expression': 'happy', 'gesture': 'talk', 'head': 'idle'},
        ]
    parts = [s.strip() for s in re.split(r'(?<=[.!?])\s+', str(text).strip()) if s.strip()]
    if not parts:
        parts = [str(text).strip()]
    weights = [max(1, len(p.split())) for p in parts]
    total_w = sum(weights)
    cues = []
    t = 0.0
    for idx, (sent, w) in enumerate(zip(parts, weights)):
        low = sent.lower()
        if any(k in low for k in ('bahaya', 'peringatan', 'waspada', 'hati-hati', 'jangan', 'risiko', 'warning', 'danger', 'critical', 'serius')):
            expr, gest, head = 'serious', 'point-left', 'idle'
        elif any(k in low for k in ('haha', 'hehe', 'lucu', 'kocak', 'funny', 'joke')):
            expr, gest, head = 'laughing', 'talk', 'nod'
        elif '?' in sent or any(k in low for k in ('kenapa', 'mengapa', 'kok bisa', 'bingung', 'tau gak', 'why', 'how')):
            expr, gest, head = ('confused' if 'bingung' in low else 'surprised'), 'point-up', 'tilt'
        elif '!' in sent or any(k in low for k in ('hebat', 'keren', 'luar biasa', 'gratis', 'diskon', 'cepat', 'amazing', 'wow', 'terbaik')):
            expr, gest, head = 'enthusiastic', ('wave' if idx == 0 else 'talk'), 'nod'
        else:
            expr = 'happy'
            gest = 'wave' if idx == 0 else ('point' if idx % 2 == 1 else 'talk')
            head = 'nod' if idx == 0 else 'idle'
        cues.append({'t': round(t, 3), 'expression': expr, 'gesture': gest, 'head': head})
        t += dur * (w / total_w)
    return cues


def build_kais_config(kais_cfg, w, h, dur, vo_path=None, vo_text=None):
    """Normalize spec['kais_bot'] into full runtime config for kit/kais_bot.js."""
    if not kais_cfg:
        return None
    cfg = {} if kais_cfg is True else dict(kais_cfg)
    if cfg.get('enabled') is False:
        return None
    out = {
        'canvasWidth': w,
        'canvasHeight': h,
        'position': cfg.get('position', 'bottom-right'),
        'scale': float(cfg.get('scale', 0.30)),
        'default_expression': cfg.get('default_expression', 'happy'),
        'moves': cfg.get('moves', []),
        'cues': cfg.get('cues') or auto_kais_cues(vo_text, dur),
        'sampleFps': FPS,
    }
    if vo_path and Path(vo_path).exists():
        out['amplitudes'] = extract_audio_envelope(vo_path, fps=FPS)
    return out


def inject_kais_bot(work, kais_config, dur):
    """Copy kit/kais_bot.js into work/vendor and inject KAIS Bot overlay into index.html."""
    src = KIT / 'kais_bot.js'
    if not src.exists():
        return
    link(src, work / 'vendor' / 'kais_bot.js')
    idx = work / 'index.html'
    html = idx.read_text(encoding='utf-8')
    cfg_json = json.dumps(kais_config, ensure_ascii=False).replace('</', '<\\/')
    snippet = (
        '\n<script src="vendor/kais_bot.js"></script>\n'
        '<script>\n'
        '(function(){\n'
        f'  const cfg = {cfg_json};\n'
        '  const host = document.getElementById("root") || document.body;\n'
        '  const bot = window.KAISBot.mount(host, cfg);\n'
        '  const tl = window.__timelines && window.__timelines["main"];\n'
        '  if (tl && window.gsap) {\n'
        '    const drv = { t: 0 };\n'
        f'    tl.to(drv, {{ t: {dur:.3f}, duration: {dur:.3f}, ease: "none", onUpdate: () => bot.renderAt(drv.t) }}, 0);\n'
        '  }\n'
        '})();\n'
        '</script>\n'
    )
    if '</body>' in html:
        html = html.replace('</body>', snippet + '</body>', 1)
    else:
        html += snippet
    idx.write_text(html, encoding='utf-8')


def prepare(template, spec, dur, work, three=False, ratio='9:16', kais_config=None, spec_dir=None):
    """writes the render folder: index.html with the spec filled in, fonts, GSAP, Anime.js, Animate.css, SpinKit and (if needed) three.js"""
    if work.exists():
        shutil.rmtree(work)
    work.mkdir(parents=True)
    _, (w, h) = resolve_ratio(ratio)
    html = Path(template).read_text(encoding='utf-8')
    supports_ratio = ('__WIDTH__' in html and '__HEIGHT__' in html)
    data = json.dumps(spec, ensure_ascii=False).replace('</', '<\\/')
    filled = (
        html.replace('__SPEC__', data)
        .replace('__DURATION__', f'{dur:.3f}')
        .replace('__WIDTH__', str(w))
        .replace('__HEIGHT__', str(h))
        .replace('__RATIO__', ratio)
    )
    (work / 'index.html').write_text(filled, encoding='utf-8')
    for f in (KIT / 'fonts').glob('*.woff2'):
        link(f, work / 'fonts' / f.name)
    for asset in ('gsap.min.js', 'anime.min.js', 'animate.min.css', 'spinkit.min.css'):
        src = KIT / 'vendor' / asset
        if src.exists():
            link(src, work / 'vendor' / asset)
    if spec_dir and isinstance(spec.get('assets'), list):
        for rel in spec['assets']:
            src = Path(spec_dir) / str(rel)
            if src.exists() and src.is_file():
                link(src, work / Path(rel).name)
    if three:
        t = KIT / 'node_modules' / 'three'
        link(t / 'build' / 'three.module.js', work / 'vendor' / 'three' / 'three.module.js')
        for rel in ['environments/RoomEnvironment.js']:
            link(t / 'examples' / 'jsm' / rel, work / 'vendor' / 'three' / 'addons' / rel)
    if kais_config:
        inject_kais_bot(work, kais_config, dur)
    return supports_ratio


def reframe_video(video, w, h):
    """Adapt a legacy 9:16 video to 16:9 or 1:1 with blurred background + centered sharp foreground."""
    tmp = Path(video).with_suffix('.reframe.mp4')
    vf = (
        f'split=2[bg][fg];'
        f'[bg]scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},boxblur=24:6[bgb];'
        f'[fg]scale={w}:{h}:force_original_aspect_ratio=decrease[fgs];'
        f'[bgb][fgs]overlay=(W-w)/2:(H-h)/2,setsar=1'
    )
    run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-vf', vf, '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'copy', tmp])
    shutil.move(str(tmp), str(video))


def hyperframes(*args):
    npx = shutil.which('npx')
    if not npx:
        return subprocess.CompletedProcess(['npx'], 1, '', 'npx not found')
    try:
        return subprocess.run([npx, '--yes', HYPERFRAMES, *map(str, args)], capture_output=True, text=True)
    except OSError as e:
        return subprocess.CompletedProcess([npx], 1, '', str(e))


def _find_browser_exe():
    for p in (
        r'C:\Program Files\Google\Chrome\Application\chrome.exe',
        r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
    ):
        if Path(p).exists():
            return p
    return None


def _read_canvas_size(work):
    html = (Path(work) / 'index.html').read_text(encoding='utf-8')
    wm = re.search(r'data-width="(\d+)"', html)
    hm = re.search(r'data-height="(\d+)"', html)
    dm = re.search(r'data-duration="([\d.]+)"', html)
    return (
        int(wm.group(1)) if wm else W,
        int(hm.group(1)) if hm else H,
        float(dm.group(1)) if dm else 4.0,
    )


def _render_with_playwright(work, out):
    import functools
    import http.server
    import socketserver
    import threading
    from playwright.sync_api import sync_playwright

    w, h, dur = _read_canvas_size(work)
    n_frames = max(1, int(round(dur * FPS)))

    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(work))
    class QuietServer(socketserver.TCPServer):
        allow_reuse_address = True
        def log_message(self, *a): pass
    handler.log_message = lambda *a: None

    httpd = QuietServer(('127.0.0.1', 0), handler)
    port = httpd.server_address[1]
    th = threading.Thread(target=httpd.serve_forever, daemon=True)
    th.start()

    ff = subprocess.Popen(
        [
            'ffmpeg', '-v', 'error', '-y',
            '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', str(FPS), '-i', '-',
            '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
            str(out),
        ],
        stdin=subprocess.PIPE,
    )
    try:
        with sync_playwright() as p:
            exe = _find_browser_exe()
            launch_kw = {'headless': True}
            if exe:
                launch_kw['executable_path'] = exe
            browser = p.chromium.launch(**launch_kw)
            page = browser.new_page(viewport={'width': w, 'height': h})
            page.goto(f'http://127.0.0.1:{port}/index.html', wait_until='networkidle')
            page.evaluate('() => document.fonts && document.fonts.ready')
            for i in range(n_frames):
                t = i / FPS
                page.evaluate(
                    '(t) => { const tl = window.__timelines && window.__timelines["main"]; if (tl) tl.time(t); }',
                    t,
                )
                png = page.screenshot(type='jpeg', quality=94)
                ff.stdin.write(png)
            browser.close()
    finally:
        ff.stdin.close()
        rc = ff.wait()
        httpd.shutdown()
        httpd.server_close()
        if rc != 0:
            sys.exit(f'ffmpeg pipe failed with code {rc}')


def render(work, out):
    out = Path(out)
    if out.exists():
        out.unlink()
    print(f'rendering {out.name} ...', flush=True)
    r = hyperframes('render', work, '-o', out, '--fps', FPS, '-q', 'high')
    if out.exists():
        print('\n'.join(l.strip() for l in r.stdout.splitlines() if 'rendered in' in l))
        return
    print('note: HyperFrames CLI unavailable, using Playwright fallback renderer ...', flush=True)
    _render_with_playwright(work, out)
    if not out.exists():
        sys.exit(f'render failed:\n{r.stdout[-3000:]}\n{r.stderr[-3000:]}')


def snapshots(work, times, out_dir):
    """quick PNG frames at the given times, without a full render"""
    r = hyperframes('snapshot', work, '--at', ','.join(f'{t:g}' for t in times))
    shots = sorted((work / 'snapshots').glob('frame-*.png'))
    if not shots:
        sys.exit(f'snapshot failed:\n{r.stdout[-3000:]}\n{r.stderr[-3000:]}')
    out_dir.mkdir(parents=True, exist_ok=True)
    for f in shots:
        shutil.copy(f, out_dir / f.name)
    print(f'wrote {len(shots)} snapshots to {out_dir}')


def sheet(video, out, n=6, ratio='9:16'):
    """contact sheet of a finished video; draws Instagram safe area for 9:16"""
    _, (w, h) = resolve_ratio(ratio)
    th = 480 if h >= w else 270
    tw = int(round(th * (w / h)))
    tw += tw % 2
    th += th % 2
    vf_parts = [f'fps={n / media_duration(video):.5f}', f'scale={tw}:{th}']
    if ratio == '9:16':
        k = tw / W
        vf_parts.append(
            f'drawbox=x={SAFE_SIDE * k:.0f}:y={SAFE_TOP * k:.0f}:w={(W - 2 * SAFE_SIDE) * k:.0f}:'
            f'h={(SAFE_BOTTOM - SAFE_TOP) * k:.0f}:color=red@0.8:t=2'
        )
    vf_parts.append(f'tile={n}x1')
    run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-vf', ','.join(vf_parts), '-frames:v', '1', out])


def still(video, t, out):
    run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.3f}', '-i', video, '-frames:v', '1', out])


def prepare_voiceover(vo_cfg, spec_dir, work):
    """Generate or resolve an optional voiceover WAV for any quick skill.

    vo_cfg can be:
      - a string (spoken text -> generated via kit/tts_gemini.py)
      - a dict: {"text": "...", "persona": "...", "style": "...", "voice": "...", "lang": "auto|id|en"}
                or {"file": "path/to/audio.mp3"}
    """
    if not vo_cfg:
        return None
    if isinstance(vo_cfg, str):
        p = Path(vo_cfg)
        if p.exists() and p.is_file():
            return p.resolve()
        rel = spec_dir / vo_cfg
        if rel.exists() and rel.is_file():
            return rel.resolve()
        vo_cfg = {'text': vo_cfg}

    if isinstance(vo_cfg, dict) and vo_cfg.get('file'):
        p = Path(vo_cfg['file'])
        return p.resolve() if p.is_absolute() else (spec_dir / p).resolve()

    if isinstance(vo_cfg, dict) and vo_cfg.get('text'):
        if str(KIT) not in sys.path:
            sys.path.insert(0, str(KIT))
        import tts_gemini
        vo_out = work.parent / f'{work.name}.vo.wav'
        vo_out.parent.mkdir(parents=True, exist_ok=True)
        return tts_gemini.synthesize(
            text=str(vo_cfg['text']),
            out_path=vo_out,
            persona=vo_cfg.get('persona'),
            style=vo_cfg.get('style'),
            voice_override=vo_cfg.get('voice'),
            lang=vo_cfg.get('lang', 'auto'),
            interactive=bool(vo_cfg.get('interactive', sys.stdin.isatty())),
        )
    return None


def mux_audio(video, audio, out, sfx_wav=None):
    """Mux voiceover (and optional SFX/music WAV) onto rendered silent video with loudness normalization."""
    tmp = Path(out).with_suffix('.mux.mp4')
    if sfx_wav and Path(sfx_wav).exists() and audio and Path(audio).exists():
        run([
            'ffmpeg', '-v', 'error', '-y',
            '-i', video, '-i', audio, '-i', sfx_wav,
            '-filter_complex',
            '[1:a]aresample=48000,apad[vo];[2:a]aresample=48000[fx];'
            '[vo][fx]amix=inputs=2:duration=first:weights=1.0 0.75,'
            'alimiter=limit=0.85:attack=2:release=60,loudnorm=I=-14:TP=-1.5:LRA=9[aout]',
            '-map', '0:v:0', '-map', '[aout]',
            '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
            '-shortest', '-movflags', '+faststart',
            tmp,
        ])
    else:
        src_audio = audio or sfx_wav
        run([
            'ffmpeg', '-v', 'error', '-y',
            '-i', video, '-i', src_audio,
            '-map', '0:v:0', '-map', '1:a:0',
            '-c:v', 'copy',
            '-af', 'apad,loudnorm=I=-14:TP=-1.5:LRA=9',
            '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
            '-shortest', '-movflags', '+faststart',
            tmp,
        ])
    shutil.move(str(tmp), str(out))


def build(template, defaults, duration=lambda spec: 4.0, three=False, check=None):
    """the whole builder CLI:  build.py <spec.json> [--snap 1.5,3.2] [--vo <text|file>] [--ratio 9:16|16:9|1:1] [--kais-bot]"""
    args = sys.argv[1:]
    if not args or args[0] in ('-h', '--help'):
        sys.exit(f'usage: {Path(sys.argv[0]).name} <spec.json> [--snap 1.5,3.2] [--vo <text|audio-file>] [--ratio 9:16|16:9|1:1] [--kais-bot]')
    spec_path = Path(args[0]).resolve()
    snap = None
    if '--snap' in args:
        snap = [float(x) for x in args[args.index('--snap') + 1].split(',')]
    vo_cli = args[args.index('--vo') + 1] if '--vo' in args else None
    ratio_cli = args[args.index('--ratio') + 1] if '--ratio' in args else None
    kais_cli = '--kais-bot' in args
    check_setup(three)
    spec = load_spec(spec_path, defaults)
    if check:
        check(spec)
    ratio, (w, h) = resolve_ratio(ratio_cli or spec.get('aspect_ratio') or spec.get('ratio') or '9:16')
    dur = duration(spec) + float(spec.get('hold', 0))
    out = Path(spec['out']) if spec.get('out') else spec_path.with_suffix('.mp4')
    if not out.is_absolute():
        out = spec_path.parent / out
    if spec.get('template'):                      # a customised copy of the skill's template, next to the spec
        template = (spec_path.parent / spec['template']).resolve()
    work = spec_path.parent / '.work' / out.stem
    vo_cfg = vo_cli if vo_cli is not None else spec.get('voiceover')
    vo_text = vo_cfg.get('text') if isinstance(vo_cfg, dict) else (vo_cfg if isinstance(vo_cfg, str) and not Path(vo_cfg).exists() else None)
    vo_path = None
    if not snap:
        vo_path = prepare_voiceover(vo_cfg, spec_path.parent, work)
        if vo_path:
            vo_dur = media_duration(vo_path)
            if vo_dur + 0.3 > dur:
                dur = vo_dur + 0.3
    kais_raw = spec.get('kais_bot')
    if kais_cli and not kais_raw:
        kais_raw = True
    kais_config = build_kais_config(kais_raw, w, h, dur, vo_path=vo_path, vo_text=vo_text)
    supports_ratio = prepare(template, spec, dur, work, three, ratio=ratio, kais_config=kais_config, spec_dir=spec_path.parent)
    if snap:
        snapshots(work, snap, out.with_suffix('.snaps'))
        return
    render(work, out)
    if not supports_ratio and ratio != '9:16':
        reframe_video(out, w, h)
    sfx_path = None
    sfx_cfg = spec.get('sfx')
    if not snap and sfx_cfg:
        if str(KIT) not in sys.path:
            sys.path.insert(0, str(KIT))
        import sfx
        cues = sfx_cfg if isinstance(sfx_cfg, list) else sfx_cfg.get('cues', [])
        music = True if isinstance(sfx_cfg, list) else bool(sfx_cfg.get('music', True))
        sfx_path = sfx.render_sfx_track(dur, cues, work.parent / f'{work.name}.sfx.wav', music=music)
    if vo_path or sfx_path:
        mux_audio(out, vo_path, out, sfx_wav=sfx_path)
    sh = out.with_suffix('.sheet.jpg')
    sheet(out, sh, ratio=ratio)
    print(f'done: {out} ({ratio}, {w}x{h})\nsheet: {sh}')


def main():
    a = sys.argv[1:]
    if len(a) >= 3 and a[0] == 'sheet':
        sheet(a[1], a[2], int(a[3]) if len(a) > 3 else 6)
        print('wrote', a[2])
    elif len(a) == 4 and a[0] == 'still':
        still(a[1], float(a[2]), a[3])
        print('wrote', a[3])
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main()
