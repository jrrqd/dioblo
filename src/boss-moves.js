// Each entry is both a live move and a Primbon guide entry. Widths are half
// widths in world tiles, angles are radians, and all durations are in seconds.
function move(kind,name,nameEn,hint,hintEn,windup,recovery,options) {
  return {kind,name,nameEn,hint,hintEn,windup,recovery,minPhase:1,finisher:false,power:1,...options};
}

export const RECOVERY_BONUS=.25;

export const BOSS_MOVES = {
  buto_ijo:[
    move('stomp','Hentak Bumi','Groundbreaker','Keluar dari lingkaran','Leave the circle',1.14,.86,
      {shape:'disc',radius:2.65,color:'#ffba63',power:1.06}),
    move('trample','Terjang Rimba','Wild Charge','Menghindar ke samping','Sidestep the charge',.89,1.0,
      {shape:'rush',width:.98,travel:1.75,speed:12.5,color:'#ffd474',power:1.05}),
    move('landslide','Batu Longsor','Rockfall','Jauhi tanda batu','Leave the rockfall marks',1.14,1.04,
      {shape:'stones',radius:1.24,color:'#eeb45b',power:1.06}),
    move('fault','Belah Gunung','Mountain Splitter','Berdiri di sela retakan','Stand between the cracks',1.48,1.66,
      {shape:'spokes',arms:4,width:.9,radius:9.2,color:'#ff945a',power:1.32,minPhase:2,finisher:true}),
  ],
  sundel_bolong:[
    move('veilstep','Langkah Gaib','Veil Step','Tinggalkan jejak melati','Leave the jasmine mark',.92,.82,
      {shape:'blink',radius:1.5,color:'#ed9bc9',power:1.05}),
    move('shroud','Selubung Kafan','Burial Shroud','Dekati pusat yang aman','Step into the safe center',1.15,1.0,
      {shape:'ring',radius:6.4,inner:1.7,color:'#e8a4ef',power:1.06}),
    move('embrace','Pelukan Arwah','Spirit Embrace','Putari punggungnya','Circle behind her',.92,1.08,
      {shape:'sector',arc:Math.PI*1.16,radius:3.65,drain:.52,color:'#ff84ad',power:1.08,minPhase:2}),
    move('blossom','Kebun Kamboja','Garden of Spirits','Lewati celah bunga','Slip between the petals',1.42,1.58,
      {shape:'garden',radius:1.22,color:'#ff7d9c',power:1.24,minPhase:2,finisher:true}),
  ],
  bujang_ganong:[
    move('fanfire','Kipas Bara','Ember Fan','Lewati sela bara','Weave between the embers',.93,.79,
      {shape:'fan',count:5,spread:.34,speed:6.0,color:'#ff9c52',power:.9}),
    move('maskrush','Lari Topeng','Mask Rush','Keluar dari jalur tari','Step off the dance line',.82,.88,
      {shape:'rush',width:.76,travel:2.1,speed:14.5,color:'#ffb276',power:1.06}),
    move('twinflame','Sayap Api','Flame Wings','Berlindung di antara sayap','Stand between the wings',1.08,1.08,
      {shape:'wings',radius:6.9,arc:1.22,color:'#ff8359',power:1.1,minPhase:2}),
    move('firewheel','Tari Surya','Dance of the Sun','Cari celah di antara sinar','Find a gap between the rays',1.46,1.66,
      {shape:'wheel',arms:6,radius:8.6,arc:.56,color:'#ff7350',power:1.28,minPhase:2,finisher:true}),
  ],
  rangda:[
    move('seals','Rajah Kutuk','Curse Seals','Tinggalkan rajah merah','Leave the red seals',1.06,.94,
      {shape:'seals',radius:1.38,color:'#ff88be',power:1.05}),
    move('volley','Hujan Teluh','Hex Volley','Hindari kipas teluh','Sidestep the volley',.94,1.1,
      {shape:'fan',count:5,spread:.28,speed:5.6,color:'#ffb1c4',power:.88}),
    move('binding','Simpul Bayang','Shadow Knot','Hindari silang bayangan','Leave the crossing lines',1.15,.94,
      {shape:'cross',radius:6.2,width:.76,color:'#e397ff',power:1.08,minPhase:2}),
    move('wrath','Mata Murka','Eye of Wrath','Masuk ke mata lingkaran','Enter the eye of the ring',1.58,1.72,
      {shape:'ring',radius:9.4,inner:1.88,drain:.42,color:'#ff729e',power:1.28,minPhase:2,finisher:true}),
  ],
  nyai_roro_kidul:[
    move('undertow','Arus Balik','Undertow','Keluar dari aliran','Leave the current',1.02,.84,
      {shape:'wave',radius:9.2,width:1.32,color:'#7ecfff',power:1.06}),
    move('flood','Pasang Laut','Rising Tide','Dekati pusat yang aman','Step into the safe center',1.32,1.02,
      {shape:'ring',radius:7.2,inner:1.74,color:'#80e4f2',power:1.06}),
    move('whirlpool','Pusaran Jiwa','Soul Vortex','Jauhi pusaran pengisap','Leave the siphoning pools',1.08,1.0,
      {shape:'pools',radius:1.32,drain:.58,color:'#74dbdd',power:1.08,minPhase:2}),
    move('breakers','Takhta Samudra','Throne of the Sea','Cari sela tiga ombak','Step between the three waves',1.46,1.62,
      {shape:'tide',radius:9.8,width:.92,color:'#6bb5ff',power:1.26,minPhase:3,finisher:true}),
  ],
  batara_kala:[
    move('jaws','Rahang Kala','Jaws of Time','Berlindung di belakangnya','Move behind him',1.0,.92,
      {shape:'sector',arc:Math.PI*.94,radius:4.3,color:'#ff9e72',power:1.08}),
    move('sundown','Langkah Raksasa','Giant Stride','Jauhi tempat mendarat','Leave the landing zone',1.1,1.1,
      {shape:'leap',radius:2.12,color:'#ef9869',power:1.08}),
    move('clock','Roda Waktu','Wheel of Time','Berdiri di sela jari-jari','Stand between the spokes',1.24,1.1,
      {shape:'spokes',arms:6,width:.64,radius:9.4,color:'#eb88c6',power:1.12,minPhase:2}),
    move('eclipse','Gerhana Abadi','Eternal Eclipse','Masuki inti sebelum gelap','Reach the eye before dark',1.78,1.96,
      {shape:'eclipse',radius:11.2,inner:1.78,color:'#c996ff',power:1.32,minPhase:3,finisher:true}),
  ],
};
