// DIOBLO — Loka Kadhaton · Procedural Layered Audio Polish (100% Original Web Audio).
// Zero external dependencies, zero paid generation credits, MIT-clean.
// Provides material-specific impacts, legendary chimes, spatial panning,
// and per-cue cooldown throttling to prevent audio spam in dense combat.

const CUE_SPECS = {
  mat_flesh:     { freq: 145, end: 58,  dur: 0.09, type: 'triangle', gain: 0.14, cd: 0.06 },
  mat_bone:      { freq: 620, end: 240, dur: 0.07, type: 'square',   gain: 0.09, cd: 0.06 },
  mat_metal:     { freq: 1180,end: 760, dur: 0.16, type: 'sine',     gain: 0.13, cd: 0.07, overtone: 1.52 },
  mat_wood:      { freq: 310, end: 130, dur: 0.08, type: 'triangle', gain: 0.12, cd: 0.06 },
  mat_stone:     { freq: 185, end: 72,  dur: 0.11, type: 'sawtooth', gain: 0.11, cd: 0.07 },
  mat_water:     { freq: 520, end: 880, dur: 0.14, type: 'sine',     gain: 0.10, cd: 0.08 },
  leg_naga:      { freq: 260, end: 110, dur: 0.24, type: 'sawtooth', gain: 0.16, cd: 0.18, overtone: 1.5 },
  leg_guntur:    { freq: 920, end: 220, dur: 0.19, type: 'sawtooth', gain: 0.15, cd: 0.18, overtone: 2.0 },
  leg_purwo:     { freq: 540, end: 820, dur: 0.14, type: 'triangle', gain: 0.13, cd: 0.12 },
  leg_kidul:     { freq: 340, end: 180, dur: 0.30, type: 'sine',     gain: 0.16, cd: 0.25, overtone: 1.33 },
  leg_garuda:    { freq: 740, end: 1110,dur: 0.26, type: 'sine',     gain: 0.17, cd: 0.18, overtone: 1.5 },
  synergy:       { freq: 440, end: 660, dur: 0.24, type: 'triangle', gain: 0.15, cd: 0.20, overtone: 1.5 },
  elite_fury:    { freq: 120, end: 64,  dur: 0.32, type: 'sawtooth', gain: 0.16, cd: 0.35 },
  leg_discovery: { freq: 392, end: 588, dur: 0.48, type: 'sine',     gain: 0.18, cd: 0.40, overtone: 1.5 },
  blessing_pick: { freq: 528, end: 792, dur: 0.22, type: 'sine',     gain: 0.14, cd: 0.15, overtone: 1.25 },
};

const lastPlayed = new Map();

export function cueNames() {
  return Object.keys(CUE_SPECS);
}

// Compute clamped stereo pan [-0.75, 0.75] from world X delta relative to hero.
export function spatialPan(game, worldX) {
  const px = game?.player?.x;
  if (typeof worldX !== 'number' || typeof px !== 'number') return 0;
  return Math.max(-0.75, Math.min(0.75, (worldX - px) / 8));
}

// Plays a throttled, spatially panned procedural Web Audio cue.
// Safe no-op in headless Node or when audio is muted/unlocked.
export function playLayeredCue(game, cueId, worldX) {
  const spec = CUE_SPECS[cueId];
  if (!spec) return false;
  const now = game?.audio?.ctx?.currentTime ?? game?.floorT ?? performance.now()/1000;
  const prev = lastPlayed.get(cueId) ?? -999;
  if (now >= prev && now - prev < spec.cd) return false;
  lastPlayed.set(cueId, now);

  const audio = game?.audio;
  if (!audio || audio.muted) return true;
  const ctx = audio.ctx;
  if (!ctx || ctx.state !== 'running') return true;

  try {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const jitter = 0.96 + ((now * 17.3) % 1) * 0.08;
    osc.type = spec.type;
    osc.frequency.setValueAtTime(spec.freq * jitter, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, spec.end * jitter), t0 + spec.dur);

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(spec.gain, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + spec.dur);

    let dest = audio.sfxGain || ctx.destination;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(spatialPan(game, worldX), t0);
      panner.connect(dest);
      dest = panner;
    }
    osc.connect(gain);
    gain.connect(dest);
    osc.start(t0);
    osc.stop(t0 + spec.dur + 0.02);

    if (spec.overtone) {
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(spec.freq * spec.overtone * jitter, t0);
      subGain.gain.setValueAtTime(spec.gain * 0.45, t0);
      subGain.gain.exponentialRampToValueAtTime(0.0001, t0 + spec.dur * 0.9);
      sub.connect(subGain);
      subGain.connect(dest);
      sub.start(t0);
      sub.stop(t0 + spec.dur);
    }
  } catch {
    // Graceful fallback when browser blocks audio context.
  }
  return true;
}

export function resetAudioThrottle() {
  lastPlayed.clear();
}
