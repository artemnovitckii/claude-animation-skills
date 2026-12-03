---
name: news-breakdown
description: Creates a broadcast/editorial news breakdown video (9:16, 16:9, or 1:1) inspired by OpenMontage. Features breaking tag, bold headline, 3–4 bulleted facts, and live lower-third ticker, with optional Gemini TTS voiceover.
---

# /news-breakdown

1. Write `<name>.news.json` with:
   - `tag`: e.g. `"BREAKING NEWS"`, `"KABAR TERKINI"`
   - `headline`: main news headline
   - `points`: list of 2–4 short fact strings
   - `ticker`: bottom scrolling ticker text
   - `accent`: hex accent color (default `"#dc2626"`)
   - `aspect_ratio`: `"9:16"`, `"16:9"`, or `"1:1"` (default `"9:16"`)
   - `voiceover`: optional string or `{"text": "...", "persona": "...", "style": "...", "lang": "id|en"}`
2. Run: `python3 skills/news-breakdown/build.py <name>.news.json`
