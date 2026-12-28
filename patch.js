#!/usr/bin/env node
// Space Noodle Shop — Fix Missing Stage 3 DOM Elements & Null Guards
// Usage:
//   node patch.js --dry-run   (preview changes without writing)
//   node patch.js             (apply changes directly, no backups)

const fs = require('fs');
const path = require('path');

const DRY_RUN = process.argv.includes('--dry-run');
const ROOT = process.cwd();

for (const file of ['index.html', 'game.js']) {
  if (!fs.existsSync(path.join(ROOT, file))) {
    console.error(`[ABORT] Missing required file: ${file}`);
    process.exit(1);
  }
}

function patchHtml() {
  const full = path.join(ROOT, 'index.html');
  let html = fs.readFileSync(full, 'utf8');
  let changed = 0;

  // 1. Ensure #hudGems and #hudStreak exist
  if (!html.includes('id="hudGems"')) {
    const anchor = `<div class="hud-pill hud-credits" id="hudCredits">◈ 50</div>`;
    if (html.includes(anchor)) {
      html = html.replace(
        anchor,
        `${anchor}\n        <div class="hud-pill hud-gems" id="hudGems">💎 0</div>\n        <div class="hud-pill" id="hudStreak">🔥 0</div>`
      );
      console.log('  [OK] Added #hudGems and #hudStreak to index.html');
      changed++;
    } else {
      console.log('  [WARN] Could not find #hudCredits anchor in index.html');
    }
  } else {
    console.log('  [SKIP] #hudGems already present in index.html');
  }

  // 2. Ensure #btnTube exists
  if (!html.includes('id="btnTube"')) {
    const anchor = `<button class="serve-btn" id="btnServe">`;
    if (html.includes(anchor)) {
      html = html.replace(
        anchor,
        `<button class="secondary-btn tube-btn" id="btnTube" title="Send via Ceiling Tube (Floaters)">🚀 Tube</button>\n          ${anchor}`
      );
      console.log('  [OK] Added #btnTube to index.html');
      changed++;
    } else {
      console.log('  [WARN] Could not find #btnServe anchor in index.html');
    }
  } else {
    console.log('  [SKIP] #btnTube already present in index.html');
  }

  // 3. Ensure #tabAlmSpecies and #tabAlmLoot exist
  if (!html.includes('id="tabAlmSpecies"')) {
    const anchor = `<div id="almanacList" class="almanac-list"></div>`;
    if (html.includes(anchor)) {
      html = html.replace(
        anchor,
        `<div class="almanac-tabs">\n          <button class="menu-btn small-btn active" id="tabAlmSpecies">Species (0/14)</button>\n          <button class="menu-btn small-btn" id="tabAlmLoot">Postcards &amp; Cards</button>\n        </div>\n        ${anchor}`
      );
      console.log('  [OK] Added #tabAlmSpecies and #tabAlmLoot to index.html');
      changed++;
    } else {
      console.log('  [WARN] Could not find #almanacList anchor in index.html');
    }
  } else {
    console.log('  [SKIP] #tabAlmSpecies already present in index.html');
  }

  if (!DRY_RUN && changed > 0) {
    fs.writeFileSync(full, html, 'utf8');
  }
}

function patchGame() {
  const full = path.join(ROOT, 'game.js');
  let js = fs.readFileSync(full, 'utf8');
  let changed = 0;

  const patches = [
    {
      name: 'Null-safe bindUI for #btnTube, #tabAlmSpecies, #tabAlmLoot',
      find: `    document.getElementById('btnTube').addEventListener('click', () => {
      this.audio.init();
      this.useTube = !this.useTube;
      document.getElementById('btnTube').classList.toggle('active', this.useTube);
      this.audio.playClick();
    });
    document.getElementById('tabAlmSpecies').addEventListener('click', () => {
      this.almanacTab = 'species';
      this.openAlmanac();
    });
    document.getElementById('tabAlmLoot').addEventListener('click', () => {
      this.almanacTab = 'loot';
      this.openAlmanac();
    });`,
      replace: `    document.getElementById('btnTube')?.addEventListener('click', () => {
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
    });`
    },
    {
      name: 'Null-safe updateHUD for #hudGems and #hudStreak',
      find: `    document.getElementById('hudGems').textContent = \`💎 \${this.gems}\`;
    document.getElementById('hudStreak').textContent = \`🔥 \${this.streak}\`;`,
      replace: `    const gemsEl = document.getElementById('hudGems');
    if (gemsEl) gemsEl.textContent = \`💎 \${this.gems}\`;
    const streakEl = document.getElementById('hudStreak');
    if (streakEl) streakEl.textContent = \`🔥 \${this.streak}\`;`
    },
    {
      name: 'Null-safe openAlmanac for #tabAlmSpecies and #tabAlmLoot',
      find: `    document.getElementById('tabAlmSpecies').textContent = \`Species (\${this.discoveredSpecies.size}/\${GAME_DATA.species.length})\`;
    document.getElementById('tabAlmSpecies').classList.toggle('active', this.almanacTab === 'species');
    document.getElementById('tabAlmLoot').classList.toggle('active', this.almanacTab === 'loot');`,
      replace: `    const tabSp = document.getElementById('tabAlmSpecies');
    if (tabSp) {
      tabSp.textContent = \`Species (\${this.discoveredSpecies.size}/\${GAME_DATA.species.length})\`;
      tabSp.classList.toggle('active', this.almanacTab === 'species');
    }
    document.getElementById('tabAlmLoot')?.classList.toggle('active', this.almanacTab === 'loot');`
    }
  ];

  for (const p of patches) {
    const count = js.split(p.find).length - 1;
    if (count === 0) {
      console.log(`  [SKIP] Already patched or anchor not found: ${p.name}`);
      continue;
    }
    if (count > 1) {
      console.error(`  [ABORT] Duplicate anchor (${count} matches) in game.js: ${p.name}`);
      process.exit(1);
    }
    js = js.replace(p.find, p.replace);
    changed++;
    console.log(`  [OK] ${p.name}`);
  }

  if (!DRY_RUN && changed > 0) {
    fs.writeFileSync(full, js, 'utf8');
  }
}

console.log(DRY_RUN ? '=== FIX PATCH DRY RUN ===' : '=== APPLYING FIX PATCH ===');
console.log('\n[1/2] Checking index.html...');
patchHtml();
console.log('\n[2/2] Checking game.js...');
patchGame();
console.log(DRY_RUN ? '\nDry run complete. Run `node patch.js` to apply.' : '\nFix applied! Reload index.html to test.');