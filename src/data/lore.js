/*
 * SUMBER MITOLOGI
 *
 * Seluruh makhluk dan tokoh dalam Loka Kadhaton diambil dari tradisi lisan
 * yang hidup di Nusantara. Tidak ada satu pun yang dikarang. Nama, wilayah,
 * dan sifat di bawah mengikuti sumber yang sudah diverifikasi.
 *
 * Tuyul - Jawa
 * Pocong - Jawa & Melayu
 * Jenglot - Jawa
 * Genderuwo - Jawa
 * Penanggalan - Melayu & Indonesia
 * Mamat - Melayu
 * Sintren - Jawa
 * Susuk - Melayu & Indonesia
 * Wewe Gombel - Jawa
 * Keong Emas - Jawa
 * Sundel Bolong - Jawa
 * Bujang Ganong - Jawa (wayang kulit)
 * Nyai Roro Kidul - Sunda & Jawa
 * Batara Kala - Jawa
 *
 * Alat dan ilmu yang dipakai tokoh dalam game ini juga merujuk pada tradisi
 * nyata: empu dan pandai besi, pencak silat, wayang kulit, sumpit dan panah
 * perburuan, serta cara berdukun yang diwariskan turun-temurun di Indonesia.
 */

/**
 * Entri codex / bestiari, dikunci berdasarkan id monster.
 * name   : nama yang ditampilkan di codex
 * region : asal tradisi
 * lore   : 2-4 kalimat narasi
 */
