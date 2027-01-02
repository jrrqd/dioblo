# E08 · Pemburu

[Penampil lokal](index.html) menggunakan output/e08. Versi mandiri ada di `output/Dioblo-E08.html`. Panel kiri tiap pasangan adalah E07. Pilih **8 arah**, **Semua aksi**, dan **Putar**. Matikan **Perbesar** untuk melihat jangkauan penuh.

## Contoh

- Gada — [diam belakang](clubidle.png), [mantra](clubcast.png), [awal serangan](clubstart.png), [pukulan](clubhit.png), [pemulihan](clubend.png), [jalan](gada.png), [samping](smash.png)
- Sumpit — [mantra](tube.png), [menembak](sumpit.png)
- Warisan Rimba — [diam](back.png), [jalan](walk.png), [bidik](attack.png), [mantra](cast.png), [dash](dash.png), [hit](hurt.png), [gugur](dead.png)
- Alas Purwo dan Garuda — [belakang](garuda.png), [jalan](run.png), [samping](purwo.png), [diagonal](diagonal.png), [dash](roll.png)
- [Panah biasa](bow.png), [Baju Kelam](leather.png), [Jimat Roh](jimat.png)

## Perubahan

Sudut gagang saat dibawa di kiri kini dicerminkan pada sumbu vertikal. Gada dan sumpit tetap mengarah keluar saat karakter membelakangi kamera. Jangkauan saat pemulihan mengikuti ketinggian tangan. Kepala gada tidak ikut gepeng saat gagangnya terlihat lebih pendek. Bulu anak panah mengikuti garis dari tali ke ujung anak panah. Bayangan genggaman dan tameng dibatasi siluet. Kain, liontin, cincin dan lilitan kaki disesuaikan pada pose cache. Tidak ada aset baru untuk runtime atau perubahan mekanik.

## QA Chrome lokal

Gunakan BASE_URL server lokal, Playwright dan Chrome. Salinan hasil E07 disimpan di output/e08/before beserta varian -alt, -bow dan -relic. Pertahankan baseline ini.

1. Jalankan `node tools/e01-browser.cjs --e08=alt` dan ulangi untuk relic, bow, rimba. Dua gender × delapan arah × delapan kombinasi × 24 sampel menghasilkan 3.072 pasangan. Diam 4 waktu, jalan 4, serang 5, mantra 5, dash 3, hit 1, gugur 2. Semua gambar berisi sprite tanpa menyentuh tepi bingkai.
2. `node tools/e08-contact.cjs` membandingkan metadata item dan pose E07 serta E08. Dari 1.600 konfigurasi senjata, 640 pemeriksaan geometri ujung gada dan sumpit terhadap bidang kaki lulus dengan jarak minimum 1,95 unit pada skala tubuh 80 unit. Arah pada frame lepasan atau pukulan lulus di 80 kasus. Ini pemeriksaan proyeksi sprite, bukan simulasi fisika 3D.
3. `node tools/e08-pack.cjs` dan `node tools/e08-check.cjs` menguji penampil dan 3.072 pasangan. Ada 1.703 pasangan dengan kurang dari 40 piksel melampaui ambang selisih alfa atau kanal hijau, termasuk 69 tanpa piksel di atas ambang. Perubahan kecil tidak selalu terlihat saat diam.
4. `node tools/e07-swap.cjs` lulus untuk 18 item dasar dan dua legendaris, 4.000 siklus pasang dan lepas serta 2.400 pemeriksaan cermin. Regresi wardrobe-browser (1.152 cek equipment), hero-atlas-browser, hunter-base-browser, hero-motion-test, phase2-visual-test dan release-surfaces-test lulus.

Pemeriksaan visual manual memakai sampel. Belum menguji setiap kombinasi acak atau perangkat Android fisik. Tahap selanjutnya menunggu review.
