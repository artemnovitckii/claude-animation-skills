# Sound design for WHAT HAPPENS IF YOU NEVER SLEEP AGAIN? — synthesised in code, no samples:
# a clock that speeds up as the night goes on, a heartbeat, a low drone, whispers,
# a ceramic mug, electrical buzz, and the silence of a microsleep. Writes audio/mix.wav (58 s).
import json
import os
import numpy as np
import soundfile as sf

SR = 44100
DUR = 60.0
N = int(SR * DUR)
rng = np.random.default_rng(2027)

here = os.path.dirname(os.path.abspath(__file__))
os.chdir(here)
os.makedirs("audio", exist_ok=True)

script = json.load(open("script.json"))
try:
    meta = json.load(open("audio/vo_lines.json"))
except FileNotFoundError:
    meta = [{"t": l["t"], "end": l["t"] + 6.0} for l in script]
SC = [0.0] + [l["t"] - 0.30 for l in script[1:]]
LEN = [SC[i + 1] - SC[i] for i in range(len(SC) - 1)] + [DUR - SC[-1]]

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
    e2 = (f > hi) & (f <= hi * 1.8)
    m[e2] = np.linspace(1, 0, e2.sum())
    return np.fft.irfft(spec * m, n)


def env(n, a, d, shape=2.0):
    na = max(1, int(a * SR))
    nd = max(1, n - na)
    return np.concatenate([np.linspace(0, 1, na), (1 - np.linspace(0, 1, nd)) ** shape])[:n]


# ---- room tone: air, a fridge two rooms away ----
tone = bandpass(N, 60, 900) * 0.02
out[:, 0] += (tone * (0.8 + 0.2 * np.sin(2 * np.pi * 0.05 * t))).astype(np.float32)
out[:, 1] += (np.roll(tone, 1721) * 0.9).astype(np.float32)

# ---- drone: 38 Hz weight, a fifth, slowly opening through the film ----
drone = (np.sin(2 * np.pi * 38 * t) * 0.5 + np.sin(2 * np.pi * 57 * t) * 0.24 +
         np.sin(2 * np.pi * 76.3 * t) * 0.12)
drone *= 0.05 + 0.055 * np.clip((t - 6) / 40, 0, 1)
out[:, 0] += (drone * 0.9).astype(np.float32)
out[:, 1] += (drone * 1.05).astype(np.float32)


# ---- clock tick: a click and a small metal ping ----
def tick(level=1.0):
    n = int(0.055 * SR)
    tt = np.arange(n) / SR
    click = bandpass(n, 1400, 6200) * env(n, 0.001, 0.03, 2.5)
    ping = (np.sin(2 * np.pi * 2350 * tt) * 0.5 + np.sin(2 * np.pi * 3520 * tt) * 0.2) * np.exp(-tt * 55)
    return (click * 0.5 + ping * 0.35) * level


# S1: one tick a second, alone in the room
for i in range(int(SC[1]) + 1):
    add(tick(0.5), i * 1.0, 0.30, -0.25 if i % 2 else 0.25)

# S2: the clock accelerates with the hours
at, rate = SC[1], 1.2
while at < SC[2] - 0.2:
    add(tick(0.6), at, 0.24, 0.3 if int(at * 3) % 2 else -0.3)
    rate = min(6.0, rate * 1.12)
    at += 1.0 / rate

# S3: ticking that is not quite regular any more, then reversed in the mirror
at = SC[2]
while at < SC[3] - 0.4:
    add(tick(0.55), at, 0.20, rng.uniform(-0.6, 0.6))
    at += rng.uniform(0.35, 1.25)
rev = tick(1.0)[::-1]
for i in range(9):
    add(rev, SC[2] + LEN[2] * 0.30 + i * 0.42, 0.11, rng.uniform(-0.8, 0.8))

# S4: far away, half swallowed
at = SC[3]
while at < SC[4]:
    add(tick(0.4), at, 0.10, rng.uniform(-0.9, 0.9))
    at += rng.uniform(0.9, 1.8)

# the final scene: the clock alone in the dark
at = SC[5] + 1.6
while at < DUR - 0.15:
    add(tick(0.55), at, 0.30, 0.0)
    at += 1.0


# ---- heartbeat ----
def thump(freq=52, dur=0.55):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * (freq - 14 * tt) * tt) * np.exp(-tt * 7) +
            np.sin(2 * np.pi * freq * 2 * tt) * 0.12 * np.exp(-tt * 9)) * env(n, 0.004, dur * 0.9, 1.4)


at, bpm = 0.4, 58
while at < SC[4] + LEN[4] * 0.38:
    add(thump(54), at, 0.22, 0.0)
    add(thump(48), at + 0.26, 0.13, 0.0)
    bpm = min(112, bpm + 1.6)
    at += 60.0 / bpm
# one last heartbeat after the door closes
add(thump(46, 0.8), DUR - 2.4, 0.3, 0.0)


# ---- whispers, at the edge of understanding ----
def whisper(at, length=0.7, gain=0.09):
    n = int(length * SR)
    tt = np.arange(n) / SR
    src = bandpass(n, 420, 2600)
    wob = 0.55 + 0.45 * np.sin(2 * np.pi * (3.5 + rng.random() * 2) * tt + rng.random() * 6)
    s = src * wob * env(n, 0.12, length * 0.8, 1.6)
    add(s, at, gain, rng.uniform(-0.9, 0.9))