export const CODEX = {
  tuyul: {
    name: 'Tuyul',
    region: 'Jawa',
    lore:
      'Bayangan kecil yang tak terlihat, yang suka menarik anak-anak dari rumah mereka di tengah malam. Para orang tua Jawa bergurau tentangnya, agar anak-anak jangan pernah berjalan sendiri setelah gelap. Yang tersisa di Kadhaton hanyalah bayangannya yang makin mengecil, dan tangisan anak yang tak pernah selesai.',
  },
  pocong: {
    name: 'Pocong',
    region: 'Jawa & Melayu',
    lore:
      'Jenazah yang dibungkus kain kafan putih, dengan ikatan di kepala dan kaki yang tidak pernah dibuka ketika ia dikebumikan. Karena itu ia bergerak dengan melompat, satu lompatan panjang yang membawa bau tanah kubur. Di Jawa dan Melayu, kemunculannya adalah kabar bahwa urusan orang yang sudah mati belum selesai.',
  },
  jenglot: {
    name: 'Jenglot',
    region: 'Jawa',
    lore:
      'Makhluk mungil sekecil anak kecil, dengan kekuatan yang tak dimiliki manusia biasa. Ia mengisap darah, dan apa yang dimakannya menentukan apakah ia membawa untung atau malang bagi orang yang ditemuinya.',
  },
  genderuwo: {
    name: 'Genderuwo',
    region: 'Jawa',
    lore:
      'Roh hutan yang berbulu, berotot, dan melangkah seperti kera besar. Ia menduduki pohon tua dan bangunan yang sudah ditinggalkan, suka berubah bentuk, serta memancing orang yang salah masuk ke rimba. Batu dari tangannya ia lempar ke arah siapa pun yang terlalu dekat.',
  },
  penanggalan: {
    name: 'Penanggalan',
    region: 'Melayu & Indonesia',
    lore:
      'Kepala yang terbang dengan usus yang menjuntai bebas di bawahnya, berdenyut mengikuti denyut jantung yang sudah tak ada. Ceritanya bermula dari seorang perempuan yang terkejut di tengah bermeditasi di dalam tong cuka, dan kepalanya terlompat dari tubuhnya. Ia mengisap darah bayi yang baru lahir.',
  },
  mamat: {
    name: 'Mamat',
    region: 'Melayu',
    lore:
      'Wanita tua dari alam baka yang minum darah. Di Melayu, Mamat dikenal sebagai ibu yang menghisap darah dan tidak pernah merasa cukup. Ia muncul tanpa suara, dan biasanya tidak pergi sebelum selesai.',
  },
  sintren: {
    name: 'Sintren',
    region: 'Jawa',
    lore:
      'Penari yang sedang kerasukan roh, dengan kekuatan sungguhan yang tidak bisa ditiru penari biasa. Tari-tarinya bergerak sendiri, dan roh-roh yang menopang pertunjukannya melayang di sekitar panggung. Di Kadhaton, pertunjukan ini tidak pernah selesai, dan penarinya tidak pernah pulang.',
  },
  susuk: {
    name: 'Susuk',
    region: 'Melayu & Indonesia',
    lore:
      'Rambut seorang dukun yang dipakai sebagai alat kutuk. Yang kena kutukan tidak langsung mati, melainkan makin lemah dan makin sakit, seperti ada yang mengisapnya dari dalam. Di Kadhaton, rambut-rambut itu menggantung di lorong dan bergerak tanpa angin.',
  },
  wewe_gombel: {
    name: 'Wewe Gombel',
    region: 'Jawa',
    lore:
      'Hantu perempuan yang menyembunyikan anak-anak yang ia curi di dalam tubuhnya yang menggantung berat. Ia duduk di dada korbannya sampai napas orang itu habis, dan anak yang diculiknya tidak pernah ditemukan kembali. Di Jawa, ia dikenal sebagai ibu yang mengambil anak orang lain dan tidak pernah mengembalikannya.',
  },
  keong_emas: {
    name: 'Keong Emas',
    region: 'Jawa',
    lore:
      'Kumbang emas yang menjaga perbendaharaan matahari. Cangkangnya berkilau seperti lempeng emas yang dipoles, dan gerakannya cepat serta tepat, lebih seperti penjaga yang ditugaskan daripada serangga yang kebetulan ada. Perbendaharaan yang dijaganya sudah lama tidak dibuka lagi.',
  },
  sundel_bolong: {
    name: 'Sundel Bolong',
    region: 'Jawa',
    lore:
      'Varian kuntilanak dengan lubang besar di punggung yang memperlihatkan ususnya. Di Jawa, sundel bolong dikenal sebagai kuntilanak yang kehilangan bagian tubuhnya, dan bagian itu masih hidup di dalam rongga tersebut. Bau busuk dari rongga itu lebih dulu sampai ke lorong daripada ia sendiri.',
  },
  bujang_ganong: {
    name: 'Bujang Ganong',
    region: 'Jawa (wayang kulit)',
    lore:
      'Tokoh kakek perkasa dalam wayang kulit Jawa, dan di panggung bayangan ia adalah makhluk magis, bukan setan. Gaya bicara dan langkahnya bergantian antara keanggunan dan keganasan, dan suaranya menggema di lorong yang batu. Di Kadhaton, ia tidak lagi butuh layar.',
  },
  nyai_roro_kidul: {
    name: 'Nyai Roro Kidul',
    region: 'Sunda & Jawa',
    lore:
      'Ratu Laut Selatan. Legenda tentangnya bermula dari Dewi Kadita, putri kerajaan Sunda Pajajaran yang terusir dan terkutuk, lalu melompat ke laut selatan dan tidak pernah mati lagi. Ia digambarkan sebagai manusia berkaki ikan atau bersisik ular, dan warnanya hijau laut, karena itulah para pelancong tidak pernah kenakan hijau di pantai selatan, takut diambil menjadi milik Ratu; ia juga mengambil jiwa siapa pun yang ia sukai. Ia pula pelindung roh dan penjaga para raja Yogyakarta dan Surakarta, dan tari Bedhaya Ketawang lahir dari perkawinannya dengan Senopati.',
  },
  batara_kala: {
    name: 'Batara Kala',
    region: 'Jawa',
    lore:
      'Dewa kematian dan waktu dalam mitologi Jawa, yang pada akhir zaman akan menelan dunia ini. Wujudnya sendiri sudah menjadi aturan bahwa waktu terus berjalan dan tidak bisa ditawar. Yang mengalah kepadanya bukan pedang, melainkan tidak ada yang bisa menahan waktu.',
  },
};

/**
 * Deskripsi kelas, dikunci berdasarkan id kelas.
 */
