#!/usr/bin/env node
// check:i18n — bilingual parity gate for Dejvická Valley.
//
// Part A: locale key-set parity (locales/cs.js vs locales/en.js).
// Part B: unkeyed user-facing literals in PROPERTY ASSIGNMENTS
// (`.textContent =`, `.innerHTML =`, `.title =`, ...) and in
// setAttribute('aria-label|title|label|placeholder', ...) calls, plus
// Part B2: unkeyed literals passed as the first string argument of
// user-facing call sites — showToast / openInfoBox / showZoneBanner /
// spawnFloatingWorldText (e.g. `showToast('...', '🔗')`). Template literals
// are split into static segments; `${...}` substitutions are skipped.
// Part C: every static t('...') key used anywhere under src/ must exist in
// BOTH locale dicts. Dynamic t(`prefix.${id}`) calls are counted and skipped
// (their keys resolve at runtime).
//
// Scan list — T1–T7 convert user-facing strings file by file; each was
// verified to exist and to pass this gate at the time it was added (T3:
// titleScreen/hud/roster/npcSystem/startup/main/interactions/dialogue/quests,
// T6: studioInterior). worldMap.js was added in the T8 scanner-hardening pass
// after its own literals were keyed; the list is intentionally SHORTER than
// src/: files not in it are not gated.
// No per-file exemptions: a file in this list is fully scanned.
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
  'src/ui/worldMap.js',
  'src/world/studioInterior.js',
  'src/multiplayer/onlineArena.js',
  'src/minigames/campusGames.js',
];

import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readdirSync, statSync } from 'node:fs';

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

// ---- Part B2: unkeyed first-string literals at user-facing call sites -----
//
// Calls like `showToast('...', '🔗')` pass the user-facing string as the
// first string argument. We find every call of the known user-facing
// functions, parse its top-level arguments (string-aware, depth-tracked),
// and check the FIRST argument whose text starts with a quote — plain or
// backtick — for unkeyed static text, exactly like Part B. Calls whose first
// argument is a keyed t() call or an expression (e.g. an interpolated
// template) are outside this pass's scope — t() is covered by Part C.
// spawnFloatingWorldText's text argument is its third positional (the third
// `${...}` in the template call site); numeric wx/wy args are skipped since
// they start with a digit, not a quote.
const TEXT_ARG_POSITION = {
  showToast: 0,
  showZoneBanner: 0,
  openInfoBox: 0,
  spawnFloatingWorldText: 2,
  emitToast: 0,
  addWorldPopup: 2,
  drawCompassArrow: 6,
  fillText: 0,
};
const CALL_FUNCTIONS = Object.keys(TEXT_ARG_POSITION);

// Split the text inside a call into top-level comma-separated arguments,
// each with the absolute index of its first non-whitespace character.
// Skips over string/template literals — their interior (including commas)
// does not affect argument boundaries.
function skipTemplate(text, openIndex) {
  // Return the index just past the closing backtick of the template that
  // starts at openIndex — a ${...} interior counts as nested depth, and a
  // nested backtick inside a substitution does not close the outer template.
  let i = openIndex + 1;
  let depth = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '\\') { i += 2; continue; }
    if (ch === '`' && depth === 0) return i + 1;
    if (ch === '$' && text[i + 1] === '{') { depth++; i += 2; continue; }
    if (depth > 0 && ch === '{') { depth++; i++; continue; }
    if (depth > 0 && ch === '}') { depth--; i++; continue; }
    i++;
  }
  return text.length;
}

function skipStringLike(text, openIndex) {
  // Return the index just past the closing quote of a '...'/"..." literal
  // starting at openIndex.
  let i = openIndex + 1;
  const quote = text[openIndex];
  while (i < text.length) {
    const ch = text[i];
    if (ch === '\\') { i += 2; continue; }
    if (ch === quote) return i + 1;
    i++;
  }
  return text.length;
}

function parseTopLevelArgs(text, openIndex) {
  const n = text.length;
  let i = openIndex + 1;
  let depth = 1; // the outer '(' itself — the outer ')' must bring us back to 0
  let argLastIndex = i; // start of the current argument (absolute)
  const args = [];
  while (i < n) {
    const ch = text[i];
    if (ch === '"' || ch === "'") {
      i = skipStringLike(text, i);
      continue;
    }
    if (ch === '`') {
      i = skipTemplate(text, i);
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') {
      depth--;
      if (depth === 0) {
        // end of the call — push the last arg and return
        const argText = text.slice(argLastIndex, i);
        const trimmed = argText.trim();
        args.push({ text: trimmed, start: argLastIndex + (argText.length - argText.trimStart().length) });
        return args;
      }
    } else if (ch === ',' && depth === 1) {
      const argText = text.slice(argLastIndex, i);
      const trimmed = argText.trim();
      args.push({ text: trimmed, start: argLastIndex + (argText.length - argText.trimStart().length) });
      argLastIndex = i + 1;
    }
    i++;
  }
  return args;
}

