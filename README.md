# Rencana Hari Minggu — animasi stickman

Film stickman 9:16 (~76 detik): rencana hari Minggu yang selalu berakhir cuma rebahan.
Semua digambar dengan canvas 2D di [main.js](main.js), tanpa library.

## Isi

- `index.html`, `style.css`, `main.js` — pemutar dan animasinya.
- `tools/gen_vo.py` — pembuat voice over (TTS neural Indonesia) + `audio/timing.json`.
- `.github/workflows/vo.yml` — menjalankan pembuat VO, lalu meng-commit `audio/`.

## VO (suara narasi)

Suara narasi memakai file MP3 asli dari `audio/`:

- narator: `id-ID-ArdiNeural` (kunci `ardi`)
- tokoh: `id-ID-ArdiNeural` pitch dinaikkan (kunci `ardi-tinggi`)

Buka `audio/samples.html` untuk mendengarkan contoh tiap suara kandidat
(narator dan tokoh), lalu pilih satu.

Kalau `audio/timing.json` belum ada, pemutar otomatis memakai suara bawaan HP
(Web Speech). Badge di pojok kanan atas menunjukkan sumber suara yang dipakai.

Membuat ulang VO:

- Semua baris: ubah teks di `tools/gen_vo.py`, push, lalu tunggu workflow **VO**.
- Ganti suara saja: jalankan workflow **VO** lewat *Run workflow*, isi
  `voice_narr` / `voice_char` (mis. `gadis-cepat` + `gadis-tinggi`).
- Ulang beberapa baris: isi `only` dengan nomor barisnya (mis. `7,15,25`).

Hasilnya ter-commit otomatis ke `audio/`.
