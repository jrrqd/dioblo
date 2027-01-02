# E04 · Pemburu dengan sumpit dan gada

Buka `output/Dioblo-E04.html` untuk melihat E03 di kiri dan E04 di kanan pada setiap pasangan. Gunakan **Ganti senjata**, **8 arah**, **Semua aksi**, lalu **Putar** atau tombol panah. Matikan Perbesar untuk melihat seluruh jangkauan senjata.

| Gerak | Sumpit | Gada |
|---|---|---|
| Diam | [depan](sumpit-idle.png) | [depan](gada-idle.png) |
| Jalan | [diagonal](sumpit-walk.png) | [diagonal](gada-walk.png) |
| Serang | [depan](sumpit-front.png) · [samping](sumpit-attack.png) · [belakang](sumpit-rear.png) | [depan](gada-front.png) · [samping](gada-attack.png) · [belakang](gada-rear.png) |
| Mantra | [belakang](sumpit-cast.png) | [belakang](gada-cast.png) |
| Dash | [samping](sumpit-dash.png) | [samping](gada-dash.png) |
| Terkena hit | [depan](sumpit-hurt.png) | [depan](gada-hurt.png) |
| Gugur | [depan](sumpit-dead.png) | [depan](gada-dead.png) |

## Perubahan

Saat sumpit atau gada dipakai, renderer mengambil pose serang sebelum lapisan lengan pemanah dan anak panah ditambahkan. Kontur per pose menghapus busur dan tali pada salinan sprite sebelum pemasangan baju, senjata dan pencerminan. Bagian busur di atas baju ditutup dengan tekstur di dekatnya. Koordinat mengacu pada atlas 1024 px saat ini. Kalibrasi ulang bila ilustrasi berubah. Pengolahan dilakukan saat membuat entri cache. Tidak ada pembacaan piksel dalam loop game.

Tabung anak panah di punggung tetap bagian dari kostum. Pose dasar tetap berasal dari pemanah. Animasi pukulan baru, desain item baru dan perubahan mekanik tempur di luar E04.

## Verifikasi lokal

Jalankan dari root Dioblo dengan server lokal, BASE_URL dan Playwright Chrome. Pertahankan hasil E03 di output/e03 dan baseline dua senjata di output/e04/before. Opsi --before hanya untuk renderer lama.

- `node tools/hunter-base-browser.cjs` memeriksa 190 pose sumber tanpa lapisan equipment. Setiap pose harus memiliki tepat satu komponen alfa ≥45 berukuran minimal tiga piksel dengan konektivitas delapan arah. Ini mendeteksi fragmen lepas. Periksa garis yang menempel secara visual pada lembar base di output/e04.
- `node tools/e01-browser.cjs --e04` merekam 2 gender × 8 arah × 24 sampel × 2 senjata, total 768 render. Empat waktu diam, empat jalan, lima serang, lima mantra, tiga dash, satu hit dan dua gugur. Periksa indeks pose, pencerminan, perbedaan senjata dan tepi gambar. Tidak ada sampel mengenai tepi. Dua sampel gugur berbagi pose dash dengan opasitas berbeda.
- `node tools/e04-pack.cjs` menyatukan 32 lembar WebP dalam satu HTML lokal.
- `node tools/e01-browser.cjs --verify-bows` menghasilkan 16 lembar tanpa equipment dan dengan Panah Rimba di output/e04/bows. Perbandingan byte terhadap output/e03 identik di Chrome yang sama.
- Regresi wardrobe-browser (1.152 pemeriksaan equipment), hero-atlas-browser, hero-motion-test, phase2-visual-test dan release-surfaces-test lulus.

Bukti diambil dari renderer Canvas Chrome lokal. Belum ada pengujian perangkat Android fisik. Belum deploy atau masuk E05.
