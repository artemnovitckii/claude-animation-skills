---
name: article-short
description: Creates a rapid article/URL-to-short summary video (9:16, 16:9, or 1:1) inspired by coleam00/hyperframes-ai-video-generation. Top progress bar, hook, key stat/quote, and takeaway, with optional Gemini TTS voiceover.
---

# /article-short

1. Write `<name>.article.json` with:
   - `source`: source label (e.g. `"Ringkasan Artikel"`)
   - `hook`: opening attention hook
   - `stat`: big central stat or keyword
   - `takeaway`: closing takeaway sentence
   - `accent`: hex accent color (default `"#8b5cf6"`)
   - `aspect_ratio`: `"9:16"`, `"16:9"`, or `"1:1"` (default `"9:16"`)
   - `voiceover`: optional string or `{"text": "...", "persona": "...", "style": "...", "lang": "id|en"}`
2. Run: `python3 skills/article-short/build.py <name>.article.json`
