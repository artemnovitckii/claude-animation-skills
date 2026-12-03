---
name: science-explainer
description: Creates an animated science/process step-by-step explainer video (9:16, 16:9, or 1:1) using HyperFrames, Anime.js, SpinKit geometric loaders, and GSAP. Great for explaining how a product, system, or scientific concept works step by step, with optional Gemini TTS voiceover.
---

# /science-explainer

1. Write `<name>.science.json` with:
   - `title`: main topic (e.g. `"Cara Kerja Sistem Ini"`)
   - `steps`: list of 3–4 `{ "name": "...", "detail": "..." }` objects
   - `accent`: hex accent color (default `"#06b6d4"`)
   - `aspect_ratio`: `"9:16"`, `"16:9"`, or `"1:1"` (default `"9:16"`)
   - `voiceover`: optional string or `{"text": "...", "persona": "...", "style": "...", "lang": "id|en"}`
2. Run: `python3 skills/science-explainer/build.py <name>.science.json`
3. Hand over `<name>.science.mp4` and `<name>.science.sheet.jpg`.
