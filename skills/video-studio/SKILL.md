---
name: video-studio
description: Master interactive video creation wizard (/video-studio). Use whenever the user uploads a PDF/brochure/document or asks to make an explainer, presentation, news, story, warning, or advice video without specifying a single style. Analyzes the material, recommends the best animation styles, asks for style, aspect ratio (9:16, 16:9, 1:1), video type, and Gemini Voice Over options (persona, style, language, API key), then drafts the script and renders the final MP4.
---

# /video-studio

Guided end-to-end video workflow for **any topic or uploaded file (PDF brochure, doc, notes, URL, or prompt)**.
**Checkpoint otomatis AKTIF secara default** (menggunakan `kit/checkpoint.py`) agar pengguna Claude Free bisa melanjutkan proyek di chat/akun lain kapan saja saat kuota habis.

## Resume Mode (Melanjutkan Proyek dari Checkpoint)
Jika user mengunggah file `CHECKPOINT-<slug>.md` atau mengetik **"lanjutkan proyek"** / **"resume"**:
1. Jalankan `python3 kit/checkpoint.py show CHECKPOINT-<slug>.md` (dan `--key naskah` / `--vo` bila diperlukan).
2. Jangan ulangi pertanyaan yang sudah tercatat di `keputusan`, `vo`, atau `kais_bot`.
3. Langsung lanjutkan dari tahap berikutnya sesuai `tahap` & `next` di checkpoint:
   - `tahap: 0` → lanjut ke **Tahap 1 (Draft & Persetujuan Naskah)**
   - `tahap: 1` → lanjut ke **Tahap 2 (Voice Over & Timing)**
   - `tahap: 2` → lanjut ke **Tahap 3 (Animasi & Preview)**
   - `tahap: 3` → lanjut ke **Tahap 4 (Render Final MP4)**

## Aturan Checkpoint Otomatis (Wajib di Tiap Akhir Tahap)
- Selalu simpan progres menggunakan patch JSON kecil (hemat token):
  `python3 kit/checkpoint.py save CHECKPOINT-<slug>.md patch.json`
- **Jangan pernah** menulis `GEMINI_API_KEY` atau `ELEVENLABS_API_KEY` ke dalam checkpoint (script juga menyaringnya otomatis).
- Setelah menyimpan checkpoint di akhir tiap tahap (0, 1, 2, 3, 4), beri tahu user secara singkat bahwa `CHECKPOINT-<slug>.md` sudah diperbarui dan cantumkan file apa yang perlu diunggah jika ingin melanjutkan di chat/akun baru.

Always follow these steps interactively before rendering:

## Step 0 — Read & Analyze Source Material / Reference
User dapat memberikan sumber berupa:
- **PDF / Dokumen / Teks / Prompt**
- **URL Web** (artikel, blog, landing page produk, berita)
- **URL YouTube**
- **URL Sosmed Publik** (Instagram Reels, TikTok, Threads, Facebook, X)
- **Upload / File Video** (`.mp4`, `.mov`, `.webm`, dll.) atau **`report.md`** (hasil `claude-watch-video`) / **`sumber_materi.md`** (hasil `kit/ingest.py`)

Langkah yang wajib dilakukan:
1. Jika user memberi **URL atau video**, tanyakan dulu:
   **"Sumber ini mau dijadikan apa? (1) Bahan materi/isi, (2) Referensi gaya/alur video, atau (3) Keduanya?"**
2. Ekstrak materi/referensi:
   - Di **Claude Code (lokal)**: jalankan `python3 kit/ingest.py "<url_atau_path_video>" --role <bahan|gaya|keduanya> --out sumber_materi.md` (memakai Gemini multimodal + `yt-dlp` untuk URL sosmed publik). Jika `yt-dlp` gagal karena login wall/private/anti-bot, beritahu user dengan jelas untuk meng-upload file `.mp4`-nya manual atau menempelkan teksnya.
   - Di **Claude Free (web chat)**: jika user memberi PDF, video pendek, `sumber_materi.md`, atau `report.md` (`claude-watch-video`), baca langsung. Jika user memberi URL sosmed/YouTube yang tidak bisa diakses dari sandbox web, beritahu user cara cepatnya: jalankan `python3 kit/ingest.py "<url>"` (atau `claude-watch-video`) di komputernya lalu upload `sumber_materi.md` ke chat.
