#!/usr/bin/env node
// check:i18n — bilingual parity gate for Dejvická Valley.
//
// Part A: locale key-set parity (locales/cs.js vs locales/en.js).
// Part B detects unkeyed user-facing literals in PROPERTY ASSIGNMENTS only
// (`.textContent =`, `.innerHTML =`, `.title =`, ...). String literals passed as
// CALL ARGUMENTS (first-arg literals to showToast / openInfoBox / showZoneBanner /
// spawnFloatingWorldText) are NOT caught by this scanner — they are covered by
// tests/verify-i18n-live.mjs and the T8 QA sweep instead.
//
// Scan list — later tickets extend this array with more src/ files as they
// convert their strings (T1+). Only these files are checked today. No per-file
// exemptions: a file in this list is fully scanned.
//
// Usage:
//   node scripts/check-i18n.mjs              → scan the configured SCAN_LIST
//                                              (npm run check:i18n / CI default)
//   node scripts/check-i18n.mjs [file...]    → scan only the given file(s)
//                                              (paths relative to repo root
//                                              or absolute). For acceptance
//                                              proofs, not for CI.
const SCAN_LIST = [
  'src/ui/titleScreen.js',
  'src/ui/hud.js',
  'src/entities/roster.js',
  'src/entities/npcSystem.js',
  'src/gameplay/startup.js',
  'src/main.js',
  'src/gameplay/interactions.js',
  'src/ui/dialogue.js',
  'src/gameplay/quests.js',
  'src/ui/journalAndDiploma.js',
  'src/world/studioInterior.js',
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
//
// Walks every `.textContent = |`, `.innerHTML = |`, `.title =` property assignment
// and takes the literal RHS. Template literals are split into static segments;
// `${...}` substitutions are skipped (they may call t()). Tags and attribute
// values are stripped from each static segment; what remains is real visible
// text that must be covered by an i18n key. Everything that still contains
// letters is a failure.
const ASSIGN_RE = /\.(textContent|innerHTML|title|placeholder|value|alt|label|aria-label)\s*=\s*(['"`])/g;

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length;
}

// Extract the static segments of a literal that starts at `openIndex`
// (the opening quote character). Returns { segments, end } where `end` is
// the index just past the closing quote — everything up to `end` is consumed.
function extractLiteral(text, openIndex) {
  const quote = text[openIndex];
  const n = text.length;
  if (quote === '`') {
    const segments = [];
    let i = openIndex + 1;
    let segStart = i;
    let depth = 0;
    while (i < n) {
      const ch = text[i];
      if (depth === 0) {
        if (ch === '\\') { i += 2; continue; }
        if (ch === '`') {
          if (segStart >= 0 && segStart < i) segments.push({ text: text.slice(segStart, i), line: lineOf(text, segStart) });
          return { segments, end: i + 1 };
        }
        if (ch === '$' && text[i + 1] === '{') {
          if (segStart < i) segments.push({ text: text.slice(segStart, i), line: lineOf(text, segStart) });
          depth++;
          i += 2;
          segStart = -1;
          continue;
        }
        i++;
      } else {
        if (ch === '\\') { i += 2; continue; }
        if (ch === '"' || ch === "'") {
          const q = ch;
          i++;
          while (i < n && text[i] !== q) { if (text[i] === '\\') i += 2; else i++; }
          i++;
          continue;
        }
        if (ch === '`') {
          // nested template inside the substitution — skip it whole
          i++;
          while (i < n && text[i] !== '`') { if (text[i] === '\\') i += 2; else i++; }
          i++;
          continue;
        }
        if (ch === '{') { depth++; i++; continue; }
        if (ch === '}') {
          depth--;
          if (depth === 0) segStart = i + 1;
          i++;
          continue;
        }
        i++;
      }
    }
    if (segStart >= 0 && segStart < n) segments.push({ text: text.slice(segStart, n), line: lineOf(text, segStart) });
    return { segments, end: n };
  }
  let i = openIndex + 1;
  while (i < n) {
    const ch = text[i];
    if (ch === '\\') { i += 2; continue; }
    if (ch === quote) {
      return { segments: [{ text: text.slice(openIndex + 1, i), line: lineOf(text, openIndex + 1) }], end: i + 1 };
    }
    i++;
  }
  return { segments: [{ text: text.slice(openIndex + 1), line: lineOf(text, openIndex + 1) }], end: n };
}

// Strip markup and attribute values, leaving only real visible text.
// User-facing attribute values (title/aria-label/label/placeholder) are
// extracted and returned separately so they can be checked too.
const TAG_ATTR_RE = /<(?:[a-zA-Z][^>]*?)?(?:\s(title|aria-label|label|placeholder)=("([^"]*)"|'([^']*)'))[^>]*?>/g;

function extractTagAttrValues(segmentText) {
  const attrValues = [];
  for (const m of segmentText.matchAll(TAG_ATTR_RE)) {
    const value = m[2] || m[3] || '';
    if (value) attrValues.push(value);
  }
  return attrValues;
}

function classifyResidual(segmentText) {
  return segmentText
    .replace(/<[^>]*>/g, ' ')
    .replace(/<[^>]*$/, ' ')
    .replace(/^[^<]*<[^>]*$/, ' ')
    .replace(/(^|[;\s])[a-z-]+(?:-[a-z-]+)*\s*:[^;]*;/g, ' ')
    .replace(/[<>"';]/g, ' ')
    .replace(/\"[^\"]*\"|'[^']*'/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const scanArgs = process.argv.slice(2);
const filesToScan = scanArgs.length ? scanArgs : SCAN_LIST;

for (const rel of filesToScan) {
  const full = resolve(ROOT, rel);
  let text;
  try {
    text = await readFile(full, 'utf8');
  } catch (err) {
    failures.push(`${rel}: unreadable (${err.message})`);
    continue;
  }
  let lastIndex = 0;
  for (const m of text.matchAll(ASSIGN_RE)) {
    if (m.index < lastIndex) continue; // inside a template already consumed
    const prop = m[1];
    const openIndex = m.index + m[0].length - 1;
    const { segments, end } = extractLiteral(text, openIndex);
    lastIndex = end;
    for (const seg of segments) {
      // 1) user-facing attribute values on visible tags must be i18n-keyed
      for (const attrVal of extractTagAttrValues(seg.text)) {
        if (/[A-Za-z]/.test(classifyResidual(attrVal))) {
          failures.push(`${rel}:${seg.line}: unkeyed literal inside .${prop} HTML attribute: ${JSON.stringify(attrVal.slice(0, 80))}`);
        }
      }
      // 2) remaining static text nodes must be i18n-keyed
      const residual = classifyResidual(seg.text);
      if (/[A-Za-z]/.test(residual)) {
        failures.push(`${rel}:${seg.line}: unkeyed literal assigned to .${prop}: ${JSON.stringify(residual.slice(0, 80))}`);
      }
    }
  }
  // setAttribute with a plain literal: separate form, different assignment site.
  const setAttrRe = /setAttribute\(\s*['"](aria-label|title|label|placeholder)['"]\s*,\s*['"]([^'"\n]+)['"]\s*\)/g;
  for (const m of text.matchAll(setAttrRe)) {
    const attr = m[1];
    const content = m[2].trim();
    if (/[A-Za-z]/.test(content)) {
      failures.push(`${rel}:${lineOf(text, m.index)}: unkeyed literal passed to setAttribute('${attr}', ...): ${JSON.stringify(content.slice(0, 80))}`);
    }
  }
}

if (failures.length) {
  console.error('check-i18n: FAILED');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`check-i18n: OK — ${filesToScan.length} file(s) scanned, no unkeyed literals`);
process.exit(0);
