---
name: collage-explainer
description: Creates an editorial collage-style multi-card explainer video (9:16, 16:9, or 1:1) using HyperFrames, GSAP, and Anime.js. Great for presentations, news summaries, and product overviews, with optional Gemini TTS voiceover.
---

# /collage-explainer

1. Write `<name>.collage.json` with:
   - `headline`: main topic or news title
   - `kicker`: small category pill (e.g. `"BERITA"`, `"PRESENTASI"`, `"RINGKASAN"`)
   - `cards`: list of 3–4 `{ "title": "...", "body": "..." }` objects
   - `accent`: hex accent color (default `"#ea580c"`)
   - `aspect_ratio`: `"9:16"`, `"16:9"`, or `"1:1"` (default `"9:16"`)
   - `voiceover`: optional string or `{"text": "...", "persona": "...", "style": "...", "lang": "id|en"}`
2. Run: `python3 skills/collage-explainer/build.py <name>.collage.json`
3. Hand over `<name>.collage.mp4` and `<name>.collage.sheet.jpg`.