3. Rangkum poin inti (dan analisis gaya bila `--role gaya` atau `keduanya`) sebelum lanjut ke Step 1.

## Step 1 — Recommend & Ask Animation Style
Based on the user's material, **recommend 2–3 best-fitting styles with a clear 1-line reason** so the user isn't overwhelmed, AND present the full catalog below so they can pick any style:

### A. Explainer & Story Engines (Full Multi-Shot Reels, 20–45s, Word-Timed Captions)
1. **`/stick-figure`** — Kartun stick-figure cerah dengan ekspresi wajah besar, transisi cepat (*whip*), musik & SFX otomatis. *(Cocok: Penjelasan santai, Cerita, Edukasi ringan).*
2. **`/zach-d-films`** *(atau `/zach-3d-films`)* — Animasi 3D kartun (`three.js`) dengan efek slow-motion, simulasi benturan, & caption tegas. *(Cocok: Penjelasan mekanisme/produk, Simulasi "what if", Peringatan).*

### B. HyperFrames, OpenMontage & SaaS/Deck Motion Styles
3. **`/product-launch`** — Showcase produk modern: badge berdenyut, judul hero, kartu fitur animasi, & tombol CTA. *(Cocok: Brosur produk PDF, Presentasi produk, Launch).*
4. **`/collage-explainer`** — Gaya kolase editorial kartu kertas dengan animasi stagger Anime.js. *(Cocok: Berita, Ringkasan brosur, Presentasi multi-poin).*
5. **`/finance-explainer`** — Grafik bar KPI & perbandingan angka animasi Anime.js. *(Cocok: Presentasi bisnis, Perbandingan harga/ROI, Laporan).*
6. **`/science-explainer`** — Alur proses bertahap (*Step 01 → 02 → 03*) dengan grid teknis & indikator SpinKit. *(Cocok: Penjelasan cara kerja sistem/produk/sains).*
7. **`/kinetic-typography`** — Tipografi kinetik tebal & ritmis untuk kalimat-kalimat kuat. *(Cocok: Peringatan, Nasehat, Quote, Hook).*
8. **`/news-breakdown`** — Gaya siaran berita: tag breaking, headline tebal, poin fakta, & ticker bawah berjalan. *(Cocok: Berita, Pengumuman resmi, Peringatan publik).*
9. **`/cinematic-trailer`** — Pembuka trailer sinematik/sci-fi dengan letterbox, efek flare cahaya, & judul dramatis. *(Cocok: Teaser peluncuran, Peringatan dramatis, Pembuka cerita).*
10. **`/social-card`** — Kartu kutipan/postingan media sosial dengan avatar, handle, & highlight kalimat kunci. *(Cocok: Nasehat, Testimoni produk, Opini/Quote).*
11. **`/saas-demo`** — Tampilan UI aplikasi/SaaS modern dengan metrik utama, daftar aksi, & animasi klik kursor. *(Cocok: Demo software/aplikasi, Presentasi fitur digital).*
12. **`/slide-deck`** — Presentasi multi-slide bermerek dengan transisi antar slide, counter halaman, & progress bar. *(Cocok: Presentasi PDF/pitch deck, Materi edukasi terstruktur).*
13. **`/article-short`** — Ringkasan cepat artikel/URL dengan progress bar atas, hook, angka sorotan, & kesimpulan. *(Cocok: Ringkasan artikel/dokumen panjang menjadi video singkat).*

