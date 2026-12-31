# Dioblo Phase 2 · RC1

**Keputusan rilis — lanjut ke playtest internal. Tahan publikasi, monetisasi dan deployment.** Kandidat web dan APK berasal dari `bac06eef1be48a3a54371c468d23420e82f4105e` di `integration/phase2-rc`. Keduanya masih memuat materi untuk uji internal. Tidak ada perubahan yang dikirim ke main, GitHub, itch.io atau VPS.

## Sumber dan resolusi integrasi

| Sumber | Commit yang diperiksa | Hasil |
| --- | --- | --- |
| Produksi dan main | `5b5242a` | Salinan ekspor lokal dengan manifest dan hash file terverifikasi. File tak terlacak `assets/cinematic/narration/04-pahlawan.mp3` dan `output/` dibiarkan di worktree main. |
| Gameplay | `9617f79`, `ae49468`, `a4611f5`, `991153f` | Empat commit sejak main. Worktree bersih. Berkah, pusaka, tempo serangan, progres dan simulasi. |
| Visual | `5a36dda`, `7dcc50f`, `a0a60b9`, `850b27c` | Empat commit sejak main. Worktree bersih. Siluet, cache, audio, atmosfer, kartu, tes dan kontrak. |
| Integrasi | `8ecdd92`, `bac06ee` | Empat konflik terselesaikan. Dua kelompok skrip tes dipertahankan, adapter disambungkan ke scene, kartu memakai data gameplay dan ikon visual, lalu import map dibuat ulang. |

- Adapter visual menangani semburan dan audio bersama. Logika permainan tetap mengendalikan damage, proyektil dan lintasan petir. Integrasi menghapus efek ganda, memperbaiki sudut vertikal, mengarahkan suara ke mixer SFX dan menggunakan jam audio untuk membatasi pengulangan suara antar-lantai.
- Koreksi cooldown, serangan roh sementara, kera setiap enam tembakan, pantulan proyektil, sengatan area ketukan keempat, bonus kecepatan saat Darah menipis, serangan balasan dan biaya Roh. Damage sekunder tidak menggandakan kritik, pemulihan per pukulan atau pengali ujian.
- Hindari penimpaan senjata, buka akses Tombak Guntur, periksa tangan kosong dan ruang tas, cegah penempaan di luar saudagar, kunci hadiah objektif sebelum checkpoint. Pesilat memperoleh pengganti tanpa senjata.
- Progres kampanye bisa dipilih melalui Tas → Jurus dengan konfirmasi kedua. Save awal tidak dimodifikasi hanya karena dibaca. Level 35, 45 dan 60 memberi bonus statistik. Mutasi dalam versi ini berupa modifier statistik hero. Belum ada rangkaian animasi unik untuk setiap mutasi.
- Tidak ada diff pada `src/online/`, `server/` atau `assets/`. Modul bersama tetap diuji. Multiplayer beta tetap tersedia di web. Android memakai ekspor solo.

## Bukti pengujian

| Pemeriksaan | Hasil dan batasan |
| --- | --- |
| `npm run verify` | Lulus. Cakupan mencakup 400 lantai deterministik, collision, ekspedisi, save, pengujian Pesilat, 104 pasangan latihan, 24 pola serangan boss, enam Guardian, Kumbookarno, render dan autopilot. |
| `test:phase2`, `test:visuals` | Lulus. Lima pusaka, migrasi save, semua kelas, batas summon dan efek berantai, pengaman hadiah, biaya Roh, combo dan enam material. Tes visual awal memakai 10 contoh event. |
| `test:trial`, `sim:balance` | 40 ujian dari 20 seed pada dua jalur awal, tiga peristiwa, replay, resume, isolasi kampanye. Jalur ketiga diuji terpisah. 100/100 lantai valid, 46 ID berkah muncul. Seed 17 dimenangkan Satria 65 dtk, Pemburu 50, Dukun 68 dan Pesilat 61. |
| Chrome pada ekspor RC1 | `tools/trial-browser.cjs` lulus di 667 × 320 dengan tap, jeda, reload, jalur, event, akhir, replay, mati dan kembali. Skrip mempercepat kill penjaga dan boss untuk menguji transisi. Bot terpisah memakai input permainan. |
| UI dan gear RC1 | `rc-cards.cjs` menguji 960 panel ID/EN di 568 × 320, 55 pilihan unik, semua ID berkah muncul, nol luapan terdeteksi. `wardrobe-browser.cjs` memeriksa 1.152 kombinasi dan 320 pose di empat kelas, dua gender dan delapan arah. `inventory-browser.cjs` lulus pada desktop dan ponsel. Perubahan piksel belum membuktikan bebas clipping. |
| Respons audiovisual RC1 | `rc-browser.cjs` menemukan 28 jenis event literal. Seluruhnya meminta VFX dan tersambung ke bus Web Audio saat diuji terpisah. Konfirmasi spesialisasi dan mutasi berhasil dengan sentuhan. Uji ini memeriksa jalur sinyal. Keterbacaan di tengah kerumunan, suara serentak dan efek yang tertutup panel masih perlu dinilai langsung. |
| Suite browser dan beta | `test:browser`, `test:gallery`, `test:party`, `test:endurance` lulus selama integrasi. Dua browser berbagi sesi. Mouse, touch dan gamepad diuji saat mundur dan menembak. Delapan pemain lokal, 1.262 tick dalam 62 dtk. Ini belum mengukur jaringan publik. Suite luas dimulai sebelum koreksi kartu terakhir. Ekspor final diuji ulang secara terarah seperti di atas, bersama `verify` dan `test:online`. |
| Android | Tes Java mencakup rute, media, interupsi, retry, reuse offline dan seeking. Tes consent dan payload analytics menggunakan adaptor tiruan. Tes isi APK pada Chrome Canvas dan WebGL meliputi boot, narasi, menu solo, pemblokiran online, Bestiary, Back, pembelian skill dan reload setelah tiga heal Kumbookarno. |

