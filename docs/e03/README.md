# E03 · Pemburu

Studi posisi pada build lokal. [Viewer](index.html) membaca hasil lokal di output/e01 dan output/e03. Salinan mandiri output/Dioblo-E03.html memuat seluruh gambar tanpa server.

[Diam](idle.png) · [Jalan](walk.png) · [Serang](attack.png) · [Mantra](cast.png) · [Dash](dash.png) · [Hit](hurt.png) · [Gugur](dead.png)

## Perubahan

src/hunter-sockets.js memetakan genggaman, sudut busur, kepala, pinggul dan kaki ke atlas pria dan wanita. Lima arah lukisan memakai pencerminan yang sama dengan renderer untuk tiga arah sisanya. Posisi dihitung sebelum pencerminan dan kemiringan animasi. Tameng di src/held-gear.js mengikuti punggung dan tampak tipis dari samping. src/wardrobe.js menyimpan hasil per pose dan memperbarui cache saat kalung atau cincin Pemburu diganti. Aksesori kecil dapat tersembunyi oleh pose.

Busur mengikuti ilustrasi yang sudah ada melalui aksen pada genggaman dan lengkung busur. Pose perjalanan pria membelakangi kamera memakai busur tambahan karena busur tidak tampak di lukisan itu. Tidak ada penghapusan persegi pada Pemburu. Sumpit dan gada memakai titik tangan sama. Sisa busur yang terlukis pada sprite dasar masih mungkin terlihat saat berganti jenis senjata. Pembersihan sprite dan artwork akhir berada di luar E03.

## Verifikasi

Pertahankan output/e01 dari sebelum E03. Jalankan `node tools/e01-browser.cjs --e03` dengan BASE_URL server lokal, lalu `node tools/e03-pack.cjs`. Bandingkan kedua checks.json. Sampel memakai set E01 yang sama, termasuk Panah Rimba dan tameng. Chrome Canvas, 320 × 288, skala 4×. Dua gender × delapan arah × 24 sampel. Diam 4 waktu, jalan 4, serang 5, mantra 5, dash 3, hit 1 dan gugur 2 tingkat opasitas.

| Sampel dengan ≥100 piksel berubah dari alfa >180 ke <25 | E01 | E03 |
|---|---:|---:|
| Pria | 98/192 | 0/192 |
| Wanita | 56/192 | 0/192 |

Tidak ada piksel yang hilang menurut ambang alfa tersebut di E03. Semua titik tangan, kepala, pinggul dan kaki yang diuji berada dekat siluet asli dalam jendela 7 × 7 piksel, alfa >50. Uji ini tidak menilai anatomi jari atau menjamin ketepatan setiap kombinasi item. Tinjauan manual menggunakan lembar pose dan contoh di atas. Viewer menguji 32 lembar dan 24 sampel waktu. Kecepatan putar diperlambat.

Regresi lulus pada wardrobe-browser, hero-atlas-browser, hero-motion-test, phase2-visual-test dan release-surfaces-test. Belum diuji di Android fisik. Tidak ada deploy. E04 belum dimulai.
