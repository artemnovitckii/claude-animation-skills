#!/usr/bin/env bash
# GOLDSBORO — 1961 · final assembly
# ---------------------------------------------------------------------------
# Muxes the picture-only Remotion render (H.264 High, 1080x1920, 30 fps)
# with the mastered 48 kHz stereo mix (audio/final_mix.wav) into the final
# delivery file: MP4, H.264 + AAC-LC 48 kHz, fast-start.
#
# Usage:
#   code/ffmpeg/encode_final.sh [picture.mp4] [final_mix.wav] [output.mp4]
#
# Defaults:
#   picture = <workspace>/.work/goldsboro/render/picture.mp4
#   audio   = <bundle>/audio/final_mix.wav
#   output  = <workspace>/goldsboro-1961.mp4   (workspace root, OUTSIDE the bundle)
#
# Picture render command (run in code/remotion, after `npm install`):
#   npx remotion render src/index.ts Goldsboro <picture.mp4> \
#     --muted --codec=h264 --crf=15 --x264-preset=medium --pixel-format=yuv420p \
#     --concurrency=4 --overwrite
# ---------------------------------------------------------------------------
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUNDLE="$(cd "$HERE/../.." && pwd)"
WORKSPACE="$(cd "$BUNDLE/.." && pwd)"

FFMPEG="${FFMPEG:-ffmpeg}"
FFPROBE="${FFPROBE:-ffprobe}"

PICTURE="${1:-$WORKSPACE/.work/goldsboro/render/picture.mp4}"
AUDIO="${2:-$BUNDLE/audio/final_mix.wav}"
OUT="${3:-$WORKSPACE/goldsboro-1961.mp4}"

DURATION=115.0

for f in "$PICTURE" "$AUDIO"; do
  if [ ! -f "$f" ]; then echo "Missing input: $f" >&2; exit 1; fi
done

echo "→ picture : $PICTURE"
echo "→ audio   : $AUDIO"
echo "→ output  : $OUT"

# Video is stream-copied from the Remotion render (already H.264 High/yuv420p/30 fps).
# The h264_metadata bitstream filter rewrites the SPS colour description to explicit
# BT.709 primaries/transfer/matrix without re-encoding (Remotion leaves primaries unknown).
# Audio is encoded once to AAC-LC 192 kb/s at 48 kHz stereo.
# -t guarantees the 115.0 s duration even if the picture or audio pad slightly.
"$FFMPEG" -y -hide_banner -loglevel warning -stats \
  -i "$PICTURE" -i "$AUDIO" \
  -map 0:v:0 -map 1:a:0 \
  -c:v copy \
  -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 \
  -c:a aac -b:a 192k -aac_coder fast -ar 48000 -ac 2 \
  -t "$DURATION" \
  -movflags +faststart \
  -metadata title="THE NUCLEAR BOMB AMERICA ALMOST DROPPED ON ITSELF — Goldsboro, 1961" \
  -metadata artist="Freebuff documentary production" \
  -metadata comment="Code-built historical documentary. Sources: NARA, Library of Congress, Sandia SCDR 81-61 / SCDR 101-61 (declassified), National Security Archive." \
  "$OUT"

echo
echo "— container / stream check —"
if command -v "$FFPROBE" >/dev/null 2>&1; then
  "$FFPROBE" -v error -select_streams v:0 \
    -show_entries stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_frames,color_space,color_primaries,color_transfer,duration \
    -of default=noprint_wrappers=1 "$OUT"
  "$FFPROBE" -v error -select_streams a:0 \
    -show_entries stream=codec_name,profile,sample_rate,channels,channel_layout,bit_rate,duration \
    -of default=noprint_wrappers=1 "$OUT"
  "$FFPROBE" -v error -show_entries format=format_name,duration,size,bit_rate -of default=noprint_wrappers=1 "$OUT"
else
  "$FFMPEG" -hide_banner -i "$OUT" 2>&1 | grep -E "Duration|Stream #|major_brand" || true
  ls -lh "$OUT"
fi
echo "✓ written: $OUT"