### C. Specialized Visual Styles (Quick Specs)
14. **`/breakdown`** — Tampilan 3D meledak (*exploded view*) dengan garis label per komponen. *(Cocok: Bedah fitur/komponen produk fisik).*
15. **`/graph`** — Grafik garis minimal dengan angka besar yang menghitung naik/turun. *(Cocok: Pertumbuhan user, statistik, pencapaian).*
16. **`/map-route`** — Peta kota 3D dengan rute yang menggambar sendiri & kartu tujuan. *(Cocok: Lokasi toko/acara, rute perjalanan).*
17. **`/kurzgesagt`** — Vektor datar bertema luar angkasa/infografis warna cerah & label tag. *(Cocok: Edukasi sains, perbandingan skala).*
18. **`/low-poly`** — 3D retro ala PS1 dengan tekstur pixel & nuansa emosional. *(Cocok: Cerita, atmosfer nostalgia).*
19. **`/minecraft`** — Animasi voxel/blok membangun objek lapis demi lapis. *(Cocok: Cerita kreatif, pembangunan bertahap).*
20. **`/minimalistic-graphics`** — Seni garis hitam-putih minimalis dengan titik yang melompat naik. *(Cocok: Nasehat, refleksi, motivasi).*
21. **`/dan-koe`** — Seni garis hitam-putih pohon keputusan bercabang yang menyala. *(Cocok: Nasehat, filosofi, pengambilan keputusan).*

## Step 2 — Ask Aspect Ratio
Ask the user to pick one:
1. **`9:16`** (`1080x1920`) — Vertikal (Instagram Reels, TikTok, YouTube Shorts) *(default)*
2. **`16:9`** (`1920x1080`) — Landscape (YouTube, Presentasi, Website)
3. **`1:1`** (`1080x1080`) — Persegi (Feed Instagram, LinkedIn)

## Step 3 — Ask Video Type (Jenis Video)
Ask the user to pick one (this shapes the script structure, tone, and pacing):
1. **Presentasi** — Terstruktur: pembuka/masalah, 3–4 poin utama/fitur, kesimpulan + CTA.
2. **Penjelasan** — Edukatif: hook pertanyaan, miskonsepsi/masalah, cara kerja, payoff.
3. **Berita** — Lugas & informatif: headline utama, fakta 5W+1H, dampak.
4. **Cerita** — Naratif: pengenalan, konflik/kejadian, klimaks, resolusi.
5. **Peringatan** — Tegas & urgensi tinggi: bahaya/risiko, alasan, langkah pencegahan.
6. **Nasehat** — Reflektif & tenang: observasi, insight/pesan moral, ajakan berubah.
7. **Custom** — User bebas menentukan format/nada sendiri.

## Step 4 — Voice Over & Gemini API Key
Ask the user:
1. **Bahasa:** `id` (Bahasa Indonesia) atau `en` (English) — atau `auto`.
2. **Provider VO:**
   - **Gemini TTS (`gemini-3.8-flash-tts` → fallback `gemini-2.5-flash-preview-tts`)** *(Direkomendasikan untuk Bahasa Indonesia & Inggris, tanpa download model 1 GB)*.
   - Atau **Kokoro** (gratis lokal, English only), **ElevenLabs**, **rekaman user sendiri**, atau **tanpa VO**.
3. Jika memilih **Gemini TTS**, tanyakan:
   - **Karakter VO (`--persona`):**
     1. Anak laki-laki (`anak_laki`)
     2. Anak perempuan (`anak_perempuan`)
     3. Laki-laki dewasa (`laki_dewasa`)
     4. Perempuan dewasa (`perempuan_dewasa`)
     5. Orang tua laki-laki (`orang_tua_laki`)
     6. Orang tua perempuan (`orang_tua_perempuan`)
     7. Custom (mis. `"suara robot"`)
   - **Style Penyampaian (`--style`):**
     1. Ceria (`ceria`)
     2. Berwibawa (`berwibawa`)
     3. Lucu (`lucu`)
     4. Ekspresif (`ekspresif`)
     5. Bersemangat (`bersemangat`)
     6. Explainer (`explainer`)
     7. Story teller ceria (`story_ceria`)
     8. Story teller tegang (`story_tegang`)
     9. Custom
   - **Gemini API Key:** Cek env/`GEMINI_API_KEY` atau `.env`. Jika belum ada, tampilkan panduan step-by-step (`https://aistudio.google.com/apikey` → login Google → klik *Create API key* → copy; mendukung banyak key dipisah koma `key1,key2,key3` untuk round-robin) lalu minta user memasukkan API key-nya.