export const CLASS_LORE = {
  satria: {
    title: 'Penjaga Ambang',
    tagline: 'Yang menjaga ambang, bukan yang melintasinya.',
    blurb:
      'Prajurit istana yang dilatih silat, berdiri tepat di antara dua dunia: yang di atas dan yang di bawah. Kerisnya bukan sekadar senjata, dan pamor di bilahnya dibaca seperti doa. Ia menjaga, bukan memburu, dan ia tahu bedanya.',
    origin:
      'Latihan silat di lingkungan keraton, diwariskan dari satu abang ke abang. Jurus yang ia pakai di bawah Kadhaton sama dengan jurus yang ia pakai di halaman kraton, hanya tujuannya yang berbeda.',
  },
  pemburu: {
    title: 'Buruwan Rimba',
    tagline: 'Rimba tidak menyimpan apa pun yang belum didengar orang.',
    blurb:
      'Pemburu yang membaca jejak lebih cepat daripada ia membaca bahasa. Sumpit untuk jarak dekat, panah untuk yang jauh, dan kera yang selalu lebih dulu menemukan jejaknya. Ia tahu bahwa di rimba, yang paling mematikan biasanya bukan yang paling besar, melainkan yang paling lapar.',
    origin:
      'Datang dari wilayah hutan dalam, tempat sumpit dan panah masih alat kerja sehari-hari, bukan senjata hiasan. Racun ia racik sendiri dari akar dan kulit, dan dosisnya dihitung seperti dosis obat.',
  },
  dukun: {
    title: 'Pengikat Roh',
    tagline: 'Berdoa dengan suara yang dijawab sebelum selesai.',
    blurb:
      'Pawang yang mengikat roh dengan mantra dan jimat, bukan dengan pedang. Ia membawa pusaka, memutar lonceng kecil, dan menarik jiwa dari tubuh yang sudah hampir kosong. Baginya, mengikat roh adalah pekerjaan yang sama seperti menjahit, dan urutannya tidak boleh keliru.',
    origin:
      'Keluarga pawang yang mewariskan ilmunya lewat doa dan jimat, bukan lewat ijazah. Roh tidak pernah dipaksa untuk tinggal, hanya diikat sementara, dan ikatannya dilepas sebelum tahun baru.',
  },
};

/**
 * Deskripsi NPC di halaman kraton, dikunci berdasarkan id npc.
 */
export const NPC_LORE = {
  empu: {
    name: 'Ki Bahar',
    title: 'Empu Pusaka',
    greet:
      'Bawa kerismu ke sini. Aku akan membaca pamornya, bukan menaksir nilainya.',
    hint:
      'Empu bisa mengidentifikasi barang, menancapkan batu ke bilah, dan membaca pamor yang tersembunyi di dalam logam.',
  },
  kiai: {
    name: 'Kiai Sastro',
    title: 'Penghulu Berkat',
    greet:
      'Minum obatmu, pilih satu berkat, lalu jangan menoleh ke belakang saat turun.',
    hint:
      'Kiai menjual obat dan gulir, dan memberi satu Berkat untuk setiap kali turun.',
  },
  lumbung: {
    name: 'Nyi Painem',
    title: 'Pengelola Lumbung',
    greet:
      'Simpan yang paling bagus di lumbung. Yang dibawa turun bisa hilang, yang disimpan tidak.',
    hint:
      'Lumbung menyimpan barang milik keraton. Barang yang dititipkan di sini tetap ada meski peminjamnya sudah mati di bawah sana.',
  },
  kitab: {
    name: 'Ki Warto',
    title: 'Penjaga Kitab',
    greet:
      'Ilmu yang tidak dipraktikkan akan kembali ke buku ini dalam waktu sebentar.',
    hint:
      'Di Kitab kau memakai titik kejujuran, membagi ulang jurus yang sudah dikuasai, dan membakar titik yang tidak pernah dipakai.',
  },
  pintujelajah: {
    name: 'Ki Soma',
    title: 'Penjaga Pintu Jelajah',
    greet:
      'Kembalilah, atau jangan kembali sama sekali. Pilihlah sebelum pintunya terbuka.',
    hint:
      'Pintu Jelajah membuka jalan turun ke Loka Kadhaton, dan bisa melompati lantai yang pernah kau capai.',
  },
  gema: {
    name: 'Padra Gema',
    title: 'Pemuka Cakra',
    greet:
      'Yang kau tinggalkan di bawah sana akan kutulis di Cakra. Itu saja, tidak lebih.',
    hint:
      'Gema mencatat semua yang pernah kau taklukkan: lantai terdalam, jumlah membunuh, bos yang jatuh, emas, dan waktu.',
  },
};

/**
 * Deskripsi zona, dikunci berdasarkan id biome.
 */
