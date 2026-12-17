#!/usr/bin/env python3
"""Create the English narration with Kyutai Pocket TTS (voice: marius, expressive profile).

Outputs
  audio/narration/lines/<id>.wav        24 kHz raw, trimmed line recordings
  audio/narration/narration.wav         48 kHz stereo processed stem (for mixing)
  audio/narration/narration_timing.json exact timing data used by picture + SRT
  subtitles/captions.json               caption cues derived from the real VO timing
  subtitles/goldsboro-1961.srt          delivery SRT (also copied to exports/ and public/)
  code/remotion/src/generated/timing.json  copy for the Remotion compositions

Narration text follows the master prompt verbatim (only pronunciation spellings
are adjusted for the TTS input; the displayed wording is unchanged).

Engine: Kyutai Pocket TTS 4.0.1 (pocket-tts; MIT code, English model weights CC BY 4.0,
https://huggingface.co/kyutai/pocket-tts). Voice "marius" is a built-in pocket-tts voice
embedding (kyutai/pocket-tts embeddings_v3/marius.safetensors, CC BY 4.0 model weights). Inference runs
locally on CPU; every line is generated with a fixed torch seed (SEEDS) so the delivered
take is reproducible. Run with a Python environment that has pocket-tts, torch, soundfile.
"""
from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf
import torch
from pocket_tts import TTSModel

ROOT = Path(__file__).resolve().parents[3]
DOC = Path(__file__).resolve().parents[2]
FFMPEG = ROOT / ".work" / "bin" / "ffmpeg"
if not FFMPEG.exists():
    FFMPEG = Path(shutil.which("ffmpeg") or "ffmpeg")
NAR_DIR = DOC / "audio" / "narration"
LINES_DIR = NAR_DIR / "lines"
SRC_GEN = DOC / "code" / "remotion" / "src" / "generated"
SUB_DIR = DOC / "subtitles"

SR = 24000
DURATION = 115.0
FPS = 30
VOICE = "marius"          # pocket-tts built-in voice: brighter, more expressive male; wider pitch range and energy dynamics than javert
TEMPERATURE = 0.50        # hotter sampling: livelier prosody, wider pitch range (marius)

SCENES = [
    {"id": "s1", "start": 0.0, "end": 10.0, "title": "THE HOOK"},
    {"id": "s2", "start": 10.0, "end": 25.0, "title": "THE MISSION"},
    {"id": "s3", "start": 25.0, "end": 42.0, "title": "THE FAILURE"},
    {"id": "s4", "start": 42.0, "end": 55.0, "title": "TWO BOMBS FALL"},
    {"id": "s5", "start": 55.0, "end": 70.0, "title": "THE FIRST BOMB"},
    {"id": "s6", "start": 70.0, "end": 82.0, "title": "THE SECOND BOMB"},
    {"id": "s7", "start": 82.0, "end": 98.0, "title": "THE INVESTIGATION"},
    {"id": "s8", "start": 98.0, "end": 115.0, "title": "THE ENDING"},
]

