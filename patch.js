#!/usr/bin/env node
// Space Noodle Shop — Mobile Landscape Layout & Tutorial Fix Patcher
// Usage:
//   node patch.js --dry-run   (preview changes without writing)
//   node patch.js             (apply changes directly, no backups)

const fs = require('fs');
const path = require('path');

const DRY_RUN = process.argv.includes('--dry-run');
const ROOT = process.cwd();

for (const file of ['index.html', 'style.css', 'game.js']) {
  if (!fs.existsSync(path.join(ROOT, file))) {
    console.error(`[ABORT] Missing required file: ${file}`);
    process.exit(1);
  }
}

// ------------------------------------------------------------
// 1. index.html — add viewport-fit=cover
// ------------------------------------------------------------
const htmlPatches = [
  {
    name: 'Enable viewport-fit=cover for mobile notches/nav bars',
    find: '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />',
    replace: '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />'
  }
];

// ------------------------------------------------------------
// 2. style.css — mobile landscape & touch overhaul (appended once)
// ------------------------------------------------------------
const cssMarker = '/* === MOBILE LANDSCAPE OVERHAUL === */';
const cssAddition = `
${cssMarker}
html, body, #app {
  height: 100vh;
  height: 100dvh;
}

.color-dot {
  border: 1px solid rgba(255, 255, 255, 0.55);
}

/* Allow smooth touch scrolling inside overflow containers */
.hud-left, #ticketRail, #stationBar {
  touch-action: pan-x;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}
.hud-left::-webkit-scrollbar, #ticketRail::-webkit-scrollbar, #stationBar::-webkit-scrollbar {
  display: none;
}
.paper-card, .menu-card, .almanac-list, .prep-list, .settings-list, #tutorialCard {
  touch-action: pan-y;
}

/* Keep right HUD buttons pinned and left pills scrollable instead of wrapping */
#hud {
  gap: 6px;
}
.hud-left {
  flex: 1;
  min-width: 0;
  flex-wrap: nowrap;
  overflow-x: auto;
}
.hud-right {
  flex-shrink: 0;
  flex-wrap: nowrap;
}
.hud-pill {
  white-space: nowrap;
  flex-shrink: 0;
}

/* Never let toppings/cards collapse into a tall vertical tower */
#ticketRail {
  flex-wrap: nowrap;
  justify-content: safe center;
}
.ticket {
  flex: 0 0 auto;
}
#stationBar {
  flex-wrap: nowrap;
  justify-content: safe center;
  overflow-x: auto;
  overflow-y: hidden;
}
.station-card {
  flex: 0 0 auto;
  min-width: 0;
}
#brothButtons, #noodleButtons {
  flex-wrap: nowrap;
}
#toppingButtons {
  display: grid;
  grid-template-columns: repeat(3, auto);
  gap: 4px;
}

/* Hide desktop hotkey badges on touch devices (keeps color+shape tags on toppings) */
@media (pointer: coarse) {
  #brothButtons .item-tag,
  #noodleButtons .item-tag,
  .key-hint {
    display: none;
  }
}

/* Dynamic tutorial card flip to avoid covering highlighted targets */
#tutorialCard.tut-right {
  left: auto !important;
  right: 8px !important;
}

/* Short viewports (mobile landscape with browser chrome: ~260–540px tall) */
@media (max-height: 540px) {
  #hud {
    top: 3px;
    left: max(4px, env(safe-area-inset-left));
    right: max(4px, env(safe-area-inset-right));
    gap: 4px;
  }
  .hud-left, .hud-right {
    gap: 3px;
  }
  .hud-pill {
    padding: 2px 6px;
    font-size: 10px;
    border-width: 1.5px;
    box-shadow: none;
  }
  .hud-btn {
    min-width: 30px;
    min-height: 30px;
    width: 30px;
    height: 30px;
    font-size: 13px;
    border-radius: 8px;
    border-width: 1.5px;
    padding: 0;
  }

  /* Compact horizontal ticket strip directly under HUD */
  #ticketRail {
    top: 36px;
    left: max(4px, env(safe-area-inset-left));
    right: max(4px, env(safe-area-inset-right));
    gap: 6px;
    padding: 0 2px 2px;
  }
  .ticket {
    min-width: 122px;
    max-width: 165px;
    padding: 4px 7px;
    border-radius: 7px;
    border-width: 1.5px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
  }
  .ticket.selected {
    transform: translateY(1px);
  }
  .ticket-head {
    font-size: 10px;
    padding-bottom: 2px;
    margin-bottom: 2px;
  }
  .ticket-body {
    font-size: 9.5px;
    line-height: 1.18;
    white-space: nowrap;
  }
  .ticket-hint {
    font-size: 9px;
    margin-top: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ticket-checklist {
    margin-top: 2px;
    gap: 3px;
    font-size: 8.5px;
  }
  .chk-pill {
    padding: 1px 4px;
  }
  .patience-bar {
    margin-top: 3px;
    height: 4px;
  }

  /* Move event banner cleanly above station dock so it never covers tickets */
  .event-banner {
    top: auto;
    bottom: 85px;
    font-size: 9.5px;
    padding: 2px 10px;
    max-width: 90vw;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Single-row compact bottom dock (~80px max height) */
  #stationBar {
    bottom: max(3px, env(safe-area-inset-bottom));
    left: max(4px, env(safe-area-inset-left));
    right: max(4px, env(safe-area-inset-right));
    gap: 4px;
    max-height: 82px;
  }
  .station-card {
    padding: 3px 5px;
    gap: 3px;
    border-radius: 10px;
    border-width: 1.5px;
    justify-content: space-between;
  }
  .station-wide {
    flex: 0 0 auto;
    max-width: none;
  }
  .station-title {
    font-size: 8.5px;
    line-height: 1;
    letter-spacing: 0.2px;
    white-space: nowrap;
  }
  .btn-row {
    gap: 3px;
  }
  #toppingButtons {
    gap: 3px;
  }
  .item-btn {
    min-height: 27px;
    height: 27px;
    min-width: 40px;
    padding: 1px 5px;
    font-size: 9.5px;
    line-height: 1.05;
    border-radius: 7px;
    border-width: 1.5px;
    gap: 0;
    white-space: nowrap;
  }
  #toppingButtons .item-btn {
    min-width: 52px;
    font-size: 9px;
    padding: 1px 4px;
  }
  .item-tag {
    font-size: 8px;
    line-height: 1;
  }
  .color-dot {
    width: 6px;
    height: 6px;
    margin-right: 2px;
  }
  .temp-row, .spice-row, .serve-row {
    gap: 3px;
  }
  .mini-btn {
    min-width: 30px;
    min-height: 27px;
    height: 27px;
    padding: 0 4px;
    font-size: 12px;
    border-radius: 7px;
    border-width: 1.5px;
  }
  .temp-label, .spice-label {
    font-size: 10px;
    white-space: nowrap;
  }
  .action-btn, .serve-btn, .secondary-btn {
    min-height: 27px;
    height: 27px;
    padding: 0 8px;
    font-size: 10px;
    border-radius: 7px;
    white-space: nowrap;
  }
  .secondary-btn {
    min-width: 30px;
  }
  .tube-btn {
    min-width: 48px;
    font-size: 9.5px;
  }

  /* Collectible Tip Coin */
  #tipTray {
    top: 44%;
  }
  .tip-coin-btn {
    min-height: 36px;
    padding: 6px 12px;
    font-size: 12px;
  }

  /* Compact Tutorial Card that fits between ticket rail & station dock */
  #tutorialCard {
    top: 90px;
    left: max(6px, env(safe-area-inset-left));
    width: min(258px, 46vw);
    max-height: calc(100dvh - 176px);
    overflow-y: auto;
    padding: 6px 8px;
    border-radius: 10px;
    border-width: 1.5px;
  }
  .tut-header {
    margin-bottom: 2px;
  }
  .tut-bot {
    font-size: 10px;
  }
  .tut-dots {
    gap: 3px;
  }
  .tut-dot {
    width: 6px;
    height: 6px;
  }
  .tut-title {
    font-size: 11px;
    margin-bottom: 2px;
  }
  .tut-goal {
    font-size: 9.5px;
    line-height: 1.22;
    margin-bottom: 4px;
  }
  .tut-keys {
    gap: 3px;
    margin-bottom: 4px;
  }
  .keycap {
    padding: 2px 5px;
    font-size: 9px;
    border-width: 1px;
  }
  .tut-actions {
    gap: 3px;
  }
  .tut-btn {
    min-height: 24px;
    padding: 2px 6px;
    font-size: 9.5px;
    border-radius: 6px;
  }
  .tut-dont-ask {
    margin-top: 4px;
    font-size: 9px;
  }
  #tutRing {
    border-width: 2.5px;
    border-radius: 9px;
  }
  #tutArrow {
    font-size: 18px;
  }
  #tutArrow.big-hint {
    font-size: 26px;
  }
  #tutEdgeArrow {
    font-size: 20px;
    padding: 4px 8px;
  }

  /* Compact Modals & Main Menu (2-column grid so all buttons fit without scrolling) */
  .menu-card {
    padding: 12px 16px;
    width: min(460px, 92vw);
    max-height: 92dvh;
    overflow-y: auto;
    border-radius: 14px;
  }
  .menu-badge { font-size: 10px; }
  .menu-title { font-size: 1.35em; margin: 2px 0; }
  .menu-sub { font-size: 0.78em; margin: 0 0 8px; }
  .menu-buttons {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }
  .primary-btn, .menu-btn {
    min-height: 36px;
    font-size: 0.8em;
    padding: 4px 10px;
    border-radius: 9px;
  }
  .content-note { margin: 7px 0 0; font-size: 10px; }
  .paper-card {
    padding: 12px 16px;
    width: min(520px, 94vw);
    max-height: 90dvh;
    border-radius: 14px;
  }
  .paper-card h2 {
    font-size: 1.1em;
    margin: 0 0 6px;
  }
  .settings-list, .almanac-list, .prep-list {
    margin: 8px 0 10px;
    gap: 6px;
  }
}
`;

