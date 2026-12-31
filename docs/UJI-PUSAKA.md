# Uji Pusaka · Prototipe fase 1

Pilih **Uji Pusaka / Relic Trial** di menu utama, pilih kelas dan ambil satu dari tiga berkah. Hero mulai level 1 meskipun pengaturan level maksimum kampanye aktif. Setiap ujian memakai satu seed baru.

## Aturan

1. **Kuil.** Ikuti penanda buruan dan kalahkan penjaga bertanda atau kalahkan sepuluh musuh di tahap itu. Masuki tangga setelah segel pecah.
2. **Persimpangan.** Jalur Teduh memulihkan 50% Darah maksimum dan memberi satu obat. Jalur Murka melewati Hutan Larangan, menambah 25% kerusakan yang diterima di hutan dan 35% damage serangan langsung sampai ujian selesai. Ambil berkah kedua. Segel berikutnya mengikuti aturan yang sama.
3. **Perhentian terakhir.** Pilih istirahat atau tawaran altar, saudagar atau ruang rahasia sesuai seed. Ambil berkah ketiga lalu kalahkan Buto Ijo. Kumbookarno bisa hadir di hutan dan tidak menggantikan Buto Ijo.

Jurus kedua dan ketiga terbuka saat memasuki tahap baru. Jurus keempat dan kelima terbuka setelah 5 dan 10 kill kumulatif. Setiap tiga kill dengan jarak antarkill kurang dari enam detik langsung memulihkan elakan dan memotong jeda jurus tiga detik. Contoh kombinasi adalah Taring Kala untuk menjaga Darah tinggi dan Mata Garuda untuk memperkuat serangan saat Darah di atas 70%.

Satria meminjam Keris Naga Sasra dan Tameng Garuda. Di tahap akhir, gunakan Tahan Diri dalam 0,25 detik sebelum terkena serangan untuk menangkis satu pukulan dan memulihkan 10 Roh. Pusaka ini masih prototipe visual dan belum memiliki semua kemampuan yang direncanakan untuk G2.

**Jeda / Esc** membuka menu ujian. Jika keluar di tengah pertarungan, Lanjut Ujian mengulang tahap dari pintu masuk dengan kondisi dan perlengkapan saat tahap dimulai. Pilihan yang sudah dibuat tetap berlaku. Loot dan XP yang diperoleh setelah checkpoint itu ikut diulang. Memilih Akhiri Ujian, gugur atau menang menghapus checkpoint. Waktu terbaik disimpan per kelas, rute dan kesulitan di perangkat. Hero, lumbung dan riwayat kematian kampanye tetap terpisah. Primbon dan pengaturan tetap digunakan bersama.

## Pemeriksaan lokal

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