## Perbandingan dengan produksi

| Waktu step dan draw | Produksi | RC1 | Perubahan |
| --- | ---: | ---: | ---: |
| p50 | 0,82 ms | 0,74 ms | −9,8% |
| p95 | 1,98 ms | 1,48 ms | −25,3% |
| p99 | 2,84 ms | 2,52 ms | −11,3% |

p95 per sesi dari produksi ke RC1 adalah 2,26 → 2,52 ms, 2,52 → 1,46 ms dan 1,62 → 0,96 ms. Sesi pertama lebih lambat. Variasi antarsesi cukup besar sehingga hasil agregat belum menjamin peningkatan di semua perangkat.

Pengukuran lewat `tools/rc-browser.cjs` memakai `PROD_URL` dan `BASE_URL` lokal. Chrome headless WebGL, viewport sentuh 844 × 390, Pemburu wanita, lantai 4, seed 17, serangan ditahan. Tiap sesi mengurutkan versi lama, baru, baru, lama, lama, baru. Tiga sesi terpisah, 108 sampel per versi. Setiap sampel adalah rata-rata lima pasangan step dan draw setelah pemanasan. Persentil dihitung dengan nearest rank. Angka mencakup waktu CPU dan pengiriman perintah gambar. GPU, vsync, panas, perangkat Android dan boss padat efek belum terukur.

| Ukuran | Produksi | RC1 |
| --- | ---: | ---: |
| Entri dalam manifest web | 494 | 512 |
| Byte terdaftar, sebelum kompresi | 70.292.510 | 70.535.091 |
| Media | 186 | 186, identik byte demi byte |

## Paket dan reproduksi

- `Dioblo-Phase2-RC1.zip` berukuran 68.789.338 byte. Ekstrak, lalu jalankan `python3 -m http.server 19367 --bind 127.0.0.1` dari direktori berisi index.html. Untuk ekspor ulang gunakan `python3 tools/export-runtime.py <folder-baru> --revision bac06ee`. Arsip diuji dengan CRC dan seluruh isi dibandingkan dengan manifest SHA-256.
- `Dioblo-Phase2-RC1.apk` berukuran 1.143.438 byte. Paket `xyz.nxtdev.radr.dioblo.rc`, min API 26, target 35, tanda tangan uji v2 dan v3 valid, tanpa Firebase aktif. Toolchain lokal JDK 17, SDK 35, aapt2, javac, d8, zipalign dan apksigner dengan host, exporter dan pemeriksa aset proyek. SDK 36 untuk jalur Gradle resmi belum tersedia. APK ini dipasang terpisah dari aplikasi produksi.
- Unduhan pertama membutuhkan paket media 67.711.999 byte. Pemeriksaan baca saja ke Radr menghasilkan HTTP 206 untuk byte 0–63 dan hash unduhan penuh `a2bb58b99e0c358838a737858c38fa48a2abc6a3bbe239e07fc28f973ae64f57`. Paket lama ini cocok persis. Tidak ada unggahan.
- Pengujian sintetis selama empat detik menghasilkan 240, 360 dan 480 draw untuk 60, 90 dan 120 Hz dengan 300 tick simulasi masing-masing. Angka tersebut menguji penjadwalan. Belum ada klaim FPS aktual atau uji instalasi fisik.

## Risiko dan keputusan berikut

1. **Blokir distribusi komersial.** Enam MP3 narasi Free dan empat lembar potret wajah membutuhkan penggantian atau izin yang sesuai. 176 gambar lainnya masih perlu bukti hak penggunaan. Lihat [audit media](PHASE2-ASSET-PROVENANCE.md). Siapkan paket solo khusus itch.io, periksa iframe, penyimpanan dan pengungkapan AI sebelum meminta persetujuan.
2. **Balance S4.** Bot memenangkan 12/12 run dengan rata-rata 58,3 detik simulasi, 34,2 kill dan 580,9 koin. Semua tiga run Dukun mencatat nol sinergi aktif. Sampel kecil dan bot mengetahui peta. Uji pemain baru untuk memeriksa tempo 10–15 menit, pilihan berkah, replay, frekuensi sinergi, ekonomi dan tingkat kemenangan. Jangan menyimpulkan retensi dari bot.
3. **Variasi.** Empat objektif masih memakai satu aturan segel dengan hadiah berbeda. Jalur Murka dan Pusaka sama-sama memakai lantai hutan. Mode ekspedisi tambahan belum menjadi alur terpisah. Reaksi lingkungan lanjutan, animasi aura set dan keseimbangan endgame masih terbuka.
4. **Perangkat.** Uji fresh install, instalasi ulang, unduhan terputus, mode pesawat setelah cache, rotasi, sentuhan serentak, suspend/resume, audio dan profiler temperatur selama pertarungan berat. Jalankan konfigurasi target API 36 sebelum mempertimbangkan distribusi Android.
5. **Rilis.** Tunggu persetujuan eksplisit pemilik. Belum ada push, merge ke main, deployment, publikasi ataupun aktivasi analytics produksi.
