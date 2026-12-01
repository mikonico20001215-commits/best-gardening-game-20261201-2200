// Synthesised sound effects, made with WebAudio oscillators and filtered noise — no audio
// files, nothing to download. The context starts on the first user gesture, as browsers
// require, and M toggles the mute.

/** Create the sound board. Call unlock() from a user gesture before playing anything. */
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
  }

  function tone(freq, start, duration, type, volume, slideTo) {
    if (!ctx || muted) return;
    const now = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function noise(start, duration, volume, filterFreq) {
    if (!ctx || muted) return;
    const now = ctx.currentTime + start;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    unlock,
    /** True when sound is off. */
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** A soft plip when a seed goes into the soil. */
    plant() {
      tone(420, 0, 0.12, 'sine', 0.5, 180);
      tone(840, 0.05, 0.08, 'sine', 0.25, 620);
    },
    /** A splashy patter while the can pours. */
    water() {
      noise(0, 0.35, 0.4, 1800);
      tone(300, 0, 0.2, 'sine', 0.2, 140);
      noise(0.12, 0.25, 0.3, 2400);
    },
    /** A bright chime when fruit is picked. */
    harvest() {
      tone(660, 0, 0.14, 'triangle', 0.45);
      tone(880, 0.09, 0.16, 'triangle', 0.45);
      tone(1320, 0.18, 0.22, 'triangle', 0.35);
    },
    /** Coins dropping into the pocket when the harvest sells. */
    coins() {
      tone(988, 0, 0.1, 'square', 0.18);
      tone(1319, 0.08, 0.14, 'square', 0.18);
      tone(1568, 0.16, 0.2, 'square', 0.15);
    },
    /** A short day-end jingle as the sun sets. */
    dayEnd() {
      tone(523, 0, 0.16, 'triangle', 0.35);
      tone(659, 0.14, 0.16, 'triangle', 0.35);
      tone(784, 0.28, 0.28, 'triangle', 0.35);
    },
    /** A low buzz when an action cannot happen. */
    error() {
      tone(160, 0, 0.18, 'sawtooth', 0.25, 110);
    },
    /** A warm fanfare when the year is won. */
    win() {
      [523, 659, 784, 1047].forEach((freq, i) => tone(freq, i * 0.14, 0.3, 'triangle', 0.4));
    },
    /** A soft thud when a wilted plant is cleared. */
    clear() {
      noise(0, 0.15, 0.35, 700);
    },
  };
}
