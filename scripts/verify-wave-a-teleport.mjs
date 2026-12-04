// T4.2 — wave-A teleport sweep (all 37 contract building ids).
// Pure Node (no browser globals). For each contract building id:
//   1. worldMap.getLocationById(id) resolves (building).
//   2. Exit must carry a doorTile (all contract buildings do) — assert the
//      doorTile is unblocked. A null-doorTile entry (future) falls back to
//      findNearestWalkableTile from the footprint's center-bottom; assert the
//      returned tile is unblocked.
//   3. Print one line per id; exit 1 on any failure.
//
// Read-only against docs/contract/world-contract.json (frozen T2) — never writes.
// Gate semantics mirror scripts/verify-slice-teleport.mjs's checkSlice so both
// gates agree: same resolve → same doorTile → same fallback policy.
//
// Usage:
//   node scripts/verify-wave-a-teleport.mjs           → check all 37 ids
//   node scripts/verify-slice-teleport.mjs            → slice + wave-A combined gate

import { pathToFileURL } from 'node:url';
import { createWorldMap } from '../src/world/mapData.js';
import { zoneName } from '../src/nameAdapters.js';
import { contract } from '../src/world/sliceData.js';

// All contract building ids in contract order. Hash-stable while the contract
// is frozen — the contract is the single source of truth for placements.
export const WAVE_A_BUILDING_IDS = contract.buildings.map(b => b.id);

// Gate logic — pure, injectable. Returns { failures, lines }.
export function checkWaveA(worldMap, ids = WAVE_A_BUILDING_IDS) {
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
      // Null-doorTile entry — same semantics as teleportTo: computed center-bottom
      // fallback, then nearest walkable tile.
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

// Run only when executed directly (imported by verify-slice-teleport.mjs).
const isDirect = !!process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirect) {
  const worldMap = createWorldMap();
  const { failures, lines } = checkWaveA(worldMap, WAVE_A_BUILDING_IDS);
  for (const line of lines) console.log(line);
  if (failures.length > 0) {
    console.error(`\nverify-wave-a-teleport: ${failures.length} failure(s)`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
  console.log(`\nverify-wave-a-teleport: all ${WAVE_A_BUILDING_IDS.length} ids resolve + land unblocked`);
  process.exit(0);
}
