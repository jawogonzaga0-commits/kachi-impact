// Procedural Web Audio synth for Kachi Impact (arcade shmup SFX)

export function createSoundEngine() {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({
    type = 'square',
    freq = 440,
    endFreq = 220,
    duration = 0.1,
    volume = 0.08,
    delay = 0
  }) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoise({ duration = 0.18, volume = 0.14, filterFreq = 900, endFilterFreq = 160 }) {
    const c = ensureCtx();
    if (!c) return;
    const sampleCount = Math.max(1, Math.floor(c.sampleRate * duration));
    const buffer = c.createBuffer(1, sampleCount, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sampleCount, 0.7);
    }
    const src = c.createBufferSource();
    src.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, c.currentTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, endFilterFreq), c.currentTime + duration);

    const gain = c.createGain();
    gain.gain.setValueAtTime(volume, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start();
  }

  let lastShotTime = 0;

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    playStart() {
      [330, 440, 554, 660, 880].forEach((f, i) => {
        playTone({ type: 'triangle', freq: f, endFreq: f * 1.04, duration: 0.11, volume: 0.09, delay: i * 0.055 });
      });
    },
    playShoot(powerLevel = 1) {
      const now = performance.now();
      if (now - lastShotTime < 55) return;
      lastShotTime = now;
      const base = 760 + Math.min(powerLevel, 4) * 55;
      playTone({ type: 'sawtooth', freq: base, endFreq: 210, duration: 0.065, volume: 0.055 });
      if (powerLevel >= 3) {
        playTone({ type: 'triangle', freq: base * 1.35, endFreq: 340, duration: 0.05, volume: 0.035 });
      }
    },
    playHit() {
      playTone({ type: 'square', freq: 520 + Math.random() * 140, endFreq: 180, duration: 0.045, volume: 0.045 });
    },
    playExplosion(big = false) {
      if (big) {
        playNoise({ duration: 0.55, volume: 0.24, filterFreq: 1100, endFilterFreq: 95 });
        playTone({ type: 'sawtooth', freq: 140, endFreq: 32, duration: 0.48, volume: 0.16 });
        playTone({ type: 'triangle', freq: 95, endFreq: 28, duration: 0.52, volume: 0.14, delay: 0.06 });
      } else {
        playNoise({ duration: 0.22, volume: 0.15, filterFreq: 1300, endFilterFreq: 180 });
        playTone({ type: 'sawtooth', freq: 190, endFreq: 48, duration: 0.18, volume: 0.09 });
      }
    },
    playPowerup() {
      [523, 659, 784, 1046].forEach((f, i) => {
        playTone({ type: 'triangle', freq: f, endFreq: f * 1.03, duration: 0.095, volume: 0.1, delay: i * 0.048 });
      });
    },
    playPlayerHit() {
      playNoise({ duration: 0.34, volume: 0.22, filterFreq: 850, endFilterFreq: 110 });
      playTone({ type: 'sawtooth', freq: 240, endFreq: 55, duration: 0.3, volume: 0.14 });
    },
    playSpecial() {
      playNoise({ duration: 0.65, volume: 0.2, filterFreq: 2400, endFilterFreq: 260 });
      playTone({ type: 'sawtooth', freq: 220, endFreq: 1180, duration: 0.24, volume: 0.12 });
      playTone({ type: 'square', freq: 880, endFreq: 160, duration: 0.5, volume: 0.11, delay: 0.12 });
    },
    playBossWarning() {
      for (let i = 0; i < 3; i++) {
        playTone({ type: 'sawtooth', freq: 310, endFreq: 440, duration: 0.22, volume: 0.11, delay: i * 0.32 });
        playTone({ type: 'square', freq: 220, endFreq: 190, duration: 0.2, volume: 0.08, delay: i * 0.32 + 0.12 });
      }
    },
    playStageClear() {
      [440, 554, 659, 880, 1108].forEach((f, i) => {
        playTone({ type: 'triangle', freq: f, endFreq: f, duration: 0.16, volume: 0.1, delay: i * 0.08 });
      });
    }
  };
}
