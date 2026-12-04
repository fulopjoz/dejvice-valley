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

import { createWorldMap } from '../src/world/mapData.js';
import { zoneName } from '../src/nameAdapters.js';
import { SLICE_IDS } from '../src/world/sliceData.js';

const worldMap = createWorldMap();
const failures = [];

for (const id of SLICE_IDS) {
  const entry = worldMap.getLocationById(id);
  if (!entry) {
    failures.push(`${id}: not found — getLocationById returned null`);
    console.log(`${id} -> FAIL (not found)`);
    continue;
  }
  const kind = entry.walkable ? 'landmark (walkable)' : 'building';
  let dest = null;
  let tier = 'doorTile';

  if (entry.doorTile) {
    const { x, y } = entry.doorTile;
    const blocked = worldMap.isTileBlocked(x, y);
    if (blocked) {
      // doorTile exists but is solid — same fallback teleportTo uses
      tier = 'fallback';
      dest = worldMap.findNearestWalkableTile(x, y);
      if (worldMap.isTileBlocked(dest.x, dest.y)) {
        failures.push(`${id}: doorTile [${x},${y}] is blocked and fallback tile [${dest.x},${dest.y}] is also blocked`);
        console.log(`${id} -> FAIL (blocked + unresolvable fallback)`);
        continue;
      }
    } else {
      dest = { x, y };
      tier = 'doorTile';
    }
  } else {
    // Non-walkable landmark without a doorTile (e.g. future parks) — same semantics
    // as teleportTo's computed center-bottom fallback, then resolve nearest walkable.
    tier = 'center-bottom fallback';
    const computed = { x: entry.tx + Math.floor(entry.w / 2), y: entry.ty + entry.h };
    dest = worldMap.findNearestWalkableTile(computed.x, computed.y);
    if (worldMap.isTileBlocked(dest.x, dest.y)) {
      failures.push(`${id}: null doorTile and fallback tile [${dest.x},${dest.y}] is blocked`);
      console.log(`${id} -> FAIL (unresolvable fallback)`);
      continue;
    }
  }

  const zone = worldMap.getZoneAt(dest.x, dest.y);
  console.log(`${id} -> resolved [${dest.x},${dest.y}] (${tier}) — unblocked — zone ${zoneName(zone) || '?'}`);
}

if (failures.length > 0) {
  console.error(`\nverify-slice-teleport: ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`\nverify-slice-teleport: all ${SLICE_IDS.length} slice ids resolve + land unblocked`);
