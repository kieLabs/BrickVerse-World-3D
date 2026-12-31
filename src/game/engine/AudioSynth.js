/**
 * 100% Procedural Web Audio API Sound Effects & Optional Synth Music
 * Zero external MP3/WAV dependencies — Instant Load, Zero Copyright Risk
 */
export class AudioSynth {
  constructor() {
    this.ctx = null;
    this.soundEnabled = true;
    this.musicEnabled = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.unlocked = false;
  }

  /**
   * Safely initializes or resumes the AudioContext after a user gesture.
   */
  unlock() {
    if (typeof window === 'undefined') return;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      this.unlocked = true;
      if (this.musicEnabled && !this.bgmTimer) {
        this._startBgmLoop();
      }
    } catch {
      // Ignore browser autoplay restrictions until next gesture
    }
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = Boolean(enabled);
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = Boolean(enabled);
    if (this.musicEnabled) {
      this.unlock();
      this._startBgmLoop();
    } else {
      this._stopBgmLoop();
    }
  }

  _playTone({
    freq = 440,
    endFreq = null,
    duration = 0.14,
    type = 'triangle',
    volume = 0.14,
    delay = 0,
  }) {
    if (!this.soundEnabled) return;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump() {
    this._playTone({ freq: 260, endFreq: 560, duration: 0.13, type: 'triangle', volume: 0.14 });
  }

  playBounce() {
    this._playTone({ freq: 210, endFreq: 840, duration: 0.24, type: 'sine', volume: 0.18 });
    this._playTone({ freq: 420, endFreq: 1040, duration: 0.2, type: 'triangle', volume: 0.1, delay: 0.05 });
  }

  playBoost() {
    this._playTone({ freq: 340, endFreq: 980, duration: 0.22, type: 'sawtooth', volume: 0.08 });
  }

  playCoin() {
    this._playTone({ freq: 880, duration: 0.09, type: 'sine', volume: 0.14 });
    this._playTone({ freq: 1318.5, duration: 0.18, type: 'triangle', volume: 0.14, delay: 0.065 });
  }

  playCheckpoint() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._playTone({ freq: n, duration: 0.18, type: 'triangle', volume: 0.15, delay: idx * 0.075 });
    });
  }

  playFail() {
    this._playTone({ freq: 240, endFreq: 95, duration: 0.26, type: 'sawtooth', volume: 0.13 });
    this._playTone({ freq: 165, endFreq: 70, duration: 0.22, type: 'square', volume: 0.08, delay: 0.08 });
  }

  playPlace() {
    this._playTone({ freq: 210, endFreq: 310, duration: 0.08, type: 'triangle', volume: 0.14 });
  }

  playDelete() {
    this._playTone({ freq: 280, endFreq: 120, duration: 0.09, type: 'square', volume: 0.09 });
  }

  playClick() {
    this._playTone({ freq: 620, endFreq: 760, duration: 0.055, type: 'sine', volume: 0.09 });
  }

  playEmote() {
    this._playTone({ freq: 523.25, duration: 0.09, type: 'sine', volume: 0.12 });
    this._playTone({ freq: 698.46, duration: 0.12, type: 'sine', volume: 0.12, delay: 0.08 });
  }

  playPortal() {
    this._playTone({ freq: 330, endFreq: 880, duration: 0.3, type: 'sine', volume: 0.14 });
    this._playTone({ freq: 495, endFreq: 1175, duration: 0.3, type: 'triangle', volume: 0.09, delay: 0.06 });
  }

  playVictory() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
    fanfare.forEach((n, idx) => {
      this._playTone({
        freq: n,
        duration: idx === fanfare.length - 1 ? 0.48 : 0.15,
        type: 'triangle',
        volume: 0.16,
        delay: idx * 0.1,
      });
    });
  }

  /**
   * Light upbeat original synth-adventure BGM loop
   */
  _startBgmLoop() {
    if (this.bgmTimer || !this.musicEnabled) return;

    const melody = [
      523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 0,
      493.88, 0, 587.33, 659.25, 523.25, 0, 392.0, 0,
      440.0, 0, 523.25, 659.25, 783.99, 0, 659.25, 0,
      587.33, 659.25, 587.33, 493.88, 523.25, 0, 0, 0,
    ];
    const bass = [
      130.81, 0, 130.81, 0, 146.83, 0, 146.83, 0,
      123.47, 0, 123.47, 0, 130.81, 0, 98.0, 0,
      110.0, 0, 110.0, 0, 130.81, 0, 130.81, 0,
      146.83, 0, 196.0, 0, 130.81, 0, 0, 0,
    ];

    this.bgmTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.bgmStep % melody.length;
      const leadNote = melody[idx];
      const bassNote = bass[idx];

      if (leadNote > 0) {
        this._playBgmTone(leadNote, 0.16, 'triangle', 0.042);
      }
      if (bassNote > 0) {
        this._playBgmTone(bassNote, 0.2, 'sine', 0.055);
      }
      this.bgmStep += 1;
    }, 185);
  }

  _playBgmTone(freq, duration, type, volume) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _stopBgmLoop() {
    if (this.bgmTimer) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  dispose() {
    this._stopBgmLoop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
