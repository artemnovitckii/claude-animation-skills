# Claude animation skills

Skills for Claude Code that make animations for reels, with no footage needed. You type `/map-route home to the gym, 2.8 km` and Claude writes the spec, renders the animation on your own computer and checks it against Instagram's safe area.

![The six skills, one frame each](docs/skills.jpg)

| Skill | What it makes | Try it with |
|---|---|---|
| `/zach-d-films` | **A 3D cartoon "what if" explainer.** Cartoon people, props and effects built in three.js, slow-motion impacts, a red force ripple and captions timed to your voiceover. Comes with a finished 29 s example to build from. | `Could ancient armour stop an arrow?` |
| `/stick-figure` | **A stick-figure explainer reel.** A bright cartoon world, stick people with big faces, whip transitions, 1 to 2 word captions, and music and sound effects made in code. Comes with a finished 37 s example. | `Why did pirates wear eye patches?` |
| `/minimalistic-graphics` | **Black-and-white line art.** Hairline steps rise, one white dot hops up them and gets an orbit at the top, with one quiet line of text. | `Every step feels small until you look back` |
| `/map-route` | **A 3D map route.** A white city, a route that draws itself while the camera follows, a pin drop, an ETA that counts down and a destination card. | `Home to the gym, 2.8 km` |
| `/breakdown` | **A 3D exploded view.** A phone comes apart layer by layer, and every part gets a leader line and a label. | `My phone, every part labelled` |
| `/graph` | **A minimal line graph.** A smooth line draws itself, and one big number counts up with its tip. Black on white, or white on black. | `0 to 100K followers in 9 months` |

