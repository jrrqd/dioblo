# Dukun — uji visual perlengkapan

Buka `output/Dioblo-Dukun.html` langsung di Chrome. Pilih set, arah dan aksi. Putar untuk melihat gerakan lambat atau tekan panah untuk membandingkan frame yang sama. Mode 8 arah menampilkan 16 pasangan pria dan wanita. Matikan Perbesar untuk melihat ujung senjata.

## Implementasi

- `src/dukun-gear.js` memetakan pergelangan tangan, kepala dan pinggang pada koordinat lukisan sebelum pencerminan. Tongkat pria dan tangan pembawa lonceng wanita memiliki posisi tersendiri. Saat tidak ada senjata pengganti, tongkat atau lonceng bawaan tetap terlihat.
- Saat menyerang, merapal atau dash, tameng disandang di punggung agar tangan bebas. Senjata turun ke tanah pada pose gugur. Cincin mendapat aksen di sabuk saat genggaman tersembunyi. Alas kaki memakai warna pada siluet sepatu asli.
- Atlas WebP hasil OpenAI ImageGen memuat tongkat kobra, kepala tongkat roh, gada, dua tameng, trisula Nyai Roro Kidul, rompi, sabuk dan liontin. Variasi kain berbagi motif dengan warna berbeda. Efek cahaya mengikuti puncak serangan dan mantra.
- Gambar disusun sekali per pose dengan cache kostum yang sudah ada. Perubahan hanya pada visual. Pemosisian adalah pendekatan 2D. Motif kecil dan bagian lonceng yang menyatu dengan kain bisa terlihat pada pembesaran.

## Verifikasi lokal

Sediakan Chrome dan Playwright. Arahkan BASE_URL ke server lokal di root Dioblo. Lembar awal yang sudah disimpan menggunakan renderer lama dan argumen tambahan `--before`. Jangan timpa lembar itu saat menguji renderer baru. Nama pasangan berkas rimba, alt, bow dan relic mengikuti penamaan viewer terdahulu.

```sh
for pair in rimba alt bow relic; do node tools/dukun-browser.cjs "$pair"; done
node tools/dukun-contact.cjs
node tools/dukun-swap.cjs
node tools/dukun-pack.cjs
node tools/dukun-check.cjs
node tools/dukun-strip.cjs
node tools/dukun-directions.cjs
```

Delapan set × dua gender × delapan arah × 24 sampel menghasilkan 3.072 perbandingan. Uji kontak mengecek piksel siluet di sekitar titik genggam pada 304 pose sebelum perlengkapan dipasang, tanpa pose gugur. Uji ini tidak membuktikan ketepatan anatomi jari. Uji cache meliputi 18 item dasar dan dua pusaka. Pemeriksaan manual memakai sampel. Pengujian tidak mencakup perangkat Android fisik.
