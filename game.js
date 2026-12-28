// ============================================================
// SPACE NOODLE SHOP — CORE ENGINE (Stage 2)
// ============================================================

// 1. CONSTANTS & GLOW SETTINGS
const GLOW_SETTINGS = {
  glowScale: 0.3,
  haloAlpha: 0.2,
  pulseSpeed: 0.6,
  pulseAmount: 0.08,
  particleDensity: 0.6
};

const PALETTE = {
  spaceDeep: '#0f1030',
  spaceMid: '#1a1b4b',
  spaceLight: '#2a2d6e',
  paper: '#f6e7c8',
  noodle: '#ffd166',
  chili: '#ef476f',
  mint: '#06d6a0',
  sky: '#118ab2',
  purple: '#7b5ea7',
  pink: '#ff8fc2',
  woodDark: '#5c4a3d',
  woodLight: '#8a7766'
};

const KEYS = {
  ingredients: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
  lift: ' ',
  serve: 'Enter',
  prevTicket: 'q',
  nextTicket: 'e',
  lights: 'l',
  wipe: 'w',
  almanac: 'Tab',
  pause: 'Escape',
  pauseAlt: 'p',
  fullscreen: 'f'
};

const SAVE_KEY = 'space_noodle_shop_save_v1';
const SETTINGS_KEY = 'space_noodle_shop_settings_v1';
const DAY_DURATION = 195;

// ============================================================
// 2. AUDIO ENGINE (Web Audio API Only)
// ============================================================
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicVol = 0.7;
    this.sfxVol = 0.8;
    this.musicTimer = null;
    this.step = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.startLoFi();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur = 0.14, type = 'sine', gainVal = 0.1, slideTo = null, isMusic = false) {
    if (this.muted || !this.ctx) return;
    const vol = isMusic ? this.musicVol : this.sfxVol;
    if (vol <= 0.01) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal * vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playClick() { this.tone(520, 0.06, 'triangle', 0.08, 620); }
  playSplash() { this.tone(240, 0.16, 'sine', 0.1, 440); }
  playPerfect() {
    this.tone(587, 0.12, 'triangle', 0.11);
    setTimeout(() => this.tone(880, 0.22, 'sine', 0.12), 90);
  }
  playTip() {
    this.tone(660, 0.1, 'sine', 0.1);
    setTimeout(() => this.tone(990, 0.18, 'triangle', 0.11), 80);
  }
  playBad() { this.tone(200, 0.22, 'sawtooth', 0.08, 130); }
  playMurmur(pitch = 280) {
    this.tone(pitch, 0.1, 'triangle', 0.07, pitch * 1.15);
    setTimeout(() => this.tone(pitch * 0.92, 0.09, 'sine', 0.06), 85);
  }

  startLoFi() {
    if (this.musicTimer) return;
    const chords = [
      [220, 261.6, 329.6],
      [196, 246.9, 293.7],
      [174.6, 220, 261.6],
      [196, 246.9, 329.6]
    ];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const chord = chords[this.step % chords.length];
      chord.forEach((f) => this.tone(f, 1.4, 'sine', 0.03, null, true));
      this.step++;
    }, 1800);
  }
}

// ============================================================
// 3. DATA-DRIVEN RULE ENGINE
// ============================================================
const RuleEngine = {
  bowlsEqual(a, b) {
    if (!a || !b) return false;
    return a.brothId === b.brothId && a.tempId === b.tempId && a.noodleId === b.noodleId &&
      a.spice === b.spice && a.toppings.join(',') === b.toppings.join(',');
  },
  evaluate(rule, bowl, ctx = {}) {
    if (!rule) return true;
    const tempObj = GAME_DATA.temperatures.find((t) => t.id === bowl.tempId);
    const toppingObjs = bowl.toppings.map((id) => GAME_DATA.toppings.find((t) => t.id === id)).filter(Boolean);

    switch (rule.type) {
      case 'all': return rule.rules.every((r) => this.evaluate(r, bowl, ctx));
      case 'any': return rule.rules.some((r) => this.evaluate(r, bowl, ctx));
      case 'temp_in': return rule.values.includes(bowl.tempId);
      case 'no_steam': return tempObj ? !tempObj.steam : true;
      case 'no_topping_tag': return !toppingObjs.some((t) => t.tags.includes(rule.tag) || t.shape === rule.tag);
      case 'topping_count_exact': return bowl.toppings.length === rule.count;
      case 'unique_toppings_min': {
        const unique = new Set(bowl.toppings);
        return unique.size === bowl.toppings.length && unique.size >= rule.count;
      }
      case 'rainbow_order': {
        if (toppingObjs.length < (rule.minCount || 3)) return false;
        let lastIdx = -1;
        for (const t of toppingObjs) {
          const idx = GAME_DATA.rainbowOrder.indexOf(t.colorName);
          if (idx === -1 || idx <= lastIdx) return false;
          lastIdx = idx;
        }
        return true;
      }
      case 'match_last_bowl':
        return !ctx.lastMoongranBowl || this.bowlsEqual(bowl, ctx.lastMoongranBowl);
      case 'twin_identical':
        return !ctx.twinFirstBowl || this.bowlsEqual(bowl, ctx.twinFirstBowl);
      case 'lights_dimmed':
        return !!ctx.lightsDim;
      case 'via_tube':
        return !!ctx.useTube;
      case 'critic_dynamic':
        return ctx.criticRule ? this.evaluate(ctx.criticRule, bowl, ctx) : true;
      case 'has_broth_and_noodles':
        return !!(bowl.brothId && bowl.noodleId);
      case 'doneness_is': return bowl.doneness === rule.value;
      case 'spice_max': return bowl.spice <= rule.value;
      case 'spice_exact': return bowl.spice === rule.value;
      case 'broth_is': return bowl.brothId === rule.value;
      default: return true;
    }
  }
};

