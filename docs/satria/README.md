# Satria — tampilan perlengkapan

Buka `output/Dioblo-Satria.html` langsung di browser. File ini berisi rekaman kedua versi. Pilih set, arah, aksi, lalu Putar. Mode 8 arah membandingkan pria dan wanita pada waktu animasi yang sama. Perbesar memotong tepi untuk memeriksa tangan.

## Aturan gambar

- `src/satria-gear.js` memakai koordinat dari titik pijak, sebelum pencerminan. Lima arah lukisan menghasilkan delapan arah layar. Posisi tangan saat berjalan dan menyerang serta posisi kepala dan pinggang saat dash diukur terpisah untuk pria dan wanita.
- Bilah bawaan saat menyerang dibersihkan per pose ketika ada senjata pengganti. Kain di bawah bilah disampel dari pose tersebut. Sebagian lukisan tetap terlihat di balik pelat dada dan sabuk.
- Tameng berpindah ke punggung untuk tombak, gada, dash dan mantra. Senjata disandang ketika tangan bebas dibutuhkan. Saat gugur, posisi senjata dibedakan dari dash. Cincin memakai aksen sabuk saat tangan kosong atau tersembunyi.
- Atlas WebP dibuat dengan OpenAI ImageGen. Motif Garuda dan batik dipakai bersama. Warna dan ornamen membedakan varian. Item legendaris punya aksen cahaya. Angka damage dan hitbox tetap.
- Verifikasi mencakup 8 set × 2 gender × 8 arah × 24 sampel. Uji otomatis memeriksa pemilihan frame, batas gambar, perubahan piksel, cache dan mirror. Kewajaran pose dinilai manual pada sampel. Pengujian ini tidak mengukur FPS perangkat Android.

## Menjalankan ulang

Jalankan server dari root Dioblo dengan Chrome dan Playwright tersedia. Atur BASE_URL ke alamat server. Simpan rekaman awal sebelum mengganti renderer. Nama pasangan rimba, alt, bow, relic adalah penanda berkas yang mengikuti viewer Pemburu.

```sh
for pair in rimba alt bow relic; do node tools/satria-browser.cjs "$pair"; done
node tools/satria-swap.cjs
node tools/satria-pack.cjs
node tools/satria-check.cjs
node tools/satria-strip.cjs
```

Untuk merekam versi awal gunakan argumen tambahan `--before` hanya pada renderer lama. Lembar WebP dan HTML mandiri berada di output lokal. Viewer di folder ini memerlukan lembar tersebut.
