---
name: social-card
description: Creates a clean viral social/tweet/quote card video (9:16, 16:9, or 1:1) inspired by OpenMontage. Author badge, handle, highlighted statement, and engagement counters animated with GSAP + Anime.js, with optional Gemini TTS voiceover.
---

# /social-card

1. Write `<name>.social.json` with:
   - `author`: display name (e.g. `"Dr. Andi Pratama"`)
   - `handle`: e.g. `"@andipratama"`
   - `quote`: main post/quote text
   - `highlight`: optional substring inside `quote` to highlight
   - `footer`: optional date/source text
   - `accent`: hex accent color (default `"#1d9bf0"`)
   - `dark`: `true` or `false` (default `true`)
   - `aspect_ratio`: `"9:16"`, `"16:9"`, or `"1:1"` (default `"9:16"`)
   - `voiceover`: optional string or `{"text": "...", "persona": "...", "style": "...", "lang": "id|en"}`
2. Run: `python3 skills/social-card/build.py <name>.social.json`