// Extract the static segments of string literals that appear at the TOP LEVEL
// of an expression argument — a plain-literal arg and ternary branches like
// `cond ? 'A' : 'B'` or template segments ``a ${x} b``. Strings nested inside
// a nested call (`foo('nested')`) — i.e. inside a parenthesized group — are
// NOT extracted: they are arguments to the nested call, not to the tracked
// function. A segment-only template (no ${...}) is a single plain segment.
function extractExpressionSegments(text, argStart, argEnd) {
  const segments = [];
  let i = argStart;
  let depth = 0;
  while (i < argEnd) {
    const ch = text[i];
    if (ch === '"' || ch === "'") {
      const abs = i;
      if (depth === 0) {
        const { segments: segs } = extractLiteral(text, abs);
        segments.push(...segs);
      }
      i = skipStringLike(text, abs);
      continue;
    }
    if (ch === '`') {
      const abs = i;
      if (depth === 0) {
        const { segments: segs } = extractLiteral(text, abs);
        segments.push(...segs);
      }
      i = skipTemplate(text, abs);
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth++;
    else if (ch === ')' || ch === ']' || ch === '}') depth--;
    i++;
  }
  return segments;
}

for (const rel of filesToScan) {
  const full = resolve(ROOT, rel);
  let text;
  try {
    text = await readFile(full, 'utf8');
  } catch {
    continue; // already reported by Part B
  }
  const callRe = new RegExp(`(?:^|[^\\w$])(${CALL_FUNCTIONS.join('|')})\\s*\\(`, 'g');
  for (const m of text.matchAll(callRe)) {
    const name = m[1];
    const openIndex = m.index + m[0].length - 1; // the opening '('
    const args = parseTopLevelArgs(text, openIndex);
    const textArg = args[TEXT_ARG_POSITION[name]];
    if (!textArg) continue;
    const q = textArg.text[0];
    let segments;
    if (q === '"' || q === "'" || q === '`') {
      // Plain string literal — the whole call argument is the literal.
      ({ segments } = extractLiteral(text, textArg.start));
    } else {
      // Expression argument (conditional / literal-chain fallback like
      // `res.title || 'English fallback'`) — extract literals at the top
      // level of the expression; nested-call literals are NOT matched.
      segments = extractExpressionSegments(text, textArg.start, textArg.start + textArg.text.length);
    }
    if (!segments.length) continue;
    for (const seg of segments) {
      for (const attrVal of extractTagAttrValues(seg.text)) {
        if (/[A-Za-z]/.test(classifyResidual(attrVal))) {
          failures.push(`${rel}:${seg.line}: unkeyed literal inside ${name}(...) argument: ${JSON.stringify(attrVal.slice(0, 80))}`);
        }
      }
      const residual = classifyResidual(seg.text);
      if (/[A-Za-z]/.test(residual)) {
        failures.push(`${rel}:${seg.line}: unkeyed literal passed to ${name}(...): ${JSON.stringify(residual.slice(0, 80))}`);
      }
    }
  }
}

// ---- Part C: static t() keys used anywhere under src/ exist in BOTH locales -----
// Dynamic template calls (t(`prefix.${id}`)) are counted and skipped; their keys
// resolve at runtime and cannot be proven statically.
let staticKeysSeen = 0;
let dynamicTemplates = 0;
const staticKeyFailures = [];
const seenKeys = new Set();
function walkSrc(dir) {
  const out = [];
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const p = resolve(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkSrc(p));
    else if (ent.name.endsWith('.js')) out.push(p);
  }
  return out;
}
const partCFiles = scanArgs.length
  ? scanArgs.map((rel) => resolve(ROOT, rel))
  : walkSrc(resolve(ROOT, 'src'));
for (const file of partCFiles) {
  const rel = file.slice(ROOT.length + 1);
  const text = await readFile(file, 'utf8');
  const tRe = /\bt\(\s*(['"`])/g;
  for (const m of text.matchAll(tRe)) {
    const openAt = m.index + m[0].length - 1;
    const quote = text[openAt];
    if (quote === '`') {
      // Skip backtick literals ONLY when they interpolate — a static
      // backtick literal (t(`some.key`)) is just as provable as a plain one.
      const body = text.slice(openAt, skipTemplate(text, openAt));
      if (body.includes('${')) { dynamicTemplates++; continue; }
    }
    const { segments, end } = extractLiteral(text, openAt);
    if (segments.length !== 1) { dynamicTemplates++; continue; }
    let next = end;
    while (next < text.length && /\s/.test(text[next])) next++;
    if (text[next] === '+') { dynamicTemplates++; continue; } // concatenated key — dynamic, skipped
    if (text[next] !== ',' && text[next] !== ')') { dynamicTemplates++; continue; } // unknown shape — skip
    // gated: plain t('key') or t('key', extraArg)
    const key = segments[0].text;
    if (!key || seenKeys.has(key)) continue;
    seenKeys.add(key);
    staticKeysSeen++;
    if (!csSet.has(key) || !enSet.has(key)) {
      staticKeyFailures.push({ rel, line: lineOf(text, openAt), key, missing: !csSet.has(key) ? 'cs' : '', missing2: !enSet.has(key) ? 'en' : '' });
    }
  }
}
for (const f of staticKeyFailures) {
  const miss = [f.missing, f.missing2].filter(Boolean).join('/');
  failures.push(`${f.rel}:${f.line}: t() key not in locale(s): '${f.key}' (missing from ${miss})`);
}

if (failures.length) {
  console.error('check-i18n: FAILED');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`check-i18n: OK — ${filesToScan.length} file(s) scanned, no unkeyed literals`);
console.log(`check-i18n: Part C — ${staticKeysSeen} static t() keys checked, ${dynamicTemplates} dynamic template call(s) skipped, all present in cs.js + en.js`);
process.exit(0);
