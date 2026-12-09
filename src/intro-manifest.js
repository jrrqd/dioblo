export const INTRO_VERSION = 1;
export const INTRO_SHOT_SECONDS = 7;
export const INTRO_SHOTS = [
  { image:'01-kraton.webp', voice:'01.mp3', pan:[-0.025,0.015],
    id:'Di bawah Kraton, pusaka menjaga batas antara manusia dan roh.',
    en:'Beneath the Kraton, sacred heirlooms guard the boundary between humans and spirits.' },
  { image:'02-pusaka.webp', voice:'02.mp3', pan:[0.02,-0.015],
    id:'Namun sesuatu telah meracuni kekuatannya. Kini, yang tersegel mulai terbangun.',
    en:'But something has poisoned their power. Now, what was sealed begins to awaken.' },
  { image:'03-spirits.webp', voice:'03.mp3', pan:[-0.035,0],
    id:'Dari lorong tanpa fajar, mereka memanggil nama orang hidup.',
    en:'From corridors that never see dawn, they call the names of the living.' },
  { image:'04-pahlawan.webp', voice:'04-pahlawan-imam.mp3', pan:[0.025,0.01],
    id:'Seorang pahlawan melangkah sendiri. Dari balik gerbang, pusaka itu memanggil.',
    en:'A lone hero steps forward. Beyond the gate, the heirloom calls.' },
  { image:'05-gate.webp', voice:'05.mp3', pan:[0,-0.02],
    id:'Turunlah ke Loka Kadhaton. Bawa keberanianmu. Di sini, kematian adalah akhir.',
    en:'Descend into Loka Kadhaton. Bring your courage. Here, death is the end.' },
];
export const INTRO_DURATION = INTRO_SHOTS.length * INTRO_SHOT_SECONDS;
export const needsIntro = settings => settings?.introSeenVersion !== INTRO_VERSION;
