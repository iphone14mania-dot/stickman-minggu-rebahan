#!/usr/bin/env python3
"""
Generate VO (voice over) untuk film stickman "Rencana Hari Minggu".

Dijalankan di GitHub Actions (lihat .github/workflows/vo.yml).
Hasil: audio/vo-00.mp3 ... audio/vo-27.mp3 dan audio/timing.json
yang dibaca oleh main.js untuk menyinkronkan narasi dengan animasi.

Suara dipilih dari katalog edge-tts (TTS neural Microsoft). Pilihan aktif
diatur lewat env VOICE_NARR / VOICE_CHAR / VOICE_RATE, atau dengan mengubah
VOICES di bawah. Contoh suara lain: python tools/gen_vo.py --samples
"""
import asyncio, json, os, re, struct, subprocess, sys, shutil

TOTAL = 76.5          # durasi film (detik)
GAP = 0.30            # jeda antar kalimat
OUT = "audio"

# Kandidat suara: kunci -> (voice, rate, pitch, label, cocok untuk)
VOICES = {
    "ardi":    ("id-ID-ArdiNeural", "+0%", "+0Hz", "Ardi — pria, kalem & jelas", "narator netral, seperti teman cerita"),
    "ardi-sp": ("id-ID-ArdiNeural", "+6%", "+12Hz", "Ardi ceria — pria, agak cepat & tinggi", "narator komedi ringan"),
    "gadis":   ("id-ID-GadisNeural", "+0%", "+0Hz", "Gadis — wanita, ramah", "narator hangat"),
    "gadis-cepat": ("id-ID-GadisNeural", "+14%", "+20Hz", "Gadis cepat — wanita, tempo naik", "narator cadel komedi"),
    "gadis-tinggi": ("id-ID-GadisNeural", "+6%", "+45Hz", "Gadis tinggi — wanita, pitch naik", "suara tokoh (lebay)"),
    "ardi-tinggi": ("id-ID-ArdiNeural", "+8%", "+70Hz", "Ardi tinggi — pria, pitch dinaikkan", "suara tokoh (muda, agak culun)"),
    "osman":   ("ms-MY-OsmanNeural", "+0%", "+0Hz", "Osman — pria Melayu", "alternatif logat Melayu"),
}
NARR_VOICES = ["ardi", "ardi-sp", "gadis", "gadis-cepat", "osman"]
CHAR_VOICES = ["ardi-tinggi", "gadis-tinggi", "gadis"]
# Suara yang dipakai film (bisa ditimpa env)
NARR = os.environ.get("VOICE_NARR", "ardi")
CHAR = os.environ.get("VOICE_CHAR", "ardi-tinggi")
ONLY = os.environ.get("ONLY", "")  # daftar indeks baris, mis. "7,15,25"


def vconf(key):
    if key in VOICES:
        return VOICES[key][:3]
    # izinkan nama voice mentah, mis. VOICE_NARR=id-ID-GadisNeural
    return (key, "+0%", "+0Hz")

# (waktu mulai di skrip, teks, 'narr'|'char')
CUES = [
    (0.0,  "Pernah nggak punya segudang rencana hari Minggu...", "narr"),
    (2.9,  "lalu sadar matahari sudah terbenam?", "narr"),
    (5.2,  "Sabtu malam, si tokoh menyusun rencana luar biasa.", "narr"),
    (8.7,  "Jogging, bersihin kamar, belanja, baca buku, hidup sehat.", "narr"),
    (12.4, "Sampai alarm jam 6 dipasang.", "narr"),
    (15.2, "Minggu pagi, alarm bunyi.", "narr"),
    (17.4, "Dia buka mata, lihat jam, lalu berkata...", "narr"),
    (20.2, "Lima menit lagi deh.", "char"),
    (22.2, "Lima menit jadi satu jam.", "narr"),
    (24.2, "Bangun-bangun langsung buka HP.", "narr"),
    (27.2, "Niatnya scrolling sebentar.", "narr"),
    (29.4, "Tiba-tiba sudah jam 11 siang.", "narr"),
    (31.6, "Lapar, akhirnya pesan makanan.", "narr"),
    (34.0, "Habis makan, ngantuk luar biasa.", "narr"),
    (37.4, "Dia pun berkata...", "narr"),
    (38.7, "Rebahan sebentar nggak masalah.", "char"),
    (42.0, "Pas buka mata, kamar sudah gelap.", "narr"),
    (45.7, "Jam enam sore!", "narr"),
    (48.7, "Jogging gagal.", "narr"),
    (50.0, "Kamar berantakan.", "narr"),
    (51.8, "Buku belum dibuka.", "narr"),
    (53.2, "Mandi pun belum.", "narr"),
    (57.0, "Dia ambil HP, buka kalender.", "narr"),
    (61.2, "Besok hari Senin.", "narr"),
    (63.0, "Dengan penyesalan, dia berkata...", "narr"),
    (65.2, "Nggak apa-apa, minggu depan gue mulai.", "char"),
    (67.7, "Kalimat itu sudah tiga bulan dia ucapkan.", "narr"),
    (72.3, "Dan minggu depan... dia ulang lagi.", "narr"),
]


