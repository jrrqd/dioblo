# E05 · Pemburu — Warisan Rimba

[Studi E02](../e02/pemburu/README.md) · [Penampil lokal](index.html) · HTML mandiri di `output/Dioblo-E05.html`

Pasangan kiri dan kanan membandingkan E04 dan E05 dengan item yang sama. Aktifkan **8 arah**, pilih **Semua aksi** dan tekan **Putar**. Tombol **Lepas tameng** membuka tampilan punggung tanpa tameng. Matikan Perbesar untuk memeriksa ujung busur.

- [Diam depan](rimba-idle.png) · [Diam belakang](rimba-back.png) · [Berjalan](rimba-walk.png)
- [Awal serang](rimba-front.png) · [Menarik tali](rimba-draw.png) · [Lepas depan](rimba-frontshot.png) · [Samping](rimba-attack.png) · [Belakang](rimba-backshot.png) · [Pemulihan](rimba-rear.png)
- [Mantra](rimba-cast.png) · [Dash](rimba-dash.png) · [Terkena hit](rimba-hurt.png) · [Gugur](rimba-dead.png)

## Implementasi

`tools/rimba-atlas.cjs` mengemas potongan tekstur dua lembar E02 ke `assets/painted/rimba.webp` (512 × 512, 78.008 byte). `src/rimba.js` memasang lempeng daun, batik, sabuk, bros, anyaman sandal, kalung, cincin, tameng kulit berbunga dan busur berukir pada titik pose. Cahaya hijau terpusat pada mata panah. Busur Rimba memakai dasar bersih E04 dengan lengan yang berputar saat membidik. Komposisi disimpan per pose sebelum pencerminan. Jika atlas gagal dimuat, renderer lama tetap tersedia.

Ini adaptasi untuk ukuran sprite. Bentuk dasar tubuh, sepatu, rambut, kain dan tabung panah tetap mengikuti lukisan karakter. Cincin dan sandal berupa detail tekstur pada jari dan kaki. Sebagian detail tertutup sesuai sudut dan gerakan. Tameng hanya dipasang bila ada di slot. Item legendaris khusus tetap menggunakan jalur visualnya sendiri. Tidak ada perubahan statistik atau aturan memakai item.

## QA lokal

Jalankan dari root dengan Chrome, Playwright dan BASE_URL server lokal. Simpan baseline E04 di output/e05/before. Opsi --before hanya untuk renderer E04.

1. `node tools/e01-browser.cjs --e05` merekam 2 gender × 8 arah × 24 sampel × 2 kondisi tameng. Sampel mencakup diam 4 waktu, jalan 4, serang 5, mantra 5, dash 3, hit 1 dan gugur 2 tingkat opasitas. Semua 768 hasil E05 berisi sprite tanpa sentuhan pada tepi bingkai. Indeks pose dan pencerminan diperiksa.
2. `node tools/e05-pack.cjs` lalu `node tools/e05-check.cjs` memeriksa perubahan piksel pada 768 pasangan render. Minimum 306 piksel per sampel melewati ambang beda alfa atau kanal hijau. Metrik ini mendeteksi tampilan yang tidak berubah. Kecocokan estetika diperiksa lewat contoh visual.
3. Regresi hero-motion-test, phase2-visual-test, release-surfaces-test, wardrobe-browser, hero-atlas-browser dan hunter-base-browser lulus. Pengujian Chrome lokal, belum Android fisik.

E06 menunggu tinjauan. Belum deploy.