## Step 5 — Optional Presenter: KAIS Bot
Ask the user: **"Apakah ingin menambahkan presenter animasi KAIS Bot di video?"** (`Ya` / `Tidak`).
If **Ya**, configure `"kais_bot"` in `spec.json` (works on ALL HyperFrames quick skills):
- **Posisi default:** `bottom-right` (pojok kanan bawah), bisa berpindah fleksibel lewat `moves` (mis. `[{"t": 2.2, "to": "bottom-left", "dur": 0.9}, {"t": 4.5, "to": "bottom-right", "dur": 0.9}]` atau preset `bottom-right`, `bottom-left`, `center-right`, `center-left`, `top-right`, `top-left`, `center`, atau koordinat `[x%, y%]`).
- **Saat berpindah:** otomatis menampilkan **animasi api jet + kepulan asap di kedua telapak kaki** dan gesture `fly` dengan kemiringan badan natural.
- **Mulut sinkron VO:** otomatis membaca amplitudo audio VO (30 fps) agar gerakan mulut sinkron dengan suara.
- **Ekspresi & Gesture Dinamis:** default `happy` (ceria), otomatis berubah sesuai naskah (`happy`, `enthusiastic`, `serious`, `surprised`, `confused`, `laughing`, `neutral`) dan bisa juga diatur presisi lewat array `cues` (`[{"t": 0, "expression": "happy", "gesture": "wave"}, {"t": 2.0, "expression": "serious", "gesture": "point-left"}]`).

## Step 6 — Draft Script → Confirm → Render (dengan Checkpoint Tahap 0–4)
1. **Checkpoint Tahap 0:** Setelah Step 0–5 disepakati, simpan keputusan (`judul`, `slug`, `tahap: 0`, `keputusan`, `vo`, `kais_bot`, `sumber_fakta`, `next`) ke `CHECKPOINT-<slug>.md`.
2. **Tahap 1 (Naskah):** Tampilkan draf naskah VO + ringkasan visual yang akan dibuat sesuai Style, Rasio, dan Jenis Video pilihan user. Setelah disetujui, simpan checkpoint `tahap: 1` (termasuk `naskah.scenes` & `unggah_berikutnya`).
3. **Tahap 2 (Voice Over & Timing):** Generate VO (`kit/tts_gemini.py` / provider pilihan) & word timings (`kit/words.py`), lalu simpan checkpoint `tahap: 2` (cantumkan `audio/vo.wav` di `files` & `unggah_berikutnya`).
4. **Tahap 3 (Animasi & Preview):**
   - Untuk **Quick Skills / HyperFrames Styles**: tulis `<name>.json` (sertakan `"aspect_ratio"`, `"voiceover": {"text": ..., "persona": ..., "style": ..., "lang": ...}`, dan opsional `"kais_bot": true` atau objek konfigurasi `kais_bot` dengan `moves` & `cues`), cek preview (`--snap`) bila perlu, simpan checkpoint `tahap: 3`.
   - Untuk **`/stick-figure`**: siapkan folder proyek, `script.json`, `shots.js`, cek stills, simpan checkpoint `tahap: 3`.
   - Untuk **`/zach-d-films`**: ikuti alur `skills/zach-d-films/SKILL.md` dengan `kit/tts_gemini.py` + `kit/words.py --aligner gemini`, cek stills, simpan checkpoint `tahap: 3`.
5. **Tahap 4 (Render Final MP4):**
   - Render final (`python3 skills/<skill>/build.py <name>.json` atau `ASPECT_RATIO=<ratio> bash skills/stick-figure/engine/make.sh <folder> gemini`).
   - Simpan checkpoint `tahap: 4` dan serahkan path file `.mp4`, `.sheet.jpg`, serta `CHECKPOINT-<slug>.md` ke user.
