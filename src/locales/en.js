import { registerTranslations } from '../i18n.js';
import { CODEX, AMBIENT, CLASS_LORE } from '../data/lore.js';
import { BLESSING_FLAVOR } from '../data/flavor.js';
import { SKILL_TEXT } from '../data/skills_text.js';
const entries={
  'Kisah Kadhaton':'Tales of Kadhaton','Bos penyergap':'Ambush boss','Semua bos':'All bosses',
  'Lantai biasa mulai lantai 3':'Ordinary floors from Floor 3',
  'Peluang penyergapan 25% di lantai yang memenuhi syarat.':'25% ambush chance on eligible floors.',
  'Gelang Embun':'Dew Bracelet','Dentang Keempat':'Fourth Chime',
  'Jangkauan empat ketukan +18%.':'All four beats gain 18% reach.',
  'Ketukan keempat memberi +45% kerusakan.':'The fourth beat deals 45% extra damage.',
  [CLASS_LORE.pesilat.title]:'Thunder Dancer',
  [CLASS_LORE.pesilat.tagline]:'Three beats from the pavilion. The earth answers with a fourth.',
  [CLASS_LORE.pesilat.blurb]:'When the palace gong cracked, a Pesilat heard the missing note beneath the floor. They descended empty-handed, following its echo. On the fourth beat, the stones around them began to sing.',
  [CLASS_LORE.pesilat.origin]:'Each student carried a sound home from the riverside pavilion after night practice. The Pesilat brought home silence. Years later, that silence broke when the gate of Kadhaton opened.',
  'Tangan kosong, irama empat ketuk':'Unarmed, four-beat rhythm',
  'Rentak Empat':'Four Beats','Gema Telapak':'Palm Echo','Langkah Kabut':'Mist Step',
  'Cermin Batin':'Inner Mirror','Pusar Bayu':'Wind Vortex','Gong Langit':'Sky Gong','Napas Laras':'Measured Breath',
  [SKILL_TEXT.rentak_empat.desc]:'Hold attack to chain four beats. The final beat sweeps all around you.',
  [SKILL_TEXT.gema_telapak.desc]:'Mark the ground under the nearest visible foe. The echo bursts a moment later.',
  [SKILL_TEXT.langkah_kabut.desc]:'Rush through a line of foes in a mist. Briefly invulnerable, you hit each foe once.',
  [SKILL_TEXT.cermin_batin.desc]:'Block one hit within 0.68 seconds. Launch a counterwave, recover 4 Spirit and ready the fourth beat.',
  [SKILL_TEXT.pusar_bayu.desc]:'Pull in ordinary foes who are free to move. The vortex then bursts at its centre.',
  [SKILL_TEXT.gong_langit.desc]:'Leave three waves where you stand. Each grows wider and stronger.',
  [SKILL_TEXT.napas_laras.desc]:'Only hits advance your rhythm. The fourth beat restores 5 Spirit.',
  'Tanah bergetar. Di balik pepohonan, raksasa hijau datang menagih janji.':'The earth trembles. Beyond the trees, a green giant comes to collect on a promise.',
  'Satu demi satu pelita padam. Di tengah lingkaran, bayangan topeng itu membuka mata.':'One by one the lamps go dark. At the centre of the circle, the shadow of a mask opens its eyes.',
};
for(const entry of Object.values(CODEX)) {
  entries[entry.lore]=entry.english;
  entries[entry.game]=entry.gameEn;
}
const blessings=[
'Your blood flows like water finding a new course. Your body becomes harder to bring down.',
'Your shadow has a twin, and the second one never tires.',
'Coins come more often and never feel heavy. The dead below leave much unused.',
'Your blade seeks every opening, and every wound bleeds more deeply.',
'Fire clings to everything you touch and burns down to the bone.',
'Lightning jumps farther and more often without losing its strength.',
'Your poison travels beyond the wound, spreading deep within.',
'Cold binds your enemies; the frozen cannot move until they thaw.',
'Your circle of light shines brighter and farther, exposing what was hidden.',
'Your steps grow lighter, and your belongings no longer feel like a burden.',
'Your skin hardens like a dried husk against the next blade.',
'Spirit lasts longer, and your prayers carry farther than before.',
'Your body endures longer in battle. Small wounds no longer make you stop.',
'Whatever the size of your foe, your blades and projectiles bite deeper.',
'The deaths you cause are never wasted, and fallen spirits do not rise again.',
'Old relics appear more often at your feet, finer than those found before.',
'A little of everything below clings to your body, and that little grows.',
'Your footsteps grow quieter, and spirits take longer to notice you.'
];
Object.values(BLESSING_FLAVOR).forEach((source,i)=>{if(blessings[i])entries[source]=blessings[i];});
const skills=[
'Three curved slashes; the fourth sweeps around your body.',
'A wider second slash that steps forward.',
'Lunge forward with a slash and brief invulnerability.',
'For four seconds, greatly increase resistance and reflect 25% damage.',
'Spin through nearby enemies and pull them toward you.',
'Pay with health: +60% damage and +25% attack speed for eight seconds.',
'8% dodge chance; move 20% faster below 30% HP.',
'Fire poisoned blowpipe darts. Hold to keep firing.',
'A heavy poisoned dart that stacks poison and slows enemies.',
'Leap backward, leaving a decoy that distracts enemies for three seconds.',
'A ground web roots enemies in the area for three seconds.',
'A powerful arrow pierces a line of enemies and knocks them back.',
'Two monkey companions fire darts and collect dropped loot.',
'+18% critical chance; critical hits add extra poison.',
'A seeking spear of soul energy that drains Spirit.',
'A fan of fire burns enemies over several seconds.',
'A pool of mud slows enemies and deals damage over time.',
'Chain lightning jumps between up to five enemies.',
'Root enemies, then pull them toward you.',
'Summon an orbiting Penanggalan that attacks your target.',
'Your equipped charm determines the bonus elemental damage of your attacks.'
];
Object.values(SKILL_TEXT).forEach((s,i)=>{if(skills[i])entries[s.desc]=skills[i];});
const ambient=[
'The courtyard torches shorten, one by one.','The tower drums stop mid-beat.','Temple dust settles on every passing shoulder.','A monkey watches you from an empty corridor.','A branch snaps in a corridor no light has reached.','The well rises a handspan, then falls again.','Your shadow moves half a second after you.','A bodiless voice sings three notes, then stops.','The shape above has too many legs.','The ground underfoot is strangely warm.','A wooden door closes slowly without a breeze.','Dead insects gather in a corner, all facing one way.','Below the Kraton there is no day or night, only deeper darkness.','Someone takes a long breath at the end of the corridor and holds it.','The night smells of freshly cut roots.','Something large moves inside the wall, then falls still.','Your torch burns lower than usual.','The stone floor remembers every footstep.','Children hum in the passage, though no children are here.','The wall becomes roots, then stone again.','You return carrying the scent of water that does not belong here.','The door you entered now stands beside you.','Someone stifles a sob behind the roots.','The torch goes out as you speak its name.','Incense mingles with a stench much closer than before.','Another breath brushes the tiles behind your ear.','The dust reflects the light like a face.','This stone ceiling is too high for a cave.','An unfamiliar word reaches you, yet you understand it.','Falling water echoes from a dry place.','Far below, something yawns and the corridor trembles.','The shaman’s bell rings once, untouched.','The Descent Gate remains open behind you.'
];
AMBIENT.forEach((s,i)=>{if(ambient[i])entries[s]=ambient[i];});
registerTranslations(entries);

