# code/ffmpeg/ — final assembly

`encode_final.sh` muxes the picture-only Remotion render with the mastered audio and writes the delivery MP4 to the **workspace root** (outside `GOLDSBORO_DOCUMENTARY/`).

```bash
# from anywhere; FFMPEG/FFPROBE env vars override the binaries
code/ffmpeg/encode_final.sh \
  <workspace>/.work/goldsboro/render/picture.mp4 \
  audio/final_mix.wav \
  <workspace>/goldsboro-1961.mp4
```

- **Video:** stream copy (no second generation) of the Remotion render: H.264 High, yuv420p, 1080×1920, 30 fps, bt709.
- **Audio:** encoded once to AAC-LC 192 kb/s, 48 kHz stereo, from the 24-bit WAV master.
- **Duration:** pinned to 115.0 s (`-t`).
- **Container:** MP4 with `+faststart` (moov before mdat) and descriptive metadata.
- The summary at the end uses `ffprobe` if installed, otherwise `ffmpeg -hide_banner -i`.

The delivered file `<workspace>/goldsboro-1961.mp4` was produced with this script using FFmpeg 7.0.2 static (`FFMPEG=<workspace>/.work/bin/ffmpeg`); see `../../exports/EXPORT_NOTES.md` and `../../exports/qc_report.txt` for measured results.
