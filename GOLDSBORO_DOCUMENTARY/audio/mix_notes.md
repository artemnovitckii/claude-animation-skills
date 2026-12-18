# GOLDSBORO — 1961 · Sound Design and Mix Notes

All audio is 48 kHz stereo. The master is **115.0 s, 24-bit WAV** at `audio/final_mix.wav` (a copy sits in `code/remotion/public/audio/final_mix.wav` for the editable Remotion project). The delivered MP4 encodes this mix to AAC-LC 192 kb/s.

## 1. Layers (seven separate stems)

| # | Layer | Stem file | Source / content |
|---|---|---|---|
| 1 | Narration | `audio/narration/narration.wav` | Kyutai Pocket TTS 4.0.1 (English model, built-in voice `marius` from `kyutai/pocket-tts` `embeddings_v3`; model weights CC BY 4.0), deterministic per-line sampling seeds (`SEEDS`; `s1a` = 2), temperature 0.50, gain trims −0.4 to +2.0 dB; 28 chunks placed on the scene grid; chest/presence EQ, two-stage compression, per-line level automation, stem peak −1.31 dBFS (after per-line automation the raw stem peak is normalised down to 0.86); dominant over all beds |
| 2 | Original score | `audio/music/original_score.wav` | Original composition synthesised in numpy (`code/python/build_audio.py`): D-minor drones, evolving pads, rising tension clusters, low brass-like swells, sub pulse/heartbeat, piano motifs, rolled D-minor chord on "SAFE", reflective piano theme and final chord at the title. Convolution reverb with a synthetic impulse response |
| 3 | Aircraft ambience | `audio/ambience/aircraft.wav` | Freesound CC0 jet engine, flybys and sub rumble (see credits) + envelopes |
| 4 | Wind and environment | `audio/ambience/wind_environment.wav` | Freesound CC0 rolling wind, gusts, strong wind + synthesised room tone for the investigation/ending scenes |
| 5 | Radio static | `audio/sound_effects/radio_static.wav` | Freesound CC0 AM static and tuning sweeps (mission, failure, transitions) |
| 6 | Mechanical | `audio/sound_effects/mechanical.wav` | Freesound CC0 paper handling and typewriter clicks + synthesised structural creaks and debris crunches; relay ticks timed to each safety-sequence card in Scene 5; paper turns on each document transition in Scenes 5 and 7; small title tick at 111.0 s |
| 7 | Transitions and impacts | `audio/sound_effects/transitions_impacts.wav` | Synthesised booms, risers, whooshes, debris + Freesound CC0 deep impact and riser-slam; main hits at 42.0 s (break-up), 45.0 s (bomber breaks apart), 68.19 s (SAFE reveal), 76.06 s (Weapon 2 ground impact — a dull thud and debris, no explosion), 111.0 s (title) |

**Expressive delivery (2026 voice change, second pass).** The narration voice is the built-in Pocket TTS voice `marius` (replacing the earlier `javert` take, which sounded flat and monotonous): in comparative proxy measurements over the same line `marius` is brighter (~105 Hz median pitch) with a much wider pitch range (~21 semitones vs ~8–13 for `javert`) and much larger energy dynamics. Pocket TTS has no speed parameter, so the tempo of each line is whatever the seeded take produces; emphasis comes from the voice's own prosody, deterministic per-line seeds (`SEEDS` in `make_vo.py`; default 1, `s1a` = 2) and per-line gain trims: the failure, break-up and impact lines are trimmed up (+1.0 to +1.7 dB), `SAFE position.` gets the largest trim (+2.0 dB), `Neither weapon detonated.` is +1.3 dB and the closing reflection is held back (−0.4 dB); mission and investigation lines sit between −0.4 and +0.4 dB. The voice chain is high-pass 62 Hz, chest +2.2 dB at 105 Hz, −0.8 dB at 260 Hz, +0.8 dB at 1.25 kHz, +2.0 dB at 3.1 kHz, +0.8 dB at 6.8 kHz, a leveling compressor (−22 dB, 2.2:1), a fast pressure compressor (−12 dB, 4:1) and a limiter. An automated ASR pass (`faster-whisper` base.en) on the 28 lines measured 3.7 % WER (7 edits / 191 words; mostly number-format and hyphenation differences).

