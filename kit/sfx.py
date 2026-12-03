#!/usr/bin/env python3
"""Procedural SFX & light underscore synthesizer for HyperFrames quick skills (pure Python stdlib).

Generates crisp, non-intrusive sound effects and optional soft background music mixed with VO:
  - pop   : bright UI card/badge pop
  - chime : warm sparkle/achievement chime
  - whoosh: smooth transition / page-flip whoosh
  - flip  : crisp paper page-turn sound
  - jet   : soft sci-fi thruster whoosh for KAIS Bot movement
"""
import math
import random
import struct
import wave
from pathlib import Path

SR = 44100


def _add_buf(dst, buf, t_sec, gain=1.0):
    start = int(t_sec * SR)
    for i, v in enumerate(buf):
        idx = start + i
        if 0 <= idx < len(dst):
            dst[idx] += v * gain


def sfx_pop(dur=0.11, f0=420.0, f1=880.0):
    n = int(dur * SR)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / n
        f = f0 + (f1 - f0) * (1 - (1 - t) ** 2)
        phase += 2 * math.pi * f / SR
        env = math.sin(math.pi * t) ** 0.7 * math.exp(-5.0 * t)
        out.append(math.sin(phase) * env)
    return out


def sfx_chime(dur=0.45, freqs=(523.25, 659.25, 783.99)):
    n = int(dur * SR)
    out = [0.0] * n
    for k, freq in enumerate(freqs):
        delay = int(k * 0.045 * SR)
        for i in range(delay, n):
            t = (i - delay) / SR
            env = math.exp(-7.5 * t) * min(1.0, t / 0.008)
            out[i] += 0.35 * math.sin(2 * math.pi * freq * t) * env
    return out


def sfx_whoosh(dur=0.28, bright=False):
    n = int(dur * SR)
    rng = random.Random(42)
    out = []
    lp = 0.0
    for i in range(n):
        t = i / n
        env = math.sin(math.pi * t) ** 1.4
        noise = rng.uniform(-1.0, 1.0)
        alpha = (0.35 if bright else 0.16) * (0.4 + 0.6 * math.sin(math.pi * t))
        lp = lp + alpha * (noise - lp)
        out.append(lp * env)
    return out


def sfx_flip(dur=0.20):
    n = int(dur * SR)
    rng = random.Random(101)
    out = []
    prev = 0.0
    for i in range(n):
        t = i / n
        env = math.sin(math.pi * t) ** 1.2 * math.exp(-2.2 * t)
        w = rng.uniform(-1.0, 1.0)
        hp = w - 0.75 * prev
        prev = w
        tone = 0.22 * math.sin(2 * math.pi * (240 + 180 * t) * (i / SR))
        out.append((0.65 * hp + tone) * env)
    return out


def sfx_jet(dur=0.85):
    n = int(dur * SR)
    rng = random.Random(77)
    out = []
    lp = 0.0
    for i in range(n):
        t = i / n
        env = math.sin(math.pi * t) ** 0.9
        noise = rng.uniform(-1.0, 1.0)
        lp = lp + 0.12 * (noise - lp)
        rumble = 0.35 * math.sin(2 * math.pi * (95 + 55 * math.sin(math.pi * t)) * (i / SR))
        out.append((0.7 * lp + rumble) * env)
    return out


def synth_underscore(dur_sec, gain=0.065):
    """Gentle, cheerful plucked marimba arpeggio underscore that sits softly under VO."""
    n = int(dur_sec * SR)
    out = [0.0] * n
    # Warm major progression (C - G - Am - F)
    chords = [
        (261.63, 329.63, 392.00, 523.25),
        (196.00, 246.94, 293.66, 392.00),
        (220.00, 261.63, 329.63, 440.00),
        (174.61, 220.00, 261.63, 349.23),
    ]
    step = 0.38
    t = 0.1
    idx = 0
    while t < dur_sec - 0.4:
        chord = chords[(idx // 4) % len(chords)]
        freq = chord[idx % 4]
        note_n = int(0.45 * SR)
        start = int(t * SR)
        for i in range(note_n):
            pos = start + i
            if pos >= n:
                break
            nt = i / SR
            env = math.exp(-6.5 * nt) * min(1.0, nt / 0.008)
            out[pos] += gain * (0.8 * math.sin(2 * math.pi * freq * nt) + 0.2 * math.sin(4 * math.pi * freq * nt)) * env
        t += step
        idx += 1
    return out


BUILDERS = {
    'pop': lambda: sfx_pop(),
    'chime': lambda: sfx_chime(),
    'whoosh': lambda: sfx_whoosh(),
    'flip': lambda: sfx_flip(),
    'jet': lambda: sfx_jet(),
}


def render_sfx_track(dur_sec, cues, out_wav, music=True):
    """Render a 44.1kHz mono WAV containing underscore + SFX cues."""
    n = max(1, int(dur_sec * SR))
    buf = synth_underscore(dur_sec, gain=0.06) if music else [0.0] * n
    for c in cues or []:
        kind = str(c.get('kind', 'pop')).lower()
        t = float(c.get('t', 0.0))
        gain = float(c.get('gain', 0.32))
        fn = BUILDERS.get(kind, BUILDERS['pop'])
        _add_buf(buf, fn(), t, gain=gain)

    # Soft limiter
    out_p = Path(out_wav)
    out_p.parent.mkdir(parents=True, exist_ok=True)
    pcm = bytearray()
    for v in buf:
        clamped = max(-0.95, min(0.95, v))
        pcm += struct.pack('<h', int(clamped * 32767))
    with wave.open(str(out_p), 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(bytes(pcm))
    return out_p