registerTranslations({
 'Mulai Turun':'Descend','Acak Nama':'Random','Gerak':'Speed','Keris, Tombak, Cakra':'Keris, Spear, Cakra','Sumpit, Panah, Gada':'Blowpipe, Bow, Mace','Jimat, Kalung, Pusaka':'Charm, Amulet, Relic',
 'Belum ada karakter. Pilih kelas untuk mulai turun.':'No character yet. Choose a class to descend.',
 'Klik menu, atau pakai panah dan Enter':'Click a menu, or use arrows and Enter',
 'Rekor: lantai':'Best floor','Pencatat':'Recorded by','Ketik nama':'Enter name','Menggambar':'Drawing','Menata':'Building','Menati':'Building',
 'Memuat aset painted':'Loading painted assets','Aset painted gagal dimuat. Mode klasik aktif. ':'Painted assets failed to load. Classic mode is active. ',
 'putih':'common','biru':'magic','kuning':'rare','merah':'legendary',
 'Bawaan':'Inventory','Disimpan':'Stored','Tersimpan':'Stored','Simpan':'Store',
 'Desain, kode, dan dunia':'Design, code and world','Untuk Whoever Tajam':'For Whoever Tajam',
 'Seluruh sprite digambar oleh kode':'Sprites rendered in the browser','Tidak ada aset gambar eksternal':'Original game artwork',
 'Musik dan suara disintesis di peramban':'Music and sound synthesized in the browser',
 'Mesin: Canvas 2D, ES modules, tanpa dependensi':'Engine: Canvas 2D, ES modules, no dependencies',
 'Skala slendro, gamelan, genderang':'Slendro scales, gamelan and drums','Disintesis langsung di peramban':'Synthesized live in the browser',
 'Canvas 2D, isometric 2:1, hurtbox lingkaran':'Canvas 2D, 2:1 isometric view, circular hurtboxes',
 'Dunia acak: bilangan prima rooms-and-corridors':'Procedural rooms and corridors',
 'Uji otomatis: parse, lint, 500 lantai, bot':'Automated checks: parsing, lint, 500 floors, bots',
 'KEMATIAN MENGHAPUS SEGALANYA':'DEATH ERASES EVERYTHING',
});
registerTranslations({
 'Kematian menghapus segalanya. Level, barang, emas, semuanya.':'Death erases everything. Levels, items, gold. Everything.',
 'Lumbung menyimpan barangmu. Emas tidak. Bawa seperlunya.':'The stash protects items, not gold. Carry only what you need.',
 'Cakra mencatat namamu, bukan kekuatannya. Rekor tidak memberi kuasa.':'Cakra records your name, not your strength. Records grant no power.',
 'Pamor pada bilah keris adalah doa yang dibaca.':'The pattern on a keris blade is a prayer to be read.',
 'Setiap lima lantai ada penjaga. Setiap sepuluh, ada bos.':'A guardian awaits every five floors. A boss every ten.',
 'Kecepatan datang dari langkahmu, bukan dari ubin.':'Speed comes from your steps, not the tiles.',
 'Kiai menjual dan memberkati. Kitab mengatur jurus. Gema menyimpan kenangan.':'Kiai sells and blesses. Kitab teaches skills. Gema keeps memories.',
 'Meditasi di Kraton gratis, sekali lagi saja.':'Meditation at the Kraton is free. Rest once more.',
 'Semua makhluk di bawah berasal dari tradisi yang nyata. Baca Gema.':'The creatures below draw on living traditions. Read Gema.',
 'Bawa secukupnya. Yang tertinggal di kraton tidak akan menuntumu turun.':'Travel light. What stays at the Kraton cannot follow you down.',
 'Kembalilah, atau jangan kembali sama sekali.':'Return, or never return at all.',
 'Nama acak jika kosong':'Leave blank for a random name',
});

