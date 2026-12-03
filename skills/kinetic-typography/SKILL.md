---
name: kinetic-typography
description: Creates a high-impact kinetic typography video (9:16, 16:9, or 1:1) using HyperFrames, GSAP, and Animate.css motion presets. Ideal for quotes, warnings, advice, hooks, and punchy statements, with optional Gemini TTS voiceover.
---

# /kinetic-typography

1. Write `<name>.kinetic.json` with:
   - `lines`: list of 2–6 short phrases/sentences (e.g. `["Berhenti menunda.", "Mulai sekarang.", "Satu langkah kecil", "mengubah segalanya."]`)
   - `tag`: optional small top label (e.g. `"PENGINGAT"`, `"QUOTE"`)
   - `accent`: hex highlight color for emphasis words or bar (default `"#ef4444"`)
   - `dark`: `true` or `false` (default `true`)
   - `aspect_ratio`: `"9:16"`, `"16:9"`, or `"1:1"` (default `"9:16"`)
   - `voiceover`: optional string or `{"text": "...", "persona": "...", "style": "...", "lang": "id|en"}`
2. Run: `python3 skills/kinetic-typography/build.py <name>.kinetic.json`
3. Hand over `<name>.kinetic.mp4` and `<name>.kinetic.sheet.jpg`.
