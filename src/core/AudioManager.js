/**
 * Procedural Web Audio API engine & synthwave music generator.
 * Requires no external audio assets — works offline and respects autoplay policies.
 */
export class AudioManager {
  constructor(saveManager) {
    this.saveManager = saveManager;
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.unlocked = false;

    // Continuous engine & siren nodes
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineGain = null;
    this.engineFilter = null;

    this.nitroSource = null;
    this.nitroGain = null;
    this.nitroFilter = null;

    this.screechGain = null;
    this.sirenOsc = null;
    this.sirenGain = null;
    this.sirenPhase = 0;

    // Music sequencer
    this.musicTimer = null;
    this.musicStep = 0;
    this.musicActive = false;
    this.wantedIntensity = 1;
    this.isPaused = false;
  }

  unlock() {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyVolumes();
      this.setupContinuousLoops();
      this.startMusicLoop();
      this.unlocked = true;
    } catch {
      // Audio unavailable
    }
  }

  applyVolumes() {
    if (!this.masterGain) return;
    const s = this.saveManager.data.settings;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(s.muted ? 0 : s.masterVolume, now, 0.04);
    this.musicGain.gain.setTargetAtTime(s.musicVolume * 0.48, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(s.sfxVolume * 0.65, now, 0.04);
  }

  createNoiseBuffer(duration = 1.5) {
    const sampleRate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, sampleRate * duration, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setupContinuousLoops() {
    const noiseBuf = this.createNoiseBuffer(2.0);

    // Engine synth (dual sawtooth/triangle through lowpass)
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 260;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.value = 55;

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.value = 110;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.sfxGain);
    this.engineOsc1.start();
    this.engineOsc2.start();

    // Nitro jet roar
    this.nitroSource = this.ctx.createBufferSource();
    this.nitroSource.buffer = noiseBuf;
    this.nitroSource.loop = true;

    this.nitroFilter = this.ctx.createBiquadFilter();
    this.nitroFilter.type = 'bandpass';
    this.nitroFilter.frequency.value = 600;
    this.nitroFilter.Q.value = 1.1;

    this.nitroGain = this.ctx.createGain();
    this.nitroGain.gain.value = 0;

    this.nitroSource.connect(this.nitroFilter);
    this.nitroFilter.connect(this.nitroGain);
    this.nitroGain.connect(this.sfxGain);
    this.nitroSource.start();

    // Tire screech
    const screechSrc = this.ctx.createBufferSource();
    screechSrc.buffer = noiseBuf;
    screechSrc.loop = true;
    const screechFilter = this.ctx.createBiquadFilter();
    screechFilter.type = 'bandpass';
    screechFilter.frequency.value = 1650;
    screechFilter.Q.value = 4.2;
    this.screechGain = this.ctx.createGain();
    this.screechGain.gain.value = 0;
    screechSrc.connect(screechFilter);
    screechFilter.connect(this.screechGain);
    this.screechGain.connect(this.sfxGain);
    screechSrc.start();

    // Police siren
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenOsc.frequency.value = 680;
    const sirenFilter = this.ctx.createBiquadFilter();
    sirenFilter.type = 'lowpass';
    sirenFilter.frequency.value = 1400;
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(sirenFilter);
    sirenFilter.connect(this.sirenGain);
    this.sirenGain.connect(this.sfxGain);
    this.sirenOsc.start();
  }

  updateContinuous({ active, speedRatio = 0, nitro = false, drifting = false, sirenLevel = 0, wanted = 1, dt = 0.016 }) {
    this.wantedIntensity = wanted;
    this.musicActive = active;
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (!active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      this.nitroGain.gain.setTargetAtTime(0, now, 0.08);
      this.screechGain.gain.setTargetAtTime(0, now, 0.08);
      this.sirenGain.gain.setTargetAtTime(0, now, 0.1);
      return;
    }

    const gearCycle = (speedRatio * 5.2) % 1;
    const baseFreq = 50 + speedRatio * 68 + gearCycle * 28 + (nitro ? 24 : 0);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 1.99, now, 0.04);
    this.engineFilter.frequency.setTargetAtTime(220 + speedRatio * 720 + (nitro ? 420 : 0), now, 0.05);
    this.engineGain.gain.setTargetAtTime(0.08 + speedRatio * 0.06, now, 0.06);

    this.nitroGain.gain.setTargetAtTime(nitro ? 0.16 : 0, now, 0.06);
    this.nitroFilter.frequency.setTargetAtTime(nitro ? 950 : 480, now, 0.06);

    this.screechGain.gain.setTargetAtTime(drifting ? 0.075 : 0, now, 0.04);

    if (sirenLevel > 0.02) {
      this.sirenPhase += dt * (2.6 + wanted * 0.25);
      const freq = 620 + Math.sin(this.sirenPhase * Math.PI) * 260;
      this.sirenOsc.frequency.setTargetAtTime(freq, now, 0.03);
      this.sirenGain.gain.setTargetAtTime(Math.min(0.065, sirenLevel * 0.06), now, 0.08);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.1);
    }
  }

  startMusicLoop() {
    if (this.musicTimer) return;
    const bassNotes = [55, 55, 55, 55, 43.65, 43.65, 49, 49]; // A1, F1, G1
    const arpNotes = [220, 261.63, 329.63, 392, 329.63, 261.63, 220, 196];
    const intervalMs = 138; // ~108 BPM 16th-note pulse feel

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      if (this.saveManager.data.settings.muted || this.saveManager.data.settings.musicVolume <= 0.01) return;

      const now = this.ctx.currentTime;
      const step = this.musicStep % 16;
      const bar = Math.floor(this.musicStep / 16) % bassNotes.length;
      const isPlaying = this.musicActive;

      // Kick on 0, 4, 8, 12
      if (isPlaying && step % 4 === 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(125, now);
        osc.frequency.exponentialRampToValueAtTime(36, now + 0.12);
        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.17);
      }

      // Snare on 4, 12 when racing
      if (isPlaying && (step === 4 || step === 12) && this.wantedIntensity >= 1) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.08);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.11);
      }

      // Driving synthwave bassline
      if (isPlaying ? step % 2 === 0 : step % 4 === 0) {
        const bassFreq = bassNotes[bar];
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(bassFreq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(isPlaying ? 460 + this.wantedIntensity * 90 : 220, now);
        filter.frequency.exponentialRampToValueAtTime(130, now + 0.14);
        gain.gain.setValueAtTime(isPlaying ? 0.18 : 0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.17);
      }

      // Shimmering cyberpunk arp
      if (step % 2 === 1 && (isPlaying || step % 4 === 1)) {
        const note = arpNotes[(step + bar) % arpNotes.length] * (this.wantedIntensity >= 4 ? 1.5 : 1);
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(note, now);
        gain.gain.setValueAtTime(isPlaying ? 0.032 : 0.018, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1400;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.13);
      }

      this.musicStep++;
    }, intervalMs);
  }

  playTone(freq, duration = 0.12, type = 'sine', vol = 0.2, freqEnd = null) {
    if (!this.unlocked || !this.ctx || this.saveManager.data.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.unlock();
    this.playTone(620, 0.055, 'triangle', 0.14, 880);
  }

  playHover() {
    if (!this.unlocked) return;
    this.playTone(440, 0.03, 'sine', 0.04, 520);
  }

  playPurchase() {
    this.unlock();
    this.playTone(523.25, 0.09, 'triangle', 0.18);
    setTimeout(() => this.playTone(659.25, 0.09, 'triangle', 0.18), 65);
    setTimeout(() => this.playTone(783.99, 0.16, 'triangle', 0.2), 130);
  }

  playCrash(intensity = 1) {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = 0.18 + intensity * 0.16;

    // Low impact punch
    this.playTone(110, dur, 'sawtooth', 0.28 * Math.min(1.2, intensity), 28);

    // Metallic noise crunch
    const buf = this.createNoiseBuffer(dur);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(200, now + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28 * Math.min(1.2, intensity), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  playNearMiss(combo = 1) {
    const pitch = Math.min(1400, 480 + combo * 90);
    this.playTone(pitch, 0.12, 'triangle', 0.16, pitch * 1.45);
    this.playTone(180, 0.09, 'sine', 0.09, 80);
  }

  playPickup(type = 'credit') {
    if (type === 'credit') {
      this.playTone(880, 0.08, 'sine', 0.14, 1320);
    } else if (type === 'nitro') {
      this.playTone(320, 0.18, 'sawtooth', 0.14, 960);
    } else if (type === 'repair') {
      this.playTone(440, 0.12, 'triangle', 0.18, 660);
      setTimeout(() => this.playTone(660, 0.16, 'triangle', 0.18, 880), 80);
    } else {
      this.playTone(540, 0.14, 'triangle', 0.2, 1080);
    }
  }

  playAbility(abilityId) {
    if (abilityId === 'emp') {
      this.playTone(420, 0.48, 'sawtooth', 0.25, 42);
      this.playTone(1240, 0.25, 'square', 0.09, 180);
    } else if (abilityId === 'phase') {
      this.playTone(280, 0.36, 'sine', 0.2, 920);
    } else {
      this.playTone(220, 0.4, 'sawtooth', 0.2, 1100);
    }
  }

  playDroneAlert() {
    this.playTone(1180, 0.09, 'square', 0.08, 760);
    setTimeout(() => this.playTone(1180, 0.09, 'square', 0.08, 760), 110);
  }

  playWantedUp() {
    this.playTone(260, 0.18, 'sawtooth', 0.16, 440);
    setTimeout(() => this.playTone(340, 0.26, 'sawtooth', 0.18, 620), 150);
  }

  playMissionComplete() {
    this.playTone(523.25, 0.12, 'triangle', 0.2);
    setTimeout(() => this.playTone(659.25, 0.12, 'triangle', 0.2), 90);
    setTimeout(() => this.playTone(783.99, 0.12, 'triangle', 0.2), 180);
    setTimeout(() => this.playTone(1046.5, 0.28, 'triangle', 0.22), 270);
  }

  playGameOver() {
    this.playTone(240, 0.32, 'sawtooth', 0.24, 90);
    setTimeout(() => this.playTone(140, 0.55, 'sawtooth', 0.26, 38), 220);
  }

  dispose() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
    }
  }
}
