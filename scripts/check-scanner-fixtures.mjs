#!/usr/bin/env node
// check-scanner-fixtures — the reviewer's F1/F5 falsification suite.
//
// Each file in scripts/fixtures/ contains exactly ONE unkeyed sentinel and
// must be detected by scripts/check-i18n.mjs — i.e., the scanner must exit
// nonzero AND name the sentinel in its output. A false green (exit 0) is
// the exact bug the findings report (F1 depth bug, F5 backtick skip), so
// every case is re-run every time this gate runs.
//
// Exit 1 = at least one case did not fail / did not name its sentinel.
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURE_DIR = resolve(ROOT, 'scripts/fixtures');
const SCANNER = resolve(ROOT, 'scripts/check-i18n.mjs');

const fixtures = readdirSync(FIXTURE_DIR)
  .filter((f) => f.endsWith('.mjs'))
  .sort()
  .map((f) => {
    const path = resolve(FIXTURE_DIR, f);
    const src = readFileSync(path, 'utf8');
    const sentinel = src.match(/UNKEYED_(?:PROBE|STATIC)_SENTINEL[A-Z_]*/)
      || src.match(/UNKEYED_STATIC_KEY_[A-Z_]+/);
    if (!sentinel) {
      console.error(`check-scanner-fixtures: fixture ${f} has no UNKEYED_* sentinel — refusing to run`);
      process.exit(1);
    }
    return { f, path, sentinel: sentinel[0] };
  });

if (fixtures.length === 0) {
  console.error('check-scanner-fixtures: no fixtures found in scripts/fixtures/');
  process.exit(1);
}

let failures = 0;
for (const { f, path, sentinel } of fixtures) {
  const rel = path.slice(ROOT.length + 1);
  const res = spawnSync(process.execPath, [SCANNER, rel], { encoding: 'utf8' });
  const output = `${res.stdout || ''}${res.stderr || ''}`;
  const failed = res.status !== 0;
  const named = output.includes(sentinel);
  const ok = failed && named;
  const label = `${f}: ${ok ? 'FAILS as expected' : 'PROBLEM'} (exit ${res.status})`;
  if (!ok) {
    failures++;
    console.error(`check-scanner-fixtures: FIXTURE BROKEN — ${label}`);
    console.error(`  sentinel expected in output: ${sentinel}`);
    console.error('  output:', output.trim().split('\n').slice(0, 8).join('\n  '));
  } else {
    console.log(`check-scanner-fixtures: PASS — ${label}`);
  }
}

if (failures) {
  console.error(`check-scanner-fixtures: FAILED — ${failures} fixture(s) not detected`);
  process.exit(1);
}
console.log(`check-scanner-fixtures: all ${fixtures.length} fixture case(s) fail as expected (scanner detects + names each sentinel)`);
process.exit(0);
