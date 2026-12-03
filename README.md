# Claude Animation Skills

> **[Bahasa Indonesia](#bahasa-indonesia)** · **[English](#english)**

---

<a id="bahasa-indonesia"></a>
## 🇮🇩 Bahasa Indonesia

Koleksi skill untuk **Claude Code** dan **Claude Free** yang membuat video animasi profesional sepenuhnya dari kode — tanpa perlu rekaman kamera. Cukup jalankan `/video-studio` (atau pilih style langsung seperti `/product-launch`, `/stick-figure`, `/graph`), AI akan memandu pemilihan style, aspek rasio (`9:16`, `16:9`, `1:1`), jenis video, voice over Bahasa Indonesia/Inggris, presenter **KAIS Bot**, hingga **auto-checkpoint** agar bisa lanjut lintas akun/chat.

![The six skills, one frame each](docs/skills.jpg)

### Wizard Utama (`/video-studio`) & Style Motion HyperFrames (Baru)

| Skill | Kegunaan | Contoh Prompt |
|---|---|---|
| `/video-studio` | **Wizard Video Interaktif.** Membaca PDF brosur, URL Web, YouTube, URL Sosmed publik, atau video upload; menyarankan style terbaik; menanyakan **Style**, **Aspek Rasio** (`9:16`, `16:9`, `1:1`), **Jenis Video** (`Presentasi`, `Penjelasan`, `Berita`, `Cerita`, `Peringatan`, `Nasehat`, `Custom`), **Voice Over Gemini**, **KAIS Bot**, serta **Auto-Checkpoint** untuk Claude Free. | `Buatkan video penjelasan dari brosur produk.pdf` |
| `/product-launch` | **Showcase Produk.** Badge berdenyut (SpinKit), judul hero, kartu fitur animasi (GSAP + Animate.css), dan tombol CTA. | `Launch produk kamera AI dengan 3 fitur utama` |
| `/collage-explainer` | **Kolase Kartu Editorial.** Kartu bergaya kertas dengan animasi stagger Anime.js dan GSAP. | `Ringkasan berita teknologi minggu ini` |
| `/finance-explainer` | **Grafik KPI & Perbandingan.** Bar progres dan angka perbandingan animasi (Anime.js + GSAP). | `Perbandingan ROI sebelum dan sesudah` |
| `/science-explainer` | **Alur Proses Bertahap.** Grid teknis, indikator gelombang SpinKit, dan langkah berurutan (`Step 01..03`). | `Cara kerja sistem filter air 3 tahap` |
| `/kinetic-typography` | **Tipografi Kinetik.** Teks tebal ritmis untuk hook, peringatan, nasehat, atau kutipan. | `Berhenti menunda. Mulai sekarang.` |
| `/news-breakdown` | **Siaran Berita.** Tag breaking news, headline tebal, daftar fakta, dan ticker bawah berjalan. | `Update regulasi terbaru hari ini` |
| `/cinematic-trailer` | **Trailer Sinematik / Sci-Fi.** Bar letterbox, efek flare cahaya, dan judul dramatis. | `Teaser peluncuran produk baru` |
| `/social-card` | **Kartu Sosial / Kutipan Viral.** Avatar penulis, handle, dan highlight kalimat kunci. | `Satu kebiasaan kecil yang mengubah karier` |
| `/saas-demo` | **Demo UI Aplikasi / SaaS.** Panel UI modern, kotak metrik utama, daftar aksi, dan klik kursor. | `Demo aplikasi kasir otomatis` |
| `/slide-deck` | **Presentasi Multi-Slide.** Transisi antar slide mulus, poin bullet, counter halaman, dan progress bar. | `Presentasi pitch deck 3 slide` |
| `/article-short` | **Ringkasan Artikel / URL.** Progress bar atas, hook pembuka, angka sorotan, dan kesimpulan. | `Ringkasan artikel riset AI terbaru` |

### Engine Penuh & Style Bawaan (10 Style + 1 Alias)

| Skill | Kegunaan | Contoh Prompt |
|---|---|---|
| `/zach-d-films` | **Explainer Kartun 3D (`three.js`).** Karakter & properti 3D, slow-motion benturan, ripple merah, dan caption per kata. *(Alias: `/zach-3d-films`)* | `Could ancient armour stop an arrow?` |
| `/stick-figure` | **Explainer Stick-Figure.** Dunia kartun cerah, karakter ekspresif, transisi cepat (*whip*), musik & SFX dari kode. | `Why did pirates wear eye patches?` |
| `/minimalistic-graphics` | **Seni Garis Hitam-Putih.** Tangga garis tipis, titik putih melompat, dan satu kalimat tenang. | `Every step feels small until you look back` |
| `/map-route` | **Rute Peta 3D.** Kota putih 3D, rute menggambar sendiri, pin lokasi, ETA, dan kartu tujuan. | `Home to the gym, 2.8 km` |
| `/breakdown` | **Exploded View 3D.** Objek terurai lapis demi lapis dengan garis penunjuk dan label komponen. | `My phone, every part labelled` |
| `/graph` | **Grafik Garis Minimal.** Garis mulus menggambar sendiri sambil angka besar menghitung naik/turun. | `0 to 100K followers in 9 months` |
| `/low-poly` | **3D Low-Poly ala PS1.** Tekstur pixel retro, vertex bergoyang, dithering, dan caption kuning. | `The dog who waited at the station for 10 years` |
| `/minecraft` | **Voxel / Blok.** Adegan terbangun blok demi blok dengan tekstur yang digambar dari kode. | `Build a tiny cottage block by block` |
| `/kurzgesagt` | **Vektor Datar Luar Angkasa.** Planet bercahaya, bintang berkedip, dan tag label cerah. | `Do all the planets fit between Earth and the Moon?` |
| `/dan-koe` | **Pohon Garis Hitam-Putih.** Satu titik tumbuh menjadi pohon bercabang dua dengan ujung menyala. | `One choice, then the next` |

![The five styles, one frame each: low-poly, minecraft, zach-3d-films, kurzgesagt, dan-koe](docs/five-styles.jpg)

### Fitur Tambahan Utama
- **Multi-Aspek Rasio (`9:16`, `16:9`, `1:1`):** Semua skill mendukung `9:16` (`1080x1920`), `16:9` (`1920x1080`), dan `1:1` (`1080x1080`) melalui `"aspect_ratio"` di `spec.json` atau flag `--ratio`.
- **Voice Over & Word-Timing Gemini (Bahasa Indonesia & Inggris):**
  - Menggunakan `gemini-3.8-flash-tts` dengan fallback otomatis ke `gemini-2.5-flash-preview-tts` (`kit/tts_gemini.py`) serta alignment per kata (`kit/words.py`) tanpa perlu download model 1 GB.
  - Mendukung **multi API key dipisah koma** dengan rotasi **round-robin** (`GEMINI_API_KEY=key1,key2,key3`), panduan step-by-step mendapatkan API key jika belum diset, **7 pilihan karakter VO** (`anak_laki`, `anak_perempuan`, `laki_dewasa`, `perempuan_dewasa`, `orang_tua_laki`, `orang_tua_perempuan`, `custom`), dan **9 pilihan style** (`ceria`, `berwibawa`, `lucu`, `ekspresif`, `bersemangat`, `explainer`, `story_ceria`, `story_tegang`, `custom`).
  - Opsi lokal gratis (Bahasa Inggris) tetap tersedia via Kokoro + Parakeet (`./install.sh --voice`).
- **Presenter KAIS Bot (`kit/kais_bot.js`):** Opsional di semua quick skill (`"kais_bot": true` atau `--kais-bot`). Posisi default di pojok kanan bawah, bisa berpindah-pindah dengan **animasi api jet & asap di kedua telapak kaki**, gerakan mulut sinkron VO, gerakan tangan halus, dan ekspresi default ceria yang berubah mengikuti naskah.
- **Sumber Materi & Referensi Lengkap (`kit/ingest.py`):** Bisa membaca **URL Web**, **YouTube**, **URL Sosmed Publik** (Reels, TikTok, Threads, Facebook, X via `yt-dlp`), **Upload Video** (`.mp4`, `.mov`, dll.), **PDF**, maupun `report.md` dari `claude-watch-video`, dan menghasilkan `sumber_materi.md` yang hemat token.
- **Auto-Checkpoint untuk Pengguna Claude Free (`kit/checkpoint.py`):** Aktif secara default di `/video-studio`. Menyimpan progres Tahap 0–4 ke `CHECKPOINT-<slug>.md` (API key otomatis disaring) agar user bisa melanjutkan proyek di chat/akun baru cukup dengan mengunggah file checkpoint dan mengetik `lanjutkan proyek`.

### Instalasi
Membutuhkan **ffmpeg**, **Node.js 18+**, dan **Python 3.9+** (opsional `yt-dlp` untuk mengunduh URL sosmed publik):

```bash
git clone https://github.com/masisparmo/claude-animation-skills.git ~/claude-animation-skills
cd ~/claude-animation-skills && ./install.sh
```

Jika hanya memakai Gemini TTS (Bahasa Indonesia & Inggris), cukup jalankan `./install.sh` tanpa `--voice`. Untuk menambah model lokal Kokoro + Parakeet (Bahasa Inggris, ~1 GB):

```bash
./install.sh --voice
```

---

<a id="english"></a>
## 🇬🇧 English

Skills for **Claude Code** and **Claude Free** that create animated videos entirely in code, with no footage needed. Run `/video-studio` (or call any style directly such as `/product-launch`, `/stick-figure`, `/graph`) to get style recommendations, aspect ratio options (`9:16`, `16:9`, `1:1`), video types, Indonesian & English Gemini Voice Over, the **KAIS Bot** presenter overlay, and **auto-checkpointing** across chats/accounts.

### Interactive Wizard (`/video-studio`) & HyperFrames Motion Styles (New)

| Skill | What it makes | Try it with |
|---|---|---|
| `/video-studio` | **Interactive Video Wizard.** Reads your prompt, PDF brochure, Web URL, YouTube, public Social Media URL, or uploaded video; recommends the best styles; asks for **Style**, **Aspect Ratio** (`9:16`, `16:9`, `1:1`), **Video Type** (`Presentasi`, `Penjelasan`, `Berita`, `Cerita`, `Peringatan`, `Nasehat`, `Custom`), **Gemini Voice Over**, **KAIS Bot**, and **Auto-Checkpoint** for Claude Free. | `Make an explainer video from product-brochure.pdf` |
| `/product-launch` | **Product Showcase.** Hero title, SpinKit pulse badge, Animate.css/GSAP feature cards, and CTA. | `Launch our AI camera with 3 key features` |
| `/collage-explainer` | **Editorial Card Collage.** Paper-cut cards animated with Anime.js staggers and GSAP. | `Summarize this week's tech news` |
| `/finance-explainer` | **KPI & Comparison Bars.** Animated progress bars and numbers with Anime.js + GSAP. | `Before vs After ROI comparison` |
| `/science-explainer` | **Step-by-Step Process.** Technical grid, SpinKit wave indicator, and staggered steps. | `How our 3-stage water filter works` |
| `/kinetic-typography` | **Rhythmic Kinetic Text.** Bold punchy typography reveals for hooks, warnings, quotes, or advice. | `Stop waiting. Start building today.` |
| `/news-breakdown` | **Broadcast News Breakdown.** Breaking tag, bold headline, fact cards, and scrolling lower-third ticker. | `Latest regulation update today` |
| `/cinematic-trailer` | **Cinematic / Sci-Fi Trailer.** Letterbox bars, glowing light flare, and dramatic title reveal. | `Teaser for our upcoming launch` |
| `/social-card` | **Viral Social / Quote Card.** Author avatar, handle, and highlighted statement card. | `One small habit that changed my career` |
| `/saas-demo` | **SaaS / App UI Showcase.** Modern dark UI panel, key metric box, action list, and cursor click. | `Demo our automated POS app` |
| `/slide-deck` | **Branded Multi-Slide Deck.** Smooth slide transitions, bullet points, counter, and progress bar. | `3-slide pitch deck presentation` |
| `/article-short` | **Article / URL Summary.** Top progress bar, opening hook, big stat card, and takeaway. | `Summarize this AI research article` |

### Core Engines & Built-in Styles

| Skill | What it makes | Try it with |
|---|---|---|
| `/zach-d-films` | **3D cartoon "what if" explainer (`three.js`).** Slow-motion impacts, red force ripple, and word-timed captions. *(Alias: `/zach-3d-films`)* | `Could ancient armour stop an arrow?` |
| `/stick-figure` | **Stick-figure explainer reel.** Bright cartoon world, whip transitions, 1–2 word captions, and code-generated music + SFX. | `Why did pirates wear eye patches?` |
| `/minimalistic-graphics` | **Black-and-white line art.** Hairline steps rise, one white dot hops up them, with one quiet line of text. | `Every step feels small until you look back` |
| `/map-route` | **3D map route.** White city, self-drawing route, pin drop, ETA countdown, and destination card. | `Home to the gym, 2.8 km` |
| `/breakdown` | **3D exploded view.** Object separates layer by layer with leader lines and labels. | `My phone, every part labelled` |
| `/graph` | **Minimal line graph.** Smooth self-drawing line and counting number. | `0 to 100K followers in 9 months` |
| `/low-poly` | **PS1-era low-poly 3D.** Chunky pixels, wobbly vertices, dithering, and yellow captions. | `The dog who waited at the station for 10 years` |
| `/minecraft` | **Blocky voxel build.** Scene builds block by block with procedural textures. | `Build a tiny cottage block by block` |
| `/kurzgesagt` | **Flat-vector space.** Glowing planets, twinkling stars, and bright label tags. | `Do all the planets fit between Earth and the Moon?` |
| `/dan-koe` | **Black-and-white line art.** A dot grows into a branching hairline tree with lit tips. | `One choice, then the next` |

All quick skills and engines support **`9:16`** (`1080x1920`), **`16:9`** (`1920x1080`), and **`1:1`** (`1080x1080`) via `"aspect_ratio"` in `spec.json` or `--ratio`.

### Install

You need **ffmpeg**, **Node.js 18+**, and **Python 3.9+** (plus optional `yt-dlp` for public social media URLs):

```bash
git clone https://github.com/masisparmo/claude-animation-skills.git ~/claude-animation-skills
cd ~/claude-animation-skills && ./install.sh
```

Voice & word-timing options:
- **Gemini TTS & Alignment (Indonesian & English, no 1 GB download):** Uses `gemini-3.8-flash-tts` with automatic fallback to `gemini-2.5-flash-preview-tts`, interactive persona & style menus, and comma-separated multi-key round-robin (`GEMINI_API_KEY=key1,key2,key3`). Works across all engines and quick skills.
- **Local free voice (English only):** Runs locally with Kokoro + Parakeet (~1 GB of models, downloaded once):

```bash
./install.sh --voice
```

To update later, run `git pull && ./install.sh`.

### How it's built

```
skills/<name>/SKILL.md          what Claude follows: steps, the spec, taste rules
skills/<name>/build.py          spec.json -> template.html -> HyperFrames -> mp4   (all the quick skills)
skills/<name>/template.html     the animation (GSAP, Anime.js, Animate.css, SpinKit, or three.js)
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

### Credits

- [HyperFrames](https://github.com/heygen-com/hyperframes) by HeyGen renders the quick skills.
- [three.js](https://threejs.org) draws the 3D, [GSAP](https://gsap.com) & [Anime.js](https://animejs.com) drive the 2D animation, [Animate.css](https://animate.style) & [SpinKit](https://tobiasahlin.com/spinkit/) provide CSS motion/indicator presets, and [Playwright](https://playwright.dev) runs the engines' headless Chrome.
- The free local voice is [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) and local English word timings come from NVIDIA's Parakeet through [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx).
- Fonts: Inter, Inter Tight, Poppins, JetBrains Mono, Montserrat, and Lora (SIL Open Font License).
- `/zach-d-films` is named after the style of short it makes. It isn't affiliated with Zack D. Films.

Original repo by [Artem Novitckii](https://novitckii.com) (MIT licensed). Extended by [masisparmo](https://github.com/masisparmo/claude-animation-skills).
