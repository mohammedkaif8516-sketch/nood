#!/usr/bin/env node
// Space Noodle Shop — Multi-Bowl Simultaneous Cooking & Parallel Tutorial Patcher
// Usage:
//   node patch.js --dry-run   (preview changes without writing)
//   node patch.js             (apply changes directly, no backups)

const fs = require('fs');
const path = require('path');

const DRY_RUN = process.argv.includes('--dry-run');
const ROOT = process.cwd();

for (const file of ['index.html', 'style.css', 'data.js', 'game.js']) {
  if (!fs.existsSync(path.join(ROOT, file))) {
    console.error(`[ABORT] Missing required file: ${file}`);
    process.exit(1);
  }
}

// ------------------------------------------------------------
// Helpers for safe balanced-block replacement (strings/comments aware)
// ------------------------------------------------------------
function findMatchingDelimiter(src, openIdx, openChar, closeChar) {
  let depth = 0;
  let i = openIdx;
  while (i < src.length) {
    const ch = src[i];
    const next = src[i + 1];
    // Line comment
    if (ch === '/' && next === '/') {
      const nl = src.indexOf('\n', i + 2);
      i = nl === -1 ? src.length : nl + 1;
      continue;
    }
    // Block comment
    if (ch === '/' && next === '*') {
      const end = src.indexOf('*/', i + 2);
      i = end === -1 ? src.length : end + 2;
      continue;
    }
    // Single or double quoted string
    if (ch === "'" || ch === '"') {
      i++;
      while (i < src.length) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === ch) { i++; break; }
        i++;
      }
      continue;
    }
    // Template literal
    if (ch === '`') {
      i++;
      while (i < src.length) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === '`') { i++; break; }
        i++;
      }
      continue;
    }
    if (ch === openChar) depth++;
    else if (ch === closeChar) {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  return -1;
}

function replaceBlock(src, file, label, startMarker, openChar, closeChar, newBlock) {
  const count = src.split(startMarker).length - 1;
  if (count === 0) {
    console.log(`  [SKIP] Marker not found (may already be patched): ${label}`);
    return { content: src, changed: false };
  }
  if (count > 1) {
    console.error(`  [ABORT] Duplicate marker (${count} matches) in ${file}: ${label}`);
    process.exit(1);
  }
  const startIdx = src.indexOf(startMarker);
  const openIdx = src.indexOf(openChar, startIdx + startMarker.length - 1);
  const closeIdx = findMatchingDelimiter(src, openIdx, openChar, closeChar);
  if (openIdx === -1 || closeIdx === -1) {
    console.error(`  [ABORT] Unbalanced delimiter in ${file}: ${label}`);
    process.exit(1);
  }
  const updated = src.slice(0, startIdx) + newBlock + src.slice(closeIdx + 1);
  console.log(`  [OK] ${label}`);
  return { content: updated, changed: true };
}

function applyExactPatches(file, patches) {
  const full = path.join(ROOT, file);
  let content = fs.readFileSync(full, 'utf8');
  let changed = 0;

  for (const p of patches) {
    if (p.guard && content.includes(p.guard)) {
      console.log(`  [SKIP] Already applied: ${p.name}`);
      continue;
    }
    const count = content.split(p.find).length - 1;
    if (count === 0) {
      console.log(`  [SKIP] Already applied or anchor missing: ${p.name}`);
      continue;
    }
    if (count > 1) {
      console.error(`  [ABORT] Duplicate anchor (${count} matches) in ${file}: ${p.name}`);
      process.exit(1);
    }
    content = content.replace(p.find, () => p.replace);
    changed++;
    console.log(`  [OK] ${p.name}`);
  }

  if (!DRY_RUN && changed > 0) {
    fs.writeFileSync(full, content, 'utf8');
  }
}

// ------------------------------------------------------------
// 1. index.html — add #bowlSlotsBar above #stationBar
// ------------------------------------------------------------
const htmlPatches = [
  {
    name: 'Add 3-slot #bowlSlotsBar container',
    guard: 'id="bowlSlotsBar"',
    find: '    <!-- Interactive Counter Controls (Bottom Overlay) -->\n    <div id="stationBar" class="hidden">',
    replace: '    <!-- Multi-Bowl Slot Switcher (3 simultaneous dishes) -->\n    <div id="bowlSlotsBar" class="hidden" aria-label="Bowl Slots"></div>\n\n    <!-- Interactive Counter Controls (Bottom Overlay) -->\n    <div id="stationBar" class="hidden">'
  }
];

