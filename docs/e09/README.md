# E09 · Pemburu — perpindahan pose

[Penampil lokal](index.html) menggunakan output/e09. Versi mandiri ada di `output/Dioblo-E09.html`. Pilih **Transisi** dan **Putar** untuk satu siklus 22 sampel gerakan. Gunakan **8 arah** untuk melihat semua arah dan matikan **Perbesar** untuk melihat seluruh senjata. Kecepatan pratinjau diperlambat.

- [Perbandingan enam pose](transisi.png) · [Diam dengan gada](clubidle.png) · [Mantra dengan gada](clubcast.png) · [Gugur dengan gada](fall.png)
- [Warisan Rimba](cast.png) · [Alas Purwo dan Garuda](turn.png) · [Sumpit](tube.png) · [Tameng dan Baju Kelam](leather.png)

## Batas perubahan

Hanya Pemburu. Beberapa pose belakang di atlas mengubah sisi senjata. Komposisi kini mencerminkan sel tersebut sebelum menggambar pakaian dan tameng, sambil mengoreksi titik kaki, kepala, pinggul dan genggaman. Detail yang dilukis langsung pada tubuh seperti tabung panah ikut tercermin. Tali dan gesper menggunakan posisi tameng yang sama. Pose gugur memakai lukisan tubuh akhir dash, dengan sudut senjata lebih rendah, kain tanpa dorongan dash dan entri cache terpisah. Tidak ada perubahan mekanik tempur, aset unduhan game atau kelas lain.

## Pemeriksaan lokal

Baseline E08 ada di output/e09/before beserta varian -alt, -bow, -relic. Gunakan BASE_URL server repo dan Playwright Chrome. Jalankan `node tools/e01-browser.cjs --e09=alt` dan ulangi dengan relic, bow, rimba. Kemudian jalankan tools/e09-pack.cjs, e09-check.cjs, e09-contact.cjs dan e09-strip.cjs memakai Node.

- 3.072 pasangan layar berisi sprite tanpa menyentuh tepi capture. Dua gender × delapan arah × delapan set × 24 sampel. 1.596 pasangan memiliki kurang dari 40 piksel yang melewati ambang perbedaan alfa atau hijau. Sebanyak 332 di antaranya tidak melewati ambang sama sekali. Ini ukuran perubahan, bukan ukuran kualitas.
- 1.600 konfigurasi senjata dan pose, termasuk 200 tampak belakang dengan 85 koreksi sisi. 80 pemeriksaan cache dash dan gugur, 80 arah serangan, 640 pemeriksaan proyeksi gada dan sumpit terhadap kaki. Jarak minimum 1,48 unit pada skala tubuh 80 unit.
- e07-swap memeriksa 18 item dasar dan 2 legendaris. Lulus 4.000 siklus pasang dan lepas serta 2.400 pemeriksaan cermin. Regresi wardrobe-browser, hero-atlas-browser, hunter-base-browser, hunter-carry-test, hero-motion-test, phase2-visual-test dan release-surfaces-test lulus.

Inspeksi manual memakai sampel, belum semua kombinasi acak atau Android fisik. Belum deploy atau masuk karakter lain.