def clean(s: str) -> str:
    s = s.replace("\u201c", "").replace("\u201d", "").replace("\u2026", ", ")
    s = re.sub(r"[^\x00-\x7F]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def norm(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def mp3_duration(path: str) -> float:
    """Durasi mp3 dari frame header (tanpa dependency)."""
    data = open(path, "rb").read()
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                              "-of", "csv=p=0", path], capture_output=True, text=True, check=True)
        return float(out.stdout.strip())
    except Exception:
        pass
    # fallback: hitung frame
    i, total, bitrates = 0, 0.0, {1: 32, 2: 40, 3: 48, 4: 56, 5: 64, 6: 80, 7: 96,
                                  8: 112, 9: 128, 10: 160, 11: 192, 12: 224, 13: 256, 14: 320}
    rates = {0: 44100, 1: 48000, 2: 32000}
    while i < len(data) - 4:
        if data[i] == 0xFF and (data[i + 1] & 0xE0) == 0xE0:
            h = struct.unpack(">I", data[i:i + 4])[0]
            br_idx = (h >> 12) & 0xF
            sr_idx = (h >> 10) & 0x3
            pad = (h >> 9) & 0x1
            if br_idx in bitrates and sr_idx in rates:
                sr = rates[sr_idx]
                br = bitrates[br_idx] * 1000
                spf = 1152 if ((h >> 19) & 0x3) != 3 else 576
                total += spf / sr
                i += int((144 * br) / sr) + pad
                continue
        i += 1
    return total


async def synth(text: str, voice: str, pitch: str, rate: str, out: str) -> bool:
    try:
        import edge_tts
    except ImportError:
        print("edge-tts belum terpasang", file=sys.stderr)
        return False
    try:
        await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(out)
        ok = os.path.getsize(out) > 1500
        if not ok:
            print(f"  ! hasil terlalu kecil: {out}", file=sys.stderr)
        return ok
    except Exception as e:
        print(f"  ! gagal {voice}: {e}", file=sys.stderr)
        return False


SAMPLE_LINES = [
    (0, "Pernah nggak punya segudang rencana hari Minggu..."),
    (15, "Dan minggu depan... dia ulang lagi."),
]
SAMPLE_CHAR = [
    (75, "Lima menit lagi deh."),
    (155, "Nggak apa-apa, minggu depan gue mulai."),
]


async def make_samples():
    """Contoh suara tiap kandidat, untuk dipilih sebelum membuat VO penuh."""
    d = os.path.join(OUT, "samples")
    os.makedirs(d, exist_ok=True)
    for f in os.listdir(d):
        if f.endswith(".mp3"):
            os.remove(os.path.join(d, f))

    async def run(keys, lines, tag):
        rows = []
        for key in keys:
            voice, rate, pitch, label, use = VOICES[key]
            got = []
            for idx, text in lines:
                fn = os.path.join(d, f"{key}-{idx}.mp3")
                if not await synth(clean(text), voice, pitch, rate, fn):
                    print(f"! gagal contoh {key}", file=sys.stderr)
                    continue
                got.append({"file": f"samples/{key}-{idx}.mp3", "dur": round(mp3_duration(fn), 2)})
            print(f"{tag} {key:14s} {voice:22s} {rate:5s} {pitch:6s} {len(got)} contoh")
            rows.append({"key": key, "label": label, "use": use, "voice": voice,
                         "env": "VOICE_NARR" if tag == "narr" else "VOICE_CHAR", "files": got})
        return rows

    narr = await run(NARR_VOICES, SAMPLE_LINES, "narr")
    char = await run(CHAR_VOICES, SAMPLE_CHAR, "char")

    html = ["""<!DOCTYPE html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Contoh suara VO</title><style>
body{margin:0;padding:20px 14px 40px;background:#12121a;color:#fff;font-family:-apple-system,system-ui,sans-serif}
h1{font-size:19px;margin:22px 0 4px}h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;opacity:.55;margin:26px 0 10px}
p.sub{font-size:13px;opacity:.65;margin:0 0 8px}
.card{background:#1e1e2b;border-radius:14px;padding:14px;margin-bottom:12px}
.n{font-size:15px;font-weight:700}.u{font-size:12px;color:#ffd640;margin:2px 0 4px}
audio{width:100%;margin-top:8px}
code{font-size:12px;color:#9fd3ff}</style></head><body>
<h1>Contoh suara VO</h1>
<p class="sub">Dengarkan, lalu pilih satu narator dan satu suara tokoh. Kode di tiap kartu dipakai untuk mengganti suara film.</p>"""]
    for title, rows in (("Narator", narr), ("Tokoh (dialog)", char)):
        html.append(f"<h2>{title}</h2>")
        for r in rows:
            html.append(f'<div class="card"><div class="n">{r["label"]}</div><div class="u">{r["use"]} &middot; {r["voice"]}</div>')
            for f in r["files"]:
                html.append(f'<audio controls preload="none" src="{f["file"]}"></audio>')
            html.append(f'<div style="margin-top:6px"><code>{r["env"]}={r["key"]}</code></div></div>')
    html.append("</body></html>")
    with open(os.path.join(OUT, "samples.html"), "w", encoding="utf-8") as f:
        f.write("\n".join(html))
    with open(os.path.join(d, "list.json"), "w", encoding="utf-8") as f:
        json.dump({"narr": narr, "char": char}, f, ensure_ascii=False, indent=1)
    print(f"halaman contoh: {OUT}/samples.html")


