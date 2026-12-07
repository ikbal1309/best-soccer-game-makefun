// All sound is synthesised with WebAudio: no audio files, no network.
// Whistle, kick thump and crowd cheer are built from oscillators and
// filtered noise. Audio starts only after the first user gesture.
export function createSoundBank() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function unlock() {
    const c = ensureContext();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }

  function noiseBuffer(duration) {
    const c = ensureContext();
    if (!c) return null;
    const buf = c.createBuffer(1, Math.ceil(c.sampleRate * duration), c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function playKick(power) {
    const c = ensureContext();
    if (!c || muted) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150 + power * 90, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.12);
    gain.gain.setValueAtTime(0.55, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  function playWhistle(blasts) {
    const c = ensureContext();
    if (!c || muted) return;
    const t0 = c.currentTime;
    for (let b = 0; b < blasts; b++) {
      const t = t0 + b * 0.45;
      const osc = c.createOscillator();
      const lfo = c.createOscillator();
      const lfoGain = c.createGain();
      const gain = c.createGain();
      osc.type = 'square';
      osc.frequency.value = 2350;
      lfo.type = 'sine';
      lfo.frequency.value = 28;
      lfoGain.gain.value = 90;
      lfo.connect(lfoGain).connect(osc.frequency);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      gain.gain.setValueAtTime(0.16, t + 0.28);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(gain).connect(master);
      osc.start(t);
      osc.stop(t + 0.4);
      lfo.start(t);
      lfo.stop(t + 0.4);
    }
  }

  function playCheer(intensity) {
    const c = ensureContext();
    if (!c || muted) return;
    const buf = noiseBuffer(2.4);
    if (!buf) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = c.createGain();
    const peak = 0.12 + 0.3 * intensity;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.3);
    src.connect(filter).connect(gain).connect(master);
    src.start(t);
    src.stop(t + 2.4);
  }

  function playClick() {
    const c = ensureContext();
    if (!c || muted) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.value = 660;
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  return {
    unlock,
    playKick,
    playWhistle,
    playCheer,
    playClick,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
