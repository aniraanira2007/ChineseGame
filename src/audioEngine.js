// ============================================================================
// WORLDMATES AUDIO ENGINE: SHANGHAI BGM, DYNAMIC FOOTSTEPS & INTERACTION SFX
// Pure Web Audio API: 0 External Assets, Instant Loading, Zero Latency, 100% Offline
// ============================================================================

const STORAGE_KEY = "worldmates-audio-v1";

export const CLUB_TRACKS = [
  {
    id: "shanghai-house",
    title: "Shanghai Midnight House",
    zh: "外滩午夜浩室",
    bpm: 124,
    coins: 0,
    vibe: "Deep House · 动感电音",
    emoji: "🎧",
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:   [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,1],
    bass:  [110,0,0,110, 0,0,130.8,0, 98,0,0,98, 0,0,146.8,0],
    lead:  [440,0,523.3,0, 659.3,0,587.3,0, 523.3,0,440,0, 392,0,523.3,0],
    wave: "sawtooth"
  },
  {
    id: "concession-lounge",
    title: "French Concession Lounge",
    zh: "法租界微醺爵士",
    bpm: 104,
    coins: 8,
    vibe: "Chill Cocktail Groove · 微醺",
    emoji: "🍸",
    kick:  [1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:   [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    bass:  [130.8,0,0,0, 146.8,0,0,0, 164.8,0,0,0, 110,0,0,0],
    lead:  [392,0,493.9,0, 587.3,0,0,0, 523.3,0,440,0, 392,0,329.6,0],
    wave: "sine"
  },
  {
    id: "shanghai-disco",
    title: "Retro 80s Shanghai Disco",
    zh: "复古上海迪斯科",
    bpm: 120,
    coins: 10,
    vibe: "Funky Disco Party · 复古迪厅",
    emoji: "🎶",
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:   [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    bass:  [110,220,110,220, 130.8,261.6,130.8,261.6, 146.8,293.7,146.8,293.7, 98,196,98,196],
    lead:  [659.3,0,784,0, 880,0,784,659.3, 587.3,0,659.3,0, 523.3,0,440,0],
    wave: "sawtooth"
  },
  {
    id: "guochao-trap",
    title: "Neon Guochao Trap",
    zh: "国潮霓虹热舞",
    bpm: 118,
    coins: 12,
    vibe: "Chinese Pentatonic EDM · 国潮",
    emoji: "🏮",
    kick:  [1,0,0,0, 0,0,1,0, 0,0,1,0, 0,1,0,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:   [1,0,1,1, 1,0,1,0, 1,1,1,0, 1,0,1,1],
    bass:  [73.4,0,0,0, 0,0,98,0, 110,0,0,0, 82.4,0,0,0],
    lead:  [587.3,0,659.3,740, 880,0,740,0, 659.3,587.3,440,0, 587.3,0,880,0],
    wave: "triangle"
  },
  {
    id: "bund-techno",
    title: "Bund Cyberpunk Techno",
    zh: "陆家嘴赛博电音",
    bpm: 132,
    coins: 15,
    vibe: "Neon Techno · 赛博蹦迪",
    emoji: "⚡",
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
    hat:   [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
    bass:  [73.4,0,73.4,0, 87.3,0,73.4,0, 98,0,87.3,0, 65.4,0,73.4,0],
    lead:  [293.7,440,587.3,440, 349.2,523.3,698.5,523.3, 392,587.3,784,587.3, 329.6,493.9,659.3,493.9],
    wave: "square"
  },
  {
    id: "city-pop-drive",
    title: "Shanghai 1988 City Pop",
    zh: "上海霓虹都市流行",
    bpm: 114,
    coins: 15,
    vibe: "Dreamy City Pop · 浪漫复古",
    emoji: "🌆",
    kick:  [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
    hat:   [1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,1],
    bass:  [130.8,0,196,0, 146.8,0,220,0, 164.8,0,246.9,0, 174.6,0,196,0],
    lead:  [523.3,659.3,784,0, 659.3,0,587.3,523.3, 493.9,0,587.3,659.3, 784,0,659.3,0],
    wave: "triangle"
  },
  {
    id: "jade-synthwave",
    title: "Pudong Midnight Synthwave",
    zh: "浦东午夜合成波",
    bpm: 116,
    coins: 18,
    vibe: "Retro Outrun Synth · 未来感",
    emoji: "🌌",
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    snare: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:   [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,1,1],
    bass:  [82.4,82.4,82.4,82.4, 98,98,98,98, 110,110,110,110, 73.4,73.4,82.4,82.4],
    lead:  [329.6,0,493.9,0, 659.3,587.3,493.9,0, 440,0,523.3,0, 587.3,493.9,392,0],
    wave: "sawtooth"
  },
  {
    id: "dragon-edm-drop",
    title: "Dragon Festival VIP Drop",
    zh: "东方神龙电音狂欢",
    bpm: 128,
    coins: 20,
    vibe: "Mainstage Festival EDM · 巅峰电音",
    emoji: "🐉",
    kick:  [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0],
    snare: [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,1,1],
    hat:   [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
    bass:  [110,0,110,130.8, 146.8,0,146.8,130.8, 164.8,0,146.8,130.8, 110,98,110,0],
    lead:  [880,0,784,880, 1046.5,0,880,784, 659.3,784,880,0, 1046.5,880,784,659.3],
    wave: "sawtooth"
  }
];

export const LOFI_TRACKS = [
  {
    id: "rainy-nanjing",
    title: "Rainy Nanjing Lo-Fi",
    zh: "南京路雨夜黑胶",
    artist: "Worldmates Study Radio",
    bpm: 76,
    vinylColor: "#38bdf8",
    chords: [
      [261.6, 329.6, 392.0, 493.9], // Cmaj7
      [220.0, 261.6, 329.6, 392.0], // Am7
      [174.6, 220.0, 261.6, 329.6], // Fmaj7
      [196.0, 246.9, 293.7, 349.2], // G7
    ],
    melody: [523.3, 0, 493.9, 0, 440.0, 0, 392.0, 0, 329.6, 0, 392.0, 440.0, 392.0, 0, 329.6, 0],
    kick:   [1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0],
    snare:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1]
  },
  {
    id: "matcha-desk",
    title: "Matcha Desk Beats",
    zh: "抹茶自习室轻音乐",
    artist: "Cozy Loft FM",
    bpm: 82,
    vinylColor: "#4ade80",
    chords: [
      [293.7, 349.2, 440.0, 523.3], // Dm7
      [196.0, 246.9, 293.7, 392.0], // G6
      [261.6, 329.6, 392.0, 493.9], // Cmaj7
      [220.0, 261.6, 329.6, 440.0], // Am
    ],
    melody: [587.3, 0, 523.3, 440.0, 392.0, 0, 440.0, 0, 523.3, 0, 493.9, 0, 440.0, 0, 392.0, 0],
    kick:   [1,0,0,1, 0,0,0,0, 0,0,1,0, 0,0,0,0],
    snare:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:    [1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,0]
  },
  {
    id: "bund-vinyl",
    title: "Midnight Bund Vinyl",
    zh: "外滩深夜黑胶",
    artist: "Shanghai Night Chill",
    bpm: 72,
    vinylColor: "#f472b6",
    chords: [
      [220.0, 261.6, 329.6, 392.0], // Am7
      [174.6, 220.0, 261.6, 329.6], // Fmaj7
      [261.6, 329.6, 392.0, 493.9], // Cmaj7
      [164.8, 196.0, 246.9, 293.7], // Em7
    ],
    melody: [440.0, 0, 0, 392.0, 329.6, 0, 392.0, 0, 523.3, 0, 493.9, 0, 392.0, 0, 0, 0],
    kick:   [1,0,0,0, 0,0,1,0, 0,0,1,0, 0,0,0,0],
    snare:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0]
  },
  {
    id: "hanzi-focus",
    title: "Hanzi Calm Focus",
    zh: "汉字专注冥想",
    artist: "HSK Study Sessions",
    bpm: 78,
    vinylColor: "#fbbf24",
    chords: [
      [261.6, 293.7, 392.0, 440.0], // C6/9 pentatonic
      [220.0, 261.6, 329.6, 392.0], // Am7
      [293.7, 329.6, 440.0, 523.3], // Dm9
      [196.0, 261.6, 293.7, 392.0], // Gsus4
    ],
    melody: [523.3, 0, 587.3, 0, 659.3, 0, 587.3, 523.3, 440.0, 0, 392.0, 0, 440.0, 0, 523.3, 0],
    kick:   [1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0],
    snare:  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:    [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0]
  }
];

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.bgmPlaying = false;
    this.bgmGain = null;
    this.sfxGain = null;
    this.masterGain = null;
    this.isMuted = false;
    this.bgmTimer = null;
    this.windNode = null;
    this.stepTimer = 0;
    this.lastStepTime = 0;
    this.currentSurface = "granite";
    this.clubPlaying = false;
    this.clubTrackId = CLUB_TRACKS[0].id;
    this.clubTimer = null;
    this.clubStep = 0;
    this.clubBeatPulse = 0;
    this.lofiPlaying = false;
    this.lofiTrackId = LOFI_TRACKS[0].id;
    this.lofiTimer = null;
    this.lofiStep = 0;
    this.lofiVolume = 0.65;

    // Load user audio preference
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (saved.muted === true) this.isMuted = true;
    } catch {
      this.isMuted = false;
    }
  }

  initContext() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    this.ctx = new AudioContextClass();

    // Master bus
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.85, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    // BGM bus (soft, balanced volume)
    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.setValueAtTime(0.38, this.ctx.currentTime);
    this.bgmGain.connect(this.masterGain);

    // SFX bus
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.setValueAtTime(0.65, this.ctx.currentTime);
    this.sfxGain.connect(this.masterGain);

    this.startAmbientWind();
  }

  // --- AMBIENT SOUNDSCAPE: HUANGPU RIVER NIGHT BREEZE ---
  startAmbientWind() {
    if (!this.ctx || this.windNode) return;
    try {
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        output[i] = (b0 + b1 + b2) * 0.025;
      }

      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(260, this.ctx.currentTime);

      const windGain = this.ctx.createGain();
      windGain.gain.setValueAtTime(0.12, this.ctx.currentTime);

      whiteNoise.connect(filter);
      filter.connect(windGain);
      windGain.connect(this.bgmGain);

      whiteNoise.start();
      this.windNode = whiteNoise;
    } catch {
      // Audio buffer creation fallback
    }
  }

  // --- PROCEDURAL GUZHENG & PENTATONIC LO-FI AMBIENT BGM ---
  // Traditional Chinese Pentatonic Frequencies (D Gong 宫 Mode: D, E, F#, A, B, D5, E5, F#5, A5)
  // Gentle, mesmerizing plucked timbre with warm echo
  startBgm() {
    this.initContext();
    if (!this.ctx || this.bgmPlaying) return;
    this.bgmPlaying = true;

    const pentatonicNotes = [
      { f: 293.66, name: "D4" }, // 宫 Gong
      { f: 329.63, name: "E4" }, // 商 Shang
      { f: 369.99, name: "F#4" },// 角 Jiao
      { f: 440.00, name: "A4" }, // 徵 Zhi
      { f: 493.88, name: "B4" }, // 羽 Yu
      { f: 587.33, name: "D5" }, // 高音宫
      { f: 659.25, name: "E5" }, // 高音商
      { f: 739.99, name: "F#5" },// 高音角
      { f: 880.00, name: "A5" }  // 高音徵
    ];

    // Calm traditional Guzheng phrasing sequence
    const melodyPattern = [
      [0, 3], [1], [4, 7], [3], [2, 5], [1], [0], [3],
      [4, 8], [3], [1, 5], [0], [2], [4], [3, 7], [0]
    ];

    let step = 0;
    const playNote = () => {
      if (!this.bgmPlaying || !this.ctx) return;
      const notes = melodyPattern[step % melodyPattern.length];
      notes.forEach((idx, offset) => {
        const item = pentatonicNotes[idx % pentatonicNotes.length];
        this.pluckGuzheng(item.f, 0.22, offset * 0.08);
      });

      // Warm background lo-fi pad chord every 8 steps
      if (step % 8 === 0) {
        const chordRoots = [293.66, 369.99, 440.00, 293.66];
        const root = chordRoots[(step / 8) % chordRoots.length];
        this.playWarmPad(root, 4.0);
      }

      step++;
      const nextDelay = (step % 4 === 0 ? 1.6 : 0.8) + (Math.random() * 0.2 - 0.1);
      this.bgmTimer = setTimeout(playNote, nextDelay * 1000);
    };

    playNote();
  }

  stopBgm() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  pluckGuzheng(freq, volume = 0.25, delayTime = 0) {
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime + delayTime;

    // Dual oscillator: fundamental sine + subtle chime harmonic
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, t);

    // Harmonic overtone gives Chinese string pluck character
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2.01, t);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq * 3.5, t);
    filter.frequency.exponentialRampToValueAtTime(freq * 0.8, t + 1.8);

    noteGain.gain.setValueAtTime(volume * 0.9, t);
    noteGain.gain.exponentialRampToValueAtTime(volume * 0.25, t + 0.35);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(this.bgmGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 2.3);
    osc2.stop(t + 2.3);
  }

  playWarmPad(freq, duration = 4.0) {
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const padGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq * 0.5, t);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, t);

    padGain.gain.setValueAtTime(0.001, t);
    padGain.gain.linearRampToValueAtTime(0.08, t + 1.2);
    padGain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    osc.connect(filter);
    filter.connect(padGain);
    padGain.connect(this.bgmGain);

    osc.start(t);
    osc.stop(t + duration + 0.1);
  }

  // --- DYNAMIC SURFACE FOOTSTEPS ---
  step(surface = "granite", speed = 1.0) {
    this.initContext();
    if (!this.ctx || this.isMuted) return;

    const now = performance.now();
    const stepInterval = speed > 1.2 ? 260 : 380; // Faster when running
    if (now - this.lastStepTime < stepInterval) return;
    this.lastStepTime = now;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    if (surface === "wood") {
      // Warm hollow thud (Riverside deck, bench terrace)
      osc.type = "sine";
      osc.frequency.setValueAtTime(140 + Math.random() * 20, t);
      osc.frequency.exponentialRampToValueAtTime(60, t + 0.08);
      filter.type = "lowpass"; filter.frequency.setValueAtTime(320, t);
      gain.gain.setValueAtTime(0.18, t);
    } else if (surface === "metal") {
      // Metallic tap (Skybridge nosing, escalator)
      osc.type = "triangle";
      osc.frequency.setValueAtTime(780 + Math.random() * 80, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.06);
      filter.type = "bandpass"; filter.frequency.setValueAtTime(950, t);
      gain.gain.setValueAtTime(0.12, t);
    } else if (surface === "carpet") {
      // Soft padded thud (Apartment interior)
      osc.type = "sine";
      osc.frequency.setValueAtTime(110, t);
      osc.frequency.exponentialRampToValueAtTime(50, t + 0.06);
      filter.type = "lowpass"; filter.frequency.setValueAtTime(200, t);
      gain.gain.setValueAtTime(0.10, t);
    } else {
      // Granite pavers / street asphalt (Crisp stone tap)
      osc.type = "sine";
      osc.frequency.setValueAtTime(240 + Math.random() * 40, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.07);
      filter.type = "lowpass"; filter.frequency.setValueAtTime(650, t);
      gain.gain.setValueAtTime(0.14, t);
    }

    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.1);
  }

  // --- REWARD & UI SOUND EFFECTS ---
  playCoinSound() {
    this.initContext();
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;
    [1046.5, 1318.5].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t + i * 0.07);
      gain.gain.setValueAtTime(0.24, t + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.32);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.35);
    });
  }

  playLevelUpSound() {
    this.initContext();
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6
    fanfare.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t + i * 0.11);
      gain.gain.setValueAtTime(0.28, t + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.65);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t + i * 0.11);
      osc.stop(t + i * 0.11 + 0.7);
    });
  }

  playFortuneBell() {
    this.initContext();
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;
    // Deep Buddhist Singing Bowl / Traditional Chinese Temple Bell (220 Hz + 442 Hz harmonic)
    [220, 442, 665].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, t);
      const vol = [0.35, 0.18, 0.09][idx];
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 3.2);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 3.3);
    });
  }

  playTramChime() {
    this.initContext();
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;
    // Nostalgic 1930s Shanghai streetcar "Dang Dang" bell (587 Hz double strike)
    [0, 0.14].forEach(offset => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(587.33, t + offset);
      gain.gain.setValueAtTime(0.28, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t + offset);
      osc.stop(t + offset + 0.3);
    });
  }

  playSip() {
    this.initContext();
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.15);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain); gain.connect(this.sfxGain);
    osc.start(now); osc.stop(now + 0.19);
  }

  playCrunch() {
    this.initContext();
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    for (const offset of [0, 0.075]) {
      const len = Math.floor(this.ctx.sampleRate * 0.055);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.setValueAtTime(1150 + offset * 4000, now + offset);
      filt.Q.setValueAtTime(1.4, now + offset);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.055);
      src.connect(filt); filt.connect(g); g.connect(this.sfxGain);
      src.start(now + offset);
    }
  }

  playClick() {
    this.initContext();
    if (!this.ctx || this.isMuted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(200, t + 0.04);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  // --- SHANGHAI NEON CLUB DJ SYNTHESIZER (5 PLAYABLE TRACKS!) ---
  playClubKick(t) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    gain.gain.setValueAtTime(0.55, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  playClubSnare(t) {
    const bufSize = Math.floor(this.ctx.sampleRate * 0.12);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(1100, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    noise.start(t);
  }

  playClubHat(t) {
    const bufSize = Math.floor(this.ctx.sampleRate * 0.045);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(6500, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    noise.start(t);
  }

  playClubSynth(t, freq, dur, wave = "sawtooth", vol = 0.14, cutoff = 1800) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, t);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, cutoff * 0.35), t + dur);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  playClubTrack(trackId = this.clubTrackId) {
    this.initContext();
    if (!this.ctx) return;
    if (this.isMuted) {
      this.isMuted = false;
      if (this.masterGain) this.masterGain.gain.setValueAtTime(0.85, this.ctx.currentTime);
    }
    this.stopBgm();
    this.stopClubMusic(false);
    const track = CLUB_TRACKS.find(item => item.id === trackId) || CLUB_TRACKS[0];
    this.clubTrackId = track.id;
    this.clubPlaying = true;
    this.clubStep = 0;
    const stepMs = (60 / track.bpm / 4) * 1000;

    const tick = () => {
      if (!this.clubPlaying || !this.ctx) return;
      const t = this.ctx.currentTime;
      const i = this.clubStep % 16;
      if (!this.isMuted) {
        if (track.kick[i]) {
          this.playClubKick(t);
          this.clubBeatPulse = 1.0;
        }
        if (track.snare[i]) this.playClubSnare(t);
        if (track.hat[i]) this.playClubHat(t);
        if (track.bass[i]) this.playClubSynth(t, track.bass[i], stepMs / 1000 * 1.6, "triangle", 0.24, 520);
        if (track.lead[i]) this.playClubSynth(t, track.lead[i], stepMs / 1000 * 1.8, track.wave || "sawtooth", 0.11, 2400);
      }
      this.clubStep++;
      this.clubTimer = setTimeout(tick, stepMs);
    };
    tick();
    return track;
  }

  stopClubMusic(resumeOutdoorBgm = true) {
    this.clubPlaying = false;
    this.clubBeatPulse = 0;
    if (this.clubTimer) {
      clearTimeout(this.clubTimer);
      this.clubTimer = null;
    }
    if (resumeOutdoorBgm && !this.isMuted && !this.bgmPlaying) {
      this.startBgm();
    }
  }

  getClubState() {
    const track = CLUB_TRACKS.find(item => item.id === this.clubTrackId) || CLUB_TRACKS[0];
    return { playing: this.clubPlaying, track };
  }

  // --- COZY STUDY LOFT LO-FI VINYL RADIO (WARM RHODES CHORDS + SOFT BOOM-BAP) ---
  setLofiVolume(vol) {
    this.lofiVolume = Math.max(0, Math.min(1, Number(vol) || 0));
  }

  playLofiChord(t, notes, dur) {
    const vol = 0.042 * this.lofiVolume;
    if (vol <= 0.0005) return;
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = idx % 2 === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, t);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(920, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }

  playLofiKick(t) {
    const vol = 0.24 * this.lofiVolume;
    if (vol <= 0.001) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(105, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  playLofiBrush(t, volScale = 0.055) {
    const vol = volScale * this.lofiVolume;
    if (vol <= 0.001) return;
    const bufSize = Math.floor(this.ctx.sampleRate * 0.075);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1600, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.075);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    noise.start(t);
  }

  playLofiTrack(trackId = this.lofiTrackId) {
    this.initContext();
    if (!this.ctx) return null;
    if (this.isMuted) {
      this.isMuted = false;
      if (this.masterGain) this.masterGain.gain.setValueAtTime(0.85, this.ctx.currentTime);
    }
    this.stopBgm();
    this.stopClubMusic(false);
    this.stopLofiMusic(false);
    const track = LOFI_TRACKS.find(item => item.id === trackId) || LOFI_TRACKS[0];
    this.lofiTrackId = track.id;
    this.lofiPlaying = true;
    this.lofiStep = 0;
    const stepMs = (60 / track.bpm / 4) * 1000;

    const tick = () => {
      if (!this.lofiPlaying || !this.ctx) return;
      const t = this.ctx.currentTime;
      const i = this.lofiStep % 16;
      const bar = Math.floor(this.lofiStep / 16) % track.chords.length;
      if (!this.isMuted && this.lofiVolume > 0.01) {
        if (i === 0 || i === 8) {
          this.playLofiChord(t, track.chords[bar], (stepMs / 1000) * 7.8);
        }
        if (track.kick[i]) this.playLofiKick(t);
        if (track.snare[i]) this.playLofiBrush(t, 0.085);
        if (track.hat[i]) this.playLofiBrush(t, 0.025);
        if (track.melody[i]) {
          this.playClubSynth(t, track.melody[i], (stepMs / 1000) * 2.4, "sine", 0.045 * this.lofiVolume, 1100);
        }
      }
      this.lofiStep++;
      this.lofiTimer = setTimeout(tick, stepMs);
    };
    tick();
    return track;
  }

  stopLofiMusic(resumeOutdoorBgm = true) {
    this.lofiPlaying = false;
    if (this.lofiTimer) {
      clearTimeout(this.lofiTimer);
      this.lofiTimer = null;
    }
    if (resumeOutdoorBgm && !this.isMuted && !this.bgmPlaying && !this.clubPlaying) {
      this.startBgm();
    }
  }

  getLofiState() {
    const track = LOFI_TRACKS.find(item => item.id === this.lofiTrackId) || LOFI_TRACKS[0];
    return { playing: this.lofiPlaying, track };
  }

  toggleMute() {
    this.initContext();
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.85, this.ctx.currentTime);
    }
    if (!this.isMuted && !this.bgmPlaying && !this.clubPlaying && !this.lofiPlaying) {
      this.startBgm();
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ muted: this.isMuted }));
    } catch {
      // storage disabled fallback
    }
    return !this.isMuted;
  }
}

export const audio = new AudioEngine();