async def main():
    os.makedirs(OUT, exist_ok=True)
    only = [int(x) for x in ONLY.split(",") if x.strip().isdigit()]
    if not only:
        for f in os.listdir(OUT):
            if f.startswith("vo-") and f.endswith(".mp3"):
                os.remove(os.path.join(OUT, f))
    old = {}
    tp = os.path.join(OUT, "timing.json")
    if only and os.path.exists(tp):
        try:
            for it in json.load(open(tp, encoding="utf-8"))["items"]:
                old[it["file"]] = it
        except Exception:
            old = {}

    vn, rn, pn = vconf(NARR)
    vc, rc, pc = vconf(CHAR)
    print(f"narator: {NARR} = {vn} {rn} {pn}")
    print(f"tokoh  : {CHAR} = {vc} {rc} {pc}")
    print(f"baris  : {'semua' if not only else only}")

    items = []
    for i, (t0, text, kind) in enumerate(CUES):
        fn = os.path.join(OUT, f"vo-{i:02d}.mp3")
        if only and i not in only:
            prev = old.get(f"vo-{i:02d}.mp3")
            items.append({"file": f"vo-{i:02d}.mp3", "text": text, "kind": kind,
                          "dur": prev["dur"] if prev else 2.0})
            continue
        voice, rate, pitch = (vc, rc, pc) if kind == "char" else (vn, rn, pn)
        ok = await synth(clean(text), voice, pitch, rate, fn)
        if not ok:
            # coba sekali lagi dengan suara narator
            voice, rate, pitch = vn, rn, pn
            ok = await synth(clean(text), voice, pitch, rate, fn)
        if not ok:
            raise SystemExit(f"gagal membuat VO untuk baris {i}")
        d = mp3_duration(fn)

        # Kalau terlalu panjang untuk slotnya, minta versi lebih cepat (sekali)
        slot = (CUES[i + 1][0] - t0) if i + 1 < len(CUES) else (TOTAL - t0)
        if d > slot * 1.1 and d > 1.2:
            rate2 = f"+{int(min(40, round((d / max(0.5, slot) - 1) * 70)))}%"
            fn2 = fn + ".fast.mp3"
            if await synth(clean(text), voice, pitch, rate2, fn2):
                d2 = mp3_duration(fn2)
                if d2 < d:
                    shutil.move(fn2, fn)
                    d = d2
                    print(f"  baris {i}: dipercepat {rate2} -> {d:.2f}s (slot {slot:.2f}s)")
                else:
                    os.remove(fn2)
        print(f"vo-{i:02d} {kind:4s} {d:5.2f}s  {text[:52]}")
        items.append({"file": f"vo-{i:02d}.mp3", "text": text, "kind": kind, "dur": round(d, 3)})

    # posisi mulai: sesuai skrip, digeser maju kalau suara sebelumnya belum selesai
    starts, cur = [], 0.0
    for i in range(len(CUES)):
        s = max(CUES[i][0], cur)
        starts.append(round(s, 3))
        cur = s + items[i]["dur"] + GAP
    natural = round(cur + 0.9, 3)

    meta = {
        "total": TOTAL,
        "natural": natural,
        "voices": {"narr": NARR, "char": CHAR, "narr_raw": vn, "char_raw": vc},
        "items": [{**it, "start": starts[i]} for i, it in enumerate(items)],
    }
    with open(os.path.join(OUT, "timing.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    print(f"{len(items)} baris VO, total suara {sum(i['dur'] for i in items):.1f}s, narasi berakhir {natural:.1f}s (film {TOTAL}s)")


if __name__ == "__main__":
    if "--samples" in sys.argv:
        asyncio.run(make_samples())
    else:
        asyncio.run(main())
