// T3.7 — NPC daily-schedule gate.
// Pure Node (no browser globals). Confirms each slice NPC:
//   1. has >= 2 walkable waypoints near its home tile (campus anchor),
//   2. re-anchors to the dorm at night (hour24 >= 19): waypoints re-derive around
//      the dorm doorTile and the active anchor flips campus → dorm,
//   3. re-anchors back to campus in the morning (hour24 <= 8): waypoints re-derive
//      near home, and they differ from the night ring (the schedule actually
//      moves NPCs, not just re-labels them).
//
// Usage:
//   node scripts/verify-npc-schedule.mjs              → check the real slice
//   node scripts/verify-npc-schedule.mjs --self-test  → tamper a waypoint and a
//       schedule entry; assert the gate reports failures and exits 1.

import { createWorldMap } from '../src/world/mapData.js';
import { createNpcSystem } from '../src/entities/npcSystem.js';
import { DEJVICE_ROSTER } from '../src/entities/roster.js';

function nearDorm(worldMap, npc, tile, threshold = 4) {
  const dorm = worldMap.getLocationById('dejvicka_kolej');
  const d = dorm?.doorTile ?? null;
  if (!d) return false;
  return Math.abs(tile.x - d.x) <= threshold && Math.abs(tile.y - d.y) <= threshold;
}
function nearHome(npc, tile, threshold = 4) {
  const home = npc.homeTile;
  return Math.abs(tile.x - home.x) <= threshold && Math.abs(tile.y - home.y) <= threshold;
}
const identicalSet = (a, b) => a.length === b.length && a.every((p, i) => p.x === b[i].x && p.y === b[i].y);

export function checkNpcSchedule(worldMap, gameState, opts = {}) {
  const failures = [];
  const lines = [];
  const system = createNpcSystem(worldMap, gameState);
  if (opts.tamper === 'waypoint') {
    system.npcs[0].waypoints = [
      { x: 0, y: 0, tile: { x: 9999, y: 9999 } },
      { x: 0, y: 0, tile: { x: 9999, y: 9999 } },
    ];
  } else if (opts.tamper === 'schedule') {
    system.npcs[0].schedule = [{ fromHour: 0, anchor: 'campus' }];
  }

  // Stage 1 — construction (morning): everyone campus, 2+ walkable waypoints
  const dayRing = new Map();
  for (const npc of system.npcs) {
    if (!Array.isArray(npc.waypoints) || npc.waypoints.length < 2) {
      failures.push(`${npc.id}: expected >= 2 waypoints, got ${npc.waypoints?.length ?? 0}`);
      continue;
    }
    for (const wp of npc.waypoints) {
      if (worldMap.isTileBlocked(wp.tile.x, wp.tile.y)) {
        failures.push(`${npc.id}: waypoint [${wp.tile.x},${wp.tile.y}] is blocked`);
      }
    }
    dayRing.set(npc.id, npc.waypoints.map((w) => w.tile.x + ',' + w.tile.y).sort().join('|'));
    lines.push(`${npc.id} -> campus, ${npc.waypoints.length} waypoints (day)`);
  }

  // Stage 2 — 23:00: every NPC re-anchors to the dorm
  gameState.timeMinutes = 23 * 60;
  system.update(0.05, worldMap, { x: 0, y: 0 }, gameState);
  for (const npc of system.npcs) {
    if (npc.activeAnchor !== 'dorm') {
      failures.push(`${npc.id}: expected dorm anchor at 23:00, got ${npc.activeAnchor}`);
    }
    if (npc.waypoints.length < 2) {
      failures.push(`${npc.id}: dorm anchor produced < 2 waypoints`);
      continue;
    }
    for (const wp of npc.waypoints) {
      if (worldMap.isTileBlocked(wp.tile.x, wp.tile.y)) {
        failures.push(`${npc.id}: dorm waypoint [${wp.tile.x},${wp.tile.y}] is blocked`);
      }
      if (!nearDorm(worldMap, npc, wp.tile)) {
        failures.push(`${npc.id}: dorm waypoint [${wp.tile.x},${wp.tile.y}] is > 4 tiles from the dorm door`);
      }
    }
    const nightKeys = npc.waypoints.map((w) => w.tile.x + ',' + w.tile.y).sort().join('|');
    if (nightKeys === dayRing.get(npc.id)) {
      failures.push(`${npc.id}: night waypoints identical to day ring — schedule did not re-target this NPC`);
    }
  }
  lines.push(`-> ${system.npcs.filter((n) => n.activeAnchor === 'dorm').length}/${system.npcs.length} NPCs re-anchored to dorm at 23:00`);

  // Stage 3 — back to 08:00: re-anchor to campus, different ring
  gameState.timeMinutes = 8 * 60;
  system.update(0.05, worldMap, { x: 0, y: 0 }, gameState);
  for (const npc of system.npcs) {
    if (npc.activeAnchor !== 'campus') {
      failures.push(`${npc.id}: expected campus anchor at 08:00, got ${npc.activeAnchor}`);
    }
    const firstTile = npc.waypoints[0]?.tile;
    if (!firstTile) {
      failures.push(`${npc.id}: no waypoints left after re-anchor`);
      continue;
    }
    if (!nearHome(npc, firstTile)) {
      failures.push(`${npc.id}: campus anchor still targets a non-home waypoint [${firstTile.x},${firstTile.y}]`);
    }
    // Round-trip: the morning ring must equal the cached day ring (reversible)
    const morningKeys = npc.waypoints.map((w) => w.tile.x + ',' + w.tile.y).sort().join('|');
    if (morningKeys !== dayRing.get(npc.id)) {
      failures.push(`${npc.id}: morning ring differs from the initial day ring (non-reversible schedule)`);
    }
  }
  lines.push(`-> ${system.npcs.filter((n) => n.activeAnchor === 'campus').length}/${system.npcs.length} NPCs re-anchored to campus at 08:00`);

  return { failures, lines, system };
}

