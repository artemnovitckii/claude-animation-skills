# Sound design for WHAT IF THE MOON DISAPPEARED? synthesised in code (no samples):
# space drone, an eight-chord pad, night wind, crickets, surf, whooshes at the cuts and
# a few sub impacts on the beats that matter. Writes audio/mix.wav (stereo, 58 s).
import os
import numpy as np
import soundfile as sf

SR = 44100
DUR = 58.0
N = int(SR * DUR)
rng = np.random.default_rng(2026)

here = os.path.dirname(os.path.abspath(__file__))
os.chdir(here)
os.makedirs("audio", exist_ok=True)

t = np.arange(N) / SR
out = np.zeros((N, 2), dtype=np.float32)


def add(sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N:
        return
    if i < 0:
        sig = sig[-i:]
        i = 0
    n = min(len(sig), N - i)
    if n <= 0:
        return
    l = np.cos((pan + 1) * np.pi / 4)
    r = np.sin((pan + 1) * np.pi / 4)
    out[i:i + n, 0] += sig[:n] * gain * l
    out[i:i + n, 1] += sig[:n] * gain * r


def bandpass(n, lo, hi):
    x = rng.standard_normal(n)
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    m = np.zeros_like(f)
    m[(f >= lo) & (f <= hi)] = 1.0
    e = (f >= lo * 0.55) & (f < lo)
    m[e] = np.linspace(0, 1, e.sum())
    e2 = (f > hi) & (f <= hi * 1.7)
    m[e2] = np.linspace(1, 0, e2.sum())
    return np.fft.irfft(spec * m, n)


def env(n, a, d, shape=2.0):
    na = max(1, int(a * SR))
    nd = max(1, n - na)
    return np.concatenate([np.linspace(0, 1, na), (1 - np.linspace(0, 1, nd)) ** shape])[:n]


def tone(freq, dur, amp=0.3, detune=0.0):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * freq * tt) + 0.5 * np.sin(2 * np.pi * freq * 2 * tt) * 0.3) * amp * \
        np.exp(-tt * detune if detune else 0)


# ---- space drone: 40 Hz weight, a fifth above, a slow breath ----
breathe = 0.6 + 0.4 * np.sin(2 * np.pi * 0.021 * t)
drone = (np.sin(2 * np.pi * 41 * t) * 0.5 + np.sin(2 * np.pi * 61.5 * t) * 0.26 +
         np.sin(2 * np.pi * 82 * t) * 0.14 + np.sin(2 * np.pi * 123 * t) * 0.05)
out[:, 0] += (drone * breathe * 0.055).astype(np.float32)
out[:, 1] += (drone * (1.4 - breathe) * 0.052).astype(np.float32)

# ---- eight-chord pad, one chord every 7.25 s (8 x 7.25 = 58) ----
CHORDS = [
    (220.00, 261.63, 329.63),   # Am
    (174.61, 220.00, 261.63),   # F
    (196.00, 261.63, 329.63),   # C
    (196.00, 246.94, 293.66),   # G
    (220.00, 261.63, 329.63),   # Am
    (174.61, 220.00, 261.63),   # F
    (196.00, 261.63, 329.63),   # C
    (220.00, 261.63, 329.63),   # Am
]
seg_len = DUR / len(CHORDS)
pad = np.zeros(N, dtype=np.float64)
for i, ch in enumerate(CHORDS):
    a0 = i * seg_len
    n = int((seg_len + 1.2) * SR)
    tt = np.arange(n) / SR
    fade = np.minimum(np.minimum(tt / 1.1, 1.0), np.maximum(0.0, (seg_len + 1.2 - tt) / 1.4))
    s = np.zeros(n)
    for f in ch:
        s += np.sin(2 * np.pi * f * tt) * 0.5
        s += np.sin(2 * np.pi * f * 2 * tt + 0.7) * 0.09
        s += np.sin(2 * np.pi * (f * 1.003) * tt) * 0.22
    s *= fade * (0.55 + 0.45 * np.sin(2 * np.pi * 0.07 * tt + i))
    i0 = int(a0 * SR)
    m = min(n, N - i0)
    pad[i0:i0 + m] += s[:m]
