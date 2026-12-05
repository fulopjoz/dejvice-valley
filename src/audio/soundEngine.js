// Dejvická Valley — Cozy Procedural Web Audio Synthesizer & Tram Bell
// 100% self-contained Web Audio API (zero external audio file dependencies).
// Features:
// - Warm Stardew-inspired acoustic folk-marimba / harp daytime BGM, sunset golden Rhodes,
//   and dreamy nocturnal music-box lullaby (smoothly crossfaded by time of day)
// - CTU Dejvice tram bell (the hourly carillon analog) — bronze bell partials, Prague tram warmth
// - NTK study-hall hum ambience, Prague morning fog & night cricket ambiance
// - Metro & tram chime, footsteps & dialogue blips
// - Automatic BGM sidechain ducking and bulletproof autoplay/headless safety

// Authentic bronze carillon bell partials: [freqRatio, relGain, decaySec]
// Includes the minor-third Tierce (1.189) & subtle Nominal beating doublet (2.004)
const CHIME_PARTIALS = [
  [0.500, 0.38, 3.8], // Hum
  [1.000, 0.92, 3.2], // Prime
  [1.189, 0.52, 2.5], // Minor-third Tierce (authentic bronze bell warmth)
  [1.498, 0.32, 2.0], // Quint
  [2.000, 0.68, 1.7], // Nominal
  [2.004, 0.26, 1.6], // Subtle bronze shimmer doublet
  [2.996, 0.18, 1.0], // Superquint
];

const HOUR_BELL_PARTIALS = [
  [0.500, 0.55, 5.2], // Deep resonant Great Tram Bell Hum
  [1.000, 1.00, 4.4], // Prime
  [1.189, 0.58, 3.5], // Tierce
  [1.498, 0.36, 2.8], // Quint
  [2.000, 0.74, 2.4], // Nominal
  [2.003, 0.32, 2.2], // Warm beating doublet
  [2.996, 0.22, 1.4], // Superquint
];

// Tram bell quarters notes (E major)
const BELL_NOTE = {
  E3: 164.81,
  B3: 246.94,
  E4: 329.63,
  Fs4: 369.99,
  Gs4: 415.30,
};

// Recognizable 2-quarter tram signature phrase (compact & iconic for gameplay)
const CAMPANILE_PHRASE = [
  [BELL_NOTE.Gs4, 0.00, 0.78],
  [BELL_NOTE.Fs4, 0.46, 0.74],
  [BELL_NOTE.E4,  0.92, 0.76],
  [BELL_NOTE.B3,  1.38, 0.86],
  [BELL_NOTE.E4,  2.24, 0.78],
  [BELL_NOTE.Gs4, 2.70, 0.82],
  [BELL_NOTE.Fs4, 3.16, 0.76],
  [BELL_NOTE.B3,  3.62, 0.88],
];

// MIDI note -> frequency helper
function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Cozy Stardew-inspired daytime folk progression in F Major / Lydian (8th-note steps, 16 steps/bar, 4 bars = 64 steps)
// Warm marimba/harp bass + sunlit pastoral melody
const DAY_BASS_SEQ = [
  // Bar 1: Fmaj7
  53, null, 60, null, 65, null, 60, null, 53, null, 60, null, 64, null, 60, null,
  // Bar 2: G6 / C
  55, null, 62, null, 67, null, 62, null, 55, null, 62, null, 64, null, 62, null,
  // Bar 3: Dm7 -> Am7
  50, null, 57, null, 62, null, 57, null, 57, null, 64, null, 67, null, 64, null,
  // Bar 4: Bbmaj7 -> C9sus4
  58, null, 62, null, 65, null, 62, null, 48, null, 55, null, 60, null, 62, null,
];

const DAY_MELODY_SEQ = [
  // Bar 1: bright buoyant opening phrase
  72, null, 74, null, 76, null, 77, null, 76, null, 72, null, 69, null, null, null,
  // Bar 2: playful skip over G6
  71, null, 74, null, 79, null, 76, null, 74, null, null, null, 72, null, null, null,
  // Bar 3: nostalgic golden California breeze
  74, null, 72, null, 69, null, 65, null, 69, null, 72, null, 76, null, null, null,
  // Bar 4: cozy resolve
  74, null, 72, null, 69, null, 67, null, 69, null, null, null, null, null, null, null,
];

// Golden Hour warm acoustic Rhodes & harp progression in D Major (32 steps = 4 slow bars)
const GOLDEN_CHORDS = [
  [50, 57, 61, 66], // Dmaj7
  [47, 54, 57, 62], // Bm7
  [43, 50, 54, 59], // Gmaj7
  [45, 52, 57, 61], // A6/9
];

const GOLDEN_MELODY = [
  78, null, 76, null, 73, null, 74, null,
  74, null, 71, null, 69, null, null, null,
  71, null, 74, null, 78, null, 76, null,
  73, null, 71, null, 69, null, null, null,
];

// Nighttime gentle Strawberry Creek music-box / nocturne in D Major (32 slow steps)
const NIGHT_CHORDS = [
  [50, 57, 62, 66], // Dadd9
  [43, 50, 59, 62], // Gmaj7
  [47, 54, 62, 66], // Bm7
  [45, 52, 59, 61], // Aadd9
];

const NIGHT_MELODY = [
  78, null, null, 81, null, null, 74, null,
  76, null, null, 74, null, null, 71, null,
  74, null, null, 78, null, null, 73, null,
  71, null, null, 69, null, null, null, null,
];

function normalizePhase(phase) {
  const p = String(phase || 'day').toLowerCase();
  if (p === 'night' || p === 'midnight' || p === 'late') return 'night';
  if (p === 'golden' || p === 'sunset' || p === 'dusk' || p === 'evening' || p === 'twilight') return 'golden';
  return 'day';
}

function normalizeWeather(weather) {
  const w = String(weather || 'sunny').toLowerCase();
  if (w === 'drizzle' || w === 'rain' || w === 'rainy') return 'drizzle';
  if (w === 'fog' || w === 'foggy' || w === 'karl') return 'fog';
  if (w === 'golden') return 'golden';
  return 'sunny';
}

