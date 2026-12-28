// Beat-synced minimalist felt-piano cinema score + kinetic typography foley
// During the opening (0s -> 12s), every chord and melody is locked to each 2.0s word transition.
// At the Hero reveal (12s -> 14s), the resolution phrase seamlessly continues into the calm Hero music loop.

export type IntroAudioPhase = 'word1' | 'word2' | 'word3' | 'word4' | 'lead' | 'type' | 'zoom';

interface ChordBar {
  bass: number;
  chord: number[];
  melody: number[];
}

// Calm minimalist cinema progression (Amaj9 -> F#m9 -> Dmaj9 -> E6)
// Exact 4.0s bar duration on the Hero = 2x the 2.0s opening word pulse for seamless rhythmic continuity
const HERO_PROGRESSION: ChordBar[] = [
  { bass: 110.0, chord: [220.0, 277.18, 329.63, 493.88], melody: [659.25, 554.37, 493.88] }, // Amaj9
  { bass: 92.5, chord: [185.0, 220.0, 277.18, 415.3], melody: [554.37, 493.88, 440.0] }, // F#m9
  { bass: 146.83, chord: [220.0, 277.18, 369.99, 440.0], melody: [554.37, 659.25, 493.88] }, // Dmaj9
  { bass: 164.81, chord: [246.94, 329.63, 415.3, 493.88], melody: [659.25, 554.37, 440.0] }, // E6
];

// Gentle A-major pentatonic scale for the ", BEM-VINDO." character-by-character cascade
const TYPE_SCALE = [
  440.0, // A4
  493.88, // B4
  554.37, // C#5
  659.25, // E5
  739.99, // F#5
  880.0, // A5
];

class CinemaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isStarted = false;
  private isMuted = false;
  private hasPlayedFinale = false;
  private barIndex = 0;
  private heroLoopDelayTimer: number | null = null;
  private loopTimer: number | null = null;
  private listeners = new Set<() => void>();

  public subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  public getState() {
    return {
      isStarted: this.isStarted,
      isMuted: this.isMuted,
      isPlaying: this.isStarted && !this.isMuted,
    };
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Clean tone-shaping bus: cuts sub-rumble (<55Hz) and harsh fizz (>3.2kHz)
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 55;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3200;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);

      hp.connect(lp);
      lp.connect(master);
      master.connect(ctx.destination);
      this.masterGain = master;

      const musicGain = ctx.createGain();
      musicGain.gain.setValueAtTime(0.92, ctx.currentTime);
      musicGain.connect(hp);
      this.musicGain = musicGain;

      // Velvety 2.8s studio hall reverb
      this.reverbNode = this.createReverb(ctx, 2.8, 2.9);
      const reverbWet = ctx.createGain();
      reverbWet.gain.value = 0.48;
      this.reverbNode.connect(reverbWet);
      reverbWet.connect(hp);

      this.noiseBuffer = this.createPinkNoiseBuffer(ctx, 2.0);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private createReverb(ctx: AudioContext, durationSec: number, decay: number): ConvolverNode {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const channel = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lp = lp * 0.78 + white * 0.22;
        const env = Math.pow(1 - i / length, decay);
        channel[i] = lp * env;
      }
    }

    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }

    return buffer;
  }

  private clearLoops() {
    if (this.heroLoopDelayTimer !== null) {
      window.clearTimeout(this.heroLoopDelayTimer);
      this.heroLoopDelayTimer = null;
    }
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  public startExperience(withSound: boolean) {
    this.isMuted = !withSound;
    this.hasPlayedFinale = false;
    this.clearLoops();

    if (!withSound) {
      this.isStarted = true;
      this.emit();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      this.isStarted = true;
      this.emit();
      return;
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.78, now + 0.45);

    if (this.musicGain) {
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(0.92, now);
    }

    // Do NOT start an unsynced background loop yet — opening bars are strictly triggered by each HeroIntro word!
    this.isStarted = true;
    this.emit();
  }

  private scheduleHeroContinuation(delayMs: number) {
    this.clearLoops();
    this.barIndex = 0; // Resolves right onto Amaj9 right after zoom's Dmaj9 -> E6 bridge!
    this.heroLoopDelayTimer = window.setTimeout(() => {
      this.heroLoopDelayTimer = null;
      this.scheduleNextHeroBar();
      this.loopTimer = window.setInterval(() => {
        this.scheduleNextHeroBar();
      }, 4_000);
    }, delayMs);
  }

  private scheduleNextHeroBar() {
    if (this.isMuted || !this.ctx || !this.musicGain) return;
    const bar = HERO_PROGRESSION[this.barIndex % HERO_PROGRESSION.length];
    this.barIndex += 1;

    // Warm decaying bass note (clean breathing acoustic decay, zero hum)
    this.playFeltNote(bar.bass, 0.0, 3.4, 0.082, 1.4);

    // Gentle broken-chord felt piano arpeggio across the 4.0s bar
    bar.chord.forEach((freq, idx) => {
      this.playFeltNote(freq, 0.14 + idx * 0.25, 2.9, 0.046 - idx * 0.004, 2.15);
    });

    // Calm top melody notes answering across the bar
    this.playFeltNote(bar.melody[0], 1.45, 2.4, 0.04, 2.5);
    this.playFeltNote(bar.melody[1], 2.45, 2.2, 0.034, 2.3);
    this.playFeltNote(bar.melody[2], 3.25, 2.0, 0.03, 2.15);
  }

  public toggleMute() {
    if (!this.isStarted) {
      this.startExperience(true);
      return;
    }

    this.isMuted = !this.isMuted;

    if (!this.isMuted) {
      const ctx = this.ensureContext();
      if (ctx && this.masterGain) {
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.linearRampToValueAtTime(0.75, now + 0.5);
      }
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.4);
    }

    this.emit();
  }

  private playAirWhoosh(startHz: number, peakHz: number, durationSec: number, gainPeak: number) {
    if (this.isMuted || !this.ctx || !this.musicGain || !this.reverbNode || !this.noiseBuffer) {
      return;
    }
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(startHz, now);
    filter.frequency.exponentialRampToValueAtTime(peakHz, now + durationSec * 0.45);
    filter.frequency.exponentialRampToValueAtTime(Math.max(160, startHz * 0.75), now + durationSec);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + durationSec * 0.32);
    g.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.musicGain);
    g.connect(this.reverbNode);

    src.start(now);
    src.stop(now + durationSec + 0.05);
  }

  private playFeltNote(
    freq: number,
    delaySec: number,
    durationSec: number,
    gainPeak: number,
    brightness = 2.4,
  ) {
    if (this.isMuted || !this.ctx || !this.musicGain || !this.reverbNode) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delaySec;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, start);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.09;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(2600, freq * brightness), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(180, freq * 1.15), start + durationSec);

    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gainPeak, start + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(g);

    g.connect(this.musicGain);
    g.connect(this.reverbNode);

    osc.start(start);
    overtone.start(start);
    osc.stop(start + durationSec + 0.06);
    overtone.stop(start + durationSec + 0.06);
  }

  // Plays a tight 2.0s musical bar perfectly locked to each opening word's appearance
  private playSyncedWordBar(
    bass: number,
    chord: number[],
    leadNote: number,
    echoNote: number,
    whooshRange: [number, number],
  ) {
    this.playAirWhoosh(whooshRange[0], whooshRange[1], 0.85, 0.085);
    this.playFeltNote(bass, 0.0, 2.2, 0.09, 1.45);
    chord.forEach((freq, idx) => {
      this.playFeltNote(freq, 0.04 + idx * 0.14, 2.0, 0.048 - idx * 0.004, 2.2);
    });
    this.playFeltNote(leadNote, 0.06, 1.9, 0.072, 2.6);
    this.playFeltNote(echoNote, 1.0, 1.45, 0.044, 2.3);
  }

  public playIntroCue(phase: IntroAudioPhase) {
    if (this.isMuted || !this.ctx) return;

    switch (phase) {
      case 'word1': // 0.0s — MARKETING (Bar 1: Amaj9)
        this.playSyncedWordBar(
          110.0,
          [220.0, 277.18, 329.63],
          440.0, // A4
          659.25, // E5
          [300, 780],
        );
        break;

      case 'word2': // 2.0s — DESIGN (Bar 2: F#m9)
        this.playSyncedWordBar(
          92.5,
          [185.0, 220.0, 277.18],
          493.88, // B4
          554.37, // C#5
          [340, 920],
        );
        break;

      case 'word3': // 4.0s — ESTRATÉGIA (Bar 3: Dmaj9)
        this.playSyncedWordBar(
          146.83,
          [220.0, 277.18, 369.99],
          554.37, // C#5
          659.25, // E5
          [380, 1080],
        );
        break;

      case 'word4': // 6.0s — CRIAÇÃO (Bar 4: E6/9 peak)
        this.playSyncedWordBar(
          164.81,
          [246.94, 329.63, 415.3],
          659.25, // E5
          739.99, // F#5
          [420, 1260],
        );
        break;

      case 'lead': // 8.0s — Warm stone light + "OLÁ" (Luminous Amaj9 open bloom)
        this.playAirWhoosh(460, 1520, 1.1, 0.095);
        this.playFeltNote(110.0, 0.0, 2.5, 0.088, 1.5);
        this.playFeltNote(220.0, 0.05, 2.4, 0.055, 2.2);
        this.playFeltNote(329.63, 0.12, 2.4, 0.052, 2.4);
        this.playFeltNote(440.0, 0.18, 2.3, 0.068, 2.6);
        this.playFeltNote(659.25, 0.28, 2.2, 0.058, 2.7);
        this.playFeltNote(493.88, 1.05, 1.7, 0.044, 2.3);
        break;

      case 'type': // 10.0s — ", BEM-VINDO." (F#m9 warm hold + melodic notes synced to each of the 12 chars)
        this.playFeltNote(92.5, 0.0, 2.3, 0.082, 1.4);
        this.playFeltNote(185.0, 0.06, 2.2, 0.044, 2.0);
        this.playFeltNote(277.18, 0.12, 2.2, 0.042, 2.1);
        for (let i = 0; i < 12; i++) {
          const noteFreq = TYPE_SCALE[i % TYPE_SCALE.length];
          this.playFeltNote(noteFreq, 0.18 + i * 0.055, 0.65, 0.024, 2.5);
        }
        this.playFeltNote(554.37, 1.15, 1.6, 0.048, 2.3); // C#5 hold leading into zoom
        break;

      case 'zoom': // 12.0s — Letters float forward -> Dmaj9 (12.0s) -> E6 (13.0s) bridge -> seamless Hero loop at 14.0s!
        this.playAirWhoosh(440, 1340, 1.35, 0.095);
        // First half of transition (12.0s): Dmaj9 lifting smoothly
        this.playFeltNote(146.83, 0.0, 1.8, 0.082, 1.45);
        this.playFeltNote(220.0, 0.06, 1.8, 0.05, 2.1);
        this.playFeltNote(369.99, 0.14, 1.8, 0.048, 2.3);
        this.playFeltNote(554.37, 0.22, 1.7, 0.056, 2.5);
        // Second half of transition (13.0s): E6 resolving right as Hero settles
        this.playFeltNote(164.81, 1.0, 1.8, 0.078, 1.45);
        this.playFeltNote(246.94, 1.06, 1.8, 0.046, 2.1);
        this.playFeltNote(415.3, 1.14, 1.7, 0.044, 2.3);
        this.playFeltNote(493.88, 1.24, 1.6, 0.05, 2.4);

        if (this.musicGain) {
          const now = this.ctx.currentTime;
          this.musicGain.gain.cancelScheduledValues(now);
          this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
          this.musicGain.gain.linearRampToValueAtTime(0.7, now + 2.0);
        }

        // Seamless musical continuation onto main Hero right on the next beat (2.0s later -> Amaj9!)
        this.scheduleHeroContinuation(2_000);
        break;
    }
  }

  public playSceneTransition(isOpeningLaunch = false) {
    if (this.isMuted || !this.ctx) return;
    const now = this.ctx.currentTime;

    if (isOpeningLaunch && this.musicGain) {
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
      this.musicGain.gain.linearRampToValueAtTime(0.82, now + 1.2);
    }

    this.playAirWhoosh(320, isOpeningLaunch ? 1000 : 780, 1.05, isOpeningLaunch ? 0.09 : 0.06);
    this.playFeltNote(isOpeningLaunch ? 440.0 : 329.63, 0.08, 1.9, 0.052);
  }

  /** Soft poised cue when the interactive CENA FINAL curtain closes and awaits user interaction */
  public playFinaleGateEnter() {
    if (this.isMuted || !this.ctx) return;
    this.playAirWhoosh(240, 560, 1.25, 0.055);
    this.playFeltNote(220.0, 0.08, 2.2, 0.044, 1.8); // A3 warm anticipation
    this.playFeltNote(329.63, 0.24, 2.1, 0.036, 2.0); // E4 open fifth
  }

  /** Delicate tactile felt-piano chime as the visitor drags or holds open the final curtain */
  public playCurtainProgressNote(step: number) {
    if (this.isMuted || !this.ctx) return;
    const notes = [440.0, 554.37, 659.25]; // A4 -> C#5 -> E5
    const freq = notes[Math.max(0, Math.min(notes.length - 1, step))];
    this.playFeltNote(freq, 0.0, 1.25, 0.028, 2.4);
  }

  /**
   * Cinema closing cadence for the final page (Contato):
   * Stops the looping progression and resolves Dmaj9 -> E6 (ritardando) -> lush Amaj9 tonic bloom
   * with a final high A5 bell note that lingers in the hall reverb and dissolves gently into silence.
   */
  public playEndingFinale() {
    if (this.hasPlayedFinale) return;
    this.hasPlayedFinale = true;
    this.clearLoops();

    if (this.isMuted || !this.ctx || !this.musicGain) return;

    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(Math.max(0.1, this.musicGain.gain.value), now);
    this.musicGain.gain.linearRampToValueAtTime(0.84, now + 0.6);

    // Gentle closing breath
    this.playAirWhoosh(280, 660, 1.5, 0.055);

    // Phrase 1 (0.0s -> 1.45s): Warm Dmaj9 pre-cadence
    this.playFeltNote(146.83, 0.0, 2.3, 0.082, 1.4); // D3
    this.playFeltNote(220.0, 0.08, 2.2, 0.048, 2.0); // A3
    this.playFeltNote(277.18, 0.22, 2.1, 0.044, 2.1); // C#4
    this.playFeltNote(369.99, 0.38, 2.0, 0.042, 2.2); // F#4
    this.playFeltNote(739.99, 0.16, 1.7, 0.044, 2.5); // F#5
    this.playFeltNote(659.25, 0.85, 1.6, 0.04, 2.35); // E5

    // Phrase 2 (1.5s -> 3.0s): E6 ritardando — tender pull home
    this.playFeltNote(164.81, 1.5, 2.3, 0.08, 1.38); // E3
    this.playFeltNote(246.94, 1.62, 2.2, 0.046, 2.0); // B3
    this.playFeltNote(329.63, 1.78, 2.1, 0.044, 2.1); // E4
    this.playFeltNote(415.3, 1.94, 2.0, 0.04, 2.15); // G#4
    this.playFeltNote(554.37, 1.9, 1.6, 0.044, 2.4); // C#5
    this.playFeltNote(493.88, 2.48, 1.55, 0.04, 2.25); // B4

    // Phrase 3 (3.1s -> 8.6s): Final Amaj9 resolution chord blooming softly into silence
    this.playFeltNote(110.0, 3.1, 5.4, 0.092, 1.32); // A2 grounded bass
    this.playFeltNote(220.0, 3.24, 5.2, 0.052, 1.95); // A3
    this.playFeltNote(329.63, 3.48, 5.0, 0.048, 2.1); // E4
    this.playFeltNote(493.88, 3.74, 4.8, 0.044, 2.2); // B4
    this.playFeltNote(554.37, 4.02, 4.6, 0.048, 2.35); // C#5
    this.playFeltNote(880.0, 4.42, 4.4, 0.04, 2.65); // High A5 crystalline closing chime
  }

  /**
   * Smoothly resumes the calm background progression when rewatching the story
   * or navigating back away from the final Contact page.
   */
  public resumeScore() {
    if (!this.hasPlayedFinale) return;
    this.hasPlayedFinale = false;

    if (!this.isStarted || this.isMuted || !this.ctx) return;

    if (this.musicGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setValueAtTime(Math.max(0.05, this.musicGain.gain.value), now);
      this.musicGain.gain.linearRampToValueAtTime(0.76, now + 1.0);
    }

    this.scheduleHeroContinuation(600);
  }
}

export const cinemaAudio = new CinemaAudioEngine();
