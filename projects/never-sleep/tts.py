# Free voiceover (Kokoro). Reads script.json ([{t, text, voice?, speed?, pitch?}]) and writes
# audio/vo.wav laid on the timeline, plus audio/vo_lines.json with the real durations.
import json, os, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KIT = os.path.join(ROOT, "kit")
DUR = float(os.environ.get("TTS_DUR", 58))
SR = 24000

voice = sys.argv[1] if len(sys.argv) > 1 else "am_michael"
speed = float(sys.argv[2]) if len(sys.argv) > 2 else 1.02
lang = sys.argv[3] if len(sys.argv) > 3 else "en-us"

here = os.path.dirname(os.path.abspath(__file__))
os.chdir(here)
os.makedirs("audio", exist_ok=True)

k = Kokoro(os.path.join(KIT, "models/kokoro-v1.0.onnx"), os.path.join(KIT, "models/voices-v1.0.bin"))
lines = json.load(open("script.json"))

buf = np.zeros(int(DUR * SR) + SR * 2, dtype=np.float32)
meta = []
for i, item in enumerate(lines):
    v = item.get("voice", voice)
    sp = float(item.get("speed", speed))
    pitch = float(item.get("pitch", 1.0))
    samples, sr = k.create(item["text"], voice=v, speed=sp, lang=lang)
    samples = np.asarray(samples, dtype=np.float32).reshape(-1)
    if sr != SR:
        idx = np.linspace(0, len(samples) - 1, int(len(samples) * SR / sr))
        samples = np.interp(idx, np.arange(len(samples)), samples).astype(np.float32)
    if abs(pitch - 1.0) > 0.001:
        idx = np.linspace(0, len(samples) - 1, max(2, int(len(samples) / pitch)))
        samples = np.interp(idx, np.arange(len(samples)), samples).astype(np.float32)
    a = np.abs(samples)
    nz = np.where(a > 0.008)[0]
    if len(nz):
        samples = samples[max(0, nz[0] - int(0.02 * SR)): nz[-1] + int(0.04 * SR)]
    start = int(item["t"] * SR)
    end = min(len(buf), start + len(samples))
    buf[start:end] += samples[: end - start]
    meta.append({"i": i, "t": item["t"], "dur": round(len(samples) / SR, 2), "end": round(item["t"] + len(samples) / SR, 2), "text": item["text"], "voice": v})
    print(f"{item['t']:>6.2f}s  {len(samples)/SR:5.2f}s  end {item['t'] + len(samples)/SR:5.2f}  {item['text']}")

sf.write("audio/vo.wav", buf[: int(DUR * SR)], SR)
json.dump(meta, open("audio/vo_lines.json", "w"), ensure_ascii=False, indent=1)
print("wrote audio/vo.wav", DUR, "s")
