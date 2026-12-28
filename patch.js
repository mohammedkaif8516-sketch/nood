#!/usr/bin/env node
// Space Noodle Shop — Stage 6 Patcher (Final Stage: Story, Chef Vortex, 3 Endings, Achievements, Endless Mode & Meowtron)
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
// 1. index.html patches
// ------------------------------------------------------------
const htmlPatches = [
  {
    name: 'Add Achievements button to Main Menu',
    find: `<button class="menu-btn" id="btnCredits">Credits</button>`,
    replace: `<button class="menu-btn" id="btnAchievements">Achievements</button>
          <button class="menu-btn" id="btnCredits">Credits</button>`
  },
  {
    name: 'Add Story Cutscene, Ending/Epilogue, and Achievements overlays',
    find: `<!-- Info Modal -->`,
    replace: `<!-- Story Cutscene Overlay -->
    <div id="storyOverlay" class="overlay hidden">
      <div class="paper-card story-card">
        <div class="story-speaker" id="storySpeaker">💌 Uncle Ladle</div>
        <h2 id="storyTitle">Welcome to Nebula Noodles</h2>
        <p id="storyText" class="info-body"></p>
        <button class="primary-btn" id="btnCloseStory">Continue</button>
      </div>
    </div>

    <!-- Achievements Overlay -->
    <div id="achOverlay" class="overlay hidden">
      <div class="paper-card">
        <h2>🏆 Achievements</h2>
        <div id="achList" class="almanac-list"></div>
        <button class="primary-btn" id="btnCloseAch">Close</button>
      </div>
    </div>

    <!-- Day 30 Ending & Epilogue Overlay -->
    <div id="endingOverlay" class="overlay hidden">
      <div class="paper-card ending-card">
        <div class="menu-badge" style="color:#7b5ea7;">DAY 30 FINALE</div>
        <h2 id="endingTitle">The Golden Ladle</h2>
        <p id="endingText" class="info-body"></p>
        <div id="endingStats" class="receipt-lines"></div>
        <div class="receipt-actions">
          <button class="primary-btn" id="btnEnterEndless">∞ Endless Mode</button>
          <button class="menu-btn" id="btnEndingMenu">Main Menu</button>
        </div>
      </div>
    </div>

    <!-- Info Modal -->`
  }
];

// ------------------------------------------------------------
// 2. style.css additions
// ------------------------------------------------------------
const cssAddition = `
/* === STAGE 6 STYLES (STORY, ENDINGS, ACHIEVEMENTS) === */
.story-card, .ending-card { width: min(490px, 92vw); }
.story-speaker {
  display: inline-block;
  background: var(--space-mid);
  color: var(--noodle);
  padding: 4px 12px;
  border-radius: 999px;
  font-weight: 800;
  font-size: 0.82em;
  margin-bottom: 6px;
}
.ach-unlocked { border-color: var(--mint) !important; background: rgba(6, 214, 160, 0.14) !important; }
.ach-locked { opacity: 0.6; }
`;