# the pad lifts for the last stretch, the eclipse and the empty sky
lift = np.clip((t - 44.0) / 10.0, 0, 1) * 0.6 + 0.4
out[:, 0] += (pad * lift * 0.026).astype(np.float32)
out[:, 1] += (pad * lift * 0.025).astype(np.float32)

# ---- night wind over the city (0-7.8) and under the forest (7.8-11.7) ----
wind = bandpass(N + int(SR), 90, 1100)
wind = wind[:N] * (0.55 + 0.45 * np.sin(2 * np.pi * 0.045 * t + 0.6))
gate_wind = ((t < 8.0) * 0.9 + ((t >= 8.0) & (t < 11.9)) * 0.55).astype(np.float32)
out[:, 0] += (wind * gate_wind * 0.075).astype(np.float32)
out[:, 1] += (np.roll(wind, 997) * gate_wind * 0.07).astype(np.float32)

# ---- crickets, and one owl far off (8-12) ----
for i in range(26):
    at = 8.2 + i * 0.145 + rng.random() * 0.05
    n = int(0.045 * SR)
    chirp = bandpass(n, 3800, 5600) * env(n, 0.002, 0.04, 2.4)
    add(chirp * 0.5, at, 0.12, rng.uniform(-0.8, 0.8))
for at, g in [(9.3, 0.5), (10.9, 0.35)]:
    n = int(1.0 * SR)
    tt = np.arange(n) / SR
    f = 340 - 24 * tt
    hoot = (np.sin(2 * np.pi * f * tt) * 0.6 + np.sin(2 * np.pi * f * 2 * tt) * 0.12)
    hoot *= env(n, 0.18, 0.7, 1.6)
    add(hoot, at, 0.11 * g, -0.2)

# ---- surf, for the turtle and the coastline (11.7-18, 24.4-30) ----
for a0, a1, gain in [(11.6, 15.1, 0.2), (24.3, 30.0, 0.26), (47.0, 58.0, 0.12)]:
    n = int((a1 - a0) * SR) + SR
    w = bandpass(n, 60, 700)[: int((a1 - a0) * SR)]
    tt = np.arange(len(w)) / SR
    sw = 0.45 + 0.55 * np.abs(np.sin(2 * np.pi * 0.16 * tt + 0.4)) ** 2
    add(w * sw, a0, gain, 0.0)

# ---- whooshes on the cuts ----
def whoosh(at, gain=0.22, length=0.55, up=True):
    n = int(length * SR)
    tt = np.arange(n) / SR
    noise = bandpass(n, 500 if up else 1600, 5200 if up else 900)
    s = noise * env(n, 0.12, length * 0.8, 1.4)
    f0, f1 = (180, 420) if up else (420, 180)
    sweep = np.sin(2 * np.pi * (f0 + (f1 - f0) * tt / length) * tt) * 0.18
    add((s * 0.5 + sweep) * 1.0, at, gain, 0.0)


for at in [7.8, 12.2, 15.4, 18.0, 24.6, 29.8, 30.4, 35.9, 41.2, 47.0, 53.2]:
    whoosh(at, 0.16, 0.5, True)

# ---- sub impacts ----
def boom(at, gain=0.5, f=44, dur=2.4):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * (f - 10 * tt) * tt) * np.exp(-tt * 1.5)
    add(s, at, gain, 0.0)
    n2 = int(0.5 * SR)
    crack = bandpass(n2, 120, 1800) * env(n2, 0.001, 0.35, 2.2)
    add(crack * 0.35, at, gain, 0.0)


boom(3.85, 0.62, 46, 2.8)     # the Moon goes
boom(23.0, 0.2, 58, 1.6)      # the lunar tide goes with it
boom(44.8, 0.26, 52, 2.0)     # the eclipse becomes impossible
boom(53.4, 0.5, 40, 3.2)      # "a world without the Moon"

# 0.3 s of nothing after the Moon disappears
i0, i1 = int(3.87 * SR), int(4.17 * SR)
out[i0:i1] *= 0.02

# ---- level ----
peak = float(np.max(np.abs(out)))
if peak > 0:
    out *= 0.7 / peak
sf.write("audio/mix.wav", out, SR)
print("wrote audio/mix.wav", round(len(out) / SR, 2), "s peak", round(float(np.max(np.abs(out))), 3))
