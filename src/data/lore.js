// Regional motifs and fictional encounters have separate fields. See docs/bestiary.md.
function record(name, region, lore, english, game, gameEn) {
  return { name, region, lore, english, game, gameEn };
}
export const CODEX = {
  kumbookarno: record('Kumbookarno','Kisah Kadhaton',
    'Tiga batu delima menyala di atas pintu. Setiap kali sang raksasa nyaris tumbang, satu batu padam dan kulitnya kian membara.',
    'Three rubies burn above the door. Each time the giant falters, one stone goes dark and his skin glows a deeper red.',
    'Saat Darah tersisa 25% atau kurang, ia pulih ke 75% hingga tiga kali. Daya serangnya naik menjadi +25%, +50%, lalu +75% sampai ia tumbang. Menyingkirlah ke samping saat ia menggelinding. Keluar dari lingkaran sebelum hentakan, lalu balas saat ia berlutut. Rantai baru lepas setelah ia kalah.',
    'At 25% health or less, he heals to 75% up to three times. His damage bonus rises to +25%, +50%, then +75% until he falls. Sidestep his roll. Leave the circle before his quake, then strike while he kneels. Only his defeat breaks the chains.'),
  tuyul: record('Tuyul', 'Jawa',
    'Uang di dalam lemari berkurang, tetapi kuncinya masih di saku. Dalam cerita Jawa, pencuri sekecil anak itu disebut tuyul.',
    'Coins vanish from a locked cupboard while the key is still in your pocket. Javanese tales give the child-sized thief a name, tuyul.',
    'Ia cepat dan harus mendekat. Sisakan ruang untuk mundur saat kawanan mengepung.',
    'It moves quickly but must get close. Leave yourself a way out when the pack closes in.'),
  jenglot: record('Jenglot', 'Jawa',
    'Dalam kisah modern, sosok kering sebesar telapak tangan ini konon tetap memanjangkan rambut dan kukunya.',
    'In modern tales this palm-sized, shrivelled figure is said to keep growing hair and nails.',
    'Serangannya singkat dan bertubi-tubi. Mundur setelah satu pukulan.',
    'It strikes in quick succession. Land a hit and step away.'),
  pocong: record('Pocong', 'Jawa · Melayu',
    'Simpul kafan masih terikat di ujung kepala dan kaki. Begitulah kisah pocong menjelaskan lompatannya yang kaku.',
    'Knots still bind the burial shroud at head and foot. Tales of the pocong use those knots to explain its stiff hops.',
    'Geraknya lambat dan cukup tahan racun. Tarik ia menjauh dari kawanan.',
    'It moves slowly and resists poison. Draw it away from the pack.'),
  genderuwo: record('Genderuwo', 'Jawa',
    'Di bawah pohon tua, orang mendengar suara kerabat memanggil. Dalam sejumlah cerita Jawa, genderuwo pandai meniru manusia.',
    'A familiar voice calls from beneath an old tree. Some Javanese tales give the shaggy genderuwo a gift for imitating people.',
    'Pukulannya berat. Gunakan jeda saat ia mengangkat tangan untuk menghindar.',
    'Its blows land hard. Use the pause as it raises its arms to slip away.'),
  penanggalan: record('Penanggalan', 'Melayu',
    'Dalam cerita Melayu, kepala seorang perempuan lepas pada malam hari. Ia terbang dengan isi perut menjuntai, lalu mencari tubuhnya sebelum fajar.',
    'In Malay stories a woman’s head detaches at night. It flies with its entrails trailing, seeking its body again before dawn.',
    'Ia mengitari lawan untuk mengisap nyawa. Jaga kedua sisimu.',
    'It circles you to drain life. Watch both flanks.'),
  mamat: record('Mamat', 'Loka Kadhaton',
    'Penjaga sumur mengenali suara nenek itu dari tembangnya. Pada bait terakhir, semua pelita di tangga padam. Mamat adalah tokoh rekaan Dioblo.',
    'The well keeper knows the old woman by her song. On the last verse every lamp on the stairs goes out. Mamat is an original Dioblo character.',
    'Mantranya menjangkau lorong panjang. Bergerak menyamping saat ia merapal.',
    'Her spell reaches down long corridors. Move sideways as she casts.'),
  sintren: record('Sintren', 'Pesisir utara Jawa',
    'Dalam pertunjukan Sintren di pesisir utara Jawa, penari dapat muncul dari balik kurungan dengan busana baru dan kacamata gelap.',
    'In Sintren performances on Java’s north coast, the dancer may emerge from a covered cage in a new costume and dark glasses.',
    'Bayangan penari mengejar dengan cepat. Jangan sampai terdesak ke sudut.',
    'The dancer’s shadow pursues you at speed. Stay clear of corners.'),
  susuk: record('Susuk', 'Jawa · Melayu',
    'Susuk adalah benda kecil, sering berupa jarum, yang dipercaya memberi daya pikat atau perlindungan kepada pemakainya.',
    'A susuk is a tiny object, often a needle, believed to grant its wearer charm or protection.',
    'Di Kadhaton, jimat itu berjalan sendiri. Ia tahan racun dan menyerang dari dekat.',
    'In Kadhaton the charm walks on its own. It resists poison and attacks at close range.'),
  wewe_gombel: record('Wewe Gombel', 'Jawa',
    'Senja tiba dan anak-anak dipanggil pulang. Sebagian cerita menggambarkan Wewe Gombel sebagai sosok yang menyembunyikan anak yang terabaikan.',
    'At dusk children are called home. Some stories depict Wewe Gombel as a spirit who hides neglected children.',
    'Pelukannya menghentikan langkah. Menjauhlah sebelum tangannya menutup.',
    'Her embrace pins you in place. Back away before her arms close.'),
  keong_emas: record('Keong Emas', 'Jawa Timur',
    'Dalam dongeng Keong Mas, seorang nenek membawa pulang siput berkilau. Setiap ia pulang bekerja, hidangan hangat sudah tersedia. Di balik cangkang itu ada seorang putri.',
    'In the tale of Keong Mas, an old woman takes home a gleaming snail. Every day a hot meal awaits her after work. A princess hides inside the shell.',
    'Cangkang penjaga ini menahan petir. Hindari lintasan serudukannya.',
    'The guardian’s shell resists lightning. Step out of its charge.'),
  babi_ngepet: record('Babi Ngepet', 'Jawa',
    'Dalam kisah pesugihan Jawa, seseorang berubah menjadi babi untuk mencuri harta. Seorang kawan menjaga nyala lilin yang menandai keselamatannya.',
    'In Javanese tales of supernatural wealth, a thief takes a pig’s form. An accomplice watches a candle whose flame signals danger.',
    'Saat taringnya menunduk, bergeserlah ke samping. Ia menyeruduk lurus.',
    'When the tusks dip, sidestep. It charges in a straight line.'),
  kuntilanak: record('Kuntilanak', 'Pontianak · Kalimantan Barat',
    'Salah satu kisah pendirian Pontianak mengaitkan nama kota itu dengan kuntilanak. Sosok perempuan berambut panjang ini juga muncul dalam cerita di seluruh dunia Melayu.',
    'One account of Pontianak’s founding links the city’s name to the kuntilanak. The long-haired female spirit also haunts stories across the Malay world.',
    'Ia menghilang dan muncul di tanda yang ditinggalkannya. Segera tinggalkan tanda itu.',
    'She vanishes and reappears on her mark. Move off it as soon as it appears.'),
  hantu_jeruk_purut: record('Hantu Jeruk Purut', 'Jakarta Selatan',
    'Legenda kota di sekitar TPU Jeruk Purut berkisah tentang seorang pastor tanpa kepala. Dalam satu versi, seekor anjing mengikuti langkahnya di antara nisan.',
    'An urban legend from Jeruk Purut cemetery tells of a headless priest. In one telling, a dog follows him between the gravestones.',
    'Dua tembakan gaib datang beriringan. Terus bergerak sampai keduanya lewat.',
    'Two spectral shots follow each other. Keep moving until both pass.'),
  cindaku: record('Cindaku', 'Kerinci · Jambi',
    'Dalam kisah Kerinci, batas antara manusia dan harimau dapat dilintasi. Beberapa versi menyebut cindaku sebagai penjaga perjanjian antara keduanya.',
    'Kerinci stories allow a person to cross the boundary between human and tiger. In some tellings the cindaku guards a pact between the two.',
    'Ia memutar ke sisi tubuhmu sebelum menerkam. Hindari garis lompatannya.',
    'It circles to your flank before pouncing. Dodge across its path.'),
  ahool: record('Ahool', 'Gunung Salak · Jawa Barat',
    'Nama Ahool menirukan jeritan yang konon terdengar di sekitar Gunung Salak. Kisah modern menggambarkannya sebagai kelelawar raksasa. Keberadaannya belum terbukti.',
    'The name Ahool echoes a cry reportedly heard near Mount Salak. Modern accounts describe a giant bat whose existence remains unconfirmed.',
    'Gelombang suaranya membentuk cincin. Bagian tengahnya aman.',
    'Its cry forms a ring of sound. The centre is safe.'),
  orang_bati: record('Orang Bati', 'Seram · Maluku',
    'Cerita populer tentang makhluk bersayap di Seram memakai nama yang juga merujuk pada masyarakat Bati di Maluku. Sosok dalam gim sepenuhnya rekaan dan tidak menggambarkan masyarakat Bati.',
    'Popular tales of a winged creature on Seram share a name with the Bati people of Maluku. The game’s creature is fictional and does not depict the Bati community.',
    'Saat bayangannya melintas, hindari jalur tukikan.',
    'When its shadow sweeps past, move clear of the dive.'),
  banaspati: record('Banaspati', 'Jawa',
    'Cahaya di tepi hutan bergerak melawan angin. Dalam salah satu versi cerita Jawa, banaspati tampak seperti bola api yang melayang.',
    'A light at the forest edge moves against the wind. In one Javanese telling, banaspati appears as a floating ball of fire.',
    'Api meledak sesaat setelah tanah berpijar. Keluar dari lingkaran sebelum ledakan.',
    'Fire erupts a moment after the ground lights up. Leave the circle before it bursts.'),
  leak: record('Leak', 'Bali',
    'Dalam berbagai penuturan di Bali, leak berkaitan dengan ilmu yang memungkinkan perubahan wujud. Makna dan penilaiannya beragam menurut penutur.',
    'In Balinese accounts, leak is associated with knowledge that enables transformation. Its meaning and moral significance vary with the storyteller.',
    'Tiga lidah api menyebar seperti kipas. Cari celah saat jaraknya melebar.',
    'Three flames fan out. Slip through a gap as they spread.'),
  kuyang: record('Kuyang', 'Kalimantan',
    'Dalam cerita di Kalimantan, kuyang meninggalkan tubuhnya pada malam hari. Kepala yang terbang dengan organ menjuntai itu dikaitkan dengan kecemasan seputar persalinan.',
    'In stories from Kalimantan, the kuyang leaves its body at night. The flying head with trailing organs is associated with fears surrounding childbirth.',
    'Ia mengisap darah. Putuskan jarak sebelum ia sempat memulihkan diri.',
    'It siphons blood. Pull away before it can recover health.'),
  palasik: record('Palasik', 'Minangkabau · Sumatra Barat',
    'Dalam tradisi lisan Minangkabau, kisah palasik memuat peringatan untuk menjaga bayi. Dalam beberapa versi, kepala palasik dapat terlepas dari tubuhnya.',
    'In Minangkabau oral tradition, stories of the palasik warn families to watch over infants. In some versions its head can detach from its body.',
    'Ia menguras Roh. Simpan cukup Roh untuk satu jurus dan segera menjauh.',
    'It drains Spirit. Keep enough for one skill and get away quickly.'),
  buto_ijo: record('Buto Ijo', 'Jawa',
    'Raksasa hijau dalam dongeng Timun Mas datang menagih janji. Saat dikejar, Timun Mas menebar bekal ajaib yang mengubah bentang alam di belakangnya.',
    'The green giant in Timun Mas comes to collect on a promise. As she flees, Timun Mas scatters magical provisions that transform the landscape behind her.',
    'Hindari serudukannya ke samping, lalu menjauh saat ia menghentakkan kaki.',
    'Sidestep the charge, then back away as he stamps the ground.'),
  rangda: record('Rangda', 'Bali',
    'Dalam seni pertunjukan Bali, Rangda berhadapan dengan Barong. Topeng bertaring dengan lidah menjulur ini juga memiliki makna sakral dalam konteks ritual.',
    'In Balinese performance, Rangda confronts Barong. The fanged mask with a long tongue also holds sacred meaning in ritual settings.',
    'Bayangannya menorehkan segel kutukan. Tinggalkan segel lalu cari celah di antara rentetan sihir.',
    'Her shadow inscribes curse seals. Leave the seals and slip between the incoming spells.'),
  sundel_bolong: record('Sundel Bolong', 'Jawa',
    'Rambut panjang menyembunyikan lubang di punggungnya. Dalam kisah hantu dan film Indonesia, rahasia itu sering baru terlihat ketika ia berbalik.',
    'Long hair hides a hole in her back. In Indonesian ghost stories and films the secret often comes to light only when she turns away.',
    'Tunggu sampai ia mengayun sebelum mendekat untuk membalas.',
    'Wait for her swing to pass before closing in to counter.'),
  bujang_ganong: record('Bujang Ganong', 'Ponorogo · Jawa Timur',
    'Topeng merah dan gerakan akrobatik menandai Bujang Ganong, patih yang lincah dalam pertunjukan Reog Ponorogo.',
    'A red mask and acrobatic movements distinguish Bujang Ganong, the nimble chief minister in Reog Ponorogo performances.',
    'Bayangan sang patih menyerang dari jauh. Bergerak melintang saat mendekat.',
    'The minister’s shadow strikes from afar. Weave sideways as you approach.'),
  nyai_roro_kidul: record('Nyi Roro Kidul', 'Pesisir selatan Jawa',
    'Kisah tentang penguasa Laut Selatan hidup di sepanjang pantai Jawa. Dalam sebagian penuturan, warna hijau menandai kedekatan dengan sang ratu.',
    'Stories of the ruler of the Southern Sea travel along Java’s coast. Some tellings associate the colour green with the queen.',
    'Bayangan ratu menyerap nyawa dari dekat. Mundur seusai menyerang.',
    'The queen’s shadow drains life at close range. Retreat after each strike.'),
  batara_kala: record('Batara Kala', 'Jawa',
    'Dalam lakon Murwakala, Batara Kala memburu orang-orang yang disebut sukerta. Kisah ini dipentaskan dalam tradisi ruwatan untuk memohon keselamatan.',
    'In the play Murwakala, Batara Kala pursues those known as sukerta. The story is performed in ruwatan rites seeking protection.',
    'Jangkauan tangannya panjang. Tunggu pukulannya mendarat sebelum mendekat.',
    'His arms have a long reach. Wait for a blow to land before moving in.'),
};

