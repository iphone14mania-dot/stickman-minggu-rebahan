#!/usr/bin/env python3
"""
Generate VO (voice over) untuk film stickman "Rencana Hari Minggu".

Dijalankan di GitHub Actions (lihat .github/workflows/vo.yml).
Hasil: audio/vo-00.mp3 ... audio/vo-27.mp3 dan audio/timing.json
yang dibaca oleh main.js untuk menyinkronkan narasi dengan animasi.

Dipakai TTS neural Microsoft (edge-tts), suara Indonesia:
  - id-ID-ArdiNeural  -> narator (pria)
  - id-ID-GadisNeural -> tokoh (wanita, pitch dinaikkan)
"""
import asyncio, json, os, re, struct, subprocess, sys, shutil

TOTAL = 76.5          # durasi film (detik)
GAP = 0.30            # jeda antar kalimat
OUT = "audio"
VOICE_NARR = "id-ID-ArdiNeural"
VOICE_CHAR = "id-ID-GadisNeural"

# (waktu mulai di skrip, teks, 'narr'|'char')
CUES = [
    (0.0,  "Pernah nggak, hari Minggu lu punya segudang rencana...", "narr"),
    (3.3,  "tapi tiba-tiba sadar, matahari sudah terbenam?", "narr"),
    (5.2,  "Sabtu malam, si tokoh sudah menyusun rencana luar biasa.", "narr"),
    (8.7,  "Besok mau jogging, bersihin kamar, belanja, baca buku, bahkan mulai hidup sehat.", "narr"),
    (13.0, "Dia sampai memasang alarm jam 6 pagi.", "narr"),
    (15.2, "Minggu pagi, alarm berbunyi.", "narr"),
    (17.4, "Dia membuka mata, melihat jam, lalu berkata...", "narr"),
    (20.2, "Lima menit lagi deh.", "char"),
    (22.2, "Lima menit berubah jadi satu jam.", "narr"),
    (24.2, "Begitu bangun, dia langsung mengambil HP dan membuka media sosial.", "narr"),
    (27.2, "Niatnya cuma scrolling sebentar.", "narr"),
    (29.4, "Tapi tiba-tiba sudah jam 11 siang.", "narr"),
    (31.6, "Perut lapar, akhirnya pesan makanan.", "narr"),
    (34.0, "Setelah makan, muncul rasa kantuk yang luar biasa.", "narr"),
    (37.4, "Dia pun berkata...", "narr"),
    (38.7, "Rebahan sebentar nggak bakal masalah.", "char"),
    (42.0, "Ketika membuka mata lagi, suasana kamar sudah gelap.", "narr"),
    (45.7, "Dia melihat jam menunjukkan pukul 6 sore.", "narr"),
    (48.7, "Jogging gagal.", "narr"),
    (50.0, "Kamar masih berantakan.", "narr"),
    (51.8, "Buku belum dibuka.", "narr"),
    (53.2, "Bahkan mandi pun belum.", "narr"),
    (57.0, "Dia terdiam beberapa detik, lalu mengambil HP dan membuka kalender.", "narr"),
    (61.2, "Besok hari Senin.", "narr"),
    (63.0, "Dengan penuh penyesalan, dia berkata...", "narr"),
    (65.2, "Nggak apa-apa, minggu depan gue mulai.", "char"),
    (67.7, "Padahal, kalimat itu sudah dia ucapkan selama tiga bulan berturut-turut.", "narr"),
    (72.3, "Dan yang lebih parah... minggu depan, dia bakal mengulanginya lagi.", "narr"),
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


async def main():
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.startswith("vo-") and f.endswith(".mp3"):
            os.remove(os.path.join(OUT, f))

    items = []
    for i, (t0, text, kind) in enumerate(CUES):
        fn = os.path.join(OUT, f"vo-{i:02d}.mp3")
        voice = VOICE_CHAR if kind == "char" else VOICE_NARR
        pitch = "+40Hz" if kind == "char" else "+0Hz"
        rate = "+0%"
        ok = await synth(clean(text), voice, pitch, rate, fn)
        if not ok:
            # coba sekali lagi dengan suara lain
            voice = VOICE_NARR if kind == "char" else VOICE_CHAR
            ok = await synth(clean(text), voice, "+0Hz", rate, fn)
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
    fade_at = round(max(TOTAL - 0.6, natural - 3.5), 3)

    meta = {
        "total": TOTAL,
        "natural": natural,
        "voices": {"narr": VOICE_NARR, "char": VOICE_CHAR},
        "items": [{**it, "start": starts[i]} for i, it in enumerate(items)],
    }
    with open(os.path.join(OUT, "timing.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    print(f"{len(items)} baris VO, total suara {sum(i['dur'] for i in items):.1f}s, narasi berakhir {natural:.1f}s (film {TOTAL}s)")


if __name__ == "__main__":
    asyncio.run(main())