// ------------------------------------------------------------
// 3. game.js — Responsive canvas layout + smarter tutorial targeting
// ------------------------------------------------------------
const gamePatches = [
  {
    name: 'Add scrollTargetIntoView & responsive updateHighlight to TutorialController',
    find: `    this.updateHighlight();
  }

  keyLabel(kName) {`,
    replace: `    const tEl = document.querySelector(step.target);
    this.scrollTargetIntoView(tEl);
    this.updateHighlight();
  }

  scrollTargetIntoView(el) {
    if (!el) return;
    const container = el.closest('#ticketRail, #stationBar');
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const eRect = el.getBoundingClientRect();
    if (eRect.left < cRect.left + 8 || eRect.right > cRect.right - 8) {
      const targetLeft = container.scrollLeft + (eRect.left - cRect.left) - (cRect.width / 2 - eRect.width / 2);
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }

  keyLabel(kName) {`
  },
  {
    name: 'Upgrade TutorialController.updateHighlight to clamp ring, flip arrow, and move card away from target',
    find: `    const rect = el.getBoundingClientRect();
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
    ring.style.left = \`\${rect.left - 4}px\`;
    ring.style.top = \`\${rect.top - 4}px\`;
    ring.style.width = \`\${rect.width + 8}px\`;
    ring.style.height = \`\${rect.height + 8}px\`;

    arrow.style.left = \`\${rect.left + rect.width / 2}px\`;
    arrow.style.top = \`\${Math.max(8, rect.top - 36)}px\`;`,
    replace: `    const rect = el.getBoundingClientRect();
    const offScreen = rect.right < 4 || rect.left > window.innerWidth - 4 || rect.bottom < 4 || rect.top > window.innerHeight - 4;
    if (offScreen) {
      ring.style.display = 'none';
      arrow.style.display = 'none';
      edge.classList.remove('hidden');
      edge.textContent = rect.left < 4 ? '⬅' : '➜';
      edge.style.left = rect.left < 4 ? '8px' : 'auto';
      edge.style.right = rect.left < 4 ? 'auto' : '8px';
      return;
    }

    edge.classList.add('hidden');
    ring.style.display = 'block';
    arrow.style.display = 'block';

    const short = window.innerHeight < 540;
    const card = document.getElementById('tutorialCard');
    if (card && short) {
      const targetCenterX = rect.left + rect.width / 2;
      card.classList.toggle('tut-right', targetCenterX < window.innerWidth * 0.52);
    } else if (card) {
      card.classList.remove('tut-right');
    }

    const pad = short ? 2 : 4;
    const left = Math.max(2, rect.left - pad);
    const top = Math.max(2, rect.top - pad);
    const width = Math.min(window.innerWidth - left - 2, rect.width + pad * 2);
    const height = Math.min(window.innerHeight - top - 2, rect.height + pad * 2);
    ring.style.left = left + 'px';
    ring.style.top = top + 'px';
    ring.style.width = Math.max(12, width) + 'px';
    ring.style.height = Math.max(12, height) + 'px';

    arrow.style.left = Math.max(16, Math.min(window.innerWidth - 16, rect.left + rect.width / 2)) + 'px';
    if (rect.top < (short ? 26 : 38)) {
      arrow.textContent = '▲';
      arrow.style.top = Math.min(window.innerHeight - 28, rect.bottom + 2) + 'px';
    } else {
      arrow.textContent = '▼';
      arrow.style.top = Math.max(4, rect.top - (short ? 22 : 34)) + 'px';
    }`
  },
  {
    name: 'Adjust drag-drop topping zone for short screens and clear on pointercancel',
    find: `    window.addEventListener('pointerup', (e) => {
      if (this.dragTopping) {
        if (e.clientY > this.h * 0.42 && e.clientY < this.h * 0.78) {
          this.addTopping(this.dragTopping.id);
        }
        this.dragTopping = null;
      }
    });`,
    replace: `    window.addEventListener('pointerup', (e) => {
      if (this.dragTopping) {
        const minY = this.h < 540 ? 86 : this.h * 0.42;
        const maxY = this.h < 540 ? this.h - 84 : this.h * 0.78;
        if (e.clientY > minY && e.clientY < maxY) {
          this.addTopping(this.dragTopping.id);
        }
        this.dragTopping = null;
      }
    });

    window.addEventListener('pointercancel', () => {
      this.dragTopping = null;
    });`
  },
  {
    name: 'Add getSceneLayout helper method next to getSeatX',
    find: `  getSeatX(seat) {`,
    replace: `  getSceneLayout() {
    const short = this.h < 540;
    if (!short) {
      return {
        short: false,
        counterY: this.h * 0.56,
        customerY: this.h * 0.53,
        floaterY: this.h * 0.44,
        charScale: 1,
        bowlX: this.w * 0.5,
        bowlY: this.h * 0.65,
        bowlScale: 1,
        ringX: this.w * 0.24,
        ringY: this.h * 0.64,
        ringR: 42,
        botY: this.h * 0.54,
        catY: this.h * 0.55
      };
    }
    const topSafe = 90;
    const bottomSafe = this.h - 86;
    const bandH = Math.max(85, bottomSafe - topSafe);
    const counterY = Math.round(topSafe + bandH * 0.58);
    const scale = Math.max(0.5, Math.min(0.84, this.h / 460));
    return {
      short: true,
      counterY,
      customerY: counterY - 4,
      floaterY: counterY - Math.round(bandH * 0.14),
      charScale: scale,
      bowlX: this.w * 0.5,
      bowlY: Math.min(bottomSafe - 28, counterY + Math.round(8 * scale)),
      bowlScale: Math.max(0.46, Math.min(0.76, scale * 0.85)),
      ringX: Math.max(44, this.w * 0.14),
      ringY: Math.min(bottomSafe - 26, Math.max(topSafe + 26, counterY - 8)),
      ringR: Math.max(21, Math.round(28 * scale)),
      botY: counterY - 2,
      catY: counterY - 2
    };
  }

  getSeatX(seat) {`
  },
  {
    name: 'Align ambient steam particles to responsive bowl position',
    find: `    if (!this.settings.reduceMotion && Math.random() < 0.16 * density) {
      this.steamParticles.push({
        x: this.w * 0.5 + (Math.random() - 0.5) * 34,
        y: this.h * 0.61,
        vy: -24 - Math.random() * 18,
        r: 5 + Math.random() * 6,
        life: 1.4,
        maxLife: 1.4
      });
    }`,
    replace: `    if (!this.settings.reduceMotion && Math.random() < 0.16 * density) {
      const sl = this.getSceneLayout();
      this.steamParticles.push({
        x: sl.bowlX + (Math.random() - 0.5) * 34 * sl.bowlScale,
        y: sl.bowlY - 8 * sl.bowlScale,
        vy: (-24 - Math.random() * 18) * sl.bowlScale,
        r: (5 + Math.random() * 6) * sl.bowlScale,
        life: 1.4,
        maxLife: 1.4
      });
    }`
  },
  {
    name: 'Align spilled soup positions to responsive counter height',
    find: `      this.spills.push({
        x: this.w * (0.28 + Math.random() * 0.44),
        y: this.h * (0.58 + Math.random() * 0.08),
        r: 18 + Math.random() * 8
      });`,
    replace: `      const sl = this.getSceneLayout();
      this.spills.push({
        x: this.w * (0.28 + Math.random() * 0.44),
        y: sl.short ? sl.counterY + 8 + Math.random() * 12 : this.h * (0.58 + Math.random() * 0.08),
        r: sl.short ? 12 + Math.random() * 5 : 18 + Math.random() * 8
      });`
  },
  {
    name: 'Use responsive counterY in drawDinerInterior',
    find: `    ctx.strokeRect(18, 18, this.w - 36, this.h * 0.56);`,
    replace: `    const dLayout = this.getSceneLayout();
    ctx.strokeRect(18, 18, this.w - 36, dLayout.counterY);`
  },
  {
    name: 'Use responsive counterY for counter gradient in drawDinerInterior',
    find: `    const counterY = this.h * 0.56;`,
    replace: `    const counterY = dLayout.counterY;`
  },
  {
    name: 'Scale and position bowl cleanly in drawCounterAndBowl',
    find: `  drawCounterAndBowl(ctx) {
    if (this.state !== 'service') return;
    const bx = this.w * 0.5;
    const by = this.h * 0.65;`,
    replace: `  drawCounterAndBowl(ctx) {
    if (this.state !== 'service') return;
    const bLayout = this.getSceneLayout();
    const bx = bLayout.bowlX;
    const by = bLayout.bowlY;
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(bLayout.bowlScale, bLayout.bowlScale);
    ctx.translate(-bx, -by);`
  },
  {
    name: 'Restore canvas transform at end of drawCounterAndBowl',
    find: `      this.steamParticles.forEach((p) => {
        const alpha = (p.life / p.maxLife) * 0.35;
        ctx.fillStyle = \`rgba(246, 231, 200, \${alpha})\`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }`,
    replace: `      this.steamParticles.forEach((p) => {
        const alpha = (p.life / p.maxLife) * 0.35;
        ctx.fillStyle = 'rgba(246, 231, 200, ' + alpha + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  }`
  },
  {
    name: 'Scale and position Sous-Bot 9 cleanly on short screens',
    find: `    const bx = this.w * 0.14;
    const by = this.h * 0.54 + Math.sin(this.time * 4) * 3;
    ctx.save();
    ctx.translate(bx, by);`,
    replace: `    const sl = this.getSceneLayout();
    const bx = this.w * (sl.short ? 0.08 : 0.14);
    const by = sl.botY + Math.sin(this.time * 4) * 3;
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(sl.charScale, sl.charScale);`
  },
  {
    name: 'Scale and position Meowtron cleanly on short screens',
    find: `    const mx = this.w * 0.87;
    const my = this.h * 0.55;
    ctx.save();
    ctx.translate(mx, my);`,
    replace: `    const sl = this.getSceneLayout();
    const mx = this.w * (sl.short ? 0.91 : 0.87);
    const my = sl.catY;
    ctx.save();
    ctx.translate(mx, my);
    ctx.scale(sl.charScale, sl.charScale);`
  },
  {
    name: 'Scale and position noodle timing ring cleanly above dock',
    find: `    const cx = this.w * 0.24;
    const cy = this.h * 0.64;
    const r = 42;`,
    replace: `    const nl = this.getSceneLayout();
    const cx = nl.ringX;
    const cy = nl.ringY;
    const r = nl.ringR;`
  }
];