// ------------------------------------------------------------
// 2. style.css — compact slot bar & sweet-spot pulse styles
// ------------------------------------------------------------
const cssMarker = '/* === MULTI-BOWL PARALLEL COOKING STYLES === */';
const cssAddition = `
${cssMarker}
#bowlSlotsBar {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  bottom: 150px;
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
  z-index: 21;
  pointer-events: auto;
  max-width: 96vw;
}

.bowl-slot {
  min-height: 44px;
  min-width: 112px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 2px solid var(--wood-light);
  background: rgba(26, 27, 75, 0.92);
  color: var(--paper);
  font-size: 0.78em;
  font-weight: 800;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  white-space: nowrap;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.38);
  transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease;
}

.bowl-slot:hover {
  border-color: var(--noodle);
}

.bowl-slot.active {
  border-color: var(--noodle);
  background: rgba(42, 45, 110, 0.98);
  box-shadow: 0 0 0 2px rgba(255, 209, 102, 0.48), 0 4px 12px rgba(0, 0, 0, 0.45);
  transform: translateY(-2px);
}

.bowl-slot.cooking {
  border-color: var(--sky);
}

.bowl-slot.ready-lift {
  border-color: var(--mint);
  background: rgba(6, 214, 160, 0.25);
  color: #e9fff7;
  animation: bowlSlotPulse 0.85s ease-in-out infinite;
}

.slot-key {
  font-size: 0.78em;
  padding: 1px 4px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.14);
}

.slot-status {
  font-size: 0.85em;
  color: var(--noodle);
}

.bowl-slot.ready-lift .slot-status {
  color: var(--mint);
}

@keyframes bowlSlotPulse {
  0%, 100% { transform: translateY(-1px) scale(1); }
  50% { transform: translateY(-3px) scale(1.04); }
}

@media (pointer: coarse) {
  .slot-key { display: none; }
}

@media (max-height: 540px) {
  #bowlSlotsBar {
    gap: 5px;
    bottom: 86px;
  }
  .bowl-slot {
    min-height: 25px;
    height: 25px;
    min-width: 78px;
    padding: 2px 8px;
    font-size: 9.5px;
    border-width: 1.5px;
    gap: 3px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
  }
  .event-banner {
    bottom: 116px;
  }
  #tutorialCard {
    max-height: calc(100dvh - 208px);
  }
}
`;

// ------------------------------------------------------------
// 3. data.js — updated 13-step interactive tutorial teaching parallel cooking
// ------------------------------------------------------------
const newTutorialStepsBlock = `tutorialSteps: [
    {
      id: 'ticket',
      title: '1. Read the Tickets',
      goal: 'Tap Glorp’s ticket (Seat 1). We have two guests—let’s prep both bowls at the same time!',
      target: '#ticketRail .ticket',
      keys: ['prevTicket', 'nextTicket'],
      touchHint: 'Tap Glorp’s ticket'
    },
    {
      id: 'broth',
      title: '2. Pour Broth (Bowl 1)',
      goal: 'Tap Solar Miso (☀️) to start Glorp’s bowl in Bowl 1.',
      target: '#brothButtons .item-btn',
      keys: ['ing1'],
      touchHint: 'Tap ☀️ Miso'
    },
    {
      id: 'temp',
      title: '3. Chill Bowl 1 (Cold)',
      goal: 'Glorps hate steam! Tap ❄ Cooler until Temp is Cool or Frozen.',
      target: '#btnTempDown',
      keys: [],
      touchHint: 'Tap ❄ Cooler'
    },
    {
      id: 'cook_start',
      title: '4. Start Noodles Cooking',
      goal: 'Tap Ramen (🍜) in Bowl 1. Don’t wait—let’s prep Bowl 2 while it boils!',
      target: '#noodleButtons .item-btn',
      keys: ['ing4'],
      touchHint: 'Tap 🍜 Ramen'
    },
    {
      id: 'switch_bowl',
      title: '5. Switch to Bowl 2',
      goal: 'Multitask! While Bowl 1 boils on its own timer, tap Bowl 2 (or press B).',
      target: '#bowlSlotsBar .bowl-slot[data-slot="1"]',
      keys: ['switchBowl'],
      touchHint: 'Tap Bowl 2'
    },
    {
      id: 'bowl2_broth',
      title: '6. Prep Bowl 2 Simultaneously',
      goal: 'Bowl 1 is still cooking! Pour Veggie (🌿) into Bowl 2 for the Zeph guest.',
      target: '#brothButtons .item-btn[data-id="void_veggie"]',
      keys: ['ing2'],
      touchHint: 'Tap 🌿 Veggie'
    },
    {
      id: 'lift_bowl1',
      title: '7. Switch Back & Lift Bowl 1',
      goal: 'Switch back to Bowl 1 and tap LIFT NOW! (or Space) inside the green arc!',
      target: '#btnCookLift',
      keys: ['switchBowl', 'lift'],
      touchHint: 'Tap Bowl 1, then LIFT NOW!'
    },
    {
      id: 'toppings',
      title: '8. Add a Topping (Bowl 1)',
      goal: 'Each topping shows a color dot & shape. Tap or drag any topping into Bowl 1!',
      target: '#stationToppings',
      keys: ['ing6'],
      touchHint: 'Tap or drag a topping'
    },
    {
      id: 'serve',
      title: '9. Serve Bowl 1 (Bowl 2 Stays!)',
      goal: 'Press Serve (or Enter) to deliver Glorp’s bowl. Bowl 2 stays waiting on the counter!',
      target: '#btnServe',
      keys: ['serve'],
      touchHint: 'Tap Serve'
    },
    {
      id: 'tip',
      title: '10. Collect the Tip',
      goal: 'Tap the glowing Sparkle Coin tip left on the counter!',
      target: '#tipTray .tip-coin-btn',
      keys: [],
      touchHint: 'Tap the Tip Coin'
    },
    {
      id: 'almanac',
      title: '11. Check the Alien Almanac',
      goal: 'Open the Almanac (📖 or Tab) anytime to see every species rule you discover.',
      target: '#btnAlmanacHud',
      keys: ['almanac'],
      touchHint: 'Tap 📖 Almanac'
    },
    {
      id: 'prep',
      title: '12. Buy Stock in Prep',
      goal: 'Grab a crate of Solar Miso stock to stay ready for tomorrow’s rush.',
      target: '#prepItems .prep-buy-stock',
      keys: [],
      touchHint: 'Tap Buy Stock'
    },
    {
      id: 'upgrade',
      title: '13. Buy an Upgrade',
      goal: 'Pick up the Frost-Boost Chiller upgrade to finish training!',
      target: '#prepItems .prep-buy-upgrade',
      keys: [],
      touchHint: 'Tap Buy Upgrade'
    }
  ]`;

