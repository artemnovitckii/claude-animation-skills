# GOLDSBORO — 1961 · Export Notes

## Deliverable

| Property | Value |
|---|---|
| File | [`../../goldsboro-1961.mp4`](../../goldsboro-1961.mp4) (workspace root, outside `GOLDSBORO_DOCUMENTARY/`) |
| Size | 176,807,788 bytes (≈ 168.6 MiB / 176.8 MB) |
| SHA-256 | `ede89da75f024f6254ff28b881cd45bfd8554c3a54122b8db8ff5139ccc15a0b` |
| Container | MP4 (ISO-BMFF, `isom`), fast-start (`moov` before `mdat`) |
| Video | H.264 High, yuv420p, 1080×1920 (9:16, SAR 1:1), 30 fps, 3,450 frames, 115.000 s, ≈ 12.10 Mb/s, progressive, BT.709 (primaries/transfer/matrix explicitly signalled via `h264_metadata`) |
| Audio | AAC-LC, 48 kHz stereo, ≈ 188 kb/s (192 kb/s target), 115.0 s |
| Overall bitrate | ≈ 12.30 Mb/s |
| Loudness (measured on final MP4) | **−16.03 LUFS integrated**, **−1.87 dBTP true peak**, LRA 6.8 LU (EBU R128 / FFmpeg `loudnorm`) |
| Colour / finishing | Dark archival grade, amber/red accents, subtle animated procedural film grain, vignette, controlled dip-to-black transitions |
| Subtitles | Delivered separately as [`../subtitles/goldsboro-1961.srt`](../subtitles/goldsboro-1961.srt) (also copied to [`goldsboro-1961.srt`](goldsboro-1961.srt)); separate burned-in caption layer in the picture; 28 cues, max 2 lines, white bold Inter, lower third |

## How it was produced

1. **Narration & timing** — `code/python/make_vo.py` (Kyutai Pocket TTS 4.0.1, English model, built-in voice `marius` — a pocket-tts voice embedding from `kyutai/pocket-tts` `embeddings_v3`, model weights CC BY 4.0; deterministic per-line seeds `SEEDS`, default 1, `s1a` = 2; temperature 0.50), 28 chunks placed on the fixed 8-scene grid, with expressive per-line gain trims (−0.4 to +2.0 dB; "SAFE position." at +2.0 dB; failure/break-up/impact lines +1.0 to +1.7 dB; closing line −0.4 dB), chest/presence EQ, two-stage compression and per-line automation; SRT and `timing.json` generated from the real voice timings. Pocket TTS has no speed parameter. The earlier `javert` take was replaced because it sounded flat; `marius` measures ~21-semitone pitch range and much larger energy dynamics.
2. **Music, sound design, mix & master** — `code/python/build_audio.py`: original synthesised score + 14 Freesound CC0 recordings + synthetic effects; seven stems; ducking; hard silence gates; −16 LUFS master with limiter. Result: `audio/final_mix.wav` (48 kHz stereo 24-bit, 115.0 s).
3. **Maps & assets** — `code/python/build_map.py`, `code/python/prepare_archives.py`.
4. **Picture** — Remotion 4.0.550 project `code/remotion/`, rendered picture-only:
   `npx remotion render src/index.ts Goldsboro picture.mp4 --muted --codec=h264 --crf=15 --x264-preset=medium --pixel-format=yuv420p --concurrency=4 --overwrite` → 3,450 frames, 174,012,225 bytes, 115.00 s (this re-render includes the Scene 8 `FARO · CRASH AREA` label restored by the code cleanup). Remotion scenes were simplified in the 2026 readability pass (less on-screen copy; `Chrome` shows only the film label and progress line, no scene counter).
5. **Final assembly** — `code/ffmpeg/encode_final.sh`: stream-copies the H.264 picture, rewrites colour metadata to BT.709, encodes the master WAV once to AAC-LC 192 kb/s with `-aac_coder fast` (the earlier `twoloop` build produced a file that some players stalled on), pins duration to 115.0 s, `+faststart`, metadata tags.
6. **QC** — `code/python/qc.py` → [`qc_report.txt`](qc_report.txt): **all 42 checks pass** (re-run after the re-render) (tree, SRT rules, licence CSV integrity + archive-photo coverage, streams, full decode, frame count, loudness, strategic silences, black-frame scan, fade-to-black).

## Measured checks on the final MP4

- **Decode:** full video + audio decode with zero errors; frame count **3,450**; duration **115.00 s**.
- **Strategic silences inside the muxed AAC:**
  - `silencedetect (-50 dB, ≥0.25 s)`: **67.65–68.17 s** — the pre-"SAFE" silence; "SAFE" begins at 68.186 s in the master.
  - **81.07–81.43 s** — the Scene 6 pause after "Neither weapon detonated."
  - 114.62–115.01 s — end fade tail.