See them moving: **[novitckii.com/resources/animation-skills](https://novitckii.com/resources/animation-skills/)**

### Interactive Wizard & HyperFrames Motion Styles (new)

| Skill | What it makes | Try it with |
|---|---|---|
| `/video-studio` | **Interactive Video Wizard.** Reads your prompt or PDF brochure, recommends the best animation styles, asks for **Style**, **Aspect Ratio** (`9:16`, `16:9`, `1:1`), **Video Type** (`Presentasi`, `Penjelasan`, `Berita`, `Cerita`, `Peringatan`, `Nasehat`, `Custom`), and **Gemini Voice Over**, then renders. | `Buatkan video penjelasan dari brosur produk.pdf` |
| `/product-launch` | **Product Showcase.** Hero title, SpinKit pulse badge, Animate.css/GSAP feature cards, and CTA. | `Launch our AI camera with 3 key features` |
| `/collage-explainer` | **Editorial Card Collage.** Paper-cut cards animated with Anime.js staggers and GSAP. | `Ringkasan berita teknologi minggu ini` |
| `/finance-explainer` | **KPI & Comparison Bars.** Animated progress bars and numbers with Anime.js + GSAP. | `Before vs After ROI comparison` |
| `/science-explainer` | **Step-by-Step Process.** Technical grid, SpinKit wave indicator, and staggered steps. | `Cara kerja sistem filter air 3 tahap` |
| `/kinetic-typography` | **Rhythmic Kinetic Text.** Bold punchy typography reveals for hooks, warnings, quotes, or advice. | `Berhenti menunda. Mulai sekarang.` |
| `/news-breakdown` | **Broadcast News Breakdown.** Breaking tag, bold headline, fact cards, and scrolling lower-third ticker. | `Update regulasi terbaru hari ini` |
| `/cinematic-trailer` | **Cinematic / Sci-Fi Trailer.** Letterbox bars, glowing light flare, and dramatic title reveal. | `Teaser peluncuran produk baru` |
| `/social-card` | **Viral Social / Quote Card.** Author avatar, handle, and highlighted statement card. | `Satu kebiasaan kecil yang mengubah karier` |
| `/saas-demo` | **SaaS / App UI Showcase.** Modern dark UI panel, key metric box, action list, and cursor click. | `Demo aplikasi kasir otomatis` |
| `/slide-deck` | **Branded Multi-Slide Deck.** Smooth slide transitions, bullet points, counter, and progress bar. | `Presentasi pitch deck 3 slide` |
| `/article-short` | **Article / URL Summary.** Top progress bar, opening hook, big stat card, and takeaway. | `Ringkasan artikel riset AI terbaru` |

All quick skills and engines support **`9:16`** (`1080x1920`), **`16:9`** (`1920x1080`), and **`1:1`** (`1080x1080`) via `"aspect_ratio"` in `spec.json` or `--ratio`.

### 5 animation styles (new)

![The five styles, one frame each: low-poly, minecraft, zach-3d-films, kurzgesagt, dan-koe](docs/five-styles.jpg)

| Skill | What it makes | Try it with |
|---|---|---|
| `/low-poly` | **PS1-era low-poly 3D.** Chunky pixels, wobbly vertices, dithering and small yellow captions. The built-in scene: a dog waits on a station platform, a train comes and goes, and he is still there in the snow. | `The dog who waited at the station for 10 years` |
| `/minecraft` | **A blocky voxel build.** A cottage builds itself block by block on a grassy hill, the chimney slams in and the windows light up. Every texture is drawn in code. | `Build a tiny cottage block by block` |
| `/zach-3d-films` | **The 3D cartoon explainer.** The same engine as `/zach-d-films`, under the name from the reel. | `Could ancient armour stop an arrow?` |
| `/kurzgesagt` | **Flat-vector space.** Glowing planets with a dark crescent, twinkling stars and bright label tags. The built-in scene stacks every planet, to scale, between Earth and the Moon. | `Do all the planets fit between Earth and the Moon?` |
| `/dan-koe` | **Black-and-white line art.** One dot grows into a hairline tree that splits in two at every step, and the tips light up. | `One choice, then the next` |

See them moving: **[novitckii.com/resources/animation-styles](https://novitckii.com/resources/animation-styles/)**

## Install

You need macOS or Linux with **ffmpeg**, **Node.js 18+** and **Python 3.9+**.

```bash
brew install ffmpeg node        # if you don't have them
git clone https://github.com/artemnovitckii/claude-animation-skills.git ~/claude-animation-skills
cd ~/claude-animation-skills && ./install.sh
```

`install.sh` links every skill into `~/.claude/skills/` (so they show up as `/graph`, `/map-route` and so on) and runs the one-time setup. The setup installs three.js and Playwright into `kit/node_modules`, fetches GSAP and warms up HyperFrames.

`/stick-figure` and `/zach-d-films` also need a voice and word timings. You have two options:
- **Gemini TTS & Alignment (Indonesian & English, no 1 GB download):** Uses `gemini-3.8-flash-tts` with automatic fallback to `gemini-2.5-flash-preview-tts` (plus Gemini word-timing alignment for Indonesian & English), interactive voice persona & style menus, and comma-separated multi-key round-robin via `GEMINI_API_KEY=key1,key2,key3`. Works across **all engines** (including optional `"voiceover"` in every quick skill's `spec.json`).
- **Local free voice (English only):** Runs on your computer with Kokoro + Parakeet (~1 GB of models, downloaded once):

```bash
./install.sh --voice
```

To update later, run `git pull && ./install.sh`.

**It's also packaged as a Claude Code plugin.** Run these inside Claude Code:
```
/plugin marketplace add artemnovitckii/claude-animation-skills
/plugin install animation-skills@claude-animation-skills
```
Plugin skills are namespaced (`/animation-skills:graph`). The git clone above is the route tested end to end.

## Use

Open Claude Code anywhere and ask:

```
/graph 0 to 100K followers in 9 months: 1.2K, 2.1K, 3.4K, 5K, 9K, 24K, 51K, 78K, 100K
/map-route home to the gym, 2.8 km, 9 minutes
/minimalistic-graphics every step feels small until you look back
/breakdown my phone, label it like a joke
/stick-figure why did pirates wear eye patches?
/zach-d-films could ancient armour stop an arrow? (my voiceover is ~/Downloads/vo.m4a)
/low-poly the dog who waited at the station for 10 years
/minecraft build a tiny cottage block by block
/kurzgesagt do all the planets fit between Earth and the Moon?
/dan-koe one choice, then the next
```

**The quick ones** (`/graph`, `/minimalistic-graphics`, `/map-route`, `/breakdown`, `/dan-koe`, `/kurzgesagt`, `/low-poly`, `/minecraft`) work from a small JSON spec. Claude writes `name.graph.json`, runs the skill's `build.py`, and you get `name.graph.mp4` (1080x1920, 30 fps) plus `name.graph.sheet.jpg`, a contact sheet with Instagram's safe area marked. The 2D ones render in about 10 seconds, the 3D ones in about 1.5 minutes.

**The two engines** (`/stick-figure`, `/zach-d-films`, also called `/zach-3d-films`) are full explainer reels. Claude copies the example project, writes the script with you, makes or takes the voiceover, times every caption to it, writes the shots in code, checks stills, and renders. Plan on a working session, not one command.

## How it's built

```
skills/<name>/SKILL.md          what Claude follows: steps, the spec, taste rules
skills/<name>/build.py          spec.json -> template.html -> HyperFrames -> mp4   (all the quick skills)
skills/<name>/template.html     the animation (GSAP, or three.js for the 3D ones)
skills/stick-figure/engine/     canvas engine, voice + timing tools, make.sh, and the pirate reel as the template
skills/zach-d-films/engine/     three.js engine (people, props, effects, renderer) and the armour short as the example
kit/anim.py                     shared: fill a template, render, optional Gemini VO mux, optional KAIS Bot overlay, snapshots, contact sheet
kit/checkpoint.py               shared: auto-checkpoint (CHECKPOINT-<slug>.md) for resuming projects across Claude Free chats/accounts
kit/kais_bot.js                 shared: KAIS Bot SVG presenter (bottom-right default, jet flames & smoke when moving, VO lip-sync, dynamic expressions)
kit/gemini_keys.py              shared: Gemini API key prompt + step-by-step guide + multi-key round-robin & fallback
kit/ingest.py                   shared: ingest Web URL, YouTube, public Social Media (yt-dlp), or Video file into sumber_materi.md
kit/tts_gemini.py               shared: Gemini TTS (gemini-3.8-flash-tts -> gemini-2.5-flash-preview-tts, ID & EN, persona & style menu)
kit/words.py                    word timings for a voiceover (Gemini API for ID/EN, or local Parakeet for EN)
kit/setup.sh                    one-time setup
```

To add a quick skill, copy a folder like `skills/graph`, change `template.html` (read the spec from `const SPEC = __SPEC__`) and its `DEFAULTS` in `build.py`, then run `./install.sh` again.

## Credits

- [HyperFrames](https://github.com/heygen-com/hyperframes) by HeyGen renders the quick skills.
- [three.js](https://threejs.org) draws the 3D, [GSAP](https://gsap.com) & [Anime.js](https://animejs.com) drive the 2D animation, [Animate.css](https://animate.style) & [SpinKit](https://tobiasahlin.com/spinkit/) provide CSS motion/indicator presets, and [Playwright](https://playwright.dev) runs the engines' headless Chrome. They are installed/fetched at setup, not included here.
- The free voice is [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) and the word timings come from NVIDIA's Parakeet through [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx). The models are downloaded at setup, not included here.
- The fonts are Inter, Inter Tight, Poppins, JetBrains Mono, Montserrat and Lora, all under the SIL Open Font License.
- `/zach-d-films` is named after the style of short it makes. It isn't affiliated with Zack D. Films.

Made by [Artem Novitckii](https://novitckii.com). MIT licensed.
