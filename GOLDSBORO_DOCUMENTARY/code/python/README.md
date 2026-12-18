# code/python/ — reproducible production pipeline

All scripts are plain Python 3.12. They resolve the bundle (`GOLDSBORO_DOCUMENTARY/`) and its parent workspace from `__file__`. Working intermediates go to `<workspace>/.work/` so the deliverable tree stays clean.

| Script | Purpose | Inputs | Outputs |
|---|---|---|---|
| `build_map.py` | Project us-atlas TopoJSON to schematic SVG paths, viewboxes, landmarks and the illustrative alert route | us-atlas states/counties (`.work/goldsboro/raw/maps`, falling back to `archives/maps/us-atlas_*.json`) | `archives/maps/goldsboro_map_paths.json`, `north_carolina_schematic.svg`; `code/remotion/src/generated/maps.json` |
| `make_vo.py` | Split the narration into 28 chunks, synthesise each with Kyutai Pocket TTS 4.0.1 (`marius` built-in voice, English model; deterministic per-line seeds from `SEEDS`; gain trims −0.4 to +2.0 dB from `DELIVERY`), trim, place on the fixed scene grid, build the narration stem (chest/presence EQ, two-stage compression, per-line automation), timings and captions | `pocket-tts==4.0.1` + `torch` (CPU), Pocket TTS English model (built-in voice `marius`) fetched from Hugging Face on first run, FFmpeg | `audio/narration/lines/*.wav`, `audio/narration/narration.wav`, `narration_timing.json`, `narration_script.txt`, `subtitles/captions.json`, `subtitles/goldsboro-1961.srt` (+ copies in `exports/` and `code/remotion/public/subtitles/`), `code/remotion/src/generated/timing.json` |
| `build_audio.py` | Synthesise the original score and effects; prepare the 14 Freesound CC0 sources; build six non-VO stems; duck under narration; impose the two strategic silences; mix, limit, master to −16 LUFS and measure | narration stem + timings, `audio/sound_effects/sources/*.mp3`, FFmpeg | `audio/music/original_score.wav`, `audio/ambience/*.wav`, `audio/sound_effects/*.wav`, `audio/final_mix.wav` (+ public copy), `audio/loudness_report.json/.txt` |
| `prepare_archives.py` | Copy researched originals into `archives/`, copy the files the scenes load into `code/remotion/public/`, generate procedural grain | `.work/goldsboro/raw`, `kit/fonts` | `archives/**`, `code/remotion/public/**` |
| `qc.py` | Final QC on the delivered MP4, SRT, loudness, silences, black frames, frame count and tree | `goldsboro-1961.mp4`, `subtitles/goldsboro-1961.srt` | prints report, writes `exports/qc_report.txt`; exit 0 iff all PASS |

## Typical order

```bash
# In the production VM, make_vo.py ran in a dedicated venv with pocket-tts 4.0.1, torch (CPU),
# numpy and soundfile; build_audio.py only needs numpy and soundfile.
python3 code/python/build_map.py
.work/venv_cb/bin/python code/python/make_vo.py    # downloads/caches the Pocket TTS English model (built-in voice marius)
.work/venv/bin/python code/python/build_audio.py   # expects <workspace>/.work/bin/ffmpeg
python3 code/python/prepare_archives.py
# … render in code/remotion, mux with code/ffmpeg/encode_final.sh …
python3 code/python/qc.py
```

## Dependencies

`numpy`, `soundfile`, `Pillow`, `PyMuPDF` (fitz), `pocket-tts==4.0.1` + `torch` + `soundfile` (only for `make_vo.py`), and an FFmpeg binary supporting `alimiter`, `loudnorm`, `volumedetect`, `blackdetect`. `make_vo.py`, `build_audio.py` and `qc.py` look for FFmpeg in `<workspace>/.work/bin/ffmpeg` (production VM) first, then on `PATH`; `qc.py` also honours an `FFMPEG` env variable. The scratch `.work/` folder is not shipped: without a pinned binary the scripts use FFmpeg from `PATH`; without any FFmpeg, `qc.py` stops with an explicit message before changing its report. An optional `faster-whisper` pass (not required by the pipeline) transcribes the generated lines for an automated intelligibility check (WER).

## Notes

- Exact narration timings are data: `timing.json` and `narration_timing.json`. Scenes 5 and 6 read the delivered marks (`safeSilenceStart`, `safeWord`, `impact`) from `timing.json` via `MARKS`, and `build_audio.py` uses the same marks for the SAFE reveal chord, the riser cut, the Scene 6 impact hits and the Scene 7 swell, so picture and sound follow a regenerated narration together. In `Scene6.tsx` the fall is computed backwards from `impactT = MARKS.impact - 70`.
- Anchors that must stay fixed for the QC windows: `s5c2a` ends at 67.636 s (`end_at`), `s5c2b` starts at 68.186 s, `s6c` starts at 75.959 s (impact 76.059 s) and `s6d` ends at 80.991 s (`end_at`). The S5 cue split is derived from those marks (first half leaves the screen at the start of the silence; "SAFE position." appears 16 ms before the word). If you change these anchors, update the fixed windows in `qc.py` (S5 silence 67.70–68.08 s, S6 silence 81.13–81.37 s) and the black-interval allowances.
- Expressive delivery profile: Pocket TTS has no speed parameter, so emphasis lives in the voice's own prosody, the deterministic sampling seeds (`SEEDS`, default 1, `s1a` = 2 so the hook fits before `s1b` at 5.75 s) and the per-line gain trims (`DELIVERY`). `timing.json` records each line's `seed`, `gain_db` and the full voice metadata/chain under `voice` (the stem normalisation gain is logged as `stem_gain_db`). Reproducibility: Pocket TTS derives each line's sampling seed from the global torch RNG, so `make_vo.py` seeds that RNG once before loading the model; without it a partial re-run gives different takes. The delivered film's narration was generated by the same function with the default sprite (the RNG at startup), so a fresh full run reproduces every line with identical length and timing and only floating-point rounding differences (a stem rebuilt by `build_audio.py` from the fresh run mixes to the same −16.01 LUFS). `s1b` moved from 5.30 s to 5.75 s to fit the slower opening line of the new voice; all QC anchors (SAFE silence, S6 silence) are unchanged.
- The original score is 100 % synthesised in `build_audio.py`; there are no music samples.
- `prepare_archives.py` is a research-phase copy script: it reads the original downloads from `.work/goldsboro/raw` (not shipped). The delivered `archives/` and `code/remotion/public/` are the result of that script plus later edits (for example the corrected Griffiss photo URL in the CSV and the pruned `public/` assets), so re-running it needs those raw downloads.
- `prepare_archives.py` contains historical working filenames from the research phase (e.g. `sandia_scdr_8-81_2021.pdf` → `sandia_scdr_81-61_1961.pdf`); the destination names are the corrected ones. It only copies into `code/remotion/public/` the photos, document pages and clips the scenes load; the rest of the research material stays in `archives/`.
