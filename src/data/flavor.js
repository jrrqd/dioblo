/**
 * Teks rasa (flavour text) untuk setiap afiks barang.
 * Kunci: id afiks. Nilai: satu atau dua kalimat berbahasa Indonesia.
 */
export const AFFIX_FLAVOR = {
  'dmg_flat': 'Bilah yang digembleng berulang kali, dan pukulanmu terasa lebih berat.',
  'dmg_flat_besi': 'Besi yang dipanaskan sampai warna merahnya menduduki, lalu dipukul sampai dingin kembali. Pahitnya tidak hilang, dan tebasan terakhir biasanya yang paling berat.',
  'dmg_pct': 'Kekuatan yang dipusatkan, bukan ditambahkan. Terasa paling besar pada lawan yang sudah lemah.',
  'crit_chance': 'Mata yang terlatih mencari celah tubuh lawan, dan tebasan ke titik lemah jauh lebih berbahaya.',
  'crit_chance_bilah': 'Ujung bilah yang dibuat runcing untuk masuk di antara tulang. Serangan yang masuk ke sana nyaris selalu menohok.',
  'crit_damage': 'Ketika jebakan ketemu, seluruh tenaga yang tertahan keluar sekaligus.',
  'atk_speed': 'Lengan yang bergerak lebih cepat dan napas yang lebih pendek.',
  'poison_flat': 'Racun yang merembes dari luka dan bekerja perlahan, tanpa terasa sampai terlambat.',
  'burn_flat': 'Api yang menyala di luka dan bertahan lama, sampai hangus yang di dalam ikut ikut.',
  'shock_flat': 'Sambaran yang meloncat dari bilah, dan yang meloncat itu tidak membutuhkan alasan.',
  'proj_add': 'Satu tangan menjadi dua tangan, dan keduanya menyasar yang sama.',
  'aoe_pct': 'Sabet yang melebar sampai menjangkau lawan di samping dan di belakang.',
  'radius': 'Cahaya yang menjauh lebih jauh dari biasanya, dan apa yang kau lihat belum tentu yang paling berbahaya.',
  'life_on_hit': 'Darah yang mengikuti pedang kembali ke tanganmu, dan luka yang kau buat menutup sebagian dirimu juga.',
  'life_on_kill': 'Nyawa yang ikut jatuh bersama lawannya, dan kaulah yang menerimanya.',
  'armor_flat': 'Pelat dan kulit yang dilapisi berlapis, lalu dikeringkan satu per satu.',
  'armor_flat_pelat': 'Lembaran logam yang diukir rapat, yang menahan tebasan pertama sebelum sampai ke kulit.',
  'armor_pct': 'Pelat yang lebih tebal dari yang terlihat, dan bagian yang tidak terlihat itu yang menahan tebasan pertama.',
  'hp_flat': 'Darah yang banyak, dan tubuh yang bertahan lebih lama.',
  'hp_pct': 'Cadangan tubuh yang lebih besar, sehingga kau masih punya sisa untuk berdiri lagi.',
  'res_all': 'Lapis yang menahan hampir semua serangan, dan hampir selalu berarti ada satu celah yang tersisa.',
  'res_poison': 'Lapis yang menahan racun, sehingga bisa yang merayap di darah melambat.',
  'res_fire': 'Lapis yang menahan api, sehingga bara yang menempel di kulit padam sebelum jadi luka.',
  'res_shock': 'Lapis yang menahan listrik, sehingga sambaran yang biasanya melompat ke sana, berhenti di tempat lain.',
  'mana_flat': 'Roh yang menumpuk di dada dan tidak cepat habis, sehingga mantra-mantramu punya nafas lebih panjang.',
  'mana_pct': 'Cadangan roh yang lebih besar, sehingga mantra terakhirmu tidak pernah gagal karena kehabisan nafas.',
  'mana_cost': 'Mantra yang keluar lebih sedikit tenaga, karena setiap kalimat diringkas jadi beberapa kata saja.',
  'cdr': 'Jeda antarserang yang lebih pendek, sehingga jurusmu siap lagi sebelum kau sempat menyadarinya.',
  'move_speed': 'Langkah yang ringan, dan solat yang tidak mengeluh.',
  'luck': 'Nasib yang condong ke pihakmu, sehingga barang langka lebih sering muncul dekat kaki.',
  'xp_bonus': 'Ilmu yang mengendap lebih cepat, sehingga naik level terasa lebih dekat.',
  'gold_bonus': 'Kantong yang lebih ringan isinya, lebih berat nilainya.',
  'wos_wutah': 'Pamor wos wutah, yang dibaca sebagai air yang mengalir, dan luka menutup lebih cepat dari seharusnya.',
  'wos_gnar': 'Pamor wos gnar, yang dibaca sebagai getah pohon yang tidak mau berhenti mengalir, dan darahmu ikut mengalir balik ke tanganmu.',
  'larat': 'Pamor larat, yang dibaca sebagai tanah yang mengisap, dan racun merembes dari setiap tebasan.',
  'kebes': 'Pamor kebes, yang dibaca sebagai sambaran petir, dan petir itu menyambar dari bilah saat tebasan mendarat.',
  'sumbing': 'Pamor sumbing, yang dibaca sebagai urat merah yang menyala, dan seratnya menyala setiap kali bilah menghantam.',
  'wukir': 'Pamor wukir, yang dibaca sebagai ukiran yang tak pernah habis, dan ujung bilah yang terukir mengeraskan kulit pemakainya.',
  'sumur_madya': 'Pamor sumur madya, yang dibaca sebagai sumur yang menyimpan cadangan air, dan napas di dalam bilah tidak pernah habis.',
  'kutuk': 'Pamor kutuk, yang dibaca sebagai kutukan lama yang menempel, dan bekas lukanya tidak pernah benar-benar menutup.',
  'ladrang': 'Pamor ladrang, yang dibaca sebagai goresan diagonal, dan bilah yang berayun mengikuti diagonalnya lebih cepat.',
  'bonceng': 'Pamor bonceng, yang dibaca sebagai bunyi kecil di dalam logam, dan bunyi itu membuka celah untuk tebasan kritis.',
  'wangsa': 'Pamor wangsa, yang dibaca sebagai wangsa yang berkuasa, dan nyawa musuh yang jatuh ikut terisap pamornya.',
  'miring': 'Pamor miring, yang dibaca sebagai serat yang melintang, dan langkahmu jadi lebih ringan tanpa terasa ringan.',
};

