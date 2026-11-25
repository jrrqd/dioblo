import { registerTranslations } from '../i18n.js';
import { CODEX, AMBIENT } from '../data/lore.js';
import { BLESSING_FLAVOR } from '../data/flavor.js';
import { SKILL_TEXT } from '../data/skills_text.js';
const codex = {
 tuyul:'A small, unseen shadow said to lure children from their homes at midnight. Javanese parents tell its story to keep children from wandering after dark. In Kadhaton, only a shrinking shadow and an endless cry remain.',
 pocong:'A corpse bound in a white burial shroud, its head and feet still tied. It moves in long hops that carry the scent of grave soil. In Javanese and Malay tales, its return signals unfinished business among the dead.',
 jenglot:'A tiny creature with strength beyond that of ordinary humans. It drinks blood; what it consumes determines whether those who encounter it receive fortune or ruin.',
 genderuwo:'A shaggy, muscular forest spirit that strides like a great ape. It haunts old trees and abandoned buildings, changes shape, and lures those who stray into the woods. It hurls stones at anyone who comes too close.',
 penanggalan:'A flying head with entrails dangling beneath it, pulsing to the beat of a heart no longer there. In the corridors of Kadhaton, its drifting silhouette heralds a hungry spirit.',
 mamat:'A restless presence from Malay folklore. In Kadhaton it stalks the corridors, slipping between darkness and torchlight as it closes on the living.',
 sintren:'A dancer possessed by a spirit, moving with power no ordinary performer could imitate. Her hair moves by itself and the spirits around her drift above the stage. In Kadhaton the performance never ends, and the dancer never goes home.',
 susuk:'A charm planted beneath the skin, promising beauty or strength at a terrible cost. In Kadhaton, the old sorcery takes on a predatory life of its own.',
 wewe_gombel:'A haunting figure from Javanese folklore, associated with children who disappear after dark. Within Kadhaton, her presence turns every distant cry into a warning.',
 keong_emas:'The golden snail of Javanese folklore carries a story of transformation and hidden identity. Beneath Kadhaton, its gleaming shell is a lure in the darkness.',
 sundel_bolong:'A spirit with a gaping wound in her back. In Javanese tales she is kin to the kuntilanak, with a missing part of her body still living inside the hollow. The stench reaches the corridor before she does.',
 bujang_ganong:'A figure drawn from Javanese performance traditions, transformed here into a supernatural guardian. Grace and ferocity alternate in his movements. In Kadhaton he no longer needs a stage.',
 nyai_roro_kidul:'Queen of the Southern Sea, linked to the legend of Dewi Kadita and the royal courts of Java. Sea-green waters and the fear of being claimed by the Queen surround her stories. In Kadhaton, her dominion reaches far below the shore.',
 batara_kala:'A deity of time and death in Javanese mythology. His presence makes the passing of time an inescapable law. No blade can bargain with him; nothing can hold back time.'
};
const entries={};
for(const [id,english] of Object.entries(codex)) if(CODEX[id])entries[CODEX[id].lore]=english;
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
// Translate the existing fictional codex faithfully; these are game narratives.
registerTranslations({
 [CODEX.mamat.lore]:'An old woman from the afterlife who drinks blood. In Malay stories, Mamat is a blood-drinking mother whose hunger is never satisfied. She appears without a sound and rarely leaves before she is finished.',
 [CODEX.susuk.lore]:'A shaman’s hair used to cast a curse. Its victim does not die at once, but grows weaker and sicker, as though being drained from within. In Kadhaton these strands hang in the corridors and move without wind.',
 [CODEX.keong_emas.lore]:'A golden beetle guarding the treasury of the sun. Its shell gleams like polished gold, and it moves swiftly and precisely, more like an appointed guardian than a wandering insect. Its treasury has not been opened for a very long time.',
 [CODEX.wewe_gombel.lore]:'A female spirit who conceals stolen children within her heavy, hanging body. She sits on a victim’s chest until their breath is gone; the children she takes are never found. In Java she is known as a mother who takes the children of others and never returns them.',
 [CODEX.penanggalan.lore]:'A flying head with entrails dangling beneath it, pulsing to the beat of a heart no longer there. Its story begins with a woman startled while meditating in a vat of vinegar, her head leaping from her body. It drinks the blood of newborn children.',
 [CODEX.bujang_ganong.lore]:'A mighty elder from Javanese shadow theatre, portrayed here as a magical being rather than a demon. His speech and movement alternate between grace and ferocity, his voice echoing through stone corridors. In Kadhaton, he no longer needs a screen.',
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
