// Each entry is both a live move and a Primbon guide entry. Widths are half
// widths in world tiles, angles are radians, and all durations are in seconds.
function move(kind,name,nameEn,hint,hintEn,windup,recovery,options) {
  return {kind,name,nameEn,hint,hintEn,windup,recovery,minPhase:1,finisher:false,power:1,...options};
}

export const RECOVERY_BONUS=.25;

export const BOSS_MOVES = {
  buto_ijo:[
    move('stomp','Hentak Bumi','Groundbreaker','Keluar dari lingkaran','Leave the circle',1.12,.88,
      {shape:'disc',radius:2.55,color:'#ffba63'}),
    move('trample','Terjang Rimba','Wild Charge','Menghindar ke samping','Sidestep the charge',.91,1.04,
      {shape:'rush',width:.94,travel:1.25,speed:11,color:'#ffd474'}),
    move('landslide','Batu Longsor','Rockfall','Jauhi tiga tanda batu','Leave the three marks',1.16,1.08,
      {shape:'stones',radius:1.17,color:'#eeb45b'}),
    move('fault','Belah Gunung','Mountain Splitter','Berdiri di sela retakan','Stand between the cracks',1.54,1.72,
      {shape:'spokes',arms:4,width:.87,radius:7.5,color:'#ff945a',power:1.24,minPhase:2,finisher:true}),
  ],
  sundel_bolong:[
    move('veilstep','Langkah Gaib','Veil Step','Tinggalkan jejak melati','Leave the jasmine mark',.94,.84,
      {shape:'blink',radius:1.44,color:'#ed9bc9'}),
    move('shroud','Selubung Kafan','Burial Shroud','Dekati pusat yang aman','Step into the safe center',1.15,1.03,
      {shape:'ring',radius:5.7,inner:1.7,color:'#e8a4ef'}),
    move('embrace','Pelukan Arwah','Spirit Embrace','Putari punggungnya','Circle behind her',.94,1.12,
      {shape:'sector',arc:Math.PI*1.12,radius:3.25,drain:.45,color:'#ff84ad',minPhase:2}),
    move('blossom','Kebun Kamboja','Garden of Spirits','Lewati celah bunga','Slip between the petals',1.46,1.63,
      {shape:'garden',radius:1.17,color:'#ff7d9c',power:1.16,minPhase:2,finisher:true}),
  ],
  bujang_ganong:[
    move('fanfire','Kipas Bara','Ember Fan','Lewati sela bara','Weave between the embers',.95,.81,
      {shape:'fan',count:5,spread:.36,speed:5.4,color:'#ff9c52',power:.86}),
    move('maskrush','Lari Topeng','Mask Rush','Keluar dari jalur tari','Step off the dance line',.84,.91,
      {shape:'rush',width:.72,travel:1.65,speed:13,color:'#ffb276'}),
    move('twinflame','Sayap Api','Flame Wings','Berlindung di antara sayap','Stand between the wings',1.12,1.12,
      {shape:'wings',radius:5.8,arc:1.18,color:'#ff8359',minPhase:2}),
    move('firewheel','Tari Surya','Dance of the Sun','Cari celah di antara sinar','Find a gap between the rays',1.5,1.72,
      {shape:'wheel',arms:6,radius:7,arc:.56,color:'#ff7350',power:1.2,minPhase:2,finisher:true}),
  ],
  rangda:[
    move('seals','Rajah Kutuk','Curse Seals','Tinggalkan rajah merah','Leave the red seals',1.09,.96,
      {shape:'seals',radius:1.3,color:'#ff88be'}),
    move('volley','Hujan Teluh','Hex Volley','Hindari kipas teluh','Sidestep the volley',.96,1.14,
      {shape:'fan',count:5,spread:.28,speed:5,color:'#ffb1c4',power:.84}),
    move('binding','Simpul Bayang','Shadow Knot','Hindari silang bayangan','Leave the crossing lines',1.18,.96,
      {shape:'cross',radius:4.75,width:.7,color:'#e397ff',minPhase:2}),
    move('wrath','Mata Murka','Eye of Wrath','Masuk ke mata lingkaran','Enter the eye of the ring',1.64,1.77,
      {shape:'ring',radius:7.9,inner:1.88,drain:.35,color:'#ff729e',power:1.19,minPhase:2,finisher:true}),
  ],
  nyai_roro_kidul:[
    move('undertow','Arus Balik','Undertow','Keluar dari aliran','Leave the current',1.04,.86,
      {shape:'wave',radius:7.6,width:1.24,color:'#7ecfff'}),
    move('flood','Pasang Laut','Rising Tide','Dekati pusat yang aman','Step into the safe center',1.32,1.06,
      {shape:'ring',radius:6.65,inner:1.74,color:'#80e4f2'}),
    move('whirlpool','Pusaran Jiwa','Soul Vortex','Jauhi pusaran pengisap','Leave the siphoning pools',1.1,1.04,
      {shape:'pools',radius:1.26,drain:.55,color:'#74dbdd',minPhase:2}),
    move('breakers','Takhta Samudra','Throne of the Sea','Cari sela tiga ombak','Step between the three waves',1.5,1.66,
      {shape:'tide',radius:8,width:.86,color:'#6bb5ff',power:1.18,minPhase:3,finisher:true}),
  ],
  batara_kala:[
    move('jaws','Rahang Kala','Jaws of Time','Berlindung di belakangnya','Move behind him',1.02,.95,
      {shape:'sector',arc:Math.PI*.87,radius:3.85,color:'#ff9e72'}),
    move('sundown','Langkah Raksasa','Giant Stride','Jauhi tempat mendarat','Leave the landing zone',1.12,1.14,
      {shape:'leap',radius:1.94,color:'#ef9869'}),
    move('clock','Roda Waktu','Wheel of Time','Berdiri di sela jari-jari','Stand between the spokes',1.27,1.13,
      {shape:'spokes',arms:6,width:.62,radius:7.8,color:'#eb88c6',minPhase:2}),
    move('eclipse','Gerhana Abadi','Eternal Eclipse','Masuki inti sebelum gelap','Reach the eye before dark',1.84,2.03,
      {shape:'eclipse',radius:9,inner:1.75,color:'#c996ff',power:1.23,minPhase:3,finisher:true}),
  ],
};