// ------------------------------------------------------------
// 4. game.js — multi-bowl engine, independent cookers, UI & canvas
// ------------------------------------------------------------
const gamePatches = [
  {
    name: 'Add switchBowl hotkey to KEYS constant',
    guard: "switchBowl: 'b'",
    find: "  fullscreen: 'f'\n};",
    replace: "  switchBowl: 'b',\n  fullscreen: 'f'\n};"
  },
  {
    name: 'Reset all 3 bowls and show #bowlSlotsBar when tutorial starts',
    guard: 'this.game.resetAllBowls();',
    find: `    this.game.bowl = this.game.createEmptyBowl();
    this.game.noodleCooker.active = false;
    this.game.pendingTips = [];
    this.game.customers = [];
    this.game.selectedCustomerId = null;

    this.game.hideAllOverlays();
    document.getElementById('hud').classList.remove('hidden');
    document.getElementById('ticketRail').classList.remove('hidden');
    document.getElementById('stationBar').classList.remove('hidden');`,
    replace: `    this.game.resetAllBowls();
    this.game.pendingTips = [];
    this.game.customers = [];
    this.game.selectedCustomerId = null;

    this.game.hideAllOverlays();
    document.getElementById('hud').classList.remove('hidden');
    document.getElementById('ticketRail').classList.remove('hidden');
    document.getElementById('stationBar').classList.remove('hidden');
    document.getElementById('bowlSlotsBar')?.classList.remove('hidden');
    this.game.positionBowlBar();`
  },
  {
    name: 'Spawn both Glorp and Zeph in tutorial for simultaneous bowl prep',
    guard: "id: 998,",
    find: `    // Spawn guaranteed Glorp wanting Solar Miso + Stardust Ramen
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
    });`,
    replace: `    // Spawn Glorp (Seat 1) + Zeph (Seat 2) to practice cooking 2 bowls at once
    const glorp = GAME_DATA.species.find((s) => s.id === 'glorp');
    const zeph = GAME_DATA.species.find((s) => s.id === 'zeph');
    const veggieBroth = GAME_DATA.broths.find((b) => b.id === 'void_veggie') || GAME_DATA.broths[1] || GAME_DATA.broths[0];
    const udonNoodle = GAME_DATA.noodles.find((n) => n.id === 'rocket_udon') || GAME_DATA.noodles[1] || GAME_DATA.noodles[0];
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
    if (zeph) {
      this.game.customers.push({
        id: 998,
        seat: 2,
        species: zeph,
        wantBroth: veggieBroth,
        wantNoodle: udonNoodle,
        patience: 999,
        maxPatience: 999,
        arriveAnim: 1,
        mood: 'waiting',
        reactionText: zeph.catchphrase,
        reactionTimer: 3
      });
    }`
  },
  {
    name: 'Add switchBowl keyLabel mapping in TutorialController',
    guard: "if (kName === 'switchBowl')",
    find: "    if (kName === 'almanac') return KEYS.almanac;",
    replace: "    if (kName === 'almanac') return KEYS.almanac;\n    if (kName === 'switchBowl') return KEYS.switchBowl.toUpperCase();"
  },
  {
    name: 'Update TutorialController.showMeDemo for parallel cooking steps',
    guard: "case 'cook_start':",
    find: `      case 'noodles':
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
        break;`,
    replace: `      case 'cook_start':
        this.game.switchBowl(0);
        this.game.startNoodleCook('stardust_ramen');
        break;
      case 'switch_bowl':
        this.game.switchBowl(1);
        break;
      case 'bowl2_broth':
        this.game.switchBowl(1);
        this.game.selectBroth('void_veggie');
        break;
      case 'lift_bowl1': {
        this.game.switchBowl(0);
        const c0 = this.game.noodleCookers[0];
        if (!c0.active) this.game.startNoodleCook('stardust_ramen');
        c0.progress = (c0.sweetStart + c0.sweetEnd) / 2;
        this.game.liftNoodleSlot(0);
        break;
      }
      case 'noodles':
        this.game.bowl.noodleId = 'stardust_ramen';
        this.game.bowl.doneness = 'perfect';
        this.game.noodleCooker.active = false;
        this.game.refreshStationUI();
        this.notifyAction('noodles');
        break;
      case 'toppings':
        this.game.switchBowl(0);
        this.game.addTopping('space_scallions');
        break;
      case 'spice':
        this.game.shiftSpice(1);
        break;
      case 'serve': {
        this.game.switchBowl(0);
        const glorpCust = this.game.customers.find((c) => c.species.id === 'glorp');
        if (glorpCust) this.game.selectedCustomerId = glorpCust.id;
        this.game.serveCurrentBowl();
        break;
      }`
  },
  {
    name: 'Dynamic bowl-slot targeting in TutorialController.updateHighlight',
    guard: "step.id === 'lift_bowl1'",
    find: `    const el = document.querySelector(step.target);
    if (!el) {
      ring.style.display = 'none';
      arrow.style.display = 'none';
      return;
    }`,
    replace: `    let selector = step.target;
    if (step.id === 'lift_bowl1') {
      selector = this.game.activeBowlIdx === 0 ? '#btnCookLift' : '#bowlSlotsBar .bowl-slot[data-slot="0"]';
    } else if ((step.id === 'broth' || step.id === 'temp' || step.id === 'cook_start' || step.id === 'toppings' || step.id === 'serve') && this.game.activeBowlIdx !== 0) {
      selector = '#bowlSlotsBar .bowl-slot[data-slot="0"]';
    } else if (step.id === 'bowl2_broth' && this.game.activeBowlIdx !== 1) {
      selector = '#bowlSlotsBar .bowl-slot[data-slot="1"]';
    }
    const el = document.querySelector(selector);
    if (!el) {
      ring.style.display = 'none';
      arrow.style.display = 'none';
      return;
    }`
  },
  {
    name: 'Replace single bowl & cooker with 3-slot parallel arrays + getter/setter aliases',
    guard: 'this.noodleCookers = Array.from',
    find: `    // Bowl & Stations
    this.bowl = this.createEmptyBowl();
    this.noodleCooker = {
      active: false,
      noodleId: null,
      progress: 0,
      duration: 3.2,
      sweetStart: 0.56,
      sweetEnd: 0.78
    };`,
    replace: `    // Bowl & Stations (3 simultaneous dish slots + independent cookers)
    this.maxBowls = 3;
    this.activeBowlIdx = 0;
    this.bowls = Array.from({ length: this.maxBowls }, () => this.createEmptyBowl());
    this.noodleCookers = Array.from({ length: this.maxBowls }, () => this.createEmptyCooker());
    Object.defineProperty(this, 'bowl', {
      get: () => this.bowls[this.activeBowlIdx],
      set: (val) => { this.bowls[this.activeBowlIdx] = val; },
      configurable: true
    });
    Object.defineProperty(this, 'noodleCooker', {
      get: () => this.noodleCookers[this.activeBowlIdx],
      set: (val) => { this.noodleCookers[this.activeBowlIdx] = val; },
      configurable: true
    });`
  },
  {
    name: 'Add createEmptyCooker, resetAllBowls, switchBowl, initBowlSlotsUI, renderBowlSlots, positionBowlBar',
    guard: 'createEmptyCooker()',
    find: `  createEmptyBowl() {
    return { brothId: null, tempId: 'warm', noodleId: null, doneness: null, toppings: [], spice: 0 };
  }`,
    replace: `  createEmptyBowl() {
    return { brothId: null, tempId: 'warm', noodleId: null, doneness: null, toppings: [], spice: 0 };
  }

  createEmptyCooker() {
    return { active: false, noodleId: null, progress: 0, duration: 3.2, sweetStart: 0.56, sweetEnd: 0.78 };
  }

  resetAllBowls() {
    this.activeBowlIdx = 0;
    this.bowls = Array.from({ length: this.maxBowls }, () => this.createEmptyBowl());
    this.noodleCookers = Array.from({ length: this.maxBowls }, () => this.createEmptyCooker());
    this.renderBowlSlots();
  }

  initBowlSlotsUI() {
    const bar = document.getElementById('bowlSlotsBar');
    if (!bar) return;
    bar.innerHTML = '';
    for (let i = 0; i < this.maxBowls; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bowl-slot';
      btn.dataset.slot = String(i);
      btn.addEventListener('click', () => {
        this.audio.init();
        this.switchBowl(i);
      });
      bar.appendChild(btn);
    }
    this.renderBowlSlots();
  }

  switchBowl(idx) {
    if (idx < 0 || idx >= this.maxBowls) return;
    this.activeBowlIdx = idx;
    this.audio.playClick();
    this.refreshStationUI();
    this.renderBowlSlots();
    if (idx === 1) this.tutorial.notifyAction('switch_bowl');
    if (this.tutorial.active) this.tutorial.updateHighlight();
  }

  renderBowlSlots() {
    const bar = document.getElementById('bowlSlotsBar');
    if (!bar) return;
    const buttons = bar.querySelectorAll('.bowl-slot');
    buttons.forEach((btn, i) => {
      const b = this.bowls[i];
      const c = this.noodleCookers[i];
      if (!b || !c) return;

      const isActive = i === this.activeBowlIdx;
      const inSweet = c.active && c.progress >= c.sweetStart && c.progress <= c.sweetEnd;

      const cls = 'bowl-slot' +
        (isActive ? ' active' : '') +
        (inSweet ? ' ready-lift' : (c.active ? ' cooking' : ''));

      const icons = [];
      if (b.brothId) {
        const br = GAME_DATA.broths.find((x) => x.id === b.brothId);
        if (br) icons.push(br.icon);
      }
      if (b.noodleId) icons.push('🍜');
      if (b.toppings.length) icons.push('+' + b.toppings.length);

      let statusText = '';
      if (inSweet) statusText = 'LIFT!';
      else if (c.active) statusText = '⏳' + Math.round(c.progress * 100) + '%';
      else if (icons.length) statusText = icons.join('');
      else statusText = 'Empty';

      const keyHint = i === this.activeBowlIdx ? \`<span class="slot-key">\${KEYS.switchBowl.toUpperCase()}</span>\` : '';
      const html = \`<span>Bowl \${i + 1}</span><span class="slot-status">\${statusText}</span>\${keyHint}\`;

      if (btn._lastCls !== cls) {
        btn.className = cls;
        btn._lastCls = cls;
      }
      if (btn._lastHtml !== html) {
        btn.innerHTML = html;
        btn._lastHtml = html;
      }
    });
  }

  positionBowlBar() {
    const bar = document.getElementById('bowlSlotsBar');
    const st = document.getElementById('stationBar');
    if (!bar || !st || st.classList.contains('hidden')) return;
    const short = this.h < 540;
    const stBottom = parseFloat(getComputedStyle(st).bottom) || (short ? 3 : 8);
    const stH = st.offsetHeight || (short ? 76 : 140);
    bar.style.bottom = (stBottom + stH + (short ? 3 : 6)) + 'px';
  }`
  },
  {
    name: 'Initialize #bowlSlotsBar UI in bindUI',
    guard: 'this.initBowlSlotsUI();',
    find: "    document.getElementById('btnServe').addEventListener('click', () => this.serveCurrentBowl());",
    replace: "    this.initBowlSlotsUI();\n    document.getElementById('btnServe').addEventListener('click', () => this.serveCurrentBowl());"
  },
  {
    name: 'Bind B key (KEYS.switchBowl) to cycle between bowl slots',
    guard: 'KEYS.switchBowl',
    find: `      } else if (key.toLowerCase() === KEYS.lights) {
        this.lightsDim = !this.lightsDim;`,
    replace: `      } else if (key.toLowerCase() === KEYS.switchBowl) {
        this.switchBowl((this.activeBowlIdx + 1) % this.maxBowls);
      } else if (key.toLowerCase() === KEYS.lights) {
        this.lightsDim = !this.lightsDim;`
  },
  {
    name: 'Allow tapping directly on any of the 3 counter bowls to switch slots',
    guard: 'getBowlSlotPositions()',
    find: `          this.spawnPopup('Wiped clean! ✨', x, y - 16, PALETTE.mint);
          this.updateHUD();
          return;
        }
      }
    });`,
    replace: `          this.spawnPopup('Wiped clean! ✨', x, y - 16, PALETTE.mint);
          this.updateHUD();
          return;
        }
      }
      // Tap directly on any bowl on the counter to switch active slot
      const positions = this.getBowlSlotPositions();
      for (let i = positions.length - 1; i >= 0; i--) {
        const bp = positions[i];
        const hitR = 62 * bp.scale;
        if (Math.hypot(x - bp.x, y - bp.y) < hitR) {
          this.switchBowl(i);
          return;
        }
      }
    });`
  },
  {
    name: 'Reposition #bowlSlotsBar on window resize',
    guard: 'this.positionBowlBar();\n  }\n\n  showInfo',
    find: `    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  showInfo`,
    replace: `    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.positionBowlBar();
  }

  showInfo`
  },
  {
    name: 'Hide #bowlSlotsBar on Main Menu',
    guard: "document.getElementById('bowlSlotsBar')?.classList.add('hidden');",
    find: "    document.getElementById('tipTray').classList.add('hidden');",
    replace: "    document.getElementById('tipTray').classList.add('hidden');\n    document.getElementById('bowlSlotsBar')?.classList.add('hidden');"
  },
  {
    name: 'Reset all 3 bowls when starting a service day',
    guard: 'this.spawnTimer = 3.8;\n    this.resetAllBowls();',
    find: `    this.spawnTimer = 3.8;
    this.bowl = this.createEmptyBowl();
    this.noodleCooker.active = false;`,
    replace: `    this.spawnTimer = 3.8;
    this.resetAllBowls();`
  },
  {
    name: 'Show and position #bowlSlotsBar on startServiceDay',
    guard: "document.getElementById('bowlSlotsBar')?.classList.remove('hidden');",
    find: `    document.getElementById('stationBar').classList.remove('hidden');

    this.refreshStationUI();`,
    replace: `    document.getElementById('stationBar').classList.remove('hidden');
    document.getElementById('bowlSlotsBar')?.classList.remove('hidden');

    this.positionBowlBar();
    this.refreshStationUI();`
  },
  {
    name: 'Notify tutorial for both Bowl 1 broth and Bowl 2 simultaneous broth',
    guard: "this.tutorial.notifyAction('bowl2_broth')",
    find: `    this.audio.playSplash();
    this.refreshStationUI();
    this.tutorial.notifyAction('broth');`,
    replace: `    this.audio.playSplash();
    this.refreshStationUI();
    if (this.activeBowlIdx === 0) this.tutorial.notifyAction('broth');
    else this.tutorial.notifyAction('bowl2_broth');`
  },
  {
    name: 'Give tutorial noodle cooking a generous, relaxed pace & wider green arc',
    guard: 'const tutPace = this.tutorial.active ? 1.85 : 1;',
    find: `    const relaxedBonus = this.settings.relaxed || this.tutorial.active ? 0.08 : 0;
    const upgradeSweet = (this.upgrades.sweetSpot || 0) * 0.04;
    const speedMult = Math.max(0.5, 1 - (this.upgrades.cooker || 0) * 0.18);
    this.noodleCooker = {
      active: true,
      noodleId: n.id,
      progress: 0,
      duration: n.cookTime * speedMult,
      sweetStart: Math.max(0.18, n.sweetStart - relaxedBonus - upgradeSweet),
      sweetEnd: Math.min(0.94, n.sweetEnd + relaxedBonus + upgradeSweet)
    };
    this.audio.playSplash();
    this.refreshStationUI();`,
    replace: `    const relaxedBonus = this.settings.relaxed || this.tutorial.active ? 0.10 : 0;
    const upgradeSweet = (this.upgrades.sweetSpot || 0) * 0.04;
    const tutPace = this.tutorial.active ? 1.85 : 1;
    const speedMult = Math.max(0.5, 1 - (this.upgrades.cooker || 0) * 0.18);
    this.noodleCookers[this.activeBowlIdx] = {
      active: true,
      noodleId: n.id,
      progress: 0,
      duration: n.cookTime * speedMult * tutPace,
      sweetStart: Math.max(0.16, n.sweetStart - relaxedBonus - upgradeSweet),
      sweetEnd: Math.min(0.94, n.sweetEnd + relaxedBonus + upgradeSweet)
    };
    this.audio.playSplash();
    this.refreshStationUI();
    if (this.activeBowlIdx === 0) this.tutorial.notifyAction('cook_start');`
  },
  {
    name: 'Upgrade handleCookOrLift to per-slot liftNoodleSlot(slotIdx)',
    guard: 'liftNoodleSlot(slotIdx)',
    find: `  handleCookOrLift() {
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
    this.spawnPopup(\`Noodles: \${doneness.toUpperCase()}\`, this.w * 0.5, this.h * 0.56, doneness === 'perfect' ? PALETTE.mint : PALETTE.noodle);
    this.refreshStationUI();
    if (doneness === 'perfect') this.tutorial.notifyAction('noodles');
  }`,
    replace: `  handleCookOrLift() {
    this.audio.init();
    if (!this.noodleCookers[this.activeBowlIdx].active) {
      this.startNoodleCook(GAME_DATA.noodles[0].id);
      return;
    }
    this.liftNoodleSlot(this.activeBowlIdx);
  }

  liftNoodleSlot(slotIdx) {
    const cooker = this.noodleCookers[slotIdx];
    const targetBowl = this.bowls[slotIdx];
    if (!cooker || !cooker.active || !targetBowl) return;
    const p = cooker.progress;
    let doneness = 'raw';
    if (p >= cooker.sweetStart && p <= cooker.sweetEnd) {
      doneness = 'perfect';
      this.audio.playPerfect();
    } else if (p > cooker.sweetEnd) {
      doneness = 'soft';
      this.audio.playSplash();
    } else if (p >= cooker.sweetStart - 0.16) {
      doneness = 'al_dente';
      this.audio.playSplash();
    } else {
      doneness = 'raw';
      this.audio.playBad();
    }
    targetBowl.noodleId = cooker.noodleId;
    targetBowl.doneness = doneness;
    cooker.active = false;
    const pos = this.getBowlSlotPositions()[slotIdx] || { x: this.w * 0.5, y: this.h * 0.56 };
    this.spawnPopup(\`Bowl \${slotIdx + 1}: \${doneness.toUpperCase()}\`, pos.x, pos.y - 34, doneness === 'perfect' ? PALETTE.mint : PALETTE.noodle);
    this.refreshStationUI();
    if (doneness === 'perfect') {
      if (slotIdx === 0) this.tutorial.notifyAction('lift_bowl1');
      this.tutorial.notifyAction('noodles');
    }
  }`
  },
  {
    name: 'Sync #bowlSlotsBar inside refreshStationUI',
    guard: "this.renderBowlSlots();\n    if (this.state === 'service') this.renderTickets();",
    find: `    document.getElementById('btnCookLift').textContent = this.noodleCooker.active ? 'LIFT NOW!' : 'Cook / Lift';
    if (this.state === 'service') this.renderTickets();`,
    replace: `    document.getElementById('btnCookLift').textContent = this.noodleCooker.active ? 'LIFT NOW!' : 'Cook / Lift';
    this.renderBowlSlots();
    if (this.state === 'service') this.renderTickets();`
  },
  {
    name: 'Give short screens clean clearance above #bowlSlotsBar in getSceneLayout',
    guard: 'const bottomSafe = this.h - 112;',
    find: '    const bottomSafe = this.h - 86;',
    replace: '    const bottomSafe = this.h - 112;'
  },
  {
    name: 'Add getBowlSlotPositions helper right before getSeatX',
    guard: 'getBowlSlotPositions()',
    find: '  getSeatX(seat) {',
    replace: `  getBowlSlotPositions() {
    const sl = this.getSceneLayout();
    const spacing = sl.short ? Math.min(92, this.w * 0.21) : Math.min(185, this.w * 0.16);
    return Array.from({ length: this.maxBowls }, (_, i) => ({
      x: sl.bowlX + (i - 1) * spacing,
      y: sl.bowlY + (i === this.activeBowlIdx ? 0 : (sl.short ? -3 : -6)),
      scale: sl.bowlScale * (i === this.activeBowlIdx ? 1 : 0.72)
    }));
  }

  getSeatX(seat) {`
  },
  {
    name: 'Emit steam from any hot/warm bowl among the 3 slots',
    guard: 'const steamingIndices = [];',
    find: `    if (!this.settings.reduceMotion && Math.random() < 0.16 * density) {
      const sl = this.getSceneLayout();
      this.steamParticles.push({
        x: sl.bowlX + (Math.random() - 0.5) * 34 * sl.bowlScale,
        y: sl.bowlY - 8 * sl.bowlScale,
        vy: (-24 - Math.random() * 18) * sl.bowlScale,
        r: (5 + Math.random() * 6) * sl.bowlScale,
        life: 1.4,
        maxLife: 1.4
      });
    }`,
    replace: `    if (!this.settings.reduceMotion && Math.random() < 0.18 * density) {
      const positions = this.getBowlSlotPositions();
      const steamingIndices = [];
      for (let i = 0; i < this.maxBowls; i++) {
        const b = this.bowls[i];
        const t = GAME_DATA.temperatures.find((x) => x.id === b.tempId);
        if (b.brothId && t?.steam) steamingIndices.push(i);
      }
      if (steamingIndices.length) {
        const idx = steamingIndices[Math.floor(Math.random() * steamingIndices.length)];
        const bp = positions[idx];
        this.steamParticles.push({
          x: bp.x + (Math.random() - 0.5) * 30 * bp.scale,
          y: bp.y - 6 * bp.scale,
          vy: (-24 - Math.random() * 18) * bp.scale,
          r: (5 + Math.random() * 5) * bp.scale,
          life: 1.4,
          maxLife: 1.4
        });
      }
    }`
  },
  {
    name: 'Update all 3 independent noodle cookers simultaneously in update(dt)',
    guard: 'let anyCookerActive = false;',
    find: `    if (this.noodleCooker.active) {
      this.noodleCooker.progress += dt / this.noodleCooker.duration;
      const midSweet = (this.noodleCooker.sweetStart + this.noodleCooker.sweetEnd) / 2;
      if (!this.tutorial.active && (this.upgrades.sousBot >= 1 || this.botBuffTimer > 0) && this.noodleCooker.progress >= midSweet) {
        this.handleCookOrLift();
      } else if (this.noodleCooker.progress >= 1) {
        this.handleCookOrLift();
      }
    }`,
    replace: `    let anyCookerActive = false;
    const tutStep = this.tutorial.active ? GAME_DATA.tutorialSteps[this.tutorial.stepIdx]?.id : null;
    for (let i = 0; i < this.maxBowls; i++) {
      const c = this.noodleCookers[i];
      if (!c.active) continue;
      anyCookerActive = true;
      const midSweet = (c.sweetStart + c.sweetEnd) / 2;
      c.progress += dt / c.duration;
      // During tutorial multitasking steps, gently hold Bowl 1 in the green arc
      if (this.tutorial.active && i === 0 && (tutStep === 'switch_bowl' || tutStep === 'bowl2_broth' || tutStep === 'lift_bowl1')) {
        if (c.progress > midSweet) c.progress = midSweet;
      } else if (!this.tutorial.active && (this.upgrades.sousBot >= 1 || this.botBuffTimer > 0) && c.progress >= midSweet) {
        this.liftNoodleSlot(i);
      } else if (c.progress >= 1) {
        this.liftNoodleSlot(i);
      }
    }
    if (anyCookerActive) this.renderBowlSlots();`
  }
];

