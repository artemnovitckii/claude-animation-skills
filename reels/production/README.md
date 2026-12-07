# Reels episode production

This layer stages original external scripts and renders review copies. It keeps the approved benchmarks, artwork and profile configuration under their existing ownership. Read any master production specification alongside this guide when the master is available.

## Release requirements

- Correct shoulder and hip origin, elbow and knee direction, continuous limbs, purposeful poses and consistent characters are mandatory. Every action must serve a story beat. Plant weight-bearing feet and keep held objects on their solved sockets across camera cuts.
- Accept external narration from plain text, Markdown or JSON and preserve the original source and narration. Do not repair errors by silently changing story text. Return contradictions and scientific issues for correction before rendering. Automated semantic checks cover specific rules and declared facts. Review the complete narration for meaning, factual accuracy, timing and resolution.
- Use the existing brand profiles and native engines. Whyomaly uses an accurate dimensional science demonstration with linked measurements. Clue After Dark uses PS1 textures and a self-contained resolution and twist within one episode. Perilvote uses the existing Hazard Red artwork, continuous D-minor music and a final, seven-second decision with three simultaneous, equally weighted choices. No outcome is shown.
- Inspect actual preflight frames, then review the encoded timeline, final shots and audio. The technical contract covers frame size, aspect, cadence, color range, H.264, audio streams, peak, loudness, fast-start and full decode.
- Art tests live outside the publishing inventory and carry `approved: false`. Production review candidates also require explicit approval before publishing. No cloud publisher is invoked.

## Commands

Run `bash kit/setup.sh` for visuals. For local Kokoro and Parakeet timing, run `bash kit/setup.sh --voice` once.

```sh
python3 reels/render_art_v2.py perilvote /tmp/relay-plan --script reels/production/examples/relay-dispatch.md --plan-only
python3 reels/render_art_v2.py perilvote /tmp/relay-render --script reels/production/examples/relay-dispatch.md
python3 reels/render_art_v2.py whyomaly /tmp/science-voice --script reels/production/examples/pendulum.txt --voice
node reels/tests/animation.test.mjs
python3 -m unittest discover -s reels/tests
```

All output directories must be new. `--stills-only` stops after native preflight. Use `--voice` for measured narration and word captions, or omit it for a captioned, unvoiced art test. Use `--voice --production-review` for the captioned and clean MP4s, matching metadata and separate QA. The alignment gate refuses unmatched words and never invents their boundaries. The script file and decoded narration are both retained. Exact source text remains the authority even when temporary caption cards are shorter than the narration.

## Episode manifest

Provide `episode_id`, `brand`, `internal_title` and `narration`. A text file can infer ID and title from the filename. A Markdown file may open with a JSON object delimited by lines containing `---`. The entire remaining body is narration. For a Perilvote text or Markdown file without frontmatter, supply `--decision` with a JSON object containing `question` and `choices`. The latter contains exactly three distinct strings in A, B, C order. The vote renderer assigns the letters.

Optional fields include integer `duration` in seconds, `characters` with stable IDs and compatible looks, `story_beats`, `visual_instructions`, `environment`, `props` and `dialogue`. Put spoken dialogue in exact `narration` at its intended position. Dialogue entries can retain speaker and scene intent for storyboarding. A beat may provide a caption for picture-only tests and invariant `facts`. A changed story state belongs in a beat's action or description so it is distinct from an invariant fact.

## Scene description

The generated `scene.json` can be edited directly or authored by ChatGPT or Codex, then supplied via `--scene`. Use the generated plan as the contract and keep it versioned with the source script. Authors write structured scene data and do not have to implement JavaScript. The active catalogs include the science studio with pendulum, service wing with drill key and dummy, and Perilvote control and relay rooms with a dispatch slip and relay.

A scene names a brand and episode ID, an integer duration, shared characters and a contiguous array of shots. Each shot supplies its time span, camera preset and optional position/look target or Canvas crop, environment ID, assets, actors, lighting, timed effects, sound cues, caption and transition. For Perilvote, actor entries can choose an identity, facing and world-space action target, with an explicit hand where relevant. A prop can reference a solved actor hand, follow ordered grab and release contacts, or use an absolute placement. World-space Canvas coordinates are upstream of shot camera crop. Whyomaly and Clue use their native shot catalogs and camera systems. The current catalog is intentionally small. An author must map a script to an appropriate existing scene, or add an asset or native setup when the story calls for something new.

Start with script validation and voice timing, then set the story beats and cameras, select native assets, animate the actors, apply score and cues, compose captions, inspect frames, render, verify the streams, and review the metadata before export. The render path preserves the existing PNG/WebGL and JPEG/Canvas engines and the limited-range FFmpeg conversion.
