#!/usr/bin/env bash
# Full short: 58 s at 30 fps (chunked), voice + sound design, ../never-sleep.mp4 (1080x1920).
#   ./video.sh              # everything
#   ./video.sh --keep       # reuse already-rendered frames
#   ./video.sh --from 24    # from that second
set -euo pipefail
cd "$(dirname "$0")"
ROOT="../.."
SYS="$ROOT/.work/sysroot"
export LD_LIBRARY_PATH="$SYS/usr/lib/x86_64-linux-gnu:$SYS/lib/x86_64-linux-gnu:$SYS/usr/lib"
export PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1
FF="$ROOT/.work/bin/ffmpeg"
FPS=30
DUR=60
FRAMES="$ROOT/.work/frames-sleep"
LOG="$ROOT/.work/frames-sleep.log"

FROM=0
if [ "${1:-}" = "--from" ]; then FROM="$2"; fi
if [ "${1:-}" != "--keep" ] && [ "${1:-}" != "--from" ]; then rm -rf "$FRAMES"; fi
mkdir -p "$FRAMES"

# --- voice + sound design ---
"$ROOT/kit/.venv/bin/python" tts.py "${VOICE:-am_michael}" "${SPEED:-1.26}" "${TTS_LANG:-en-us}" > /dev/null
"$ROOT/kit/.venv/bin/python" audio.py > /dev/null

# --- frames: 10 s chunks, one browser at a time (SwiftShader on 2 cores) ---
P=${JOBS:-1}
: > "$ROOT/.work/chunks-sleep.txt"
FROMI=${FROM%.*}
for s in $(seq "$FROMI" 10 $((DUR - 1))); do
  e=$((s + 10)); [ "$e" -gt "$DUR" ] && e=$DUR
  echo "$s $e" >> "$ROOT/.work/chunks-sleep.txt"
done
: > "$LOG"
echo "rendering $(wc -l < "$ROOT/.work/chunks-sleep.txt") chunks, $P in parallel"
cat "$ROOT/.work/chunks-sleep.txt" | xargs -P "$P" -n 2 bash -c \
  "node render.mjs frames \"\$0\" \"\$1\" $FPS $FRAMES >> $LOG 2>&1"
echo "frames: $(ls "$FRAMES" | wc -l)"

# --- mix: voice over the sound design ---
"$FF" -y -loglevel error -i audio/vo.wav -i audio/mix.wav -filter_complex \
  "[0:a]volume=1.0,highpass=f=85[v];[1:a]volume=0.5[bed];[v][bed]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0,aformat=channel_layouts=stereo,alimiter=limit=0.95,loudnorm=I=-16:TP=-1.5:LRA=11[a]" \
  -map "[a]" -ar 48000 audio/final.wav

# --- encode ---
"$FF" -y -loglevel error -framerate $FPS -i "$FRAMES/f_%05d.jpg" -i audio/final.wav \
  -vf "scale=1080:1920:flags=lanczos,format=yuv420p" \
  -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p -g 48 \
  -c:a aac -b:a 192k -shortest -movflags +faststart \
  "$ROOT/never-sleep.mp4"

ls -lh "$ROOT/never-sleep.mp4"
"$FF" -hide_banner -i "$ROOT/never-sleep.mp4" 2>&1 | grep -E "Duration|Stream" || true
echo VIDEO_OK