function printAndExit(failures, lines, totalIds) {
  for (const line of lines) console.log(line);
  if (failures.length > 0) {
    console.error(`\nverify-npc-schedule: ${failures.length} failure(s)`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }
  console.log(`\nverify-npc-schedule: ${totalIds} NPCs schedule-anchored + waypoints walkable — PASS`);
  process.exit(0);
}

const isSelfTest = process.argv.includes('--self-test');
const worldMap = createWorldMap();

if (isSelfTest) {
  console.log('verify-npc-schedule --self-test');
  const state = { timeMinutes: 8 * 60 };

  // Case 1: tampered waypoint ring — the gate must report blocked-tile failures.
  const tampered = checkNpcSchedule(worldMap, state, { tamper: 'waypoint' });
  const case1Ok = tampered.failures.some((f) => f.includes('blocked'));

  // Case 2: tampered schedule (never leaves campus) — the gate must report the
  // 23:00 anchor-flip failure.
  const tampered2 = checkNpcSchedule(worldMap, state, { tamper: 'schedule' });
  const case2Ok = tampered2.failures.some((f) => f.includes('expected dorm anchor'));

  // Case 3: the real check must remain clean.
  const real = checkNpcSchedule(worldMap, state);
  const case3Ok = real.failures.length === 0;

  if (case1Ok && case2Ok && case3Ok) {
    console.log(`--self-test: tampered ring reports blocked-tile failure (${tampered.failures.length}) + tampered schedule reports anchor-flip failure (${tampered2.failures.length}) + real check clean — PASS`);
    process.exit(0);
  }
  console.error(`--self-test: FAIL (case1 ok=${case1Ok}, case2 ok=${case2Ok}, case3 ok=${case3Ok})`);
  process.exit(1);
}

const state = { timeMinutes: 8 * 60 };
const { failures, lines } = checkNpcSchedule(worldMap, state);
printAndExit(failures, lines, DEJVICE_ROSTER.length);
