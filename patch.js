#!/usr/bin/env node
// Space Noodle Shop — Restore Skipped Multi-Bowl Blocks & Audit Missing Methods
// Usage:
//   node patch.js --dry-run   (preview changes and run audit without writing)
//   node patch.js             (apply changes directly, no backups)

const fs = require('fs');
const path = require('path');

const DRY_RUN = process.argv.includes('--dry-run');
const ROOT = process.cwd();
const GAME_FILE = path.join(ROOT, 'game.js');

if (!fs.existsSync(GAME_FILE)) {
  console.error('[ABORT] Missing required file: game.js');
  process.exit(1);
}

const raw = fs.readFileSync(GAME_FILE, 'utf8');
const eol = raw.includes('\r\n') ? '\r\n' : '\n';
let content = eol === '\r\n' ? raw.replace(/\r\n/g, '\n') : raw;

const patches = [
  {
    name: 'Add createEmptyCooker, resetAllBowls, switchBowl, initBowlSlotsUI, renderBowlSlots, positionBowlBar',
    guardRe: /^\s*createEmptyCooker\s*\(\s*\)\s*\{/m,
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

      const keyHint = i === this.activeBowlIdx ? '<span class="slot-key">' + KEYS.switchBowl.toUpperCase() + '</span>' : '';
      const html = '<span>Bowl ' + (i + 1) + '</span><span class="slot-status">' + statusText + '</span>' + keyHint;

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
    name: 'Bind B key (KEYS.switchBowl) in keydown handler',
    guardRe: /key\.toLowerCase\(\)\s*===\s*KEYS\.switchBowl/,
    find: `      } else if (key.toLowerCase() === KEYS.lights) {
        this.lightsDim = !this.lightsDim;`,
    replace: `      } else if (key.toLowerCase() === KEYS.switchBowl) {
        this.switchBowl((this.activeBowlIdx + 1) % this.maxBowls);
      } else if (key.toLowerCase() === KEYS.lights) {
        this.lightsDim = !this.lightsDim;`
  },
  {
    name: 'Show and position #bowlSlotsBar in startServiceDay()',
    guardRe: /document\.getElementById\('stationBar'\)\.classList\.remove\('hidden'\);\s*document\.getElementById\('bowlSlotsBar'\)\?\.classList\.remove\('hidden'\);\s*this\.positionBowlBar\(\);/,
    find: `    document.getElementById('stationBar').classList.remove('hidden');

    this.refreshStationUI();`,
    replace: `    document.getElementById('stationBar').classList.remove('hidden');
    document.getElementById('bowlSlotsBar')?.classList.remove('hidden');

    this.positionBowlBar();
    this.refreshStationUI();`
  },
  {
    name: 'Add getBowlSlotPositions() helper before getSeatX()',
    guardRe: /^\s*getBowlSlotPositions\s*\(\s*\)\s*\{/m,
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
  }
];

console.log(DRY_RUN ? '=== MULTI-BOWL REPAIR DRY RUN ===' : '=== APPLYING MULTI-BOWL REPAIR PATCH ===');

let changed = 0;
for (const p of patches) {
  if (p.guardRe.test(content)) {
    console.log(`  [SKIP] Already present: ${p.name}`);
    continue;
  }
  const count = content.split(p.find).length - 1;
  if (count !== 1) {
    console.error(`  [ABORT] Expected 1 anchor match in game.js, found ${count}: ${p.name}`);
    process.exit(1);
  }
  content = content.replace(p.find, () => p.replace);
  changed++;
  console.log(`  [OK] ${p.name}`);
}

// Read-only audit across all expected multi-bowl pieces & SpaceNoodleGame this.*() calls
console.log('\n[AUDIT] Checking multi-bowl methods and companion files...');
const requiredMethods = [
  'createEmptyCooker',
  'resetAllBowls',
  'switchBowl',
  'initBowlSlotsUI',
  'renderBowlSlots',
  'positionBowlBar',
  'getBowlSlotPositions',
  'liftNoodleSlot'
];

const missingMethods = requiredMethods.filter(
  (m) => !new RegExp(`^\\s{2}${m}\\s*\\(`, 'm').test(content)
);

if (missingMethods.length) {
  console.log(`  [WARN] Still missing methods in game.js: ${missingMethods.join(', ')}`);
} else {
  console.log(`  [OK] All ${requiredMethods.length} multi-bowl methods defined in game.js`);
}

// Scan SpaceNoodleGame for any unmatched direct this.<method>() calls
const clsIdx = content.indexOf('class SpaceNoodleGame');
if (clsIdx !== -1) {
  const clsBody = content.slice(clsIdx);
  const defined = new Set();
  const defRe = /^\s{2}(?:async\s+)?([a-zA-Z_$][\w$]*)\s*\([^)]*\)\s*\{/gm;
  let m;
  while ((m = defRe.exec(clsBody)) !== null) defined.add(m[1]);

  const called = new Set();
  const callRe = /\bthis\.([a-zA-Z_$][\w$]*)\s*\(/g;
  while ((m = callRe.exec(clsBody)) !== null) called.add(m[1]);

  const unmatched = [...called].filter((name) => !defined.has(name));
  if (unmatched.length) {
    console.log(`  [WARN] Unmatched this.<method>() calls in SpaceNoodleGame: ${unmatched.join(', ')}`);
  } else {
    console.log('  [OK] Zero unmatched this.<method>() calls in SpaceNoodleGame');
  }
}

const checks = [
  ['index.html', 'id="bowlSlotsBar"'],
  ['style.css', '#bowlSlotsBar'],
  ['data.js', "id: 'switch_bowl'"]
];
for (const [file, marker] of checks) {
  const fp = path.join(ROOT, file);
  const ok = fs.existsSync(fp) && fs.readFileSync(fp, 'utf8').includes(marker);
  console.log(`  ${ok ? '[OK]' : '[WARN]'} ${file} ${ok ? 'contains' : 'missing'} ${marker}`);
}

if (!DRY_RUN && changed > 0) {
  const out = eol === '\r\n' ? content.replace(/\n/g, '\r\n') : content;
  fs.writeFileSync(GAME_FILE, out, 'utf8');
}

console.log(
  DRY_RUN
    ? `\nDry run complete (${changed} patch(es) would apply). Run \`node patch.js\` to apply.`
    : `\nRepair patch applied (${changed} patch(es) written). Redeploy to Pages or reload index.html to test.`
);