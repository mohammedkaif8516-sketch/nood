// ============================================================
// SPACE NOODLE SHOP — CORE ENGINE (Stage 1)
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
  fullscreen: 'f'
};

const DAY_DURATION = 195; // ~3.25 minutes real time

// ============================================================
// 2. AUDIO ENGINE (Web Audio API Only)
// ============================================================
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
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

  tone(freq, dur = 0.14, type = 'sine', gainVal = 0.1, slideTo = null) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playClick() { this.tone(520, 0.06, 'triangle', 0.07, 620); }
  playSplash() { this.tone(240, 0.16, 'sine', 0.09, 440); }
  playPerfect() {
    this.tone(587, 0.12, 'triangle', 0.1);
    setTimeout(() => this.tone(880, 0.22, 'sine', 0.11), 90);
  }
  playTip() {
    this.tone(660, 0.1, 'sine', 0.09);
    setTimeout(() => this.tone(990, 0.18, 'triangle', 0.1), 80);
  }
  playBad() { this.tone(200, 0.22, 'sawtooth', 0.07, 130); }
  playMurmur(pitch = 280) {
    this.tone(pitch, 0.1, 'triangle', 0.06, pitch * 1.15);
    setTimeout(() => this.tone(pitch * 0.92, 0.09, 'sine', 0.05), 85);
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
      chord.forEach((f) => this.tone(f, 1.4, 'sine', 0.022));
      this.step++;
    }, 1800);
  }
}

// ============================================================
// 3. DATA-DRIVEN RULE ENGINE
// ============================================================
const RuleEngine = {
  evaluate(rule, bowl) {
    if (!rule) return true;
    const tempObj = GAME_DATA.temperatures.find((t) => t.id === bowl.tempId);
    const toppingObjs = bowl.toppings.map((id) => GAME_DATA.toppings.find((t) => t.id === id)).filter(Boolean);

    switch (rule.type) {
      case 'all':
        return rule.rules.every((r) => this.evaluate(r, bowl));
      case 'any':
        return rule.rules.some((r) => this.evaluate(r, bowl));
      case 'temp_in':
        return rule.values.includes(bowl.tempId);
      case 'no_steam':
        return tempObj ? !tempObj.steam : true;
      case 'no_topping_tag':
        return !toppingObjs.some((t) => t.tags.includes(rule.tag) || t.shape === rule.tag);
      case 'topping_count_exact':
        return bowl.toppings.length === rule.count;
      case 'doneness_is':
        return bowl.doneness === rule.value;
      case 'spice_max':
        return bowl.spice <= rule.value;
      case 'spice_exact':
        return bowl.spice === rule.value;
      case 'broth_is':
        return bowl.brothId === rule.value;
      default:
        return true;
    }
  }
};

// ============================================================
// 4. MAIN GAME CLASS
// ============================================================
class SpaceNoodleGame {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.audio = new AudioEngine();

    this.state = 'menu'; // menu | service | receipt
    this.time = 0;
    this.lastFrame = 0;
    this.dpr = 1;
    this.w = 1280;
    this.h = 720;

    // Shop & Day State
    this.day = 1;
    this.dayTimer = DAY_DURATION;
    this.credits = 50;
    this.reputation = 2.0;
    this.lightsDim = false;
    this.streak = 0;

    // Daily stats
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

    // Customers & Tickets
    this.customers = [];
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
    this.pointer = { x: 0, y: 0, down: false };