export function createSoundEngine() {
  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let bgmFilter = null;
  let sfxGain = null;
  let ambientGain = null;
  let reverbSend = null;
  let strikeNoiseBuf = null;
  let pinkNoiseBuf = null;

  // Ambient continuous nodes
  let creekSource = null;
  let creekGain = null;
  let creekLfo = null;
  let rainSource = null;
  let rainGain = null;

  // State
  let muted = false;
  let unlocked = false;
  let currentPhase = 'day';
  let currentWeather = 'sunny';
  let creekLevel = 0;

  // BGM sequencer state
  let bgmTimerId = null;
  let bgmStep = 0;
  let nextNoteTime = 0;
  let bgmRestBars = 0;
  let bgmDuckUntil = 0;
  let lastFootstepTime = 0;
  let lastBlipTime = 0;
  let ambientAccentAccum = 0;

  function buildNoiseBuffers(audioCtx) {
    // 1. Short bronze clapper transient buffer
    const clickLen = Math.max(1, Math.floor(audioCtx.sampleRate * 0.045));
    strikeNoiseBuf = audioCtx.createBuffer(1, clickLen, audioCtx.sampleRate);
    const cd = strikeNoiseBuf.getChannelData(0);
    for (let i = 0; i < clickLen; i++) {
      cd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (clickLen * 0.22));
    }

    // 2. Looping 3-second warm pink noise buffer (for creek, drizzle, footsteps, stadium cheer)
    const len = Math.max(1, Math.floor(audioCtx.sampleRate * 3.0));
    pinkNoiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const pd = pinkNoiseBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
    }
  }

  function ensureGraph() {
    if (ctx) return ctx;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      ctx = new AudioCtx();

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0.0 : 0.78;
      masterGain.connect(ctx.destination);

      // Gentle master soft-limiter / compressor to prevent any clipping during rich chords
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.01;
      comp.release.value = 0.18;
      comp.connect(masterGain);

      // BGM bus with warm weather-sensitive lowpass filter
      bgmFilter = ctx.createBiquadFilter();
      bgmFilter.type = 'lowpass';
      bgmFilter.frequency.value = 4200;
      bgmFilter.Q.value = 0.5;
      bgmGain = ctx.createGain();
      bgmGain.gain.value = 0.22;
      bgmFilter.connect(bgmGain);
      bgmGain.connect(comp);

      // SFX bus
      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.72;
      sfxGain.connect(comp);

      // Ambient bus (creek, drizzle, nature)
      ambientGain = ctx.createGain();
      ambientGain.gain.value = 0.50;
      ambientGain.connect(comp);

      // Warm open-air stereo cross-feedback delay reverb (campus acoustic bloom)
      reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.28;
      const delayL = ctx.createDelay(1.0);
      const delayR = ctx.createDelay(1.0);
      delayL.delayTime.value = 0.19;
      delayR.delayTime.value = 0.29;
      const dampL = ctx.createBiquadFilter();
      dampL.type = 'lowpass';
      dampL.frequency.value = 2200;
      const dampR = ctx.createBiquadFilter();
      dampR.type = 'lowpass';
      dampR.frequency.value = 1900;
      const fbL = ctx.createGain();
      const fbR = ctx.createGain();
      fbL.gain.value = 0.30;
      fbR.gain.value = 0.28;

      reverbSend.connect(delayL);
      reverbSend.connect(delayR);
      delayL.connect(dampL);
      delayR.connect(dampR);
      dampL.connect(comp);
      dampR.connect(comp);
      dampL.connect(fbR);
      fbR.connect(delayR);
      dampR.connect(fbL);
      fbL.connect(delayL);

      buildNoiseBuffers(ctx);
      startAmbientLoops(ctx);

      return ctx;
    } catch {
      ctx = null;
      return null;
    }
  }

  function startAmbientLoops(audioCtx) {
    if (!pinkNoiseBuf || !ambientGain) return;
    try {
      // Strawberry Creek babbling water loop
      creekSource = audioCtx.createBufferSource();
      creekSource.buffer = pinkNoiseBuf;
      creekSource.loop = true;

      const creekBp = audioCtx.createBiquadFilter();
      creekBp.type = 'bandpass';
      creekBp.frequency.value = 720;
      creekBp.Q.value = 1.4;

      // Gentle water-flow modulation LFO
      creekLfo = audioCtx.createOscillator();
      creekLfo.type = 'sine';
      creekLfo.frequency.value = 0.42;
      const lfoDepth = audioCtx.createGain();
      lfoDepth.gain.value = 210;
      creekLfo.connect(lfoDepth);
      lfoDepth.connect(creekBp.frequency);

      creekGain = audioCtx.createGain();
      creekGain.gain.value = 0.0001;

      creekSource.connect(creekBp);
      creekBp.connect(creekGain);
      creekGain.connect(ambientGain);

      creekSource.start();
      creekLfo.start();

      // Gentle Bay Area drizzle loop
      rainSource = audioCtx.createBufferSource();
      rainSource.buffer = pinkNoiseBuf;
      rainSource.loop = true;

      const rainHp = audioCtx.createBiquadFilter();
      rainHp.type = 'highpass';
      rainHp.frequency.value = 1400;
      const rainLp = audioCtx.createBiquadFilter();
      rainLp.type = 'lowpass';
      rainLp.frequency.value = 5400;

      rainGain = audioCtx.createGain();
      rainGain.gain.value = 0.0001;

      rainSource.connect(rainHp);
      rainHp.connect(rainLp);
      rainLp.connect(rainGain);
      rainGain.connect(ambientGain);
      rainSource.start();
    } catch {
      // Ignore ambient loop failures in restricted headless environments
    }
  }

  function duckBgm(durationSec = 2.0, duckFactor = 0.25) {
    if (!ctx || !bgmGain) return;
    const now = ctx.currentTime;
    const base = muted ? 0 : 0.22;
    bgmDuckUntil = Math.max(bgmDuckUntil, now + durationSec);
    try {
      bgmGain.gain.cancelScheduledValues(now);
      bgmGain.gain.setTargetAtTime(base * duckFactor, now, 0.08);
      bgmGain.gain.setTargetAtTime(base, bgmDuckUntil, 0.45);
    } catch {
      // ignore
    }
  }

  // ---- Instrument Voices for Cozy BGM ----

  // Warm wooden folk marimba / kalimba pluck
  function playMarimbaVoice(time, freq, vel = 0.22, dur = 0.55) {
    if (!ctx || !bgmFilter) return;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 4.0, time); // wooden harmonic overtone

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, time);
    g1.gain.linearRampToValueAtTime(vel, time + 0.008);
    g1.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(vel * 0.14, time + 0.004);
    g2.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(bgmFilter);
    g2.connect(bgmFilter);
    if (reverbSend) g1.connect(reverbSend);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.03);
    osc2.stop(time + 0.1);
  }

  // Warm nylon harp / acoustic guitar pluck
  function playHarpVoice(time, freq, vel = 0.16, dur = 1.1) {
    if (!ctx || !bgmFilter) return;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(4800, freq * 6), time);
    lp.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.6), time + dur * 0.8);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vel, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(lp);
    lp.connect(g);
    g.connect(bgmFilter);
    if (reverbSend) g.connect(reverbSend);

    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  // Soft electric Rhodes / cozy evening pad chord
  function playRhodesChord(time, midiNotes, vel = 0.08, dur = 2.4) {
    if (!ctx || !bgmFilter) return;
    midiNotes.forEach((m, idx) => {
      const f = midiToHz(m);
      const t = time + idx * 0.035; // gentle strummed roll
      const osc = ctx.createOscillator();
      const tine = ctx.createOscillator();
      osc.type = 'sine';
      tine.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      tine.frequency.setValueAtTime(f * 2.0, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.linearRampToValueAtTime(vel * 0.2, t + 0.015);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);

      osc.connect(g);
      tine.connect(tg);
      g.connect(bgmFilter);
      tg.connect(bgmFilter);
      if (reverbSend) g.connect(reverbSend);

      osc.start(t);
      tine.start(t);
      osc.stop(t + dur + 0.05);
      tine.stop(t + 0.42);
    });
  }

  // Delicate music-box bell for starry Berkeley nights
  function playMusicBoxVoice(time, freq, vel = 0.13, dur = 1.65) {
    if (!ctx || !bgmFilter) return;
    const osc = ctx.createOscillator();
    const sh = ctx.createOscillator();
    osc.type = 'sine';
    sh.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    sh.frequency.setValueAtTime(freq * 3.005, time);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vel, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, time);
    sg.gain.linearRampToValueAtTime(vel * 0.18, time + 0.004);
    sg.gain.exponentialRampToValueAtTime(0.0001, time + 0.32);

    osc.connect(g);
    sh.connect(sg);
    g.connect(bgmFilter);
    sg.connect(bgmFilter);
    if (reverbSend) g.connect(reverbSend);

    osc.start(time);
    sh.start(time);
    osc.stop(time + dur + 0.04);
    sh.stop(time + 0.36);
  }

  function getStepDuration() {
    if (currentPhase === 'night') return 0.38;   // Slow peaceful nocturne
    if (currentPhase === 'golden') return 0.31;  // Warm unhurried sunset groove
    return 0.23;                                 // Cheerful Stardew campus stroll (~130 BPM 8ths)
  }

  function scheduleBgmStep(stepIndex, time) {
    if (bgmRestBars > 0) {
      if (stepIndex % 16 === 0) bgmRestBars--;
      return;
    }

    if (currentPhase === 'day') {
      const idx = stepIndex % 64;
      const bassMidi = DAY_BASS_SEQ[idx];
      const melMidi = DAY_MELODY_SEQ[idx];

      if (bassMidi !== null) {
        const vel = idx % 8 === 0 ? 0.15 : 0.105;
        playHarpVoice(time, midiToHz(bassMidi), vel, 0.72);
      }
      if (melMidi !== null) {
        const jitter = 0.92 + Math.random() * 0.16;
        playMarimbaVoice(time, midiToHz(melMidi), 0.16 * jitter, 0.56);
      }
      // Take a cozy 1-bar breathing space every 2 full loops so music feels organic like Stardew!
      if (idx === 63 && Math.random() < 0.45) {
        bgmRestBars = 1;
      }
    } else if (currentPhase === 'golden') {
      const idx = stepIndex % 32;
      if (idx % 8 === 0) {
        const chord = GOLDEN_CHORDS[Math.floor(idx / 8) % GOLDEN_CHORDS.length];
        playRhodesChord(time, chord, 0.085, 2.5);
      }
      const melMidi = GOLDEN_MELODY[idx];
      if (melMidi !== null) {
        playHarpVoice(time, midiToHz(melMidi), 0.13, 1.25);
      }
      if (idx === 31 && Math.random() < 0.5) bgmRestBars = 1;
    } else {
      // Nighttime Strawberry Creek Nocturne
      const idx = stepIndex % 32;
      if (idx % 8 === 0) {
        const chord = NIGHT_CHORDS[Math.floor(idx / 8) % NIGHT_CHORDS.length];
        playRhodesChord(time, chord, 0.065, 3.0);
      }
      const melMidi = NIGHT_MELODY[idx];
      if (melMidi !== null) {
        playMusicBoxVoice(time, midiToHz(melMidi), 0.11, 1.85);
      }
      if (idx === 31) bgmRestBars = 1; // Spacious quiet night rests
    }
  }

  function startBgmScheduler() {
    if (bgmTimerId !== null) return;
    if (!ctx) return;
    nextNoteTime = ctx.currentTime + 0.18;

    bgmTimerId = setInterval(() => {
      if (!ctx || ctx.state !== 'running' || muted) return;
      const lookahead = 0.28;
      if (nextNoteTime < ctx.currentTime - 0.5) {
        nextNoteTime = ctx.currentTime + 0.08;
      }
      while (nextNoteTime < ctx.currentTime + lookahead) {
        scheduleBgmStep(bgmStep, nextNoteTime);
        bgmStep = (bgmStep + 1) % 256;
        nextNoteTime += getStepDuration();
      }
    }, 90);
  }

  // ---- Tram Bell Strike ----
  function scheduleBellStrike(audioCtx, freqHz, startTime, velocity = 0.8, isHourBell = false) {
    if (!audioCtx || !sfxGain) return;
    const partials = isHourBell ? HOUR_BELL_PARTIALS : CHIME_PARTIALS;
    const bellBus = audioCtx.createGain();
    bellBus.gain.value = velocity * (isHourBell ? 0.34 : 0.24);
    bellBus.connect(sfxGain);
    if (reverbSend) bellBus.connect(reverbSend);

    // Metallic clapper attack transient
    if (strikeNoiseBuf) {
      const noise = audioCtx.createBufferSource();
      noise.buffer = strikeNoiseBuf;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(4600, freqHz * 5.0);
      bp.Q.value = 3.0;
      const ng = audioCtx.createGain();
      ng.gain.setValueAtTime(0.38 * velocity, startTime);
      ng.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.036);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(bellBus);
      noise.start(startTime);
      noise.stop(startTime + 0.045);
    }

    for (let i = 0; i < partials.length; i++) {
      const [ratio, relGain, decaySec] = partials[i];
      const osc = audioCtx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqHz * ratio, startTime);
      const pg = audioCtx.createGain();
      const peak = Math.max(0.001, relGain * 0.30);
      pg.gain.setValueAtTime(0.0001, startTime);
      pg.gain.linearRampToValueAtTime(peak, startTime + 0.005);
      pg.gain.exponentialRampToValueAtTime(0.00015, startTime + decaySec);
      osc.connect(pg);
      pg.connect(bellBus);
      osc.start(startTime);
      osc.stop(startTime + decaySec + 0.05);
    }
  }

  // Helper to get ready running AudioContext for SFX
  function readyCtx() {
    if (muted) return null;
    const c = ensureGraph();
    if (!c) return null;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
    return c;
  }

  // Occasional California bird chirp / cricket pulse during ambient ticks
  function playAmbientNatureAccent(c) {
    if (!c || !ambientGain || muted) return;
    const now = c.currentTime;
    if (currentPhase === 'day' && currentWeather === 'sunny') {
      // Gentle two-note California songbird chirp
      const f0 = 2350 + Math.random() * 650;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * 1.32, now + 0.07);
      osc.frequency.exponentialRampToValueAtTime(f0 * 0.96, now + 0.14);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.032, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(g);
      g.connect(ambientGain);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (currentPhase === 'night' && currentWeather !== 'drizzle') {
      // Soft starry cricket pulse
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.065;
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(4200 + (i % 2) * 120, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.014, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);
        osc.connect(g);
        g.connect(ambientGain);
        osc.start(t);
        osc.stop(t + 0.055);
      }
    }
  }

  // ---- Public API ----

  function unlock() {
    const c = ensureGraph();
    if (!c) return false;
    unlocked = true;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
    startBgmScheduler();
    return true;
  }

  function setMuted(m) {
    muted = Boolean(m);
    if (masterGain && ctx) {
      try {
        masterGain.gain.setTargetAtTime(muted ? 0.0 : 0.78, ctx.currentTime, 0.04);
      } catch {
        // ignore
      }
    }
  }

  function isMuted() {
    return muted;
  }

  function updateAmbient(phase, weather, nearCreek) {
    currentPhase = normalizePhase(phase);
    currentWeather = normalizeWeather(weather);
    creekLevel = typeof nearCreek === 'number'
      ? Math.max(0, Math.min(1, nearCreek))
      : (nearCreek ? 1 : 0);

    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    try {
      // Smooth creek babble volume
      if (creekGain) {
        const targetCreek = creekLevel > 0 ? 0.0001 + creekLevel * 0.16 : 0.0001;
        creekGain.gain.setTargetAtTime(targetCreek, now, 0.35);
      }

      // Smooth Bay Area drizzle volume
      if (rainGain) {
        const targetRain = currentWeather === 'drizzle' ? 0.11 : currentWeather === 'fog' ? 0.015 : 0.0001;
        rainGain.gain.setTargetAtTime(targetRain, now, 0.55);
      }

      // Cozy weather lowpass color on BGM
      if (bgmFilter) {
        let cutoff = 4200;
        if (currentWeather === 'drizzle') cutoff = 2300;
        else if (currentWeather === 'fog') cutoff = 2800;
        else if (currentPhase === 'night') cutoff = 3100;
        bgmFilter.frequency.setTargetAtTime(cutoff, now, 0.5);
      }

      // Occasional subtle bird chirp or night cricket (rate-limited)
      ambientAccentAccum += 1;
      if (ambientAccentAccum > 380 && Math.random() < 0.015) {
        ambientAccentAccum = 0;
        playAmbientNatureAccent(ctx);
      }
    } catch {
      // ignore
    }
  }

  function playFootstep(tileType = 'grass') {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    if (now - lastFootstepTime < 0.11) return;
    lastFootstepTime = now;

    const kind = String(tileType || 'grass').toLowerCase();
    const jitter = 0.9 + Math.random() * 0.22;

    if (kind.includes('wood') || kind.includes('bridge') || kind.includes('deck')) {
      // Hollow cozy wooden bridge knock
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(195 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(92 * jitter, now + 0.055);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.075);
      return;
    }

    if (kind.includes('stone') || kind.includes('brick') || kind.includes('plaza') ||
        kind.includes('cobble') || kind.includes('asphalt') || kind.includes('road') ||
        kind.includes('sidewalk') || kind.includes('crosswalk')) {
      // Crisp muted campus path tap
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(130 * jitter, now + 0.032);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.075, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.048);
      return;
    }

    // Grass / dirt / meadow: soft organic filtered noise brush
    if (pinkNoiseBuf) {
      const src = c.createBufferSource();
      src.buffer = pinkNoiseBuf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      const isDirt = kind.includes('dirt') || kind.includes('trail') || kind.includes('path');
      bp.frequency.value = (isDirt ? 1150 : 780) * jitter;
      bp.Q.value = isDirt ? 1.8 : 1.1;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(isDirt ? 0.095 : 0.08, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);
      src.connect(bp);
      bp.connect(g);
      g.connect(sfxGain);
      const offset = Math.random() * 2.0;
      src.start(now, offset, 0.075);
    }
  }

  function playBlip(pitch = 1.0) {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    if (now - lastBlipTime < 0.032) return;
    lastBlipTime = now;

    const p = Number.isFinite(pitch) ? Math.max(0.55, Math.min(2.0, pitch)) : 1.0;
    const freq = (360 + Math.random() * 45) * p;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.08, now + 0.028);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  function playClick() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.036);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  function playPickup() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    const notes = [
      { f: 523.25, t: 0.00, d: 0.11 }, // C5
      { f: 783.99, t: 0.07, d: 0.18 }, // G5
    ];
    for (const n of notes) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      g.gain.setValueAtTime(0.0001, now + n.t);
      g.gain.linearRampToValueAtTime(0.16, now + n.t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    }
  }

  function playPurchase() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    const notes = [
      { f: 659.25, t: 0.00, d: 0.12 }, // E5
      { f: 830.61, t: 0.06, d: 0.12 }, // G#5
      { f: 987.77, t: 0.12, d: 0.16 }, // B5
      { f: 1318.51, t: 0.19, d: 0.34 }, // E6 coin ring
    ];
    for (const n of notes) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      g.gain.setValueAtTime(0.0001, now + n.t);
      g.gain.linearRampToValueAtTime(0.14, now + n.t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      osc.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.03);
    }
  }

  function playQuestComplete() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    duckBgm(2.6, 0.25);
    const now = c.currentTime;
    // Stardew-style joyful golden triumph arpeggio + bronze shimmer
    const seq = [
      { f: 349.23, t: 0.00, d: 0.35 }, // F4
      { f: 440.00, t: 0.10, d: 0.35 }, // A4
      { f: 523.25, t: 0.20, d: 0.40 }, // C5
      { f: 659.25, t: 0.31, d: 0.45 }, // E5
      { f: 698.46, t: 0.44, d: 0.95 }, // F5
    ];
    for (const n of seq) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      g.gain.setValueAtTime(0.0001, now + n.t);
      g.gain.linearRampToValueAtTime(0.18, now + n.t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      osc.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.04);
    }
    scheduleBellStrike(c, 698.46, now + 0.44, 0.55, false);
  }

  function playTramBell(hour = 12) {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const h24 = ((Math.floor(Number(hour) || 12) % 24) + 24) % 24;
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    // Play iconic tram phrase + stately Great Tram Bell strikes (capped at 4 tolls for breezy cozy pacing)
    const strikes = Math.max(1, Math.min(h12, 4));
    const strikeStart = 4.55;
    const strikeSpacing = 1.18;
    duckBgm(strikeStart + strikes * strikeSpacing + 1.5, 0.22);

    const t0 = c.currentTime + 0.05;
    for (const [freq, offset, vel] of CAMPANILE_PHRASE) {
      scheduleBellStrike(c, freq, t0 + offset, vel * 0.85, false);
    }
    for (let s = 0; s < strikes; s++) {
      scheduleBellStrike(c, BELL_NOTE.E3, t0 + strikeStart + s * strikeSpacing, 0.92, true);
    }
  }

  function playOskiFanfare() {  // (rename → playBoarFanfare? keep save-compat)
    const c = readyCtx();
    if (!c || !sfxGain) return;
    duckBgm(2.2, 0.28);
    const now = c.currentTime;
    // Upbeat Cal Golden Bears marching-band spirit fanfare!
    const notes = [
      { f: 523.25, t: 0.00, d: 0.16 }, // C5
      { f: 659.25, t: 0.11, d: 0.16 }, // E5
      { f: 783.99, t: 0.22, d: 0.16 }, // G5
      { f: 880.00, t: 0.34, d: 0.15 }, // A5
      { f: 783.99, t: 0.46, d: 0.14 }, // G5
      { f: 1046.50, t: 0.58, d: 0.72 }, // C6!
    ];
    for (const n of notes) {
      const osc = c.createOscillator();
      const harm = c.createOscillator();
      osc.type = 'triangle';
      harm.type = 'sawtooth';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      harm.frequency.setValueAtTime(n.f * 0.5, now + n.t);

      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;

      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now + n.t);
      g.gain.linearRampToValueAtTime(0.17, now + n.t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);

      osc.connect(lp);
      harm.connect(lp);
      lp.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      osc.start(now + n.t);
      harm.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.04);
      harm.stop(now + n.t + n.d + 0.04);
    }
    scheduleBellStrike(c, 523.25, now + 0.58, 0.5, false);
  }

  function playCurseChime() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    duckBgm(1.5, 0.35);
    const now = c.currentTime;
    // Playful spooky UC Seal GPA curse downward diminished riff!
    const notes = [
      { f: 311.13, t: 0.00, d: 0.24 }, // Eb4
      { f: 293.66, t: 0.16, d: 0.24 }, // D4
      { f: 246.94, t: 0.32, d: 0.26 }, // B3
      { f: 207.65, t: 0.50, d: 0.55 }, // Ab3
    ];
    for (const n of notes) {
      const osc = c.createOscillator();
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1100;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      osc.frequency.linearRampToValueAtTime(n.f * 0.96, now + n.t + n.d);

      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now + n.t);
      g.gain.linearRampToValueAtTime(0.11, now + n.t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);

      osc.connect(lp);
      lp.connect(g);
      g.connect(sfxGain);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.03);
    }
  }

  function playBlessingChime() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    duckBgm(2.0, 0.3);
    const now = c.currentTime;
    // Sparkling ascending 4.0 Ball Lydian harp glissando!
    const freqs = [523.25, 659.25, 783.99, 987.77, 1174.66, 1479.98, 1567.98];
    freqs.forEach((f, i) => {
      const t = now + i * 0.068;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  function playScooterBell() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Classic bright bicycle/scooter double brass bell "ring-ring!"
    for (let ring = 0; ring < 2; ring++) {
      const t = now + ring * 0.13;
      for (const f of [2460, 2488, 4920]) {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        const amp = f > 4000 ? 0.04 : 0.10;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(amp, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        osc.connect(g);
        g.connect(sfxGain);
        osc.start(t);
        osc.stop(t + 0.26);
      }
    }
  }

  function playTagBeep(kind = 'tick') {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    if (kind === 'win') {
      playQuestComplete();
      return;
    }
    const freq = kind === 'go' ? 880 : kind === 'lose' ? 280 : 620;
    const dur = kind === 'go' ? 0.22 : 0.10;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.15, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  // Extra rich Berkeley moment SFX used by interactions.js
  function playTransitChime() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Iconic Bay Area BART door chime (warm G5 -> E5)
    const notes = [
      { f: 783.99, t: 0.00, d: 0.28 },
      { f: 659.25, t: 0.24, d: 0.48 },
    ];
    for (const n of notes) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      g.gain.setValueAtTime(0.0001, now + n.t);
      g.gain.linearRampToValueAtTime(0.16, now + n.t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      osc.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.03);
    }
  }

  function playStadiumCheer() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    duckBgm(2.4, 0.28);
    const now = c.currentTime;
    // Warm stadium crowd cheer swell
    if (pinkNoiseBuf) {
      const src = c.createBufferSource();
      src.buffer = pinkNoiseBuf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(650, now);
      bp.frequency.linearRampToValueAtTime(1250, now + 0.65);
      bp.frequency.linearRampToValueAtTime(750, now + 1.8);
      bp.Q.value = 0.85;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.4);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
      src.connect(bp);
      bp.connect(g);
      g.connect(sfxGain);
      src.start(now, 0, 2.1);
    }
    playOskiFanfare();
  }

  function playGreekChords() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    duckBgm(2.6, 0.25);
    const now = c.currentTime;
    // Dreamy twilight eucalyptus amphitheater guitar/synth swell
    const chord = [57, 64, 68, 71, 76]; // Amaj9
    chord.forEach((m, i) => {
      const t = now + i * 0.09;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToHz(m), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.1);
      osc.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      osc.start(t);
      osc.stop(t + 2.2);
    });
  }

  function playSleepLullaby() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    duckBgm(2.4, 0.2);
    const now = c.currentTime;
    // Cozy Stardew sleepy harp descent
    const notes = [74, 71, 69, 66, 62];
    notes.forEach((m, i) => {
      const t = now + i * 0.22;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToHz(m), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
      osc.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      osc.start(t);
      osc.stop(t + 1.2);
    });
  }

  function playDiplomaFanfare() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    duckBgm(4.5, 0.15);
    const now = c.currentTime;
    // Grand Tram Bell Graduation Fanfare!
    scheduleBellStrike(c, 261.63, now + 0.00, 0.72, false); // C4
    scheduleBellStrike(c, 329.63, now + 0.26, 0.74, false); // E4
    scheduleBellStrike(c, 392.00, now + 0.52, 0.78, false); // G4
    scheduleBellStrike(c, 523.25, now + 0.82, 0.92, true);  // C5 grand toll
    // Shimmering graduation chord on top
    [60, 64, 67, 72, 76].forEach((m, i) => {
      const t = now + 0.85 + i * 0.05;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToHz(m), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      osc.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      osc.start(t);
      osc.stop(t + 2.7);
    });
  }

  // ---- Pure Startup Craft & Founder Storyline Audio Cues ----

  function playTinker() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Crisp tactile workbench wrench/ratchet double-tap + warm wood spark
    const taps = [
      { f: 420, f2: 640, t: 0.00, d: 0.055, amp: 0.13 },
      { f: 560, f2: 840, t: 0.065, d: 0.065, amp: 0.15 },
      { f: 987.77, f2: 1174.66, t: 0.13, d: 0.16, amp: 0.12 },
    ];
    for (const tap of taps) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(tap.f, now + tap.t);
      osc.frequency.exponentialRampToValueAtTime(tap.f2, now + tap.t + tap.d);
      g.gain.setValueAtTime(0.0001, now + tap.t);
      g.gain.linearRampToValueAtTime(tap.amp, now + tap.t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + tap.t + tap.d);
      osc.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      osc.start(now + tap.t);
      osc.stop(now + tap.t + tap.d + 0.02);
    }
  }

  function playNtkAmbience() {
    // NTK study-hall hum — cozy study-room atmosphere: filtered wind hush
    // + low warm drone + gentle reading-room page turn, fading out softly.
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;

    // Warm drone — low triangle, lowpassed — like the NTK atrium air conditioner / HVAC.
    const drone = c.createOscillator();
    const droneLp = c.createBiquadFilter();
    droneLp.type = 'lowpass';
    droneLp.frequency.value = 240;
    drone.type = 'triangle';
    drone.frequency.setValueAtTime(98, now);
    drone.frequency.linearRampToValueAtTime(110, now + 0.8);
    drone.frequency.linearRampToValueAtTime(130, now + 2.2);
    const dg = c.createGain();
    dg.gain.setValueAtTime(0.0001, now);
    dg.gain.linearRampToValueAtTime(0.06, now + 0.35);
    dg.gain.linearRampToValueAtTime(0.0001, now + 2.6);
    drone.connect(droneLp);
    droneLp.connect(dg);
    dg.connect(sfxGain);
    if (reverbSend) dg.connect(reverbSend);
    drone.start(now);
    drone.stop(now + 2.7);

    // Gentle air-hush bed — filtered noise, very quiet, almost imperceptible.
    if (pinkNoiseBuf) {
      const src = c.createBufferSource();
      src.buffer = pinkNoiseBuf;
      src.loop = true;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 720;
      bp.Q.value = 0.6;
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.018, now + 0.5);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(sfxGain);
      src.start(now);
      src.stop(now + 2.4);
    }

    // Soft reading-room page turn tick — sparse, polite.
    const tick = c.createOscillator();
    const tickG = c.createGain();
    tick.type = 'sine';
    tick.frequency.setValueAtTime(1320, now + 0.6);
    tickG.gain.setValueAtTime(0.0001, now + 0.6);
    tickG.gain.linearRampToValueAtTime(0.045, now + 0.62);
    tickG.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    tick.connect(tickG);
    tickG.connect(sfxGain);
    tick.start(now + 0.6);
    tick.stop(now + 0.74);
  }

  function playPrinterHum() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Cozy Jacobs 3D Printer stepper-motor glide + warm completion ding!
    const motor = c.createOscillator();
    const lp = c.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.value = 620;
    lp.Q.value = 2.4;
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(210, now);
    motor.frequency.linearRampToValueAtTime(340, now + 0.14);
    motor.frequency.linearRampToValueAtTime(260, now + 0.28);
    motor.frequency.linearRampToValueAtTime(420, now + 0.42);

    const mg = c.createGain();
    mg.gain.setValueAtTime(0.0001, now);
    mg.gain.linearRampToValueAtTime(0.085, now + 0.03);
    mg.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    motor.connect(lp);
    lp.connect(mg);
    mg.connect(sfxGain);
    motor.start(now);
    motor.stop(now + 0.48);

    // Warm ready chime on top
    const chime = c.createOscillator();
    const cg = c.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(880, now + 0.36);
    cg.gain.setValueAtTime(0.0001, now + 0.36);
    cg.gain.linearRampToValueAtTime(0.14, now + 0.37);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
    chime.connect(cg);
    cg.connect(sfxGain);
    if (reverbSend) cg.connect(reverbSend);
    chime.start(now + 0.36);
    chime.stop(now + 0.72);
  }

  function playPackagePop() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Crisp kraft-box fold rustle + joyful ribbon-pop harmonic!
    if (pinkNoiseBuf) {
      const src = c.createBufferSource();
      src.buffer = pinkNoiseBuf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1650;
      bp.Q.value = 1.6;
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.11, now + 0.012);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(sfxGain);
      src.start(now, 0.2, 0.09);
    }
    const pops = [
      { f: 440, f2: 660, t: 0.05, d: 0.11, amp: 0.14 },
      { f: 659.25, f2: 987.77, t: 0.12, d: 0.18, amp: 0.16 },
    ];
    for (const p of pops) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.f, now + p.t);
      osc.frequency.exponentialRampToValueAtTime(p.f2, now + p.t + p.d * 0.55);
      g.gain.setValueAtTime(0.0001, now + p.t);
      g.gain.linearRampToValueAtTime(p.amp, now + p.t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.t + p.d);
      osc.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      osc.start(now + p.t);
      osc.stop(now + p.t + p.d + 0.03);
    }
  }

  function playCashRegister() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Cheerful Sproul Booth "ka-ching!" coin drawer + bell ping
    const seq = [
      { f: 1174.66, t: 0.00, d: 0.09, amp: 0.12 }, // D6 coin clink
      { f: 1567.98, t: 0.055, d: 0.11, amp: 0.14 }, // G6 coin clink
      { f: 2093.00, t: 0.12, d: 0.42, amp: 0.16 }, // C7 bell ring!
      { f: 2108.00, t: 0.12, d: 0.36, amp: 0.07 }, // bright shimmer beat
    ];
    for (const n of seq) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      g.gain.setValueAtTime(0.0001, now + n.t);
      g.gain.linearRampToValueAtTime(n.amp, now + n.t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      osc.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.03);
    }
  }

  function playHarvestSweep(stepIdx = 0) {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Ascending cozy major pentatonic chime sweep across benches!
    const pentatonicMidi = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
    const idx = Math.max(0, Math.min(pentatonicMidi.length - 1, Math.floor(Number(stepIdx) || 0)));
    const freq = midiToHz(pentatonicMidi[idx]);

    const osc = c.createOscillator();
    const shimmer = c.createOscillator();
    osc.type = 'triangle';
    shimmer.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    shimmer.frequency.setValueAtTime(freq * 2.0, now);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    const sg = c.createGain();
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.06, now + 0.006);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    osc.connect(g);
    shimmer.connect(sg);
    g.connect(sfxGain);
    sg.connect(sfxGain);
    if (reverbSend) g.connect(reverbSend);

    osc.start(now);
    shimmer.start(now);
    osc.stop(now + 0.38);
    shimmer.stop(now + 0.22);
  }

  function playMilestoneFanfare() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    duckBgm(3.2, 0.2);
    const now = c.currentTime;
    // Warm Stardew Community-Center bundle unlock arpeggio + golden tram bell
    const notes = [
      { m: 62, t: 0.00, d: 0.30 }, // D4
      { m: 66, t: 0.09, d: 0.30 }, // F#4
      { m: 69, t: 0.18, d: 0.35 }, // A4
      { m: 74, t: 0.28, d: 0.45 }, // D5
      { m: 78, t: 0.39, d: 0.50 }, // F#5
      { m: 81, t: 0.50, d: 1.15 }, // A5!
    ];
    for (const n of notes) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToHz(n.m), now + n.t);
      g.gain.setValueAtTime(0.0001, now + n.t);
      g.gain.linearRampToValueAtTime(0.17, now + n.t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      osc.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.05);
    }
    scheduleBellStrike(c, midiToHz(74), now + 0.50, 0.68, false);
  }

  function playDemoDayApplause() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    duckBgm(4.8, 0.16);
    const now = c.currentTime;
    // Warm Hearst Greek Theatre standing ovation applause swell + golden Cal victory chord!
    if (pinkNoiseBuf) {
      const src = c.createBufferSource();
      src.buffer = pinkNoiseBuf;
      src.loop = true;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, now);
      bp.frequency.linearRampToValueAtTime(1480, now + 0.9);
      bp.frequency.linearRampToValueAtTime(1050, now + 2.8);
      bp.Q.value = 0.75;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.45);
      g.gain.setValueAtTime(0.22, now + 1.9);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
      src.connect(bp);
      bp.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      src.start(now);
      src.stop(now + 3.5);
    }
    playDiplomaFanfare();
  }

  // ---- Mega-Expansion: 6-Mode Mobility Toys, Sports Minigames & Campus Events SFX ----

  function playBikeBell() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Crisp high-pitched road bike "bring-bring!" bell
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.11;
      for (const f of [2920, 2962, 5840]) {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        const amp = f > 5000 ? 0.038 : 0.095;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(amp, t + 0.003);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        osc.connect(g);
        g.connect(sfxGain);
        osc.start(t);
        osc.stop(t + 0.24);
      }
    }
  }

  function playPogoBoing() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Springy joyful pogo stick boing!
    const osc = c.createOscillator();
    const lfo = c.createOscillator();
    const lfoG = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(430, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.28);

    lfo.type = 'sine';
    lfo.frequency.value = 28;
    lfoG.gain.setValueAtTime(26, now);
    lfoG.gain.exponentialRampToValueAtTime(2, now + 0.28);
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.30);

    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.32);
    lfo.stop(now + 0.32);
  }

  function playGliderWhoosh() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Airy CIIRC rooftop Glider wind whoosh + soft breeze harmonic
    if (pinkNoiseBuf) {
      const src = c.createBufferSource();
      src.buffer = pinkNoiseBuf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, now);
      bp.frequency.exponentialRampToValueAtTime(1450, now + 0.24);
      bp.frequency.exponentialRampToValueAtTime(640, now + 0.62);
      bp.Q.value = 1.2;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.20, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.66);
      src.connect(bp);
      bp.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      src.start(now, 0.3, 0.7);
    }
    const chime = c.createOscillator();
    const cg = c.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(587.33, now + 0.05);
    chime.frequency.exponentialRampToValueAtTime(880, now + 0.35);
    cg.gain.setValueAtTime(0.0001, now + 0.05);
    cg.gain.linearRampToValueAtTime(0.075, now + 0.12);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    chime.connect(cg);
    cg.connect(sfxGain);
    chime.start(now + 0.05);
    chime.stop(now + 0.52);
  }

  function playWebThwip() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Snappy web-shooter "THWIP!"
    if (pinkNoiseBuf) {
      const src = c.createBufferSource();
      src.buffer = pinkNoiseBuf;
      const hp = c.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(3200, now);
      hp.frequency.exponentialRampToValueAtTime(1400, now + 0.08);
      hp.Q.value = 2.0;
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.linearRampToValueAtTime(0.22, now + 0.006);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      src.connect(hp);
      hp.connect(ng);
      ng.connect(sfxGain);
      src.start(now, 0.1, 0.11);
    }
    const zip = c.createOscillator();
    const zg = c.createGain();
    zip.type = 'triangle';
    zip.frequency.setValueAtTime(1650, now);
    zip.frequency.exponentialRampToValueAtTime(480, now + 0.05);
    zip.frequency.exponentialRampToValueAtTime(1180, now + 0.12);
    zg.gain.setValueAtTime(0.0001, now);
    zg.gain.linearRampToValueAtTime(0.14, now + 0.005);
    zg.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    zip.connect(zg);
    zg.connect(sfxGain);
    zip.start(now);
    zip.stop(now + 0.15);
  }

  function playTennisHit() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Crisp Hellman Courts racquet "POK!"
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.065);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.095);

    if (strikeNoiseBuf) {
      const snap = c.createBufferSource();
      snap.buffer = strikeNoiseBuf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      bp.Q.value = 1.8;
      const ng = c.createGain();
      ng.gain.setValueAtTime(0.16, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      snap.connect(bp);
      bp.connect(ng);
      ng.connect(sfxGain);
      snap.start(now);
      snap.stop(now + 0.045);
    }
  }

  function playSoccerKick() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Punchy Witter Pitch leather-ball kick thump
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(170, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.11);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.26, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  function playWhistle() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Crisp referee pea-whistle trill for Soccer / Big Game / Tag
    const osc = c.createOscillator();
    const pea = c.createOscillator();
    const peaG = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2680, now);
    osc.frequency.linearRampToValueAtTime(2740, now + 0.34);
    pea.type = 'sine';
    pea.frequency.value = 34;
    peaG.gain.value = 95;
    pea.connect(peaG);
    peaG.connect(osc.frequency);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.025);
    g.gain.setValueAtTime(0.10, now + 0.28);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    osc.connect(g);
    g.connect(sfxGain);
    if (reverbSend) g.connect(reverbSend);
    osc.start(now);
    pea.start(now);
    osc.stop(now + 0.45);
    pea.stop(now + 0.45);
  }

  function playFightSongChord() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    duckBgm(2.2, 0.26);
    const now = c.currentTime;
    // Triumphant Cal Marching Band brass fanfare punch ("Fight for California!")
    const brassNotes = [
      { m: 60, t: 0.00, d: 0.18 }, // C4
      { m: 64, t: 0.10, d: 0.18 }, // E4
      { m: 67, t: 0.20, d: 0.22 }, // G4
      { m: 72, t: 0.32, d: 0.78 }, // C5
      { m: 76, t: 0.32, d: 0.78 }, // E5
      { m: 79, t: 0.32, d: 0.85 }, // G5
    ];
    for (const n of brassNotes) {
      const osc = c.createOscillator();
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, now + n.t);
      lp.frequency.linearRampToValueAtTime(2400, now + n.t + 0.08);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToHz(n.m), now + n.t);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now + n.t);
      g.gain.linearRampToValueAtTime(0.095, now + n.t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      osc.connect(lp);
      lp.connect(g);
      g.connect(sfxGain);
      if (reverbSend) g.connect(reverbSend);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.05);
    }
  }

  function playYawn() {
    const c = readyCtx();
    if (!c || !sfxGain) return;
    const now = c.currentTime;
    // Cozy comedic sleepy sigh for the FS 8:00 AM lecture!
    const osc = c.createOscillator();
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 950;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.linearRampToValueAtTime(415, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.78);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.14);
    g.gain.setValueAtTime(0.09, now + 0.38);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.84);
    osc.connect(lp);
    lp.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.88);
  }

  return {
    unlock,
    setMuted,
    isMuted,
    updateAmbient,
    playFootstep,
    playBlip,
    playClick,
    playPickup,
    playPurchase,
    playQuestComplete,
    playTramBell,
    playOskiFanfare,
    playCurseChime,
    playBlessingChime,
    playScooterBell,
    playTagBeep,
    // Additional Berkeley-themed audio triggers
    playTransitChime,
    playStadiumCheer,
    playGreekChords,
    playSleepLullaby,
    playDiplomaFanfare,
    // Startup Craft & Founder Storyline audio triggers
    playTinker,
    playNtkAmbience,
    playPrinterHum,
    playPackagePop,
    playCashRegister,
    playHarvestSweep,
    playMilestoneFanfare,
    playDemoDayApplause,
    // Mega-Expansion Mobility, Minigame & Lecture SFX
    playBikeBell,
    playPogoBoing,
    playGliderWhoosh,
    playWebThwip,
    playTennisHit,
    playSoccerKick,
    playWhistle,
    playFightSongChord,
    playYawn,
    duckBgm,
    get isUnlocked() {
      return unlocked;
    },
  };
}
