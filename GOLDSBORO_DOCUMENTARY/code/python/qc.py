#!/usr/bin/env python3
"""Final quality-control check for the Goldsboro documentary delivery.

Pure standard library + FFmpeg. Verifies the delivered MP4 (container, streams,
duration, loudness, strategic silences, unexpected black frames, full decode),
the SRT subtitle file, checksums, and the required folder structure.

Usage:  python3 code/python/qc.py
Output: prints a report and writes exports/qc_report.txt; exit 0 only if all PASS.
"""
from __future__ import annotations

import csv
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DOC = HERE.parents[1]
ROOT = DOC.parent
FINAL = ROOT / "goldsboro-1961.mp4"
SRT = DOC / "subtitles" / "goldsboro-1961.srt"
OUT_TXT = DOC / "exports" / "qc_report.txt"


def find_tool(name: str) -> str:
    env = os.environ.get(name.upper())
    if env and Path(env).exists():
        return env
    cand = ROOT / ".work" / "bin" / name
    if cand.exists():
        return str(cand)
    w = shutil.which(name)
    if w:
        return w
    sys.exit(f"{name} not found: put a static build in <workspace>/.work/bin/{name}, "
             f"or install {name} on PATH, or point the {name.upper()} env variable at it")


FFMPEG = find_tool("ffmpeg")


def run(cmd: list[str], timeout: int = 300) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)


class Report:
    def __init__(self) -> None:
        self.lines: list[str] = []
        self.fail = 0

    def head(self, s: str) -> None:
        self.lines.append("")
        self.lines.append(s)
        self.lines.append("-" * len(s))

    def check(self, name: str, ok: bool, detail: str = "") -> None:
        tag = "PASS" if ok else "FAIL"
        if not ok:
            self.fail += 1
        self.lines.append(f"[{tag}] {name}" + (f" — {detail}" if detail else ""))
        print(f"[{tag}] {name}" + (f" — {detail}" if detail else ""))

    def info(self, s: str) -> None:
        self.lines.append(f"       {s}")


R = Report()


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def probe_text(path: Path) -> str:
    return run([FFMPEG, "-hide_banner", "-i", str(path)]).stderr


def parse_srt(path: Path) -> list[dict]:
    raw = path.read_text(encoding="utf-8").replace("\r\n", "\n").strip()
    cues = []
    for block in re.split(r"\n\s*\n", raw):
        lines = block.strip("\n").split("\n")
        if len(lines) < 3 or "-->" not in lines[1]:
            continue
        m = re.match(r"(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)", lines[1])
        if not m:
            continue
        g = [int(x) for x in m.groups()]
        start = g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000.0
        end = g[4] * 3600 + g[5] * 60 + g[6] + g[7] / 1000.0
        cues.append({"index": int(lines[0]), "start": start, "end": end, "lines": lines[2:]})
    return cues


