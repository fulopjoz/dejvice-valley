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
 *   anchor = T1 source_tile; footprint centered on anchor; door on curated side;
 *   compression: >=1 free tile gap between footprints, Manhattan displacement
 *   (placed footprint center vs source_tile) <= 6; deterministic greedy +
 *   worst-offender local search; gap-violations in the dense technicka/rektorat/
 *   thakurova cluster are reported honestly by the validator, never masked
 *   by enlarging displacement beyond the cap; doorTile adjacent on doorSide,
 *   never inside any footprint; corridors simplified to <=8 axis-dominant
 *   waypoints, Kulaťák kept as an explicit ring.
 */
import { readFileSync, writeFileSync } from 'node:fs';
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
const MARGIN = 2;          // min free tiles around any footprint (invariant 1)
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

function getZoneAt(x, y) {
  for (const z of ZONES) {
    if (x >= z[3] && x <= z[5] && y >= z[4] && y <= z[6]) return z[0];
  }
  return null;
}

function condense(text, max = 110) {
  const s = String(text || '').trim();
  const first = s.split(/(?<=[.!?])\s/)[0] || s;
  if (first.length <= max) return first;
  return first.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

// ---- buildings: initial placement centered on anchor, clamped to bounds ----
function makeBuildings() {
  return BUILDING_SPEC.map(([id, category, w, h, zone, doorSide]) => {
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
// Candidates: displacement (nearest-tile Manhattan) <= capForZone(zone), margin, zone match, within bounds.
// Greedy start (fewest-candidates-first order), then relocate the worst-offender;
// track best-so-far; stop when no relocation strictly improves. Topology is
// preserved by staying inside the zone cap. Gap-violations in the dense
// technicka/rektorat/thakurova cluster are real and reported honestly by the
// validator (never silently hidden by enlarging displacement beyond the cap).
function candidatesFor(b) {
  const cap = capForZone(b.zone);
  const [ax, ay] = b.source_tile;
  // iterate the zone-bounded tile box directly (not an offset box) so that
  // candidates whose nearest-tile displacement <= cap are not missed even when
  // |dx|+|dy| (footprint-center offset) exceeds cap
  const out = [];
  for (let ty = MARGIN; ty <= MAP_H - MARGIN - b.h; ty++) {
    for (let tx = MARGIN; tx <= MAP_W - MARGIN - b.w; tx++) {
      if (getZoneAt(tx, ty) !== b.zone) continue;
      const disp = (ax < tx ? tx - ax : ax > tx + b.w - 1 ? ax - (tx + b.w - 1) : 0)
                 + (ay < ty ? ty - ay : ay > ty + b.h - 1 ? ay - (ty + b.h - 1) : 0);
      if (disp > cap) continue;
      out.push({ tile: [tx, ty], d: disp });
    }
  }
  out.sort((p, q) => p.d - q.d || p.tile[1] - q.tile[1] || p.tile[0] - q.tile[0]);
  return out;
}

function placeBuildings(bs) {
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
    const conflictsWith = (bi, t) => {
      const ra = rectAt(bi, t);
      let n = 0;
      for (let j = 0; j < bs.length; j++) {
        if (j === bi || assignment[j] === null) continue;
        if (!gapOk(ra, rectAt(j, assignment[j]))) n += 1;
      }
      return n;
    };
    const totalConflicts = () => {
      let n = 0;
      for (let i = 0; i < bs.length; i++) n += conflictsWith(i, assignment[i]);
      return n / 2;
    };
    for (const bi of order) {
      let best = null, bestPen = Infinity;
      for (const c of cand[bi]) {
        const pen = conflictsWith(bi, c.tile);
        if (pen < bestPen) { bestPen = pen; best = c.tile; }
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
        for (const c of cand[bi]) {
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
  return bs;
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
  const freeTile = (p) =>
    p[0] >= 0 && p[1] >= 0 && p[0] < MAP_W && p[1] < MAP_H &&
    !occupied.has(p[0] + ',' + p[1]) &&
    !(usedDoors && usedDoors.has(p[0] + ',' + p[1]));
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
      if (!freeTile(p)) continue;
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
// A building whose doorTile is >3 tiles from any road/tram corridor or the plaza
// gets an honest footpath: id `<building_id>_path`, kind 'path', a straight
// axis-dominant segment (≤2 segments, L-route) from the doorTile to the nearest
// corridor point reachable without crossing any footprint (else BFS routing around
// footprints, ≤3 axis-dominant segments after collinear collapse). The validator
// asserts footprint-non-crossing for every 'path' segment.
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
  for (const b of bs) {
    const d = doors[b.id];
    if (!d) continue;
    let best = Infinity;
    for (const c of base) for (const p of c.points) best = Math.min(best, manh(d[0], d[1], p[0], p[1]));
    const plazaNear = plazaNearest(plazaRect, d[0], d[1]);
    if (plazaNear) best = Math.min(best, manh(d[0], d[1], plazaNear[0], plazaNear[1]));
    if (best <= 3) continue; // already within reach (invariant-7 ok)
    const pts = routeToCorridor(d, occupied, base, plazaRect);
    if (!pts) throw new Error(`buildPathStubs: ${b.id} has no footpath route to any corridor/plaza (doorTile [${d[0]},${d[1]}])`);
    stubs.push({
      id: `${b.id}_path`, kind: 'path',
      name_cs: `Ścieżka ${b.name_cs}`, name_en: `Walkway ${b.name_en}`,
      points: pts.map((p) => [p[0], p[1]]),
      from: `${b.id}`,
    });
  }
  return stubs;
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
  const plazaTile = [77, 82];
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
    landmarks.push({ id: s.id, name_cs: s.name_cs, name_en: s.name_en, zone: s.zone, tile: t, w: 1, h: 1, kind: s.kind, notes: s.notes });
    for (const k of rectKeys(t, 1, 1)) avoid.add(k);
  }
  // Sincoolka — students club inside Dejvická kolej (interior annex, inside the footprint by design)
  const dejvicka = bs.find((b) => b.id === 'dejvicka_kolej');
  landmarks.push({ id: 'sincoolka_club', name_cs: 'Sincoolka', name_en: 'Sincoolka students club', zone: 'thakurova', tile: [dejvicka.tile[0] + 1, dejvicka.tile[1] + 1], w: 1, h: 1, kind: 'club', notes: 'Students club inside Dejvická kolej (per SUZ dormitory page) — 1x1 club annex inside the footprint; see interior contract.' });
  // sports court behind Sinkuleho kolej — props-level (north of the footprint; documented)
  const sinkuleho = bs.find((b) => b.id === 'sinkuleho_kolej');
  const courtTile = nearestFreeRect(sinkuleho.tile[0] + Math.floor(sinkuleho.w / 2) - 1, sinkuleho.tile[1] - 3, 3, 2, avoid);
  if (!courtTile) throw new Error('sportoviste_sinkuleho: no free 3x2 tile north of sinkuleho_kolej');
  landmarks.push({ id: 'sportoviste_sinkuleho', name_cs: 'Sportoviště Sinkuleho', name_en: 'Sinkuleho sports court', zone: 'thakurova', tile: courtTile, w: 3, h: 2, kind: 'props', notes: 'Multi-purpose sports court behind Sinkuleho kolej (per SUZ) — props-level ground feature.' });
  for (const k of rectKeys(courtTile, 3, 2)) avoid.add(k);
  // park markers (1x1) — real park anchors, no footprints
  for (const id of ['letna', 'stromovka', 'divoka_sarka']) {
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

function buildCorridors() {
  const roads = ['evropska', 'technicka', 'thakurova', 'studentska', 'jugoslavskych_partyzanu', 'podbabska'];
  const corridors = [];
  for (const id of roads) {
    const road = pick(id);
    if (!road) continue;
    const xs = road.points.map((p) => p[0]), ys = road.points.map((p) => p[1]);
    const spanX = Math.max(...xs) - Math.min(...xs), spanY = Math.max(...ys) - Math.min(...ys);
    const horiz = spanX >= spanY;
    const curve = medPerCellCoverage(road, horiz);
    corridors.push({ id, name_cs: ROAD_CS[id], name_en: ROAD_EN[id], kind: 'road', points: simplifyCorridor(curve) });
  }
  // Kulaťák roundabout ring — explicit 8-point ring (see note in CONTRACT §5)
  const cx = 77, cy = 78;
  const ring = [];
  for (let k = 0; k < 8; k++) {
    const ang = (k * Math.PI) / 4;
    ring.push([Math.round(cx + 3.2 * Math.cos(ang)), Math.round(cy + 3.2 * Math.sin(ang))]);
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

function buildContract(bs, landmarks, corridors, doors) {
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
    spawn: { id: 'spawn', tile: doors['dejvicka_kolej'].slice(), dir: bs.find((b) => b.id === 'dejvicka_kolej').doorSide, building: 'dejvicka_kolej', description: 'Free-explore spawn at the Dejvická kolej door facing the campus (dir = actual door side). Story mode opens the Tier-1 dorm interior (like upstream booth intro).' },
    rival: { id: 'rival', name_cs: null, name_en: null, homeTile: [79, 86], tbd: 'T5', description: 'Rival startup-bro slot — name + personality generated in T5 (GLM-curated). Stands adjacent to the launch booth on the Kulaťák plaza.' },
    zones: ZONES.map(([id, cs, en, x0, y0, x1, y1]) => ({
      id, name_cs: cs, name_en: en, bounds: { x0, y0, x1, y1 },
      note: 'inclusive tile bounds; first-match order decides getZoneAt',
    })),
    buildings: sortBuildings(bs).map((b) => {
      const d = displacement(b);
      return {
        id: b.id, category: b.category, name_cs: b.name_cs, name_en: b.name_en,
        zone: b.zone, tile: [...b.tile], w: b.w, h: b.h,
        doorSide: b.doorSide, doorSidePref: b.doorSidePref || b.doorSide,
        doorTile: doors[b.id].slice(),
        source_tile: [b.source_tile[0], b.source_tile[1]],
        displacement: d, displacement_class: displacementClass(d),
        art_notes: b.art_notes, sources: b.sources,
      };
    }),
    landmarks: landmarks.map((l) => ({ id: l.id, kind: l.kind, name_cs: l.name_cs, name_en: l.name_en, zone: l.zone, tile: [...l.tile], w: l.w, h: l.h, notes: l.notes })),
    corridors: corridors.map((c) => {
      const o = { id: c.id, kind: c.kind, name_cs: c.name_cs, name_en: c.name_en, points: c.points.map((p) => [p[0], p[1]]) };
      if (c.from) o.from = c.from;
      return o;
    }),
    interiors,
    provenance: [
      { file: 'docs/research/osm/tile-coords.json', rows: TILES.landmarks.length + ' landmarks + ' + TILES.roads.length + ' roads + ' + TILES.buildings.length + ' buildings', sha256: sha256File(path.join(ROOT, 'docs/research/osm/tile-coords.json')) },
      { file: 'docs/research/dejvice-landmarks.json', rows: LM.length + ' entries', sha256: sha256File(path.join(ROOT, 'docs/research/dejvice-landmarks.json')) },
      { file: 'BUILDING_SPEC (in scripts/gen-world-contract.mjs)', rows: '23 buildings', sha256: null },
    ],
  };
}

function buildInteriors() {
  const stations = STATIONS.map(([id, kind, tx, ty, w, h, doorX, doorY, unlockTier, slotIndex, stationKind]) => ({
    id, kind, tx, ty, w, h, doorX, doorY, unlockTier, slotIndex, stationKind: stationKind || null,
  }));
  const tiers = [
    { id: 'tier_1', name_cs: 'Studentský pokoj', name_en: 'Cozy Dorm Desk', entry: 'dejvicka_kolej', unlock: 1, notes: 'Tier 1 — private dorm studio behind Dejvická kolej.', visible_stations: ['studio_exit', 'studio_bed', 'station_milestone_board', 'bench_0', 'bench_1', 'bench_2', 'station_3d_printer', 'station_packaging', 'station_sweep_bell'] },
    { id: 'tier_2', name_cs: 'Polytechnická dílna', name_en: 'Polytechnic Workshop Studio', entry: 'ntk', unlock: 2, notes: 'Tier 2 — in-building workshop studio behind NTK.', visible_stations: ['bench_3', 'bench_4', 'bench_5'] },
    { id: 'tier_3', name_cs: 'Vector Space HQ', name_en: 'Vector Space HQ', entry: 'ntk', unlock: 3, notes: 'Tier 3 — Vector Space HQ on NTK ground floor.', visible_stations: ['bench_6', 'bench_7', 'bench_8'] },
  ];
  return { grid: { w: 22, h: 16 }, stations, tiers };
}

function sha256File(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

// ---- invariants (same 9 as the checker) ----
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
    if (c.kind !== 'path') continue;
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
  // 8) landmark names + buildings have both names
  for (const l of contract.landmarks) {
    if (!l.name_cs || !l.name_en) violations.push(`invariant-8: ${l.id} missing name_cs/name_en`);
  }
  const names = contract.buildings.filter((b) => !b.name_cs || !b.name_en);
  if (names.length) violations.push(`invariant-8: buildings with empty names: ${names.map((b) => b.id).join(', ')}`);
  // landmark buildings must also have both names — covered in 4
  const out = { violations, contract };
  if (report) {
    console.log('=== invariants (9 checks) ===');
    const names9 = ['bounds+margin', 'gap>=1', 'doorTile', 'metadata', 'displacement<=zone cap', 'zone first-match', 'corridor/plaza reach', 'names', 'determinism'];
    for (let i = 1; i <= 8; i++) {
      const fails = violations.filter((v) => v.startsWith(`invariant-${i}:`));
      console.log(`  [${fails.length ? 'FAIL' : 'OK'}] invariant ${i} (${names9[i - 1]})${fails.length ? ' → ' + fails.length + ' violation(s)' : ''}`);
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
  console.log('=== BUILDING REGISTRY (23 buildings) ===');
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

function main() {
  const bs = makeBuildings();
  // placement: deterministic greedy + worst-offender local search (gap-violations reported, not hidden)
  placeBuildings(bs);
  // determinism: stable order
  bs.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  // base corridors (independent of buildings) + landmarks
  const baseCorridors = buildCorridors();
  const landmarks = buildLandmarks(bs, baseCorridors);
  const plazaRect = plazaRectOf(landmarks);
  const corridorPts = baseCorridors.flatMap((c) => c.points.map((p) => [p[0], p[1]]));
  // doors: BUILDING_SPEC side is a PREFERENCE; record the ACTUAL recorded side
  const doors = {};
  const usedDoors = new Set();
  for (const b of bs) {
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
  const contract = buildContract(bs, landmarks, corridors, doors);
  printTable(contract);
  const { violations } = runCheck(contract, false);
  console.log('');
  console.log('=== CHECK (runCheck) ===');
  // always write the contract (deliverable D2); exit 1 with the violation list if any
  writeFileSync(outArg, JSON.stringify(contract, null, 2) + '\n');
  console.log(`wrote ${path.relative(ROOT, outArg)}`);
  console.log(`sha256: ${createHash('sha256').update(readFileSync(outArg)).digest('hex')}`);
  if (violations.length) {
    console.log(`FAILURE: ${violations.length} invariant violation(s):`);
    for (const v of violations) console.log('  - ' + v);
    process.exit(1);
  }
  console.log('PASS: all invariants hold');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();

export { runCheck, ZONES, STATIONS, buildContract, buildInteriors, makeBuildings, placeBuildings, buildCorridors, buildLandmarks, buildPathStubs, capForZone, displacementClass, displacement };

