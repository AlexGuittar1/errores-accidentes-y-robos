/**
 * audio-engine.js
 * Motor nativo en Web Audio API con limitador seguro, envolventes suaves
 * (fade-in / fade-out sin clics), silencio global (M) y apagado automático
 * al cambiar de diapositiva.
 */

export class SoundLabEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.limiter = null;
    this.muted = false;
    this.safeVolume = 0.42;

    // Estado activo de experimentos
    this.activeIntervalMode = null;
    this.intervalNodes = null;
    this.intervalAutoStopTimer = null;

    this.wundtPlaying = false;
    this.wundtTimers = [];
    this.wundtActiveNodes = [];

    this.groovePlaying = false;
    this.subBassEnabled = false;
    this.grooveTimer = null;
    this.grooveStep = 0;
    this.grooveNextNoteTime = 0;
    this.lastBeatPulse = 0;

    this.onStateChange = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.setValueAtTime(-12, this.ctx.currentTime);
      this.limiter.knee.setValueAtTime(10, this.ctx.currentTime);
      this.limiter.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.limiter.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.limiter.release.setValueAtTime(0.15, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(
        this.muted ? 0.0001 : this.safeVolume,
        this.ctx.currentTime
      );

      this.masterGain.connect(this.limiter);
      this.limiter.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  notify() {
    if (typeof this.onStateChange === 'function') {
      this.onStateChange({
        muted: this.muted,
        activeIntervalMode: this.activeIntervalMode,
        wundtPlaying: this.wundtPlaying,
        groovePlaying: this.groovePlaying,
        subBassEnabled: this.subBassEnabled,
      });
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(
        this.muted ? 0.0001 : this.safeVolume,
        now + 0.035
      );
    }
    this.notify();
    return this.muted;
  }

  stopAll() {
    this.stopInterval();
    this.stopWundtSequence();
    this.stopGroove();
  }

  /* ========================================================================
     EXPERIMENTO 1 (Diapositiva 02): Consonancia vs. Disonancia (Base 220 Hz)
     ======================================================================== */
  getIntervalFrequencies(mode) {
    const base = 220; // La3
    switch (mode) {
      case 'octave':
        return { f1: base, f2: 440, ratioLabel: '2 : 1', hzLabel: '220 Hz + 440 Hz' };
      case 'fifth':
        return { f1: base, f2: 330, ratioLabel: '3 : 2', hzLabel: '220 Hz + 330 Hz' };
      case 'dissonant':
        // Segunda menor (16:15 -> ~234.67 Hz) genera batimiento físico claro (~14.7 Hz) en banda crítica
        return { f1: base, f2: 234.67, ratioLabel: '16 : 15', hzLabel: '220 Hz + 234.7 Hz (batimiento)' };
      default:
        return { f1: base, f2: 440, ratioLabel: '2 : 1', hzLabel: '220 Hz + 440 Hz' };
    }
  }

  playInterval(mode) {
    if (this.activeIntervalMode === mode) {
      this.stopInterval();
      return;
    }

    this.stopAll();
    this.ensureContext();

    const { f1, f2 } = this.getIntervalFrequencies(mode);
    const now = this.ctx.currentTime;

    const envGain = this.ctx.createGain();
    envGain.gain.setValueAtTime(0.0001, now);
    envGain.gain.linearRampToValueAtTime(0.46, now + 0.045);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1350, now);

    const createWarmVoice = (freq) => {
      const oscMain = this.ctx.createOscillator();
      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(freq, now);

      const oscWarm = this.ctx.createOscillator();
      oscWarm.type = 'triangle';
      oscWarm.frequency.setValueAtTime(freq, now);

      const gMain = this.ctx.createGain();
      gMain.gain.setValueAtTime(0.42, now);

      const gWarm = this.ctx.createGain();
      gWarm.gain.setValueAtTime(0.11, now);

      oscMain.connect(gMain);
      oscWarm.connect(gWarm);
      gMain.connect(filter);
      gWarm.connect(filter);

      oscMain.start(now);
      oscWarm.start(now);
      return [oscMain, oscWarm];
    };

    const voices = [...createWarmVoice(f1), ...createWarmVoice(f2)];
    filter.connect(envGain);
    envGain.connect(this.masterGain);

    this.activeIntervalMode = mode;
    this.intervalNodes = { voices, envGain };

    // Auto-stop suave tras 3.4 s para no fatigar el oído durante la charla
    this.intervalAutoStopTimer = setTimeout(() => {
      this.stopInterval();
    }, 3400);

    this.notify();
  }

  stopInterval() {
    clearTimeout(this.intervalAutoStopTimer);
    this.intervalAutoStopTimer = null;

    if (this.intervalNodes && this.ctx) {
      const { voices, envGain } = this.intervalNodes;
      const now = this.ctx.currentTime;
      try {
        envGain.gain.cancelScheduledValues(now);
        envGain.gain.setValueAtTime(Math.max(envGain.gain.value, 0.0001), now);
        envGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
        voices.forEach((osc) => osc.stop(now + 0.065));
      } catch {
        // Nodo ya detenido
      }
    }

    this.intervalNodes = null;
    if (this.activeIntervalMode !== null) {
      this.activeIntervalMode = null;
      this.notify();
    }
  }

  /* ========================================================================
     EXPERIMENTO 2 (Diapositiva 03): Curva de Wundt (Predicción vs. Sorpresa)
     ======================================================================== */
  playPluckNote(freq, startTime, duration = 0.22, level = 0.36) {
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq * 0.5, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, startTime);
    filter.frequency.exponentialRampToValueAtTime(520, startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(level, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.22, startTime);

    osc.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    sub.start(startTime);
    osc.stop(startTime + duration + 0.02);
    sub.stop(startTime + duration + 0.02);

    this.wundtActiveNodes.push({ osc, sub, gain });
  }

  playWundtSequence(sliderValue, onNoteStep) {
    if (this.wundtPlaying) {
      this.stopWundtSequence();
      return;
    }

    this.stopAll();
    this.ensureContext();
    this.wundtPlaying = true;
    this.notify();

    const val = Number(sliderValue);
    const baseTime = this.ctx.currentTime + 0.04;
    let events = [];

    if (val < 34) {
      // Zona 1: Muy predecible (monótono, pulso plano idéntico)
      for (let i = 0; i < 8; i++) {
        events.push({ freq: 330, offset: i * 0.27, dur: 0.2, level: 0.32 });
      }
    } else if (val <= 67) {
      // Zona 2: Punto dulce (patrón reconocible + síncopa + giro melódico placentero)
      const motif = [
        { freq: 330.0, offset: 0.0, dur: 0.22, level: 0.38 },   // E4
        { freq: 392.0, offset: 0.24, dur: 0.2, level: 0.34 },   // G4
        { freq: 440.0, offset: 0.48, dur: 0.24, level: 0.4 },   // A4
        { freq: 330.0, offset: 0.84, dur: 0.2, level: 0.32 },   // E4 (base familiar)
        { freq: 392.0, offset: 1.08, dur: 0.2, level: 0.35 },   // G4
        { freq: 523.25, offset: 1.32, dur: 0.26, level: 0.45 }, // C5 (sorpresa agradable)
        { freq: 493.88, offset: 1.62, dur: 0.22, level: 0.38 }, // B4
        { freq: 440.0, offset: 1.88, dur: 0.42, level: 0.44 },  // A4 (resolución)
      ];
      events = motif;
    } else {
      // Zona 3: Caos total (intervalos microtonales erráticos y tiempos impredecibles)
      const chaoticFreqs = [273, 619, 198, 743, 311, 887, 239, 559, 417];
      let cursor = 0;
      const intervals = [0.13, 0.34, 0.11, 0.29, 0.41, 0.14, 0.33, 0.17, 0.25];
      chaoticFreqs.forEach((f, idx) => {
        events.push({ freq: f, offset: cursor, dur: 0.15, level: 0.32 });
        cursor += intervals[idx];
      });
    }

    let maxEnd = 0;
    events.forEach((ev, idx) => {
      this.playPluckNote(ev.freq, baseTime + ev.offset, ev.dur, ev.level);
      maxEnd = Math.max(maxEnd, ev.offset + ev.dur);
      if (typeof onNoteStep === 'function') {
        const timer = setTimeout(() => {
          onNoteStep(idx, events.length);
        }, Math.round(ev.offset * 1000));
        this.wundtTimers.push(timer);
      }
    });

    const endTimer = setTimeout(() => {
      this.stopWundtSequence();
    }, Math.round((maxEnd + 0.12) * 1000));
    this.wundtTimers.push(endTimer);
  }

  stopWundtSequence() {
    this.wundtTimers.forEach((id) => clearTimeout(id));
    this.wundtTimers = [];

    if (this.ctx && this.wundtActiveNodes.length > 0) {
      const now = this.ctx.currentTime;
      this.wundtActiveNodes.forEach(({ osc, sub, gain }) => {
        try {
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
          osc.stop(now + 0.04);
          sub.stop(now + 0.04);
        } catch {
          // Ya finalizado
        }
      });
    }
    this.wundtActiveNodes = [];

    if (this.wundtPlaying) {
      this.wundtPlaying = false;
      this.notify();
    }
  }

  /* ========================================================================
     EXPERIMENTO 3 (Diapositiva 09): Pulso Motor (108 BPM) Sin vs. Con Sub-Bajo
     ======================================================================== */
  toggleGroove() {
    if (this.groovePlaying) {
      this.stopGroove();
    } else {
      this.startGroove();
    }
  }

  setSubBass(enabled) {
    this.subBassEnabled = Boolean(enabled);
    this.notify();
  }

  startGroove() {
    this.stopAll();
    this.ensureContext();
    this.groovePlaying = true;
    this.grooveStep = 0;
    this.grooveNextNoteTime = this.ctx.currentTime + 0.05;

    const bpm = 108;
    const sixteenthSec = 60 / bpm / 4;

    const scheduler = () => {
      if (!this.groovePlaying || !this.ctx) return;
      while (this.grooveNextNoteTime < this.ctx.currentTime + 0.12) {
        this.scheduleGrooveStep(this.grooveStep, this.grooveNextNoteTime);
        this.grooveNextNoteTime += sixteenthSec;
        this.grooveStep = (this.grooveStep + 1) % 16;
      }
      this.grooveTimer = setTimeout(scheduler, 25);
    };

    scheduler();
    this.notify();
  }

  scheduleGrooveStep(step, time) {
    // Pulso agudo / percusivo presente en ambos modos (>260 Hz)
    const isKickStep = step === 0 || step === 4 || step === 8 || step === 12;
    const isSyncopation = step === 3 || step === 6 || step === 11 || step === 14;
    const isHat = step % 2 === 0;

    if (isHat) {
      this.triggerHiClick(time, step % 4 === 0 ? 0.16 : 0.09);
    }

    if (isSyncopation) {
      this.triggerRimClave(time);
    }

    if (isKickStep) {
      // Sin sub-bajo: solo ataque medio-alto seco (320 Hz -> 190 Hz)
      this.triggerTopTransient(time);

      // Con sub-bajo activo: golpe sub-grave profundo (55–60 Hz) + cuerpo cálido
      if (this.subBassEnabled) {
        const subFreq = step === 8 ? 58 : 55;
        this.triggerSubBassHit(time, subFreq);
        this.lastBeatPulse = performance.now();
      }
    }
  }

  triggerHiClick(time, level) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(3400, time);

    filter.type = 'highpass';
    filter.frequency.setValueAtTime(2400, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.035);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.045);
  }

  triggerRimClave(time) {
    const osc = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(780, time);
    osc.frequency.exponentialRampToValueAtTime(490, time + 0.045);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(820, time);
    bp.Q.setValueAtTime(3.0, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.32, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.075);
  }

  triggerTopTransient(time) {
    const osc = this.ctx.createOscillator();
    const hp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, time);
    osc.frequency.exponentialRampToValueAtTime(195, time + 0.05);

    hp.type = 'highpass';
    hp.frequency.setValueAtTime(210, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.24, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);

    osc.connect(hp);
    hp.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + 0.08);
  }

  triggerSubBassHit(time, targetHz = 55) {
    const subOsc = this.ctx.createOscillator();
    const harmOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    const harmGain = this.ctx.createGain();

    // Fundamental sub-grave (55–60 Hz) con caída de pitch suave tipo bombo/sub
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(125, time);
    subOsc.frequency.exponentialRampToValueAtTime(targetHz, time + 0.048);

    // Segundo armónico sutil (110–116 Hz) para que también se perciba en bocinas pequeñas
    harmOsc.type = 'sine';
    harmOsc.frequency.setValueAtTime(targetHz * 2, time);

    subGain.gain.setValueAtTime(0.0001, time);
    subGain.gain.linearRampToValueAtTime(0.82, time + 0.01);
    subGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.42);

    harmGain.gain.setValueAtTime(0.0001, time);
    harmGain.gain.linearRampToValueAtTime(0.22, time + 0.012);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.28);

    subOsc.connect(subGain);
    harmOsc.connect(harmGain);
    subGain.connect(this.masterGain);
    harmGain.connect(this.masterGain);

    subOsc.start(time);
    harmOsc.start(time);
    subOsc.stop(time + 0.45);
    harmOsc.stop(time + 0.31);
  }

  stopGroove() {
    clearTimeout(this.grooveTimer);
    this.grooveTimer = null;
    if (this.groovePlaying) {
      this.groovePlaying = false;
      this.notify();
    }
  }
}
