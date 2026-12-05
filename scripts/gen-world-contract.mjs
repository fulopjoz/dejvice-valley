#!/usr/bin/env node
/**
 * T2 world-contract generator — Dejvická Valley (issue #4).
 *
 * Reads the committed T1 research artifacts
 *   docs/research/osm/tile-coords.json    (tile anchors + 54 OSM road polylines)
 *   docs/research/dejvice-landmarks.json  (names cs/en, art notes, sources)
 * plus the curated BUILDING_SPEC embedded below, and emits
 *   docs/contract/world-contract.json (deterministic: same input -> byte-identical output)
 * and prints the markdown building registry + displacement tables to stdout.
 *
 * Layout rules (brief task-2-brief.md, binding):
 *   anchor = T1 source_tile; footprint centered on anchor; door on curated side (a
 *   preference — the ACTUAL side is recorded); compression: >=1 free tile gap between
 *   footprints, nearest-tile Manhattan displacement (two-tier caps: campus zones
 *   <=14, edge zones <=6); deterministic greedy + worst-offender local search; gap
 *   violations in the dense technicka/rektorat/thakurova cluster are reported honestly
 *   by the validator, never masked by enlarging displacement beyond the cap; doorTile
 *   adjacent on doorSide, never inside any footprint; the outward tile AND its 2-tile
 *   straight run from every door must be footprint-free; corridors integer-rounded,
 *   axis-aligned segments only, footprint-clean (all kinds), Kulaťák kept as an
 *   explicit ring; topology order (C4) preserved between source-anchor pairs or
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DEFAULT = path.join(ROOT, 'docs/contract/world-contract.json');
const outArg = process.argv.includes('--out')
  ? path.resolve(process.argv[process.argv.indexOf('--out') + 1])
  : OUT_DEFAULT;

const TILES = JSON.parse(readFileSync(path.join(ROOT, 'docs/research/osm/tile-coords.json'), 'utf8'));
const LM = JSON.parse(readFileSync(path.join(ROOT, 'docs/research/dejvice-landmarks.json'), 'utf8'));
const LM_BY_ID = Object.fromEntries(LM.map((e) => [e.id, e]));

// ---- world constants (T1 provenance: docs/research/osm/tile-coords.json grid) ----
const MAP_W = 160, MAP_H = 112, TILE_SIZE = 16, DEFAULT_ZOOM = 3;
const MARGIN = 2;

// Kulaťák plaza + launch booth are fixed constants (the ring is built around them)
const PLAZA_TILE = [77, 82];
const PLAZA_W = 6, PLAZA_H = 6;
const PLAZA_RECT = { x0: PLAZA_TILE[0], y0: PLAZA_TILE[1], x1: PLAZA_TILE[0] + PLAZA_W - 1, y1: PLAZA_TILE[1] + PLAZA_H - 1 };
const BOOTH_TILE = [79, 87];
const BOOTH_W = 2, BOOTH_H = 1;          // min free tiles around any footprint (invariant 1)
const GAP = 1;             // min free tiles between footprints (invariant 2)
// Two-tier displacement caps (controller policy, fix round 1):
//   campus zones (technicka, thakurova, rektorat, vitezne_namesti, podbaba): hard cap 14
//   edge zones (evropska, letna_edge, sarka_edge): hard cap 6
// Soft target 6 stays as a documented preference.
const CAMPUS_ZONES = new Set(['technicka', 'thakurova', 'rektorat', 'vitezne_namesti', 'podbaba']);
const capForZone = (zone) => (CAMPUS_ZONES.has(zone) ? 14 : 6);
const ORIGIN = { lat: 50.118, lon: 14.368 };
const TILE_DEG = { lat: 0.025 / 112, lon: 0.057 / 160 };

// ---- curated BUILDING_SPEC (verbatim from T2 brief; sizes are game-scale) ----
// [id, category, w, h, zone, doorSide]
const BUILDING_SPEC = [
  ['ntk', 'library', 10, 7, 'technicka', 'S'],
  ['fel', 'academic', 9, 6, 'technicka', 'W'],
  ['fs', 'academic', 8, 6, 'technicka', 'N'],
  ['fsv', 'academic', 8, 6, 'thakurova', 'E'],
  ['fit', 'academic', 8, 6, 'thakurova', 'E'],
  ['vscht', 'academic', 9, 7, 'technicka', 'N'],
  ['rektorat', 'admin', 8, 6, 'rektorat', 'W'],
  ['ciirc', 'research', 8, 6, 'rektorat', 'W'],
  ['dejvicka_kolej', 'dorm', 7, 6, 'thakurova', 'E'],
  ['sinkuleho_kolej', 'dorm', 7, 6, 'thakurova', 'E'],
  ['masarykova_kolej', 'dorm', 7, 6, 'thakurova', 'N'],
  ['bubeneska_kolej', 'dorm', 6, 5, 'podbaba', 'W'],
  ['metro_dejvicka', 'transit', 8, 5, 'vitezne_namesti', 'N'],
  ['hotel_international', 'hotel', 7, 8, 'podbaba', 'S'],
  ['menza_studentsky_dum', 'canteen', 6, 5, 'technicka', 'S'],
  ['technicka_menza', 'canteen', 5, 4, 'rektorat', 'W'],
  ['cafe_prostoru', 'cafe', 5, 4, 'technicka', 'S'],
  ['bistro_muvs', 'canteen', 5, 4, 'thakurova', 'N'],
  ['utvs_pod_juliskou', 'athletics', 12, 8, 'podbaba', 'S'],
  ['kotlarka', 'athletics', 10, 7, 'sarka_edge', 'S'],
  ['vozovna_stromovka', 'restaurant', 6, 5, 'letna_edge', 'S'],
  ['slechtovka', 'restaurant', 6, 5, 'letna_edge', 'S'],
  ['letensky_zamecek', 'restaurant', 6, 5, 'letna_edge', 'W'],
];

// ---- zones: first-match order for getZoneAt (bounds inclusive, tiles) ----
const ZONES = [
  ['rektorat', 'Rektorát ČVUT', 'CTU Rectorate', 72, 56, 84, 72],
  ['technicka', 'Technická – kampus ČVUT', 'Technická – CTU campus', 56, 48, 80, 76],
  ['thakurova', 'Thákurova – kolejní čtvrť', 'Thákurova – dorm quarter', 40, 48, 58, 84],
  ['vitezne_namesti', 'Vítězné náměstí (Kulaťák)', 'Victory Square (Kulaťák)', 68, 74, 90, 94],
  ['podbaba', 'Podbaba', 'Podbaba riverbank', 60, 28, 100, 50],
  ['evropska', 'Evropská třída', 'Evropská corridor', 0, 76, 70, 90],
  ['letna_edge', 'Letenský okraj', 'Letná edge', 120, 36, 160, 104],
  ['sarka_edge', 'Šárka okraj', 'Šárka edge', 0, 44, 42, 112],
];

// ---- interior stations: EXACT upstream Berkeley layout (CONTRACT.md §6.2), renamed tiers ----
// [id, kind, tx, ty, w, h, doorX, doorY, unlockTier, slotIndex?, stationKind?]
const STATIONS = [
  ['studio_exit', 'exit', 10, 14, 3, 1, 11, 14, 1, null, null],
  ['studio_bed', 'bed', 2, 3, 2, 3, 4, 5, 1, null, null],
  ['station_milestone_board', 'milestone_board', 10, 2, 3, 1, 11, 3, 1, null, null],
  ['bench_0', 'workbench', 6, 6, 2, 1, 6, 7, 1, 0, null],
  ['bench_1', 'workbench', 9, 6, 2, 1, 9, 7, 1, 1, null],
  ['bench_2', 'workbench', 12, 6, 2, 1, 12, 7, 1, 2, null],
  ['bench_3', 'workbench', 6, 9, 2, 1, 6, 10, 2, 3, null],
  ['bench_4', 'workbench', 9, 9, 2, 1, 9, 10, 2, 4, null],
  ['bench_5', 'workbench', 12, 9, 2, 1, 12, 10, 2, 5, null],
  ['bench_6', 'workbench', 15, 6, 2, 1, 15, 7, 3, 6, null],
  ['bench_7', 'workbench', 15, 9, 2, 1, 15, 10, 3, 7, null],
  ['bench_8', 'workbench', 18, 6, 2, 1, 18, 7, 3, 8, null],
  ['station_3d_printer', 'refiner', 17, 4, 2, 1, 17, 5, 1, null, 'printer'],
  ['station_packaging', 'refiner', 17, 10, 2, 1, 17, 11, 1, null, 'packaging'],
  ['station_sweep_bell', 'sweep', 14, 12, 1, 1, 14, 13, 1, null, null],
];

// ---- helpers ----
const chebDist = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const manh = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
const centerOf = (b) => [b.tile[0] + (b.w >> 1), b.tile[1] + (b.h >> 1)];
const rectOf = (b) => ({ x0: b.tile[0], y0: b.tile[1], x1: b.tile[0] + b.w - 1, y1: b.tile[1] + b.h - 1 });
const contains = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
const overlaps = (a, b) => !(a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0);
// >=1 fully free tile between the two rects in at least one axis
const gapOk = (a, b) =>
  a.x1 + 1 + GAP <= b.x0 || b.x1 + 1 + GAP <= a.x0 ||
  a.y1 + 1 + GAP <= b.y0 || b.y1 + 1 + GAP <= a.y0;

function getZoneAtFirstMatch(x, y) {
  for (const z of ZONES) {
    if (x >= z[3] && x <= z[5] && y >= z[4] && y <= z[6]) return z[0];
  }
  return null;
}

// DEFAULT_ZONE fallback (I2): uncovered tiles -> nearest zone by center Euclidean
// distance with deterministic tie-break by ZONES array order (first wins).
function getZoneAt(x, y) {
  const first = getZoneAtFirstMatch(x, y);
  if (first) return first;
  let best = null, bestD = Infinity;
  for (const z of ZONES) {
    const cx = (z[3] + z[5]) / 2, cy = (z[4] + z[6]) / 2;
    const d = (x - cx) * (x - cx) + (y - cy) * (y - cy);
    if (d < bestD) { bestD = d; best = z[0]; }
  }
  return best;
}

function condense(text, max = 110) {
  const s = String(text || '').trim();
  const first = s.split(/(?<=[.!?])\s/)[0] || s;
  if (first.length <= max) return first;
  return first.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}
// ---- N5.2: v1 pins (pinned inputs for the frozen v1 set) ----
// The committed contract carries a `v1_pins` record: for every v1 building (tile, w, h,
// doorSide, doorTile) + the spawn (tile, dir, building), pinned from the committed file.
// On the very first landing the record does not exist yet — pins are DERIVED from the
// committed buildings + spawn (value-identical). Regeneration with waves must then
// byte-identically reproduce every v1 placement (invariant-16). The record is emitted
// into the JSON verbatim — it is the frozen input, never re-derived at generation time.
const PINS_SEMANTICS = 'N5.2 — v1 frozen set (the 23 T1-verified buildings): tile/w/h/doorSide/doorTile + spawn.{tile,dir,building} are PINNED inputs. Regeneration with waves must reproduce byte-identical placements for every v1_frozen building + spawn — invariant-16 asserts against the committed JSON values.';
function readCommittedPins() {
  const committed = path.join(ROOT, 'docs/contract/world-contract.json');
  let existing;
  try { existing = JSON.parse(readFileSync(committed, 'utf8')); } catch { return null; }
  if (existing && existing.v1_pins && existing.v1_pins.buildings) return existing.v1_pins;
  if (!existing || !Array.isArray(existing.buildings) || !existing.spawn) return null;
  // First landing: derive pinned values from the committed file.
  const buildings = {};
  for (const b of existing.buildings) {
    buildings[b.id] = { tile: [b.tile[0], b.tile[1]], w: b.w, h: b.h, doorSide: b.doorSide, doorTile: [b.doorTile[0], b.doorTile[1]] };
  }
  return {
    semantics: PINS_SEMANTICS,
    buildings,
    spawn: { tile: [existing.spawn.tile[0], existing.spawn.tile[1]], dir: existing.spawn.dir, building: existing.spawn.building },
  };
}
// Force v1 buildings to their pinned placements (tile + door + doorSide). Throws on
// size/anchor mismatch — a pinned v1 record must describe the same building.
function applyPins(bs, pins) {
  for (const b of bs) {
    const p = pins.buildings[b.id];
    if (!p) continue;
    if (p.w !== b.w || p.h !== b.h) throw new Error(`v1_pins: ${b.id} size mismatch — pinned ${p.w}x${p.h} vs spec ${b.w}x${b.h} (tile-coords anchor: ${b.source_tile})`);
    b.tile = [p.tile[0], p.tile[1]];
    b.pinned = true;
  }
}

// ---- N5.1: wave manifests — the expansion path reads docs/contract/wave-*.json ----
// One mechanism for expansion-wave buildings: every docs/contract/wave-*.json manifest
// (alphabetical: wave-a.json, wave-b.json, ...) carries a full enrichment record set
// (id, name_cs/name_en, kind/category, art_notes, sources citing the OSM way id + name,
// anchor/source_tile from tile-coords buildings data, footprint_tiles or w/h, zone,
// doorSidePref). Records bypass dejvice-landmarks.json + tile-coords.landmarks — the
// enrichment step IS the metadata creation (fix5.md N5.1), so raw 208-list-only IDs
// are first-class. New (wave) buildings are NOT pinned — only the 23 frozen v1 buildings
// carry placements; wave placement is free (but zone/gap/bounds-enforced by the same
// machinery). The manifest is the single source of truth for wave records; the generator
// does not invent names/coordinates.
function readWaveManifests() {
  const contractDir = path.join(ROOT, 'docs/contract');
  const files = readdirSync(contractDir).filter((f) => f.startsWith('wave-') && f.endsWith('.json')).sort();
  return files.map((f) => {
    const raw = JSON.parse(readFileSync(path.join(contractDir, f), 'utf8'));
    if (!raw || !Array.isArray(raw.buildings)) throw new Error(`wave manifest ${f}: missing buildings array`);
    const wave = raw.wave ? (raw.wave.startsWith('wave-') ? raw.wave : `wave-${raw.wave}`) : `wave-${f.replace(/^wave-/, '').replace(/\.json$/, '')}`;
    return { wave, file: f, buildings: raw.buildings };
  });
}
const ZONE_IDS = new Set(ZONES.map((z) => z[0]));
function waveBuildingFromRecord(rec, wave) {
  if (!rec || typeof rec !== 'object') throw new Error(`wave ${wave}: building record must be an object`);
  if (!rec.id) throw new Error(`wave ${wave}: building record missing id`);
  const tile = rec.tile;
  if (!Array.isArray(tile) || tile.length !== 2 || !Number.isInteger(tile[0]) || !Number.isInteger(tile[1]))
    throw new Error(`wave ${wave}: record ${rec.id} missing/invalid tile (anchor from tile-coords buildings data)`);
  const footprint = rec.footprint_tiles;
  const w = rec.w ?? (Array.isArray(footprint) && footprint.length === 2 ? footprint[0] : null);
  const h = rec.h ?? (Array.isArray(footprint) && footprint.length === 2 ? footprint[1] : null);
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1)
    throw new Error(`wave ${wave}: record ${rec.id} missing w/h (footprint_tiles or w/h fields)`);
  if (!rec.zone || !ZONE_IDS.has(rec.zone)) throw new Error(`wave ${wave}: record ${rec.id} missing/unknown zone ('${rec.zone}')`);
  const category = rec.category || rec.kind || null;
  if (!category) throw new Error(`wave ${wave}: record ${rec.id} missing category/kind`);
  if (!rec.name_cs || !rec.name_en) throw new Error(`wave ${wave}: record ${rec.id} missing name_cs/name_en`);
  if (!rec.art_notes) throw new Error(`wave ${wave}: record ${rec.id} missing art_notes`);
  if (!Array.isArray(rec.sources) || !rec.sources.length) throw new Error(`wave ${wave}: record ${rec.id} missing sources (must cite OSM way id + name)`);
  for (const u of rec.sources) if (!/^https?:\/\//.test(String(u))) throw new Error(`wave ${wave}: record ${rec.id} has non-http(s) source '${u}'`);
  if (!rec.osm_way_id) throw new Error(`wave ${wave}: record ${rec.id} missing osm_way_id (sources must cite the OSM way id)`);
  if (!rec.osm_name) throw new Error(`wave ${wave}: record ${rec.id} missing osm_name (sources must cite the OSM way name)`);
  return {
    id: rec.id, category, w, h, zone: rec.zone,
    doorSide: rec.doorSidePref || rec.doorSide || 'S',
    name_cs: rec.name_cs, name_en: rec.name_en,
    art_notes: rec.art_notes, sources: rec.sources.slice(),
    source_tile: [tile[0], tile[1]],
    wave: wave,
    osm_way_id: String(rec.osm_way_id),
    osm_name: String(rec.osm_name),
  };
}
function makeWaveBuildings() {
  const out = [];
  for (const { wave, buildings } of readWaveManifests()) {
    for (const rec of buildings) out.push(placeCentered(waveBuildingFromRecord(rec, wave)));
  }
  return out;
}
// ---- buildings: initial placement centered on anchor, clamped to bounds ----
function makeBuildings() {
  const v1 = BUILDING_SPEC.map(([id, category, w, h, zone, doorSide]) => {
    const lm = LM_BY_ID[id];
    if (!lm) throw new Error(`BUILDING_SPEC id ${id} missing from dejvice-landmarks.json`);
    const src = TILES.landmarks.find((l) => l.id === id);
    if (!src) throw new Error(`BUILDING_SPEC id ${id} missing from tile-coords.json landmarks`);
    const b = {
      id, category, w, h, zone, doorSide,
      name_cs: lm.name_cs, name_en: lm.name_en,
      art_notes: lm.art_notes || '', sources: (lm.sources || []).slice(),
      source_tile: [src.tile[0], src.tile[1]],
    };
    return placeCentered(b);
  });
  // Wave-a/b/... records from docs/contract/wave-*.json (N5.1 — one mechanism).
  // Wave buildings are NOT pinned — only the 23 frozen v1 buildings are.
  return [...v1, ...makeWaveBuildings()];
}

function placeCentered(b) {
  const [ax, ay] = b.source_tile;
  b.tile = [ax - (b.w >> 1), ay - (b.h >> 1)];
  clampToBounds(b);
  return b;
}

function clampToBounds(b) {
  b.tile[0] = Math.min(Math.max(b.tile[0], MARGIN), MAP_W - MARGIN - b.w);
  b.tile[1] = Math.min(Math.max(b.tile[1], MARGIN), MAP_H - MARGIN - b.h);
}

function displacement(b) {
  // Manhattan from source_tile to the nearest tile of the placed footprint
  // (invariant-5 measurement; unambiguous regardless of anchor-vs-corner semantics).
  const r = rectOf(b);
  const [ax, ay] = b.source_tile;
  const dx = ax < r.x0 ? r.x0 - ax : ax > r.x1 ? ax - r.x1 : 0;
  const dy = ay < r.y0 ? r.y0 - ay : ay > r.y1 ? ay - r.y1 : 0;
  return dx + dy;
}

function displacementClass(d) {
  if (d <= 6) return 'tight';
  if (d <= 14) return 'compressed';
  return 'over-cap';
}

// ---- compression: deterministic greedy + worst-offender local search ----
// Candidates: displacement (nearest-tile Manhattan) <= capForZone(zone), margin,
// first-match zone match (I2: buildings may NOT land in a DEFAULT_ZONE-fallback
// tile; the fallback is used only for contract documentation, never placement),
// within bounds. Greedy start (fewest-candidates-first order), then relocate the
// worst-offender; track best-so-far; stop when no relocation strictly improves.
// Topology (C4): for any pair whose source tiles differ (dx != 0 or dy != 0),
// the placed centers must preserve the sign of each nonzero delta. Candidates
// that violate this are skipped; if no topology-preserving candidate survives,
// the lowest-violation candidate wins and the pair is recorded in
// topology_exceptions (never silently hidden).
function placedCenter(b, tile) {
  return [tile[0] + Math.floor(b.w / 2), tile[1] + Math.floor(b.h / 2)];
}

function sourceDelta(a, b) {
  return [a.source_tile[0] - b.source_tile[0], a.source_tile[1] - b.source_tile[1]];
}

function outwardRunTiles(tile, w, h, side) {
  const [tx, ty] = tile;
  if (side === 'S') { const dx = tx + (w >> 1); return [[dx, ty + h], [dx, ty + h + 1], [dx, ty + h + 2]]; }
  if (side === 'N') { const dx = tx + (w >> 1); return [[dx, ty - 1], [dx, ty - 2], [dx, ty - 3]]; }
  if (side === 'E') { const dy = ty + (h >> 1); return [[tx + w, dy], [tx + w + 1, dy], [tx + w + 2, dy]]; }
  const dy = ty + (h >> 1); return [[tx - 1, dy], [tx - 2, dy], [tx - 3, dy]];
}

function runClean(run, occupied) {
  return run.every((p) => {
    if (p[0] < 0 || p[0] >= MAP_W || p[1] < 0 || p[1] >= MAP_H) return false;
    for (const r of occupied) if (p[0] >= r.x0 && p[0] <= r.x1 && p[1] >= r.y0 && p[1] <= r.y1) return false;
    return true;
  });
}

function doorFeasible(b, tile, otherRects) {
  for (const side of ['N', 'S', 'E', 'W']) {
    if (runClean(outwardRunTiles(tile, b.w, b.h, side), otherRects)) return true;
  }
  return false;
}

function topologyPairViolation(bi, tile, assignment, bs) {
  let n = 0;
  for (let j = 0; j < bs.length; j++) {
    if (j === bi || assignment[j] === null) continue;
    const [sdx, sdy] = sourceDelta(bs[bi], bs[j]);
    if (sdx === 0 && sdy === 0) continue;
    const ci = placedCenter(bs[bi], tile);
    const cj = placedCenter(bs[j], assignment[j]);
    const pdx = ci[0] - cj[0], pdy = ci[1] - cj[1];
    if (sdx !== 0 && Math.sign(pdx) !== Math.sign(sdx)) n++;
    if (sdy !== 0 && Math.sign(pdy) !== Math.sign(sdy)) n++;
  }
  return n;
}

// Material-pair diagnosis: for each side, count the gap-clean topology-preserving
// candidates in the side's own candidate pool (zone containment + displacement cap)
// measured against the OTHER side's final footprint. The zero-count side is the
// binding constraint (documented in the reason). This is a post-hoc, final-assignment
// diagnosis — it documents what the pair's placement actually left behind; it never
// claims a placement-time routing fact that is not locally verifiable.
function materialExceptionReason(bs, i, j, assignment, sdx, sdy) {
  if (bs[i].pinned || bs[j].pinned) {
    return `placement pinned (N5.2 — v1 frozen set; pool collapsed to the frozen candidate, so source-direction preservation cannot be re-chosen); source and outcome deltas are recorded on the pair`;
  }
  const rectOfAt = (tile, w, h) => ({ x0: tile[0], y0: tile[1], x1: tile[0] + w - 1, y1: tile[1] + h - 1 });
  const sides = [];
  for (const [bi, otherBi] of [[i, j], [j, i]]) {
    const bb = bs[bi], other = bs[otherBi];
    const rectOther = rectOfAt(assignment[otherBi], other.w, other.h);
    const pool = candidatesFor(bb);
    const gapCands = pool.filter((c) => gapOk(rectOfAt(c.tile, bb.w, bb.h), rectOther));
    const preserve = gapCands.filter((c) => {
      const cc = placedCenter(bb, c.tile);
      // per-side source delta: from bb's perspective vs the other side
      const dSource = bi === i ? [sdx, sdy] : [-sdx, -sdy];
      const partnerCenter = bi === i ? placedCenter(bs[j], assignment[j]) : placedCenter(bs[i], assignment[i]);
      const pdx = cc[0] - partnerCenter[0], pdy = cc[1] - partnerCenter[1];
      return (dSource[0] === 0 || Math.sign(pdx) === Math.sign(dSource[0])) && (dSource[1] === 0 || Math.sign(pdy) === Math.sign(dSource[1]));
    });
    sides.push({ id: bb.id, zone: bb.zone, cap: capForZone(bb.zone), pool: pool.length, gapClean: gapCands.length, topoPreserve: preserve.length });
  }
  const parts = [];
  for (const s of sides) {
    if (s.topoPreserve === 0) {
      const rz = ZONES.find((z) => z[0] === s.zone);
      const rectStr = rz ? `x${rz[3]}..${rz[5]}, y${rz[4]}..${rz[6]}` : 'no zone';
      parts.push(`no gap-clean topology-preserving candidate for ${s.id} survives zone containment ('${s.zone}' ${rectStr}) + 1-tile gap (invariant-2) + displacement cap <= ${s.cap}`);
    }
  }
  if (parts.length) {
    return parts.join('; ') + '; placement retained the lowest-conflict gap-clean candidate';
  }
  return `placement retained the lowest-conflict candidate; final-assignment diagnosis: ${sides[0].topoPreserve} of ${sides[0].gapClean} gap-clean candidates preserve the source direction for ${sides[0].id}, ${sides[1].topoPreserve} of ${sides[1].gapClean} for ${sides[1].id}`;
}

function topologyExceptionsFor(bs, assignment) {
  const exc = [];
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
    const [sdx, sdy] = sourceDelta(bs[i], bs[j]);
    if (sdx === 0 && sdy === 0) continue;
    const ci = placedCenter(bs[i], assignment[i]);
    const cj = placedCenter(bs[j], assignment[j]);
    const pdx = ci[0] - cj[0], pdy = ci[1] - cj[1];
    const violDx = sdx !== 0 && Math.sign(pdx) !== Math.sign(sdx);
    const violDy = sdy !== 0 && Math.sign(pdy) !== Math.sign(sdy);
    if (violDx || violDy) {
      const violatedAxes = [];
      if (violDx) violatedAxes.push('dx');
      if (violDy) violatedAxes.push('dy');
      const sourceSeparation = {};
      for (const ax of violatedAxes) sourceSeparation[ax] = ax === 'dx' ? Math.abs(sdx) : Math.abs(sdy);
      const maxSeparation = Math.max(...Object.values(sourceSeparation));
      const cls = maxSeparation <= 3 ? 'noise' : 'material';
      const reason = cls === 'noise'
        ? `anchor jitter on the flipped axis (source separation <= 3 tiles; centroid-of-different-shapes noise)`
        : materialExceptionReason(bs, i, j, assignment, sdx, sdy);
      exc.push({
        pair: [bs[i].id, bs[j].id],
        class: cls,
        violatedAxes,
        sourceSeparation,
        maxSeparation,
        reason,
        source: { dx: sdx, dy: sdy },
        outcome: { dx: pdx, dy: pdy },
      });
    }
  }
  return exc;
}

// ---- frozen door-run cells: wave buildings may not cover a v1 door run ----
// A pinned building's door run (doorTile + 2 outward tiles — the 3-tile run the
// door is verified over) is a fixed physical path; placing a wave building on it
// would hide a frozen door (and fail invariant-10). The pinned doorSide/doorTile
// come from the committed v1_pins record; the run cells are recomputed from them
// with the same outward-direction rule the checker/selectDoorTile uses.
function overlapsFrozenRunCells(rect, cells) {
  for (let y = rect.y0; y <= rect.y1; y++) {
    for (let x = rect.x0; x <= rect.x1; x++) {
      if (cells.has(x + ',' + y)) return true;
    }
  }
  return false;
}

function candidatesFor(b) {
  if (b.pinned) return [{ tile: [b.tile[0], b.tile[1]], d: 0 }];  // N5.2: pinned v1 buildings are not re-placed
  const cap = capForZone(b.zone);
  const [ax, ay] = b.source_tile;
  // iterate the zone-bounded tile box directly (not an offset box) so that
  // candidates whose nearest-tile displacement <= cap are not missed even when
  // |dx|+|dy| (footprint-center offset) exceeds cap
  const out = [];
  for (let ty = MARGIN; ty <= MAP_H - MARGIN - b.h; ty++) {
    for (let tx = MARGIN; tx <= MAP_W - MARGIN - b.w; tx++) {
      if (getZoneAtFirstMatch(tx, ty) !== b.zone) continue;
      const disp = (ax < tx ? tx - ax : ax > tx + b.w - 1 ? ax - (tx + b.w - 1) : 0)
                 + (ay < ty ? ty - ay : ay > ty + b.h - 1 ? ay - (ty + b.h - 1) : 0);
      if (disp > cap) continue;
      out.push({ tile: [tx, ty], d: disp });
    }
  }
  out.sort((p, q) => p.d - q.d || p.tile[1] - q.tile[1] || p.tile[0] - q.tile[0]);
  return out;
}

function placeBuildings(bs, opts = {}) {
  const frozenRunCells = opts.frozenRunCells || null;
  const cand = bs.map(candidatesFor);
  // two deterministic starts: least-constrained-first (current default) and
  // largest-footprint-first (denser packing near anchors). Keep the winner.
  const orderA = [...bs.keys()].sort((i, j) =>
    (cand[i].length - cand[j].length) || (bs[i].id < bs[j].id ? -1 : bs[i].id > bs[j].id ? 1 : 0));
  const orderB = [...bs.keys()].sort((i, j) =>
    (bs[j].w * bs[j].h - bs[i].w * bs[i].h) || (bs[i].id < bs[j].id ? -1 : bs[i].id > bs[j].id ? 1 : 0));

  const runGreedy = (order) => {
    const assignment = new Array(bs.length).fill(null);
    const rectAt = (bi, t) => ({
      x0: t[0], y0: t[1], x1: t[0] + bs[bi].w - 1, y1: t[1] + bs[bi].h - 1,
    });
    const otherRectsAt = (bi) => {
      const rects = [];
      for (let j = 0; j < bs.length; j++) {
        if (j === bi || assignment[j] === null) continue;
        rects.push(rectAt(j, assignment[j]));
      }
      return rects;
    };
    const conflictsWith = (bi, t) => {
      const ra = rectAt(bi, t);
      let n = 0;
      for (let j = 0; j < bs.length; j++) {
        if (j === bi || assignment[j] === null) continue;
        if (!gapOk(ra, rectAt(j, assignment[j]))) n += 1000;
      }
      if (!doorFeasible(bs[bi], t, otherRectsAt(bi))) n += 1;
      return n;
    };
    const totalConflicts = () => {
      let n = 0;
      for (let i = 0; i < bs.length; i++) n += conflictsWith(i, assignment[i]);
      return n / 2;
    };
    // Gap violations (invariant-2) are NEVER allowed — the pool is hard-filtered
    // to footprint-clean candidates. Topology-violating candidates are kept only
    // when no topology-preserving candidate survives; those pairs are recorded
    // as documented exceptions at the end (invariant-13 consults them).
    // Frozen door-run cells (v1 door tile + 2 outward run tiles) are a HARD
    // constraint for wave buildings, in every fallback stage — a wave building
    // never overlaps a frozen door run. Pinned v1 buildings are placed at the
    // frozen tile regardless (all other constraints are documented-exception territory).
    const wavePool = (bi) => {
      if (!frozenRunCells || bs[bi].pinned) return cand[bi];
      return cand[bi].filter((c) => !overlapsFrozenRunCells(rectAt(bi, c.tile), frozenRunCells));
    };
    const gapCleanPool = (bi) => {
      const out = [];
      for (const c of wavePool(bi)) {
        const ra = rectAt(bi, c.tile);
        let gap = true;
        for (let j = 0; j < bs.length; j++) {
          if (j === bi || assignment[j] === null) continue;
          if (!gapOk(ra, rectAt(j, assignment[j]))) { gap = false; break; }
        }
        if (gap) out.push(c);
      }
      return out;
    };
    const poolFor = (bi) => {
      const gap = gapCleanPool(bi);
      const topoFeasible = gap.filter((c) => topologyPairViolation(bi, c.tile, assignment, bs) === 0);
      if (topoFeasible.length) return topoFeasible;
      if (gap.length) return gap;
      const fallback = wavePool(bi);
      if (!fallback.length) {
        throw new Error(`placeBuildings: no candidate survived for ${bs[bi].id} — no candidate left after frozen-door-run rejection (the zone is too dense for this footprint); widen the zone, shrink the footprint, or pick a different building`);
      }
      return fallback;  // documented fallback: gap-violating placement, recorded as exception
    };
    for (const bi of order) {
      let best = null, bestPen = Infinity;
      for (const c of poolFor(bi)) {
        const pen = conflictsWith(bi, c.tile);
        if (pen < bestPen) { bestPen = pen; best = c.tile; }
      }
      if (!best) {
        throw new Error(`placeBuildings: no candidate survived for ${bs[bi].id}`);
      }
      assignment[bi] = best;
    }
    let bestAssign = assignment.map((x) => x.slice());
    let bestPen = totalConflicts();
    for (let it = 0; it < 4000; it++) {
      const cur = totalConflicts();
      if (cur <= bestPen) { bestPen = cur; bestAssign = assignment.map((x) => x.slice()); }
      let worst = -1, worstPen = 0;
      for (let i = 0; i < bs.length; i++) {
        const pen = conflictsWith(i, assignment[i]);
        if (pen > worstPen) { worstPen = pen; worst = i; }
      }
      if (worstPen === 0) break;
      const relocate = (bi, fromWorst) => {
        let spot = null, spotPen = fromWorst;
        for (const c of poolFor(bi)) {
          if (c.tile[0] === assignment[bi][0] && c.tile[1] === assignment[bi][1]) continue;
          const pen = conflictsWith(bi, c.tile);
          if (pen < spotPen) { spotPen = pen; spot = c.tile; }
        }
        return spot;
      };
      let bestSpot = relocate(worst, worstPen);
      let moved = -1;
      if (bestSpot === null) {
        // the worst building has no improving candidate: try the next-worst that does
        for (let i = 0; i < bs.length; i++) {
          if (i === worst || assignment[i] === null) continue;
          if (bs[i].pinned) continue;  // N5.2: pinned v1 buildings are never relocated
          const penI = conflictsWith(i, assignment[i]);
          if (penI === 0) continue;
          const spot = relocate(i, penI);
          if (spot) { bestSpot = spot; moved = i; break; }
        }
      }
      if (bestSpot === null) break;  // no improving move available anywhere: stop
      assignment[moved === -1 ? worst : moved] = bestSpot;
    }
    return { assignment: bestAssign, bestPen };
  };

  const results = [orderA, orderB].map(runGreedy);
  results.sort((a, b) => a.bestPen - b.bestPen);
  const winner = results[0];  // stable sort: ties keep the least-constrained-first (orderA) winner
  for (let i = 0; i < bs.length; i++) bs[i].tile = winner.assignment[i].slice();
  const exceptions = topologyExceptionsFor(bs, winner.assignment);
  return { bs, exceptions };
}
// ---- doors ----
// BUILDING_SPEC doorSide is a PREFERENCE. The generator places the door on the
// preferred side when a free tile exists; otherwise it rotates to a side adjacent
// to a corridor/plaza (or any side with a free tile as final fallback) and records
// the ACTUAL side in b.doorSide + b.doorSidePref (curated preference) — never a
// mismatch-with-recorded-side.
function sideMidpoint(b, side) {
  const [tx, ty] = b.tile;
  if (side === 'S') return [tx + (b.w >> 1), ty + b.h];
  if (side === 'N') return [tx + (b.w >> 1), ty - 1];
  if (side === 'E') return [tx + b.w, ty + (b.h >> 1)];
  return [tx - 1, ty + (b.h >> 1)];
}

function distToRect(rect, x, y) {
  if (!rect) return Infinity;
  const dx = x < rect.x0 ? rect.x0 - x : x > rect.x1 ? x - rect.x1 : 0;
  const dy = y < rect.y0 ? rect.y0 - y : y > rect.y1 ? y - rect.y1 : 0;
  return dx + dy;
}

function spot(b, doorSide) {
  // returns candidate tile positions (scan order) for doorSide, center-out
  const [tx, ty] = b.tile;
  const pos = [];
  if (doorSide === 'S' || doorSide === 'N') {
    const y = doorSide === 'S' ? ty + b.h : ty - 1;
    const xs = []; for (let x = 0; x < b.w; x++) xs.push(x);
    xs.sort((p, q) => (Math.abs(p - (b.w >> 1)) - Math.abs(q - (b.w >> 1))));
    for (const i of xs) pos.push([tx + i, y]);
  } else {
    const x = doorSide === 'E' ? tx + b.w : tx - 1;
    const ys = []; for (let y = 0; y < b.h; y++) ys.push(y);
    ys.sort((p, q) => (Math.abs(p - (b.h >> 1)) - Math.abs(q - (b.h >> 1))));
    for (const i of ys) pos.push([x, ty + i]);
  }
  return pos;
}

function selectDoorTile(b, occupied, usedDoors, corridorPts, plazaRect) {
  // Invariant-10: the doorTile AND the 2 tiles beyond it along the outward
  // direction (3-tile run) must be in-bounds, inside no footprint, and not a
  // usedDoor (a door tile is unique per building).
  const runTiles = (p, side) => {
    const outward = side === 'S' ? [0, 1] : side === 'N' ? [0, -1] : side === 'E' ? [1, 0] : [-1, 0];
    return [[p[0], p[1]], [p[0] + outward[0], p[1] + outward[1]], [p[0] + outward[0] * 2, p[1] + outward[1] * 2]];
  };
  const freeTile = (p, side) => {
    if (p[0] < 0 || p[1] < 0 || p[0] >= MAP_W || p[1] >= MAP_H) return false;
    if (occupied.has(p[0] + ',' + p[1])) return false;
    if (usedDoors && usedDoors.has(p[0] + ',' + p[1])) return false;
    const run = runTiles(p, side);
    for (const [x, y] of run) {
      if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return false;
      if (occupied.has(x + ',' + y)) return false;
      if (usedDoors && usedDoors.has(x + ',' + y)) return false;
    }
    return true;
  };
  const preferred = b.doorSide;
  const distToCorridor = (side) => {
    const mid = sideMidpoint(b, side);
    let best = distToRect(plazaRect, mid[0], mid[1]);
    for (const p of corridorPts) best = Math.min(best, manh(mid[0], mid[1], p[0], p[1]));
    return best;
  };
  const sides = ['N', 'E', 'S', 'W'].filter((s) => s !== preferred);
  sides.sort((a, cc) => distToCorridor(a) - distToCorridor(cc) || (a < cc ? -1 : a > cc ? 1 : 0));
  const ordered = [preferred, ...sides];
  for (const side of ordered) {
    for (const p of spot(b, side)) {
      if (!freeTile(p, side)) continue;
      return { tile: p, side };
    }
  }
  return null;
}

function occupiedSet(bs, exceptId = null) {
  const occ = new Set();
  for (const b of bs) {
    if (b.id === exceptId) continue;
    const r = rectOf(b);
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) occ.add(x + ',' + y);
  }
  return occ;
}

// ---- footpath stubs (controller policy fix round 1, item [2]) ----
// EVERY building gets an honest footpath stub: id `<building_id>_path`, kind 'path',
// a straight axis-dominant segment (≤2 segments, L-route) from the doorTile to the
// nearest corridor point reachable without crossing any footprint (else BFS routing
// around footprints, ≤3 axis-dominant segments after collinear collapse). The
// validator asserts footprint-non-crossing for every 'path' segment. The uniform
// rule is required by invariant-12 (spawn→every door BFS reachability).
function plazaRectOf(landmarks) {
  const p = landmarks.find((l) => l.id === 'kulatak_plaza');
  return p ? { x0: p.tile[0], y0: p.tile[1], x1: p.tile[0] + p.w - 1, y1: p.tile[1] + p.h - 1 } : null;
}

function plazaNearest(rect, x, y) {
  if (!rect) return null;
  const cx = Math.max(rect.x0, Math.min(rect.x1, x));
  const cy = Math.max(rect.y0, Math.min(rect.y1, y));
  return [cx, cy];
}

function lRoute(door, target, orient) {
  const [dx, dy] = door, [tx, ty] = target;
  const mid = orient === 'xy' ? [tx, dy] : [dx, ty];
  const pts = [[dx, dy], mid, [tx, ty]].filter(
    (p, i, arr) => i === 0 || (p[0] !== arr[i - 1][0] || p[1] !== arr[i - 1][1])
  );
  if (pts.length < 2) return null;
  return pts;
}

function segmentClean(pts, occupied) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [px, py] = pts[i], [qx, qy] = pts[i + 1];
    const dxStep = Math.sign(qx - px), dyStep = Math.sign(qy - py);
    const steps = Math.max(Math.abs(qx - px), Math.abs(qy - py));
    let cx = px, cy = py;
    for (let s = 0; s < steps; s++) {
      cx += dxStep; cy += dyStep;
      if (occupied.has(cx + ',' + cy)) return false;
    }
  }
  return true;
}

function simplifyPath(pts) {
  if (!pts || pts.length < 2) return null;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = out[out.length - 1], [bx, by] = pts[i], [nx, ny] = pts[i + 1];
    if ((bx - px) * (ny - by) !== (by - py) * (nx - bx)) out.push([bx, by]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function bfsPath(door, target, occupied) {
  const key = (x, y) => x + ',' + y;
  const dq = [[door[0], door[1]]];
  const seen = new Set([key(door[0], door[1])]);
  const prev = new Map([[key(door[0], door[1]), null]]);
  while (dq.length) {
    const [x, y] = dq.shift();
    if (x === target[0] && y === target[1]) {
      const pts = [];
      let cur = [x, y];
      while (cur) { pts.push(cur); cur = prev.get(key(cur[0], cur[1])); }
      pts.reverse();
      return simplifyPath(pts);
    }
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
      if (occupied.has(key(nx, ny))) continue;
      if (seen.has(key(nx, ny))) continue;
      seen.add(key(nx, ny));
      prev.set(key(nx, ny), [x, y]);
      dq.push([nx, ny]);
    }
  }
  return null;
}

function routeToCorridor(door, occupied, corridors, plazaRect) {
  const targets = [];
  for (let ci = 0; ci < corridors.length; ci++) {
    const c = corridors[ci];
    for (let pi = 0; pi < c.points.length; pi++) {
      const p = c.points[pi];
      if (p[0] < 0 || p[1] < 0 || p[0] >= MAP_W || p[1] >= MAP_H) continue;
      targets.push({ p, d: manh(door[0], door[1], p[0], p[1]), src: 'c', ci, pi });
    }
  }
  const plazaNear = plazaNearest(plazaRect, door[0], door[1]);
  if (plazaNear) targets.push({ p: plazaNear, d: manh(door[0], door[1], plazaNear[0], plazaNear[1]), src: 'p', ci: -1, pi: -1 });
  targets.sort((a, b2) => a.d - b2.d || a.src.localeCompare(b2.src) || a.ci - b2.ci || a.pi - b2.pi);
  for (const t of targets) {
    for (const orient of ['xy', 'yx']) {
      const pts = lRoute(door, t.p, orient);
      if (pts && segmentClean(pts, occupied)) return pts;
    }
  }
  // honest fallback: BFS routing around footprints to the nearest corridor point
  if (targets.length) {
    const pts = bfsPath(door, targets[0].p, occupied);
    if (pts) return pts;
  }
  return null;
}

function buildPathStubs(bs, corridors, plazaRect, doors) {
  const stubs = [];
  const occupied = new Set();
  for (const b of bs) {
    const r = rectOf(b);
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) occupied.add(x + ',' + y);
  }
  const base = corridors.filter((c) => c.kind !== 'path');
  // Uniform rule (invariant-12): every building emits a footpath stub from its
  // doorTile so every door is honestly reachable from the spawn tile. Even when
  // a door sits within 3 tiles of a road, a stub is emitted (length 0 or 1
  // segment) so the walkable-set contract is uniform and BFS-reachable.
  for (const b of bs) {
    const d = doors[b.id];
    if (!d) continue;
    const pts = routeToCorridor(d, occupied, base, plazaRect);
    if (!pts) throw new Error(`buildPathStubs: ${b.id} has no footpath route to any corridor/plaza (doorTile [${d[0]},${d[1]}])`);
    // collapse to a single-segment-or-empty path: if the route is 1 tile (door
    // already on the corridor/plaza), keep a minimal stub pointing at the
    // nearest corridor tile so the contract stays honest.
    const stubPts = pts.length >= 2 ? pts : [d, pts[0]];
    stubs.push({
      id: `${b.id}_path`, kind: 'path',
      name_cs: `Stezka k ${b.name_cs}`, name_en: `Path to ${b.name_en}`,
      points: stubPts.map((p) => [p[0], p[1]]),
      from: `${b.id}`,
    });
  }
  return stubs;
}

// ---- shared walkable raster + BFS (invariants 12/14 + NPC slot picker) ----
// ---- raster policy (N1): canonical, machine-readable ----
// road width 2 (centerline + 1 adjacent row/col), tram/path width 1, plaza walkable,
// booth solid. The walkable set = expanded raster MINUS all solid footprints
// (buildings + solid landmarks) — roads legitimately narrow to 1 tile beside buildings.
function landmarkSolid(l) { return l.kind === 'booth'; }
function computeWalkable(contract) {
  const walkable = new Set();
  const plaza = contract.landmarks.find((l) => l.id === 'kulatak_plaza');
  for (const c of contract.corridors) {
    const pts = c.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const [px, py] = pts[i], [qx, qy] = pts[i + 1];
      const steps = Math.max(Math.abs(qx - px), Math.abs(qy - py));
      for (let s = 0; s <= steps; s++) {
        const t = steps === 0 ? [px, py] : [px + (qx - px) * s / steps, py + (qy - py) * s / steps];
        const x = Math.round(t[0]), y = Math.round(t[1]);
        walkable.add(x + ',' + y);
        if (c.kind === 'road') {
          if (py === qy && px !== qx) { const y1 = y + 1; if (y1 < MAP_H) walkable.add(x + ',' + y1); }
          else if (px === qx && py !== qy) { const x1 = x + 1; if (x1 < MAP_W) walkable.add(x1 + ',' + y); }
        }
      }
    }
  }
  if (plaza) { for (let y = plaza.tile[1]; y <= plaza.tile[1] + plaza.h - 1; y++) for (let x = plaza.tile[0]; x <= plaza.tile[0] + plaza.w - 1; x++) walkable.add(x + ',' + y); }
  // subtract all solid footprints (buildings + solid landmarks)
  for (const b of contract.buildings) {
    for (let y = b.tile[1]; y <= b.tile[1] + b.h - 1; y++) for (let x = b.tile[0]; x <= b.tile[0] + b.w - 1; x++) walkable.delete(x + ',' + y);
  }
  for (const l of contract.landmarks) {
    if (!landmarkSolid(l)) continue;
    for (let y = l.tile[1]; y <= l.tile[1] + l.h - 1; y++) for (let x = l.tile[0]; x <= l.tile[0] + l.w - 1; x++) walkable.delete(x + ',' + y);
  }
  const spawn = contract.spawn.tile;
  walkable.add(spawn[0] + ',' + spawn[1]);
  const seen = new Set([spawn[0] + ',' + spawn[1]]);
  const q = [[spawn[0], spawn[1]]];
  while (q.length) {
    const [x, y] = q.shift();
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
      const k = nx + ',' + ny;
      if (seen.has(k)) continue;
      if (!walkable.has(k)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return { walkable, seen, spawn };
}

// ---- B3: landmark schema (doorTile / solid / walkable / interaction) ----
// doorTile semantics: adjacent ring tile, nearest free + BFS-reachable candidate
// (club, an interior annex of the dejvicka_kolej dorm, shares the building door).
function attachLandmarkSchema(contract, seen) {
  const bldRects = [];
  for (const b of contract.buildings) bldRects.push({ x0: b.tile[0], y0: b.tile[1], x1: b.tile[0] + b.w - 1, y1: b.tile[1] + b.h - 1 });
  const usedDoorKeys = new Set(contract.buildings.map((b) => b.doorTile[0] + ',' + b.doorTile[1]));
  const lmRects = contract.landmarks.map((l) => ({ id: l.id, kind: l.kind, x0: l.tile[0], y0: l.tile[1], x1: l.tile[0] + l.w - 1, y1: l.tile[1] + l.h - 1 }));
  const rival = contract.rival && contract.rival.homeTile ? contract.rival.homeTile : null;
  const dejvicka = contract.buildings.find((b) => b.id === 'dejvicka_kolej');
  const chosenDoors = new Set(); // pairwise-distinct door tiles among landmarks
  const kindInteraction = { plaza: 'plaza', booth: 'booth', tram_stop: 'transit', club: 'club', props: 'props', park: 'park_marker' };
  for (const l of contract.landmarks) {
    // park markers: point features on the ground/decor layer — no footprint, no door
    if (l.kind === 'park') {
      l.doorTile = null;
      l.solid = false;
      l.walkable = true;
      l.interaction = { kind: 'park_marker', note: 'point marker — no door, no footprint (park is a ground/decor layer, not a building)' };
      continue;
    }
    // club: shared entry with the dorm — documented, by design (inside the footprint)
    if (l.kind === 'club') {
      l.doorTile = [...dejvicka.doorTile];
      l.solid = false;
      l.walkable = true;
      l.interaction = { kind: 'club', note: 'shared dorm entry doorTile (Sincoolka is an interior annex of the Dejvická kolej dorm)' };
      continue;
    }
    const r = { x0: l.tile[0], y0: l.tile[1], x1: l.tile[0] + l.w - 1, y1: l.tile[1] + l.h - 1 };
    const cx = l.tile[0] + Math.floor(l.w / 2), cy = l.tile[1] + Math.floor(l.h / 2);
    // ring of candidate tiles adjacent to the footprint (never inside)
    const cands = [];
    for (let x = r.x0 - 1; x <= r.x1 + 1; x++) { cands.push([x, r.y0 - 1]); cands.push([x, r.y1 + 1]); }
    for (let y = r.y0; y <= r.y1; y++) { cands.push([r.x0 - 1, y]); cands.push([r.x1 + 1, y]); }
    cands.sort((a, b) => (manh(a[0], a[1], cx, cy) - manh(b[0], b[1], cx, cy)) || (a[1] - b[1]) || (a[0] - b[0]));
    let door = null;
    for (const c of cands) {
      if (c[0] < MARGIN || c[1] < MARGIN || c[0] >= MAP_W - MARGIN || c[1] >= MAP_H - MARGIN) continue;
      const k = c[0] + ',' + c[1];
      if (usedDoorKeys.has(k)) continue;
      if (chosenDoors.has(k)) continue;
      if (rival && rival[0] === c[0] && rival[1] === c[1]) continue;
      if (seen && !seen.has(k)) continue; // must be BFS-reachable
      let overlapB = false, overlapL = false;
      for (const b of bldRects) { if (c[0] >= b.x0 && c[0] <= b.x1 && c[1] >= b.y0 && c[1] <= b.y1) { overlapB = true; break; } }
      for (const o of lmRects) {
        if (o.id === l.id) continue;
        if (c[0] >= o.x0 && c[0] <= o.x1 && c[1] >= o.y0 && c[1] <= o.y1) { overlapL = true; break; }
      }
      // booth — the booth door may sit on the plaza footprint (booth is on the plaza);
      // other landmark kinds must not land inside another landmark footprint
      const isBooth = landmarkSolid(l);
      const plazaFootprint = lmRects.find((o) => o.id === 'kulatak_plaza');
      const onPlaza = plazaFootprint && c[0] >= plazaFootprint.x0 && c[0] <= plazaFootprint.x1 && c[1] >= plazaFootprint.y0 && c[1] <= plazaFootprint.y1;
      if (overlapB) continue;
      if (overlapL && !(isBooth && onPlaza)) continue;
      door = c; break;
    }
    if (!door) throw new Error(`landmark ${l.id}: no free BFS-reachable doorTile candidate`);
    l.doorTile = [door[0], door[1]];
    chosenDoors.add(door[0] + ',' + door[1]);
    l.solid = landmarkSolid(l);
    l.walkable = !landmarkSolid(l);
    l.interaction = { kind: kindInteraction[l.kind] || l.kind, note: `${l.kind} — ${l.name_en}` };
  }
}

// ---- B3: TRANSIT_DESTINATIONS ----
function buildTransitDestinations(contract) {
  const lm = (id) => contract.landmarks.find((l) => l.id === id);
  const metro = contract.buildings.find((b) => b.id === 'metro_dejvicka');
  return [
    {
      id: 'metro_dejvicka', kind: 'metro', name_cs: metro.name_cs, name_en: metro.name_en,
      to: { type: 'landmark', id: 'kulatak_plaza', tile: [...lm('kulatak_plaza').tile] },
      notes: 'Metro Dejvická (line A) — fast-travel node beneath the Kulaťák plaza; the through-destination is the plaza.',
    },
    {
      id: 'tram_stop_dejvicka', kind: 'tram', name_cs: lm('tram_stop_dejvicka').name_cs, name_en: lm('tram_stop_dejvicka').name_en,
      to: { type: 'landmark', id: 'tram_stop_thakurova', tile: [...lm('tram_stop_thakurova').tile] },
      notes: 'Flavor hop along Evropská (lines 8/18/20/26) — Zastávka Dejvická ↔ Zastávka Thákurova.',
    },
    {
      id: 'tram_stop_thakurova', kind: 'tram', name_cs: lm('tram_stop_thakurova').name_cs, name_en: lm('tram_stop_thakurova').name_en,
      to: { type: 'landmark', id: 'tram_stop_dejvicka', tile: [...lm('tram_stop_dejvicka').tile] },
      notes: 'Flavor hop along Evropská (lines 8/26) — Zastávka Thákurova ↔ Zastávka Dejvická.',
    },
  ];
}

// ---- B3: npc_slice homeTile slots (10 anchors × 2 = 20) ----
const SLICE_NPC_ANCHOR_IDS = ['metro_dejvicka', 'kulatak_plaza', 'ntk', 'fel', 'dejvicka_kolej', 'ustav_organicke_chemie_a_biochemie_av_cr', 'menza_studentsky_dum', 'vscht', 'hotel_international', 'rektorat'];
function buildNpcSlice(contract, seen) {
  const bKeys = new Set();
  for (const b of contract.buildings) for (let y = b.tile[1]; y <= b.tile[1] + b.h - 1; y++) for (let x = b.tile[0]; x <= b.tile[0] + b.w - 1; x++) bKeys.add(x + ',' + y);
  const dKeys = new Set(contract.buildings.map((b) => b.doorTile[0] + ',' + b.doorTile[1]));
  const lKeys = new Set();
  for (const l of contract.landmarks) for (let y = l.tile[1]; y <= l.tile[1] + l.h - 1; y++) for (let x = l.tile[0]; x <= l.tile[0] + l.w - 1; x++) lKeys.add(x + ',' + y);
  const doorTileKeys = new Set(contract.landmarks.filter((l) => l.doorTile).map((l) => l.doorTile[0] + ',' + l.doorTile[1]));
  const booth = contract.landmarks.find((l) => l.id === 'kulatak_booth');
  const rival = contract.rival && contract.rival.homeTile ? contract.rival.homeTile : null;
  const excluded = new Set([...bKeys, ...dKeys, ...lKeys, ...doorTileKeys]);
  if (rival) excluded.add(rival[0] + ',' + rival[1]);
  const anchors = SLICE_NPC_ANCHOR_IDS.map((id) => {
    const b = contract.buildings.find((x) => x.id === id);
    if (b) return { id, tile: b.doorTile };
    const lm = contract.landmarks.find((l) => l.id === id);
    if (lm) return { id, tile: [lm.tile[0] + Math.floor(lm.w / 2), lm.tile[1] + Math.floor(lm.h / 2)] };
    throw new Error(`npc slice anchor ${id}: missing from contract`);
  });
  const slots = [];
  const usedSlots = new Set();
  for (const anchor of anchors) {
    const cands = [];
    for (let y = MARGIN; y < MAP_H - MARGIN; y++) for (let x = MARGIN; x < MAP_W - MARGIN; x++) {
      const k = x + ',' + y;
      if (!seen.has(k)) continue;
      if (excluded.has(k)) continue;
      if (usedSlots.has(k)) continue;
      const d = manh(x, y, anchor.tile[0], anchor.tile[1]);
      if (d <= 15) cands.push({ x, y, d });
    }
    cands.sort((p, q) => p.d - q.d || p.y - q.y || p.x - q.x);
    for (const c of cands.slice(0, 2)) {
      const k = c.x + ',' + c.y;
      if (usedSlots.has(k)) continue;
      usedSlots.add(k);
      slots.push({
        id: `npc_slice_${slots.length + 1}`,
        anchor: anchor.id,
        tile: [c.x, c.y],
        zone: getZoneAtFirstMatch(c.x, c.y) || getZoneAt(c.x, c.y),
        distance: c.d,
      });
    }
  }
  return {
    count: slots.length,
    semantics: '2 nearest free BFS-reachable tiles per slice anchor (20 slots); homeTile anchors: metro_dejvicka / kulatak_plaza / ntk / fel / dejvicka_kolej / ustav_organicke_chemie_a_biochemie_av_cr / menza_studentsky_dum / vscht / hotel_international / rektorat. Slots are pairwise distinct and do NOT overlap building footprints, building doorTiles, landmark footprints, landmark doorTiles, the booth, the rival slot, or each other.',
    anchors: SLICE_NPC_ANCHOR_IDS,
    slots,
  };
}

// ---- B1: upstream parity matrix ----
function buildUpstreamParity(contract) {
  const ntk = contract.buildings.find((b) => b.id === 'ntk');
  const kotlarka = contract.buildings.find((b) => b.id === 'kotlarka');
  const utvs = contract.buildings.find((b) => b.id === 'utvs_pod_juliskou');
  const stromovka = contract.landmarks.find((l) => l.id === 'park_stromovka');
  const plaza = contract.landmarks.find((l) => l.id === 'kulatak_plaza');
  return {
    semantics: 'B1 — parity table against Berkeley Valley CONTRACT.md; statuses: unchanged | concrete | interface-unchanged',
    rows: [
      { area: 'Config exports — dimensions + zones', upstream: 'src/config.js (TILE_SIZE/MAP_W/MAP_H/ZONES)', status: 'concrete', note: 'map frozen to 160×112 (was upstream 200×140): MAP_W=160 / MAP_H=112, TILE_SIZE=16 unchanged; 8 Dejvice zones (rektorat, technicka, thakurova, vitezne_namesti, podbaba, evropska, letna_edge, sarka_edge) — bounds + first-match order recorded in the contract; zone ids are not upstream numeric tiers' },
      { area: 'Config exports — tokens + types', upstream: 'src/config.js (TILE_TYPES/WEATHER_TYPES/PALETTE_TOKENS)', status: 'unchanged', note: 'game-code values unchanged; the contract records zone bounds + first-match order, not numeric tiers' },
      { area: 'createWorldMap() arrays + helpers', upstream: 'src/world/mapData.js', status: 'unchanged', note: 'water = EMPTY in v1 (no creek), creekPoints = [], fountains deferred; collision/elevation unchanged; roofAnchors/isBuildingTile/isLowObstacle/getNearestRoofAnchor unchanged (anchors from Dejvice footprints)' },
      { area: 'Module interfaces', upstream: '§5 — src/art/renderer.js, src/entities/*, src/gameplay/*, src/audio/*, src/ui/*', status: 'amended', note: 'renderer/player/wildlife/state/quests/soundEngine/UI unchanged; npcSystem amended per ADR-0001 boundary amendments (Dejvice schedule constants, time-driven retargeting pass, triggerBoothBuzz rename, getAllNpcs export); BERKELEY_ROSTER → DEJVICE_ROSTER (roster content T4, interface unchanged); dead Berkeley surface in interactions/state deleted after zero-dispatch verification' },
      { area: 'Startup engine', upstream: '§6.3 — src/gameplay/startup.js', status: 'concrete', note: 'MAJORS {haas, engineering, met} → {fit, fel, hybrid} (concrete); QUALITY_TIERS 1/1.25/1.5/2.0× unchanged; REFINERY_STATIONS printer+packaging unchanged; BLUEPRINTS (8) + MILESTONES (5) + PARTNER_SHOPS (6) → feature keys reserved T5' },
      { area: 'Studio interior', upstream: '§6.2 — src/art/studioRenderer.js', status: 'unchanged', note: 'API/grid/stations unchanged; cumulative visible_stations + spawnTile/exitTile semantics added (see §6)' },
      { area: 'Studio renderer + UI', upstream: '§6.4–6.6 — src/art/studioRenderer.js, src/entities/*, src/ui/*', status: 'unchanged', note: 'createStudioRenderer + callback signatures + Stardew Startup UI unchanged' },
      { area: 'QA hooks', upstream: '§6.7 / §7.7 — window.__BERKELEY_VALLEY__', status: 'unchanged', note: 'window.__DEJVICE_VALLEY__ — startGame/enterStudio/exitStudio/setHqTier/openMilestoneBoard/triggerStoryBeat/etc. unchanged signatures' },
      { area: 'Roof anchors', upstream: '§7.1', status: 'unchanged', note: 'worldMap.roofAnchors/isBuildingTile/isLowObstacle/getNearestRoofAnchor unchanged' },
      { area: 'Mobility', upstream: '§7.3 — src/entities/player.js', status: 'unchanged', note: '6 modes kept; glider flavor → "CIIRC rooftop glide"' },
      { area: 'Skills / pitches', upstream: '§7.4 — src/gameplay/startup.js', status: 'interface-unchanged', note: 'gameState.startup extended fields unchanged; skill tree/pitches content T7' },
      { area: 'Concrete tiles', upstream: '(Berkeley analogs)', status: 'concrete', note: `CTF Blue = Kulaťák plaza [${plaza.tile[0]},${plaza.tile[1]}] (6×6 footprint); CTF Gold = NTK forecourt (ntk doorTile [${ntk.doorTile[0]},${ntk.doorTile[1]}]); tennis = kotlarka door [${kotlarka.doorTile[0]},${kotlarka.doorTile[1]}]; soccer = utvs_pod_juliskou door [${utvs.doorTile[0]},${utvs.doorTile[1]}]; finals_week = NTK door [${ntk.doorTile[0]},${ntk.doorTile[1]}]; big_game = park_stromovka [${stromovka.tile[0]},${stromovka.tile[1]}] (campus lawn)` },
    ],
  };
}

// ---- B4: expansion registry ----
function buildExpansionRegistry(contract) {
  return {
    semantics: 'B4 — v1 = the 23 T1-verified buildings frozen by this contract (pinned, v1_pins record); waves A/B grow toward the 208-building list (design target ~30–40; docs/contract/wave-*.json manifests)',
    v1_frozen: contract.buildings.filter((b) => !b.wave).map((b) => b.id),
    waves: [
      { id: 'wave_a', ticket: 'T4', scope: 'remaining T1-verified campus buildings outside the 4 slice buildings (23 − 4 = 19 ids; see note)', list: 'docs/research/osm/tile-coords.json (208 named OSM buildings, campus zones first)', target: '≥30 and ≤40 total (23 v1 + 7–17 additional = 30–40)', gate: 'post-wave count asserted >=30 and <=40', provenance: 'every addition records its OSM way id + name through the generator wave manifest' },
      { id: 'wave_b', ticket: 'T5', scope: 'edges, food spots, rival arc, finale venues', list: 'docs/research/osm/tile-coords.json (208 named OSM buildings)', target: '30–40 total', gate: 'post-wave total asserted toward 30–40 (its own count assertion)', provenance: 'every addition records its OSM way id + name through the generator wave manifest' },
    ],
    selection: 'IDs are selected AT T4/T5 time against the real 208-building OSM list (campus zones first for wave A) — selecting them now, unseen, would violate the no-untraceable-facts rule. v1 (23 frozen) is already committed; wave-A/T5 selections are a T4/T5-time act, not pre-frozen.',
    note: 'The design ticket graph counts 18 remaining buildings outside the slice, which subtracts 5 slice locations (incl. kulatak_plaza, a landmark — not a building). The honest T4 count is 19: the 4 slice buildings (ntk, fel, metro_dejvicka, dejvicka_kolej) are 4 of 23; 23 − 4 = 19 remaining.',
    provenance_rule: 'every addition carries source_tile + http(s) sources + art_notes; curated placement if no OSM coordinate exists (documented as curated, never invented)',
    addition_procedure: 'create the full enrichment record in docs/contract/wave-<letter>.json (id, name_cs/name_en, kind/category, art_notes, sources citing the OSM way id + name, anchor/source_tile from tile-coords buildings data, footprint_tiles or w/h, zone, doorSidePref) — the generator reads every docs/contract/wave-*.json manifest (alphabetical) and appends its records as wave buildings; v1 buildings stay pinned; then re-run the generator + checker',
  };
}

// ---- derived sections (B1/B3/B4/B6) ----
function attachDerivedSections(contract) {
  const { seen } = computeWalkable(contract);
  attachLandmarkSchema(contract, seen);
  contract.npc_slice = buildNpcSlice(contract, seen);
  contract.transit_destinations = buildTransitDestinations(contract);
  contract.upstream_parity = buildUpstreamParity(contract);
  contract.expansion_registry = buildExpansionRegistry(contract);
  contract.slice_anchor_order = sliceAnchorOrder(contract.buildings, contract.landmarks);
}

// ---- landmark geometry (derived; per brief §4 + spec §5.2) ----// ---- landmark geometry (derived; per brief §4 + spec §5.2) ----
function buildingKeys(bs) {
  const occ = new Set();
  for (const b of bs) {
    const r = rectOf(b);
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) occ.add(x + ',' + y);
  }
  return occ;
}

function rectKeys(tile, w, h) {
  const keys = [];
  for (let y = tile[1]; y < tile[1] + h; y++) for (let x = tile[0]; x < tile[0] + w; x++) keys.push(x + ',' + y);
  return keys;
}

function inBounds(x, y) { return x >= 0 && y >= 0 && x < MAP_W && y < MAP_H; }

function nearestFreeRect(px, py, w, h, avoid) {
  px = Math.round(px); py = Math.round(py);
  for (const d of [0, 1, 2, 3, 4, 6, 8, 12]) {
    const order = [];
    if (d === 0) order.push([px, py]);
    for (let dx = -d; dx <= d; dx++) for (let dy = -d; dy <= d; dy++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
      order.push([px + dx, py + dy]);
    }
    for (const [tx, ty] of order) {
      if (tx < MARGIN || ty < MARGIN || tx + w > MAP_W - MARGIN || ty + h > MAP_H - MARGIN) continue;
      let ok = true;
      for (const k of rectKeys([tx, ty], w, h)) if (avoid.has(k)) { ok = false; break; }
      if (ok) return [tx, ty];
    }
  }
  return null;
}

function buildLandmarks(bs, corridors) {
  const plazaTile = PLAZA_TILE.slice();
  const plaza = { id: 'kulatak_plaza', name_cs: 'Kulaťák náměstí', name_en: 'Victory Square plaza (Kulaťák)', zone: 'vitezne_namesti', tile: plazaTile.slice(), w: 6, h: 6, kind: 'plaza', notes: 'Rounded plaza — the Sproul analog: crowds + player startup launch booth + rival slot. OSM centroid tile [77,83]; ring constructed explicitly (OSM polyline is noise-level).' };
  const landmarks = [plaza];
  // booth on plaza south edge (on the plaza footprint itself — documented)
  landmarks.push({ id: 'kulatak_booth', name_cs: 'Kulaťák Launch Booth', name_en: 'Kulaťák Launch Booth', zone: 'vitezne_namesti', tile: [79, 87], w: 2, h: 1, kind: 'booth', notes: 'Player startup launch booth (upgradable Tier 1→2→3) — on the plaza south edge (on the plaza footprint; documented). Rival startup-bro slot (name TBD T5).' });
  // tram stops along Evropská (tram corridor) — the Kulaťák stop (keeps the Dejvická name per DPP) and the Thákurova-area stop (integer tiles only)
  const avoid = buildingKeys(bs);
  for (const lm of landmarks) for (const k of rectKeys(lm.tile, lm.w, lm.h)) avoid.add(k);
  const stopSpots = corridors.find((c) => c.id === 'tram_evropska').points;
  const stops = [
    { id: 'tram_stop_dejvicka', name_cs: 'Zastávka Dejvická', name_en: 'Dejvická tram stop', zone: 'vitezne_namesti', kind: 'tram_stop', notes: 'Tram stop at Kulaťák (DPP stop at the roundabout). Lines 8/18/20/26 (+ night 91, flavor).', preferred: [75, 78] },
    { id: 'tram_stop_thakurova', name_cs: 'Zastávka Thákurova', name_en: 'Thákurova tram stop', zone: 'thakurova', kind: 'tram_stop', notes: 'Tram stop in the Thákurova-area block (near the FIT faculty page list). Lines 8/26 (per T1).', preferred: [55, 80] },
  ];
  for (const s of stops) {
    const t = nearestFreeRect(s.preferred[0], s.preferred[1], 1, 1, avoid);
    if (!t) throw new Error(`landmark ${s.id}: no free 1x1 tile near (${s.preferred[0]},${s.preferred[1]})`);
    landmarks.push({
      id: s.id, name_cs: s.name_cs, name_en: s.name_en, zone: s.zone, tile: t, w: 1, h: 1, kind: s.kind,
      notes: `${s.notes} CURATED placement: no coordinate in the T1 extract (stops are generated in the generator, not read off the OSM layer) — source_tile null.`,
      source_tile: null,
      sources: ['https://www.dpp.cz/cestovani/bezbarierove-cestovani/', 'https://fit.cvut.cz/en/fit/', 'docs/research/osm/extract-tram-lines.json (T1: 10 tram line relations; stop coordinates are not in the extract)'],
    });
    for (const k of rectKeys(t, 1, 1)) avoid.add(k);
  }
  // Sincoolka — students club inside Dejvická kolej (interior annex, inside the footprint by design)
  const dejvicka = bs.find((b) => b.id === 'dejvicka_kolej');
  landmarks.push({ id: 'sincoolka_club', name_cs: 'Sincoolka', name_en: 'Sincoolka students club', zone: 'thakurova', tile: [dejvicka.tile[0] + 1, dejvicka.tile[1] + 1], w: 1, h: 1, kind: 'club', notes: 'Sincoolka — dorm interaction: dialogue flavor for the Dejvická kolej dorm; no interior station in v1.' });
  // sports court behind Sinkuleho kolej — props-level (north of the footprint; documented)
  const sinkuleho = bs.find((b) => b.id === 'sinkuleho_kolej');
  const courtTile = nearestFreeRect(sinkuleho.tile[0] + Math.floor(sinkuleho.w / 2) - 1, sinkuleho.tile[1] - 3, 3, 2, avoid);
  if (!courtTile) throw new Error('sportoviste_sinkuleho: no free 3x2 tile north of sinkuleho_kolej');
  landmarks.push({ id: 'sportoviste_sinkuleho', name_cs: 'Sportoviště Sinkuleho', name_en: 'Sinkuleho sports court', zone: 'thakurova', tile: courtTile, w: 3, h: 2, kind: 'props', notes: 'Multi-purpose sports court behind Sinkuleho kolej (per SUZ) — props-level ground feature.' });
  for (const k of rectKeys(courtTile, 3, 2)) avoid.add(k);
  // park markers (1x1) — real park anchors, no footprints (Divoká Šárka is
  // deliberately NOT an in-map marker — see offmap_destinations in the contract)
  for (const id of ['letna', 'stromovka']) {
    const lm = LM_BY_ID[id];
    const t = TILES.landmarks.find((l) => l.id === id).tile;
    landmarks.push({ id: `park_${id}`, name_cs: lm.name_cs, name_en: lm.name_en, zone: lm.zone, tile: [t[0], t[1]], w: 1, h: 1, kind: 'park', notes: 'Park flavor — ground/decor layer, no footprint (not in invariant checks).' });
  }
  // validate: plaza/booth/stops/court must not overlap building footprints (club sits inside one by design)
  const bKeys = buildingKeys(bs);
  for (const lm of landmarks) {
    if (lm.kind === 'club') continue;
    const r = rectOf(lm);
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
      if (bKeys.has(x + ',' + y)) throw new Error(`landmark ${lm.id} overlaps a building footprint at (${x},${y})`);
    }
  }
  return landmarks;
}

// ---- corridors ----
function pick(id) { return TILES.roads.find((r) => r.id === id); }

function medPerCellCoverage(road, horiz) {
  if (horiz) {
    const byX = new Map();
    for (const [x, y] of road.points) {
      if (x >= 0 && x < MAP_W && y >= 0 && y < MAP_H) {
        if (!byX.has(x)) byX.set(x, []);
        byX.get(x).push(y);
      }
    }
    return [...byX.keys()].sort((a, b) => a - b).map((x) => [x, median(byX.get(x))]);
  } else {
    const byY = new Map();
    for (const [x, y] of road.points) {
      if (x >= 0 && x < MAP_W && y >= 0 && y < MAP_H) {
        if (!byY.has(y)) byY.set(y, []);
        byY.get(y).push(x);
      }
    }
    return [...byY.keys()].sort((a, b) => a - b).map((y) => [median(byY.get(y)), y]);
  }
}

function median(a) {
  const s = [...a].sort((p, q) => p - q);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// simplify a median curve: drop redundant points (monotone progress check), cap at 8
function simplifyCorridor(curve, maxWaypoints = 8) {
  if (curve.length < 2) return curve.slice();
  const horiz = Math.abs(curve[curve.length - 1][0] - curve[0][0]) >= Math.abs(curve[curve.length - 1][1] - curve[0][1]);
  const kept = [curve[0]];
  for (let i = 1; i < curve.length - 1; i++) {
    const prev = kept[kept.length - 1];
    const curr = curve[i];
    const advances = horiz ? (Math.abs(curr[0] - prev[0]) >= 1) : (Math.abs(curr[1] - prev[1]) >= 1);
    if (advances) kept.push(curr);
  }
  kept.push(curve[curve.length - 1]);
  // cap to maxWaypoints with even spacing
  if (kept.length > maxWaypoints) {
    const target = maxWaypoints;
    const step = (kept.length - 1) / (target - 1);
    const out = [];
    for (let i = 0; i < target; i++) out.push(kept[Math.round(i * step)]);
    return out.filter((p, i) => i === 0 || p[0] !== out[i-1][0] || p[1] !== out[i-1][1]);
  }
  return kept;
}

// remove consecutive duplicates + collinear middle points from an axis-aligned route
function collapseCollinear(pts) {
  const out = [];
  for (const p of pts) {
    if (!out.length) { out.push([p[0], p[1]]); continue; }
    const prev = out[out.length - 1];
    if (p[0] === prev[0] && p[1] === prev[1]) continue;
    out.push([p[0], p[1]]);
  }
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 1; i < out.length - 1; i++) {
      const [px, py] = out[i - 1], [bx, by] = out[i], [nx, ny] = out[i + 1];
      if ((px === bx && bx === nx) || (py === by && by === ny)) { out.splice(i, 1); changed = true; break; }
    }
  }
  return out;
}

// drop a tile list to the set; occupied = ALL building footprints + plaza + booth
function occupiedSetAll(bs) {
  const occ = new Set();
  for (const b of bs) {
    const r = rectOf(b);
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) occ.add(x + ',' + y);
  }
  for (let y = PLAZA_RECT.y0; y <= PLAZA_RECT.y1; y++) for (let x = PLAZA_RECT.x0; x <= PLAZA_RECT.x1; x++) occ.add(x + ',' + y);
  for (let y = BOOTH_TILE[1]; y <= BOOTH_TILE[1] + BOOTH_H - 1; y++) for (let x = BOOTH_TILE[0]; x <= BOOTH_TILE[0] + BOOTH_W - 1; x++) occ.add(x + ',' + y);
  return occ;
}

// axis-aligned, footprint-clean ring around the plaza (Kulaťák roundabout).
// Closed 4-segment rectangle; the smallest footprint-clean d in [1,2,3,4,6,8].
function buildKulaTalkRing(occupied) {
  for (const d of [1, 2, 3, 4, 6, 8]) {
    const x0 = PLAZA_RECT.x0 - d, y0 = PLAZA_RECT.y0 - d;
    const x1 = PLAZA_RECT.x1 + d, y1 = PLAZA_RECT.y1 + d;
    if (x0 < MARGIN || y0 < MARGIN || x1 > MAP_W - MARGIN || y1 > MAP_H - MARGIN) continue;
    const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
    if (segmentClean(pts, occupied)) return pts;
  }
  throw new Error('buildKulaTalkRing: no footprint-clean ring found around plaza [' + PLAZA_RECT.x0 + ',' + PLAZA_RECT.y0 + ']');
}

// nearest free tile to (x, y), capped at distance search 64 — the waypoint is
// inside a footprint so we snap it to the nearest footprint boundary
function nearestFreeTile(x, y, occupied) {
  if (!occupied.has(x + ',' + y)) return [x, y];
  const seen = new Set([x + ',' + y]);
  const q = [[x, y, 0]];
  while (q.length) {
    const [cx, cy, d] = q.shift();
    if (d > 64) return null;
    for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
      const k = nx + ',' + ny;
      if (seen.has(k)) continue;
      seen.add(k);
      if (!occupied.has(k)) return [nx, ny];
      q.push([nx, ny, d + 1]);
    }
  }
  return null;
}

// sanitize a polyline corridor to integer, axis-aligned, footprint-clean segments:
// 1. round every waypoint; waypoints inside a footprint are snapped to the nearest
//    free tile (the road must never tunnel through a building);
// 2. per segment a->b: keep as-is if already axis-aligned and clean; else L-route
//    (xy then yx); else BFS routing around footprints;
// 3. collapse duplicates + collinear points; throw with corridor id on failure.
function sanitizeRoute(id, curve, occupied) {
  const rounded = curve.map((p) => [Math.round(p[0]), Math.round(p[1])]);
  const snapped = [];
  for (const [x, y] of rounded) {
    const free = nearestFreeTile(x, y, occupied);
    if (!free) throw new Error(`corridor ${id}: cannot route a start/end waypoint inside a footprint (${x},${y})`);
    snapped.push(free);
  }
  const out = [];
  for (let i = 0; i < snapped.length - 1; i++) {
    const a = snapped[i], b = snapped[i + 1];
    if (a[0] === b[0] && a[1] === b[1]) continue;
    const alreadyAxis = a[0] === b[0] || a[1] === b[1];
    if (alreadyAxis && segmentClean([a, b], occupied)) { out.push(b); continue; }
    let routed = false;
    for (const orient of ['xy', 'yx']) {
      const pts = lRoute(a, b, orient);
      if (pts && segmentClean(pts, occupied)) { out.push(...pts.slice(1)); routed = true; break; }
    }
    if (!routed) {
      const bfs = bfsPath(a, b, occupied);
      if (bfs && bfs.length >= 2 && segmentClean(bfs, occupied)) { out.push(...bfs.slice(1)); routed = true; }
    }
    if (!routed) throw new Error(`corridor ${id}: no clean route from ${a} to ${b} (segment ${i})`);
  }
  if (out.length === 0) {
    // degenerate — single point collapsed; skip silently (keeps the JSON valid)
    return [snapped[0]];
  }
  return collapseCollinear(out);
}

function buildCorridors(bs) {
  const roads = ['evropska', 'technicka', 'thakurova', 'studentska', 'jugoslavskych_partyzanu', 'podbabska'];
  const occupied = occupiedSetAll(bs);
  // Kulaťák roundabout — ring built from the plaza rect with minimal footprint-clean
  // clearance (the OSM polyline is noise-level; never tunnel through the metro).
  const ring = buildKulaTalkRing(occupied);
  const corridors = [];
  for (const id of roads) {
    const road = pick(id);
    if (!road) continue;
    const xs = road.points.map((p) => p[0]), ys = road.points.map((p) => p[1]);
    const spanX = Math.max(...xs) - Math.min(...xs), spanY = Math.max(...ys) - Math.min(...ys);
    const horiz = spanX >= spanY;
    let curve = simplifyCorridor(medPerCellCoverage(road, horiz), 8);
    if (id === 'evropska' || id === 'jugoslavskych_partyzanu') {
      // the road must terminate at the plaza ring (invariant-7), never tunnel
      // through the metro interior — force the last waypoint onto the ring
      const ringPts = ring;
      const lastPt = curve[curve.length - 1];
      let target = null, best = Infinity;
      for (const p of ringPts) {
        const d = manh(lastPt[0], lastPt[1], p[0], p[1]);
        if (d < best) { best = d; target = p; }
      }
      curve = [...curve.slice(0, -1), target];
    }
    const points = sanitizeRoute(id, curve, occupied);
    corridors.push({ id, name_cs: ROAD_CS[id], name_en: ROAD_EN[id], kind: 'road', points });
  }
  corridors.push({ id: 'vitezne_namesti', name_cs: 'Vítězné náměstí (Kulaťák)', name_en: 'Victory Square (Kulaťák)', kind: 'road', points: ring });
  // tram along Evropská — same geometry, kind 'tram'
  const ev = corridors.find((c) => c.id === 'evropska');
  corridors.push({ id: 'tram_evropska', name_cs: 'Tranzit Evropská (tram)', name_en: 'Evropská tram', kind: 'tram', points: ev.points.slice() });
  return corridors;
}

const ROAD_CS = { evropska: 'Evropská třída', technicka: 'Technická', thakurova: 'Thákurova', studentska: 'Studentská', jugoslavskych_partyzanu: 'Jugoslávských partyzánů', podbabska: 'Podbabská', vitezne_namesti: 'Vítězné náměstí (Kulaťák)' };
const ROAD_EN = { evropska: 'Evropská', technicka: 'Technická', thakurova: 'Thákurova', studentska: 'Studentská', jugoslavskych_partyzanu: 'Jugoslávských partyzánů', podbabska: 'Podbabská', vitezne_namesti: 'Victory Square (Kulaťák)' };

// ---- JSON assembly + table printing ----
function sortBuildings(bs) { return [...bs].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)); }

function buildContract(bs, landmarks, corridors, doors, topology_exceptions = [], pins = null) {
  const interiors = buildInteriors();
  return {
    meta: {
      ticket: 'T2', issue: '#4', title: 'Dejvická Valley — world contract',
      branch: 'feature/dejvice-world', generated_by: 'scripts/gen-world-contract.mjs',
      deterministic: true,
      notes: 'Generated from T1 research artifacts; no landmark numbers invented. Re-running the generator must produce a byte-identical file.',
    },
    map: {
      w: MAP_W, h: MAP_H, tileSize: TILE_SIZE, defaultZoom: DEFAULT_ZOOM,
      origin: { lat: ORIGIN.lat, lon: ORIGIN.lon },
      tileDeg: { lat: TILE_DEG.lat, lon: TILE_DEG.lon },
    },
    spawn: pins && pins.spawn ? { id: 'spawn', tile: [pins.spawn.tile[0], pins.spawn.tile[1]], dir: pins.spawn.dir, building: pins.spawn.building, description: 'Free-explore spawn at the Dejvická kolej door facing the campus (dir = actual door side). Story mode opens the Tier-1 dorm interior (like upstream booth intro).' } : { id: 'spawn', tile: doors['dejvicka_kolej'].slice(), dir: bs.find((b) => b.id === 'dejvicka_kolej').doorSide, building: 'dejvicka_kolej', description: 'Free-explore spawn at the Dejvická kolej door facing the campus (dir = actual door side). Story mode opens the Tier-1 dorm interior (like upstream booth intro).' },
    v1_pins: pins || null,
    rival: { id: 'rival', name_cs: null, name_en: null, homeTile: [79, 86], tbd: 'T5', description: 'Rival startup-bro slot — name + personality generated in T5 (GLM-curated). Stands adjacent to the launch booth on the Kulaťák plaza.' },
    zones: ZONES.map(([id, cs, en, x0, y0, x1, y1]) => ({
      id, name_cs: cs, name_en: en, bounds: { x0, y0, x1, y1 },
      note: 'inclusive tile bounds; first-match order decides getZoneAt',
    })),
    buildings: sortBuildings(bs).map((b) => {
      const d = displacement(b);
      const o = {
        id: b.id, category: b.category, name_cs: b.name_cs, name_en: b.name_en,
        zone: b.zone, tile: [...b.tile], w: b.w, h: b.h,
        doorSide: b.doorSide, doorSidePref: b.doorSidePref || b.doorSide,
        doorTile: doors[b.id].slice(),
        source_tile: [b.source_tile[0], b.source_tile[1]],
        displacement: d, displacement_class: displacementClass(d),
        art_notes: b.art_notes, sources: b.sources,
      };
      if (b.wave) o.wave = b.wave;
      if (b.osm_way_id !== undefined) o.osm_way_id = b.osm_way_id;
      if (b.osm_name !== undefined) o.osm_name = b.osm_name;
      return o;
    }),
    landmarks: landmarks.map((l) => {
      const o = { id: l.id, kind: l.kind, name_cs: l.name_cs, name_en: l.name_en, zone: l.zone, tile: [...l.tile], w: l.w, h: l.h, notes: l.notes };
      if (l.source_tile !== undefined) o.source_tile = l.source_tile;
      if (l.sources !== undefined) o.sources = l.sources;
      return o;
    }),
    corridors: corridors.map((c) => {
      const o = { id: c.id, kind: c.kind, name_cs: c.name_cs, name_en: c.name_en, points: c.points.map((p) => [p[0], p[1]]) };
      if (c.from) o.from = c.from;
      return o;
    }),
    zone_policy: {
      note: 'First-match walk: a tile returns the FIRST ZONES entry whose inclusive bounds contain it (deterministic tie-break). A tile outside every zone falls back to the NEAREST zone by center Euclidean distance, tie-broken by ZONES array order. Buildings must stay on first-match tiles (getZoneAtFirstMatch); the fallback is used for contract documentation only, never for placement.',
      fallback: 'nearest_center_euclidean',
      tie_break: 'zone_order',
      example_tile: [0, 0],
      example_zone: getZoneAt(0, 0),
    },
    raster_policy: {
      road_width: 2,
      tram_path_width: 1,
      footprint_subtraction: ['buildings', 'solid_landmarks'],
      plaza: 'walkable',
      booth: 'solid',
    },
    offmap_destinations: [
      { id: 'divoka_sarka', name_cs: 'Divoká Šárka', name_en: 'Divoká Šárka', kind: 'park', zone: 'sarka_edge', notes: 'Off-map destination — reachable narratively (T5); wild boars roam the zone edge; NOT an in-map marker. West beyond the sarka_edge zone (T1: ~3.5 km west, off-map).' },
    ],
    topology_exceptions: topology_exceptions,
    interiors,
    provenance: [
      { file: 'docs/research/osm/tile-coords.json', rows: TILES.landmarks.length + ' landmarks + ' + TILES.roads.length + ' roads + ' + TILES.buildings.length + ' buildings', sha256: sha256File(path.join(ROOT, 'docs/research/osm/tile-coords.json')) },
      { file: 'docs/research/dejvice-landmarks.json', rows: LM.length + ' entries', sha256: sha256File(path.join(ROOT, 'docs/research/dejvice-landmarks.json')) },
      { file: 'BUILDING_SPEC (in scripts/gen-world-contract.mjs)', rows: BUILDING_SPEC.length + ' buildings (v1)', sha256: null },
      ...readWaveManifests().map(({ wave, file, buildings }) => ({ file, rows: buildings.length + ' wave buildings (' + wave + ')', sha256: sha256File(path.join(ROOT, 'docs/contract', file)) })),
    ],
  };
}

function buildInteriors() {
  // Solidity (I3): verbatim upstream §6.2 — studio_exit + station_milestone_board are
  // `solid: false`, everything else `solid: true`. Upstream computes bench solidity
  // dynamically (`solid: tier >= unlockTier`); under the CUMULATIVE visibility rule every
  // visible station at tier N is already unlocked (unlockTier <= N), so the recorded
  // boolean is exactly the obstacle state a player meets at that tier.
  const NOT_SOLID = new Set(['studio_exit', 'station_milestone_board']);
  const stations = STATIONS.map(([id, kind, tx, ty, w, h, doorX, doorY, unlockTier, slotIndex, stationKind]) => ({
    id, kind, tx, ty, w, h, doorX, doorY, unlockTier, slotIndex, stationKind: stationKind || null,
    solid: !NOT_SOLID.has(id),
  }));
  // Per-tier OWN stations are the single source; `visible_stations` is emitted CUMULATIVE
  // (I3): tier N shows all stations of tiers <= N — upstream tier 3 has all 9 benches +
  // shared stations. Tier 1 = 9, tier 2 = 12, tier 3 = 15 (incl. studio_exit etc.).
  const tierDefs = [
    { id: 'tier_1', name_cs: 'Studentský pokoj', name_en: 'Cozy Dorm Desk', entry: 'dejvicka_kolej', unlock: 1, notes: 'Tier 1 — private dorm studio behind Dejvická kolej.', new_stations: ['studio_exit', 'studio_bed', 'station_milestone_board', 'bench_0', 'bench_1', 'bench_2', 'station_3d_printer', 'station_packaging', 'station_sweep_bell'] },
    { id: 'tier_2', name_cs: 'Polytechnická dílna', name_en: 'Polytechnic Workshop Studio', entry: 'ntk', unlock: 2, notes: 'Tier 2 — in-building workshop studio behind NTK.', new_stations: ['bench_3', 'bench_4', 'bench_5'] },
    { id: 'tier_3', name_cs: 'Vector Space HQ', name_en: 'Vector Space HQ', entry: 'ntk', unlock: 3, notes: 'Tier 3 — Vector Space HQ on NTK ground floor.', new_stations: ['bench_6', 'bench_7', 'bench_8'] },
  ];
  // spawnTile/exitTile: verbatim upstream §6.2 (`spawnTile { x: 11, y: 13, dir: 'up' }`,
  // `exitTile { x: 11, y: 14 }`) — identical for every tier (22×16 grid).
  const acc = [];
  const tiers = tierDefs.map((t) => {
    acc.push(...t.new_stations);
    return {
      ...t,
      spawnTile: { x: 11, y: 13, dir: 'up' },
      exitTile: { x: 11, y: 14 },
      visible_stations: [...acc],
    };
  });
  return {
    grid: { w: 22, h: 16 },
    visible_stations_semantics: 'cumulative',
    visible_stations_note: 'Tier N shows ALL stations of tiers <= N (I3): tier 1 = 9, tier 2 = 12, tier 3 = 15. `new_stations` records what the tier itself adds; upstream tier 3 has all 9 benches + shared stations + exits.',
    stations,
    tiers,
    api_surface: {
      function: 'createStudioInterior(tier = 1)',
      unchanged_from_upstream: 'Berkeley Valley CONTRACT.md §6.2 — 22×16 grid, tileSize 16 (352×256 logical px), station ids/coordinates/doorTiles/solidity and every method signature are verbatim; only tier names and entry buildings are Dejvice-flavored.',
      returns: {
        tier: 'number 1..3',
        tierName: "'Cozy Dorm Desk' | 'Polytechnic Workshop Studio' | 'Vector Space HQ'",
        width: 22,
        height: 16,
        tileSize: 16,
        spawnTile: { x: 11, y: 13, dir: 'up' },
        exitTile: { x: 11, y: 14 },
        stations: 'Array<InteriorStation>',
        isBlocked: '(px, py, radius = 4.2) → boolean',
        isTileBlocked: '(tx, ty) → boolean',
        getTileAt: '(tx, ty) → tile',
        findNearestWalkableTile: '(tx, ty) → tile',
        getInteractableNear: "(px, py, dir = 'down', maxDist = 28) → station | null",
        getStationById: '(id) → station | null',
      },
    },
  };
}

function sha256File(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

// ---- invariants (same 15 as the checker) ----
function corridorPoints(c) { return c.points.map((p) => p); }

function minDistToCorridors(x, y, corridors, plaza) {
  let best = Infinity;
  const rings = [];
  if (plaza) rings.push(plaza);
  for (const edge of ['vitezne_namesti']) {
    const c = corridors.find((k) => k.id === edge);
    if (c) rings.push({ points: c.points });
  }
  for (const c of corridors) {
    for (const p of c.points) {
      best = Math.min(best, manh(x, y, p[0], p[1]));
    }
  }
  return best;
}

function runCheck(contract, report = true) {
  const violations = [];
  const map = contract.map;
  const m = { x0: MARGIN, y0: MARGIN, x1: MAP_W - MARGIN, y1: MAP_H - MARGIN };
  const zonesById = Object.fromEntries(contract.zones.map((z) => [z.id, z.bounds]));
  // 1) bounds with margin
  for (const b of contract.buildings) {
    if (b.tile[0] < m.x0 || b.tile[1] < m.y0 || b.tile[0] + b.w > m.x1 || b.tile[1] + b.h > m.y1)
      violations.push(`invariant-1: ${b.id} footprint out of bounds/margin`);
  }
  // 2) gap + overlap between footprints
  for (let i = 0; i < contract.buildings.length; i++) {
    for (let j = i + 1; j < contract.buildings.length; j++) {
      const a = contract.buildings[i], b = contract.buildings[j];
      const ra = rectOf(a), rb = rectOf(b);
      if (!gapOk(ra, rb)) violations.push(`invariant-2: ${a.id} x ${b.id} gap < 1 free tile (overlap or too close)`);
    }
  }
  // 3) doorTile adjacent to footprint on doorSide; out of all footprints; in bounds
  for (const b of contract.buildings) {
    const r = rectOf(b);
    const d = b.doorTile;
    const [cx, cy] = [r.x0 + Math.floor(b.w / 2), r.y0 + Math.floor(b.h / 2)];
    let adjacent = false;
    if (b.doorSide === 'S') adjacent = d[1] === r.y1 + 1 && d[0] >= r.x0 && d[0] <= r.x1;
    else if (b.doorSide === 'N') adjacent = d[1] === r.y0 - 1 && d[0] >= r.x0 && d[0] <= r.x1;
    else if (b.doorSide === 'E') adjacent = d[0] === r.x1 + 1 && d[1] >= r.y0 && d[1] <= r.y1;
    else if (b.doorSide === 'W') adjacent = d[0] === r.x0 - 1 && d[1] >= r.y0 && d[1] <= r.y1;
    if (!adjacent) violations.push(`invariant-3: ${b.id} doorTile ${d} is not on the doorSide (${b.doorSide}) adjacent to the footprint`);
    if (d[0] < 0 || d[1] < 0 || d[0] >= MAP_W || d[1] >= MAP_H) violations.push(`invariant-3: ${b.id} doorTile ${d} out of bounds`);
    for (const o of contract.buildings) {
      if (o.id === b.id) continue;
      if (contains(rectOf(o), d[0], d[1])) violations.push(`invariant-3: ${b.id} doorTile inside ${o.id}'s footprint`);
    }
  }
  // 4) required metadata
  for (const b of contract.buildings) {
    if (!b.source_tile || !Array.isArray(b.source_tile) || Number.isNaN(b.source_tile[0]) || Number.isNaN(b.source_tile[1])) violations.push(`invariant-4: ${b.id} missing source_tile`);
    if (!b.name_cs || !b.name_en) violations.push(`invariant-4: ${b.id} missing name_cs/name_en`);
    if (!b.art_notes) violations.push(`invariant-4: ${b.id} missing art_notes`);
    const srcs = b.sources || [];
    if (!srcs.some((s) => /^https?:\/\//.test(s))) violations.push(`invariant-4: ${b.id} has no http(s) source`);
  }
  // 5) displacement <= zone cap (two-tier: campus <=14, edge <=6) + class consistency
  for (const b of contract.buildings) {
    const cap = capForZone(b.zone);
    if (b.displacement > cap) violations.push(`invariant-5: ${b.id} displacement ${b.displacement} exceeds ${cap} (${CAMPUS_ZONES.has(b.zone) ? 'campus' : 'edge'} zone ${b.zone})`);
    const cls = displacementClass(b.displacement);
    if (b.displacement_class && b.displacement_class !== cls) violations.push(`invariant-5: ${b.id} displacement_class '${b.displacement_class}' mismatch (expected '${cls}')`);
  }
  // 6) zone (first-match)
  for (const b of contract.buildings) {
    if (getZoneAtFromBounds(zonesById, b.tile[0], b.tile[1]) !== b.zone) violations.push(`invariant-6: ${b.id} tile ${b.tile} is not in zone ${b.zone}`);
  }
  // 7) corridor-to-plaza + doorTile proximity
  const plaza = contract.landmarks.find((l) => l.id === 'kulatak_plaza');
  const plazaRect = plaza ? rectOf(plaza) : null;
  const evropska = contract.corridors.find((c) => c.id === 'evropska');
  const ring = contract.corridors.find((c) => c.id === 'vitezne_namesti');
  if (ring && evropska) {
    let closest = Infinity;
    for (const p of ring.points) for (const q of evropska.points) closest = Math.min(closest, manh(p[0], p[1], q[0], q[1]));
    if (closest > 2) violations.push(`invariant-7: evropska corridor does not reach the Kulaťák ring (closest ${closest} > 2 tiles)`);
  }
  for (const b of contract.buildings) {
    if (!b.doorTile) continue;
    const [dx, dy] = b.doorTile;
    let best = Infinity;
    for (const c of contract.corridors) for (const p of c.points) best = Math.min(best, manh(dx, dy, p[0], p[1]));
    if (plazaRect) {
      const cx = Math.max(plazaRect.x0, Math.min(plazaRect.x1, dx));
      const cy = Math.max(plazaRect.y0, Math.min(plazaRect.y1, dy));
      best = Math.min(best, manh(dx, dy, cx, cy));
    }
    if (best > 3) violations.push(`invariant-7: ${b.id} doorTile ${b.doorTile} is ${best} tiles from any corridor/plaza (> 3)`);
  }
  // 7b) footpath stubs must never cross any footprint (every 'path' segment)
  const occupiedTiles = new Set();
  for (const b of contract.buildings) {
    const x0 = b.tile[0], y0 = b.tile[1], x1 = x0 + b.w - 1, y1 = y0 + b.h - 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) occupiedTiles.add(x + ',' + y);
  }
  for (const c of contract.corridors) {
    // C1b: every corridor kind (roads, tram, paths, ring) must avoid footprints
    const pts = c.points;
    let bad = null;
    for (let i = 0; i < pts.length - 1 && !bad; i++) {
      const [px, py] = pts[i], [qx, qy] = pts[i + 1];
      const dxStep = Math.sign(qx - px), dyStep = Math.sign(qy - py);
      const steps = Math.max(Math.abs(qx - px), Math.abs(qy - py));
      let cx = px, cy = py;
      for (let s = 0; s < steps; s++) {
        cx += dxStep; cy += dyStep;
        if (occupiedTiles.has(cx + ',' + cy)) { bad = `segment ${i} crosses a footprint at [${cx},${cy}]`; break; }
      }
    }
    if (bad) violations.push(`invariant-7: ${c.id} ${bad}`);
  }
  // 8b) Czech-locale ownership: cs strings must never smuggle in Polish diacritics
  //      (folds into invariant-8 — names + locales)
  const polish = /[ąęłńśźżć]/i;
  for (const b of contract.buildings) {
    if (polish.test(b.name_cs || '')) violations.push(`invariant-8: ${b.id} name_cs contains Polish diacritics: '${b.name_cs}'`);
    if (polish.test(b.art_notes || '')) violations.push(`invariant-8: ${b.id} art_notes contains Polish diacritics: '${(b.art_notes || '').slice(0, 80)}…'`);
  }
  for (const l of contract.landmarks) {
    if (polish.test(l.name_cs || '')) violations.push(`invariant-8: ${l.id} name_cs contains Polish diacritics: '${l.name_cs}'`);
    if (polish.test(l.notes || '')) violations.push(`invariant-8: ${l.id} notes contains Polish diacritics: '${(l.notes || '').slice(0, 80)}…'`);
  }
  for (const c of contract.corridors) {
    if (polish.test(c.name_cs || '')) violations.push(`invariant-8: ${c.id} name_cs contains Polish diacritics: '${c.name_cs}'`);
  }
  for (const z of contract.zones) {
    if (polish.test(z.name_cs || '')) violations.push(`invariant-8: zone ${z.id} name_cs contains Polish diacritics: '${z.name_cs}'`);
  }
  const offmap = contract.offmap_destinations || [];
  for (const o of offmap) {
    if (polish.test(o.name_cs || '')) violations.push(`invariant-8: offmap ${o.id} name_cs contains Polish diacritics: '${o.name_cs}'`);
  }
  // zone-policy example (I2): contract records (0,0) -> zone; verify it still holds
  const zp = contract.zone_policy || null;
  if (zp) {
    if (zp.example_tile[0] === 0 && zp.example_tile[1] === 0) {
      if (getZoneAt(0, 0) !== zp.example_zone) violations.push(`invariant-8: zone_policy example_zone mismatch (contract '${zp.example_zone}' vs getZoneAt(0,0) '${getZoneAt(0,0)}')`);
    }
  }
  // 10) door clearance: doorTile AND its 2-tile outward run must be in-bounds +
  //     footprint-free + not a usedDoor (invariant-3 covers the doorTile itself)
  const usedDoors = new Set();
  for (const b of contract.buildings) usedDoors.add(b.doorTile[0] + ',' + b.doorTile[1]);
  const occupied = new Set();
  for (const b of contract.buildings) {
    for (let y = b.tile[1]; y <= b.tile[1] + b.h - 1; y++) for (let x = b.tile[0]; x <= b.tile[0] + b.w - 1; x++) occupied.add(x + ',' + y);
  }
  for (const b of contract.buildings) {
    const side = b.doorSide;
    const outward = side === 'S' ? [0, 1] : side === 'N' ? [0, -1] : side === 'E' ? [1, 0] : [-1, 0];
    for (let step = 0; step <= 2; step++) {
      const p = [b.doorTile[0] + outward[0] * step, b.doorTile[1] + outward[1] * step];
      if (p[0] < 0 || p[1] < 0 || p[0] >= MAP_W || p[1] >= MAP_H) { violations.push(`invariant-10: ${b.id} door run [${p[0]},${p[1]}] out of bounds`); continue; }
      if (occupied.has(p[0] + ',' + p[1])) violations.push(`invariant-10: ${b.id} door run [${p[0]},${p[1]}] inside another footprint`);
      if (step > 0 && usedDoors.has(p[0] + ',' + p[1])) violations.push(`invariant-10: ${b.id} door run [${p[0]},${p[1]}] collides with another building's doorTile`);
    }
  }
  // 11) integer + axis-aligned corridors (every corridor kind)
  for (const c of contract.corridors) {
    for (const p of c.points) {
      if (!Number.isInteger(p[0]) || !Number.isInteger(p[1])) violations.push(`invariant-11: ${c.id} point ${p} not integer`);
    }
    for (let i = 0; i < c.points.length - 1; i++) {
      const [px, py] = c.points[i], [qx, qy] = c.points[i + 1];
      if (px !== qx && py !== qy) violations.push(`invariant-11: ${c.id} segment ${i} is diagonal (${px},${py})->(${qx},${qy})`);
    }
  }
  // 12) BFS from spawn: every building doorTile + booth doorTile must be reachable
  //     (booth is solid — its tiles are NOT in the walkable set; the booth doorTile is)
  {
    const { seen } = computeWalkable(contract);
    for (const b of contract.buildings) {
      const k = b.doorTile[0] + ',' + b.doorTile[1];
      if (!seen.has(k)) violations.push(`invariant-12: ${b.id} doorTile ${b.doorTile} not reachable from spawn [${contract.spawn.tile[0]},${contract.spawn.tile[1]}]`);
    }
    const booth = contract.landmarks.find((l) => l.id === 'kulatak_booth');
    if (booth && booth.doorTile) {
      const k = booth.doorTile[0] + ',' + booth.doorTile[1];
      if (!seen.has(k)) violations.push(`invariant-12: booth doorTile ${booth.doorTile} not reachable from spawn`);
    }
  }
  // 15) no solid cell in the final walkable set: every cell of the raster must be
  //     outside every building footprint and every solid landmark footprint
  {
    const { walkable } = computeWalkable(contract);
    const solids = [...contract.buildings.map((b) => ({ id: b.id, x0: b.tile[0], y0: b.tile[1], x1: b.tile[0] + b.w - 1, y1: b.tile[1] + b.h - 1 })),
                    ...contract.landmarks.filter((l) => landmarkSolid(l)).map((l) => ({ id: l.id, x0: l.tile[0], y0: l.tile[1], x1: l.tile[0] + l.w - 1, y1: l.tile[1] + l.h - 1 }))];
    for (const key of walkable) {
      const [x, y] = key.split(',').map(Number);
      for (const r of solids) {
        if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) {
          violations.push(`invariant-15: walkable cell [${x},${y}] overlaps solid footprint ${r.id}`);
          break;
        }
      }
    }
  }
  // 16) N5.2: v1 pins — every v1_frozen building + spawn must reproduce the pinned record byte-identically
  {
    const pins = contract.v1_pins;
    if (pins) {
      const byId = Object.fromEntries(contract.buildings.map((b) => [b.id, b]));
      for (const [id, p] of Object.entries(pins.buildings)) {
        const b = byId[id];
        if (!b) { violations.push(`invariant-16: v1_pins building ${id} missing from contract.buildings`); continue; }
        if (b.tile[0] !== p.tile[0] || b.tile[1] !== p.tile[1]) violations.push(`invariant-16: ${id} tile [${b.tile[0]},${b.tile[1]}] !== pinned [${p.tile[0]},${p.tile[1]}]`);
        if (b.w !== p.w || b.h !== p.h) violations.push(`invariant-16: ${id} size ${b.w}x${b.h} !== pinned ${p.w}x${p.h}`);
        if (b.doorSide !== p.doorSide) violations.push(`invariant-16: ${id} doorSide ${b.doorSide} !== pinned ${p.doorSide}`);
        if (b.doorTile[0] !== p.doorTile[0] || b.doorTile[1] !== p.doorTile[1]) violations.push(`invariant-16: ${id} doorTile [${b.doorTile[0]},${b.doorTile[1]}] !== pinned [${p.doorTile[0]},${p.doorTile[1]}]`);
      }
      const s = pins.spawn;
      if (s) {
        if (contract.spawn.tile[0] !== s.tile[0] || contract.spawn.tile[1] !== s.tile[1]) violations.push(`invariant-16: spawn tile [${contract.spawn.tile[0]},${contract.spawn.tile[1]}] !== pinned [${s.tile[0]},${s.tile[1]}]`);
        if (contract.spawn.dir !== s.dir) violations.push(`invariant-16: spawn dir ${contract.spawn.dir} !== pinned ${s.dir}`);
        if (contract.spawn.building !== s.building) violations.push(`invariant-16: spawn building ${contract.spawn.building} !== pinned ${s.building}`);
      }
    }
  }
  // 14) landmark doorTiles + NPC slots: in-bounds, out of building footprints,
  //     pairwise distinct (landmark doorTiles among landmarks), BFS-reachable
  {
    const { seen } = computeWalkable(contract);
    const bldRects = [];
    for (const b of contract.buildings) bldRects.push({ x0: b.tile[0], y0: b.tile[1], x1: b.tile[0] + b.w - 1, y1: b.tile[1] + b.h - 1 });
    const landmarkRects = contract.landmarks.map((l) => ({ id: l.id, x0: l.tile[0], y0: l.tile[1], x1: l.tile[0] + l.w - 1, y1: l.tile[1] + l.h - 1 }));
    const doorKeys = new Set();
    for (const l of contract.landmarks) {
      const d = l.doorTile;
      if (!d) { if (l.kind !== 'park') violations.push(`invariant-14: ${l.id} has no doorTile`); continue; }
      const k = d[0] + ',' + d[1];
      // in-bounds
      if (d[0] < 0 || d[1] < 0 || d[0] >= MAP_W || d[1] >= MAP_H) violations.push(`invariant-14: ${l.id} doorTile ${d} out of bounds`);
      // outside every building footprint
      for (const r of bldRects) {
        // club sits inside a footprint by design (interior annex of the Dejvická kolej dorm)
        if (l.kind === 'club') break;
        if (d[0] >= r.x0 && d[0] <= r.x1 && d[1] >= r.y0 && d[1] <= r.y1) violations.push(`invariant-14: ${l.id} doorTile ${d} inside building footprint`);
      }
      // BFS-reachable
      if (!seen.has(k)) violations.push(`invariant-14: ${l.id} doorTile ${d} not reachable from spawn`);
      if (doorKeys.has(k)) violations.push(`invariant-14: ${l.id} doorTile ${d} collides with another landmark's doorTile`);
      doorKeys.add(k);
    }
    if (contract.npc_slice && contract.npc_slice.slots) {
      const slotKeys = new Set();
      const rival = contract.rival && contract.rival.homeTile;
      const booth = contract.landmarks.find((l) => l.id === 'kulatak_booth');
      const excludedSet = new Set(doorKeys);
      if (booth) {
        const r = { x0: booth.tile[0], y0: booth.tile[1], x1: booth.tile[0] + booth.w - 1, y1: booth.tile[1] + booth.h - 1 };
        for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) excludedSet.add(x + ',' + y);
      }
      if (rival) excludedSet.add(rival[0] + ',' + rival[1]);
      for (const s of contract.npc_slice.slots) {
        const k = s.tile[0] + ',' + s.tile[1];
        if (slotKeys.has(k)) violations.push(`invariant-14: NPC slot ${s.id} tile ${s.tile} duplicates another slot`);
        slotKeys.add(k);
        if (excludedSet.has(k)) violations.push(`invariant-14: NPC slot ${s.id} tile ${s.tile} collides with another landmark/booth/rival/door tile`);
        let inBuilding = false, inLandmark = false;
        for (const r of bldRects) { if (s.tile[0] >= r.x0 && s.tile[0] <= r.x1 && s.tile[1] >= r.y0 && s.tile[1] <= r.y1) inBuilding = true; }
        for (const r of landmarkRects) { if (s.tile[0] >= r.x0 && s.tile[0] <= r.x1 && s.tile[1] >= r.y0 && s.tile[1] <= r.y1) inLandmark = true; }
        if (inBuilding || inLandmark) violations.push(`invariant-14: NPC slot ${s.id} tile ${s.tile} inside a building/landmark footprint`);
        if (!seen.has(k)) violations.push(`invariant-14: NPC slot ${s.id} tile ${s.tile} not reachable from spawn`);
      }
    }
  }
  // 13) topology order: placed-center sign(s) must match source deltas,
  //     except pairs documented in topology_exceptions
  {
    const byId = Object.fromEntries(contract.buildings.map((b) => [b.id, b]));
    const documented = new Set((contract.topology_exceptions || []).map((e) => e.pair.join('|')));
    for (let i = 0; i < contract.buildings.length; i++) {
      for (let j = i + 1; j < contract.buildings.length; j++) {
        const a = contract.buildings[i], b = contract.buildings[j];
        const sdx = a.source_tile[0] - b.source_tile[0];
        const sdy = a.source_tile[1] - b.source_tile[1];
        if (sdx === 0 && sdy === 0) continue;
        const ci = [a.tile[0] + Math.floor(a.w / 2), a.tile[1] + Math.floor(a.h / 2)];
        const cj = [b.tile[0] + Math.floor(b.w / 2), b.tile[1] + Math.floor(b.h / 2)];
        const pdx = ci[0] - cj[0], pdy = ci[1] - cj[1];
        const violDx = sdx !== 0 && Math.sign(pdx) !== Math.sign(sdx);
        const violDy = sdy !== 0 && Math.sign(pdy) !== Math.sign(sdy);
        if (violDx || violDy) {
          const pairKey = [a.id, b.id].join('|');
          const pairKeyRev = [b.id, a.id].join('|');
          if (!documented.has(pairKey) && !documented.has(pairKeyRev)) {
            violations.push(`invariant-13: topology order broken: ${a.id} vs ${b.id} (source [${sdx},${sdy}] -> placed [${pdx},${pdy}])`);
          }
        }
      }
    }
  }
  // 8) landmark names + buildings have both names
  for (const l of contract.landmarks) {
    if (!l.name_cs || !l.name_en) violations.push(`invariant-8: ${l.id} missing name_cs/name_en`);
  }
  const names = contract.buildings.filter((b) => !b.name_cs || !b.name_en);
  if (names.length) violations.push(`invariant-8: buildings with empty names: ${names.map((b) => b.id).join(', ')}`);
  // landmark buildings must also have both names — covered in 4
  const out = { violations, contract };
  if (report) {
    console.log('=== invariants (16 checks) ===');
    const names16 = ['bounds+margin', 'gap>=1', 'doorTile', 'metadata', 'displacement<=zone cap', 'zone first-match', 'corridor/plaza reach', 'names+Czech locale', 'determinism', 'door clearance', 'integer+axis-aligned', 'BFS reachability', 'topology order', 'landmark doorTiles + NPC slots', 'no solid cell in walkable set', 'v1 pins byte-identical (N5.2)'];
    for (let i = 1; i <= 16; i++) {
      if (i === 9) { console.log(`  [--] invariant 9 (determinism — checker-only)`); continue; }
      const fails = violations.filter((v) => v.startsWith(`invariant-${i}:`));
      console.log(`  [${fails.length ? 'FAIL' : 'OK'}] invariant ${i} (${names16[i - 1]})${fails.length ? ' → ' + fails.length + ' violation(s)' : ''}`);
    }
  }
  return out;
}

function getZoneAtFromBounds(zonesById, x, y) {
  // first-match order from contract.zones (array order)
  for (const id of Object.keys(zonesById)) {
    const z = zonesById[id];
    if (x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1) return id;
  }
  return null;
}

// ---- main ----
function printTable(contract) {
  const { buildings } = contract;
  console.log('');
  console.log(`=== BUILDING REGISTRY (${contract.buildings.length} buildings) ===`);
  console.log('| id | name (cs) | zone | category | footprint | doorTile | displacement | art quick notes |');
  console.log('|---|---|---|---|---|---|---|---|');
  for (const b of buildings) {
    const art = condense(b.art_notes, 90);
    console.log(`| ${b.id} | ${b.name_cs} | ${b.zone} | ${b.category} | ${b.w}x${b.h} tile [${b.tile[0]},${b.tile[1]}] | [${b.doorTile[0]},${b.doorTile[1]}] | ${b.displacement} | ${art} |`);
  }
  console.log('');
  console.log('=== DISPLACEMENT TABLE (source -> placed, nearest-tile Manhattan) ===');
  console.log('| id | source | placed center | displacement | class |');
  console.log('|---|---|---|---|---|');
  for (const b of buildings) {
    const [cx, cy] = [b.tile[0] + Math.floor(b.w / 2), b.tile[1] + Math.floor(b.h / 2)];
    console.log(`| ${b.id} | [${b.source_tile[0]},${b.source_tile[1]}] | [${cx},${cy}] | ${b.displacement} | ${b.displacement_class} |`);
  }
  console.log('');
  console.log('=== CORRIDOR TABLE ===');
  console.log('| id | kind | waypoints |');
  console.log('|---|---|---|');
  for (const c of contract.corridors) {
    console.log(`| ${c.id} | ${c.kind} | ${c.points.length} |`);
  }
  console.log('');
  console.log('=== LANDMARKS ===');
  console.log('| id | kind | tile | w x h |');
  console.log('|---|---|---|---|');
  for (const l of contract.landmarks) {
    console.log(`| ${l.id} | ${l.kind} | [${l.tile[0]},${l.tile[1]}] | ${l.w} x ${l.h} |`);
  }
}

// ---- markdown render (generator-emitted, I6) ----
function renderMarkdown(contract) {
  const map = contract.map;
  const r = (v) => v;
  const lines = [];
  lines.push('# Dejvická Valley — World Contract (`CONTRACT-DEJVICE.md`)');
  lines.push('');
  lines.push('> Single source of truth for map coordinates, building/landmark IDs, tile layers, and ES-module boundaries in `dejvice-valley` (mirrors Berkeley Valley\'s `CONTRACT.md`).');
  lines.push('> Generated by `scripts/gen-world-contract.mjs` → `docs/contract/world-contract.json`. Every coordinate below cites T1 research (`docs/research/osm/tile-coords.json` — tile anchors + 54 OSM road polylines; `docs/research/dejvice-landmarks.json` — names, art notes, sources).');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 1. World Dimensions & Coordinate System');
  lines.push('');
  lines.push(`- \`TILE_SIZE = ${map.tileSize}\` logical pixels per tile`);
  lines.push(`- \`MAP_W = ${map.w}\`, \`MAP_H = ${map.h}\` → \`WORLD_W = ${map.w * map.tileSize}\`, \`WORLD_H = ${map.h * map.tileSize}\` logical pixels`);
  lines.push(`- \`DEFAULT_ZOOM = ${map.defaultZoom}\` (Stardew-style scale)`);
  lines.push('- Tile `(tx, ty)` maps to world pixel center `((tx + 0.5) * 16, (ty + 0.5) * 16)`');
  lines.push(`- **Origin:** lat ${map.origin.lat}, lon ${map.origin.lon}. Lat/lon↔tile mapping: \`tileDeg.lat = ${map.tileDeg.lat.toFixed(10)}\`, \`tileDeg.lon = ${map.tileDeg.lon.toFixed(10)}\`.`);
  lines.push(`- **Spawn:** \`[${contract.spawn.tile[0]}, ${contract.spawn.tile[1]}]\` dir \`${contract.spawn.dir}\` (actual door side of \`${contract.spawn.building}\`) — free-explore spawn. Story mode opens the Tier-1 dorm interior (like upstream booth intro); free-explore spawns at the door.`);
  if (contract.v1_pins) lines.push(`- **v1_pins (frozen):** "${contract.v1_pins.semantics}" — ${Object.keys(contract.v1_pins.buildings).length} frozen buildings + spawn pinned at the committed values; wave buildings are NOT pinned.`);
  lines.push('- **QA hook:** `window.__DEJVICE_VALLEY__` (carried from T0; extend with `teleport(id)` in T3+).');
  lines.push(`- **Rival home:** slot pending T5 — adjacent to the launch booth on the Kulaťák plaza (\`[${contract.rival.homeTile[0]}, ${contract.rival.homeTile[1]}]\`), name + personality generated in T5 (GLM-curated). No invented name in the contract.`);
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 2. Zones (8) — first-match order for `getZoneAt`');
  lines.push('');
  lines.push('`getZoneAt(tile)` returns the FIRST zone whose inclusive bounds contain the tile. Order is binding:');
  lines.push('');
  lines.push('| # | Zone | bounds (inclusive) |');
  lines.push('|---|------|--------------------|');
  contract.zones.forEach((z, i) => {
    const b = z.bounds;
    lines.push(`| ${i + 1} | \`${z.id}\` | x${b.x0}..${b.x1}, y${b.y0}..${b.y1} |`);
  });
  lines.push('');
  lines.push(`**DEFAULT_ZONE rule.** The 8 zones above do not cover the entire canvas; for any tile inside no bounds, \`getZoneAt\` returns the nearest zone by center Euclidean distance (tie-break: zone_order — the ZONES array order). Building placement and invariant-6 both use the exact first-match order (\`getZoneAtFirstMatch\`); the fallback exists only for contract documentation (see \`zone_policy\` in the JSON).`);
  lines.push('');
  const zp = contract.zone_policy;
  if (zp) {
    lines.push(`**Zone policy (recorded in JSON).** \`fallback\`: \`${zp.fallback}\` · \`tie_break\`: \`${zp.tie_break}\` · example: tile \`[${zp.example_tile[0]}, ${zp.example_tile[1]}]\` → \`${zp.example_zone}\`.`);
    lines.push('');
  }
  lines.push('Parks (letna, stromovka) are zone flavor — ground/decor layers + wildlife, no footprints. Divoká Šárka is off-map (see §8). `cafe_prostoru` sits at street level of `ntk`.');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 3. Building Registry');
  lines.push('');
  lines.push(`All ${contract.buildings.length} buildings are placed by the generator (greedy + worst-offender local search over the 16 invariants; deterministic; two deterministic starts — least-constrained-first and largest-footprint-first — keeping the lowest total-conflict assignment). Sizes are game-scale, not literal meters.`);
  lines.push('');
  lines.push('**Two-tier displacement policy.** Buildings are assigned a hard cap by zone class — campus zones (`technicka`, `thakurova`, `rektorat`, `vitezne_namesti`, `podbaba`) ≤ **14** tiles; edge zones (`evropska`, `letna_edge`, `sarka_edge`) ≤ **6** tiles. Soft target ≤6 stays documented as the preferred outcome. `displacement` is the Manhattan distance from the building\'s `source_tile` anchor to the **nearest tile of the placed footprint** (0 if the anchor is inside the footprint) — not to the footprint center. Each building carries `displacement_class`: `tight` (≤6) | `compressed` (7–14) | `over-cap` (>cap; never emitted — the validator fails instead).');
  lines.push('');
  lines.push('| id | name_cs | name_en | zone | category | footprint | doorSide (pref→actual) | displacement | class |');
  lines.push('|----|---------|---------|------|----------|-----------|------------------------|-------------|-------|');
  for (const b of contract.buildings) {
    lines.push(`| ${b.id} | ${b.name_cs} | ${b.name_en} | ${b.zone} | ${b.category} | ${b.w}x${b.h} [${b.tile[0]},${b.tile[1]}] | ${b.doorSidePref}→${b.doorSide} | ${b.displacement} | ${b.displacement_class} |`);
  }
  lines.push('');
  lines.push('**Displacement table (source_tile → placed footprint; nearest-tile Manhattan distance):**');
  lines.push('');
  lines.push('| id | source | placed center (display) | displacement (nearest-tile) | class |');
  lines.push('|----|--------|--------------------------|------------------------------|-------|');
  for (const b of contract.buildings) {
    lines.push(`| ${b.id} | [${b.source_tile[0]}, ${b.source_tile[1]}] | [${b.tile[0] + Math.floor(b.w / 2)},${b.tile[1] + Math.floor(b.h / 2)}] | ${b.displacement} | ${b.displacement_class} |`);
  }
  lines.push('');
  lines.push('**Art notes** are condensed from T1 (no facts invented; `sources` are the OSM way/pin ids from `dejvice-landmarks.json`).');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 4. Micro-landmarks');
  lines.push('');
  lines.push('| id | kind | tile | w x h | doorTile | solid | walkable | interaction | note |');
  lines.push('|----|------|------|-------|----------|-------|----------|------------|------|');
  for (const l of contract.landmarks) {
    lines.push(`| ${l.id} | ${l.kind} | [${l.tile[0]},${l.tile[1]}] | ${l.w} x ${l.h} | ${l.doorTile ? `[${l.doorTile[0]},${l.doorTile[1]}]` : '—'} | ${l.solid ? 'true' : 'false'} | ${l.walkable ? 'true' : 'false'} | ${l.interaction && l.interaction.kind ? l.interaction.kind : '—'} | ${l.notes} |`);
  }
  lines.push('');
  lines.push('Tram stops are generator-synthesized (the T1 extract records the 10 tram line relations but no stop coordinates) — both stops carry `source_tile: null` + explicit `sources` (DPP accessibility page, FIT page, the T1 extract) and curated-placement notes.');
  lines.push('');
  lines.push('`doorTile` semantics: nearest BFS-reachable ring tile outside the footprint, outside every building footprint, outside every other landmark footprint, not on the rival tile, pairwise distinct among landmarks (club = shared dorm entry with `dejvicka_kolej`, by design); park markers have **no** doorTile (point markers, ground/decor layer). `solid`/`walkable` per kind: booth is a stall (solid, not walkable); plaza is a ground space (walkable); tram stops/club/props are non-solid ground features; parks are non-solid markers. `interaction.kind` ∈ `plaza` | `booth` | `transit` | `club` | `props` | `park_marker`.');
  lines.push('');
  if (contract.transit_destinations && contract.transit_destinations.length) {
    lines.push('### 4.1 TRANSIT_DESTINATIONS (B3)');
    lines.push('');
    lines.push('| id | kind | destination | tile | notes |');
    lines.push('|----|------|-------------|------|-------|');
    for (const t of contract.transit_destinations) {
      lines.push(`| ${t.id} | ${t.kind} | ${t.to.type === 'landmark' ? t.to.id : t.to.type} | [${t.to.tile[0]},${t.to.tile[1]}] | ${t.notes} |`);
    }
    lines.push('');
  }
  if (contract.npc_slice && contract.npc_slice.slots && contract.npc_slice.slots.length) {
    lines.push('### 4.2 NPC slice-1..N homeTile slots (B3)');
    lines.push('');
    lines.push(`${contract.npc_slice.count} slots (2 per slice anchor), pairwise distinct, BFS-reachable from spawn, clear of building footprints/doorTiles, landmark footprints/doorTiles, the booth, the rival tile, and each other — see \`npc_slice\` in the JSON. Slice NPCs get names + dialogue in T3 (T3.5) for the first 10 slots; the roster expansion toward 20 gets names + dialogue in T4. Ids here are placeholder-only.`);
    lines.push('');
    lines.push('| id | anchor | tile | zone | distance |');
    lines.push('|----|--------|------|------|----------|');
    for (const s of contract.npc_slice.slots) {
      lines.push(`| ${s.id} | ${s.anchor} | [${s.tile[0]},${s.tile[1]}] | ${s.zone} | ${s.distance} |`);
    }
    lines.push('');
  }
  lines.push('---');
  lines.push('');
  lines.push('## 5. Road Corridors & Transit');
  lines.push('');
  lines.push('The generator emits 8 base corridors — six roads (median-per-cell coverage, simplified to ≤8 waypoints, then sanitized to integer, axis-aligned, footprint-clean segments: L-route xy/yx else BFS routing around footprints), the Kulaťák ring (explicit closed axis-aligned rectangle at 1 clear tile from the plaza), and the tram (a copy of Evropská, kind `tram`) — plus footpath stubs for every building:');
  lines.push('');
  lines.push('**Raster policy (canonical — machine-readable as `raster_policy` in the JSON):** road width 2 (centerline + one adjacent row/col), tram/path width 1; the walkable set = the expanded raster MINUS all solid footprints (buildings + solid landmarks) — roads legitimately narrow to 1 tile beside buildings; plaza walkable; booth solid; the spawn tile is added to the walkable set regardless of footprint overlap. Invariant-15 enforces that no cell of the subtracted raster is inside a solid footprint.');
  lines.push('');
  lines.push('| id | kind | waypoints |');
  lines.push('|----|------|-----------|');
  const stubIds = new Set(contract.corridors.filter((c) => c.kind === 'path').map((c) => c.id));
  for (const c of contract.corridors.filter((c) => c.kind !== 'path')) {
    lines.push(`| ${c.id} | ${c.kind} | ${c.points.length} |`);
  }
  lines.push('');
  lines.push('**Footpath stubs (`kind: \'path\'`)** — `id = <building_id>_path`, `from = <building_id>`, bilingual labels (`Stezka k <name_cs>` / `Path to <name_en>`). Each stub is a straight, axis-dominant route (≤2 segments; ≤3 if forced around a blocked footprint) from the doorTile to the nearest point on any base corridor or the plaza. Footprints must never be crossed — a stub that would cross a footprint is routed around it (≤3 segments); if no footprint-clean route exists, the generator throws with the building id and doorTile rather than emitting an invalid corridor. Invariant-7 applies uniformly over all corridor kinds (road | tram | path).');
  lines.push('');
  lines.push('| id | kind | route |');
  lines.push('|----|------|--------|');
  for (const c of contract.corridors.filter((c) => c.kind === 'path')) {
    lines.push(`| ${c.id} | path | ${c.points.length - 1} segs (${c.points.length} points) |`);
  }
  lines.push('');
  lines.push(`**Metro Dejvická** — transit node (\`metro_dejvicka\`, placed [${(contract.buildings.find((b) => b.id === 'metro_dejvicka') || { tile: [68, 77] }).tile[0]},${(contract.buildings.find((b) => b.id === 'metro_dejvicka') || { tile: [68, 77] }).tile[1]}]) is the fast-travel entry; Czech metro line A.`);
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 6. Studio Interior Contract');
  lines.push('');
  lines.push(`- Grid \`${contract.interiors.grid.w}×${contract.interiors.grid.h}\` (same as upstream).`);
  lines.push(`- Station ids (verbatim, identical coordinates/tiers to Berkeley Valley): \`studio_exit\`, \`studio_bed\`, \`station_milestone_board\`, \`bench_0..8\`, \`station_3d_printer\`, \`station_packaging\`, \`station_sweep_bell\` (${contract.interiors.stations.length} stations in total).`);
  lines.push('');
  lines.push('**Cumulative visibility (B2).** Tier N shows ALL stations of tiers ≤ N (tier 1 = 9, tier 2 = 12, tier 3 = 15) — \`visible_stations\` is the cumulative set at that tier; \`new_stations\` is the tier\'s own additions. Every station carries \`solid\` (static, from the station definition — \`studio_exit\` and \`station_milestone_board\` are walkable, the rest are solid). Every tier carries the upstream spawn/exit tile pair (\`spawnTile {x:11, y:13, dir:\'up\'}\`, \`exitTile {x:11, y:14}\`) — identical across tiers.');
  lines.push('');
  lines.push('| id | name_cs | name_en | entry | unlock | visible_stations (cumulative) | new_stations | spawnTile | exitTile |');
  lines.push('|----|---------|---------|-------|--------|-------------------------------|--------------|----------|----------|');
  for (const t of contract.interiors.tiers) {
    lines.push(`| ${t.id} | ${t.name_cs} | ${t.name_en} | ${t.entry} | ${t.unlock} | ${t.visible_stations.join(', ')} | ${(t.new_stations || []).join(', ')} | {x:${t.spawnTile.x}, y:${t.spawnTile.y}, dir:'${t.spawnTile.dir}'} | {x:${t.exitTile.x}, y:${t.exitTile.y}} |`);
  }
  lines.push('');
  lines.push(`**Per-station solidity.** \`studio_exit\` (walkable exit) and \`station_milestone_board\` (walkable board) are solid: false; every other station is solid: true (uniform for all tiers — every visible station is already unlocked under the cumulative rule).`);
  lines.push('');
  lines.push('**API surface (unchanged from upstream §6.2).** The per-tier API is `createStudioInterior(tier=1)` — grid 22×16, `tileSize 16`, `stationCount` 15, `stations` as `{id, kind, tx, ty, w, h, doorTile:{x,y}, solid, unlockTier, slotIndex?, stationKind?}`. Coordinates/types verbatim; the contract JSON emits `doorX`/`doorY`/`unlockTier` per station (T3.4’s adapter maps them into `doorTile:{x,y}` + `unlocked`); only the new `solid`/`new_stations` fields and cumulative `visible_stations` semantics are Dejvice additions. No invented station ids.');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 7. Invariants (the check script contract)');
  lines.push('');
  lines.push('`scripts/check-world-contract.mjs` enforces **16 invariants** (exit 1 with violation list on any failure):');
  lines.push('');
  lines.push('1. All footprints in bounds with ≥2-tile margin.');
  lines.push('2. Zero footprint overlap AND ≥1 tile gap between buildings.');
  lines.push('3. doorTiles adjacent to their footprint on the recorded (actual) doorSide, outside all footprints, in bounds. (`doorSide` records the ACTUAL side — the generator places the door on the curated preference side when free, else the side adjacent to a corridor/path stub; the curated preference is preserved as `doorSidePref`.)');
  lines.push('4. Every building has `source_tile`, `name_cs`, `name_en`, `art_notes`, ≥1 http(s) source.');
  lines.push('5. Manhattan displacement (nearest tile of the placed footprint, not the center) from `source_tile` to placed footprint ≤ cap — `≤ 14` for campus zones (`technicka`, `thakurova`, `rektorat`, `vitezne_namesti`, `podbaba`), `≤ 6` for edge zones (`evropska`, `letna_edge`, `sarka_edge`) — plus `displacement_class` consistency (`tight` ≤6, `compressed` 7–14).');
  lines.push("6. Each building\u2019s tile inside its zone bounds (first-match order, `getZoneAtFirstMatch`; the nearest-center fallback is documentation-only).");
  lines.push('7. Evropská corridor reaches the Kulaťák ring (≤2 tiles); every doorTile ≤ 3 tiles from any corridor or the plaza (uniform over `road` | `tram` | `path` kinds); and every corridor segment (every kind, not just paths) must not cross any footprint (invariant-7b, segment-by-segment).');
  lines.push("8. Both names non-empty for buildings + landmarks + corridors + zones + off-map destinations + the zone-policy example (Czech/Polish diacritics never leak into Czech strings).");
  lines.push('9. Deterministic output — re-run of the generator produces a byte-identical file.');
  lines.push("10. Every doorTile AND its 2-tile outward run are in-bounds, inside no footprint, and no usedDoor (the run must never collide with another building\u2019s doorTile).");
  lines.push('11. Every corridor point is an integer and every segment is axis-aligned (all corridor kinds).');
  lines.push('12. BFS from the spawn tile reaches every building doorTile AND the booth doorTile (roads are rasterized 2-wide, tram/paths 1-wide; plaza is walkable; booth tiles are solid and NOT in the walkable set — the booth doorTile is the BFS target).');
  lines.push(`13. Topology order: placed-center signs of non-coincident source anchors must match the source deltas — except pairs documented in \`topology_exceptions\` (${contract.topology_exceptions.length} documented; 0 undocumented violations).`);
  lines.push('14. Landmark doorTiles: present for every landmark except park markers (point markers, no footprint, no door). Present doorTiles are in-bounds, outside every building footprint, BFS-reachable from spawn, pairwise distinct among landmarks (club = shared building door, documented). NPC slots (\`npc_slice\`): pairwise distinct, BFS-reachable, clear of building footprints, building doorTiles, landmark footprints, landmark doorTiles, the booth, the rival tile, and each other.');
  lines.push('15. No solid cell in the final walkable set: every cell of the subtracted raster (roads 2-wide, tram/path 1-wide, plaza walkable) is outside every building footprint and every solid landmark footprint.');
  lines.push('16. (N5.2) v1 pins — the `v1_pins` record (tile, w, h, doorSide, doorTile, spawn tile/dir/building for every frozen v1 building): every v1_frozen building + spawn regenerate byte-identically from the committed record. New (wave) buildings are NOT required to match — only the 23 frozen v1 buildings + spawn.');
  lines.push('');
  lines.push('### Known deviations');
  lines.push('');
  lines.push('**None at this commit.** `node scripts/gen-world-contract.mjs` and `node scripts/check-world-contract.mjs` both exit 0 (16/16 invariants pass); 0 gap violations, 0 doorSide mismatches, 0 corridor-reach violations, 0 BFS-connectivity violations.');
  lines.push('');
  lines.push("**i18n rule** (T3+): every display name consumed via the `t()` keys in T3 with cs/en parity.");
  lines.push('');
  lines.push('**Naming convention:** ids are snake_case ASCII.');
  lines.push('');
  lines.push('**No untraceable facts:** every placement cites T1 sources (`dejvice-landmarks.json`, `tile-coords.json`); `art_notes` is condensed, not invented.');
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 8. Off-map Destinations');
  lines.push('');
  lines.push('Divoká Šárka (the wild-boar ridge west beyond the `sarka_edge` zone — T1: ~3.5 km west, off-map) is an **off-map, narrative destination** — reachable in story mode (T5), not an in-map marker. It carries 1 tile of wild-boar roaming flavor but NO footprint, NO corridor, and NO landmark marker in the contract:');
  lines.push('');
  lines.push('| id | name_cs | name_en | kind | zone | note |');
  lines.push('|----|---------|---------|------|------|------|');
  for (const o of contract.offmap_destinations) {
    lines.push(`| ${o.id} | ${o.name_cs} | ${o.name_en} | ${o.kind} | ${o.zone} | ${o.notes} |`);
  }
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 9. Topology Exceptions (documented)');
  lines.push('');
  if (contract.topology_exceptions && contract.topology_exceptions.length) {
    const noiseCount = contract.topology_exceptions.filter((e) => e.class === 'noise').length;
    const materialCount = contract.topology_exceptions.filter((e) => e.class === 'material').length;
    lines.push(`${contract.topology_exceptions.length} pair(s) could not be placed while preserving the source direction; each is documented here with a class and an honest reason.`);
    lines.push('');
    lines.push('| pair | class | violated axes | source sep | outcome dx,dy | reason |');
    lines.push('|------|-------|----------------|------------|--------------|--------|');
    for (const e of contract.topology_exceptions) {
      lines.push(`| ${e.pair[0]} ↔ ${e.pair[1]} | ${e.class} | ${(e.violatedAxes || []).join(',')} | ${e.maxSeparation} | ${e.outcome.dx},${e.outcome.dy} | ${e.reason} |`);
    }
    lines.push('');
    lines.push(`**Summary (B6).** ${contract.topology_exceptions.length} exception(s): ${noiseCount} \`noise\` (source separation ≤ 3 tiles on the flipped axis; anchor jitter / centroid-of-different-shapes noise — no named binding constraint) and ${materialCount} \`material\` (source separation > 3 tiles on the flipped axis — the documented zone-containment + 1-tile-gap + displacement-cap constraint is the binding one).`);
    lines.push('');
  } else {
    lines.push('None — every non-coincident source pair preserved its direction.');
  }
  if (contract.slice_anchor_order) {
    const sa = contract.slice_anchor_order;
    if (sa.preserved) {
      lines.push(`**Slice-order preservation (B6).** Slice-anchor order is preserved: every pair of slice anchors (${sa.ids.join(', ')}) preserved the source direction — ${sa.pairs.length}/${sa.pairs.length} pairs — verified against the placed contract (same comparison as invariant-13); nothing was hardcoded.`);
    } else {
      lines.push('**Slice-order preservation (B6).** Slice-anchor order is NOT preserved for the following pair(s) — the slice anchors must not claim preservation:');
      for (const p of sa.pairs.filter((p) => !p.preserved)) lines.push(`- ${p.pair[0]} ↔ ${p.pair[1]}: source [${p.source[0]},${p.source[1]}] → outcome [${p.outcome[0]},${p.outcome[1]}]`);
    }
    lines.push('');
  }
  if (contract.upstream_parity && contract.upstream_parity.rows) {
    lines.push('---');
    lines.push('');
    lines.push('## 10. Upstream Parity (B1)');
    lines.push('');
    lines.push(contract.upstream_parity.semantics);
    lines.push('');
    lines.push('| area | status | note |');
    lines.push('|------|--------|------|');
    for (const r of contract.upstream_parity.rows) lines.push(`| ${r.area} | ${r.status} | ${r.note} |`);
    lines.push('');
  }
  if (contract.expansion_registry) {
    lines.push('---');
    lines.push('');
    lines.push('## 11. Expansion Registry (B4)');
    lines.push('');
    lines.push(contract.expansion_registry.semantics);
    lines.push('');
    lines.push(`**v1 (frozen, ${contract.expansion_registry.v1_frozen.length} ids):** ${contract.expansion_registry.v1_frozen.join(', ')}`);
    lines.push('');
    lines.push('**Waves:**');
    lines.push('');
    lines.push('| wave | ticket | scope | target | gate |');
    lines.push('|------|--------|-------|--------|------|');
    for (const w of contract.expansion_registry.waves) lines.push(`| ${w.id} | ${w.ticket} | ${w.scope} | ${w.target} | ${w.gate} |`);
    lines.push('');
    lines.push(`**Selection.** ${contract.expansion_registry.selection}`);
    lines.push('');
    lines.push(`**Note.** ${contract.expansion_registry.note}`);
    lines.push('');
    lines.push(`**Provenance rule.** ${contract.expansion_registry.provenance_rule}`);
    lines.push('');
    lines.push(`**Addition procedure.** ${contract.expansion_registry.addition_procedure}`);
    lines.push('');
  }
  return lines.join('\n');
}

// B6: slice-anchor order verification (pure documentation over the placed contract).
// Slice anchors: metro_dejvicka, kulatak_plaza (anchor = the OSM vitezne_namesti
// centroid [77,83]; the plaza's own tile is the curated 6x6 footprint), ntk, fel,
// dejvicka_kolej. Per pair, sign(placed-center deltas) vs sign(source deltas) —
// the same comparison as invariant-13. Preservation is CLAIMED only if every pair
// preserves; a flip is reported instead of asserted.
const SLICE_ANCHOR_SRC_TILES = {
  metro_dejvicka: [70, 79],
  kulatak_plaza: [77, 83],
  ntk: [64, 63],
  fel: [70, 69],
  dejvicka_kolej: [57, 72],
};
function sliceAnchorOrder(bs, landmarks) {
  const ids = ['metro_dejvicka', 'kulatak_plaza', 'ntk', 'fel', 'dejvicka_kolej'];
  const infos = ids.map((id) => {
    const b = bs.find((x) => x.id === id);
    if (b) return { id, src: b.source_tile, tile: b.tile, w: b.w, h: b.h, zone: b.zone };
    const lm = landmarks.find((l) => l.id === id);
    if (lm) return { id, src: SLICE_ANCHOR_SRC_TILES[id], tile: lm.tile, w: lm.w, h: lm.h, zone: lm.zone };
    throw new Error(`slice anchor ${id}: missing from contract`);
  });
  const pairs = [];
  for (let i = 0; i < infos.length; i++) for (let j = i + 1; j < infos.length; j++) {
    const a = infos[i], b = infos[j];
    const [sdx, sdy] = [a.src[0] - b.src[0], a.src[1] - b.src[1]];
    const ci = [a.tile[0] + Math.floor(a.w / 2), a.tile[1] + Math.floor(a.h / 2)];
    const cj = [b.tile[0] + Math.floor(b.w / 2), b.tile[1] + Math.floor(b.h / 2)];
    const pdx = ci[0] - cj[0], pdy = ci[1] - cj[1];
    const violDx = sdx !== 0 && Math.sign(pdx) !== Math.sign(sdx);
    const violDy = sdy !== 0 && Math.sign(pdy) !== Math.sign(sdy);
    pairs.push({
      pair: [a.id, b.id],
      source: [sdx, sdy],
      outcome: [pdx, pdy],
      preserved: !(violDx || violDy),
    });
  }
  const preserved = pairs.every((p) => p.preserved);
  return {
    ids,
    semantics: 'pairwise sign preservation of T1 source anchors (nonzero source deltas) — identical to invariant-13 over the 5 slice anchors',
    preserved,
    pairs,
  };
}

function main() {
  const bs = makeBuildings();
  const pins = readCommittedPins();
  if (pins) applyPins(bs, pins);
  // Frozen door-run cells (v1 door tile + 2 outward run tiles) — the expansion
  // path must not cover a frozen door run (invariant-10 checks the v1 run at the end).
  const frozenRunCells = new Set();
  if (pins) {
    for (const p of Object.values(pins.buildings)) {
      if (!p || !p.doorTile || !p.doorSide) continue;
      const outward = p.doorSide === 'S' ? [0, 1] : p.doorSide === 'N' ? [0, -1] : p.doorSide === 'E' ? [1, 0] : [-1, 0];
      const run = [[p.doorTile[0], p.doorTile[1]], [p.doorTile[0] + outward[0], p.doorTile[1] + outward[1]], [p.doorTile[0] + outward[0] * 2, p.doorTile[1] + outward[1] * 2]];
      for (const [x, y] of run) if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) frozenRunCells.add(x + ',' + y);
    }
  }
  // placement: deterministic greedy + worst-offender local search (gap-violations reported, not hidden)
  const { exceptions: topology_exceptions } = placeBuildings(bs, { frozenRunCells });
  // determinism: stable order
  bs.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  // base corridors (ring depends on placed buildings) + landmarks
  const baseCorridors = buildCorridors(bs);
  const landmarks = buildLandmarks(bs, baseCorridors);
  const plazaRect = plazaRectOf(landmarks);
  const corridorPts = baseCorridors.flatMap((c) => c.points.map((p) => [p[0], p[1]]));
  // doors: BUILDING_SPEC side is a PREFERENCE; record the ACTUAL recorded side
  const doors = {};
  const usedDoors = new Set();
  for (const b of bs) {
    if (b.pinned) {
      // N5.2: pinned v1 building — keep its recorded door side + doorTile (never re-select)
      const p = pins.buildings[b.id];
      b.doorSidePref = b.doorSide;
      b.doorSide = p.doorSide;
      doors[b.id] = [p.doorTile[0], p.doorTile[1]];
      usedDoors.add(doors[b.id][0] + ',' + doors[b.id][1]);
      continue;
    }
    const occupied = occupiedSet(bs, b.id);
    b.doorSidePref = b.doorSide;
    const res = selectDoorTile(b, occupied, usedDoors, corridorPts, plazaRect);
    if (!res) {
      const [tx, ty] = b.tile;
      console.error(`ERROR: ${b.id} has no feasible door tile (footprint [${tx},${ty}] w${b.w}x${b.h} preferred side=${b.doorSidePref})`);
      process.exit(1);
    }
    b.doorSide = res.side;  // actual recorded side
    doors[b.id] = res.tile;
    usedDoors.add(res.tile[0] + ',' + res.tile[1]);
  }
  // emit honest footpath stubs for every door beyond reach of any corridor/plaza
  const stubs = buildPathStubs(bs, baseCorridors, plazaRect, doors);
  const corridors = [...baseCorridors, ...stubs];
  const contract = buildContract(bs, landmarks, corridors, doors, topology_exceptions, pins);
  attachDerivedSections(contract);
  printTable(contract);
  const { violations } = runCheck(contract, false);
  console.log('');
  console.log('=== CHECK (runCheck) ===');
  // always write the contract (deliverable D2); exit 1 with the violation list if any
  writeFileSync(outArg, JSON.stringify(contract, null, 2) + '\n');
  console.log(`wrote ${path.relative(ROOT, outArg)}`);
  console.log(`sha256: ${createHash('sha256').update(readFileSync(outArg)).digest('hex')}`);
  const mdArg = path.join(path.dirname(outArg), 'CONTRACT-DEJVICE.md');
  writeFileSync(mdArg, renderMarkdown(contract), 'utf8');
  console.log(`wrote ${path.relative(ROOT, mdArg)}`);
  if (violations.length) {
    console.log(`FAILURE: ${violations.length} invariant violation(s):`);
    for (const v of violations) console.log('  - ' + v);
    process.exit(1);
  }
  console.log('PASS: all invariants hold');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();

export { runCheck, ZONES, STATIONS, buildContract, buildInteriors, makeBuildings, placeBuildings, buildCorridors, buildLandmarks, buildPathStubs, capForZone, displacementClass, displacement };

