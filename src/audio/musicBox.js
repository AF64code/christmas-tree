/**
 * Gentle Web Audio API music-box synthesizer playing Christmas melodies
 * ("We Wish You a Merry Christmas" & "Jingle Bells").
 */
const NOTES = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, REST: 0,
};

// "We Wish You a Merry Christmas" in music box register
const MELODY = [
  ['G4', 0.48], ['C5', 0.48], ['C5', 0.24], ['D5', 0.24], ['C5', 0.24], ['B4', 0.24],
  ['A4', 0.48], ['A4', 0.48], ['A4', 0.48],
  ['D5', 0.48], ['D5', 0.24], ['E5', 0.24], ['D5', 0.24], ['C5', 0.24],
  ['B4', 0.48], ['G4', 0.48], ['G4', 0.48],
  ['E5', 0.48], ['E5', 0.24], ['F5', 0.24], ['E5', 0.24], ['D5', 0.24],
  ['C5', 0.48], ['A4', 0.48], ['G4', 0.24], ['G4', 0.24],
  ['A4', 0.48], ['D5', 0.48], ['B4', 0.48], ['C5', 0.96],
  // Soft bass chime cadence
  ['REST', 0.35],
  // Jingle Bells chorus
  ['E5', 0.34], ['E5', 0.34], ['E5', 0.68],
  ['E5', 0.34], ['E5', 0.34], ['E5', 0.68],
  ['E5', 0.34], ['G5', 0.34], ['C5', 0.46], ['D5', 0.22], ['E5', 0.96],
  ['F5', 0.34], ['F5', 0.34], ['F5', 0.46], ['F5', 0.22],
  ['F5', 0.34], ['E5', 0.34], ['E5', 0.34], ['E5', 0.17], ['E5', 0.17],
  ['E5', 0.34], ['D5', 0.34], ['D5', 0.34], ['E5', 0.34], ['D5', 0.68], ['G5', 0.68],
  ['REST', 0.45],
];

export function createMusicBox() {
  let ctx = null;
  let playing = false;
  let timer = null;
  let step = 0;
  let masterGain = null;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.26;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      return ctx.resume().then(() => ctx.state === 'running').catch(() => false);
    }
    return Promise.resolve(ctx.state === 'running');
  }

  function playChime(freq, duration) {
    if (!ctx || !masterGain || freq <= 0) return;
    const now = ctx.currentTime;

    // Warm celesta / music box fundamental
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Sparkling harmonic overtone
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    // Gentle shimmer
    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 0.5, now);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.exponentialRampToValueAtTime(0.55, now + 0.015);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(1.2, duration * 2.3));

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.exponentialRampToValueAtTime(0.14, now + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.0001, now);
    g3.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
    g3.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(1.3, duration * 2.4));

    osc1.connect(g1).connect(masterGain);
    osc2.connect(g2).connect(masterGain);
    osc3.connect(g3).connect(masterGain);

    const stopAt = now + Math.max(1.4, duration * 2.5);
    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  function tick() {
    if (!playing) return;
    const [noteName, dur] = MELODY[step % MELODY.length];
    const freq = NOTES[noteName] || 0;
    playChime(freq, dur);
    step = (step + 1) % MELODY.length;
    timer = window.setTimeout(tick, dur * 1000);
  }

  return {
    isPlaying() {
      return playing;
    },
    isRunning() {
      return Boolean(ctx && ctx.state === 'running' && playing);
    },
    async start() {
      if (playing && this.isRunning()) return { playing: true, blocked: false };
      playing = true;
      const running = await ensureContext();
      if (!timer && playing) tick();
      return { playing: running, blocked: !running };
    },
    async unlock() {
      if (!playing) return false;
      if (ctx && ctx.state === 'suspended') {
        const ok = await ctx.resume().then(() => ctx.state === 'running').catch(() => false);
        if (ok && !timer && playing) tick();
        return ok;
      }
      return Boolean(ctx && ctx.state === 'running');
    },
    stop() {
      playing = false;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      return false;
    },
    async toggle() {
      if (playing && this.isRunning()) {
        return this.stop();
      }
      const res = await this.start();
      return res.playing;
    },
    dispose() {
      this.stop();
      if (ctx) ctx.close().catch(() => {});
    },
  };
}