def main() -> int:
    R.head("GOLDSBORO — 1961 · FINAL QC REPORT")
    R.info(f"deliverable : {FINAL}")

    # ---------------------------------------------------------------- tree
    R.head("1. Deliverable tree")
    required_dirs = [
        "research", "archives/photographs", "archives/footage", "archives/documents", "archives/maps",
        "audio/narration", "audio/music", "audio/ambience", "audio/sound_effects",
        "code/remotion", "code/remotion/src", "code/python", "code/ffmpeg", "subtitles", "credits", "exports",
    ]
    missing = [d for d in required_dirs if not (DOC / d).is_dir()]
    R.check("Required folders exist", not missing, "" if not missing else f"missing: {missing}")
    required_files = [
        "research/historical_sources.md", "research/fact_check.md",
        "credits/asset_licences.csv", "credits/CREDITS.md",
        "subtitles/goldsboro-1961.srt", "subtitles/captions.json",
        "audio/final_mix.wav", "audio/narration/narration.wav", "audio/music/original_score.wav",
        "audio/ambience/aircraft.wav", "audio/ambience/wind_environment.wav",
        "audio/sound_effects/radio_static.wav", "audio/sound_effects/mechanical.wav",
        "audio/sound_effects/transitions_impacts.wav", "audio/loudness_report.json",
        "audio/mix_notes.md", "code/ffmpeg/encode_final.sh", "code/remotion/src/Goldsboro.tsx",
        "archives/documents/sandia_scdr_81-61_1961.pdf", "archives/documents/sandia_scdr_101-61_1961.pdf",
    ]
    missing_f = [f for f in required_files if not (DOC / f).is_file()]
    R.check("Required files exist", not missing_f, "" if not missing_f else f"missing: {missing_f}")
    R.check("Final MP4 is at workspace root (outside GOLDSBORO_DOCUMENTARY/)", FINAL.is_file(), str(FINAL))
    R.check("No duplicate final MP4 inside the bundle", not (DOC / "goldsboro-1961.mp4").exists())
    R.check("Subtitle delivered inside subtitles/", SRT.is_file())
    if not FINAL.is_file():
        OUT_TXT.parent.mkdir(parents=True, exist_ok=True)
        OUT_TXT.write_text("\n".join(R.lines) + "\n")
        return 1

    size = FINAL.stat().st_size
    R.info(f"size        : {size:,} bytes ({size / 1e6:.2f} MB)")
    R.info(f"sha256      : {sha256(FINAL)}")

    # ---------------------------------------------------------------- srt
    R.head("2. Subtitles (SRT)")
    cues = parse_srt(SRT)
    R.check("Cue count = 28", len(cues) == 28, f"found {len(cues)}")
    mono = all(cues[i]["end"] <= cues[i + 1]["start"] + 1e-6 for i in range(len(cues) - 1))
    R.check("Cues are chronological and non-overlapping", mono)
    in_range = all(0.0 <= c["start"] < c["end"] <= 115.0 for c in cues)
    R.check("All cues inside 0–115 s with positive duration", in_range)
    max_lines = max(len(c["lines"]) for c in cues)
    R.check("Maximum two lines per cue", max_lines <= 2, f"max {max_lines}")
    max_len = max(len(l) for c in cues for l in c["lines"])
    R.check("Line length <= 42 characters", max_len <= 42, f"max {max_len}")
    c17 = next((c for c in cues if c["index"] == 17), None)
    c18 = next((c for c in cues if c["index"] == 18), None)
    split_ok = bool(c17 and c18 and c17["lines"] == ["Its Arm/Safe switch was", "still in the"] and c18["lines"] == ["SAFE position."])
    R.check("S5 split around the silence ('...still in the' / 'SAFE position.')", split_ok)
    silence_clear = all(not (c["start"] < 68.08 and c["end"] > 67.70) for c in cues)
    R.check("No caption shown during the pre-'SAFE' silence (67.70–68.08 s)", silence_clear)

    # ---------------------------------------------------------------- credits CSV
    R.head("2b. Licence credits (credits/asset_licences.csv)")
    with open(DOC / "credits" / "asset_licences.csv", newline="", encoding="utf-8") as fh:
        crow = list(csv.reader(fh))
    ok11 = len(crow[0]) == 11 and all(len(r) == 11 for r in crow)
    R.check("CSV parses cleanly (11 columns on every row)", ok11, f"{len(crow) - 1} data rows, header {len(crow[0])} columns")
    R.check("No empty cells in licence CSV", all(c.strip() for r in crow for c in r))
    cids = [r[0] for r in crow[1:]]
    R.check("Asset IDs are unique", len(cids) == len(set(cids)), f"{len(cids)} IDs")
    R.check("Every row states a licence and a source URL (or n/a)", all(r[5].strip() and r[6].strip() for r in crow[1:]))
    csv_paths = "\n".join(r[2] for r in crow[1:])
    arch_photos = sorted(p.name for p in (DOC / "archives" / "photographs").iterdir()
                         if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png", ".tif", ".tiff"})
    missing_photos = [f for f in arch_photos if f not in csv_paths]
    R.check("Every photograph in archives/photographs/ has a licence row", not missing_photos,
            f"{len(arch_photos)} files" if not missing_photos else "missing: " + ", ".join(missing_photos))

    # ---------------------------------------------------------------- container
    R.head("3. Container and streams")
    info = probe_text(FINAL)
    dur_m = re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?),\s*start:\s*([\d.]+),\s*bitrate:\s*(\d+)\s*kb/s", info)
    duration = None
    if dur_m:
        duration = int(dur_m.group(1)) * 3600 + int(dur_m.group(2)) * 60 + float(dur_m.group(3))
        R.info(f"duration    : {duration:.3f} s | overall bitrate {int(dur_m.group(5)) / 1000:.2f} Mb/s")
    R.check("Container duration = 115.0 s (±0.05)", duration is not None and abs(duration - 115.0) <= 0.05, f"{duration}")
    head_bytes = FINAL.open("rb").read(64)
    R.check("File signature contains 'ftyp' (MP4/ISO-BMFF)", b"ftyp" in head_bytes)
    # faststart: moov atom before mdat
    with FINAL.open("rb") as f:
        head = f.read(4 * 1024 * 1024)
    R.check("Fast-start layout (moov atom before mdat)", head.find(b"moov") != -1 and (head.find(b"mdat") == -1 or head.find(b"moov") < head.find(b"mdat")))

    vline = next((l.strip() for l in info.splitlines() if "Stream #" in l and "Video:" in l), "")
    aline = next((l.strip() for l in info.splitlines() if "Stream #" in l and "Audio:" in l), "")
    R.info("video       : " + vline)
    R.info("audio       : " + aline)
    R.check("Video codec H.264", "Video: h264" in vline)
    R.check("H.264 High profile", "(High)" in vline)
    R.check("Pixel format yuv420p", "yuv420p" in vline)
    R.check("Resolution 1080×1920 (9:16)", "1080x1920" in vline or "1080×1920" in vline)
    R.check("Frame rate 30 fps", re.search(r"\b30 fps\b", vline) is not None or ", 30 tbr" in vline)
    R.check("Colour tags bt709", "bt709" in vline)
    R.check("Audio codec AAC-LC", "Audio: aac (LC)" in aline or "Audio: aac" in aline.lower())
    R.check("Audio 48 kHz stereo", "48000 Hz" in aline and "stereo" in aline)
    abr_m = re.search(r"(\d+)\s*kb/s", aline)
    R.check("Audio bitrate ≈ 192 kb/s", abr_m is not None and 150 <= int(abr_m.group(1)) <= 230, abr_m.group(0) if abr_m else "not parsed")

    # frame count + decode integrity
    R.head("4. Decode integrity and frame count")
    dec = run([FFMPEG, "-hide_banner", "-nostats", "-v", "error", "-i", str(FINAL), "-f", "null", "-"], timeout=400)
    R.check("Full decode of video + audio without errors", dec.returncode == 0 and dec.stderr.strip() == "", dec.stderr.strip()[:200] or "clean")
    cnt = run([FFMPEG, "-hide_banner", "-i", str(FINAL), "-map", "0:v:0", "-f", "null", "-"], timeout=400)
    fm = re.findall(r"frame=\s*(\d+)", cnt.stderr.replace("\r", "\n"))
    frames = int(fm[-1]) if fm else None
    R.check("Video frame count = 3450 (115.0 s × 30 fps)", frames == 3450, f"found {frames}")

    # ---------------------------------------------------------------- loudness
    R.head("5. Loudness (EBU R128 / ATSC A/85 target −16 LUFS)")
    ln = run([FFMPEG, "-hide_banner", "-nostats", "-i", str(FINAL), "-map", "0:a:0", "-af", "loudnorm=print_format=json", "-f", "null", "-"], timeout=400)
    ms = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", ln.stderr, re.S)
    ok_i = False
    if ms:
        d = json.loads(ms[-1])
        I, TP, LRA = float(d["input_i"]), float(d["input_tp"]), float(d["input_lra"])
        R.info(f"integrated  : {I:.2f} LUFS | true peak {TP:.2f} dBTP | LRA {LRA:.1f} LU")
        R.check("Integrated loudness −16 LUFS ± 1.0", abs(I + 16.0) <= 1.0, f"{I:.2f} LUFS")
        R.check("True peak <= −1.0 dBTP (no clipping)", TP <= -1.0, f"{TP:.2f} dBTP")
        ok_i = True
    R.check("Loudness measurement parsed", ok_i)

    def max_vol(start: float, dur: float) -> float | None:
        r = run([FFMPEG, "-hide_banner", "-nostats", "-ss", f"{start:.3f}", "-t", f"{dur:.3f}", "-i", str(FINAL), "-map", "0:a:0", "-af", "volumedetect", "-f", "null", "-"])
        m = re.search(r"max_volume:\s*(-?[\d.]+)\s*dB", r.stderr)
        return float(m.group(1)) if m else None

    v_s5 = max_vol(67.70, 0.38)
    v_s6 = max_vol(81.13, 0.24)
    R.info(f"silence before SAFE (67.70–68.08 s): max_volume {v_s5} dB")
    R.info(f"silence after 'detonated' (81.13–81.37 s): max_volume {v_s6} dB")
    R.check("Strategic silence before 'SAFE' (<= −40 dBFS)", v_s5 is not None and v_s5 <= -40.0, f"{v_s5} dB")
    R.check("Brief silence in Scene 6 (<= −35 dBFS)", v_s6 is not None and v_s6 <= -35.0, f"{v_s6} dB")

    # ---------------------------------------------------------------- black frames
    R.head("6. Black-frame scan")
    bd = run([FFMPEG, "-hide_banner", "-nostats", "-i", str(FINAL), "-map", "0:v:0", "-vf", "blackdetect=d=0.12:pix_th=0.06", "-an", "-f", "null", "-"], timeout=400)
    bl = [(float(a), float(b)) for a, b in re.findall(r"black_start:([\d.]+)\s+black_end:([\d.]+)", bd.stderr)]
    # Expected darkness only: opening fade-in, brief dip-to-black scene transitions,
    # the deliberate Scene 5 blackout before "SAFE", and the fade to black before the title.
    allowed = [
        (0.00, 0.80),    # opening fade-in from black
        (9.80, 10.35),   # S1 -> S2 dip
        (24.75, 25.35),  # S2 -> S3 dip
        (41.60, 42.35),  # S3 -> S4 dip
        (54.80, 55.35),  # S4 -> S5 dip
        (67.50, 68.40),  # deliberate blackout before "SAFE"
        (69.80, 70.35),  # S5 -> S6 dip
        (81.80, 82.35),  # S6 -> S7 dip
        (97.80, 98.35),  # S7 -> S8 dip
        (108.75, 111.30),# fade to black before the final title
    ]
    R.info("black intervals: " + (", ".join(f"{a:.2f}–{b:.2f}s" for a, b in bl) if bl else "none detected"))
    unexpected = []
    for a, b in bl:
        if not any(lo - 0.05 <= a and b <= hi + 0.05 for lo, hi in allowed):
            unexpected.append((a, b))
    R.check("No black frames outside fades, dips, the S5 blackout and the final fade", not unexpected, "" if not unexpected else f"unexpected: {unexpected}")
    R.check("Open on black then fade in (Scene 1)", any(a <= 0.10 and b >= 0.20 for a, b in bl))
    R.check("Deliberate blackout before 'SAFE' detected", any(67.5 <= a <= 67.95 and 68.0 <= b <= 68.4 for a, b in bl))
    R.check("Fade to black before the final title detected", any(a >= 108.7 and b >= 110.9 for a, b in bl))
    # Last frame luminance (black level = 16 in limited-range BT.709)
    yq = run([FFMPEG, "-hide_banner", "-nostats", "-sseof", "-0.06", "-i", str(FINAL), "-map", "0:v:0", "-vf", "signalstats,metadata=print:key=lavfi.signalstats.YAVG", "-frames:v", "2", "-f", "null", "-"])
    ys = [float(x) for x in re.findall(r"YAVG=([\d.]+)", yq.stderr)]
    last_y = ys[-1] if ys else None
    R.info(f"final frame average luma: {last_y:.2f} (black level 16)" if last_y is not None else "final frame average luma: not measured")
    R.check("Film fades to black on the final frame (average luma <= 18)", last_y is not None and last_y <= 18.0, f"YAVG {last_y}")

    # ---------------------------------------------------------------- summary
    R.head("SUMMARY")
    R.check("All QC checks passed", R.fail == 0, f"{R.fail} failure(s)")
    OUT_TXT.parent.mkdir(parents=True, exist_ok=True)
    OUT_TXT.write_text("\n".join(R.lines) + "\n")
    print(f"\nreport written: {OUT_TXT}")
    return 0 if R.fail == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
