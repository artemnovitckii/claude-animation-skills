---
name: saas-demo
description: Creates a clean SaaS/software UI showcase video (9:16, 16:9, or 1:1) inspired by OpenAI Remotion SaaS templates. Animated UI panel, cursor click highlight, metric badge, and feature callouts, with optional Gemini TTS voiceover.
---

# /saas-demo

1. Write `<name>.saas.json` with:
   - `product`: app/product name
   - `headline`: value proposition
   - `metric_label`: e.g. `"Waktu Proses"`
   - `metric_value`: e.g. `"0.8 detik"`
   - `actions`: list of 3 UI action/feature pills
   - `accent`: hex accent color (default `"#6366f1"`)
   - `aspect_ratio`: `"9:16"`, `"16:9"`, or `"1:1"` (default `"9:16"`)
   - `voiceover`: optional string or `{"text": "...", "persona": "...", "style": "...", "lang": "id|en"}`
2. Run: `python3 skills/saas-demo/build.py <name>.saas.json`