// ============================================================
// 4. INTERACTIVE TUTORIAL CONTROLLER (Sandbox)
// ============================================================
class TutorialController {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.stepIdx = 0;
    this.stuckTimer = 0;
    this.snapshot = null;
  }

  start(fromNewGame = false) {
    // Snapshot real state so tutorial never overwrites real save
    this.snapshot = {
      state: this.game.state,
      day: this.game.day,
      credits: this.game.credits,
      reputation: this.game.reputation,
      discovered: [...this.game.discoveredSpecies],
      fromNewGame
    };

    this.active = true;
    this.stepIdx = 0;
    this.stuckTimer = 0;

    // Set up clean Day 1 sandbox shift with a Glorp guest
    this.game.state = 'service';
    this.game.day = 1;
    this.game.dayTimer = DAY_DURATION;
    this.game.credits = 60;
    this.game.bowl = this.game.createEmptyBowl();
    this.game.noodleCooker.active = false;
    this.game.pendingTips = [];
    this.game.customers = [];
    this.game.selectedCustomerId = null;

    this.game.hideAllOverlays();
    document.getElementById('hud').classList.remove('hidden');
    document.getElementById('ticketRail').classList.remove('hidden');
    document.getElementById('stationBar').classList.remove('hidden');

    // Spawn guaranteed Glorp wanting Solar Miso + Stardust Ramen
    const glorp = GAME_DATA.species.find((s) => s.id === 'glorp');
    this.game.customers.push({
      id: 999,
      seat: 1,
      species: glorp,
      wantBroth: GAME_DATA.broths[0],
      wantNoodle: GAME_DATA.noodles[0],
      patience: 999,
      maxPatience: 999,
      arriveAnim: 1,
      mood: 'waiting',
      reactionText: glorp.catchphrase,
      reactionTimer: 3
    });

    this.game.refreshStationUI();
    this.game.renderTickets();
    this.game.renderTipTray();
    this.game.updateHUD();

    document.getElementById('tutorialCard').classList.remove('hidden');
    document.getElementById('tutorialHighlight').classList.remove('hidden');
    this.renderStep();
  }

  renderStep() {
    const steps = GAME_DATA.tutorialSteps;
    const step = steps[this.stepIdx];
    if (!step) {
      this.finish(true);
      return;
    }

    this.stuckTimer = 0;
    document.getElementById('tutTitle').textContent = step.title;
    document.getElementById('tutGoal').textContent = step.goal;
    document.getElementById('btnTutShowMe').classList.add('hidden');
    document.getElementById('tutArrow').classList.remove('big-hint');

    // Progress dots
    const dots = document.getElementById('tutDots');
    dots.innerHTML = '';
    steps.forEach((_, i) => {
      const d = document.createElement('span');
      d.className = 'tut-dot' + (i < this.stepIdx ? ' done' : i === this.stepIdx ? ' active' : '');
      dots.appendChild(d);
    });

    // Keycaps built dynamically from KEYS
    const keysBox = document.getElementById('tutKeys');
    keysBox.innerHTML = '';
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (isTouch || !step.keys.length) {
      const cap = document.createElement('span');
      cap.className = 'keycap';
      cap.textContent = step.touchHint;
      keysBox.appendChild(cap);
    } else {
      step.keys.forEach((kName) => {
        const cap = document.createElement('span');
        cap.className = 'keycap';
        const label = this.keyLabel(kName);
        cap.dataset.keyMatch = label.toLowerCase();
        cap.textContent = label;
        keysBox.appendChild(cap);
      });
    }

    // Open sandbox Prep modal automatically for steps 10 & 11
    if (step.id === 'prep' || step.id === 'upgrade') {
      this.game.openPrepSandbox(step.id);
    } else if (step.id !== 'almanac') {
      document.getElementById('prepOverlay').classList.add('hidden');
    }

    this.updateHighlight();
  }

  keyLabel(kName) {
    if (kName === 'lift') return 'Space';
    if (kName === 'serve') return KEYS.serve;
    if (kName === 'prevTicket') return KEYS.prevTicket.toUpperCase();
    if (kName === 'nextTicket') return KEYS.nextTicket.toUpperCase();
    if (kName === 'almanac') return KEYS.almanac;
    if (kName.startsWith('ing')) return KEYS.ingredients[Number(kName.slice(3)) - 1];
    return kName;
  }

  notifyAction(actionId) {
    if (!this.active) return;
    const step = GAME_DATA.tutorialSteps[this.stepIdx];
    if (!step) return;
    if (step.id === actionId) {
      this.game.audio.playPerfect();
      this.stepIdx++;
      this.renderStep();
    }
  }

  showMeDemo() {
    const step = GAME_DATA.tutorialSteps[this.stepIdx];
    if (!step) return;
    switch (step.id) {
      case 'ticket':
        this.game.selectedCustomerId = this.game.customers[0]?.id || null;
        this.game.renderTickets();
        this.notifyAction('ticket');
        break;
      case 'broth':
        this.game.selectBroth('solar_miso');
        break;
      case 'temp':
        this.game.bowl.tempId = 'cool';
        this.game.refreshStationUI();
        this.notifyAction('temp');
        break;
      case 'noodles':
        this.game.bowl.noodleId = 'stardust_ramen';
        this.game.bowl.doneness = 'perfect';
        this.game.noodleCooker.active = false;
        this.game.refreshStationUI();
        this.notifyAction('noodles');
        break;
      case 'toppings':
        this.game.addTopping('space_scallions');
        break;
      case 'spice':
        this.game.shiftSpice(1);
        break;
      case 'serve':
        this.game.serveCurrentBowl();
        break;
      case 'tip':
        if (this.game.pendingTips[0]) this.game.collectTip(this.game.pendingTips[0].id);
        break;
      case 'almanac':
        this.game.openAlmanac();
        break;
      case 'prep':
        this.notifyAction('prep');
        break;
      case 'upgrade':
        this.notifyAction('upgrade');
        break;
    }
  }

  update(dt) {
    if (!this.active) return;
    this.stuckTimer += dt;
    if (this.stuckTimer >= 10) {
      document.getElementById('tutArrow').classList.add('big-hint');
    }
    if (this.stuckTimer >= 25) {
      document.getElementById('btnTutShowMe').classList.remove('hidden');
    }
    this.updateHighlight();
  }

  updateHighlight() {
    const step = GAME_DATA.tutorialSteps[this.stepIdx];
    const ring = document.getElementById('tutRing');
    const arrow = document.getElementById('tutArrow');
    const edge = document.getElementById('tutEdgeArrow');
    if (!step) return;

    const el = document.querySelector(step.target);
    if (!el) {
      ring.style.display = 'none';
      arrow.style.display = 'none';
      return;
    }

    const rect = el.getBoundingClientRect();
    const offScreen = rect.right < 0 || rect.left > window.innerWidth || rect.bottom < 0 || rect.top > window.innerHeight;
    if (offScreen) {
      ring.style.display = 'none';
      arrow.style.display = 'none';
      edge.classList.remove('hidden');
      return;
    }

    edge.classList.add('hidden');
    ring.style.display = 'block';
    arrow.style.display = 'block';
    ring.style.left = `${rect.left - 4}px`;
    ring.style.top = `${rect.top - 4}px`;
    ring.style.width = `${rect.width + 8}px`;
    ring.style.height = `${rect.height + 8}px`;

    arrow.style.left = `${rect.left + rect.width / 2}px`;
    arrow.style.top = `${Math.max(8, rect.top - 36)}px`;
  }

  finish(completed) {
    this.active = false;
    document.getElementById('tutorialCard').classList.add('hidden');
    document.getElementById('tutorialHighlight').classList.add('hidden');
    document.getElementById('prepOverlay').classList.add('hidden');
    document.getElementById('almanacOverlay').classList.add('hidden');

    const dontAsk = document.getElementById('chkTutDontAsk').checked;
    if (completed || dontAsk) {
      this.game.settings.tutorialDone = true;
      this.game.saveSettings();
    }

    // Restore snapshot safely
    if (this.snapshot) {
      if (this.snapshot.fromNewGame) {
        this.game.day = 1;
        this.game.credits = 50;
        this.game.reputation = 2.0;
        this.game.startServiceDay();
      } else {
        this.game.day = this.snapshot.day;
        this.game.credits = this.snapshot.credits;
        this.game.reputation = this.snapshot.reputation;
        this.game.discoveredSpecies = new Set(this.snapshot.discovered);
        if (this.snapshot.state === 'menu') {
          this.game.showMainMenu();
        } else {
          this.game.startServiceDay();
        }
      }
      this.snapshot = null;
    }
  }
}

// ============================================================
// 5. MAIN GAME CLASS
// ============================================================
class SpaceNoodleGame {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.audio = new AudioEngine();
    this.tutorial = new TutorialController(this);

    this.state = 'menu'; // menu | service | receipt
    this.time = 0;
    this.lastFrame = 0;
    this.dpr = 1;
    this.w = 1280;
    this.h = 720;

    // Performance Monitor
    this.fpsSamples = [];
    this.lowPerfAuto = false;

    // Settings
    this.settings = this.loadSettings();

    // Shop & Day State
    this.day = 1;
    this.dayTimer = DAY_DURATION;
    this.credits = 50;
    this.gems = 0;
    this.rentDiscount = 0;
    this.reputation = 2.0;
    this.lightsDim = false;
    this.useTube = false;
    this.streak = 0;
    this.botBuffTimer = 0;
    this.luckyCharms = 0;
    this.discoveredSpecies = new Set();
    this.tipHistory = {};
    this.postcards = [];
    this.recipeCards = [];
    this.lastMoongranBowl = null;
    this.almanacTab = 'species';
    this.dayReviews = [];
    this.dayStats = this.emptyStats();

    // Bowl & Stations
    this.bowl = this.createEmptyBowl();
    this.noodleCooker = {
      active: false,
      noodleId: null,
      progress: 0,
      duration: 3.2,
      sweetStart: 0.56,
      sweetEnd: 0.78
    };

    // Customers, Tickets & Collectible Tips
    this.customers = [];
    this.pendingTips = [];
    this.nextCustomerId = 1;
    this.selectedCustomerId = null;
    this.spawnTimer = 2.5;
    this.maxSeats = 3;

    // Visual effects
    this.stars = [];
    this.ships = [];
    this.steamParticles = [];
    this.popups = [];
    this.dragTopping = null;
    this.pointer = { x: 0, y: 0 };

