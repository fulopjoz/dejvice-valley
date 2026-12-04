// T3.6 — slice teleport gate.
// Pure Node (no browser globals). For each contract slice id:
//   1. worldMap.getLocationById(id) resolves (building or landmark).
//   2. Entry has a doorTile (buildings + walkable landmarks always do).
//      For walkable landmarks (kulatak_plaza) the doorTile must resolve INSIDE the
//      walkable footprint — assert !isTileBlocked(doorTile).
//      For non-walkable/null-doorTile entries fall back to findNearestWalkableTile
//      from the footprint's center-bottom; assert the returned tile is unblocked.
//   3. Print one line per id; exit 1 on any failure.
//
// Verbatim contract data comes from docs/contract/world-contract.json (frozen T2).
// Coordinates are never hand-edited here — only resolved via mapData helpers.
//
// Usage:
//   node scripts/verify-slice-teleport.mjs              → check the real slice + the 37-id wave-A sweep
//   node scripts/verify-slice-teleport.mjs --self-test  → force a blocked doorTile +
//       a null-doorTile entry; assert the gate reports failures, falls back cleanly
//       and exits 0 on PASS / 1 on FAIL.

import { createWorldMap } from '../src/world/mapData.js';
import { zoneName } from '../src/nameAdapters.js';
import { SLICE_IDS } from '../src/world/sliceData.js';
import { checkWaveA, WAVE_A_BUILDING_IDS } from './verify-wave-a-teleport.mjs';

// Gate logic — pure, injectable. Returns { failures, lines }.
export function checkSlice(worldMap, ids, opts = {}) {
  const failures = [];
  const lines = [];
  for (const id of ids) {
    const entry = worldMap.getLocationById(id);
    if (!entry) {
      failures.push(`${id}: not found — getLocationById returned null`);
      lines.push(`${id} -> FAIL (not found)`);
      continue;
    }
    let dest = null;
    let tier = 'doorTile';

    if (entry.doorTile) {
      const { x, y } = entry.doorTile;
      const blocked = worldMap.isTileBlocked(x, y);
      if (blocked) {
        // Contract violation — the gate must FAIL loudly, not silently fall back.
        failures.push(`${id}: doorTile [${x},${y}] is blocked (contract violation)`);
        lines.push(`${id} -> FAIL (doorTile blocked)`);
        continue;
      }
      dest = { x, y };
      tier = 'doorTile';
    } else {
      // Null-doorTile entry (e.g. future parks) — same semantics as teleportTo:
      // computed center-bottom fallback, then nearest walkable tile.
      tier = 'center-bottom fallback';
      const computed = { x: entry.tx + Math.floor(entry.w / 2), y: entry.ty + entry.h };
      dest = worldMap.findNearestWalkableTile(computed.x, computed.y);
      if (worldMap.isTileBlocked(dest.x, dest.y)) {
        failures.push(`${id}: null doorTile and fallback tile [${dest.x},${dest.y}] is blocked`);
        lines.push(`${id} -> FAIL (unresolvable fallback)`);
        continue;
      }
    }

    const zone = worldMap.getZoneAt(dest.x, dest.y);
    lines.push(`${id} -> resolved [${dest.x},${dest.y}] (${tier}) — unblocked — zone ${zoneName(zone) || '?'}`);
  }
  return { failures, lines };
}


const isSelfTest = process.argv.includes('--self-test');
const worldMap = createWorldMap();

if (isSelfTest) {
  console.log('verify-slice-teleport --self-test');

  // Case 1: blocked doorTile — gate must report failures for all entries that
  // have one (real slice has 5/5) — the gate must NOT silently fall back.
  const blockedShim = Object.assign(Object.create(Object.getPrototypeOf(worldMap)), worldMap, {
    isTileBlocked: () => true,
  });
  const case1 = checkSlice(blockedShim, SLICE_IDS);
  const doorTileIds = SLICE_IDS.filter((id) => worldMap.getLocationById(id)?.doorTile);
  const case1Ok = case1.failures.length === doorTileIds.length && doorTileIds.every((id) => case1.failures.some((f) => f.startsWith(id)));

  // Case 2: null doorTile (synthetic future park entry) — must fall back, not crash.
  const parkId = 'park_test_self';
  const park = { id: parkId, doorTile: null, walkable: true, tx: 8, ty: 8, w: 4, h: 4 };
  const parkShim = Object.assign(Object.create(Object.getPrototypeOf(worldMap)), worldMap, {
    getLocationById: (id) => (id === parkId ? park : worldMap.getLocationById(id)),
  });
  const case2 = checkSlice(parkShim, [parkId]);
  // Fallback must produce a resolved dest OR a clear failure — must not throw.
  const case2Ok = case2.failures.length === 0 || case2.failures.some((f) => f.startsWith(parkId));

  if (case1Ok && case2Ok) {
    console.log(`--self-test: blocked doorTile reports failure (${case1.failures.length}/${doorTileIds.length}) + null-doorTile fallback preserved — PASS`);
    process.exit(0);
  }
  console.error(`--self-test: FAIL (case1 ok=${case1Ok}: ${case1.failures.length} failures; case2 ok=${case2Ok}: ${case2.failures.length} failures)`);
  process.exit(1);
}

// Real branch: slice check + wave-A sweep (all 37 contract building ids).
const { failures: sliceFailures, lines: sliceLines } = checkSlice(worldMap, SLICE_IDS);
const { failures: waveAFailures, lines: waveALines } = checkWaveA(worldMap, WAVE_A_BUILDING_IDS);

for (const line of sliceLines) console.log(line);
console.log('--- wave-A sweep (all contract buildings) ---');
for (const line of waveALines) console.log(line);

const failures = [...sliceFailures, ...waveAFailures];
if (failures.length > 0) {
  console.error(`\nverify-slice-teleport: ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`\nverify-slice-teleport: slice ${SLICE_IDS.length}/${SLICE_IDS.length} + wave-A sweep ${WAVE_A_BUILDING_IDS.length}/${WAVE_A_BUILDING_IDS.length} ids resolve + land unblocked`);
process.exit(0);