// ------------------------------------------------------------
// 3. data.js patches (Story Cutscenes, Endings, Achievements)
// ------------------------------------------------------------
const dataPatches = [
  {
    name: 'Add Story Cutscenes, 3 Endings, and Achievements to GAME_DATA',
    find: `  stationNews: [`,
    replace: `  storyCutscenes: {
    1: {
      speaker: '💌 Uncle Ladle',
      title: 'A Letter from Uncle Ladle',
      text: '“My dear chef! Nebula Noodles is yours now. Keep Landlord Zorp happy, learn every alien’s secret food rule, and don’t let Chef Vortex from Galactic Ramen Corp steal our cozy corner of the station!”'
    },
    7: {
      speaker: '📜 Landlord Zorp',
      title: 'Welcome to Market Ring!',
      text: '“Not bad! You survived Docking Bay Alley. Market Ring has pickier guests—Prismari crystal folk, Squidlings, and sweet Moongrans. Serve me a Warm or Hot bowl when I drop by and I’ll shave credits off your rent!”'
    },
    13: {
      speaker: '👨‍🍳 Chef Vortex (Rival)',
      title: 'Galactic Ramen Corp Arrives',
      text: '“Still boiling broth by hand? Cute. In Embassy Row you’ll face Zorblax the Critic and fiery Pyrox guests. Let’s see if your tiny stall survives until the Golden Ladle Cook-Off on Day 30!”'
    },
    19: {
      speaker: '🤖 Sous-Bot 9',
      title: 'Lantern Quarter Lights',
      text: '“BEEP! Lantern Quarter is full of shy Whisperers (dim the lights with 💡) and ceiling-booth Floaters (use 🚀 Tube). Stay calm—you’ve got this!”'
    },
    25: {
      speaker: '👑 Station Announcement',
      title: 'The Grand Concourse',
      text: '“Final week! Her Radiance the Nebula Queen is visiting the Grand Concourse. Impress everyone and prepare for Chef Vortex’s Day 30 Golden Ladle Championship!”'
    },
    30: {
      speaker: '👨‍🍳 Chef Vortex — FINAL COOK-OFF',
      title: 'The Golden Ladle Championship!',
      text: '“This is it! Day 30! Every bowl you serve today is judged for the Golden Ladle. Show the whole station what Nebula Noodles is made of!”'
    }
  },

  endings: {
    golden_ladle: {
      title: '🏆 Ending 1: The Golden Ladle',
      text: 'You beat Chef Vortex in a landslide! With a thriving bank account and a 4+ star reputation, you buy the stall outright from Zorp and hang the Golden Ladle above the counter. Uncle Ladle sends a tearful postcard from the Nebula Spa. Endless Mode is now unlocked!'
    },
    heart_of_station: {
      title: '💖 Ending 2: Heart of the Station',
      text: 'Even without corporate millions, your kindness and sky-high reputation won over every species on the station. The neighborhood pools together to keep Nebula Noodles open forever—and even Chef Vortex sneaks in for a midnight bowl. Endless Mode is now unlocked!'
    },
    little_shop: {
      title: '🍜 Ending 3: The Little Shop That Could',
      text: 'Credits were tight and the rush was wild, but you kept the broth warm for all 30 days. Regulars still pack the stools every night, trading stories under the soft neon glow. Your cozy little stall lives on—Endless Mode is now unlocked!'
    }
  },

  achievements: [
    { id: 'perfect_day', name: 'Perfect Day', icon: '🌟', desc: 'Serve 3+ bowls in a day with zero mistakes.' },
    { id: 'met_everyone', name: 'Met Everyone', icon: '👽', desc: 'Discover all 14 alien species in the Almanac.' },
    { id: 'rainbow_bowl', name: 'Rainbow Bowl', icon: '🌈', desc: 'Serve a valid Rainbow-order bowl to a Prismari.' },
    { id: 'zero_complaints', name: 'Zero Complaints', icon: '😊', desc: 'Finish a full service shift with 0 unhappy guests.' },
    { id: 'golden_ladle', name: 'Golden Ladle Champion', icon: '🏆', desc: 'Complete Day 30 and unlock Endless Mode.' }
  ],

  stationNews: [`
  }
];

