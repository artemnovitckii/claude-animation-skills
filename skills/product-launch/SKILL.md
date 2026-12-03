---
name: product-launch
description: Creates a sleek product launch or product brochure showcase video (9:16, 16:9, or 1:1) using HyperFrames, GSAP, Animate.css, and SpinKit accents. Hero title, badge, animated feature cards, and CTA, with optional Gemini TTS voiceover.
---

# /product-launch

1. Write `<name>.launch.json` with:
   - `badge`: short eyebrow tag (e.g. `"NEW RELEASE"`, `"PRODUK UNGGULAN"`)
   - `title`: product or headline name
   - `subtitle`: 1-sentence value proposition
   - `features`: list of 3–4 short feature strings (e.g. `["10x Lebih Cepat", "Hemat Daya 40%", "Garansi 2 Tahun"]`)
   - `cta`: call-to-action pill text (e.g. `"Pesan Sekarang"`)
   - `accent`: hex accent color (default `"#3b82f6"`)
   - `dark`: `true` or `false` (default `true`)
   - `aspect_ratio`: `"9:16"`, `"16:9"`, or `"1:1"` (default `"9:16"`)
   - `voiceover`: optional string or `{"text": "...", "persona": "...", "style": "...", "lang": "id|en"}`
2. Run: `python3 skills/product-launch/build.py <name>.launch.json`
3. Hand over `<name>.launch.mp4` and `<name>.launch.sheet.jpg`.
