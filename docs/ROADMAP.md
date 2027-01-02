# Dioblo · Roadmap dan pembagian kerja

**Prioritas 1.6 Pusaka Hidup adalah roguelike single player di web dan Android.** Pemain memilih hadiah, mengubah strategi, lalu mencoba lagi dengan kombinasi berbeda. Multiplayer web masuk fase terakhir. Mode beta yang ada tetap terpisah dan tidak menjadi syarat rilis solo. **2.0 Kebangkitan Pusaka** menjadi arah pengembangan berikutnya. Versi dan harga di sini masih usulan.

## Konsistensi UI dan HUD setelah RC1

[Audit visual dan tugas U01–U16](UI-HUD-AUDIT.md) · U01–[U15](u15/index.html) menjadi acuan. [U16 · Integrasi desktop dan mobile](u16/index.html) disetujui untuk [rilis web Radr](https://radr.nxtdev.xyz/gameradr/dioblo/). Layanan beta dan OTA Android tetap pada versi sebelumnya. Rilis Android menunggu uji perangkat fisik dan validasi distribusi media.

## Phase 2 · Acuan pengujian RC1 sebelum U16

[Keputusan rilis dan bukti QA](PHASE2-RC.md) · [Aturan Uji Pusaka](UJI-PUSAKA.md) · [Inventaris hak media](PHASE2-ASSET-PROVENANCE.md)

- **Sudah bisa diuji** — tiga jalur, empat variasi hadiah penjaga, lima pusaka, sinergi, pilihan permanen kampanye, serta respons visual dan suara. Kode kandidat ada di `integration/phase2-rc` pada `bac06ee`.
- **S4 dan Q1** — ukur waktu run, kegagalan, keputusan pemain dan keinginan untuk mengulang. Periksa khususnya kemudahan boss dan frekuensi sinergi Dukun. Validasi animasi, keterbacaan dan suara di perangkat nyata.
- **A1 dan A2** — ukur frame lambat, memori, suhu dan pemasangan OTA di Android. Uji target API 36 dengan konfigurasi rilis. APK uji API 35 memakai ID aplikasi tersendiri.
- **I1** — tahan publikasi. Ganti narasi Free, selesaikan izin rupa tokoh dan audit gambar lainnya. Siapkan ekspor demo solo terpisah saat hak aset selesai.
- **Masih terbuka** — variasi mekanik objektif, reaksi lingkungan air dan petir, aura set lengkap, validasi S4 dan persetujuan pemilik untuk rilis. Multiplayer beta web tetap di fase akhir.

## Cara membagi pekerjaan

Ambil satu ID, isi PIC dan ubah status di tabel. **Siap** bisa dimulai sekarang. **Menunggu** perlu hasil dari ID di kolom Prasyarat. Lanjutkan ke **Dikerjakan → Ditinjau → Selesai**. Saat ditinjau, tautkan PR dan bukti uji pada ID terkait. PIC kosong berarti belum ditugaskan.

## Urutan pengerjaan

1. **Prototipe satu run** — bagi tiga jalur paralel. Gameplay menangani S1 → S2, desain level menangani W1 → S3, art dan combat menangani G1 + C1. A1 dan I1 bisa berjalan sejak awal.
2. **Playtest solo** — satukan ketiga jalur di S4. Uji dulu apakah pemain ingin mengulang dan mencoba build lain sebelum memperbanyak konten.
3. **Perluasan 1.6** — gunakan hasil S4 untuk menyeimbangkan G2, D2 dan W2. Selesaikan optimasi dan QA solo. Demo itch.io bisa diuji lebih awal setelah S4 dan pemeriksaan aset.
4. **2.0 solo** — pilih pekerjaan B1–B6 dan B8 berdasarkan hasil playtest. Prioritaskan variasi run dan endgame.
5. **Fase akhir** — buka kembali pekerjaan multiplayer setelah evaluasi solo. Tidak ada pekerjaan M atau B7 yang menghambat solo.

## Prototipe roguelike · Sasaran 10–15 menit

Gunakan sistem yang sudah ada untuk hadiah, jurus, ruangan, encounter dan boss. Angka di bawah adalah sasaran awal playtest.

**Versi web · Uji Pusaka** — S1–S3 dan perluasan RC1 tersedia di [panduan playtest](UJI-PUSAKA.md). Target 10–15 menit masih perlu diuji pada pemain.

| ID | Tim / PIC | Status | Prasyarat | Hasil dan kriteria selesai |
|---|---|---|---|---|
| S1 | Gameplay / Codex | Ditinjau | — | Definisikan awal, pilihan hadiah, risiko, boss, hasil dan main lagi. Pisahkan bonus sementara dari progres hero. Save lama tetap bisa dimuat. Uji keluar-masuk di tengah run tanpa menggandakan hadiah. |
| S2 | Gameplay / Codex | Ditinjau | S1 | Beri pilihan satu dari tiga berkah yang cocok dengan kelas. Contoh Pemburu memilih panah pecah, racun atau bantuan kera. Uji sedikitnya dua kombinasi berbeda untuk tiap kelas dan reset bonus saat run baru. |
| S3 | Level design / Codex | Ditinjau | W1, S1 | Sediakan pilihan jalur aman atau berisiko dengan imbalan yang terlihat sebelum memilih. Akhiri dengan satu guardian. Verifikasi 20 seed, jalur selalu tersambung dan Kumbookarno tetap encounter langka terpisah. |
| S4 | UX dan QA / Codex | Dikerjakan | S2, S3, G1, C1 | Tampilkan penyebab kematian atau kemenangan, kombinasi berkah dan tombol main lagi. Uji minimal lima pemain tanpa arahan di web dan Android. Catat waktu ke pilihan pertama, penyelesaian, berapa yang mengulang sukarela dan mengganti build. Catat keputusan perbaikan sebelum ekspansi. |

## 1.6 · Paket kerja solo

| ID | Tim / PIC | Status | Prasyarat | Hasil dan kriteria selesai |
|---|---|---|---|---|
| R1 | Rilis / — | Siap | — | Bandingkan commit lokal, GitHub, RADR dan isi APK. Catat kandidat rilis, perbedaan per platform, checksum dan langkah rollback. Uji muat save lama. |
| A1 | Android / — | Siap | — | Rekam waktu frame p50/p95/p99, memori dan suhu di perangkat fisik saat jelajah dan boss selama 15 menit. Catat model, refresh rate dan pengaturan. |
| G1 | Art dan animasi / Codex | Ditinjau | — | Buat prototipe Keris Naga Sasra dan Tameng Garuda dengan titik genggam dan lapisan depan/belakang. Periksa tangan, siluet dan clipping di wardrobe dan dunia, 8 arah, idle, jalan, serang dan cast. |
| C1 | Combat dan audio / Codex | Dikerjakan | — | Prototipe hit stop singkat khusus solo, reaksi arah pukulan, perfect dodge/block dan suara per material. Uji timing input, peringatan boss dan keterbacaan di layar kecil. |
| D1 | Desain sistem / — | Dikerjakan | — | Tentukan biaya, pilihan, efek dan migrasi poin hingga Lv.60. Simulasikan dua build berbeda per kelas. Simpan enam poin lama dan bedakan bonus run dari poin permanen. |
| W1 | Level design / Codex | Dikerjakan | — | Prototipe Alas Purwo dengan altar terkutuk, pedagang dan ruang rahasia. Seed sama menghasilkan encounter sama. Jalur keluar, arena boss dan spawn harus tetap valid. |
| G2 | Gameplay dan art / — | Dikerjakan | S4 | Implementasikan lima pusaka di bawah, animasi idle, aura set dan efek upgrade. Uji dua gender dan seluruh kelas yang kompatibel. Pesilat tetap tangan kosong. |
| D2 | Gameplay dan UI / — | Dikerjakan | D1, S4 | Implementasikan spesialisasi dan preview sebelum memilih. Uji save lama, reset bonus run, kematian dan pemulihan sesi solo. |
| W2 | Gameplay dan VFX / — | Dikerjakan | S4 | Prototipe air + petir dan racun + api. Batasi reaksi berantai. Uji damage hanya sekali per pemicu, objek pecah dan jalur aman untuk menghindar. |
| A2 | Rendering / — | Dikerjakan | A1, G2, W2 | Optimalkan hambatan terukur dengan atlas, batching, pool partikel, cache gear terbatas dan kualitas adaptif. Ulangi skenario A1 dan lampirkan hasil sebelum/sesudah. |
| A3 | Platform / — | Siap | — | Uji OTA terputus, pembaruan inkremental, backup/restore save dan bermain offline. Target APK awal di bawah 5 MB. Uji Analytics opt-in dan opt-out tanpa mengirim nama hero. |
| Q1 | QA / — | Dikerjakan | R1, S4, A2, A3, D2 | Verifikasi empat kelas, bahasa ID/EN, touch landscape, mouse dan gamepad. Lampirkan hasil per platform, risiko tersisa dan rekomendasi rilis. |

### Acuan desain

- **Pusaka** — Keris Naga Sasra memanggil naga tiap serangan ketiga, Tombak Guntur menyambar berantai, Busur Alas Purwo membelah panah, Tongkat Nyai Roro Kidul memanggil ombak, Tameng Garuda memantulkan proyektil.
- **Spesialisasi** — Satria (Panglima Perang, Penjaga Kraton, Kesatria Api), Pemburu (Penembak Jitu, Penguasa Rimba, Pemburu Racun), Dukun (Pemanggil Arwah, Penguasa Badai, Ilmu Hitam), Pesilat (Pukulan Guntur, Bayangan Maut, Tenaga Dalam).
- **Milestone usulan** — Lv.1–10 dasar, 15 spesialisasi, 25 mutasi jurus, 35 ultimate, 45 pasif legendaris, 60 awakening. Pertahankan kompatibilitas [pohon jurus saat ini](SKILL-TREE.md).
- **Android** — solo saja. Sasaran perangkat kelas bawah 30–60 FPS, menengah 60 FPS, unggulan 90–120 FPS. Laporkan hasil fisik terpisah dari simulasi. [Petunjuk pengujian](../android/README.md).
- **Hardcore web** — server menentukan progres dan kematian permanen. Pertahankan [aturan Kumbookarno](KUMBOOKARNO.md), termasuk tiga pemulihan dan bonus damage kumulatif hingga 75%.

## itch.io · Validasi pasar

| ID | Tim / PIC | Status | Prasyarat | Hasil dan kriteria selesai |
|---|---|---|---|---|
| I1 | Produksi / — | Dikerjakan | — | Inventarisasi hak setiap aset termasuk suara, musik, font, rupa tokoh, nama dan materi promosi. Rekam bukti izin atau ganti aset. Keluarkan [narasi Free](CINEMATIC-AUDIO.md) dari build komersial termasuk demo promosinya. Perbarui kredit dan deklarasi AI. |
| I2 | Web / — | Siap | — | Paket HTML5 solo dengan index.html di akar ZIP. Hilangkan panggilan API multiplayer dan file privat. Uji iframe, fullscreen, audio, save setelah reload dan mobile landscape. Periksa [batas upload](https://itch.io/docs/creators/html5). |
| I3 | Produk dan QA / — | Menunggu | I1, I2, S4 | Siapkan demo 10–15 menit dengan empat kelas, satu pusaka dan satu boss. Uji tertutup, catat penyelesaian, replay, masalah teknis dan minat membeli. Pisahkan hasil per perangkat. |
| I4 | Produk / — | Menunggu | I3 | Bandingkan dukungan sukarela dengan paket unduhan berbayar berisi konten tambahan. Tentukan harga uji, biaya dan pembeda dari RADR gratis. Putuskan lanjut atau revisi sebelum publikasi. |

## 2.0 · Backlog solo untuk dipecah setelah playtest

| ID | Tim | Ruang lingkup | Acuan awal |
|---|---|---|---|
| B1 | Art | Armor modular, helm, bahu, sarung tangan, sepatu dan transmog | G2 |
| B2 | Combat | Armor pecah, knockback, panah menancap, jejak darah, finisher, minyak + api, darah + ilmu hitam, angin + api | W2 |
| B3 | Dunia | Candi Terkubur, Rawa Mayat, Gunung Merapi, Laut Selatan, Kraton Gaib, pengungsi dan interaksi antarmusuh | W1 |
| B4 | Boss | Buto Ijo, Wewe Gombel, Banaspati, Genderuwo dan Leak. Masing-masing punya pola, suara, drop, animasi mati dan catatan Bestiary | C1, W1 |
| B5 | Kraton | Empu, Pande Besi, Dalang, Dukun, Saudagar, pendopo trofi, crafting, respec solo dan latihan DPS | D2, G2 |
| B6 | Endgame | Gerbang Sukma, endless dungeon, boss rush, daily seed, modifier kutukan, koleksi, achievement, New Game+ | D2, B4 |
| B8 | Analitik | Jika pemain setuju, ukur penyebab kematian, pilihan gear/jurus, durasi boss, kegagalan OTA dan performa per kelas perangkat | A3 |

## Fase akhir · Multiplayer web

Pertahankan beta yang ada. Sebelum mengadopsi mekanik solo, tentukan aturan hadiah bersama dan progres hardcore. Uji dua hingga delapan pemain. Android tetap solo.

| ID | Tim / PIC | Status | Prasyarat | Hasil dan kriteria selesai |
|---|---|---|---|---|
| M1 | Gameplay / — | Menunggu | Q1 dan evaluasi 2.0 solo | Perbaiki auto-equip online di server. Bandingkan DPS, pertahanan dan bonus set, sediakan kunci slot. Cakra putih Lv.4 tidak otomatis dijual demi Keris putih Lv.5. Uji juga pickup bersamaan dan reconnect. |
| M2 | Multiplayer / — | Menunggu | Q1 dan evaluasi 2.0 solo | Kirim ID dan rarity gear dari server saat masuk atau berubah. Dua klien melihat gear yang sama setelah swap dan reconnect. Ukur lalu lintas 8 pemain saat gear tetap. |
| B7 | Online / — | Menunggu | M1, M2 | Undangan party, perdagangan tervalidasi server, Hall of Fame dan leaderboard musiman. Evaluasi pertolongan sebelum mati tanpa membatalkan permadeath |

## Bukti uji untuk serah terima

Cantumkan ID, commit, platform, langkah reproduksi, hasil dan tautan bukti. Jalankan tes yang relevan seperti `npm run test:expedition`, `npm run test:online`, `npm run test:guardians` dan `node android/tests/frame-pacing.mjs`. Untuk perubahan visual, sertakan perbandingan sebelum/sesudah. Simpan demo video di GitHub, bukan VPS.