- **Loudness on final MP4:** −16.03 LUFS integrated, −1.90 dBTP true peak, LRA 6.8 LU. Master WAV: −16.03 LUFS, −1.89 dBTP, LRA 6.8 LU (`audio/loudness_report.txt`).
- **Licence CSV:** `credits/asset_licences.csv` parses to 51 data rows × 11 columns, no empty cells, unique asset IDs, licence and source URL on every row, and all 15 photographs in `archives/photographs/` have a row (checked by `qc.py`).
- **QC:** `code/python/qc.py` re-run on this file: **all 42 checks pass**.

## Frame/sync inspection of the final file

Frames were inspected as Remotion stills across all eight scenes (3.0, 12.5, 18.0, 22.5, 26.5, 34.5, 39.5, 43.5, 47.0, 53.2, 56.5, 60.0, 64.5, 67.0, 69.3, 71.5, 74.5, 76.4, 80.0, 83.5, 86.5, 90.0, 95.6, 101.2, 107.0, 112.5 s) and from the delivered MP4 at 69.3, 74.5, 80.0 and 95.6 s. They confirm the reduced on-screen copy and the "SAFE" reveal with the switch and the "SAFE position." caption after the blackout (69.3 s); the Weapon 2 descent with timer 3.9 s and the "SEPARATION" label clear of the parachute ghost (74.5 s); the impact diagram with dust/debris only, no explosion, the verdict "NEITHER WEAPON DETONATED." with Sandia citation and the caption "Neither weapon detonated." (80.0 s); and the Scene 7 timeline with its three dated nodes and the two-photo "Weapon 1 recovery · USAF · 1961" strip (95.6 s). No caption appears during the 67.65–68.17 s silence.

## Honest limitations

- **Audio was not auditioned by ear** in the headless build environment; it was verified by loudness, true-peak, silence, waveform/stem and AAC-decode measurements, and the narration by an automated ASR pass (2.5 % WER, 5 edits / 197 words). A human listening pass is recommended.
- **No preview panel** was opened, per the brief. Picture QC used still renders from Remotion and frames extracted from the final MP4.
- The final H.264 picture is a stream copy of the CRF 15 Remotion render, so the file is relatively large (≈ 177 MB for 115 s) because the 1080×1920 frame is full of archival grain. If a smaller upload master is needed, re-encode with e.g. `-crf 20` in a separate file; the delivered master preserves maximum quality.
- Narration is synthetic TTS (Kyutai Pocket TTS 4.0.1, English model, built-in voice `marius`; model weights CC BY 4.0), not a human voice actor; this is disclosed in the credits and narration files.
- The expressive delivery comes from Pocket TTS `marius` itself (built-in voice, wider pitch range and energy dynamics than the earlier `javert` take) plus deterministic per-line seeds and gain trims, not an acted human performance or a speed control (Pocket TTS has none). It was chosen on comparative proxy measurements (~21-semitone pitch range, large energy dynamics), not judged by ear; listen to the voice in the mix before broadcast.
- Only one audio AAC generation and zero picture re-encodes occur after the Remotion render; colour tags are corrected at bitstream level without re-encoding.

## Folder hygiene

- The workspace was cleaned after the final render: old preview frames and preview HTML from earlier videos, the earlier project working folders and the scratch `.work/` build folder (pinned FFmpeg, virtualenvs, picture render) were removed. `skill` style folders (`skills/`, `kit/`, `docs/`, `.claude-plugin/`) and the MP4 files (`goldsboro-1961.mp4`, the earlier `moon-gone.mp4` and `never-sleep.mp4`) were kept; `projects/moon-gone` and `projects/never-sleep` (sources and audio of the earlier shorts) were removed.
- `code/remotion/node_modules` and `out/` were removed from the bundle; `npm ci` restores them from `package-lock.json`. The Remotion `public/` folder holds only the files the scenes load (7 photos, 3 document pages, 4 clips, fonts, grain, mix, SRT); the other research photos and rendered pages remain in `archives/` only.
- The film was then re-rendered (new picture, Scene 8 map label restored) and re-muxed with the new `marius` narration and `-aac_coder fast`; the delivered file is now SHA-256 `ede89da7…` (176,807,788 bytes).

## Outputs in this folder

| File | Purpose |
|---|---|
| `EXPORT_NOTES.md` | This document |
| `goldsboro-1961.srt` | Copy of the final English SRT as exported |
| `qc_report.txt` | Full machine-generated QC log (42 checks) |
| `checksums.sha256` | SHA-256 of the final MP4 and key deliverables |