// ------------------------------------------------------------
// 4. game.js patches (Story, Chef Vortex, 3 Endings, Achievements, Endless Mode, Meowtron, Audio Polish)
// ------------------------------------------------------------
const gamePatches = [
  {
    name: 'Add victory fanfare sound to AudioEngine',
    find: `  playBad() { this.tone(200, 0.22, 'sawtooth', 0.08, 130); }`,
    replace: `  playBad() { this.tone(200, 0.22, 'sawtooth', 0.08, 130); }
  playFanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.28, 'triangle', 0.12), i * 120);
    });
  }`
  },
  {
    name: 'Add Stage 6 state fields (endlessMode, achievements, seenCutscenes, dayComplaints, Meowtron)',
    find: `    this.inspectorDone = false;
    this.dayStats = this.emptyStats();`,
    replace: `    this.inspectorDone = false;
    this.endlessMode = false;
    this.achievements = new Set();
    this.seenCutscenes = new Set();
    this.dayComplaints = 0;
    this.meowtronTimer = 16;
    this.meowtronVisible = false;
    this.dayStats = this.emptyStats();`
  },
  {
    name: 'Include storyOverlay, achOverlay, and endingOverlay in isFrozen and hideAllOverlays',
    find: `  isFrozen() {
    const overlayIds = ['pauseOverlay', 'settingsOverlay', 'almanacOverlay', 'prepOverlay', 'rentOverlay', 'infoOverlay', 'receiptOverlay'];
    return overlayIds.some((id) => !document.getElementById(id)?.classList.contains('hidden'));
  }

  hideAllOverlays() {
    ['mainMenu', 'pauseOverlay', 'settingsOverlay', 'almanacOverlay', 'prepOverlay', 'rentOverlay', 'infoOverlay', 'receiptOverlay'].forEach((id) => {
      document.getElementById(id)?.classList.add('hidden');
    });
  }`,
    replace: `  isFrozen() {
    const overlayIds = ['pauseOverlay', 'settingsOverlay', 'almanacOverlay', 'prepOverlay', 'rentOverlay', 'storyOverlay', 'achOverlay', 'endingOverlay', 'infoOverlay', 'receiptOverlay'];
    return overlayIds.some((id) => !document.getElementById(id)?.classList.contains('hidden'));
  }

  hideAllOverlays() {
    ['mainMenu', 'pauseOverlay', 'settingsOverlay', 'almanacOverlay', 'prepOverlay', 'rentOverlay', 'storyOverlay', 'achOverlay', 'endingOverlay', 'infoOverlay', 'receiptOverlay'].forEach((id) => {
      document.getElementById(id)?.classList.add('hidden');
    });
  }`
  },
  {
    name: 'Save Stage 6 fields (endlessMode, achievements, seenCutscenes)',
    find: `        dailySpecial: this.dailySpecial,
        rentDiscount: this.rentDiscount
      };`,
    replace: `        dailySpecial: this.dailySpecial,
        rentDiscount: this.rentDiscount,
        endlessMode: this.endlessMode,
        achievements: [...this.achievements],
        seenCutscenes: [...this.seenCutscenes]
      };`
  },
  {
    name: 'Load Stage 6 fields (endlessMode, achievements, seenCutscenes)',
    find: `      this.rentDiscount = data.rentDiscount || 0;`,
    replace: `      this.rentDiscount = data.rentDiscount || 0;
      this.endlessMode = !!data.endlessMode;
      this.achievements = new Set(data.achievements || []);
      this.seenCutscenes = new Set(data.seenCutscenes || []);`
  },
  {
    name: 'Bind Achievements, Story, and Ending buttons in bindUI',
    find: `    document.getElementById('btnCloseInfo').addEventListener('click', () => {
      document.getElementById('infoOverlay').classList.add('hidden');
    });`,
    replace: `    document.getElementById('btnCloseInfo').addEventListener('click', () => {
      document.getElementById('infoOverlay').classList.add('hidden');
    });
    document.getElementById('btnAchievements')?.addEventListener('click', () => {
      this.audio.init();
      this.openAchievements();
    });
    document.getElementById('btnCloseAch')?.addEventListener('click', () => {
      document.getElementById('achOverlay').classList.add('hidden');
    });
    document.getElementById('btnCloseStory')?.addEventListener('click', () => {
      this.audio.playClick();
      document.getElementById('storyOverlay').classList.add('hidden');
    });
    document.getElementById('btnEnterEndless')?.addEventListener('click', () => {
      this.audio.playFanfare();
      this.endlessMode = true;
      document.getElementById('endingOverlay').classList.add('hidden');
      this.day++;
      this.saveGame();
      this.openMorningPrep();
    });
    document.getElementById('btnEndingMenu')?.addEventListener('click', () => {
      this.endlessMode = true;
      this.saveGame();
      this.showMainMenu();
    });`
  },
  {
    name: 'Reset dayComplaints and trigger story cutscenes on startServiceDay',
    find: `    this.inspectorDone = false;
    this.rollDailyEvent();`,
    replace: `    this.inspectorDone = false;
    this.dayComplaints = 0;
    this.rollDailyEvent();
    if (!this.tutorial.active) this.maybeShowCutscene(this.day);`
  },
  {
    name: 'Check Achievements and Day 30 Endings on endServiceDay',
    find: `  endServiceDay() {
    this.state = 'receipt';
    this.saveGame();`,
    replace: `  endServiceDay() {
    if (this.dayStats.served > 0 && this.dayComplaints === 0) this.unlockAchievement('zero_complaints');
    if (this.dayStats.served >= 3 && this.dayComplaints === 0) this.unlockAchievement('perfect_day');
    if (this.discoveredSpecies.size >= GAME_DATA.species.length) this.unlockAchievement('met_everyone');

    if (this.day === 30 && !this.endlessMode) {
      this.unlockAchievement('golden_ladle');
      this.showEndingScreen();
      return;
    }

    this.state = 'receipt';
    this.saveGame();`
  },
  {
    name: 'Track Rainbow Bowl achievement and dayComplaints on serveCurrentBowl',
    find: `      if (cust.species.id === 'moongran') {
        this.lastMoongranBowl = JSON.parse(JSON.stringify(this.bowl));
      }`,
    replace: `      if (cust.species.id === 'moongran') {
        this.lastMoongranBowl = JSON.parse(JSON.stringify(this.bowl));
      }
      if (cust.species.id === 'prismari') this.unlockAchievement('rainbow_bowl');
      if (this.discoveredSpecies.size >= GAME_DATA.species.length) this.unlockAchievement('met_everyone');`
  },
  {
    name: 'Increment dayComplaints on wrong bowl',
    find: `    } else {
      this.streak = 0;`,
    replace: `    } else {
      this.streak = 0;
      this.dayComplaints++;`
  },
  {
    name: 'Show Endless Day label in HUD when endlessMode is active',
    find: `    document.getElementById('hudDay').textContent = this.tutorial.active ? 'Day 1 (Guide)' : \`Day \${this.day}/30\`;`,
    replace: `    document.getElementById('hudDay').textContent = this.tutorial.active ? 'Day 1 (Guide)' : (this.endlessMode ? \`Endless Day \${this.day}\` : \`Day \${this.day}/30\`);`
  },
  {
    name: 'Update Meowtron cat mascot timer in update loop',
    find: `    if (this.botBuffTimer > 0) this.botBuffTimer = Math.max(0, this.botBuffTimer - dt);`,
    replace: `    if (this.botBuffTimer > 0) this.botBuffTimer = Math.max(0, this.botBuffTimer - dt);

    // Meowtron station cat mascot visits occasionally
    this.meowtronTimer -= dt;
    if (this.meowtronTimer <= 0) {
      this.meowtronVisible = !this.meowtronVisible;
      this.meowtronTimer = this.meowtronVisible ? 12 : 24 + Math.random() * 16;
    }`
  },
  {
    name: 'Draw Meowtron mascot on counter',
    find: `    this.drawSousBot(ctx);
    this.drawNoodleMiniGame(ctx);`,
    replace: `    this.drawSousBot(ctx);
    this.drawMeowtron(ctx);
    this.drawNoodleMiniGame(ctx);`
  },
  {
    name: 'Add Story, Achievements, Ending, and Meowtron helper methods',
    find: `  drawNoodleMiniGame(ctx) {`,
    replace: `  maybeShowCutscene(dayNum) {
    const scene = GAME_DATA.storyCutscenes?.[dayNum];
    if (!scene || this.seenCutscenes.has(dayNum)) return;
    this.seenCutscenes.add(dayNum);
    document.getElementById('storySpeaker').textContent = scene.speaker;
    document.getElementById('storyTitle').textContent = scene.title;
    document.getElementById('storyText').textContent = scene.text;
    document.getElementById('storyOverlay').classList.remove('hidden');
  }

  unlockAchievement(id) {
    if (this.achievements.has(id)) return;
    this.achievements.add(id);
    const ach = GAME_DATA.achievements?.find((a) => a.id === id);
    if (ach) {
      this.audio.playFanfare();
      this.spawnPopup(\`🏆 Achievement: \${ach.name}!\`, this.w * 0.5, this.h * 0.25, PALETTE.noodle);
    }
  }

  openAchievements() {
    const list = document.getElementById('achList');
    if (!list) return;
    list.innerHTML = '';
    (GAME_DATA.achievements || []).forEach((a) => {
      const done = this.achievements.has(a.id);
      const row = document.createElement('div');
      row.className = 'almanac-entry ' + (done ? 'ach-unlocked' : 'ach-locked');
      row.innerHTML = \`
        <span style="font-size:24px;">\${done ? a.icon : '🔒'}</span>
        <div style="flex:1"><strong>\${a.name}</strong><br><small>\${a.desc}</small></div>
        <b>\${done ? '✓' : ''}</b>
      \`;
      list.appendChild(row);
    });
    document.getElementById('achOverlay').classList.remove('hidden');
  }

  showEndingScreen() {
    this.state = 'receipt';
    this.audio.playFanfare();
    let endKey = 'little_shop';
    if (this.credits >= 250 && this.reputation >= 4.0) endKey = 'golden_ladle';
    else if (this.reputation >= 3.8) endKey = 'heart_of_station';
    const end = GAME_DATA.endings[endKey];
    document.getElementById('endingTitle').textContent = end.title;
    document.getElementById('endingText').textContent = end.text;
    document.getElementById('endingStats').innerHTML = \`
      <div class="receipt-row"><span>Final Credits</span><b>◈ \${this.credits}</b></div>
      <div class="receipt-row"><span>Final Reputation</span><b>★ \${this.reputation.toFixed(1)}</b></div>
      <div class="receipt-row"><span>Species Discovered</span><b>\${this.discoveredSpecies.size}/\${GAME_DATA.species.length}</b></div>
      <div class="receipt-row"><span>Achievements</span><b>\${this.achievements.size}/\${GAME_DATA.achievements.length}</b></div>
    \`;
    document.getElementById('endingOverlay').classList.remove('hidden');
    this.saveGame();
  }

  drawMeowtron(ctx) {
    if (this.state !== 'service' || !this.meowtronVisible) return;
    const mx = this.w * 0.87;
    const my = this.h * 0.55;
    ctx.save();
    ctx.translate(mx, my);
    // Body
    ctx.fillStyle = '#f6e7c8';
    ctx.beginPath();
    ctx.ellipse(0, 4, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head & Ears
    ctx.beginPath();
    ctx.arc(0, -10, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10, -18); ctx.lineTo(-6, -28); ctx.lineTo(-1, -19);
    ctx.moveTo(10, -18); ctx.lineTo(6, -28); ctx.lineTo(1, -19);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#1a1b4b';
    ctx.beginPath();
    ctx.arc(-4, -11, 2, 0, Math.PI * 2);
    ctx.arc(4, -11, 2, 0, Math.PI * 2);
    ctx.fill();
    // Tiny collar
    ctx.strokeStyle = PALETTE.pink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-8, -1); ctx.lineTo(8, -1);
    ctx.stroke();
    ctx.restore();
  }

  drawNoodleMiniGame(ctx) {`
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

console.log(DRY_RUN ? '=== STAGE 6 (FINAL) DRY RUN ===' : '=== APPLYING STAGE 6 (FINAL) PATCH ===');
console.log('\n[1/4] Patching index.html...');
applyPatches('index.html', htmlPatches);

console.log('\n[2/4] Patching style.css...');
const cssPath = path.join(ROOT, 'style.css');
const cssText = fs.readFileSync(cssPath, 'utf8');
if (!cssText.includes('/* === STAGE 6 STYLES')) {
  console.log('  [OK] Append Stage 6 styles');
  if (!DRY_RUN) fs.writeFileSync(cssPath, cssText + cssAddition, 'utf8');
} else {
  console.log('  [SKIP] Stage 6 styles already present');
}

console.log('\n[3/4] Patching data.js...');
applyPatches('data.js', dataPatches);

console.log('\n[4/4] Patching game.js...');
applyPatches('game.js', gamePatches);

console.log(DRY_RUN ? '\nDry run passed! Run `node patch.js` to apply.' : '\nStage 6 complete! Space Noodle Shop is fully built. Open index.html to play!');