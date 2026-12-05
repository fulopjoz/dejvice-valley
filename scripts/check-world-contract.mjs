#!/usr/bin/env node
/**
 * T2 world-contract validator — Dejvická Valley (issue #4, ticket #2).
 *
 * Loads docs/contract/world-contract.json (default) and re-derives every
 * invariant from it (no re-placement, no re-derivation of placements — the
 * contract is treated as data). Prints a table of the 16 invariants and
 * exits 1 with a violation list if any fail.
 *
 * Invariant 9 (determinism) is checked separately: this script shells out to
 * the generator and requires a byte-identical file for a fixed input.
 *
 * Usage: node scripts/check-world-contract.mjs [--in <path>]
 * (invariant 16 is checked via runCheck on the loaded contract; the generator
 * emits the `v1_pins` record and re-verifies against it at generation time)
 */
import { readFileSync, mkdtempSync, cpSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IN_DEFAULT = path.join(ROOT, 'docs/contract/world-contract.json');
const inArg = process.argv.includes('--in')
  ? path.resolve(process.argv[process.argv.indexOf('--in') + 1])
  : IN_DEFAULT;

const { runCheck } = await import('./gen-world-contract.mjs');

const contract = JSON.parse(readFileSync(inArg, 'utf8'));
const violations = [];

// invariants 1-8 from the single shared implementation in the generator
const { violations: vios } = runCheck(contract, false);
for (const v of vios) violations.push(v);

// invariant 9: deterministic output — re-run generator to a temp dir, byte-compare
const tmp = mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'dejvice-contract-'));
try {
  const tmpOut = path.join(tmp, 'world-contract.json');
  execFileSync('node', [path.join(ROOT, 'scripts/gen-world-contract.mjs'), '--out', tmpOut], {
    stdio: 'pipe',
  });
  const reRun = readFileSync(tmpOut);
  const committed = readFileSync(inArg);
  const h = (buf) => createHash('sha256').update(buf).digest('hex');
  if (h(reRun) !== h(committed)) {
    violations.push(
      `invariant-9: determinism — re-run of gen-world-contract.mjs produced a different file (re-run sha256 ${h(reRun).slice(0, 12)} vs committed ${h(committed).slice(0, 12)})`
    );
  }
} catch (err) {
  // gen exits 1 on invariant violations; that is expected and not a
  // determinism failure — the check is on the bytes, not the exit code.
  const reRun = readFileSync(path.join(tmp, 'world-contract.json')).toString('utf8');
  const committed = readFileSync(inArg);
  const h = (buf) => createHash('sha256').update(buf).digest('hex');
  if (h(Buffer.from(reRun)) !== h(committed)) {
    violations.push(
      `invariant-9: determinism — re-run produced a different file (re-run sha256 ${h(Buffer.from(reRun)).slice(0, 12)} vs committed ${h(committed).slice(0, 12)})`
    );
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

// invariant 17: post-wave building count within the design target [30,40]
// (expansion_registry.waves[].gate CLAIMS this assertion — the checker makes it real)
{
  const registry = contract.expansion_registry || {};
  const claimsCountGate = (registry.waves || []).some((w) => String(w.gate || '').includes('asserted'));
  const n = contract.buildings.length;
  if (claimsCountGate && (n < 30 || n > 40)) {
    violations.push(
      `invariant-17: post-wave building count ${n} outside the asserted [30,40] gate (expansion_registry.waves[].gate claims this assertion)`
    );
  }
}
const names = [
  'bounds+margin', 'gap>=1', 'doorTile', 'metadata', 'displacement<=zone cap',
  'zone first-match', 'corridor/plaza reach + footprint non-crossing (7b)',
  'names + Czech locale', 'determinism', 'door clearance',
  'integer + axis-aligned corridors', 'BFS spawn→every door/booth doorTile',
  'topology order', 'landmarks + NPC slots (doorTiles, footprints, BFS)',
  'no solid cell in walkable set',
  'v1 pins byte-identical (N5.2)',
  'post-wave building count [30,40] (registry gate made real)',
];

console.log(`=== CHECK (${names.length} invariants) — ${path.relative(ROOT, inArg)} ===`);
if (violations.length) {
  console.log(`FAILURE: ${violations.length} violation(s):`);
  for (const v of violations) console.log('  - ' + v);
  process.exit(1);
}
console.log(`PASS: all ${names.length} invariants hold`);
process.exit(0);
