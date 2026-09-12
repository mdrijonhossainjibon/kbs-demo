// KB-S Trainer dataset index generator
// Scans this folder's category directories and writes squrenet-data.js
// (same shape the trainer expects: window.SQURENET_DATA with categories.)
//
// Run:  node generate-data.mjs   (from inside "kbs data final")
// Then start the trainer server pointing SQURE at this folder:
//   set SQURE=C:/Users/mdrijonhossain/Downloads/kbs data final   (Windows)
//   node trainer-server.mjs

import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

const isDir = (p) => statSync(p).isDirectory();
const IMG = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];

// Folders that are NOT training categories (keep out of questions/distractors)
const EXCLUDE = new Set(['__MACOSX', 'test', 'validation', 'others']);

// Map local folder names to the canonical category keys the trainer/content
// scripts expect (a.html CATEGORY_LABELS). Unlisted folders keep their name.
const CAT_KEY = {
  airplane: 'airplan',
  rooms: 'room',
};

const cats = readdirSync(__dirname)
  .filter((n) => isDir(join(__dirname, n)) && !EXCLUDE.has(n.toLowerCase()))
  .sort();

const categories = {};
for (const cat of cats) {
  const dir = join(__dirname, cat);
  const files = readdirSync(dir)
    .filter((f) => IMG.includes(extname(f).toLowerCase()))
    .sort();
  if (files.length) categories[CAT_KEY[cat] || cat] = files;
}

const out = `window.SQURENET_DATA = {
  base: ${JSON.stringify(__dirname.replaceAll('\\', '/'))},
  generated: ${JSON.stringify(new Date().toISOString())},
  categories: ${JSON.stringify(categories, null, 2)}
};
`;

writeFileSync(join(__dirname, 'squrenet-data.js'), out, 'utf8');

const counts = Object.entries(categories)
  .map(([k, v]) => `${k}:${v.length}`)
  .join('  ');
console.log(`✓ squrenet-data.js written`);
console.log(`  base: ${__dirname}`);
console.log(`  categories → ${counts}`);
