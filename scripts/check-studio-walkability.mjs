// M1 — cumulative station walkability gate for the contract studio interior.
// For each tier (1/2/3): build the interior via createStudioInterior(tier), then BFS
// from the contract spawnTile over the interior's own collision grid. Every visible
// station's doorTile must be unblocked AND reachable. Records are contract-driven —
// no hand-coded door coordinates.
//
// Usage:
//   node scripts/check-studio-walkability.mjs              → check all tiers
//   node scripts/check-studio-walkability.mjs --self-test  → tamper a fake interior;
//       assert the gate reports failures and (per contract) exits 1 on FAIL.

import { createStudioInterior } from '../src/world/studioInterior.js';

function bfsReachable(interior) {
  const w = interior.width, h = interior.height;
  const seen = new Array(w * h).fill(false);
  const idx = (x, y) => y * w + x;
  const q = [[interior.spawnTile.x, interior.spawnTile.y]];
  seen[idx(q[0][0], q[0][1])] = true;
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      if (seen[idx(nx, ny)]) continue;
      if (interior.isTileBlocked(nx, ny)) continue;
      seen[idx(nx, ny)] = true;
      q.push([nx, ny]);
    }
  }
  return (x, y) => seen[idx(x, y)] === true;
}

export function checkTier(interior, opts = {}) {
  const failures = [];
  const lines = [];
  const w = interior.width, h = interior.height;
  const spawn = interior.spawnTile;

  if (interior.isTileBlocked(spawn.x, spawn.y)) {
    failures.push(`tier ${interior.tier}: spawnTile [${spawn.x},${spawn.y}] is blocked`);
  }

  const reachable = bfsReachable(interior);
  const visible = interior.stations.filter((st) => st.unlocked);
  for (const st of visible) {
    if (!st.doorTile) {
      failures.push(`tier ${interior.tier}: ${st.id} has no doorTile`);
      continue;
    }
    const { x, y } = st.doorTile;
    if (x < 0 || y < 0 || x >= w || y >= h) {
      failures.push(`tier ${interior.tier}: ${st.id} doorTile [${x},${y}] out of bounds`);
      continue;
    }
    if (interior.isTileBlocked(x, y)) {
      failures.push(`tier ${interior.tier}: ${st.id} doorTile [${x},${y}] is blocked`);
      continue;
    }
    if (!reachable(x, y)) {
      failures.push(`tier ${interior.tier}: ${st.id} doorTile [${x},${y}] unreachable from spawn [${spawn.x},${spawn.y}]`);
      continue;
    }
    lines.push(`tier ${interior.tier}: ${st.id} doorTile [${x},${y}] — reachable (${st.stationKind || st.kind})`);
  }
  return { failures, lines, visibleCount: visible.length };
}

function selfTest() {
  // Tampered fake: everything blocked → gate must report every station as unreachable.
  const fake = {
    tier: 3, width: 22, height: 16,
    spawnTile: { x: 11, y: 13 },
    isTileBlocked: () => true,
    stations: [
      { id: 'bench_0', unlocked: true, doorTile: { x: 6, y: 7 } },
      { id: 'bench_1', unlocked: true, doorTile: { x: 9, y: 7 } },
    ],
  };
  const { failures, lines } = checkTier(fake);
  if (failures.length < 3) {
    console.error(`--self-test FAIL: expected >=3 failures, got ${failures.length}`);
    console.error(failures);
    process.exit(1);
  }
  if (lines.length !== 0) {
    console.error('--self-test FAIL: tampered interior must report no reachable lines');
    process.exit(1);
  }
  console.log(`--self-test: tampered interior reports ${failures.length} failure(s) — PASS`);
  process.exit(0);
}

function main() {
  if (process.argv.includes('--self-test')) return selfTest();

  const allFailures = [];
  const allLines = [];
  let totalStations = 0;

  for (const tier of [1, 2, 3]) {
    const interior = createStudioInterior(tier);
    const { failures, lines, visibleCount } = checkTier(interior);
    allLines.push(...lines);
    allFailures.push(...failures);
    totalStations += visibleCount;
  }

  for (const line of allLines) console.log(line);

  if (allFailures.length > 0) {
    console.error(`\ncheck-studio-walkability: ${allFailures.length} failure(s)`);
    for (const f of allFailures) console.error(`  - ${f}`);
    process.exit(1);
  }
  console.log(`\ncheck-studio-walkability: all tiers PASS — ${totalStations} visible station(s) reachable (cumulative tier 1→2→3)`);
  process.exit(0);
}

main();
