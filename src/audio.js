// DIOBLO — Loka Kadhaton · procedural audio.
//
// No audio files. Everything is synthesised with Web Audio, which keeps the
// project dependency-free and lets the score use a Javanese slendro pentatonic
// instead of a generic minor scale.

const SLENDRO = [1, 1.19, 1.5, 1.78, 2.13]; // approximate slendro intervals

class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.track = null;
    this.intensity = 0;
    this.nextNoteAt = 0;
    this.step = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.34;
    this.musicGain.connect(this.master);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.85;
    this.sfxGain.connect(this.master);
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.55;
  }

  // ── one-shot voices ──────────────────────────────────────────────────────

  _tone(freq, dur, type = 'sine', vol = 0.3, dest = null, detune = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    if (detune) o.detune.value = detune;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || this.sfxGain);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  _noise(dur, vol = 0.3, filterHz = 1200, q = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = filterHz;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxGain);
    src.start(t);
  }

  play(name) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'hit': this._noise(0.10, 0.30, 2600, 1.4); this._tone(180, 0.08, 'square', 0.12); break;
      case 'crit': this._noise(0.14, 0.36, 3400, 1.8); this._tone(320, 0.12, 'square', 0.16); break;
      case 'hurt': this._tone(150, 0.20, 'sawtooth', 0.22); this._noise(0.12, 0.22, 700, 0.8); break;
      case 'die': this._tone(110, 0.7, 'sawtooth', 0.24); this._tone(82, 0.9, 'sine', 0.2); break;
      case 'swing': this._noise(0.09, 0.16, 4200, 0.7); break;
      case 'bow': this._noise(0.07, 0.14, 3000, 1.0); this._tone(600, 0.06, 'triangle', 0.1); break;
      case 'magic': this._tone(520 + Math.random() * 120, 0.22, 'sine', 0.18); this._tone(780, 0.16, 'triangle', 0.1); break;
      case 'fire': this._noise(0.30, 0.20, 900, 0.5); break;
      case 'ice': this._tone(900, 0.26, 'triangle', 0.14); break;
      case 'shock': this._noise(0.10, 0.24, 5200, 2.2); this._tone(1200, 0.08, 'square', 0.1); break;
      case 'pickup': this._tone(880, 0.09, 'sine', 0.16); this._tone(1320, 0.12, 'sine', 0.12); break;
      case 'coin': this._tone(1560, 0.07, 'square', 0.09); break;
      case 'levelup':
        [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this._tone(f, 0.32, 'triangle', 0.16), i * 95));
        break;
      case 'click': this._tone(440, 0.04, 'square', 0.08); break;
      case 'hover': this._tone(660, 0.03, 'sine', 0.05); break;
      case 'equip': this._noise(0.10, 0.16, 1800, 1.2); this._tone(300, 0.10, 'square', 0.1); break;
      case 'potion': this._tone(340, 0.18, 'sine', 0.14); this._tone(510, 0.22, 'sine', 0.1); break;
      case 'door': this._noise(0.35, 0.24, 260, 0.5); break;
      case 'descend': this._tone(70, 1.1, 'sine', 0.26); this._tone(105, 0.9, 'sine', 0.16); break;
      case 'boss': this._tone(55, 1.4, 'sawtooth', 0.26); this._noise(0.6, 0.2, 180, 0.4); break;
      case 'error': this._tone(140, 0.12, 'square', 0.12); break;
      default: break;
    }
  }

  // ── music ────────────────────────────────────────────────────────────────

  // A slow slendro bell pattern over a low drone. `intensity` 0 = calm hub,
  // 1 = dungeon, 2 = boss (adds the genderang drum).
  setMusic(track, intensity = 0) {
    if (!this.ctx) return;
    if (this.track === track && this.intensity === intensity) return;
    this.track = track;
    this.intensity = intensity;
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
    if (!track) return;

    this.nextNoteAt = this.ctx.currentTime + 0.1;
    this.step = 0;
    this.musicTimer = setInterval(() => this._schedule(), 90);
    this._drone();
  }

  _drone() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.value = 55;
    o2.type = 'triangle'; o2.frequency.value = 82.4;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.11, t + 3);
    o.connect(g); o2.connect(g); g.connect(this.musicGain);
    o.start(t); o2.start(t);
    this.drone = { o, o2, g };
  }

  _schedule() {
    if (!this.ctx || !this.track) return;
    const now = this.ctx.currentTime;
    const beat = this.intensity >= 2 ? 0.52 : this.intensity >= 1 ? 0.95 : 1.7;
    while (this.nextNoteAt < now + 0.5) {
      const at = this.nextNoteAt;
      const s = this.step;
      // Slendro bell line. Sparse and irregular so it never loops audibly.
      if (s % 4 === 0 || s % 7 === 3 || (this.intensity >= 1 && s % 3 === 0)) {
        const deg = SLENDRO[(s * 3 + (s >> 2)) % SLENDRO.length];
        const freq = 220 * deg;
        this._bell(freq, at, 1.6);
        if (s % 8 === 0) this._bell(freq * 0.5, at, 2.4);
      }
      // Genderang drum for boss and dungeon intensity.
      if (this.intensity >= 2 && s % 4 === 0) this._drum(at);
      else if (this.intensity >= 1 && s % 8 === 0) this._drum(at, 0.35);
      this.nextNoteAt += beat;
      this.step++;
    }
  }

  _bell(freq, at, dur) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    o2.type = 'sine'; o2.frequency.value = freq * 2.76; // inharmonic partial, like a gamelan bell
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.16, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); o2.connect(g); g.connect(this.musicGain);
    o.start(at); o2.start(at);
    o.stop(at + dur + 0.05); o2.stop(at + dur + 0.05);
  }

  _drum(at, vol = 0.5) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(110, at);
    o.frequency.exponentialRampToValueAtTime(45, at + 0.22);
    g.gain.setValueAtTime(vol * 0.4, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    o.connect(g); g.connect(this.musicGain);
    o.start(at); o.stop(at + 0.35);
  }
}

export const audio = new Audio();