# Chunk definition. `start` = fixed second, or dict(prev=<id>, gap=<seconds>)
# (optional `min_start` delays it). `end_at` anchors the END of a line instead
# (start = end_at - duration) so a downstream silence mark stays fixed.
# One chunk = one subtitle cue.
CHUNKS = [
    {"id": "s1a", "scene": "s1", "tts": "What if two nuclear bombs fell out of the sky... over American soil?",
     "display": "What if two nuclear bombs fell\nout of the sky... over American soil?", "start": 1.05},
    {"id": "s1b", "scene": "s1", "tts": "And what if one of them came terrifyingly close to detonating?",
     "display": "And what if one of them came\nterrifyingly close to detonating?", "start": 5.75},

    {"id": "s2a", "scene": "s2", "tts": "January twenty-fourth, nineteen sixty-one.",
     "display": "January 24, 1961.", "start": 10.55},
    {"id": "s2b1", "scene": "s2", "tts": "A B-52 bomber was flying over North Carolina,",
     "display": "A B-52 bomber was flying over\nNorth Carolina,", "start": 14.05},
    {"id": "s2b2", "scene": "s2", "tts": "carrying two Mark 39 hydrogen bombs.",
     "display": "carrying two Mark 39\nhydrogen bombs.", "start": {"prev": "s2b1", "gap": 0.10}},
    {"id": "s2c", "scene": "s2", "tts": "It was supposed to be another routine mission.",
     "display": "It was supposed to be another\nroutine mission.", "start": {"prev": "s2b2", "gap": 0.50}, "min_start": 19.95},

    {"id": "s3a", "scene": "s3", "tts": "Then disaster began.",
     "display": "Then disaster began.", "start": 25.55},
    {"id": "s3b", "scene": "s3", "tts": "A severe fuel leak developed on the right wing.",
     "display": "A severe fuel leak developed\non the right wing.", "start": 28.05},
    {"id": "s3c1", "scene": "s3", "tts": "The aircraft started losing fuel,",
     "display": "The aircraft started losing fuel,", "start": 31.20},
    {"id": "s3c2", "scene": "s3", "tts": "and the crew struggled to keep control.",
     "display": "and the crew struggled\nto keep control.", "start": {"prev": "s3c1", "gap": 0.10}},

    {"id": "s4a", "scene": "s4", "tts": "The bomber began breaking apart.",
     "display": "The bomber began breaking apart.", "start": 42.45},
    {"id": "s4b1", "scene": "s4", "tts": "Both nuclear weapons separated from the aircraft,",
     "display": "Both nuclear weapons separated\nfrom the aircraft,", "start": 45.35},
    {"id": "s4b2", "scene": "s4", "tts": "and fell toward the ground.",
     "display": "and fell toward the ground.", "start": {"prev": "s4b1", "gap": 0.08}},

    {"id": "s5a", "scene": "s5", "tts": "One bomb deployed its parachute.",
     "display": "One bomb deployed its parachute.", "start": 55.40},
    {"id": "s5b", "scene": "s5", "tts": "Its safety sequence advanced through several stages.",
     "display": "Its safety sequence advanced\nthrough several stages.", "start": 58.32},
    {"id": "s5c1", "scene": "s5", "tts": "But one crucial detail remained:",
     "display": "But one crucial detail remained:", "start": 62.25},
    {"id": "s5c2a", "scene": "s5", "tts": "Its Arm Safe switch was still in the",
     "display": "Its Arm/Safe switch was\nstill in the", "start": 65.05, "end_at": 67.636},  # end pinned: pre-SAFE silence starts at 67.636 s
    {"id": "s5c2b", "scene": "s5", "tts": "SAFE position.",
     "display": "SAFE position.", "start": {"prev": "s5c2a", "gap": 0.55}},

    {"id": "s6a", "scene": "s6", "tts": "The second bomb followed a different path.",
     "display": "The second bomb followed\na different path.", "start": 70.50},
    {"id": "s6b", "scene": "s6", "tts": "Its parachute never opened.",
     "display": "Its parachute never opened.", "start": {"prev": "s6a", "gap": 0.30}},
    {"id": "s6c", "scene": "s6", "tts": "It struck the ground and broke apart.",
     "display": "It struck the ground and\nbroke apart.", "start": 75.959},  # start pinned: illustrated impact stays at 76.059 s
    {"id": "s6d", "scene": "s6", "tts": "Neither weapon detonated.",
     "display": "Neither weapon detonated.", "start": {"prev": "s6c", "gap": 0.30}, "end_at": 80.991},  # end pinned: Scene 6 silence stays at 81.07-81.42 s

    {"id": "s7a1", "scene": "s7", "tts": "Investigators examined the wreckage",
     "display": "Investigators examined the wreckage", "start": 82.50},
    {"id": "s7a2", "scene": "s7", "tts": "and uncovered serious questions about nuclear weapon safety.",
     "display": "and uncovered serious questions\nabout nuclear weapon safety.", "start": {"prev": "s7a1", "gap": 0.10}},
    {"id": "s7b", "scene": "s7", "tts": "The accident exposed how close a routine flight had come to catastrophe.",
     "display": "The accident exposed how close a routine\nflight had come to catastrophe.", "start": {"prev": "s7a2", "gap": 0.45}},

    {"id": "s8a", "scene": "s8", "tts": "It was one of the most alarming nuclear accidents in American history.",
     "display": "It was one of the most alarming\nnuclear accidents in American history.", "start": 98.60},
    {"id": "s8b", "scene": "s8", "tts": "Yet for years, much of the story remained out of public view.",
     "display": "Yet for years, much of the story\nremained out of public view.", "start": 103.55},
    {"id": "s8c", "scene": "s8", "tts": "Goldsboro, North Carolina. Nineteen sixty-one.",
     "display": "Goldsboro, North Carolina. 1961.", "start": 108.35},
]


