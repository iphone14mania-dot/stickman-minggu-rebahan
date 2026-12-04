# Rencana Hari Minggu — animasi stickman

Film stickman 9:16 (~76 detik): rencana hari Minggu yang selalu berakhir cuma rebahan.
Semua digambar dengan canvas 2D di [main.js](main.js), tanpa library.

## Isi

- `index.html`, `style.css`, `main.js` — pemutar dan animasinya.
- `tools/gen_vo.py` — pembuat voice over (TTS neural Indonesia) + `audio/timing.json`.
- `.github/workflows/vo.yml` — menjalankan pembuat VO, lalu meng-commit `audio/`.

## VO (suara narasi)

Suara narasi memakai file MP3 asli dari `audio/`:

- narator: `id-ID-ArdiNeural`
- tokoh: `id-ID-GadisNeural` (pitch dinaikkan)

Kalau `audio/timing.json` belum ada, pemutar otomatis memakai suara bawaan HP
(Web Speech). Badge di pojok kanan atas menunjukkan sumber suara yang dipakai.

Membuat ulang VO: ubah teks di `tools/gen_vo.py`, push, lalu tunggu workflow
**VO** selesai. Hasilnya ter-commit otomatis ke `audio/`.
