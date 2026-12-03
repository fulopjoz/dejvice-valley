#!/usr/bin/env node
// check:i18n — bilingual parity gate for Dejvická Valley.
//
// Scan list — later tickets extend this array with more src/ files as they
// convert their strings (T1+). Only these files are checked today.
const SCAN_LIST = [
  'src/ui/titleScreen.js',
  'src/ui/hud.js',
];

import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];

// ---- Part A: locale key-set parity --------------------------------------
const localesDir = resolve(ROOT, 'locales');
let cs, en;
try {
  cs = (await import(resolve(localesDir, 'cs.js'))).default;
  en = (await import(resolve(localesDir, 'en.js'))).default;
} catch (err) {
  console.error(`check-i18n: failed to import locale modules: ${err.message}`);
  process.exit(1);
}
const csKeys = Object.keys(cs);
const enKeys = Object.keys(en);
const csSet = new Set(csKeys);
const enSet = new Set(enKeys);
const onlyCs = csKeys.filter((k) => !enSet.has(k));
const onlyEn = enKeys.filter((k) => !csSet.has(k));
if (onlyCs.length || onlyEn.length) {
  failures.push(
    `locale key-set mismatch: only in cs.js: [${onlyCs.join(', ')}]; only in en.js: [${onlyEn.join(', ')}]`
  );
} else {
  console.log(`check-i18n: locales parity OK (${csKeys.length} keys)`);
}

// ---- Part B: unkeyed user-facing literals in the scan list ---------------
for (const rel of SCAN_LIST) {
  const path = resolve(ROOT, rel);
  let text;
  try {
    text = await readFile(path, 'utf8');
  } catch (err) {
    failures.push(`${rel}: unreadable (${err.message})`);
    continue;
  }
  // A: property-assignment with a plain (single-line) literal RHS.
  //    Skip multi-line templates and anything containing a ${...} substitution.
  const assignRe = /\.(textContent|innerHTML|title)\s*=\s*(['"`])([\s\S]*?)\2/g;
  for (const m of text.matchAll(assignRe)) {
    const prop = m[1];
    const content = m[3];
    if (content.includes('${')) continue; // template with substitutions
    if (content.includes('\n')) continue; // multi-line template/string
    const trimmed = content.trim();
    if (/[A-Za-z]/.test(trimmed)) {
      const line = text.slice(0, m.index).split('\n').length;
      failures.push(`${rel}:${line}: unkeyed literal assigned to .${prop}: ${JSON.stringify(trimmed.slice(0, 80))}`);
    }
  }
  // B: setAttribute('aria-label'|'title'|'label', 'literal') with a plain literal
  const setAttrRe = /setAttribute\(\s*['"](aria-label|title|label)['"]\s*,\s*['"]([^'"\n]+)['"]\s*\)/g;
  for (const m of text.matchAll(setAttrRe)) {
    const attr = m[1];
    const content = m[2].trim();
    if (/[A-Za-z]/.test(content)) {
      const line = text.slice(0, m.index).split('\n').length;
      failures.push(`${rel}:${line}: unkeyed literal passed to setAttribute('${attr}', ...): ${JSON.stringify(content.slice(0, 80))}`);
    }
  }
}

if (failures.length) {
  console.error('check-i18n: FAILED');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`check-i18n: OK — ${SCAN_LIST.length} file(s) scanned, no unkeyed literals`);
process.exit(0);