export const ZONE_LORE = {
  reruntuhan_kuil: {
    name: 'Reruntuhan Kuil',
    desc:
      'Batu candi yang roboh masih berdiri dalam barisannya, seperti barisan orang yang sedang menunggu giliran dipanggil. Lantainya berdebu tebal dan hangat, dan obor di dinding menyala tanpa penjaga. Di sinilah perjalanan turun benar-benar dimulai, dan masih banyak yang bisa dipelajari sebelum terlalu dalam.',
  },
  goa_nangka: {
    name: 'Goa Nangka',
    desc:
      'Akar nangka sebesar lengan manusia menembus stalaktit dan menggenggam bebatuan. Air yang menetes membawa getah yang mengeras seperti lem di kulit, dan baunya manis sampai ke tempat yang jauh lebih dari yang seharusnya. Cahaya di sini biru dan dingin, dan suara air menutupi setiap langkah.',
  },
  sumur_abadi: {
    name: 'Sumur Abadi',
    desc:
      'Sumur yang tidak pernah kering dan tidak pernah menunjukkan dasarnya. Permukaannya hijau dan hangat, dan bau busuk naik dari setiap celah batu di sekitarnya. Apa pun yang jatuh ke dalam tidak pernah ada suaranya lagi.',
  },
  akar_prahara: {
    name: 'Akar Prahara',
    desc:
      'Akar sebesar bahu mengikat lorong seperti jaring, dan setiap kali kau memotong satu, tiga yang lain tumbuh. Cahaya di sini merah, seperti bagian tubuh yang belum sempat kering.',
  },
  kadhaton_murni: {
    name: 'Kadhaton Murni',
    desc:
      'Tempat pusaka itu seharusnya disimpan. Emas dan tulang bercampur tanpa batas, dan setiap hantu yang pernah kau temui di atas ikut berdiri di sini.',
  },
};

/**
 * Kalimat ambient pendek untuk layar judul dan selama turun.
 */
export const AMBIENT = [
  'Obor di halaman kraton mulai memendek, satu demi satu.',
  'Genderang di menara berhenti di tengah guncangan.',
  'Debu kuil mengendap di bahu siapa pun yang lewat.',
  'Seekor kera melihatmu dari lorong yang kosong.',
  'Suara ranting patah terdengar dari lorong yang tak pernah diterangi.',
  'Air di sumur naik satu jengkal, lalu turun lagi.',
  'Bayanganmu bergerak setengah detik setelah kau bergerak.',
  'Ada yang bernyanyi tanpa raga, tiga nada, lalu berhenti.',
  'Layang-layang punya terlalu banyak kaki.',
  'Tanah di bawah langkahmu terasa hangat seperti milik orang yang baru selesai berjalan jauh.',
  'Pintu kayu di lorong tertutup pelan-pelan, tanpa angin.',
  'Kutu-kutu mati bertumpuk di sudut, semuanya menghadap satu arah.',
  'Dunia di bawah kraton tidak mengenal siang dan malam, hanya lebih gelap.',
  'Seseorang menarik napas panjang di belakang lorong, lalu menahannya.',
  'Malam di Kadhaton punya bau akar yang baru dipotong.',
  'Sesuatu yang besar bergerak di dalam dinding, lalu diam.',
  'Obor yang kau bawa menyala lebih kecil dari biasanya.',
  'Lantai batu mengingat setiap langkah yang pernah melintasinya.',
  'Anak-anak bersenandung di belakang lorong, padahal tidak ada anak-anak di sini.',
  'Dinding di sebelah kanan berubah menjadi akar, lalu kembali menjadi dinding.',
  'Kembalimu membawa bau air yang tidak pernah ada di tempat ini.',
  'Pintu yang kau masuki sebelumnya kini berdiri di sebelahmu.',
  'Ada yang menahan tangisan tepat di balik daun akar.',
  'Lampu obor padam tepat saat kau memanggil namanya.',
  'Bau kemenyan bercampur dengan bau busuk yang jauh lebih dekat.',
  'Napas orang lain membasahi ubin tepat di belakang telinga.',
  'Debu yang kau injak memantulkan cahaya seperti wajah.',
  'Langit-langit batu ini terlalu tinggi untuk sebuah goa.',
  'Kadang ada satu kata dalam bahasa yang tidak kau kenal, tapi kau paham maksudnya.',
  'Suara air jatuh ke teluk terdengar dari tempat yang tidak ada airnya.',
  'Jauh di bawah, sesuatu yang besar menguap, dan seluruh lorong ikut bergetar.',
  'Lonceng dukun berbunyi sekali, padahal tidak ada yang memegangnya.',
  'Pintu Jelajah tetap terbuka di belakangmu, walau kau mengatakannya tertutup.',
];

/**
 * Kalimat pembuka bos, dikunci berdasarkan id monster.
 */
export const BOSS_INTRO = {
  sundel_bolong:
    'Punggungnya terbuka seperti pintu yang lupa ditutup. Bau busuk keluar dari rongga itu, dan udara di ruangan ikut keruh.',
  bujang_ganong:
    'Bayangan wayang bergerak di dinding, jauh lebih besar daripada badannya yang nyata.',
  nyai_roro_kidul:
    'Laut selatan menjawab dari bawah lantai. Air hijau naik tanpa membasahi, dan bergelombang tanpa suara.',
  batara_kala:
    'Waktu berhenti. Bukan jam yang rusak, tapi jam yang sudah tidak lagi dihitung oleh siapa pun kecuali Dia.',
};
