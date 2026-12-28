#!/usr/bin/env node
// Space Noodle Shop — Remove mobile symbol from rotate icon (keep only ↻)
// Usage:
//   node patch.js --dry-run   (preview changes without writing)
//   node patch.js             (apply changes directly, no backups)

const fs = require('fs');
const path = require('path');

const DRY_RUN = process.argv.includes('--dry-run');
const ROOT = process.cwd();
const HTML_FILE = path.join(ROOT, 'index.html');

if (!fs.existsSync(HTML_FILE)) {
  console.error('[ABORT] Missing required file: index.html');
  process.exit(1);
}

const find = '<div class="rotate-icon">📱↻</div>';
const replace = '<div class="rotate-icon">↻</div>';

console.log(DRY_RUN ? '=== ROTATE ICON DRY RUN ===' : '=== APPLYING ROTATE ICON PATCH ===');

let content = fs.readFileSync(HTML_FILE, 'utf8');
const count = content.split(find).length - 1;

if (count === 0) {
  if (content.includes(replace)) {
    console.log('  [SKIP] Already applied: rotate icon is already ↻');
  } else {
    console.error('  [ABORT] Anchor not found in index.html: <div class="rotate-icon">📱↻</div>');
    process.exit(1);
  }
} else if (count > 1) {
  console.error(`  [ABORT] Duplicate anchor (${count} matches) in index.html`);
  process.exit(1);
} else {
  content = content.replace(find, replace);
  console.log('  [OK] Updated rotate icon from 📱↻ to ↻ in index.html');
  if (!DRY_RUN) {
    fs.writeFileSync(HTML_FILE, content, 'utf8');
  }
}

console.log(DRY_RUN ? '\nDry run passed! Run `node patch.js` to apply.' : '\nPatch applied! Reload index.html on mobile portrait to check.');