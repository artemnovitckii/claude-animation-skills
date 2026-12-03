---
name: finance-explainer
description: Creates a clean financial & KPI data explainer video (9:16, 16:9, or 1:1) using HyperFrames, GSAP, and Anime.js animated bars/counters. Great for business reports, pricing comparisons, and ROI summaries, with optional Gemini TTS voiceover.
---

# /finance-explainer

1. Write `<name>.finance.json` with:
   - `title`: main headline (e.g. `"Perbandingan Biaya Tahunan"`)
   - `subtitle`: optional sub-headline
   - `bars`: list of 2–5 `{ "label": "...", "value": 85, "display": "85%" }` items
   - `accent`: hex accent color (default `"#10b981"`)
   - `dark`: `true` or `false` (default `true`)
   - `aspect_ratio`: `"9:16"`, `"16:9"`, or `"1:1"` (default `"9:16"`)
   - `voiceover`: optional string or `{"text": "...", "persona": "...", "style": "...", "lang": "id|en"}`
2. Run: `python3 skills/finance-explainer/build.py <name>.finance.json`
3. Hand over `<name>.finance.mp4` and `<name>.finance.sheet.jpg`.