/**
 * Deskripsi kelas, dikunci berdasarkan id kelas.
 */
export const CLASS_LORE = {
  pesilat: {
    title:'Penari Guntur',
    tagline:'Tiga ketuk dari pendapa. Yang keempat dijawab bumi.',
    blurb:'Saat gong keraton retak, seorang pesilat mendengar nada yang hilang dari bawah lantai. Dengan tangan kosong, ia turun mengikuti gema itu. Pada ketukan keempat, batu di sekelilingnya ikut bernyanyi.',
    origin:'Di pendapa tepi kali, setiap murid membawa pulang satu bunyi dari latihan malam. Sang pesilat pulang membawa hening. Bertahun-tahun kemudian, hening itu pecah saat pintu Kadhaton terbuka.',
  },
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
  makam_jeruk_purut: {name:'Makam Jeruk Purut',desc:'Di bawah kamboja, sebuah lentera bergerak sendiri di sela nisan. Cahaya itu berhenti setiap kali kau menoleh.'},
  hutan_larangan: {name:'Hutan Larangan',desc:'Beringin tua merapatkan akar di belakangmu. Di tanah basah, jejak harimau berubah menjadi telapak manusia.'},
  kawah_bara: {name:'Kawah Bara',desc:'Angin mengangkat bara keluar dari kawah. Satu nyala justru melawan arah angin dan mengikutimu.'},
  pura_senja: {name:'Pura Senja',desc:'Bayang-bayang meru memanjang di pelataran. Ketika gong terakhir berhenti, jejak lingkaran merah muncul di batu.'},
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
  buto_ijo: 'Tanah bergetar. Di balik pepohonan, raksasa hijau datang menagih janji.',
  rangda: 'Satu demi satu pelita padam. Di tengah lingkaran, bayangan topeng itu membuka mata.',
  sundel_bolong:
    'Punggungnya terbuka seperti pintu yang lupa ditutup. Bau busuk keluar dari rongga itu, dan udara di ruangan ikut keruh.',
  bujang_ganong:
    'Bayangan wayang bergerak di dinding, jauh lebih besar daripada badannya yang nyata.',
  nyai_roro_kidul:
    'Laut selatan menjawab dari bawah lantai. Air hijau naik tanpa membasahi, dan bergelombang tanpa suara.',
  batara_kala:
    'Waktu berhenti. Bukan jam yang rusak, tapi jam yang sudah tidak lagi dihitung oleh siapa pun kecuali Dia.',
};
