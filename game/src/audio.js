// audio.js — synthesized sound, no audio files: a thrust hum, a scan ping, a
// discovery chime, and the flare/pirate alarm. Everything is guarded, starts
// only after a first gesture, and M mutes it.

export function createAudio() {
  const api = {
    ctx: null,
    master: null,
    muted: false,
    thrustNodes: null,
    ensure() {
      if (this.ctx) return true;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
        return true;
      } catch {
        return false;
      }
    },
    resume() {
      if (this.ensure() && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },
    setMuted(m) {
      this.muted = m;
      if (this.master) this.master.gain.value = m ? 0 : 0.5;
      if (m) this.thrust(false);
    },
    blip(freq, dur, type, vol, when) {
      if (!this.ensure() || this.muted) return;
      try {
        const t0 = this.ctx.currentTime + (when || 0);
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = type || 'sine';
        o.frequency.value = freq;
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g);
        g.connect(this.master);
        o.start(t0);
        o.stop(t0 + dur + 0.05);
      } catch { /* sound is decoration, never fatal */ }
    },
    ping() { this.blip(880, 0.25, 'sine', 0.16); this.blip(1320, 0.3, 'sine', 0.1, 0.07); },
    chime() { this.blip(523, 0.4, 'triangle', 0.22); this.blip(784, 0.5, 'triangle', 0.18, 0.09); this.blip(1046, 0.6, 'triangle', 0.12, 0.18); },
    alarm() { this.blip(220, 0.22, 'square', 0.12); this.blip(180, 0.22, 'square', 0.12, 0.24); },
    thrust(on) {
      if (!this.ensure() || this.muted) { on = false; }
      try {
        if (on && !this.thrustNodes) {
          const o = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          o.type = 'sawtooth';
          o.frequency.value = 62;
          g.gain.value = 0.0;
          g.gain.linearRampToValueAtTime(0.05, this.ctx.currentTime + 0.15);
          o.connect(g);
          g.connect(this.master);
          o.start();
          this.thrustNodes = { o, g };
        } else if (!on && this.thrustNodes) {
          const { o, g } = this.thrustNodes;
          g.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.12);
          o.stop(this.ctx.currentTime + 0.2);
          this.thrustNodes = null;
        }
      } catch { /* sound is decoration, never fatal */ }
    },
  };
  return api;
}
