// tests/verify-station-adapter.mjs — T3-owned adapter test
// Asserts every contract station record converts to the studio shape
// (defined doorTile/tx/ty/w/h/id/kind), and that doorTiles/spawn/exit are
// walkable in the tier-1 grid (22×16) with no doorTile on another footprint.
import contract from '../docs/contract/world-contract.json' with { type: 'json' };
import { contractStationToStudio, createStudioInterior } from '../src/world/studioInterior.js';

const failures = [];
const fail = (msg) => failures.push(msg);

// 1. All 15 contract stations convert without undefined fields
const W = contract.interiors.grid.w;
const H = contract.interiors.grid.h;
const converted = new Map();
for (const record of contract.interiors.stations) {
  let st;
  try {
    st = contractStationToStudio(record, 1);
  } catch (e) {
    fail(`${record && record.id}: adapter threw ${e.message}`);
    continue;
  }
  if (st.id !== record.id) fail(`${record.id}: id mismatch '${st.id}' !== '${record.id}'`);
  if (st.kind !== record.kind) fail(`${record.id}: kind mismatch '${st.kind}' !== '${record.kind}'`);
  if (!st.doorTile || !Number.isFinite(st.doorTile.x) || !Number.isFinite(st.doorTile.y)) {
    fail(`${record.id}: doorTile undefined/non-finite`);
  }
  for (const f of ['tx', 'ty', 'w', 'h']) {
    if (!Number.isFinite(st[f])) fail(`${record.id}: non-finite ${f}`);
  }
  if (!Number.isFinite(st.unlockTier)) fail(`${record.id}: non-finite unlockTier`);
  if (st.doorTile && (st.doorTile.x < 0 || st.doorTile.x >= W || st.doorTile.y < 0 || st.doorTile.y >= H)) {
    fail(`${record.id}: doorTile (${st.doorTile.x},${st.doorTile.y}) outside grid ${W}x${H}`);
  }
  converted.set(record.id, st);
}

// 2. Adapter fails loudly on bad records
let threw = false;
try { contractStationToStudio({}, 1); } catch { threw = true; }
if (!threw) fail('adapter did not throw on {} record');
threw = false;
try { contractStationToStudio({ id: 'x', kind: 'bed', tx: 1, ty: 1, w: 1, h: 1, unlockTier: 1 }, 1); } catch { threw = true; }
if (!threw) fail('adapter did not throw on record missing doorX/doorY');

// 3. Tier-1 interior: exact visible set, defined stations, walkability
const tier1Records = contract.interiors.tiers.filter((t) => t.unlock === 1);
if (tier1Records.length !== 1) fail(`expected exactly one tier-1 record, got ${tier1Records.length}`);
const visible = new Set(tier1Records[0].visible_stations);
const tier1 = createStudioInterior(1);
if (tier1.tier !== 1) fail(`tier mismatch: ${tier1.tier} !== 1`);
if (tier1.stations.length !== visible.size) fail(`tier-1 got ${tier1.stations.length} stations, expected ${visible.size}`);
for (const st of tier1.stations) {
  if (!visible.has(st.id)) fail(`${st.id}: present in interior but not in tier-1 visible_stations`);
}

const spawn = tier1.spawnTile;
const exit = tier1.exitTile;
if (!spawn || !Number.isFinite(spawn.x) || !Number.isFinite(spawn.y)) fail('spawnTile missing');
if (!spawn.dir) fail('spawnTile missing dir');
if (!exit || !Number.isFinite(exit.x) || !Number.isFinite(exit.y)) fail('exitTile missing');
if (tier1.isTileBlocked(spawn.x, spawn.y)) fail('spawnTile blocked');
if (tier1.isTileBlocked(exit.x, exit.y)) fail('exitTile blocked');

for (const st of tier1.stations) {
  if (tier1.isTileBlocked(st.doorTile.x, st.doorTile.y)) fail(`${st.id}: doorTile (${st.doorTile.x},${st.doorTile.y}) blocked`);
}
// spawn / exit / studio_exit / milestone board — explicitly required walkable
for (const id of ['studio_exit', 'station_milestone_board']) {
  const st = tier1.stations.find((s) => s.id === id);
  if (!st) fail(`${id}: visible_tier_1 station missing`);
  else if (tier1.isTileBlocked(st.doorTile.x, st.doorTile.y)) fail(`${id}: doorTile blocked`);
}

// 4. No visible station's doorTile sits on another station's footprint
for (const st of tier1.stations) {
  for (const other of tier1.stations) {
    if (other === st) continue;
    const inside =
      st.doorTile.x >= other.tx && st.doorTile.x < other.tx + other.w &&
      st.doorTile.y >= other.ty && st.doorTile.y < other.ty + other.h;
    if (inside) fail(`${st.id} doorTile (${st.doorTile.x},${st.doorTile.y}) sits on ${other.id} footprint (${other.tx},${other.ty}  ${other.w}x${other.h})`);
  }
}

// 5. Tier escalation: tier N shows exactly the cumulative visible_stations set
for (const t of contract.interiors.tiers) {
  const interior = createStudioInterior(t.unlock);
  const ids = new Set(interior.stations.map((s) => s.id));
  const expected = new Set(t.visible_stations);
  if (ids.size !== expected.size) fail(`tier ${t.unlock}: got ${ids.size} stations, expected ${expected.size}`);
  for (const id of expected) if (!ids.has(id)) fail(`tier ${t.unlock}: missing visible station ${id}`);
}

if (failures.length) {
  console.error(`verify-station-adapter: FAIL (${failures.length})`);
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log('verify-station-adapter: OK — all 15 stations convert; tier-1 has 9 visible + walkable doorTiles');
process.exit(0);
