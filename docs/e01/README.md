# E01 · Audit visual perlengkapan

Build lokal berdasarkan 8e78651 dengan U01–U02. U03 hanya acuan. Pemeriksaan ini tidak mengubah game. [Galeri setelah pengambilan sampel](index.html) · [Empat temuan](sorotan.png)

## Keputusan yang perlu ditinjau

Prioritas pertama adalah menjaga anatomi dan siluet karakter ketika bergerak. Mengganti ilustrasi item saja masih menyisakan pemotongan tubuh. Pakai dua kasus dash berikut sebagai uji wajib sebelum menyetujui pemasangan senjata. Pakai Satria dan Pesilat untuk memeriksa apakah lapisan zirah melintasi wajah meski siluet utuh.

| Hero | Contoh yang terlihat | Sampel dengan ≥100 piksel hilang dari 192 |
|---|---|---:|
| Satria pria | Saat terkena hit menghadap depan, keris dan tameng tetap di pinggang sementara tangan terlempar keluar. | 0 |
| Satria wanita | Gugur ↓ 1. Zirah merah melintasi wajah yang menunduk, tangan menyentuh tanah sementara keris tetap menggantung. | 0 |
| Pemburu pria | Dash → 2. Busur tegak, tubuh dan lengan depan terpotong. Saat serang ↘ 3 tameng dan tali bertumpuk dengan lengan. | 98 |
| Pemburu wanita | Dash → 2. Wajah dan lengan menghilang di sisi busur. Sebanyak 1.169 piksel berubah dari opak ke transparan pada sampel ini. | 56 |
| Dukun pria | Dash → 2. Kepala menghilang dan ujung kaki terpisah. Saat serang ↘ 3, tongkat bawaan masih terlihat di samping tongkat baru. | 47 |
| Dukun wanita | Dash → 2. Tongkat berdiri vertikal di tengah pose lari. Saat serang ↘ 3 tangan maju sementara tongkat berada di belakang. | 0 |
| Pesilat pria | Serang ↘ 3. Zirah mengenai pipi dan lengan, pola celana membentuk satu bidang tegak. | 0 |
| Pesilat wanita | Terkena hit ↓ 1. Pola baju mencapai kepala yang menengadah. Saat dash → 2 pola bahu menimpa rambut. | 0 |

## Bukti per gerakan

- [Diam](idle.jpg) · Bandingkan motif yang sama di atas jubah, kain dan zirah. Di jendela karakter, [contoh Pemburu](../shots/ui-audit/09-hero-568.png) memperlihatkan perbedaan gaya busur dengan ilustrasi tubuh.
- [Jalan](walk.jpg) · Cek apakah kain dan kedua kaki masih terbaca saat berganti tumpuan.
- [Serang](attack.jpg) · Periksa garis tangan dan senjata saat badan berputar.
- [Mantra](cast.jpg) · Tampak belakang menunjukkan perisai menutupi punggung dan jubah. Penyimpanan di punggung memang disengaja untuk beberapa pose.
- [Dash](dash.jpg) · Bandingkan kedua gender saat titik tubuh berpindah ke depan.
- [Terkena hit](hurt.jpg) · Periksa tangan terbuka dan perlengkapan yang tidak ikut bergerak.
- [Gugur](dead.jpg) · Jalur sprite memakai pose evade kolom 2 dan variasi opasitas. Hasil ini hanya mencakup panggilan drawPainted, bukan keseluruhan adegan kematian.

## Sumber masalah yang didukung kode

- src/held-gear.js, loadout dan equipLayer. Sebagian pose mewarisi koordinat diam. Penghapus destination-out untuk side dan staff berbentuk persegi panjang dan bisa mengenai kepala atau tangan di luar batas. Masalah berbeda dari terpotong tepi gambar audit. Tidak ada piksel tepi yang terdeteksi dalam sampel.
- src/wardrobe.js, dress. Panel mengikuti titik pusat dan lebar per arah. source-atop membatasi ke seluruh sprite yang opak, termasuk rambut, wajah dan kain. Tidak ada batas anatomis per bagian. Kalung dan cincin saja menghasilkan referensi sheet asli pada 64 pemeriksaan diam. Statistik item tidak diperiksa.
- src/interface.js, hero-stage. Skala pratinjau berubah dari 7,5 ke 6,65 saat weapon terisi, turun 11,3%. Pasangan di galeri memakai skala tetap untuk mengisolasi perubahan gambar. Perubahan skala panel merupakan temuan kode terpisah.
- tools/wardrobe-browser.cjs memeriksa perubahan piksel dan cache. Tes tersebut tetap berguna, tetapi gambar rusak pun bisa menghasilkan hash berbeda.

## Metode dan batasan

Chrome lokal memanggil warmHero, paintedFrame dan drawPainted dari build permainan. Setiap pasangan memakai arah, waktu dan posisi kaki dasar yang sama. Satu set uji per kelas, dua gender, delapan arah layar. Satria memakai keris_gelap dan baju_gelap, Pemburu panah_rimba dan baju_rimba, Dukun tongkat_ro dan baju, Pesilat baju tanpa senjata atau tameng. Tiga kelas bersenjata juga memakai tameng. Semua memakai topi, celana, kalung dan cincin. Kiri adalah sprite bawaan yang dapat memuat senjata pada lukisan awal.

24 sampel per arah mencakup diam 4 waktu, jalan 4, serang 5, mantra 5, dash 3, hit 1 dan gugur 2. Total 1.536 pasangan atau 3.072 gambar. Sampel waktu tidak selalu berarti sprite unik. Galeri memutar urutan uji tiap 300 ms. Hit merupakan satu pose. Nomor frame mulai dari 1. Pemeriksaan otomatis memvalidasi atlas, indeks pose, pencerminan dan isi gambar di semua sampel. Pemeriksaan visual manual berfokus pada lembar per gerakan dan kasus ekstrem.

Pada kanvas 320 × 288 dengan skala 4×, hitung piksel dengan alfa awal >180 dan akhir <25 sebelum kompresi. Ambang 100 piksel menandai 201 pasangan untuk diperiksa. Ini dapat mencakup penghapusan senjata yang benar. Nilai nol juga tidak menjamin posisi benar. Pengukuran tidak menilai kedalaman atau genggaman. Belum mencakup semua item, WebGL dalam pertarungan, perangkat fisik, sinkronisasi beta atau seluruh efek jurus.

## Reproduksi lokal

Jalankan server statis dari akar repo. Dengan Playwright dan Chrome tersedia, jalankan `BASE_URL=http://127.0.0.1:8931/ node tools/e01-browser.cjs` sesuai port lalu `node tools/e01-pack.cjs`. Buka `output/Dioblo-E01.html` tanpa server. Angka mentah ada di `output/e01/checks.json`. Lembar JPG dan gambar sorotan adalah tangkapan terpilih dari galeri saat audit. E02 menunggu persetujuan.
