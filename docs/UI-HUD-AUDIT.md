# Dioblo · Audit UI dan HUD

Acuan sebelum perubahan `8e78651` · U01–U16 disetujui untuk [web Radr](https://radr.nxtdev.xyz/gameradr/dioblo/). Baca bersama [roadmap](ROADMAP.md) dan [aturan HUD](COMBAT-HUD.md).

**Keputusan pemilik. Ilustrasi ramuan Darah dan Roh di mobile adalah acuan final.** Prioritas pertama ialah memakai gambar yang sama di desktop solo dan beta. Pertahankan susunan kontrol sesuai perangkat. Orb besar untuk indikator Darah dan Roh tetap memakai rancangan sekarang.

## Arah visual bersama

Ambil bahasa visual dari gerbang Kadhaton, sudut kartu Pilih Kelas dan bingkai Peta. Gunakan andesit gelap sebagai bidang baca, perunggu kusam pada tepi, satu sorotan emas hangat untuk pilihan aktif dan gading untuk teks utama. Kawung atau kayon cukup pada sambungan bingkai atau judul. Biarkan peta, wajah dan ikon menjadi pusat perhatian. Jangan menambah hiasan pada bidang bidik.

| Bagian | Aturan yang disepakati untuk pekerjaan berikut |
|---|---|
| Bahan | Pertahankan relief dan cache di `hud-metal.js`. Panel kecil cukup satu bibir logam, panel utama boleh memakai sudut pahat. Gunakan tekstur dari `assets/ui/` yang sudah tersedia. |
| Tipografi | Serif yang dipakai Pilih Kelas untuk nama, judul dan tindakan. Sans untuk petunjuk dan angka yang terus berubah. Sejajarkan digit, singkat teks sekunder sebelum mengecilkan font. |
| Warna | Usulan awal untuk diuji pada latar terang dan gelap — batu #121619, perunggu #987044, gading #F3E5C9, fokus #F1C571. Merah untuk Darah dan bahaya, biru untuk Roh, hijau giok untuk peningkatan. Ikon, tanda atau teks tetap menyatakan arti warna. |
| Keadaan | Aktif memakai tanda wajik, fokus memakai garis luar terpisah, ditekan memakai tepi masuk, terkunci memakai gembok dan syarat. Kosong tetap menampilkan 0. Angka cooldown dan kekurangan Roh punya format berbeda. Animasi opsional harus bisa dimatikan. |
| Implementasi | Satu definisi nama, warna, koordinat atlas dan arti keadaan. Canvas dan DOM boleh berbeda ukuran. Hasilkan variabel CSS dari definisi atau uji kesetaraan keduanya. Jangan menambah sumber status inventaris, aturan unlock, atau sistem input baru. |

## Bukti per langkah

Nomor mengacu ke tangkapan di [galeri audit](shots/ui-audit/index.html). Setiap gambar berasal dari build yang sama secara runtime. Contoh merupakan skenario uji terpisah.

| Langkah | Penilaian | Observasi dan keputusan | Tugas |
|---|---|---|---|
| 01–02 · Menu dan kelas | Pertahankan | Tepi pahat, ilustrasi memenuhi kartu, aksen wajik dan tombol turun yang dominan memberi identitas jelas. Jadikan contoh untuk panel lain. | U03 |
| 03–04 · Kraton dan Kitab | Prioritas tinggi | Bar polos, teks Menu tanpa bingkai dan tombol garis tipis berbeda dari pemilihan kelas. Jarak deskripsi Kitab rapat. Petunjuk gerak masih tampak di bawah panel. | U06–07 |
| 05–06 · Pertarungan | Prioritas pertama | Desktop memakai botol datar di sisi lima jurus. Mobile punya kaca, cairan dan bingkai logam bertekstur. Label level menyentuh garis miring bingkai. Pada Roh rendah, angka mendominasi gambar jurus. | U01–02, U04–05 |
| 07 · Peta | Pertahankan | Bingkai rumit di luar, bidang isi tenang, bentuk dan teks membedakan tujuan. Tinjau keterbacaan rute nonaktif. | U03, U14 |
| 08–10 · Tas, karakter, jurus | Perlu perbaikan | Judul hilang saat pindah ke Karakter pada layar pendek. Ikon jurus terlukis duduk dalam kotak datar. Bagian bawah daftar terpotong oleh area gulir, tanpa petunjuk isi berikutnya yang kuat. | U08–09 |
| 11 · Pohon Jurus | Perlu perbaikan | Cahaya garis cabang dan lingkaran pilihan bersaing dengan ikon. Pisahkan fokus dari status sudah dipelajari. | U09 |
| 12–13 · Warisan dan Uji Pusaka | Prioritas tinggi | Pamor Pemutus tampil sebagai medali lukis pada Warisan dan lambang geometris kecil pada Uji. Kartu Uji mendesakkan judul, objektif, hadiah dan kombo di atas pilihan. | U10–11 |
| 14–15 · Pengaturan dan Primbon | Perlu perbaikan | Penggeser, menu pilihan dan tombol panah membawa gaya formulir. Pada 568 × 320 isi lore berlanjut di bawah lipatan. Pertahankan perilaku kontrol asli dan beri petunjuk gulir. | U12 |
| 16–18 · Beta | Prioritas tinggi | Desktop mengulang HP, Roh dan XP di kiri atas. Mobile berbagi orb dan kontrol, tetapi label gembok berbeda. Panel Grup menutup hero saat dunia masih berjalan. | U04–05, U13 |
| 19–21 · Menang dan gugur | Perlu perbaikan | Hasil Uji menang dan kalah hampir identik. Kartu gugur online lebih jelas lewat potret dan sebab kematian. Pertahankan peringatan permadeath hanya di beta. | U15 |

## Paket pertama · Ramuan desktop

- `src/interface.js` membuat `emblemImage` lewat `prepareEmblems()` saat combat. `emblem(index)` dan `interface.css` membaca atlas 4 × 2. Indeks mulai dari nol, baris kedua.
- `src/combat-hud.js` memanggil `drawBottle()` dua kali dari `drawSkills()` ketika kontrol sentuh tidak tampil. Bentuk botol saat ini digambar dengan kurva Canvas. Ganti hanya bagian lukisannya. Gunakan pemotongan atlas yang sama melalui `drawImage`, dengan koordinat dari ukuran alami gambar. Pertahankan gambar sederhana saat aset masih dimuat atau gagal.
- Jangan menyamakan urutan visual menurut posisi. Mobile menaruh biru sebelum merah. Identitas harus mengikuti tindakan dan data stok.

| Fungsi | Aksi | Stok | Tile | Kolom, baris (mulai 0) | Desktop | Gamepad |
|---|---|---|---:|---|---|---|
| Darah | potion | obat | 6 | 2, 1 | kiri · Q | ↑ |
| Roh / mana | belt2 | bai | 7 | 3, 1 | kanan · 2 | ↓ |

Uji dengan stok merah 1 dan biru 12 lalu dibalik, kedua stok nol, dan nilai tiga digit pada fixture. Pastikan ikon tidak terpotong, tidak terbalik, angka tetap terbaca, dan tiap input mengubah stok yang benar tepat satu kali. Jangan memuat ulang gambar per frame. Bandingkan desktop solo dan beta dengan mobile yang tidak berubah. Ukur hasil di ukuran bermain asli.

### Hasil U01–U02 · build lokal

Atlas dan indeks kini dibagi melalui `src/control-art.js`. Desktop merender dua potongan 256 × 256 dengan ukuran 20 × 20 unit HUD. Stok ada di sisi dalam, pintasan di bawah, dan angka tetap terang saat stok kosong. CSS mobile dan orb tetap sama.

Jalankan `BASE_URL=http://127.0.0.1:8931/ QA_OUT=output/potions node tools/potion-hud-browser.cjs` dengan server web lokal aktif. Tambahkan `BASELINE_URL` untuk perbandingan dengan build lama. Tes ini juga masuk `npm run test:browser`. Server beta untuk pengujian dibuat lokal. Skenario perbandingan memakai Pemburu wanita, seed 303, lantai 3, bahasa Indonesia, stok 1 dan 12. Periksa juga 12/1, 0/0 dan 100/123, gambar sedang dimuat atau rusak, tombol Q/2 dan D-pad. Chrome memakai simulasi sentuh dan gamepad. Pengujian perangkat fisik masih terpisah.

## U03 · Acuan tombol

[Lembar HTML lokal](u03/index.html) · [Desktop](u03/acuan-1320.png) · [Layar kecil](u03/acuan-568.png)

Setiap pasangan menampilkan Canvas di kiri dan HTML/CSS di kanan. Keduanya membaca palet dan keadaan yang sama dari [guide.js](u03/guide.js). Contoh berukuran 196 × 66 untuk membandingkan detail. Ukuran ini tidak mengikat bilah jurus. Contoh ramuan memperlihatkan penulisan stok, pertahankan tata letak U01 di permainan.

| Peran | Canvas | DOM di interface.css |
|---|---|---|
| Andesit dan perunggu | Gunakan kembali STONE, BRASS, obsidian dan cache metalwork di hud-metal.js. Bibir luar 2 px, sela gelap 1 px pada skala contoh. | Batasi latar kraton-bronze dan bevel pada komponen terkait. Pakai variabel dari palet saat integrasi. |
| Fokus dan pilihan | Gambar garis emas 2 px di luar relief dengan sela gelap 3 px. Wajik medallion tetap ada saat fokus berpindah. | Pisahkan :focus-visible dari status terpilih. Hover hanya menghangatkan bidang. :active menurunkan isi 2 px tanpa memindahkan area klik. |
| Status | Di combat-hud.js, gambar angka setelah relief. Nonaktif meredupkan ikon saja. | Di .touch-controls, pertahankan .control-caption saat .empty atau .locked. Tampilkan syarat asli dari mode terkait, jeda bersatuan dan defisit Roh bernama. |
| Gabungan | Fokus boleh bersamaan dengan terpilih. Kunci atau nonaktif mendahului jeda, lalu kekurangan Roh, lalu siap. | Pertahankan arti yang sama pada label aksesibel. Jangan ubah aturan input atau hitung ulang syarat di CSS. |

U03 hanya prototipe visual statis. Chrome menampilkan pasangan tanpa tumpang tindih horizontal pada 11 lebar dari 320 hingga 1320 px. Rasterisasi ikon dan teks berbeda sedikit di antara renderer. Validasi kontras di atas dunia permainan, input dan perangkat fisik tetap diperlukan saat integrasi.

## U04 · Panel kemajuan dan bilah jurus

[Galeri desktop dan mobile](u04/index.html) · [Desktop 140%](u04/desktop-large.png) · [Mobile 844](u04/mobile-floor.png) · [Mobile 568](u04/small-large.png) · [Boss](u04/mobile-boss.png)

Nama lantai, Lv dan XP, serta garis progres menempati tiga baris. Judul dan angka memiliki batas ukuran agar tidak menyentuh relief. Cache merespons pergantian zona, kedalaman, mode Uji dan target XP online. Saat boss aktif, panel pertempuran khusus tetap menggantikan progres. Bilah desktop memakai medali bundar dan dudukan pintasan. Bilah sentuh memakai relief perunggu di bawah lima jurus tanpa mengubah ukuran tombol.

Dengan Chrome, Playwright dan server lokal, jalankan `BASE_URL=http://127.0.0.1:19494/ node tools/u04-browser.cjs` lalu `node tools/u04-compare.cjs`. Opsi `--before` hanya untuk renderer lama. Pengujian mencakup 9 zona × 2 bahasa × 4 skala teks × 2 mode × 3 viewport. Tangkapan Kumbookarno memakai data boss simulasi. Uji sentuh dan gamepad disimulasikan di Chrome.

## U05 · Status jurus

[Galeri lengkap](u05/index.html) · [Desktop](u05/desktop.png) · [Mobile](u05/mobile.png) · [Layar kecil](u05/small.png)

Kedua bilah membaca `src/skill-status.js`. Gembok menunjukkan cara membuka jurus. Di solo, cek syarat level jurus lalu Kitab. Di beta, ikuti syarat server. Di Uji, slot 2 dan 3 mengikuti tahap, sedangkan slot 4 dan 5 mengikuti total 5 dan 10 musuh yang dikalahkan. Ambang yang sama dipakai oleh progres dan HUD. Jeda dalam detik mendahului kekurangan Roh. Berlian giok menandai jurus siap.

Uji logika dengan `node tools/skill-status-test.mjs` untuk empat kelas × lima slot. Dengan Chrome, Playwright dan server lokal, jalankan `BASE_URL=http://127.0.0.1:19495/ node tools/u05-browser.cjs` lalu `node tools/u05-compare.cjs`. Opsi `--before` khusus versi lama. Lima skenario terkontrol Pemburu wanita × tiga ukuran layar menghasilkan 15 pasang tangkapan. Simulasi sentuh juga memeriksa teks, status tombol, lebar label, opasitas dan titik sentuh tengah. Belum diuji di perangkat fisik.

## U06 · HUD Kraton

[Galeri lengkap](u06/index.html) · [Desktop](u06/desktop.png) · [Mobile](u06/mobile.png) · [Layar kecil](u06/small.png)

Bingkai status hero, judul Kraton, koin, Menu, dan nama NPC memakai relief perunggu yang disimpan di cache. Nama hanya tampil saat dekat. Label dan area klik memakai geometri yang sama. Di desktop, klik petunjuk interaksi atau tekan F. Di layar sentuh, tombol aksi menggantikan petunjuk jalan. Petunjuk jalan juga hilang saat joystick aktif. Saat panel terbuka, Menu dan petunjuk dunia disembunyikan. Isi panel tetap untuk U07.

Dengan Chrome, Playwright dan server lokal, jalankan `BASE_URL=http://127.0.0.1:19495/ node tools/u06-browser.cjs` lalu `node tools/u06-compare.cjs`. Opsi `--before` hanya untuk versi lama. Sembilan pasang tangkapan mencakup halaman, Kitab dan Pintu Jelajah pada tiga ukuran layar. Uji tambahan memakai `hub-contact-test.mjs`, `hub-touch-browser.cjs` dan `lobby-idles-browser.cjs` di folder tools. Uji sentuh disimulasikan di Chrome.

## U07 · Kitab, Kiai dan Lumbung

[Galeri 30 pasang](u07/index.html) · [Desktop](u07/desktop.png) · [Mobile](u07/mobile.png) · [Layar kecil EN](u07/small.png)

Ketiga panel memakai bingkai kawung dan pelat perunggu dari HUD Kraton. HUD dan petunjuk dunia disembunyikan saat panel dibuka. Kitab memuat lima jurus, deskripsi, tingkat, biaya Roh yang dibulatkan ke atas dan syarat belajar. Kiai menampilkan tiga pilihan berkat sekaligus serta harga dan stok obat. Lumbung menampilkan empat barang per halaman pada masing-masing kolom, dengan tombol Dipakai untuk melepas perlengkapan. Jika tas penuh, barang tetap dipakai sampai ada tempat kosong.

Tangkapan Pemburu Lv 10 dengan seed 303 mencakup 1280 × 720, 900 × 450, 844 × 390, 667 × 320 dan 568 × 320. ID memakai stok normal. EN 140% memakai tas kosong, poin habis dan koin kurang. Ukuran teks dibatasi sesuai ruang baris. Pengujian logika mencakup empat kelas, ID dan EN, tiga skala dan fokus gamepad simulasi. Tes klik dan tap transaksi memakai desktop dan ponsel terkecil di Chrome.

- Jalankan `node tools/kraton-panels-test.mjs` dan `node tools/bugfix-test.mjs`.
- Dengan Chrome, Playwright dan server lokal, atur `BASE_URL=http://127.0.0.1:19495/`. Jalankan `node tools/u07-actions.cjs`, `node tools/u07-browser.cjs` lalu `node tools/u07-compare.cjs`. Opsi `--before` hanya untuk versi lama.
- Regresi ikon 20 jurus, kontrol sentuh Kraton, kontak NPC, inventaris, Pohon Jurus dan Uji Pusaka lulus. Perangkat Android fisik, rasio kontras aktual dan perbandingan p95 belum diuji untuk U07.

## U08 · Tas dan Karakter

[Galeri 25 pasang](u08/index.html) · [Desktop](u08/desktop.png) · [Mobile](u08/mobile.png) · [Layar kecil](u08/small.png)

Judul, koin, tab dan Tutup memakai satu baris tetap. Saat inventaris terbuka, tiap tab mengingat posisi gulirnya sendiri. Daftar dengan scrollbar tersembunyi memiliki penanda emas dan panah pada ujung yang masih dapat digulir. Pasang memakai giok. Buang ke lantai memakai warna tembaga kemerahan, panah turun dan posisi terpisah. Panel Karakter memakai ornamen kayon dan kawung di belakang pratinjau delapan arah. Isi tab Jurus tetap untuk U09.

Pemburu wanita Lv 10, seed 303. Lima skenario pada 1280 × 720, 900 × 450, 844 × 390, 667 × 320 dan 568 × 320. ID mencakup Tas, Karakter dan akhir daftar. EN mencakup tas penuh dan kosong. Pengujian memeriksa posisi Tutup, judul, ukuran sasaran minimal 44 px, statistik hero, perpindahan tab, pemulihan gulir dan membuang barang. Uji inventaris terpisah memeriksa perubahan baju, putar hero, bonus set dan pengembalian fokus.

Dengan Chrome, Playwright dan server lokal, atur `BASE_URL=http://127.0.0.1:19495/`. Jalankan `node tools/u08-browser.cjs`, `node tools/u08-compare.cjs` dan `node tools/inventory-browser.cjs`. Opsi `--before` hanya untuk versi sebelumnya. Perangkat Android fisik, rasio kontras aktual dan perbandingan p95 belum diuji pada U08.

## U09 · Jurus dan Pohon Jurus

[Galeri 25 pasang](u09/index.html) · [Desktop](u09/desktop.png) · [Mobile](u09/mobile.png) · [Layar kecil](u09/small.png) · [Jurus abu-abu](u09/gray-book.png) · [Pohon abu-abu](u09/gray-tree.png)

Dudukan medali bersama menggunakan centang untuk jurus yang dikuasai, plus untuk tingkat yang bisa dibeli di Pohon Jurus dan gembok untuk yang terkunci. Dua penunjuk mengapit pilihan. Bingkai persegi menunjukkan fokus. Garis cabang tidak lagi bercahaya. Panel Jurus menampilkan hero, jumlah jurus yang dikuasai, tingkat dengan lima berlian, biaya Roh dan jeda. Di layar pendek, nama jurus terpilih tetap tampil di bagian rincian.

Pemburu wanita Lv 10, seed 303, tiga jurus dikuasai dan dua poin tersisa. Lima skenario ID/EN pada 1280 × 720, 900 × 450, 844 × 390, 667 × 320 dan 568 × 320. Uji Chrome memeriksa status, fokus, kelayakan belajar, batas panel dan ukuran tombol minimal 44 px. Pada 568 × 320, pengujian Lv 25 mencakup 72 rincian cabang (4 kelas × 2 bahasa × 9 tingkat) serta konfirmasi spesialisasi dan mutasi. Gambar abu-abu merupakan simulasi visual, bukan pengukuran rasio kontras.

Dengan Chrome, Playwright dan server lokal, atur `BASE_URL=http://127.0.0.1:19495/`. Jalankan `node tools/u09-browser.cjs`, `node tools/u09-compare.cjs` dan `node tools/u09-progression.cjs`. Opsi `--before` hanya untuk versi lama. Regresi inventaris, 20 ikon, status jurus, progres Pohon Jurus, save dan beta lokal lulus. Pengujian Android fisik dan perbandingan p95 masih diperlukan sebelum rilis.

## U10 · Warisan dan Uji Pusaka

[Galeri 40 pasang](u10/index.html) · [Desktop](u10/desktop.png) · [Mobile](u10/mobile.png) · [Layar kecil](u10/small.png)

Warisan dan Uji Pusaka memilih ilustrasi berdasarkan kelas dan ID berkah. Posisi kartu tidak lagi menentukan gambar. Pamor Pemutus milik Satria memakai keris berapi di kedua mode. Dentang Keempat milik Pesilat tetap memakai gong meski keduanya memakai ID `finisher`. Bingkai perunggu menyatukan ilustrasi dari empat lembar aset lokal. Teks dan nilai efek tetap mengikuti aturan masing-masing mode. Tata letak kartu dibahas di U11.

`tools/blessing-art-test.mjs` memeriksa pemetaan. `tools/rc-cards.cjs` memverifikasi delapan pasangan ikon yang sama di kedua mode dan 960 panel Uji pada 568 × 320 untuk empat kelas dalam bahasa Indonesia dan Inggris. Tidak ada ikon hilang atau tombol terpotong. Tes Warisan dan Uji di browser serta regresi Uji dan visual fase 2 lulus. Pengujian mobile menggunakan emulasi browser, belum perangkat fisik.

`tools/u10-browser.cjs` mengambil tangkapan layar pada kondisi yang sama sebelum dan sesudah perubahan untuk tiap mode. `tools/u10-compare.cjs` menyusun galeri.

## U11 · Tata letak kartu Warisan dan Uji Pusaka

[Galeri 40 pasang](u11/index.html) · [Desktop](u11/desktop.png) · [Mobile](u11/mobile.png) · [Layar kecil](u11/small.png)

Kedua mode memakai komponen `rewardCard` dengan medali U10, ornamen kayon, nama, efek dan baris keputusan yang sejajar. Seluruh kartu bisa dipilih. Warisan membandingkan nilai lama dan baru. Uji menampilkan aksi, risiko atau harga. Syarat segel dan hadiah muncul satu kali di bawah pilihan, termasuk hadiah khusus Pesilat. Panel jeda dan hasil tetap memakai tampilan sebelumnya.

Galeri memakai hasil U10 sebagai pembanding. Jalankan `node tools/u10-browser.cjs --u11` dengan BASE_URL server lokal, lalu `node tools/u10-compare.cjs --u11`. Lima ukuran layar, dua bahasa dan empat kelas terwakili. Di 568 × 320, `tools/rc-cards.cjs` menemukan 11 panel perlu digulir pada iterasi awal U11. Setelah koreksi jarak, 960 dari 960 panel muat tanpa gulir atau kartu terpotong. Tes browser Warisan dan Uji, 40 simulasi Uji, pemetaan seni dan regresi visual fase 2 lulus. Pengujian sentuh menggunakan emulasi Chrome, belum perangkat fisik.

## U12 · Pengaturan dalam permainan dan Primbon Roh

[Galeri 20 pasang](u12/index.html) · [Desktop](u12/desktop.png) · [Mobile](u12/mobile.png) · [Layar kecil](u12/small.png)

Pengaturan dalam permainan dan Primbon memakai bingkai perunggu, penggeser emas, penanda aktif giok, serta tombol Tutup yang sama. Slider dan pilihan tetap berupa kontrol HTML asli. Pengaturan di menu judul memakai Canvas terpisah dan tidak diubah. Daftar makhluk, cerita, pola serangan dan isi Pengaturan memakai penanda gulir dari Tas ketika peramban menyembunyikan scrollbar. Ruang tetap untuk penanda mencegah pengukuran berulang saat kembali dari 6 Penjaga.

Dengan BASE_URL server lokal, jalankan `node tools/u12-browser.cjs` dan `node tools/u12-compare.cjs` untuk menyusun perbandingan dengan tangkapan sebelum U12. Galeri menggunakan panel dalam permainan yang dibuka melalui sesi uji Primbon. Pengujian `node tools/u12-controls.cjs` mencakup fokus, label, keyboard, sentuhan, pilihan bahasa, volume, navigasi dan tombol tutup di 1280 × 720, 844 × 390 dan 568 × 320. Geser cerita diuji pada ukuran terkecil. Tes 6 Penjaga (16 layout), Primbon Kumbookarno, Tas, audio dan sentuhan Kraton lulus. Pengujian memakai Chrome dan simulasi sentuh. Pembaca layar dan perangkat fisik belum diuji.

## U13 · HUD multiplayer beta dan Grup

[Galeri 12 pasang](u13/index.html) · [Desktop](u13/desktop.png) · [Mobile](u13/mobile.png) · [Layar kecil](u13/small.png)

Grup memakai medali tiga penjaga dan jumlah pemain daring. Daftar anggota terbuka di tepi kiri tanpa menggeser Peta atau Keluar. Pada layar pendek, gulir panel untuk melihat anggota lain dan perlengkapan. Setiap kali dibuka kembali, daftar kembali ke awal atau menampilkan anggota yang menerima fokus. Status koneksi dan aturan mati permanen tampil di bawah navigasi. Angka HP, Roh dan XP desktop tetap tersedia sebagai teks untuk teknologi bantu dan hanya ditampilkan secara visual oleh HUD pertempuran. API, data save dan aturan beta tetap sama.

Dengan BASE_URL server lokal, jalankan `node tools/u13-browser.cjs --before` untuk memuat dua berkas kontrol sebelum U13 dari `8e78651` di atas HUD bersama. Lanjutkan dengan `node tools/u13-browser.cjs` dan `node tools/u13-compare.cjs`. Dua klien memakai room sementara dengan seed 735. Enam ukuran layar menguji posisi Peta, batas area boss, daftar delapan anggota simulasi, akses anggota terakhir dan status penyambungan ulang. Buto Ijo ditempatkan dekat pintu masuk khusus untuk memeriksa panel boss dengan Grup terbuka di [desktop](u13/boss-1280.png) dan [layar kecil](u13/boss-568.png). Uji Grup terpisah memakai `npm run serve:online` untuk API satu origin.

`npm run test:party` dan `npm run test:online` lulus. Empat kelas diuji dengan mouse, sentuhan dan gamepad simulasi. Tes dua pemain sempat gagal saat nama rekan hilang di pintu masuk. Jarak mendatar kini memperhitungkan lebar kedua label termasuk ikon pelindung. Regresi `tools/party-plates-test.mjs` menguji sepuluh posisi bertumpuk dan tiga susunan grup penuh. Pengujian memakai Chrome lokal, belum perangkat Android fisik atau jaringan publik.

## U14 · Peta, rute dan penanda tujuan

[Galeri 20 pasang](u14/index.html) · [Desktop](u14/desktop.png) · [Mobile](u14/mobile.png) · [Layar kecil](u14/small.png) · [Hitam-putih](u14/grayscale.png)

Bingkai Kadhaton tetap dipakai. Garis emas bertepi gelap dan anak panah menunjukkan arah. Medali yang sama muncul pada peta dan tombol. Cincin ganda menandai tujuan terpilih. Gembok dan keterangan membedakan tujuan yang tidak tersedia dari tujuan yang bisa dipilih. Jika penanda berdekatan, garis pemandu menghubungkannya ke petak asli. Area ketuk mengikuti posisi medali. Pada 568 × 320, tinggi area ketuk tombol tujuan sekitar 45 piksel CSS. Jika beberapa medali berdekatan, ketukan memilih pusat terdekat.

Bandingkan Pemburu di Makam Jeruk Purut (lantai 3, seed 303, Pusaka) dan Kawah Bara (lantai 8, seed 735, Tangga dengan Tirta terpakai). Galeri memuat lima resolusi dalam bahasa Indonesia dan Inggris. Pilih Hitam-putih untuk menilai bentuk dan teks. Dengan BASE_URL lokal, jalankan `node tools/u14-browser.cjs` dan `node tools/u14-compare.cjs`.

| Ukuran | Sebelum | Sesudah |
|---|---:|---:|
| Kontras teks minimum | 2,03:1 | 9,51:1 |
| Kontras tepi tombol terhadap isi | 1,43:1 | 5,27:1 |
| p95 langkah simulasi dan pengiriman perintah gambar, peta terbuka | 1,10 ms | 1,14 ms |

`node tools/u14-readability.cjs --perf` membandingkan modul peta dari `8e78651` dengan U14 pada runtime yang sama. Tes mencakup 42 kombinasi lantai, tujuan, bahasa dan tiga ukuran teks. Warna teks diukur terhadap piksel di bawah bidang tulisan sebelum antialiasing. Kontras tepi memakai warna garis dan sampel bidang dalam tombol. P95 memakai 36 sampel per versi, masing-masing rata-rata lima langkah di Chrome 568 × 320. Ini tidak mengukur waktu GPU, FPS perangkat, atau server produksi.

Uji sentuhan dan mouse mencakup penanda yang bergeser, Tirta yang terpakai dan siklus arah gamepad simulasi. Tujuh rekan pada satu posisi diuji terpisah. Regresi rute mencakup 1.924 perjalanan sampingan di 500 seed, 400 jalur tangga dan 600 lantai dengan penghalang. Pengujian memakai Chrome lokal, belum perangkat Android fisik.

## U15 · Kemenangan dan gugur di Uji Pusaka

[Galeri sebelum dan sesudah](u15/index.html) · [Desktop](u15/desktop.png) · [Mobile](u15/mobile.png) · [568 × 320](u15/small.png) · [Monokrom](u15/grayscale.png)

Potret mengikuti kelas dan gender. Mahkota emas menandai kemenangan, pedang patah menandai gugur. Jika pemain mengakhiri ujian lewat jeda, panel menampilkan alasan tersendiri. Judul, penyebab, statistik, berkah dan sinergi tetap terlihat tanpa animasi. Urutan tombol, catatan rekor, penyimpanan dan aturan beta tidak berubah.

- `tools/u15-browser.cjs` menggunakan seed 303 dengan data hasil terkontrol. Bandingkan Satria menang dan Pemburu gugur dalam ID dan EN pada 1280 × 720, 900 × 450, 844 × 390, 667 × 320 dan 568 × 320. Jalankan dengan `--before` pada versi sebelumnya, lalu tanpa argumen pada U15. `tools/u15-compare.cjs` menyusun gambar pembanding.
- Chrome menguji 20 panel tanpa gulir dengan tombol minimal 44 px serta delapan kombinasi potret saat ujian diakhiri. `tools/trial-browser.cjs` menguji alur sentuh termasuk muat ulang, menang, main lagi dan gugur. Pengujian mobile memakai emulasi browser.
- Regresi mencakup 40 simulasi Uji, 960 tampilan kartu dan pengujian visual fase 2.

## U16 · Audit integrasi desktop dan mobile

**Keputusan** — Pemilik menyetujui rilis web U16. [Manifest produksi](https://radr.nxtdev.xyz/gameradr/dioblo/release.json) mencatat commit dan hash setiap berkas. Build web tidak menyertakan galeri QA, APK atau paket OTA. Tahan rilis Android sampai uji perangkat fisik dan verifikasi paket media di server. Tidak ada perubahan pada penyimpanan, ekonomi, API beta atau orientasi.

[Galeri interaktif](u16/index.html) · [Desktop](u16/desktop.png) · [Mobile](u16/mobile.png) · [568 × 320](u16/small.png) · [Monokrom](u16/grayscale.png)

Pembanding lokal berasal dari commit produksi acuan `8e78651`. U16 memuat 55 pasangan PNG dengan ukuran terverifikasi, 11 skenario pada 1280 × 720, 900 × 450, 844 × 390, 667 × 320 dan 568 × 320. Kelas Pemburu, Lv. 10, seed 303, 401 koin. Galeri menautkan bukti per tahap. Pemeriksaan dimensi 265 pasangan U04–U15 tidak menemukan pasangan hilang atau beda ukuran. Sebagian gambar lama menunjukkan tahap antara. Gunakan perbandingan U16 untuk kondisi terintegrasi.

| Area | Hasil audit lokal |
|---|---|
| U01–U05 · HUD | Atlas ramuan, stok nol dan tiga digit, fallback, posisi bar, indikator terkunci, kontrol mouse, sentuhan dan gamepad simulasi lulus. |
| U06–U07 · Kraton | Pintu Jelajah dan Meditasi masih memakai tombol kecil. Keduanya kini memakai bingkai batu dan perunggu yang sama. Tinggi target terkecil pada kedua panel naik dari 11 menjadi 39 unit logis. Uji mouse dan sentuh mencakup pemulihan, pemilihan L3, turun ke L3, Kitab, Kiai dan Lumbung. Gema memakai Primbon. |
| U08–U09 · Inventaris dan jurus | Tas kosong, transfer, perbandingan, enam relik boss, jurus terkunci, spesialisasi dan mutasi lulus. Uji headless mengikuti struktur tombol inventaris dan daftar NPC terkini. |
| U10–U11 · Warisan dan Uji | 960 tampilan kartu, tanpa overflow, artwork hilang atau aksi tak terjangkau. |
| U12–U13 · Primbon dan beta | Lima adegan intro ID dan EN diperiksa di lima ukuran. Intro ekspor berjalan sampai judul. Beta diuji dengan server lokal, panel Grup, simulasi status menyambung ulang, HUD boss dan pergantian input. Tidak mensimulasikan gangguan jaringan operator. |
| U14 · Peta | 42 tampilan. Kontras minimum teks 2,03 menjadi 9,51 dan garis 1,43 menjadi 5,27 terhadap latar aktual. Pemilihan tujuan lewat mouse, sentuh dan D-pad lulus. |
| U15 · Hasil Uji | Ikon SVG terpisah tidak ikut ekspor. Keduanya disematkan di CSS. Potret dan kedua lambang berhasil didekode dari build web hasil ekspor. |

### Pengukuran dan pengujian

- `npm run verify`, `npm run test:browser`, `npm run test:party`, `tools/rc-cards.cjs`, `tools/trial-browser.cjs`, `tools/hub-touch-browser.cjs`, tes aksi U07, progresi U09, kontrol U12, beta U13, keterbacaan U14, orb dan HUD Pesilat lulus. Suite browser dan party dijalankan sebelum sentuhan akhir panel Kraton. Tes panel dan klik dijalankan kembali setelahnya. Pemeriksa sumber mengabaikan salinan build di output lokal dan mengenali tanda minus serta dua simbol navigasi.
- `tools/u16-contrast.cjs` mengukur 199 teks di lima panel Canvas Kraton pada 568 × 320 dalam ID dan EN. Minimum 7,77:1 sebelum antialiasing. Ini sampel, belum mengukur seluruh overlay, semua latar pertarungan dan seluruh status fokus.
- `tools/rc-browser.cjs` membandingkan Pemburu lantai 4 di Chrome 844 × 390, 36 sampel per build per putaran. Waktu mencakup simulasi dan pengiriman perintah gambar. Tidak mengukur penyelesaian GPU atau FPS perangkat.

| p95 (ms) | Acuan | Kandidat |
|---|---:|---:|
| Awal sebelum sentuhan akhir | 1,78 | 1,92 |
| Ulang 1 | 1,22 | 1,10 |
| Ulang 2 | 1,06 | 1,24 |
| Ulang 3 | 1,16 | 1,16 |

Median p95 tiga pengulangan sama. Perlambatan di atas 5% tidak konsisten. Pantau variasi di perangkat fisik.

### Paket lokal dan batas rilis

Snapshot QA terisolasi `766dd51c2611` mencakup perubahan lokal, terpisah dari riwayat proyek. Ekspor web 539 berkas. APK debug solo, JDK 17, SDK 36, Gradle 8.13, 1.371.238 byte. Uji paket berjalan pada Chrome Canvas dan WebGL dengan arsip APK serta OTA lokal. Verifikasi menu solo, narasi, Primbon, blokir online, tombol kembali, input, pembelian jurus dan checkpoint boss lulus. ADB tidak mendeteksi perangkat. Belum diuji instalasi, jaringan OTA, performa termal, pembaca layar atau controller fisik. OTA baru 69.119.413 byte, SHA-256 `9200fd523f92319f2cf91da52755da8279f1289c58f39ae8c5d807ea888d471b`, belum diunggah. Paket debug bukan unduhan siap distribusi.

Reproduksi lokal dengan Chrome dan Playwright. Atur `BASELINE_URL` ke server checkout acuan, `BASE_URL` ke kandidat dan `EXPORT_URL` ke ekspor. Jalankan `node tools/u16-browser.cjs`, `node tools/u16-contrast.cjs`, `node tools/u16-export.cjs` dan `node tools/u16-compare.cjs`. Untuk pengukuran gunakan `PROD_URL` ke server acuan lokal.

## Pembagian kerja

Satu ID untuk satu perubahan kecil yang bisa ditinjau sendiri. PIC berikut adalah usulan pembagian peran. Setiap kartu dapat dipindahkan dari Siap ke Dikerjakan, Ditinjau, lalu Lulus. U01–U16 selesai untuk web.

| ID | PIC | Setelah | Perubahan dan lokasi | Selesai jika |
|---|---|---|---|---|
| U01 | HUD | Lulus | Satukan pemetaan tile 6 dan 7, pakai gambar mobile di `combat-hud.js` dan `interface.js`. | Kedua botol desktop cocok dengan contoh 06. Input, orb dan mobile tidak berubah. |
| U02 | QA | Lulus | Tambah tes stok asimetris, fallback dan pergantian keyboard/gamepad di solo dan beta. | Seluruh kasus paket pertama lulus dengan bukti sebelum/sesudah. |
| U03 | Art direction | Ditinjau | Buat lembar acuan dari 02, 06, 07 dan contoh satu tombol dalam semua keadaan. Petakan ke `hud-metal.js` serta `interface.css`. | Canvas dan DOM memakai peran warna, garis dan fokus yang dapat dibandingkan berdampingan. |
| U04 | HUD | Acuan | Rapikan ruang Lv/XP dan bilah jurus di `combat-hud.js`. | Lv 60, XP panjang dan nama lantai ID/EN tidak menyentuh bingkai. Uji juga saat bar boss aktif. |
| U05 | Input | Acuan | Satukan arti kunci, cooldown, Roh kurang dan siap pada `interface.js` dan bilah desktop. | Slot, detik, syarat level dan pemicu kill Uji dapat dibedakan. Slot solo tidak diberi level online yang keliru. |
| U06 | Kraton | Acuan | Terapkan bingkai ringkas pada status Kraton, Menu dan petunjuk NPC di `scenes/hub.js`. | Identitas hero jelas. Nama hanya saat dekat. Area jalan dan joystick tetap bebas. |
| U07 | Kraton | Acuan | Kerjakan Kitab dahulu lalu gunakan panel yang sama untuk Kiai dan Lumbung. | Petunjuk dunia hilang saat panel terbuka. Lima jurus, rank, biaya dan tombol tetap bisa diakses. |
| U08 | Inventaris | Acuan | Stabilkan header, tab dan area gulir Tas/Karakter di `interface.js` dan `interface.css`. | Pindah tab tidak mengubah letak Tutup. Isi lanjutan terlihat lewat penanda gulir. Equip dan drop mudah dibedakan. |
| U09 | Progression | Acuan | Terapkan dudukan medali yang sama pada Jurus dan Pohon Jurus di `skill-tree-view.js` dan CSS. | Dipelajari, dipilih, terkunci dan fokus dapat dibedakan dalam skala abu-abu. |
| U10 | Art | Acuan | Cocokkan ID berkah dengan seni Warisan di `reward-art.js` dan `legendary-art.js`. Mulai dari Pamor Pemutus. | ID dan kelas yang sama punya ikon utama sama. Efek berbeda tetap punya teks dan angka sesuai mode. |
| U11 | Trial | Acuan | Gunakan satu struktur kartu untuk Warisan dan Uji di `trial-view.js` dan `interface.css`. | Aksi utama terbaca dahulu. Syarat segel dan hadiah tidak berulang. Matriks 960 panel tetap muat. |
| U12 | Panel | Acuan | Sesuaikan slider, pilihan, tombol tutup dan indikator gulir Primbon/Pengaturan. | Fokus, keyboard, label pembaca layar, sentuhan dan gulir tetap berfungsi. Tidak membuat pengganti select kustom. |
| U13 | Beta | Acuan | Ringkas `online/controls.js` dan `online/controls.css`. Gunakan tepi layar untuk Grup. | Hanya satu set vital dan satu Peta. Hero serta peringatan boss terlihat. Keluar, status online dan permadeath tetap jelas. |
| U14 | QA | Acuan | Uji kontras dan status tujuan pada `floor-chart.js` di lantai terang dan gelap. | Rute terpilih, tersedia, dan terkunci dapat dikenali tanpa warna. |
| U15 | Trial | Acuan | Beri tanda kemenangan dan gugur berbeda di `trial-view.js`, ambil hierarki dari `online/afterlife.js`. | Hasil terbaca saat animasi mati. Hero, sebab, berkah dan aksi berikutnya jelas tanpa mengubah save. |
| U16 | Integrasi | Disetujui untuk web | Bandingkan seluruh paket dengan galeri di ukuran asli. | Semua syarat bersama di bawah lulus. Lampirkan perbedaan yang tersisa dan keputusan rilis. |

## Urutan dan pengaman

1. Mulai U01 dan U03 paralel. U02 menutup uji percontohan. Tinjau satu gambar desktop dan mobile berdampingan sebelum memperluas pekerjaan.
2. Setelah acuan disepakati, jalankan jalur HUD, Kraton, inventaris, kartu dan QA peta secara terpisah mengikuti prasyarat tabel. Satu integrator menggabungkan perubahan pada `interface.js` dan `interface.css`. Batasi CSS ke komponen yang dimiliki. Hindari perubahan global pada semua tombol.
3. Gabungkan U13 dan U15 setelah dependensinya lulus. U16 memeriksa ulang seluruh alur. Jangan mengganti mekanik, keseimbangan, data save, API beta atau orientasi mobile.

**Syarat bersama per tugas**

- Kirim screenshot sebelum dan sesudah pada seed, kelas, bahasa, stok, dan resolusi sama. Sertakan keadaan gagal, kosong atau terkunci yang relevan. Gunakan 1280 × 720, 900 × 450, 844 × 390, 667 × 320 dan 568 × 320. Cek ID dan EN, gamepad, mouse dan touch. Uji Android solo di perangkat fisik sebelum rilis.
- Target usulan berupa teks biasa ≥4,5:1, kontrol penting ≥3:1, sasaran sentuh minimal 44 × 44 CSS px, fokus jelas dan animasi tetap terbaca saat reduced motion aktif. Ukur warna terhadap latar aktual dan pisahkan syarat ukuran sentuh dari ukuran gambar.
- Jalankan tes sesuai fitur di `tools/` — `vital-orbs-test.mjs`, `pesilat-hud-test.mjs`, `hub-touch-browser.cjs`, `inventory-browser.cjs`, `skill-tree-browser.cjs`, `legacy-browser.cjs`, `trial-browser.cjs`, `rc-cards.cjs`, `journey-browser.cjs` dan `online-play-browser.cjs`. U16 menjalankan `npm run verify`, `npm run test:browser`, `npm run test:party` dan tes paket Android. Perbarui import map dengan `npm run assets` bila runtime berubah.
- Bandingkan p95 dengan build acuan pada mesin yang sama lewat `tools/rc-browser.cjs`. Tinjau ulang bila melambat lebih dari 5% secara konsisten. Hindari dekode gambar atau alokasi tekstur per frame.

**Batas audit awal sebelum U01.** Gerbang bahasa dilihat langsung di Radr. Gambar lain berasal dari pengujian lokal dan bukti RC1 yang sama dengan runtime produksi. Pengujian memakai Chrome, simulasi sentuh dan server beta lokal. Cuplikan Canvas tidak merekam overlay DOM. Belum ada pengukuran rasio kontras, uji pembaca layar, panas perangkat, atau uji pengguna. Kitab menjadi sampel panel NPC. Periksa stasiun lain, intro lengkap, kondisi sambungan putus, dan HUD boss saat efek menumpuk pada U16.