const newDrawCounterAndBowl = `drawCounterAndBowl(ctx) {
    if (this.state !== 'service') return;
    const positions = this.getBowlSlotPositions();
    // Draw inactive bowls behind, active bowl on top
    const drawOrder = [];
    for (let i = 0; i < this.maxBowls; i++) {
      if (i !== this.activeBowlIdx) drawOrder.push(i);
    }
    drawOrder.push(this.activeBowlIdx);

    drawOrder.forEach((i) => {
      const bowl = this.bowls[i];
      const cooker = this.noodleCookers[i];
      const pos = positions[i];
      const isActive = i === this.activeBowlIdx;
      const bx = pos.x;
      const by = pos.y;

      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(pos.scale, pos.scale);
      if (!isActive) ctx.globalAlpha = 0.92;

      // Active bowl glow ring
      if (isActive) {
        ctx.strokeStyle = PALETTE.noodle;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, 26, 72, 20, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 26, 66, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bowl body
      ctx.fillStyle = PALETTE.paper;
      ctx.beginPath();
      ctx.arc(0, 0, 58, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = isActive ? PALETTE.chili : PALETTE.woodLight;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Bowl rim
      ctx.fillStyle = '#2d2420';
      ctx.beginPath();
      ctx.ellipse(0, 0, 58, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      // Broth inside
      if (bowl.brothId) {
        const b = GAME_DATA.broths.find((x) => x.id === bowl.brothId);
        if (b) {
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.ellipse(0, 2, 50, 13, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Noodles inside
      if (bowl.noodleId) {
        const n = GAME_DATA.noodles.find((x) => x.id === bowl.noodleId);
        if (n) {
          ctx.strokeStyle = n.color;
          ctx.lineWidth = 3;
          for (let j = -2; j <= 2; j++) {
            ctx.beginPath();
            ctx.arc(j * 10, 1, 14, 0.1, Math.PI - 0.1);
            ctx.stroke();
          }
        }
      }

      // Toppings inside
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      bowl.toppings.forEach((tid, idx) => {
        const t = GAME_DATA.toppings.find((x) => x.id === tid);
        if (!t) return;
        const angle = (idx / Math.max(1, bowl.toppings.length)) * Math.PI * 2;
        ctx.fillText(t.icon, Math.cos(angle) * 24, Math.sin(angle) * 6 + 4);
      });

      // Slot number tag on bowl front
      ctx.fillStyle = isActive ? PALETTE.noodle : PALETTE.woodDark;
      ctx.beginPath();
      ctx.arc(0, 38, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isActive ? '#241b17' : PALETTE.paper;
      ctx.font = 'bold 14px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), 0, 43);

      // Mini floating cooking ring on background bowls that are boiling
      if (!isActive && cooker && cooker.active) {
        const mr = 20;
        const my = -34;
        ctx.fillStyle = 'rgba(15, 16, 48, 0.85)';
        ctx.beginPath();
        ctx.arc(0, my, mr + 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(246, 231, 200, 0.25)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, my, mr, 0, Math.PI * 2);
        ctx.stroke();
        const sa = -Math.PI / 2 + cooker.sweetStart * Math.PI * 2;
        const ea = -Math.PI / 2 + cooker.sweetEnd * Math.PI * 2;
        ctx.strokeStyle = PALETTE.mint;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, my, mr, sa, ea);
        ctx.stroke();
        const ca = -Math.PI / 2 + cooker.progress * Math.PI * 2;
        ctx.strokeStyle = PALETTE.noodle;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, my);
        ctx.lineTo(Math.cos(ca) * (mr + 3), my + Math.sin(ca) * (mr + 3));
        ctx.stroke();
      }

      ctx.restore();
    });

    // Steam drawn in world coordinates across all steaming bowls
    this.steamParticles.forEach((p) => {
      const alpha = (p.life / p.maxLife) * 0.35;
      ctx.fillStyle = 'rgba(246, 231, 200, ' + alpha + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }`;

