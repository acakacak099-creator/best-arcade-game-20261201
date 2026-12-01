// Synthesised sound for NOVA DRIFT: every blip is an oscillator, no audio
// files are loaded, so the game stays offline and self-contained.
export function createAudio() {
  return {
    context: null,
    muted: false,
    // Created lazily on the first sound, so a headless run never needs audio.
    ensure() {
      if (this.context || this.muted) return false;
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return false;
        this.context = new Ctor();
        return true;
      } catch {
        return false;
      }
    },
    // One short tone: frequency in Hz, length in seconds, wave shape, volume.
    tone(freq, seconds, type, volume) {
      if (!this.ensure()) return;
      try {
        if (this.context.state === 'suspended') void this.context.resume();
        const t0 = this.context.currentTime;
        const osc = this.context.createOscillator();
        const gain = this.context.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(volume, t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
        osc.connect(gain).connect(this.context.destination);
        osc.start(t0);
        osc.stop(t0 + seconds);
      } catch {
        // Sound is garnish: a failure here must never break the game.
      }
    },
    // A collect blip that climbs in pitch as the combo climbs.
    collect(combo) {
      this.tone(520 + combo * 90, 0.09, 'square', 0.05);
    },
    // A near-miss tick: short, bright, unmistakable.
    graze() {
      this.tone(1180, 0.05, 'triangle', 0.06);
    },
    // A hit: a low thud that says "that one hurt".
    death() {
      this.tone(110, 0.35, 'sawtooth', 0.09);
      this.tone(55, 0.4, 'sine', 0.1);
    },
    // A wave clear: three rising notes.
    waveClear() {
      [523, 659, 784].forEach((freq, i) => {
        window.setTimeout(() => this.tone(freq, 0.14, 'triangle', 0.06), i * 70);
      });
    },
    click() {
      this.tone(880, 0.04, 'sine', 0.04);
    },
  };
}
