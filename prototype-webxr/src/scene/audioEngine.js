/**
 * Lightweight procedural Web Audio soundscape (0 external audio files).
 * - Subtle 50Hz/100Hz transformer hum modulated by load & substation view
 * - Crisp switch click on parameter changes
 * - Gentle two-tone alert when grid enters critical state
 * Automatically muted during GDPR Privacy Pause or when user toggles Sound Off.
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.paused = false;
    this.humGain = null;
    this.humOsc50 = null;
    this.humOsc100 = null;
    this.lastCritical = false;
  }

  _ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    this.ctx = new AudioCtx();

    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = 0.0;
    this.humGain.connect(this.ctx.destination);

    this.humOsc50 = this.ctx.createOscillator();
    this.humOsc50.type = 'sawtooth';
    this.humOsc50.frequency.value = 50;

    this.humOsc100 = this.ctx.createOscillator();
    this.humOsc100.type = 'sine';
    this.humOsc100.frequency.value = 100;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 190;

    this.humOsc50.connect(filter);
    this.humOsc100.connect(filter);
    filter.connect(this.humGain);

    this.humOsc50.start();
    this.humOsc100.start();
    return true;
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    if (this.enabled && this._ensureContext() && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if ((!this.enabled || this.paused) && this.humGain && this.ctx) {
      this.humGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.08);
    }
  }

  setPaused(flag) {
    this.paused = Boolean(flag);
    if (this.paused && this.humGain && this.ctx) {
      this.humGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.05);
    }
  }

  updateGrid(sim, view = 'overview') {
    if (!this.enabled || this.paused || !this.ctx || !this.humGain || !sim?.snapshot) return;
    const trLoad = (sim.snapshot.trafo?.load_pct || 0) / 100;
    const nearFactor = view === 'trafo' ? 1.0 : view === 'street' ? 0.35 : 0.14;
    const targetGain = Math.min(0.08, (0.012 + trLoad * 0.05) * nearFactor);
    this.humGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.25);

    const hasCritical = (sim.snapshot.alerts || []).some((a) => a.level === 'critical');
    if (hasCritical && !this.lastCritical) {
      this.playAlert();
    }
    this.lastCritical = hasCritical;
  }

  playClick() {
    if (!this.enabled || this.paused || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playAlert() {
    if (!this.enabled || this.paused || !this.ctx) return;
    const now = this.ctx.currentTime;
    [587.33, 440.0].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      g.gain.setValueAtTime(0.07, now + i * 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.13);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.14);
    });
  }
}
