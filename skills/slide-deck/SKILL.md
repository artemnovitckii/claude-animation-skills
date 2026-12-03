---
name: slide-deck
description: Creates a branded multi-slide presentation video (9:16, 16:9, or 1:1) inspired by OpenAI Google Slides / Canva plugins. Clean slide transitions, slide counter, title + bullet points, with optional Gemini TTS voiceover.
---

# /slide-deck

1. Write `<name>.slides.json` with:
   - `deck_title`: presentation footer/header title
   - `slides`: list of 2–5 `{ "title": "...", "bullets": ["...", "..."] }` objects
   - `accent`: hex accent color (default `"#2563eb"`)
   - `dark`: `true` or `false` (default `false`)
   - `aspect_ratio`: `"9:16"`, `"16:9"`, or `"1:1"` (default `"16:9"`)
   - `voiceover`: optional string or `{"text": "...", "persona": "...", "style": "...", "lang": "id|en"}`
2. Run: `python3 skills/slide-deck/build.py <name>.slides.json`