    this.initSpaceBackdrop();
    this.bindUI();
    this.bindInput();
    this.applySettings();
    this.checkContinueButton();
    this.resize();
    this.loop(0);
  }

  emptyStats() {
    return { served: 0, perfect: 0, sales: 0, tips: 0, repDelta: 0 };
  }

  createEmptyBowl() {
    return { brothId: null, tempId: 'warm', noodleId: null, doneness: null, toppings: [], spice: 0 };
  }

  initSpaceBackdrop() {
    this.stars = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.62,
      r: 0.8 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 1.6
    }));
    this.ships = Array.from({ length: 3 }, (_, i) => ({
      x: Math.random(),
      y: 0.14 + i * 0.13,
      speed: 0.015 + Math.random() * 0.02,
      size: 10 + Math.random() * 8
    }));
  }

  // ----------------------------------------------------------
  // FREEZE-ON-OVERLAY RULE
  // ----------------------------------------------------------
  isFrozen() {
    const overlayIds = ['pauseOverlay', 'settingsOverlay', 'almanacOverlay', 'prepOverlay', 'infoOverlay', 'receiptOverlay'];
    return overlayIds.some((id) => !document.getElementById(id).classList.contains('hidden'));
  }

  hideAllOverlays() {
    ['mainMenu', 'pauseOverlay', 'settingsOverlay', 'almanacOverlay', 'prepOverlay', 'infoOverlay', 'receiptOverlay'].forEach((id) => {
      document.getElementById(id).classList.add('hidden');
    });
  }

  isLowGraphics() {
    if (this.settings.graphics === 'low') return true;
    if (this.settings.graphics === 'high') return false;
    return this.lowPerfAuto;
  }

  // ----------------------------------------------------------
  // SAVE / LOAD & SETTINGS
  // ----------------------------------------------------------
  loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) return { musicVol: 70, sfxVol: 80, graphics: 'auto', relaxed: false, reduceMotion: false, highContrast: false, textSize: 100, tutorialDone: false, ...JSON.parse(raw) };
    } catch (_) {}
    return { musicVol: 70, sfxVol: 80, graphics: 'auto', relaxed: false, reduceMotion: false, highContrast: false, textSize: 100, tutorialDone: false };
  }

  saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings)); } catch (_) {}
  }

  applySettings() {
    this.audio.musicVol = this.settings.musicVol / 100;
    this.audio.sfxVol = this.settings.sfxVol / 100;
    document.body.classList.toggle('reduce-motion', !!this.settings.reduceMotion);
    document.body.classList.toggle('high-contrast', !!this.settings.highContrast);
    document.documentElement.style.setProperty('--text-scale', String((this.settings.textSize || 100) / 100));

    // Sync inputs
    document.getElementById('setMusicVol').value = this.settings.musicVol;
    document.getElementById('setSfxVol').value = this.settings.sfxVol;
    document.getElementById('setGraphics').value = this.settings.graphics;
    document.getElementById('setRelaxed').checked = !!this.settings.relaxed;
    document.getElementById('setReduceMotion').checked = !!this.settings.reduceMotion;
    document.getElementById('setHighContrast').checked = !!this.settings.highContrast;
    document.getElementById('setTextSize').value = this.settings.textSize;

    if (this.state === 'service') this.renderTickets();
  }

  saveGame() {
    if (this.tutorial.active) return; // Never overwrite real save from tutorial sandbox
    try {
      const payload = {
        day: this.day,
        credits: this.credits,
        gems: this.gems,
        reputation: this.reputation,
        discoveredSpecies: [...this.discoveredSpecies],
        tipHistory: this.tipHistory,
        postcards: this.postcards,
        recipeCards: this.recipeCards,
        lastMoongranBowl: this.lastMoongranBowl,
        luckyCharms: this.luckyCharms
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      this.checkContinueButton();
    } catch (_) {}
  }

  loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const data = JSON.parse(raw);
      this.day = data.day || 1;
      this.credits = data.credits ?? 50;
      this.reputation = data.reputation ?? 2.0;
      this.gems = data.gems || 0;
      this.discoveredSpecies = new Set(data.discoveredSpecies || []);
      this.tipHistory = data.tipHistory || {};
      this.postcards = data.postcards || [];
      this.recipeCards = data.recipeCards || [];
      this.lastMoongranBowl = data.lastMoongranBowl || null;
      this.luckyCharms = data.luckyCharms || 0;
      return true;
    } catch (_) {
      return false;
    }
  }

  checkContinueButton() {
    const hasSave = !!localStorage.getItem(SAVE_KEY);
    document.getElementById('btnContinue').disabled = !hasSave;
  }

  // ----------------------------------------------------------
  // UI BINDING
  // ----------------------------------------------------------
  bindUI() {
    document.querySelectorAll('.key-hint').forEach((el) => {
      const k = el.dataset.key;
      if (k === 'lift') el.textContent = '[Space]';
      if (k === 'serve') el.textContent = `[${KEYS.serve}]`;
    });

    // Main Menu
    document.getElementById('btnNewGame').addEventListener('click', () => {
      this.audio.init();
      this.audio.playClick();
      if (!this.settings.tutorialDone) {
        this.tutorial.start(true);
      } else {
        this.startNewGame();
      }
    });

    document.getElementById('btnContinue').addEventListener('click', () => {
      this.audio.init();
      this.audio.playClick();
      if (this.loadGame()) this.startServiceDay();
    });

    document.getElementById('btnHowToPlay').addEventListener('click', () => {
      this.audio.init();
      this.audio.playClick();
      this.tutorial.start(false);
    });

    document.getElementById('btnAlmanac').addEventListener('click', () => {
      this.audio.init();
      this.openAlmanac();
    });

    document.getElementById('btnSettings').addEventListener('click', () => {
      this.audio.init();
      document.getElementById('settingsOverlay').classList.remove('hidden');
    });

    document.getElementById('btnCredits').addEventListener('click', () => {
      this.audio.init();
      this.showInfo('Credits', '<b>Space Noodle Shop: Nebula Noodles</b><br>Built with HTML5 Canvas, Vanilla JS & Web Audio API.<br>Dedicated to Uncle Ladle and every hungry traveler in the sector.');
    });

    document.getElementById('btnCloseInfo').addEventListener('click', () => {
      document.getElementById('infoOverlay').classList.add('hidden');
    });

    // Pause Menu
    document.getElementById('btnPause').addEventListener('click', () => this.togglePause());
    document.getElementById('btnResume').addEventListener('click', () => this.togglePause(false));
    document.getElementById('btnPauseTutorial').addEventListener('click', () => {
      document.getElementById('pauseOverlay').classList.add('hidden');
      this.tutorial.start(false);
    });
    document.getElementById('btnPauseSettings').addEventListener('click', () => {
      document.getElementById('settingsOverlay').classList.remove('hidden');
    });
    document.getElementById('btnPauseMenu').addEventListener('click', () => {
      this.saveGame();
      this.showMainMenu();
    });

    // Settings
    const bindSet = (id, key, isCheck = false, isNum = false) => {
      document.getElementById(id).addEventListener('input', (e) => {
        this.settings[key] = isCheck ? e.target.checked : isNum ? Number(e.target.value) : e.target.value;
        this.saveSettings();
        this.applySettings();
      });
    };
    bindSet('setMusicVol', 'musicVol', false, true);
    bindSet('setSfxVol', 'sfxVol', false, true);
    bindSet('setGraphics', 'graphics');
    bindSet('setRelaxed', 'relaxed', true);
    bindSet('setReduceMotion', 'reduceMotion', true);
    bindSet('setHighContrast', 'highContrast', true);
    bindSet('setTextSize', 'textSize', false, true);

    document.getElementById('btnSetFullscreen').addEventListener('click', () => this.toggleFullscreen());
    document.getElementById('btnCloseSettings').addEventListener('click', () => {
      document.getElementById('settingsOverlay').classList.add('hidden');
    });

    // Almanac & Prep
    document.getElementById('btnAlmanacHud').addEventListener('click', () => this.openAlmanac());
    document.getElementById('btnCloseAlmanac').addEventListener('click', () => {
      document.getElementById('almanacOverlay').classList.add('hidden');
    });
    document.getElementById('btnClosePrep').addEventListener('click', () => {
      document.getElementById('prepOverlay').classList.add('hidden');
    });

    // Tutorial buttons
    document.getElementById('btnTutBack').addEventListener('click', () => {
      this.tutorial.stepIdx = Math.max(0, this.tutorial.stepIdx - 1);
      this.tutorial.renderStep();
    });
    document.getElementById('btnTutRetry').addEventListener('click', () => this.tutorial.renderStep());
    document.getElementById('btnTutSkip').addEventListener('click', () => {
      this.tutorial.stepIdx++;
      this.tutorial.renderStep();
    });
    document.getElementById('btnTutShowMe').addEventListener('click', () => this.tutorial.showMeDemo());
    document.getElementById('btnTutExit').addEventListener('click', () => this.tutorial.finish(false));

    // Receipt buttons
    document.getElementById('btnNextDay').addEventListener('click', () => {
      this.audio.playClick();
      this.day++;
      this.saveGame();
      this.startServiceDay();
    });
    document.getElementById('btnBackMenu').addEventListener('click', () => {
      this.audio.playClick();
      this.saveGame();
      this.showMainMenu();
    });

    // HUD buttons
    document.getElementById('btnMute').addEventListener('click', (e) => {
      this.audio.init();
      const m = this.audio.toggleMute();
      e.target.textContent = m ? '🔇' : '🔊';
    });
    document.getElementById('btnLights').addEventListener('click', () => {
      this.audio.init();
      this.lightsDim = !this.lightsDim;
      this.audio.playClick();
    });
    document.getElementById('btnFullscreen').addEventListener('click', () => this.toggleFullscreen());

    // Build Station Buttons
    const brothBox = document.getElementById('brothButtons');
    GAME_DATA.broths.forEach((b, idx) => {
      const btn = document.createElement('button');
      btn.className = 'item-btn';
      btn.dataset.id = b.id;
      btn.innerHTML = `<span>${b.icon} ${b.short}</span><span class="item-tag">[${KEYS.ingredients[idx]}]</span>`;
      btn.addEventListener('click', () => this.selectBroth(b.id));
      brothBox.appendChild(btn);
    });

    const noodleBox = document.getElementById('noodleButtons');
    GAME_DATA.noodles.forEach((n, idx) => {
      const btn = document.createElement('button');
      btn.className = 'item-btn';
      btn.dataset.id = n.id;
      btn.innerHTML = `<span>${n.icon} ${n.short}</span><span class="item-tag">[${KEYS.ingredients[idx + 3]}]</span>`;
      btn.addEventListener('click', () => this.startNoodleCook(n.id));
      noodleBox.appendChild(btn);
    });

    const toppingBox = document.getElementById('toppingButtons');
    GAME_DATA.toppings.forEach((t) => {
      const btn = document.createElement('button');
      btn.className = 'item-btn';
      btn.dataset.id = t.id;
      btn.innerHTML = `<span>${t.icon} ${t.short}</span><span class="item-tag"><span class="color-dot" style="background:${t.color}"></span>${t.shape}</span>`;
      btn.addEventListener('click', () => this.addTopping(t.id));
      btn.addEventListener('pointerdown', (e) => {
        this.dragTopping = { id: t.id, icon: t.icon, x: e.clientX, y: e.clientY };
      });
      toppingBox.appendChild(btn);
    });

    document.getElementById('btnTempDown').addEventListener('click', () => this.shiftTemp(-1));
    document.getElementById('btnTempUp').addEventListener('click', () => this.shiftTemp(1));
    document.getElementById('btnSpiceDown').addEventListener('click', () => this.shiftSpice(-1));
    document.getElementById('btnSpiceUp').addEventListener('click', () => this.shiftSpice(1));
    document.getElementById('btnCookLift').addEventListener('click', () => this.handleCookOrLift());
    document.getElementById('btnTrash').addEventListener('click', () => {
      this.bowl = this.createEmptyBowl();
      this.audio.playClick();
      this.refreshStationUI();
    });
    document.getElementById('btnTube')?.addEventListener('click', () => {
      this.audio.init();
      this.useTube = !this.useTube;
      document.getElementById('btnTube')?.classList.toggle('active', this.useTube);
      this.audio.playClick();
    });
    document.getElementById('tabAlmSpecies')?.addEventListener('click', () => {
      this.almanacTab = 'species';
      this.openAlmanac();
    });
    document.getElementById('tabAlmLoot')?.addEventListener('click', () => {
      this.almanacTab = 'loot';
      this.openAlmanac();
    });
    document.getElementById('btnServe').addEventListener('click', () => this.serveCurrentBowl());
  }

  bindInput() {
    window.addEventListener('resize', () => {
      this.resize();
      if (this.tutorial.active) this.tutorial.updateHighlight();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'service') {
        this.saveGame();
      }
    });

    window.addEventListener('pointermove', (e) => {
      this.pointer.x = e.clientX;
      this.pointer.y = e.clientY;
      if (this.dragTopping) {
        this.dragTopping.x = e.clientX;
        this.dragTopping.y = e.clientY;
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (this.dragTopping) {
        if (e.clientY > this.h * 0.42 && e.clientY < this.h * 0.78) {
          this.addTopping(this.dragTopping.id);
        }
        this.dragTopping = null;
      }
    });

    // Live keycap illumination for tutorial
    const toggleKeycap = (key, pressed) => {
      const k = key === ' ' ? 'space' : key.toLowerCase();
      document.querySelectorAll('.keycap').forEach((el) => {
        if (el.dataset.keyMatch === k) el.classList.toggle('pressed', pressed);
      });
    };

    window.addEventListener('keyup', (e) => toggleKeycap(e.key, false));

    window.addEventListener('keydown', (e) => {
      toggleKeycap(e.key, true);
      const key = e.key;

      if (key === KEYS.pause || key.toLowerCase() === KEYS.pauseAlt) {
        if (this.state === 'service') {
          e.preventDefault();
          this.togglePause();
        }
        return;
      }

      if (key === KEYS.almanac && this.state === 'service') {
        e.preventDefault();
        const ov = document.getElementById('almanacOverlay');
        if (ov.classList.contains('hidden')) this.openAlmanac();
        else ov.classList.add('hidden');
        return;
      }

      if (this.state !== 'service' || this.isFrozen()) return;
      this.audio.init();

      if (key === KEYS.lift) {
        e.preventDefault();
        this.handleCookOrLift();
      } else if (key === KEYS.serve) {
        e.preventDefault();
        this.serveCurrentBowl();
      } else if (key.toLowerCase() === KEYS.prevTicket) {
        this.cycleTicket(-1);
      } else if (key.toLowerCase() === KEYS.nextTicket) {
        this.cycleTicket(1);
      } else if (key.toLowerCase() === KEYS.lights) {
        this.lightsDim = !this.lightsDim;
      } else if (key.toLowerCase() === KEYS.fullscreen) {
        this.toggleFullscreen();
      } else {
        const idx = KEYS.ingredients.indexOf(key);
        if (idx >= 0 && idx < 3 && GAME_DATA.broths[idx]) {
          this.selectBroth(GAME_DATA.broths[idx].id);
        } else if (idx >= 3 && idx < 5 && GAME_DATA.noodles[idx - 3]) {
          this.startNoodleCook(GAME_DATA.noodles[idx - 3].id);
        } else if (idx >= 5 && GAME_DATA.toppings[idx - 5]) {
          this.addTopping(GAME_DATA.toppings[idx - 5].id);
        }
      }
    });
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  }

  togglePause(force) {
    const ov = document.getElementById('pauseOverlay');
    const show = typeof force === 'boolean' ? force : ov.classList.contains('hidden');
    ov.classList.toggle('hidden', !show);
  }

  openAlmanac() {
    const list = document.getElementById('almanacList');
    list.innerHTML = '';
    const tabSp = document.getElementById('tabAlmSpecies');
    if (tabSp) {
      tabSp.textContent = `Species (${this.discoveredSpecies.size}/${GAME_DATA.species.length})`;
      tabSp.classList.toggle('active', this.almanacTab === 'species');
    }
    document.getElementById('tabAlmLoot')?.classList.toggle('active', this.almanacTab === 'loot');

    if (this.almanacTab === 'species') {
      GAME_DATA.species.forEach((sp) => {
        const known = this.discoveredSpecies.has(sp.id) || this.settings.relaxed;
        const tips = this.tipHistory[sp.id] || 0;
        let extra = '';
        if (sp.id === 'moongran' && this.lastMoongranBowl) {
          extra = `<br><small>Last bowl: ${this.lastMoongranBowl.brothId}, ${this.lastMoongranBowl.noodleId}, ${this.lastMoongranBowl.tempId}, Spice ${this.lastMoongranBowl.spice}</small>`;
        }
        const row = document.createElement('div');
        row.className = 'almanac-entry';
        row.innerHTML = `
          <div class="almanac-silhouette ${known ? '' : 'locked'}" style="background:${known ? sp.color : '#222'}">${known ? sp.hintIcon : '?'}</div>
          <div style="flex:1">
            <strong>${known ? sp.name : 'Undiscovered Species'}</strong> <small>(Tips: ${tips})</small><br>
            <span>${known ? sp.rule.summary : 'Serve a successful bowl to record their rule.'}</span>${extra}
          </div>
        `;
        list.appendChild(row);
      });
    } else {
      const items = [
        `💎 Gems: ${this.gems} | 🍀 Lucky Charms: ${this.luckyCharms}`,
        ...this.postcards.map((p) => '📮 ' + p),
        ...this.recipeCards.map((r) => '📜 ' + r)
      ];
      items.forEach((txt) => {
        const row = document.createElement('div');
        row.className = 'almanac-entry';
        row.textContent = txt;
        list.appendChild(row);
      });
    }
    document.getElementById('almanacOverlay').classList.remove('hidden');
    this.tutorial.notifyAction('almanac');
  }

  openPrepSandbox(mode) {
    const box = document.getElementById('prepItems');
    box.innerHTML = '';
    if (mode === 'prep') {
      document.getElementById('prepTitle').textContent = 'Morning Prep — Stock';
      box.innerHTML = `
        <div class="prep-entry">
          <div><strong>☀️ Solar Miso Crate (+10)</strong><br><small>Cost: ◈ 12</small></div>
          <button class="primary-btn small-btn prep-buy-stock">Buy Stock</button>
        </div>
      `;
      box.querySelector('.prep-buy-stock').addEventListener('click', () => {
        this.credits = Math.max(0, this.credits - 12);
        this.updateHUD();
        this.tutorial.notifyAction('prep');
      });
    } else {
      document.getElementById('prepTitle').textContent = 'Stall Upgrades';
      box.innerHTML = `
        <div class="prep-entry">
          <div><strong>❄️ Frost-Boost Chiller</strong><br><small>Faster cooling • Cost: ◈ 20</small></div>
          <button class="primary-btn small-btn prep-buy-upgrade">Buy Upgrade</button>
        </div>
      `;
      box.querySelector('.prep-buy-upgrade').addEventListener('click', () => {
        this.credits = Math.max(0, this.credits - 20);
        this.updateHUD();
        this.tutorial.notifyAction('upgrade');
      });
    }
    document.getElementById('prepOverlay').classList.remove('hidden');
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * this.dpr);
    this.canvas.height = Math.floor(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  showInfo(title, html) {
    document.getElementById('infoTitle').textContent = title;
    document.getElementById('infoBody').innerHTML = html;
    document.getElementById('infoOverlay').classList.remove('hidden');
  }

  // ----------------------------------------------------------
  // GAME FLOW
  // ----------------------------------------------------------
  startNewGame() {
    this.day = 1;
    this.credits = 50;
    this.reputation = 2.0;
    this.streak = 0;
    this.discoveredSpecies = new Set();
    this.saveGame();
    this.startServiceDay();
  }

  showMainMenu() {
    this.state = 'menu';
    this.hideAllOverlays();
    document.getElementById('mainMenu').classList.remove('hidden');
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('ticketRail').classList.add('hidden');
    document.getElementById('stationBar').classList.add('hidden');
    document.getElementById('tipTray').classList.add('hidden');
    this.checkContinueButton();
  }

  startServiceDay() {
    this.state = 'service';
    this.dayTimer = DAY_DURATION;
    this.dayStats = this.emptyStats();
    this.dayReviews = [];
    this.customers = [];
    this.pendingTips = [];
    this.selectedCustomerId = null;
    this.spawnTimer = 1.4;
    this.bowl = this.createEmptyBowl();
    this.noodleCooker.active = false;

    this.hideAllOverlays();
    document.getElementById('hud').classList.remove('hidden');
    document.getElementById('ticketRail').classList.remove('hidden');
    document.getElementById('stationBar').classList.remove('hidden');

    this.refreshStationUI();
    this.renderTickets();
    this.renderTipTray();
    this.updateHUD();
  }

  endServiceDay() {
    this.state = 'receipt';
    this.saveGame();
    document.getElementById('recDay').textContent = this.day;
    document.getElementById('receiptLines').innerHTML = `
      <div class="receipt-row"><span>Bowls Served</span><b>${this.dayStats.served}</b></div>
      <div class="receipt-row"><span>Perfect Bowls</span><b>${this.dayStats.perfect}</b></div>
      <div class="receipt-row"><span>Bowl Sales</span><b>◈ ${this.dayStats.sales}</b></div>
      <div class="receipt-row"><span>Alien Tips</span><b>◈ ${this.dayStats.tips}</b></div>
      <div class="receipt-row"><span>Total Credits</span><b>◈ ${this.credits}</b></div>
      <div class="receipt-row"><span>Reputation</span><b>★ ${this.reputation.toFixed(1)}</b></div>
      ${this.dayReviews.length ? `<div class="review-box">“${this.dayReviews[this.dayReviews.length - 1]}”</div>` : ''}
    `;
    document.getElementById('receiptOverlay').classList.remove('hidden');
  }

  // ----------------------------------------------------------
  // BOWL & STATIONS
  // ----------------------------------------------------------
  selectBroth(id) {
    this.audio.init();
    this.bowl.brothId = id;
    this.audio.playSplash();
    this.refreshStationUI();
    this.tutorial.notifyAction('broth');
  }

  shiftTemp(dir) {
    this.audio.init();
    const list = GAME_DATA.temperatures;
    const idx = list.findIndex((t) => t.id === this.bowl.tempId);
    const next = Math.max(0, Math.min(list.length - 1, idx + dir));
    this.bowl.tempId = list[next].id;
    this.audio.playClick();
    this.refreshStationUI();
    if (this.bowl.tempId === 'cool' || this.bowl.tempId === 'frozen') {
      this.tutorial.notifyAction('temp');
    }
  }

  startNoodleCook(id) {
    this.audio.init();
    const n = GAME_DATA.noodles.find((x) => x.id === id);
    if (!n) return;
    const relaxedBonus = this.settings.relaxed || this.tutorial.active ? 0.08 : 0;
    this.noodleCooker = {
      active: true,
      noodleId: n.id,
      progress: 0,
      duration: n.cookTime,
      sweetStart: Math.max(0.2, n.sweetStart - relaxedBonus),
      sweetEnd: Math.min(0.92, n.sweetEnd + relaxedBonus)
    };
    this.audio.playSplash();
    this.refreshStationUI();
  }

  handleCookOrLift() {
    this.audio.init();
    if (!this.noodleCooker.active) {
      this.startNoodleCook(GAME_DATA.noodles[0].id);
      return;
    }
    const p = this.noodleCooker.progress;
    let doneness = 'raw';
    if (p >= this.noodleCooker.sweetStart && p <= this.noodleCooker.sweetEnd) {
      doneness = 'perfect';
      this.audio.playPerfect();
    } else if (p > this.noodleCooker.sweetEnd) {
      doneness = 'soft';
      this.audio.playSplash();
    } else if (p >= this.noodleCooker.sweetStart - 0.16) {
      doneness = 'al_dente';
      this.audio.playSplash();
    } else {
      doneness = 'raw';
      this.audio.playBad();
    }
    this.bowl.noodleId = this.noodleCooker.noodleId;
    this.bowl.doneness = doneness;
    this.noodleCooker.active = false;
    this.spawnPopup(`Noodles: ${doneness.toUpperCase()}`, this.w * 0.5, this.h * 0.56, doneness === 'perfect' ? PALETTE.mint : PALETTE.noodle);
    this.refreshStationUI();
    if (doneness === 'perfect') this.tutorial.notifyAction('noodles');
  }

  addTopping(id) {
    this.audio.init();
    if (this.bowl.toppings.length >= 6) return;
    this.bowl.toppings.push(id);
    this.audio.playClick();
    this.refreshStationUI();
    this.tutorial.notifyAction('toppings');
  }

  shiftSpice(dir) {
    this.audio.init();
    this.bowl.spice = Math.max(0, Math.min(5, this.bowl.spice + dir));
    this.audio.playClick();
    this.refreshStationUI();
    if (this.bowl.spice > 0) this.tutorial.notifyAction('spice');
  }

  refreshStationUI() {
    document.querySelectorAll('#brothButtons .item-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.id === this.bowl.brothId);
    });
    document.querySelectorAll('#noodleButtons .item-btn').forEach((b) => {
      const activeId = this.noodleCooker.active ? this.noodleCooker.noodleId : this.bowl.noodleId;
      b.classList.toggle('active', b.dataset.id === activeId);
    });
    const temp = GAME_DATA.temperatures.find((t) => t.id === this.bowl.tempId);
    document.getElementById('tempReadout').textContent = `${temp.icon} ${temp.label}`;
    document.getElementById('spiceReadout').textContent = `🌶 ${this.bowl.spice}`;
    document.getElementById('btnCookLift').textContent = this.noodleCooker.active ? 'LIFT NOW!' : 'Cook / Lift';
    if (this.state === 'service') this.renderTickets();
  }

  // ----------------------------------------------------------
  // CUSTOMERS, TIPS & SERVING
  // ----------------------------------------------------------
  spawnCustomer() {
    if (this.tutorial.active) return;
    const occupied = new Set(this.customers.map((c) => c.seat));
    let seat = -1;
    for (let i = 0; i < this.maxSeats; i++) {
      if (!occupied.has(i)) { seat = i; break; }
    }
    if (seat === -1) return;

    const sp = GAME_DATA.species[Math.floor(Math.random() * GAME_DATA.species.length)];
    const wantBroth = sp.fixedBroth
      ? (GAME_DATA.broths.find((b) => b.id === sp.fixedBroth) || GAME_DATA.broths[0])
      : GAME_DATA.broths[Math.floor(Math.random() * GAME_DATA.broths.length)];
    const wantNoodle = GAME_DATA.noodles[Math.floor(Math.random() * GAME_DATA.noodles.length)];
    const criticRule = sp.id === 'zorblax' ? GAME_DATA.criticRules[Math.floor(Math.random() * GAME_DATA.criticRules.length)] : null;

    const cust = {
      id: this.nextCustomerId++,
      seat,
      species: sp,
      wantBroth,
      wantNoodle,
      patience: sp.patience,
      maxPatience: sp.patience,
      arriveAnim: 0,
      mood: 'waiting',
      reactionText: criticRule ? criticRule.text : sp.catchphrase,
      reactionTimer: 2.5,
      ghostTimer: sp.id === 'chrono' ? 18 : 0,
      bowlsNeeded: sp.id === 'hivetwins' ? 2 : 1,
      twinFirstBowl: null,
      criticRule
    };
    this.customers.push(cust);
    if (!this.selectedCustomerId) this.selectedCustomerId = cust.id;
    this.audio.playMurmur(sp.voicePitch);
    this.renderTickets();
  }

  cycleTicket(dir) {
    if (!this.customers.length) return;
    const idx = this.customers.findIndex((c) => c.id === this.selectedCustomerId);
    const next = (idx + dir + this.customers.length) % this.customers.length;
    this.selectedCustomerId = this.customers[next].id;
    this.renderTickets();
    this.tutorial.notifyAction('ticket');
  }

  serveCurrentBowl() {
    this.audio.init();
    const cust = this.customers.find((c) => c.id === this.selectedCustomerId) || this.customers[0];
    if (!cust) {
      this.spawnPopup('No customer waiting!', this.w * 0.5, this.h * 0.5, PALETTE.chili);
      return;
    }
    if (!this.bowl.brothId || !this.bowl.noodleId) {
      this.spawnPopup('Add Broth & Noodles first!', this.w * 0.5, this.h * 0.5, PALETTE.chili);
      this.audio.playBad();
      return;
    }

    const evalCtx = {
      lightsDim: this.lightsDim,
      useTube: this.useTube,
      lastMoongranBowl: this.lastMoongranBowl,
      twinFirstBowl: cust.twinFirstBowl,
      criticRule: cust.criticRule
    };
    const ruleOk = RuleEngine.evaluate(cust.species.rule, this.bowl, evalCtx);
    const brothOk = this.bowl.brothId === cust.wantBroth.id;
    const noodleOk = this.bowl.noodleId === cust.wantNoodle.id;
    const donenessObj = GAME_DATA.doneness.find((d) => d.id === this.bowl.doneness) || { score: 50 };
    const speedBonus = Math.round((cust.patience / cust.maxPatience) * 10);
    const streakBonus = Math.min(10, this.streak * 2);

    let score = 0;
    if (ruleOk) score += 45;
    if (brothOk) score += 12;
    if (noodleOk) score += 12;
    score += Math.round(donenessObj.score * 0.21) + speedBonus + streakBonus;
    score = Math.min(100, score);
    const stars = Math.max(1, Math.min(5, Math.round(score / 20)));

    const seatX = this.getSeatX(cust.seat);
    const seatY = this.h * 0.44;

    if (cust.species.id === 'hivetwins' && cust.bowlsNeeded === 2 && ruleOk) {
      cust.twinFirstBowl = JSON.parse(JSON.stringify(this.bowl));
      cust.bowlsNeeded = 1;
      this.spawnPopup('1/2 Ready! Make an identical 2nd bowl!', seatX, seatY - 45, PALETTE.pink);
      this.bowl = this.createEmptyBowl();
      this.refreshStationUI();
      this.renderTickets();
      return;
    }

    if (ruleOk && score >= 60) {
      this.streak++;
      this.discoveredSpecies.add(cust.species.id);
      this.tipHistory[cust.species.id] = (this.tipHistory[cust.species.id] || 0) + 1;
      if (cust.species.id === 'moongran') {
        this.lastMoongranBowl = JSON.parse(JSON.stringify(this.bowl));
      }

      const basePay = cust.species.basePay;
      this.credits += basePay;
      const repGain = cust.species.id === 'zorblax' ? 0.45 : 0.15;
      this.reputation = Math.min(5, this.reputation + repGain);
      this.dayStats.served++;
      if (score >= 90) this.dayStats.perfect++;
      this.dayStats.sales += basePay;
      this.dayStats.repDelta += repGain;
      this.dayReviews.push(`${cust.species.name} (${'★'.repeat(stars)}): ${cust.species.likeLine}`);

      this.audio.playTip();
      this.spawnPopup(`${'★'.repeat(stars)} ${score}%  +${basePay} ◈`, seatX, seatY - 54, PALETTE.mint);
      this.spawnPopup(cust.species.likeLine, seatX, seatY - 26, PALETTE.noodle);

      let tipObj = { id: Date.now() + Math.random(), kind: 'credits', amount: Math.round(basePay * 0.3), label: `✨ +${Math.round(basePay * 0.3)} ◈` };
      const tt = cust.species.tipType;
      if (tt === 'sparkle_credits') tipObj = { ...tipObj, amount: Math.round(basePay * 0.5), label: `❄️ +${Math.round(basePay * 0.5)} ◈` };
      else if (tt === 'speed_credits') { const a = Math.round(basePay * (cust.patience / cust.maxPatience) * 0.7); tipObj = { ...tipObj, amount: a, label: `💨 +${a} ◈` }; }
      else if (tt === 'perfect_credits') { const a = score >= 90 ? Math.round(basePay * 0.9) : 0; tipObj = { ...tipObj, amount: a, label: `⚙️ +${a} ◈` }; }
      else if (tt === 'gems') tipObj = { id: tipObj.id, kind: 'gems', amount: 2, label: '💎 +2 Gems' };
      else if (tt === 'postcard') tipObj = { id: tipObj.id, kind: 'postcard', amount: 1, label: '📮 Postcard' };
      else if (tt === 'dice_credits') { const mult = Math.floor(Math.random() * 4); tipObj = { ...tipObj, amount: mult * 8, label: `🎲 ${mult}x (+${mult * 8}◈)` }; }
      else if (tt === 'bot_buff') tipObj = { id: tipObj.id, kind: 'bot_buff', amount: 30, label: '🔥 Sous-Bot Buff' };
      else if (tt === 'extra_time') tipObj = { id: tipObj.id, kind: 'extra_time', amount: 15, label: '⏳ +15s Time' };
      else if (tt === 'double_credits') tipObj = { ...tipObj, amount: basePay, label: `👯 +${basePay} ◈` };
      else if (tt === 'recipe_card') tipObj = { id: tipObj.id, kind: 'recipe_card', amount: 1, label: '📜 Recipe Card' };
      else if (tt === 'ingredients') tipObj = { id: tipObj.id, kind: 'credits', amount: 12, label: '📦 Free Stock (+12◈)' };
      else if (tt === 'rep_stars') tipObj = { id: tipObj.id, kind: 'rep', amount: 0.3, label: '⭐ +0.3 Rep' };
      else if (tt === 'rent_discount') tipObj = { id: tipObj.id, kind: 'rent', amount: 15, label: '📜 -15◈ Rent' };
      else if (tt === 'lucky_charm') tipObj = { id: tipObj.id, kind: 'charm', amount: 1, label: '🍀 Lucky Charm' };

      if (tipObj.amount > 0) {
        this.pendingTips.push(tipObj);
        this.renderTipTray();
      }
      this.tutorial.notifyAction('serve');
    } else {
      this.streak = 0;
      const repLoss = cust.species.id === 'zorblax' ? 0.35 : 0.15;
      this.reputation = Math.max(1, this.reputation - repLoss);
      this.dayStats.repDelta -= repLoss;
      this.dayReviews.push(`${cust.species.name} (★): ${cust.species.dislikeLine}`);
      this.audio.playBad();
      const hint = !ruleOk ? `${cust.species.hintIcon} ${cust.species.dislikeLine}` : 'Not quite what I ordered!';
      this.spawnPopup(hint, seatX, seatY - 40, PALETTE.chili);
    }

    this.useTube = false;
    document.getElementById('btnTube')?.classList.remove('active');
    this.customers = this.customers.filter((c) => c.id !== cust.id);
    this.selectedCustomerId = this.customers[0]?.id || null;
    this.bowl = this.createEmptyBowl();
    this.refreshStationUI();
    this.renderTickets();
    this.updateHUD();
  }

  collectTip(tipId) {
    const idx = this.pendingTips.findIndex((t) => t.id === tipId);
    if (idx === -1) return;
    const tip = this.pendingTips.splice(idx, 1)[0];
    if (tip.kind === 'gems') this.gems += tip.amount;
    else if (tip.kind === 'postcard') {
      const card = GAME_DATA.postcards[this.postcards.length % GAME_DATA.postcards.length];
      if (!this.postcards.includes(card)) this.postcards.push(card);
      this.reputation = Math.min(5, this.reputation + 0.2);
    } else if (tip.kind === 'recipe_card') {
      const card = GAME_DATA.recipeCards[this.recipeCards.length % GAME_DATA.recipeCards.length];
      if (!this.recipeCards.includes(card)) this.recipeCards.push(card);
    } else if (tip.kind === 'extra_time') this.dayTimer += tip.amount;
    else if (tip.kind === 'bot_buff') this.botBuffTimer += tip.amount;
    else if (tip.kind === 'rep') this.reputation = Math.min(5, this.reputation + tip.amount);
    else if (tip.kind === 'rent') this.rentDiscount += tip.amount;
    else if (tip.kind === 'charm') this.luckyCharms += tip.amount;
    else {
      this.credits += tip.amount;
      this.dayStats.tips += tip.amount;
    }
    this.audio.playTip();
    this.spawnPopup(`Collected ${tip.label}!`, this.w * 0.5, this.h * 0.42, PALETTE.noodle);
    this.renderTipTray();
    this.updateHUD();
    this.tutorial.notifyAction('tip');
  }

  renderTipTray() {
    const tray = document.getElementById('tipTray');
    tray.innerHTML = '';
    if (!this.pendingTips.length) {
      tray.classList.add('hidden');
      return;
    }
    tray.classList.remove('hidden');
    this.pendingTips.forEach((t) => {
      const btn = document.createElement('button');
      btn.className = 'tip-coin-btn';
      btn.textContent = t.label;
      btn.addEventListener('click', () => this.collectTip(t.id));
      tray.appendChild(btn);
    });
  }

  renderTickets() {
    const rail = document.getElementById('ticketRail');
    rail.innerHTML = '';
    this.customers.forEach((c) => {
      const isSelected = c.id === this.selectedCustomerId;
      const div = document.createElement('div');
      div.className = 'ticket' + (isSelected ? ' selected' : '');
      const pct = Math.max(0, (c.patience / c.maxPatience) * 100);
      const showHint = this.settings.relaxed || this.tutorial.active || this.discoveredSpecies.has(c.species.id);

      let checklistHtml = '';
      if (isSelected) {
        const brothOk = this.bowl.brothId === c.wantBroth.id;
        const noodleOk = this.bowl.noodleId === c.wantNoodle.id;
        const ruleOk = RuleEngine.evaluate(c.species.rule, this.bowl, {
          lightsDim: this.lightsDim,
          useTube: this.useTube,
          lastMoongranBowl: this.lastMoongranBowl,
          twinFirstBowl: c.twinFirstBowl,
          criticRule: c.criticRule
        });
        checklistHtml = `
          <div class="ticket-checklist">
            <span class="chk-pill ${brothOk ? 'ok' : ''}">${brothOk ? '✓' : '○'} Broth</span>
            <span class="chk-pill ${noodleOk ? 'ok' : ''}">${noodleOk ? '✓' : '○'} Noodle</span>
            <span class="chk-pill ${ruleOk ? 'ok' : ''}">${ruleOk ? '✓' : '○'} Rule</span>
          </div>
        `;
      }

      const ruleText = c.criticRule ? c.criticRule.text : c.species.rule.summary;
      div.innerHTML = `
        <div class="ticket-head">
          <span>${c.species.name}${c.bowlsNeeded === 2 ? ' (x2)' : ''}</span>
          <span>Seat ${c.seat + 1}</span>
        </div>
        <div class="ticket-body">
          ${c.wantBroth.icon} ${c.wantBroth.short} &nbsp;•&nbsp; ${c.wantNoodle.icon} ${c.wantNoodle.short}
          ${showHint ? `<div class="ticket-hint">${c.species.hintIcon} ${ruleText}</div>` : `<div class="ticket-hint">${c.species.hintIcon} Secret rule (serve to learn)</div>`}
          ${checklistHtml}
        </div>
        ${this.settings.relaxed || this.tutorial.active ? '' : `<div class="patience-bar"><div class="patience-fill" style="width:${pct}%"></div></div>`}
      `;
      div.addEventListener('click', () => {
        this.selectedCustomerId = c.id;
        this.renderTickets();
        this.tutorial.notifyAction('ticket');
      });
      rail.appendChild(div);
    });
  }

  updateHUD() {
    const minsLeft = Math.max(0, Math.ceil(this.dayTimer));
    const m = Math.floor(minsLeft / 60);
    const s = String(minsLeft % 60).padStart(2, '0');
    document.getElementById('hudDay').textContent = this.tutorial.active ? 'Day 1 (Guide)' : `Day ${this.day}`;
    document.getElementById('hudClock').textContent = this.settings.relaxed ? 'Relaxed' : `${m}:${s}`;
    document.getElementById('hudCredits').textContent = `◈ ${this.credits}`;
    const gemsEl = document.getElementById('hudGems');
    if (gemsEl) gemsEl.textContent = `💎 ${this.gems}`;
    const streakEl = document.getElementById('hudStreak');
    if (streakEl) streakEl.textContent = `🔥 ${this.streak}`;
    document.getElementById('hudStars').textContent = `★ ${this.reputation.toFixed(1)}`;
    const daysToRent = 6 - ((this.day - 1) % 6);
    document.getElementById('hudRent').textContent = `Rent in ${daysToRent}d`;
  }

  spawnPopup(text, x, y, color = PALETTE.noodle) {
    this.popups.push({ text, x, y, vy: -32, life: 2.1, maxLife: 2.1, color });
  }

  getSeatX(seat) {
    const spacing = Math.min(240, this.w * 0.25);
    return this.w * 0.5 + (seat - 1) * spacing;
  }

  // ----------------------------------------------------------
  // UPDATE LOOP
  // ----------------------------------------------------------
  update(dt) {
    // Auto performance check
    if (dt > 0) {
      this.fpsSamples.push(1 / dt);
      if (this.fpsSamples.length > 60) {
        const avg = this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length;
        this.lowPerfAuto = avg < 45;
        this.fpsSamples = [];
      }
    }

    if (this.tutorial.active) this.tutorial.update(dt);
    if (this.isFrozen()) return;

    this.time += dt;

    if (!this.settings.reduceMotion) {
      this.ships.forEach((s) => {
        s.x += s.speed * dt;
        if (s.x > 1.15) s.x = -0.15;
      });
    }

    const density = this.isLowGraphics() ? 0.25 : GLOW_SETTINGS.particleDensity;
    if (!this.settings.reduceMotion && Math.random() < 0.16 * density) {
      this.steamParticles.push({
        x: this.w * 0.5 + (Math.random() - 0.5) * 34,
        y: this.h * 0.61,
        vy: -24 - Math.random() * 18,
        r: 5 + Math.random() * 6,
        life: 1.4,
        maxLife: 1.4
      });
    }
    this.steamParticles = this.steamParticles.filter((p) => {
      p.y += p.vy * dt;
      p.x += Math.sin(this.time * 3 + p.y * 0.05) * 10 * dt;
      p.life -= dt;
      return p.life > 0;
    });

    this.popups = this.popups.filter((p) => {
      p.y += p.vy * dt;
      p.life -= dt;
      return p.life > 0;
    });

    if (this.state !== 'service') return;

    // Day timer pauses during tutorial
    if (!this.tutorial.active) {
      this.dayTimer -= dt;
      if (this.dayTimer <= 0) {
        this.endServiceDay();
        return;
      }
    }

    if (this.noodleCooker.active) {
      this.noodleCooker.progress += dt / this.noodleCooker.duration;
      if (this.noodleCooker.progress >= 1) this.handleCookOrLift();
    }

    if (!this.tutorial.active) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.customers.length < this.maxSeats) {
        this.spawnCustomer();
        this.spawnTimer = 6.5 + Math.random() * 4.5;
      }
    }

    let ticketsChanged = false;
    this.customers.forEach((c) => {
      c.arriveAnim = Math.min(1, c.arriveAnim + dt * 3);
      if (!this.settings.relaxed && !this.tutorial.active) c.patience -= dt;
      if (c.reactionTimer > 0) c.reactionTimer -= dt;
    });

    const before = this.customers.length;
    this.customers = this.customers.filter((c) => {
      if (!this.settings.relaxed && !this.tutorial.active && c.patience <= 0) {
        this.reputation = Math.max(1, this.reputation - 0.2);
        this.spawnPopup(`${c.species.name} left hungry!`, this.getSeatX(c.seat), this.h * 0.42, PALETTE.chili);
        ticketsChanged = true;
        return false;
      }
      return true;
    });

    if (ticketsChanged || before !== this.customers.length) {
      if (!this.customers.some((c) => c.id === this.selectedCustomerId)) {
        this.selectedCustomerId = this.customers[0]?.id || null;
      }
      this.renderTickets();
    } else if (!this.settings.relaxed && !this.tutorial.active) {
      const fills = document.querySelectorAll('.patience-fill');
      this.customers.forEach((c, i) => {
        if (fills[i]) {
          const pct = Math.max(0, (c.patience / c.maxPatience) * 100);
          fills[i].style.width = `${pct}%`;
          fills[i].style.background = pct < 25 ? PALETTE.chili : pct < 55 ? PALETTE.noodle : PALETTE.mint;
        }
      });
    }

    this.updateHUD();
  }

  // ----------------------------------------------------------
  // DRAWING
  // ----------------------------------------------------------
  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    this.drawSpaceWindow(ctx);
    this.drawDinerInterior(ctx);
    this.drawCustomers(ctx);
    this.drawCounterAndBowl(ctx);
    this.drawNoodleMiniGame(ctx);
    this.drawPopups(ctx);

    if (this.dragTopping) {
      ctx.font = '32px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this.dragTopping.icon, this.dragTopping.x, this.dragTopping.y);
    }

    if (this.lightsDim) {
      ctx.fillStyle = 'rgba(10, 10, 32, 0.42)';
      ctx.fillRect(0, 0, this.w, this.h);
    }
  }

  drawSpaceWindow(ctx) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.h * 0.65);
    skyGrad.addColorStop(0, PALETTE.spaceDeep);
    skyGrad.addColorStop(0.55, PALETTE.spaceMid);
    skyGrad.addColorStop(1, PALETTE.spaceLight);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.w, this.h);

    const low = this.isLowGraphics();

    if (!low) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = this.settings.reduceMotion ? 1 : 1 + Math.sin(this.time * GLOW_SETTINGS.pulseSpeed) * GLOW_SETTINGS.pulseAmount;
      const neb = ctx.createRadialGradient(this.w * 0.28, this.h * 0.28, 10, this.w * 0.28, this.h * 0.28, this.w * 0.34 * pulse);
      neb.addColorStop(0, `rgba(123, 94, 167, ${GLOW_SETTINGS.haloAlpha * 1.4})`);
      neb.addColorStop(0.6, `rgba(255, 143, 194, ${GLOW_SETTINGS.haloAlpha * 0.6})`);
      neb.addColorStop(1, 'rgba(15, 16, 48, 0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, this.w, this.h * 0.65);
      ctx.restore();
    }

    const starCount = low ? 28 : this.stars.length;
    for (let i = 0; i < starCount; i++) {
      const s = this.stars[i];
      const a = this.settings.reduceMotion ? 0.65 : 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
      ctx.fillStyle = `rgba(246, 231, 200, ${a})`;
      ctx.beginPath();
      ctx.arc(s.x * this.w, s.y * this.h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const px = this.w * 0.78;
    const py = this.h * 0.26;
    const pr = Math.min(this.w, this.h) * 0.095;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.22);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.45)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, pr * 1.9, pr * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();

    const pGrad = ctx.createRadialGradient(-pr * 0.3, -pr * 0.3, pr * 0.1, 0, 0, pr);
    pGrad.addColorStop(0, '#ff8fc2');
    pGrad.addColorStop(0.6, '#7b5ea7');
    pGrad.addColorStop(1, '#2a2d6e');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(0, 0, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (!low) {
      this.ships.forEach((s) => {
        const sx = s.x * this.w;
        const sy = s.y * this.h;
        ctx.fillStyle = PALETTE.paper;
        ctx.beginPath();
        ctx.ellipse(sx, sy, s.size, s.size * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.sky;
        ctx.fillRect(sx - s.size - 8, sy - 1.5, 8, 3);
      });
    }
  }

  drawDinerInterior(ctx) {
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, this.w - 36, this.h * 0.56);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.font = 'bold 18px Trebuchet MS, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = `rgba(255, 143, 194, ${0.68 + Math.sin(this.time * 2) * 0.08})`;
    ctx.fillText('NEBULA NOODLES • OPEN', 36, 52);
    ctx.restore();

    const counterY = this.h * 0.56;
    const cGrad = ctx.createLinearGradient(0, counterY, 0, this.h);
    cGrad.addColorStop(0, PALETTE.woodLight);
    cGrad.addColorStop(0.18, PALETTE.woodDark);
    cGrad.addColorStop(1, '#3a2d25');
    ctx.fillStyle = cGrad;
    ctx.fillRect(0, counterY, this.w, this.h - counterY);
    ctx.fillStyle = '#a38f7c';
    ctx.fillRect(0, counterY, this.w, 6);
  }

  drawCustomers(ctx) {
    this.customers.forEach((c) => {
      const x = this.getSeatX(c.seat);
      const bob = this.settings.reduceMotion ? 0 : Math.sin(this.time * 3 + c.id) * 4;
      const scaleY = 0.85 + 0.15 * c.arriveAnim;
      const y = this.h * 0.53 + bob;
      const sp = c.species;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, scaleY);

      if (c.id === this.selectedCustomerId) {
        ctx.strokeStyle = PALETTE.noodle;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 12, 54, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = sp.color;
      if (sp.silhouette === 'blob') {
        ctx.beginPath();
        ctx.arc(0, -28, 38, Math.PI, 0);
        ctx.lineTo(42, 12);
        ctx.quadraticCurveTo(0, 22, -42, 12);
        ctx.closePath();
        ctx.fill();
      } else if (sp.silhouette === 'wisp') {
        ctx.beginPath();
        ctx.moveTo(0, -76);
        ctx.quadraticCurveTo(42, -32, 26, 12);
        ctx.quadraticCurveTo(0, 4, -26, 12);
        ctx.quadraticCurveTo(-42, -32, 0, -76);
        ctx.fill();
      } else {
        ctx.fillRect(-32, -66, 64, 76);
        ctx.fillStyle = sp.accent;
        ctx.fillRect(-10, -78, 20, 12);
      }

      ctx.fillStyle = '#1a1b4b';
      const blink = Math.sin(this.time * 2.5 + c.id * 3) > 0.96 ? 2 : 6;
      ctx.beginPath();
      ctx.ellipse(-13, -34, 5, blink, 0, 0, Math.PI * 2);
      ctx.ellipse(13, -34, 5, blink, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#1a1b4b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -22, 9, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      ctx.restore();
    });
  }

  drawCounterAndBowl(ctx) {
    if (this.state !== 'service') return;
    const bx = this.w * 0.5;
    const by = this.h * 0.65;

    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 26, 66, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.paper;
    ctx.beginPath();
    ctx.arc(bx, by, 58, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = PALETTE.chili;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#2d2420';
    ctx.beginPath();
    ctx.ellipse(bx, by, 58, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    if (this.bowl.brothId) {
      const b = GAME_DATA.broths.find((x) => x.id === this.bowl.brothId);
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.ellipse(bx, by + 2, 50, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.bowl.noodleId) {
      const n = GAME_DATA.noodles.find((x) => x.id === this.bowl.noodleId);
      ctx.strokeStyle = n.color;
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(bx + i * 10, by + 1, 14, 0.1, Math.PI - 0.1);
        ctx.stroke();
      }
    }

    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    this.bowl.toppings.forEach((tid, idx) => {
      const t = GAME_DATA.toppings.find((x) => x.id === tid);
      if (!t) return;
      const angle = (idx / Math.max(1, this.bowl.toppings.length)) * Math.PI * 2;
      const tx = bx + Math.cos(angle) * 24;
      const ty = by + Math.sin(angle) * 6;
      ctx.fillText(t.icon, tx, ty + 4);
    });

    const temp = GAME_DATA.temperatures.find((t) => t.id === this.bowl.tempId);
    if (this.bowl.brothId && temp?.steam) {
      this.steamParticles.forEach((p) => {
        const alpha = (p.life / p.maxLife) * 0.35;
        ctx.fillStyle = `rgba(246, 231, 200, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  drawNoodleMiniGame(ctx) {
    if (!this.noodleCooker.active) return;
    const cx = this.w * 0.24;
    const cy = this.h * 0.64;
    const r = 42;

    ctx.fillStyle = 'rgba(15, 16, 48, 0.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(246, 231, 200, 0.25)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const startA = -Math.PI / 2 + this.noodleCooker.sweetStart * Math.PI * 2;
    const endA = -Math.PI / 2 + this.noodleCooker.sweetEnd * Math.PI * 2;
    ctx.strokeStyle = PALETTE.mint;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, endA);
    ctx.stroke();

    const curA = -Math.PI / 2 + this.noodleCooker.progress * Math.PI * 2;
    ctx.strokeStyle = PALETTE.noodle;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(curA) * (r + 4), cy + Math.sin(curA) * (r + 4));
    ctx.stroke();

    ctx.fillStyle = PALETTE.paper;
    ctx.font = 'bold 12px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LIFT!', cx, cy + 4);
  }

  drawPopups(ctx) {
    ctx.font = 'bold 16px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    this.popups.forEach((p) => {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#0f1030';
      ctx.fillText(p.text, p.x + 1, p.y + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
      ctx.globalAlpha = 1;
    });
  }

  // ----------------------------------------------------------
  // MAIN LOOP
  // ----------------------------------------------------------
  loop(ts) {
    const dt = Math.min(0.05, (ts - this.lastFrame) / 1000 || 0);
    this.lastFrame = ts;
    this.update(dt);
    this.draw();
    requestAnimationFrame((t) => this.loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.game = new SpaceNoodleGame();
});