Stems are pre-duck. The mix script applies ducking and silence gates before summing (`code/python/build_audio.py`).

## 2. Ducking

An envelope follows every narration chunk with 140 ms pre-attack and 360 ms release. Reductions while narration is active:

- music: 55 % (gain 0.45, about −6.9 dB) — the score sits roughly 14 dB or more below the voice at all times;
- aircraft: 40 % reduction;
- wind: 38 %;
- radio: 35 %;
- mechanical: 20 %;
- transitions/impacts: 8 %.

After ducking the narration remains the clear, dominant element; music is always well below it.

## 3. Strategic silences

| Moment | Window (s) | Measured max RMS in final mix |
|---|---|---|
| Before the word "SAFE" (Scene 5) | 67.66 – 68.15 (hard gate 67.66–68.15; "SAFE" begins at 68.186) | **−179.2 dBFS** (digital silence) |
| After "Neither weapon detonated." (Scene 6) | 81.07 – 81.42 | **−63.1 dBFS** (near-silence, 2 % residual tail) |

The pre-"SAFE" tension riser cuts to silence at 67.64 s; the music drops back from 55 s to a low pulse, then returns with the rolled piano chord and soft low hit at 68.19 s. The Scene 6 impact (76.06 s) is followed by wind decay, then the silence after the final word; a soft swell leads into Scene 7 at 81.35 s.

## 4. Master chain and loudness

1. Sum of gated/ducked stems (premix checked: sample peak below 0.995, no clipping).
2. Fade-in 0.22 s; fade-out 114.25–115.0 s (cosine-squared, on the full mix).
3. Gain iteration + FFmpeg `alimiter` (limit 0.80, attack 5 ms, release 80 ms, level disabled) to hit the online target.

Final measured values (`audio/loudness_report.json`, EBU R128 via FFmpeg `loudnorm`):

- **Integrated loudness: −16.01 LUFS** (target −16.0 LUFS, online video)
- **True peak: −1.74 dBTP** (ceiling −1.5 dBTP)
- **Loudness range: 5.9 LU**
- Sample peak: −1.94 dBFS; format 48 kHz stereo 24-bit, 115.0 s

Narration stem: sample peak −1.31 dBFS (0.86 linear); see `narration_timing.json` (`voice.stem_gain_db`) for the normalisation gain applied by `make_vo.py`. Music stem pre-duck: active RMS about −29 dBFS.

## 5. Rebuilding

`code/python/build_audio.py` regenerates the score, all six non-VO stems, the gated/ducked mix, the master and the loudness report. It reads exact narration timings from `audio/narration/narration_timing.json` — including the SAFE reveal chord, the riser cut, the Scene 6 impact hits and the Scene 7 swell, which all follow the timing marks — and expects the 14 Freesound CC0 MP3s in `audio/sound_effects/sources/` and an FFmpeg binary with `alimiter` and `loudnorm` (set via `FFMPEG` at the top of the script). In the production VM run it with `.work/venv/bin/python`.

## 6. Verification note

The production environment is a headless cloud VM without audio playback. The mix was therefore verified **analytically**: loudness and true-peak measurement, per-block RMS analysis of the silence windows, stem peak/RMS checks, waveform-level checks, and an automated ASR pass on the 28 narration lines (2.5 % WER with `faster-whisper` base.en; three minor formatting/contraction differences over 197 words). Voice expressiveness was compared by proxy metrics (median pitch, pitch range, energy dynamics) and a US-accent classifier during selection, not by listening. It was **not auditioned by ear** in this environment. A human listening pass on the delivered MP4 is recommended before broadcast.
