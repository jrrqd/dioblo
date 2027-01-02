# E07 · Konsistensi perlengkapan Pemburu

[Penampil lokal](index.html) membaca hasil di output/e07. Versi mandiri ada di `output/Dioblo-E07.html`. Kiri E06, kanan E07. Pilih set, **8 arah**, **Semua aksi** dan **Putar**. Matikan **Perbesar** untuk melihat seluruh busur dan anak panah.

- Alas Purwo dan Garuda — [belakang](garuda.png), [jalan](run.png), [serangan samping](purwo.png), [diagonal](diagonal.png), [dash](roll.png)
- Warisan Rimba — [diam](back.png), [jalan](walk.png), [bidik](attack.png), [mantra](cast.png), [dash](dash.png), [hit](hurt.png), [gugur](dead.png)
- [Baju Kelam](leather.png), [gada](gada.png), [pukulan](smash.png), [sumpit](sumpit.png), [panah](bow.png), [jimat](jimat.png)

## Perubahan

Alas Purwo memakai pose serang bersih, genggaman dan sudut bidik yang sama dengan busur lain. Inlay hijau mengikuti lengkung bilah. Garuda memakai ukuran, ketebalan dan posisi tameng kulit dengan ornamen sayap tersendiri. Tali belakang mengikuti titik pemasangan di atas baju. Baju biasa dan Baju Kelam memakai tekstur batik, sabuk dan panel kain dari atlas E02. Topi tetap berupa hiasan kepala ringan agar tidak menutupi wajah. Tidak ada perubahan statistik, mekanik serangan atau aset unduhan baru untuk game.

## Pemeriksaan lokal

Enam kombinasi awal menggunakan hasil E06. Dua kombinasi tambahan direkam dengan renderer E06 sebelum perubahan. Pertahankan folder before di output/e07. Dari root dengan Playwright, Chrome dan BASE_URL lokal, jalankan `node tools/e01-browser.cjs --e07=rimba` lalu ulangi dengan alt, bow dan relic. Buat dan uji penampil melalui `node tools/e07-pack.cjs` dan `node tools/e07-check.cjs`.

- 8 kombinasi × 2 gender × 8 arah × 24 sampel = 3.072 pasangan. Tidak ada sprite kosong atau tepi terpotong. Cakupan waktu terdiri dari diam 4, jalan 4, serang 5, mantra 5, dash 3, hit 1 dan gugur 2.
- 1.188 pasangan memiliki kurang dari 40 piksel yang melewati ambang beda alfa atau kanal hijau, termasuk 21 tanpa piksel yang melewati ambang. Ini ukuran perubahan dan bukan penilaian kualitas. Sebagian perlengkapan E06 dipertahankan.
- `node tools/e07-swap.cjs` memeriksa 18 item dasar dan 2 legendaris satu per satu. 4.000 siklus pasang, pakai ulang, lepas pada lima orientasi sumber dan 2.400 pemeriksaan tiga arah cermin. Pengujian memeriksa atlas, pivot serta cache. Bagian yang tertutup tubuh dapat tidak terlihat.
- Lulus hero-motion-test, phase2-visual-test, release-surfaces-test, wardrobe-browser, hero-atlas-browser dan hunter-base-browser.

Inspeksi manual memakai sampel. Belum menguji seluruh kombinasi acak atau Android fisik. E08 menunggu tinjauan.