# Deterministic per-line sampling seeds. Seed 1 is the default for every line; "s1a" uses
# seed 2 so its opening take fits before the fixed start of "s1b" (5.75 s).
SEEDS = {"s1a": 2}

# Per-line level trims in dB (expressive dynamics: tense passages pushed, reflective lines
# held back, "SAFE position." pushed). Pocket TTS has no speed control: delivery emphasis
# comes from the voice's own prosody, the seeds and these gain trims.
DELIVERY = {
    "s1a": 1.2, "s1b": 1.6,
    "s2a": 0.0, "s2b1": 0.2, "s2b2": 0.4, "s2c": -0.3,
    "s3a": 1.4, "s3b": 1.0, "s3c1": 1.2, "s3c2": 1.5,
    "s4a": 1.0, "s4b1": 1.6, "s4b2": 1.7,
    "s5a": 0.4, "s5b": 0.6, "s5c1": 0.9, "s5c2a": 1.1, "s5c2b": 2.0,
    "s6a": 0.8, "s6b": 1.0, "s6c": 1.5, "s6d": 1.3,
    "s7a1": 0.1, "s7a2": 0.2, "s7b": 0.4,
    "s8a": -0.2, "s8b": -0.4, "s8c": 0.2,
}
assert set(DELIVERY) == {c["id"] for c in CHUNKS}, "DELIVERY must cover every chunk exactly once"
assert set(SEEDS) <= set(DELIVERY), "SEEDS refers to an unknown chunk"


def trim_line(samples: np.ndarray, sr: int) -> np.ndarray:
    env = np.abs(samples)
    idx = np.where(env > 0.0045)[0]
    if len(idx) == 0:
        return samples
    a = max(0, idx[0] - int(0.035 * sr))
    b = min(len(samples), idx[-1] + int(0.075 * sr))
    out = samples[a:b].copy()
    peak = float(np.max(np.abs(out))) or 1.0
    out *= 0.80 / peak
    # short de-click fades
    n_in, n_out = int(0.008 * sr), int(0.020 * sr)
    out[:n_in] *= np.linspace(0, 1, n_in, dtype=np.float32) ** 2
    out[-n_out:] *= np.linspace(1, 0, n_out, dtype=np.float32) ** 2
    return out.astype(np.float32)


def srt_time(t: float) -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def display_to_lines(text: str) -> list[str]:
    return text.split("\n")


