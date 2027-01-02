# Pesilat — perbandingan perlengkapan

Buka `output/Dioblo-Pesilat.html` langsung di browser. Pilih set, arah dan gerakan. Putar untuk melihat gerakan lambat, atau gunakan tombol panah untuk memeriksa tiap frame. Mode 8 arah menunjukkan pria dan wanita bersamaan.

## Implementasi

Pesilat bertarung dengan tangan kosong. Tidak ada senjata atau tameng tambahan. Atlas WebP lokal 627 × 627 dibuat dengan OpenAI ImageGen dan memuat tiga rompi, tiga sabuk, ikat kepala, liontin dan jimat. Rompi memakai motif matahari, harimau dan sulur. Motif punggung diambil dari sulaman rompi. Varian kalung dan jimat memakai bentuk bersama dengan permata berbeda. Tampilan celana dan sandal dibedakan lewat selendang, sabuk dan lilitan di pergelangan kaki.

Titik kepala, pinggang, tangan dan kaki ada di `src/pesilat-gear.js` dalam koordinat pose sebelum pencerminan. Lima arah lukisan menghasilkan delapan arah layar. Rompi mengikuti kemiringan tubuh. Pada pose tertentu area lengan disisihkan supaya motif kain tidak menimpa tangan. Gambar memakai cache kostum yang sama dengan kelas lain. Pergantian aksesori saja juga memperbarui cache.

## Verifikasi lokal

Siapkan Playwright, Chrome dan BASE_URL yang menunjuk server lokal dari root Dioblo. Lembar sebelum perubahan sudah direkam dengan argumen tambahan `--before` pada renderer lama. Perintah berikut mempertahankan lembar awal.

```sh
for pair in utama gelap roh detail; do node tools/pesilat-browser.cjs "$pair"; done
node tools/pesilat-contact.cjs
node tools/pesilat-swap.cjs
node tools/pesilat-pack.cjs
node tools/pesilat-check.cjs
node tools/pesilat-directions.cjs
node tools/pesilat-strip.cjs
node tools/pesilat-combat-test.mjs
```

- 8 set × 2 gender × 8 arah × 24 sampel untuk diam, jalan, serang, mantra, dash, terkena serangan dan gugur.
- 13 item × 2 gender × 5 arah dasar × 20 pose untuk ganti-lepas, perbedaan piksel dan cache. Tiga arah cermin diperiksa terpisah.
- 304 pemeriksaan kedekatan titik tangan dengan siluet asli tanpa pose gugur. Pengujian piksel tidak menjamin posisi cincin pada ruas jari tertentu. Detail kecil dan lipatan dapat tersamarkan oleh pose. Penilaian manual memakai sampel di Chrome, tanpa perangkat Android fisik.