at = SC[2] + 0.8
while at < SC[4] + LEN[4] * 0.5:
    whisper(at, 0.45 + rng.random() * 0.6, 0.05 + rng.random() * 0.05)
    at += rng.uniform(0.5, 1.5)


# ---- electrical buzz under the failing corridor light ----
def buzz(at, length=0.28, gain=0.11):
    n = int(length * SR)
    tt = np.arange(n) / SR
    s = (np.sin(2 * np.pi * 100 * tt) + 0.5 * np.sin(2 * np.pi * 200 * tt) +
         0.25 * np.sin(2 * np.pi * 300 * tt))
    s *= 0.6 + 0.4 * (bandpass(n, 800, 4000) / max(1e-6, np.max(np.abs(bandpass(n, 800, 4000)))))
    add(s * env(n, 0.01, length * 0.9, 2.0), at, gain, 0.0)


for i in range(14):
    buzz(SC[2] + 0.5 + i * 0.31, 0.09 + rng.random() * 0.12, 0.07)


# ---- notification, then the mug ----
def blip(at, f=880, gain=0.1):
    n = int(0.18 * SR)
    tt = np.arange(n) / SR
    add(np.sin(2 * np.pi * f * tt) * np.exp(-tt * 22) * env(n, 0.002, 0.1, 1.4), at, gain, 0.2)
    add(np.sin(2 * np.pi * f * 1.5 * tt) * np.exp(-tt * 18), at + 0.09, gain * 0.7, 0.2)


blip(SC[1] + LEN[1] * 0.30 + 0.4, 740, 0.08)
blip(SC[1] + LEN[1] * 0.30 + 0.62, 560, 0.05)

mug_at = SC[1] + LEN[1] * 0.42 + 0.55


def mug_crash(at, gain=0.5):
    n = int(1.2 * SR)
    tt = np.arange(n) / SR
    crack = bandpass(n, 900, 9000) * env(n, 0.001, 0.25, 2.6)
    s = crack * 0.6
    for f, a, d in [(2180, 0.30, 7), (3120, 0.20, 9), (4470, 0.12, 12)]:
        s += np.sin(2 * np.pi * f * tt) * a * np.exp(-tt * d)
    add(s, at, gain, 0.15)
    add(thump(92, 0.3), at, gain * 0.5, 0.0)
    # coffee hitting the floor, a moment later
    spl = bandpass(int(0.3 * SR), 250, 1400) * env(int(0.3 * SR), 0.01, 0.2, 2.0)
    add(spl, at + 0.16, gain * 0.25, 0.0)


mug_crash(mug_at, 0.42)


# ---- whooshes on the cuts ----
def whoosh(at, gain=0.16, length=0.5):
    n = int(length * SR)
    tt = np.arange(n) / SR
    s = bandpass(n, 500, 5200) * env(n, 0.1, length * 0.85, 1.5)
    sweep = np.sin(2 * np.pi * (170 + 260 * tt / length) * tt) * 0.15
    add(s * 0.5 + sweep, at, gain, 0.0)


for i, at in enumerate(SC[1:]):
    whoosh(at - 0.06, 0.15)
whoosh(SC[2] + LEN[2] * 0.79 - 0.05, 0.12)   # the snap zoom
whoosh(SC[5] + 3.9, 0.13)                    # the door closes


# ---- sub impacts on the beats that matter ----
def boom(at, gain=0.5, f=44, dur=2.4):
    n = int(dur * SR)
    tt = np.arange(n) / SR
    add(np.sin(2 * np.pi * (f - 10 * tt) * tt) * np.exp(-tt * 1.5), at, gain, 0.0)
    crack = bandpass(int(0.4 * SR), 110, 1900) * env(int(0.4 * SR), 0.001, 0.3, 2.2)
    add(crack * 0.3, at, gain, 0.0)


boom(SC[1] - 0.05, 0.42, 46, 2.6)            # "turn against you"
boom(SC[2] - 0.05, 0.34, 44, 2.4)            # 24 hours
boom(SC[3] - 0.05, 0.40, 42, 2.6)            # 48 hours
boom(SC[4] - 0.05, 0.44, 40, 2.8)            # 72 hours
boom(SC[4] + LEN[4] * 0.40, 0.20, 52, 1.6)   # the freeze


# ---- microsleep: everything drops away, then the snap ----
freeze = SC[4] + LEN[4] * 0.40
i0, i1 = int((freeze + 0.05) * SR), int((freeze + 1.35) * SR)
out[i0:i1] *= 0.015
wake = SC[4] + LEN[4] * 0.40 + 1.35
boom(wake, 0.30, 58, 1.2)
n = int(0.25 * SR)
add(bandpass(n, 1200, 8000) * env(n, 0.001, 0.18, 2.6), wake, 0.5, 0.0)

# sleep-like waves as the brain slips, then again in the last room
for a0, a1, g in [(wake + 0.3, SC[5], 0.05), (SC[5] + 1.0, DUR - 0.6, 0.045)]:
    n = int((a1 - a0) * SR)
    tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * 174 * tt) * (0.6 + 0.4 * np.sin(2 * np.pi * 3.4 * tt))
    s += np.sin(2 * np.pi * 261 * tt) * 0.3 * (0.6 + 0.4 * np.sin(2 * np.pi * 3.4 * tt + 1))
    add(s, a0, g, 0.0)

# ---- level ----
peak = float(np.max(np.abs(out)))
if peak > 0:
    out *= 0.7 / peak
sf.write("audio/mix.wav", out, SR)
print("wrote audio/mix.wav", round(len(out) / SR, 2), "s, peak", round(float(np.max(np.abs(out))), 3))