def main() -> None:
    for d in (NAR_DIR, LINES_DIR, SRC_GEN, SUB_DIR):
        d.mkdir(parents=True, exist_ok=True)

    # Pocket TTS applies torch.manual_seed(seed) then torch.randint(high=10**9) to draw the
    # per-line sampling seed. With the default global RNG, that draw depends on how many
    # lines were synthesised before it, so a partial re-run would give a different take.
    # Seed the global RNG once here so every line gets the same sampling seed on every run.
    global_rng_state = torch.random.get_rng_state()
    torch.manual_seed(0)

    model = TTSModel.load_model(language="english", temp=TEMPERATURE)
    state = model.get_state_for_audio_prompt(VOICE)
    sr = int(model.config.mimi.sample_rate)
    assert sr == SR, f"unexpected sample rate {sr}"

    timeline: dict[str, dict] = {}
    chunks_out: dict[str, dict] = {}

    for ch in CHUNKS:
        cid = ch["id"]
        gain_db = DELIVERY[cid]
        seed = int(SEEDS.get(cid, 1))
        # Deterministic local CPU synthesis: the fixed seed + the seeded global RNG
        # reproduce this exact take.
        torch.manual_seed(seed)
        audio = model.generate_audio(state, ch["tts"]).detach().cpu().numpy().astype(np.float32).reshape(-1)
        audio = trim_line(audio, SR)
        sf.write(LINES_DIR / f"{cid}.wav", audio, SR, subtype="PCM_16")
        dur = len(audio) / SR

        st = ch["start"]
        if "end_at" in ch:
            # anchor the end of the line so a downstream cue / silence mark stays fixed
            start = float(ch["end_at"]) - dur
        elif isinstance(st, (int, float)):
            start = float(st)
        else:
            start = timeline[st["prev"]]["end"] + float(st["gap"])
            if "min_start" in ch:
                start = max(start, float(ch["min_start"]))
        start = round(start, 3)
        end = round(start + dur, 3)
        timeline[cid] = {"start": start, "end": end, "duration": round(dur, 3),
                         "seed": seed, "gain_db": gain_db}
        if "end_at" in ch:
            # the placed line must end exactly on the pinned mark
            assert abs(end - float(ch["end_at"])) < 0.0011, f"{cid} ends at {end}, not on end_at {ch['end_at']}"
        chunks_out[cid] = {"audio": audio, "start": start, "end": end, "gain_db": gain_db}

        # scene boundary checks
        scene = next(s for s in SCENES if s["id"] == ch["scene"])
        if start < scene["start"] or end > scene["end"] - 0.20:
            print(f"WARNING: {cid} [{start:.2f}, {end:.2f}] is tight/outside scene {scene['id']} [{scene['start']}, {scene['end']}]")

    # Check overlaps
    items = sorted(timeline.items(), key=lambda kv: kv[1]["start"])
    for (a, ia), (b, ib) in zip(items, items[1:]):
        if ib["start"] < ia["end"] - 1e-6:
            raise SystemExit(f"VO overlap: {a} ends {ia['end']} > {b} starts {ib['start']}")

    # Compose the 24 kHz narration bed
    total = int(round(DURATION * SR))
    bed = np.zeros(total, dtype=np.float32)
    for cid, c in chunks_out.items():
        i0 = int(round(c["start"] * SR))
        a = c["audio"]
        if i0 + len(a) > total:
            raise SystemExit(f"{cid} exceeds film duration")
        bed[i0:i0 + len(a)] += a
    tmp24 = NAR_DIR / "_narration_24k_mono.wav"
    sf.write(tmp24, bed, SR, subtype="PCM_24")

    # Resample to 48 kHz and shape the voice for weight and forward pressure:
    # chest/low-mid lift, mud cut, presence and air lift, two-stage compression
    # (a leveling stage followed by a fast peak stage), then per-line level trims.
    nar48 = NAR_DIR / "narration.wav"
    af = (
        "aresample=48000:resampler=soxr:precision=28,"
        "highpass=f=62,"
        "equalizer=f=105:t=q:w=0.85:g=2.2,"
        "equalizer=f=260:t=q:w=1.0:g=-0.8,"
        "equalizer=f=1250:t=q:w=1.1:g=0.8,"
        "equalizer=f=3100:t=q:w=1.1:g=2.0,"
        "equalizer=f=6800:t=q:w=1.2:g=0.8,"
        "acompressor=threshold=-22dB:ratio=2.2:attack=8:release=160:makeup=2dB,"
        "acompressor=threshold=-12dB:ratio=4:attack=2:release=70:makeup=1dB,"
        "alimiter=limit=0.92:attack=2:release=30:level=disabled,"
        "pan=stereo|c0=c0|c1=c0"
    )
    cmd = [str(FFMPEG), "-y", "-loglevel", "error", "-i", str(tmp24), "-af", af, "-ar", "48000", "-c:a", "pcm_s24le", str(nar48)]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        # fall back to the default resampler if this FFmpeg build has no soxr
        cmd[cmd.index(af)] = af.replace("aresample=48000:resampler=soxr:precision=28", "aresample=48000")
        subprocess.run(cmd, check=True, capture_output=True, text=True)
    tmp24.unlink(missing_ok=True)

    # Expressive per-line level automation on the 48 kHz stem, with 30 ms ramps, then a
    # single peak normalisation so the stem keeps headroom for the mix.
    nar, nsr = sf.read(str(nar48), dtype="float64")
    assert nsr == 48000 and len(nar) == int(round(DURATION * 48000)), "unexpected narration stem shape"
    n48 = len(nar)
    gcurve = np.ones(n48, dtype=np.float64)
    for cid, c in chunks_out.items():
        gain = 10.0 ** (c["gain_db"] / 20.0)
        if abs(gain - 1.0) < 1e-9:
            continue
        i0 = max(0, int(round(c["start"] * 48000)))
        i1 = min(n48, int(round(c["end"] * 48000)))
        if i1 <= i0:
            continue
        n = i1 - i0
        w = np.ones(n, dtype=np.float64)
        ramp = min(n // 2, int(0.030 * 48000))
        if ramp > 0:
            rise = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, ramp))
            w[:ramp] = rise
            w[-ramp:] = rise[::-1]
        gcurve[i0:i1] = 1.0 + (gain - 1.0) * w
    nar *= gcurve[:, None]
    stem_peak = float(np.max(np.abs(nar))) or 1.0
    stem_gain = 0.86 / stem_peak
    nar *= stem_gain
    sf.write(str(nar48), nar.astype(np.float32), 48000, subtype="PCM_24")
    stem_db = round(20 * np.log10(stem_gain), 2)
    print(f"narration stem: pre-normalise peak {20 * np.log10(stem_peak):.2f} dBFS -> normalised to {stem_db:.2f} dBFS; "
          f"per-line gain trims {min(v['gain_db'] for v in timeline.values()):+.1f} to {max(v['gain_db'] for v in timeline.values()):+.1f} dB")
    torch.random.set_rng_state(global_rng_state)

    # Build subtitle cues from the real VO timings (one cue per chunk).
    # The split around the pre-SAFE silence is pinned relative to the generated marks:
    # the first half leaves the screen when the hard silence starts (+0.004 s), and
    # "SAFE position." appears 16 ms before the word (never during the silence).
    cue_start_override = {"s5c2b": round(timeline["s5c2b"]["start"] - 0.016, 3)}
    cue_end_override = {"s5c2a": round(timeline["s5c2a"]["end"] + 0.004, 3)}
    cues = []
    for ch in CHUNKS:
        cid = ch["id"]
        lines = display_to_lines(ch["display"])
        st = cue_start_override.get(cid, timeline[cid]["start"] - 0.04)
        en = cue_end_override.get(cid, timeline[cid]["end"] + 0.14)
        cues.append({"id": cid, "start": round(st, 3), "end": round(en, 3),
                     "lines": lines, "text": " ".join(x.strip() for x in lines)})
    # Clamp cue ends so they never collide with the following cue
    for i, cue in enumerate(cues):
        if i + 1 < len(cues):
            cue["end"] = min(cue["end"], round(cues[i + 1]["start"] - 0.06, 3))
        cue["end"] = min(cue["end"], DURATION)
    for cue in cues:
        if len(cue["lines"]) > 2:
            raise SystemExit(f"cue {cue['id']} has more than 2 lines")
        for line in cue["lines"]:
            if len(line) > 40:
                raise SystemExit(f"cue {cue['id']} line too long ({len(line)}): {line}")

    marks = {
        "titleReveal": 1.20,
        "safeSilenceStart": round(timeline["s5c2a"]["end"], 3),
        "safeWord": round(timeline["s5c2b"]["start"], 3),
        "safeSilence": round(timeline["s5c2b"]["start"] - timeline["s5c2a"]["end"], 3),
        "impact": round(timeline["s6c"]["start"] + 0.10, 3),
        "finalTitle": 111.00,
        "fadeOutStart": 114.25,
        "fadeOutEnd": 115.0,
    }
    timing = {
        "fps": FPS, "duration": DURATION, "width": 1080, "height": 1920,
        "scenes": SCENES, "chunks": timeline, "cues": cues, "marks": marks,
        "voice": {"model": "Kyutai Pocket TTS 4.0.1 (English)", "model_card": "https://huggingface.co/kyutai/pocket-tts",
                  "voice": VOICE, "voice_source": "hf://kyutai/pocket-tts/embeddings_v3/marius.safetensors (built-in pocket-tts voice, model weights CC BY 4.0)",
                  "temperature": TEMPERATURE,
                  "seed_policy": "deterministic per-line torch seed (default 1; overrides in SEEDS)",
                  "seeds": {k: v["seed"] for k, v in timeline.items()},
                  "delivery": {k: {"gain_db": v["gain_db"]} for k, v in timeline.items()},
                  "chain": "24 kHz mono; 48 kHz (soxr); HP 62 Hz; chest +2.2 dB @105 Hz; -0.8 dB @260 Hz; +0.8 dB @1.25 kHz; +2.0 dB @3.1 kHz; +0.8 dB @6.8 kHz; 2-stage compression (-22 dB 2.2:1, -12 dB 4:1); limiter; per-line gain trim; stem peak normalised (stem_gain_db)",
                  "stem_gain_db": stem_db,
                  "sample_rate": 48000},
    }
    (NAR_DIR / "narration_timing.json").write_text(json.dumps(timing, indent=2))
    (SRC_GEN / "timing.json").write_text(json.dumps(timing, indent=2))
    (SUB_DIR / "captions.json").write_text(json.dumps({"fps": FPS, "duration": DURATION, "cues": cues}, indent=2))

    # SRT
    srt_lines = []
    for i, cue in enumerate(cues, 1):
        srt_lines.append(str(i))
        srt_lines.append(f"{srt_time(cue['start'])} --> {srt_time(cue['end'])}")
        srt_lines.extend(cue["lines"])
        srt_lines.append("")
    (SUB_DIR / "goldsboro-1961.srt").write_text("\n".join(srt_lines))

    # Human-readable script
    script = ["THE NUCLEAR BOMB AMERICA ALMOST DROPPED ON ITSELF — narration script",
              f"Voice: Kyutai Pocket TTS 4.0.1, voice {VOICE} (built-in pocket-tts voice, English); deterministic per-line seeds; expressive per-line gain trims (see DELIVERY and SEEDS in code/python/make_vo.py)",
              f"Total film duration: {DURATION:.1f}s | speech: {sum(v['duration'] for v in timeline.values()):.2f}s", ""]
    for s in SCENES:
        script.append(f"[{s['start']:05.1f}–{s['end']:05.1f}] {s['title']}")
        for ch in CHUNKS:
            if ch["scene"] == s["id"]:
                t = timeline[ch["id"]]
                script.append(f"  {t['start']:06.2f}–{t['end']:06.2f}  {' '.join(display_to_lines(ch['display']))}")
        script.append("")
    (NAR_DIR / "narration_script.txt").write_text("\n".join(script))

    print(f"== VO schedule ({VOICE}, Pocket TTS, expressive per-line profile) ==")
    for cid, t in timeline.items():
        print(f"{cid:6s} {t['start']:6.2f} -> {t['end']:6.2f}  ({t['duration']:.2f}s)")
    print("speech total", round(sum(v["duration"] for v in timeline.values()), 2), "s")
    print("safe silence", marks["safeSilence"], "s; SAFE at", marks["safeWord"])
    print("cues", len(cues), "first", cues[0]["start"], "last end", cues[-1]["end"])
    # keep the exports/ and Remotion public copies of the SRT in sync
    for extra in (DOC / "exports" / "goldsboro-1961.srt",
                  DOC / "code" / "remotion" / "public" / "subtitles" / "goldsboro-1961.srt"):
        extra.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(SUB_DIR / "goldsboro-1961.srt", extra)


if __name__ == "__main__":
    main()
