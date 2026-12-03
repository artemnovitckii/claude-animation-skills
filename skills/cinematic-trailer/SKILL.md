---
name: cinematic-trailer
description: Creates a dramatic sci-fi/cinematic trailer title sequence (9:16, 16:9, or 1:1) inspired by OpenMontage. Letterbox bars, glowing scanline atmosphere, SpinKit pulse, and dramatic title reveals, with optional Gemini TTS voiceover.
---

# /cinematic-trailer

1. Write `<name>.trailer.json` with:
   - `eyebrow`: small spaced intro text (e.g. `"THIS SUMMER"`, `"PERINGATAN"`)
   - `title`: main dramatic title
   - `tagline`: closing dramatic line
   - `accent`: hex glow color (default `"#38bdf8"`)
   - `aspect_ratio`: `"9:16"`, `"16:9"`, or `"1:1"` (default `"9:16"`)
   - `voiceover`: optional string or `{"text": "...", "persona": "...", "style": "...", "lang": "id|en"}`
2. Run: `python3 skills/cinematic-trailer/build.py <name>.trailer.json`
