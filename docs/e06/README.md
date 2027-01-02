# E06 · Pemburu

[Penampil lokal](index.html) membaca output/e06. Versi mandiri ada di `output/Dioblo-E06.html`. Untuk melihat siklus lengkap pilih **8 arah**, **Semua aksi**, lalu **Putar**. Matikan **Perbesar** untuk melihat ujung senjata. Sisi kiri setiap pasangan adalah E05.

| Perlengkapan | Perbandingan |
| --- | --- |
| Warisan Rimba | [Diam](back.png) · [Jalan](walk.png) · [Bidik](attack.png) · [Mantra](cast.png) · [Dash](dash.png) · [Hit](hurt.png) · [Gugur](dead.png) |
| Gada dan Baju Kelam | [Jalan](gada.png) · [Serang](smash.png) |
| Sumpit dan jimat | [Serang](sumpit.png) |
| Panah dan Kalung Roh | [Serang belakang](bow.png) |
| Warisan Rimba dan Jimat Roh | [Depan](jimat.png) |

## Gerak dan bahan

Sudut bawa mengikuti langkah, ruang ke lantai, tangan dan pose. Posisi sumpit saat membidik mengikuti mulut serta pergelangan. Gada memakai kepala logam berusuk dan pegangan kayu. Tameng memiliki tepi tebal dan tali. Kain, sabuk dan liontin mengikuti gerakan tubuh. Pengolahan berlangsung pada pembuatan pose cache. Tidak ada atlas tambahan atau perubahan mekanik tempur. Item legendaris tetap memakai jalur khusus.

## Pengujian Chrome lokal

Dari root Dioblo dengan Playwright dan BASE_URL lokal. Baseline E05 Rimba disalin dari output/e05/after. Dua pasangan lain direkam pada E05 sebelum perubahan renderer. Pertahankan direktori before, before-alt dan before-bow.

1. Jalankan `node tools/e01-browser.cjs --e06=rimba`, lalu ulangi untuk `--e06=alt` dan `--e06=bow`. Capture mencakup 6 set × 2 gender × 8 arah × 24 sampel. Semua indeks pose, arah cermin dan batas frame lulus. Sampel terdiri dari 4 waktu diam, 4 langkah, 5 serang, 5 mantra, 3 dash, 1 hit dan 2 gugur.
2. `node tools/hunter-carry-test.mjs` memverifikasi kesamaan daftar item E05 dan E06, cakupan 18 item dasar yang diizinkan dan 32 pemeriksaan matematika arah serta genggaman sumpit.
3. `node tools/e06-pack.cjs` lalu `node tools/e06-check.cjs` memverifikasi penampil dan 2.304 pasangan berisi sprite. Ada 16 pasangan dengan perubahan kecil di bawah 40 piksel menurut ambang alfa atau kanal hijau, minimum 13 piksel. Jumlah piksel berubah adalah diagnostik. Tidak ada pasangan identik menurut metrik ini.
4. Regresi hero-motion-test, phase2-visual-test, wardrobe-browser, hero-atlas-browser, hunter-base-browser dan release-surfaces-test lulus.

Inspeksi visual dilakukan pada sampel. Pengujian otomatis tidak membuktikan setiap detail anatomi atau setiap kombinasi acak. Aksesori dapat tertutup tangan atau tubuh. Android fisik belum diuji. E07 menunggu review.