/**
 * Teks rasa untuk Berkat, berkah yang diberikan Kiai sebelum turun.
 * Kunci: id berkah. Nilai: satu atau dua kalimat berbahasa Indonesia.
 */
export const BLESSING_FLAVOR = {
  'darah_flow': 'Darahmu mengalir lebih cepat, seperti air yang menemukan jalan baru. Tubuhmu jadi lebih sulit ditumbangkan.',
  'bayangan_ganda': 'Bayanganmu berdua, dan yang kedua tidak pernah lelah.',
  'pelars': 'Koin datang lebih sering dan tidak pernah terasa berat. Orang mati di bawah sana meninggalkan banyak yang tidak terpakai.',
  'tajam': 'Ujung bilah lebih teliti mencari celah, dan setiap celah yang kena berdarah lebih banyak.',
  'naga': 'Api menempel pada apa pun yang kau sentuh, dan hangus sampai ke tulangnya.',
  'kilat': 'Sambaran yang meloncat lebih jauh dan lebih sering, tanpa mengurangi kekuatan setiap sambaran.',
  'racun': 'Racun yang kau pakai tidak berhenti di luka, tapi ikut merambat ke dalam.',
  'beku': 'Dingin yang mengikat gerak lawan, dan yang membeku tidak bisa bergerak lagi sampai cair.',
  'cahaya': 'Lingkaran cahyamu menyala lebih terang dan lebih jauh, sehingga yang tersembunyi ikut terlihat.',
  'ringan': 'Langkahmu jadi lebih ringan, dan barang yang kau bawa tidak lagi terasa seperti beban.',
  'kulit_keras': 'Kulit yang mengeras seperti kulit buah yang kering, dan tebasan berikutnya lebih sering menancap.',
  'roh_melimpah': 'Roh yang tidak cepat habis, dan doa-doa yang keluar lebih panjang dari biasanya.',
  'nyawa_panjang': 'Tubuh yang tahan lebih lama di dalam pertempuran, dan luka kecil tidak lagi jadi alasan untuk berhenti.',
  'penghancur_bos': 'Tubuh sebesar apa pun yang kau hadapi, peluru dan bilahmu menggigit lebih dalam.',
  'sang_pembunuh': 'Kematian yang kau sebabkan tidak pernah sia-sia, dan hantu yang jatuh tidak pernah bangkit lagi.',
  'berkah_pusaka': 'Pusaka lama lebih sering muncul dekat kakimu, dan yang muncul lebih baik dari sebelumnya.',
  'penyerap': 'Semua yang ada di bawah sana menempel pada tubuhmu sedikit, dan sedikit itu bertambah banyak.',
  'bisu': 'Langkahmu lebih pelan dan lebih sunyi, dan hantu lebih lambat menaikkan kepalanya.',
};

/**
 * Kalimat pendek untuk layar kematian.
 */
export const DEATH_LINES = [
  'Kembalilah, atau jangan kembali sama sekali.',
  'Nama dan barangmu berakhir di sini, dan Cakra hanya menyimpan jumlahnya.',
  'Lantai yang menerimamu tidak akan melepaskanmu.',
  'Kau masuk dengan nama sendiri, dan keluar tanpa nama.',
  'Yang tinggal darimu hanya catatan di dinding kraton.',
  'Obor padam. Tidak ada yang melihat ke bawah.',
  'Kembalimu tidak pernah ada, tapi jejaknya masih ada di batu.',
  'Di Kadhaton tidak ada yang menggali, dan tidak ada yang menebak.',
  'Kau jatuh di tempat yang paling sunyi, dan itu memang tempat yang paling sunyi.',
  'Tiga kali obor padam, dan tidak ada yang menyalakan lagi.',
  'Yang baru saja ditaklukkan ikut terbawa turun, dan tidak ada yang menyangka.',
  'Semua yang kau bawa kembali ke tanah.',
  'Besok, Kiai akan menyiapkan obat yang tidak akan pernah dipakai.',
  'Kegagalan yang tanpa nama tidak bisa dicatat, tapi tetap terasa.',
  'Kau berhenti di lantai yang sama, dan lantai itu tidak lupa.',
];