    this.initSpaceBackdrop();
    this.bindUI();
    this.bindInput();
    this.resize();
    this.loop(0);
  }

  emptyStats() {
    return { served: 0, perfect: 0, sales: 0, tips: 0, repDelta: 0 };
  }

  createEmptyBowl() {
    return {
      brothId: null,
      tempId: 'warm',
      noodleId: null,
      doneness: null,
      toppings: [],
      spice: 0
    };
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
  // UI BINDING
  // ----------------------------------------------------------
  bindUI() {
    // Key hints from KEYS constant
    document.querySelectorAll('.key-hint').forEach((el) => {
      const k = el.dataset.key;
      if (k === 'lift') el.textContent = '[Space]';
      if (k === 'serve') el.textContent = `[${KEYS.serve}]`;
    });

    // Main Menu
    document.getElementById('btnNewGame').addEventListener('click', () => {
      this.audio.init();
      this.audio.playClick();
      this.startNewGame();
    });

    document.getElementById('btnHowToPlay').addEventListener('click', () => {
      this.audio.init();
      this.showInfo('How to Play', 'Build bowls from left to right: 1) Pick a Broth & Temp, 2) Cook & Lift Noodles in the green arc, 3) Add Toppings (tap or drag), 4) Set Spice and Serve! Watch how each alien reacts to learn their secret rule. Full interactive tutorial arrives in Stage 2.');
    });

    document.getElementById('btnAlmanac').addEventListener('click', () => {
      this.audio.init();
      const lines = GAME_DATA.species.map((s) => `<b>${s.name}:</b> ${s.rule.summary}`).join('<br>');
      this.showInfo('Alien Almanac (Preview)', lines);
    });

    document.getElementById('btnSettings').addEventListener('click', () => {
      this.audio.init();
      this.showInfo('Settings', 'Audio mute and fullscreen are available on the top-right HUD. Full Settings & Relaxed Mode arrive in Stage 2.');
    });

    document.getElementById('btnCredits').addEventListener('click', () => {
      this.audio.init();
      this.showInfo('Credits', '<b>Space Noodle Shop: Nebula Noodles</b><br>Built with HTML5 Canvas, Vanilla JS & Web Audio API.<br>Dedicated to Uncle Ladle and every hungry traveler in the sector.');
    });

    document.getElementById('btnCloseInfo').addEventListener('click', () => {
      document.getElementById('infoOverlay').classList.add('hidden');
    });

    // Receipt buttons
    document.getElementById('btnNextDay').addEventListener('click', () => {
      this.audio.playClick();
      this.day++;
      this.startServiceDay();
    });

    document.getElementById('btnBackMenu').addEventListener('click', () => {
      this.audio.playClick();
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

    document.getElementById('btnFullscreen').addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    });

    // Build Station Buttons from data.js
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
    GAME_DATA.toppings.forEach((t, idx) => {
      const btn = document.createElement('button');
      btn.className = 'item-btn';
      btn.dataset.id = t.id;
      btn.innerHTML = `<span>${t.icon} ${t.short}</span><span class="item-tag">${t.shape}</span>`;
      btn.addEventListener('click', () => this.addTopping(t.id));
      btn.addEventListener('pointerdown', (e) => {
        this.dragTopping = { id: t.id, icon: t.icon, x: e.clientX, y: e.clientY };
      });
      toppingBox.appendChild(btn);
    });

    // Temp, Spice, Lift, Trash, Serve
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
    document.getElementById('btnServe').addEventListener('click', () => this.serveCurrentBowl());
  }

  bindInput() {
    window.addEventListener('resize', () => this.resize());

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
        // If dropped in middle counter area, add topping
        if (e.clientY > this.h * 0.42 && e.clientY < this.h * 0.78) {
          this.addTopping(this.dragTopping.id);
        }
        this.dragTopping = null;
      }
    });

    window.addEventListener('keydown', (e) => {
      if (this.state !== 'service') return;
      this.audio.init();
      const key = e.key;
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
        document.getElementById('btnFullscreen').click();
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
    this.startServiceDay();
  }

  showMainMenu() {
    this.state = 'menu';
    document.getElementById('mainMenu').classList.remove('hidden');
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('ticketRail').classList.add('hidden');
    document.getElementById('stationBar').classList.add('hidden');
    document.getElementById('receiptOverlay').classList.add('hidden');
  }

  startServiceDay() {
    this.state = 'service';
    this.dayTimer = DAY_DURATION;
    this.dayStats = this.emptyStats();
    this.customers = [];
    this.selectedCustomerId = null;
    this.spawnTimer = 1.4;
    this.bowl = this.createEmptyBowl();
    this.noodleCooker.active = false;

    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('receiptOverlay').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    document.getElementById('ticketRail').classList.remove('hidden');
    document.getElementById('stationBar').classList.remove('hidden');

    this.refreshStationUI();
    this.renderTickets();
    this.updateHUD();
  }

  endServiceDay() {
    this.state = 'receipt';
    document.getElementById('recDay').textContent = this.day;
    const lines = document.getElementById('receiptLines');
    lines.innerHTML = `
      <div class="receipt-row"><span>Bowls Served</span><b>${this.dayStats.served}</b></div>
      <div class="receipt-row"><span>Perfect Bowls</span><b>${this.dayStats.perfect}</b></div>
      <div class="receipt-row"><span>Bowl Sales</span><b>◈ ${this.dayStats.sales}</b></div>
      <div class="receipt-row"><span>Alien Tips</span><b>◈ ${this.dayStats.tips}</b></div>
      <div class="receipt-row"><span>Total Credits</span><b>◈ ${this.credits}</b></div>
      <div class="receipt-row"><span>Reputation</span><b>★ ${this.reputation.toFixed(1)}</b></div>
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
  }

  shiftTemp(dir) {
    this.audio.init();
    const list = GAME_DATA.temperatures;
    const idx = list.findIndex((t) => t.id === this.bowl.tempId);
    const next = Math.max(0, Math.min(list.length - 1, idx + dir));
    this.bowl.tempId = list[next].id;
    this.audio.playClick();
    this.refreshStationUI();
  }

  startNoodleCook(id) {
    this.audio.init();
    const n = GAME_DATA.noodles.find((x) => x.id === id);
    if (!n) return;
    this.noodleCooker = {
      active: true,
      noodleId: n.id,
      progress: 0,
      duration: n.cookTime,
      sweetStart: n.sweetStart,
      sweetEnd: n.sweetEnd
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
  }

  addTopping(id) {
    this.audio.init();
    if (this.bowl.toppings.length >= 6) return;
    this.bowl.toppings.push(id);
    this.audio.playClick();
    this.refreshStationUI();
  }

  shiftSpice(dir) {
    this.audio.init();
    this.bowl.spice = Math.max(0, Math.min(5, this.bowl.spice + dir));
    this.audio.playClick();
    this.refreshStationUI();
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
  }

  // ----------------------------------------------------------
  // CUSTOMERS & SERVING
  // ----------------------------------------------------------
  spawnCustomer() {
    const occupied = new Set(this.customers.map((c) => c.seat));
    let seat = -1;
    for (let i = 0; i < this.maxSeats; i++) {
      if (!occupied.has(i)) { seat = i; break; }
    }
    if (seat === -1) return;

    const sp = GAME_DATA.species[Math.floor(Math.random() * GAME_DATA.species.length)];
    const wantBroth = GAME_DATA.broths[Math.floor(Math.random() * GAME_DATA.broths.length)];
    const wantNoodle = GAME_DATA.noodles[Math.floor(Math.random() * GAME_DATA.noodles.length)];

    const cust = {
      id: this.nextCustomerId++,
      seat,
      species: sp,
      wantBroth,
      wantNoodle,
      patience: sp.patience,
      maxPatience: sp.patience,
      arriveAnim: 0,
      mood: 'waiting', // waiting | happy | sad
      reactionText: sp.catchphrase,
      reactionTimer: 2.2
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

    const ruleOk = RuleEngine.evaluate(cust.species.rule, this.bowl);
    const brothOk = this.bowl.brothId === cust.wantBroth.id;
    const noodleOk = this.bowl.noodleId === cust.wantNoodle.id;
    const donenessObj = GAME_DATA.doneness.find((d) => d.id === this.bowl.doneness) || { score: 50 };

    let score = 0;
    if (ruleOk) score += 45;
    if (brothOk) score += 15;
    if (noodleOk) score += 15;
    score += Math.round(donenessObj.score * 0.25);
    score = Math.min(100, score);

    const seatX = this.getSeatX(cust.seat);
    const seatY = this.h * 0.44;

    if (ruleOk && score >= 65) {
      this.streak++;
      const basePay = cust.species.basePay;
      let tip = Math.round(basePay * 0.25);

      if (cust.species.tipStyle === 'sparkle_cold') {
        tip = Math.round(basePay * 0.5);
      } else if (cust.species.tipStyle === 'speed') {
        tip = Math.round(basePay * (cust.patience / cust.maxPatience) * 0.65);
      } else if (cust.species.tipStyle === 'perfectionist') {
        tip = score >= 90 ? Math.round(basePay * 0.85) : 0;
      }

      this.credits += basePay + tip;
      this.reputation = Math.min(5, this.reputation + 0.15);
      this.dayStats.served++;
      if (score >= 90) this.dayStats.perfect++;
      this.dayStats.sales += basePay;
      this.dayStats.tips += tip;
      this.dayStats.repDelta += 0.15;

      this.audio.playTip();
      this.spawnPopup(`+${basePay} ◈  Tip +${tip} ◈ (${score}%)`, seatX, seatY - 50, PALETTE.mint);
      this.spawnPopup(cust.species.likeLine, seatX, seatY - 22, PALETTE.noodle);
    } else {
      this.streak = 0;
      this.reputation = Math.max(1, this.reputation - 0.15);
      this.dayStats.repDelta -= 0.15;
      this.audio.playBad();
      const hint = !ruleOk ? `${cust.species.hintIcon} ${cust.species.dislikeLine}` : 'Not quite what I ordered!';
      this.spawnPopup(hint, seatX, seatY - 40, PALETTE.chili);
    }

    // Remove served customer & reset bowl
    this.customers = this.customers.filter((c) => c.id !== cust.id);
    this.selectedCustomerId = this.customers[0]?.id || null;
    this.bowl = this.createEmptyBowl();
    this.refreshStationUI();
    this.renderTickets();
    this.updateHUD();
  }

  renderTickets() {
    const rail = document.getElementById('ticketRail');
    rail.innerHTML = '';
    this.customers.forEach((c) => {
      const div = document.createElement('div');
      div.className = 'ticket' + (c.id === this.selectedCustomerId ? ' selected' : '');
      const pct = Math.max(0, (c.patience / c.maxPatience) * 100);
      div.innerHTML = `
        <div class="ticket-head">
          <span>${c.species.name}</span>
          <span>Seat ${c.seat + 1}</span>
        </div>
        <div class="ticket-body">
          ${c.wantBroth.icon} ${c.wantBroth.short}<br>
          ${c.wantNoodle.icon} ${c.wantNoodle.short}
        </div>
        <div class="patience-bar"><div class="patience-fill" style="width:${pct}%"></div></div>
      `;
      div.addEventListener('click', () => {
        this.selectedCustomerId = c.id;
        this.renderTickets();
      });
      rail.appendChild(div);
    });
  }

  updateHUD() {
    const minsLeft = Math.max(0, Math.ceil(this.dayTimer));
    const m = Math.floor(minsLeft / 60);
    const s = String(minsLeft % 60).padStart(2, '0');
    document.getElementById('hudDay').textContent = `Day ${this.day}`;
    document.getElementById('hudClock').textContent = `${m}:${s}`;
    document.getElementById('hudCredits').textContent = `◈ ${this.credits}`;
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
    this.time += dt;

    // Space ships parallax
    this.ships.forEach((s) => {
      s.x += s.speed * dt;
      if (s.x > 1.15) s.x = -0.15;
    });

    // Ambient steam
    if (Math.random() < 0.16 * GLOW_SETTINGS.particleDensity) {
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

    // Floating popups
    this.popups = this.popups.filter((p) => {
      p.y += p.vy * dt;
      p.life -= dt;
      return p.life > 0;
    });

    if (this.state !== 'service') return;

    // Day timer
    this.dayTimer -= dt;
    if (this.dayTimer <= 0) {
      this.endServiceDay();
      return;
    }

    // Noodle cooker timer
    if (this.noodleCooker.active) {
      this.noodleCooker.progress += dt / this.noodleCooker.duration;
      if (this.noodleCooker.progress >= 1) {
        this.handleCookOrLift();
      }
    }

    // Spawn customers
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.customers.length < this.maxSeats) {
      this.spawnCustomer();
      this.spawnTimer = 6.5 + Math.random() * 4.5;
    }

    // Update customer patience
    let ticketsChanged = false;
    this.customers.forEach((c) => {
      c.arriveAnim = Math.min(1, c.arriveAnim + dt * 3);
      c.patience -= dt;
      if (c.reactionTimer > 0) c.reactionTimer -= dt;
    });

    const before = this.customers.length;
    this.customers = this.customers.filter((c) => {
      if (c.patience <= 0) {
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
    } else {
      // Smoothly update patience bars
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
    // Space sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.h * 0.65);
    skyGrad.addColorStop(0, PALETTE.spaceDeep);
    skyGrad.addColorStop(0.55, PALETTE.spaceMid);
    skyGrad.addColorStop(1, PALETTE.spaceLight);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, this.w, this.h);

    // Nebula cloud
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 1 + Math.sin(this.time * GLOW_SETTINGS.pulseSpeed) * GLOW_SETTINGS.pulseAmount;
    const neb = ctx.createRadialGradient(this.w * 0.28, this.h * 0.28, 10, this.w * 0.28, this.h * 0.28, this.w * 0.34 * pulse);
    neb.addColorStop(0, `rgba(123, 94, 167, ${GLOW_SETTINGS.haloAlpha * 1.4})`);
    neb.addColorStop(0.6, `rgba(255, 143, 194, ${GLOW_SETTINGS.haloAlpha * 0.6})`);
    neb.addColorStop(1, 'rgba(15, 16, 48, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, this.w, this.h * 0.65);
    ctx.restore();

    // Twinkling stars
    this.stars.forEach((s) => {
      const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
      ctx.fillStyle = `rgba(246, 231, 200, ${a})`;
      ctx.beginPath();
      ctx.arc(s.x * this.w, s.y * this.h, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Ringed gas giant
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

    // Passing ships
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

  drawDinerInterior(ctx) {
    // Window frame beams
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, this.w - 36, this.h * 0.56);

    // Subtle neon sign in window
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.font = 'bold 18px Trebuchet MS, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = `rgba(255, 143, 194, ${0.65 + Math.sin(this.time * 2) * 0.1})`;
    ctx.fillText('NEBULA NOODLES • OPEN', 36, 52);
    ctx.restore();

    // Counter surface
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
      const bob = Math.sin(this.time * 3 + c.id) * 4;
      const scaleY = 0.85 + 0.15 * c.arriveAnim;
      const y = this.h * 0.53 + bob;
      const sp = c.species;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, scaleY);

      // Selection highlight ring
      if (c.id === this.selectedCustomerId) {
        ctx.strokeStyle = PALETTE.noodle;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 12, 54, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Silhouette by species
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
        // Robot
        ctx.fillRect(-32, -66, 64, 76);
        ctx.fillStyle = sp.accent;
        ctx.fillRect(-10, -78, 20, 12);
      }

      // Eyes
      ctx.fillStyle = '#1a1b4b';
      const blink = Math.sin(this.time * 2.5 + c.id * 3) > 0.96 ? 2 : 6;
      ctx.beginPath();
      ctx.ellipse(-13, -34, 5, blink, 0, 0, Math.PI * 2);
      ctx.ellipse(13, -34, 5, blink, 0, 0, Math.PI * 2);
      ctx.fill();

      // Smile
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

    // Bowl shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 26, 66, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bowl body
    ctx.fillStyle = PALETTE.paper;
    ctx.beginPath();
    ctx.arc(bx, by, 58, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = PALETTE.chili;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Bowl rim
    ctx.fillStyle = '#2d2420';
    ctx.beginPath();
    ctx.ellipse(bx, by, 58, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    // Broth inside
    if (this.bowl.brothId) {
      const b = GAME_DATA.broths.find((x) => x.id === this.bowl.brothId);
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.ellipse(bx, by + 2, 50, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Noodles inside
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

    // Toppings inside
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

    // Steam if temp has steam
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

    // Backing disc
    ctx.fillStyle = 'rgba(15, 16, 48, 0.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
    ctx.fill();

    // Base ring
    ctx.strokeStyle = 'rgba(246, 231, 200, 0.25)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Green sweet-spot arc
    const startA = -Math.PI / 2 + this.noodleCooker.sweetStart * Math.PI * 2;
    const endA = -Math.PI / 2 + this.noodleCooker.sweetEnd * Math.PI * 2;
    ctx.strokeStyle = PALETTE.mint;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(cx, cy, r, startA, endA);
    ctx.stroke();

    // Moving pointer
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