// ------------------------------------------------------------
// EXECUTION
// ------------------------------------------------------------
console.log(DRY_RUN ? '=== MULTI-BOWL PARALLEL COOKING DRY RUN ===' : '=== APPLYING MULTI-BOWL PARALLEL COOKING PATCH ===');

console.log('\n[1/4] Patching index.html...');
applyExactPatches('index.html', htmlPatches);

console.log('\n[2/4] Patching style.css...');
const cssPath = path.join(ROOT, 'style.css');
const cssText = fs.readFileSync(cssPath, 'utf8');
if (!cssText.includes(cssMarker)) {
  console.log('  [OK] Append multi-bowl & mobile clearance styles');
  if (!DRY_RUN) fs.writeFileSync(cssPath, cssText + cssAddition, 'utf8');
} else {
  console.log('  [SKIP] Multi-bowl styles already present');
}

console.log('\n[3/4] Updating data.js (13-step parallel cooking tutorial)...');
const dataPath = path.join(ROOT, 'data.js');
const dataText = fs.readFileSync(dataPath, 'utf8');
const dataRes = replaceBlock(dataText, 'data.js', 'Update tutorialSteps for parallel multi-bowl prep', 'tutorialSteps: [', '[', ']', newTutorialStepsBlock);
if (!DRY_RUN && dataRes.changed) {
  fs.writeFileSync(dataPath, dataRes.content, 'utf8');
}

console.log('\n[4/4] Patching game.js...');
applyExactPatches('game.js', gamePatches);
const gamePath = path.join(ROOT, 'game.js');
const gameText = fs.readFileSync(gamePath, 'utf8');
const drawRes = replaceBlock(gameText, 'game.js', 'Upgrade drawCounterAndBowl to draw 3 bowls & mini cooking rings', 'drawCounterAndBowl(ctx) {', '{', '}', newDrawCounterAndBowl);
if (!DRY_RUN && drawRes.changed) {
  fs.writeFileSync(gamePath, drawRes.content, 'utf8');
}

console.log(DRY_RUN ? '\nDry run passed! Run `node patch.js` to apply.' : '\nMulti-bowl parallel cooking & updated tutorial applied! Reload index.html to play.');