registerTranslations({'Semua kelas · stat maks':'All classes · max stats','Lv 60 · atribut 60 · jurus 5':'Lv 60 · stats 60 · skills 5','Upgrade lama tetap.':'Existing boosts are kept.'});

registerTranslations({'Arsip Kadhaton':'Kadhaton Archive','Gema — Primbon Roh':'Gema — Spirit Grimoire','Catatan dari balik batas manusia.':'Records from beyond the human realm.','Daftar Roh':'Index of Spirits','← Sebelumnya':'← Previous','Berikutnya →':'Next →'});

registerTranslations({
  'dijumpai':'encountered', 'Saring catatan':'Filter entries', 'Semua makhluk':'All creatures',
  'Penjaga lantai':'Bosses', 'Pernah dijumpai':'Encountered', 'Belum dijumpai':'Unseen',
  'Tingkat':'Tier', 'Pertarungan di Dioblo':'Combat in Dioblo',
  'Jawa · Melayu':'Java · Malay world', 'Melayu':'Malay world', 'Jawa Timur':'East Java',
  'Pesisir utara Jawa':'North coast of Java', 'Pesisir selatan Jawa':'South coast of Java',
  'Pontianak · Kalimantan Barat':'Pontianak · West Kalimantan', 'Jakarta Selatan':'South Jakarta',
  'Gunung Salak · Jawa Barat':'Mount Salak · West Java', 'Ponorogo · Jawa Timur':'Ponorogo · East Java',
  'Minangkabau · Sumatra Barat':'Minangkabau · West Sumatra', 'Jawa':'Java',
});
