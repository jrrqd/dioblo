# Uji Pusaka · Phase 2 RC1

Pilih **Uji Pusaka / Relic Trial** di menu utama, pilih kelas dan ambil satu dari tiga berkah. Hero mulai level 1 meskipun pengaturan level maksimum kampanye aktif. Setiap ujian memakai satu seed baru.

## Aturan

1. **Kuil.** Ikuti penanda buruan dan kalahkan penjaga bertanda atau kalahkan sepuluh musuh di tahap itu. Masuki tangga setelah segel pecah. Seed menentukan hadiah penjaga, elit, altar atau harta. Keempatnya memakai syarat segel yang sama. Hadiah diberikan sekali sebelum pilihan berikutnya dan ikut tersimpan.
2. **Persimpangan.** Jalur Teduh memulihkan 50% Darah maksimum dan memberi satu obat. Jalur Murka melewati Hutan Larangan, menambah 25% kerusakan yang diterima di hutan dan 35% damage serangan langsung sampai ujian selesai. Jalur Pusaka juga melewati hutan berbahaya. Pahlawan mendapat bonus serangan 20% dan hadiah kelas. Bonus kerusakan gabungan dari elit dan Jalur Pusaka dibatasi 45%. Ambil berkah kedua. Segel berikutnya mengikuti aturan yang sama.
3. **Perhentian terakhir.** Pilih istirahat atau tawaran altar, saudagar atau ruang rahasia sesuai seed. Saudagar dapat menempa pusaka seharga 60 koin jika hero bisa menerima pusaka baru. Ambil berkah ketiga lalu kalahkan Buto Ijo. Kumbookarno bisa hadir di hutan dan tidak menggantikan Buto Ijo.

Jurus kedua dan ketiga terbuka saat memasuki tahap baru. Jurus keempat dan kelima terbuka setelah 5 dan 10 kill kumulatif. Setiap tiga kill dengan jarak antarkill kurang dari enam detik langsung memulihkan elakan dan memotong jeda jurus tiga detik. Contoh kombinasi adalah Taring Kala untuk menjaga Darah tinggi dan Mata Garuda untuk memperkuat serangan saat Darah di atas 70%.

Satria meminjam Keris Naga Sasra dan Tameng Garuda. Di tahap akhir, gunakan Tahan Diri dalam 0,25 detik sebelum terkena serangan untuk menangkis satu pukulan dan memulihkan 10 Roh. Dengan berkah pantulan, proyektil yang dipantulkan memberi 12 Roh. Setiap serangan utama ketiga melepaskan naga api.

Hadiah kelas berupa Tombak Guntur, Busur Alas Purwo atau Tongkat Nyai Roro Kidul. Pusaka masuk ke tas jika ada senjata terpasang. Simpan tameng sebelum memasang Tombak Guntur. Pusaka duplikat atau tas penuh memberi 60 koin. Pesilat tetap bertangan kosong dan menerima 60 koin serta dua ramuan Roh.

Pilihan spesialisasi Lv.15 dan mutasi Lv.25 tersedia lewat Tas → Jurus di kampanye solo. Pilih untuk melihat opsi lalu pilih lagi untuk mengunci. Keduanya berlaku permanen pada hero itu. Uji Pusaka memakai hero terpisah.

**Jeda / Esc** membuka menu ujian. Jika keluar di tengah pertarungan, Lanjut Ujian mengulang tahap dari pintu masuk dengan kondisi dan perlengkapan saat tahap dimulai. Pilihan yang sudah dibuat tetap berlaku. Loot dan XP yang diperoleh setelah checkpoint itu ikut diulang. Memilih Akhiri Ujian, gugur atau menang menghapus checkpoint. Waktu terbaik disimpan per kelas, rute dan kesulitan di perangkat. Hero, lumbung dan riwayat kematian kampanye tetap terpisah. Primbon dan pengaturan tetap digunakan bersama.

## Pemeriksaan lokal

- [Laporan RC1](PHASE2-RC.md) memuat hasil pengujian, batasan serta perbandingan dengan build sebelumnya.
- `npm run test:phase2`, `npm run test:visuals` dan `npm run sim:balance` mencakup ketiga jalur, efek berkah, pusaka, migrasi, kontrol dan proteksi klaim hadiah.
- Jalankan `node tools/rc-browser.cjs` dan `node tools/rc-cards.cjs` dengan Playwright, Chrome dan `BASE_URL` yang berakhir dengan garis miring. `PROD_URL` opsional untuk perbandingan dua build lokal.

- `npm run test:trial` memeriksa 20 seed × 2 jalur, empat kelas, kedua cara membuka segel, tiga peristiwa, save, hasil, rekor dan pengulangan. Bot memainkan seed 17 lewat input biasa dengan pilihan Jalur Teduh. Bot tahu letak target dan tangga. Waktu simulasi 50–71 detik belum membuktikan sasaran 10–15 menit untuk pemain.
- Dengan server lokal dan Playwright, tetapkan `BASE_URL` ke alamat game lalu jalankan `node tools/trial-browser.cjs`. Tes memakai sentuhan, reload, jeda, pilihan dan main lagi. Musuh sasaran dan boss dikalahkan lewat skrip agar transisi dapat diulang.
- `node tools/wardrobe-browser.cjs` memeriksa perubahan piksel pada 1.152 kombinasi gear dan cache 320 pose. Periksa genggaman dan clipping secara visual sebelum rilis.

## Playtest berikutnya · S4

Minta minimal lima pemain mencoba tanpa arahan di web dan Android. Catat hasil tanpa data identitas. Amati apakah mereka menemukan tugas pembuka segel, bisa menjelaskan efek berkah dan memilih main lagi tanpa diminta.

| Sesi | Perangkat | Kelas dan rute | Detik ke pilihan pertama | Durasi dan hasil | Main lagi / ganti build | Hal membingungkan |
|---|---|---|---|---|---|---|
| 01 | | | | | | |
| 02 | | | | | | |
| 03 | | | | | | |
| 04 | | | | | | |
| 05 | | | | | | |

Bandingkan rute, pilihan berkah, penyebab kematian dan minat mengulang sebelum memperpanjang run atau menambah konten.