function applyPatches(file, patches) {
  const full = path.join(ROOT, file);
  let content = fs.readFileSync(full, 'utf8');
  let changed = 0;

  for (const p of patches) {
    const count = content.split(p.find).length - 1;
    if (count === 0) {
      console.log(`  [SKIP] Already applied or anchor missing: ${p.name}`);
      continue;
    }
    if (count > 1) {
      console.error(`  [ABORT] Duplicate anchor (${count} matches) in ${file}: ${p.name}`);
      process.exit(1);
    }
    content = content.replace(p.find, p.replace);
    changed++;
    console.log(`  [OK] ${p.name}`);
  }

  if (!DRY_RUN && changed > 0) {
    fs.writeFileSync(full, content, 'utf8');
  }
}

function patchCustomersResponsive() {
  const full = path.join(ROOT, 'game.js');
  let content = fs.readFileSync(full, 'utf8');

  // Case 1: Cute Customers patch applied
  const cuteFind = `      const y = this.h * (isFloater ? 0.44 : 0.53) + bob;
      const blink = Math.sin(this.time * 2.4 + c.id * 3.7) > 0.95;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scaleX, scaleY);`;

  const cuteReplace = `      const cLayout = this.getSceneLayout();
      const y = (isFloater ? cLayout.floaterY : cLayout.customerY) + bob;
      const blink = Math.sin(this.time * 2.4 + c.id * 3.7) > 0.95;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scaleX * cLayout.charScale, scaleY * cLayout.charScale);`;

  // Case 2: Original Stage 2 drawCustomers
  const origFind = `      const y = this.h * 0.53 + bob;
      const sp = c.species;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, scaleY);`;

  const origReplace = `      const cLayout = this.getSceneLayout();
      const y = cLayout.customerY + bob;
      const sp = c.species;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(cLayout.charScale, scaleY * cLayout.charScale);`;

  if (content.includes(cuteFind)) {
    content = content.replace(cuteFind, cuteReplace);
    console.log('  [OK] Scaled chibi drawCustomers for short mobile screens');
    if (!DRY_RUN) fs.writeFileSync(full, content, 'utf8');
  } else if (content.includes(origFind)) {
    content = content.replace(origFind, origReplace);
    console.log('  [OK] Scaled Stage 2 drawCustomers for short mobile screens');
    if (!DRY_RUN) fs.writeFileSync(full, content, 'utf8');
  } else {
    console.log('  [SKIP] drawCustomers already scaled or custom');
  }
}

console.log(DRY_RUN ? '=== MOBILE LAYOUT FIX DRY RUN ===' : '=== APPLYING MOBILE LAYOUT FIX ===');

console.log('\n[1/3] Patching index.html...');
applyPatches('index.html', htmlPatches);

console.log('\n[2/3] Patching style.css...');
const cssPath = path.join(ROOT, 'style.css');
const cssText = fs.readFileSync(cssPath, 'utf8');
if (!cssText.includes(cssMarker)) {
  console.log('  [OK] Append mobile landscape overhaul styles');
  if (!DRY_RUN) fs.writeFileSync(cssPath, cssText + cssAddition, 'utf8');
} else {
  console.log('  [SKIP] Mobile landscape overhaul styles already present');
}

console.log('\n[3/3] Patching game.js...');
applyPatches('game.js', gamePatches);
patchCustomersResponsive();

console.log(DRY_RUN ? '\nDry run passed! Run `node patch.js` to apply.' : '\nMobile layout fix applied! Refresh on mobile (and tap ⛶ for extra space).');