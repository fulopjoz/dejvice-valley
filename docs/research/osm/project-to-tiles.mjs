#!/usr/bin/env node
// Dejvická Valley — project OSM extracts onto the game tile grid.
// Usage: node project-to-tiles.mjs   (paths resolve relative to this file)
// Reads: ../dejvice-landmarks.json, ./extract-buildings.json, ./extract-roads.json
// Writes: ./tile-coords.json
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const RESEARCH = dirname(HERE);

// ---- tile-grid constants (single source of truth; must match design doc §4) ----
const ORIGIN_LAT = 50.118;                    // north edge of map
const ORIGIN_LON = 14.368;                    // west edge of map
const TILE_DEG_LAT = (50.118 - 50.093) / 112; // 112 rows
const TILE_DEG_LON = (14.425 - 14.368) / 160; // 160 columns
const GRID_W = 160, GRID_H = 112;

const toTile = (lat, lon) => [
  Math.round((lon - ORIGIN_LON) / TILE_DEG_LON),
  Math.round((ORIGIN_LAT - lat) / TILE_DEG_LAT), // north = low y
];
const clampTile = ([tx, ty]) => [
  Math.max(0, Math.min(GRID_W - 1, tx)),
  Math.max(0, Math.min(GRID_H - 1, ty)),
];
const slug = (name) =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "unnamed";
const used = new Map();
const uniqueId = (name) => {
  const base = slug(name);
  const n = (used.get(base) ?? 0) + 1;
  used.set(base, n);
  return n === 1 ? base : `${base}_${n}`;
};

// ---- landmarks: verified entries of dejvice-landmarks.json ----
const landmarks = [];
for (const lm of JSON.parse(readFileSync(join(RESEARCH, "dejvice-landmarks.json"), "utf8"))) {
  if (lm.status !== "verified") continue;
  const raw = toTile(lm.lat, lm.lon);
  const clamped = clampTile(raw);
  if (raw[0] !== clamped[0] || raw[1] !== clamped[1]) {
    // off-grid landmark (Divoká Šárka, Letenský zámeček): clamped, keep provenance
    if (JSON.stringify(lm.tile) !== JSON.stringify(clamped))
      throw new Error(`${lm.id}: landmarks.json tile ${lm.tile} != clamped [${clamped}]`);
    landmarks.push({ id: lm.id, name: lm.name_cs, lat: lm.lat, lon: lm.lon,
      tile: clamped, tile_raw: raw, tile_clamped: true, zone: lm.zone, status: lm.status });
  } else {
    if (JSON.stringify(lm.tile) !== JSON.stringify(raw))
      throw new Error(`${lm.id}: landmarks.json tile ${lm.tile} != formula [${raw}]`);
    landmarks.push({ id: lm.id, name: lm.name_cs, lat: lm.lat, lon: lm.lon,
      tile: raw, zone: lm.zone, status: lm.status });
  }
}

// ---- buildings: named elements of extract-buildings.json (bounds -> midpoint) ----
// Deviation from brief: extract uses `out tags bb` (bounds), not `out center tags`,
// because footprint size needs the bbox; centre is derived as the bbox midpoint.
const buildings = [];
for (const el of JSON.parse(readFileSync(join(HERE, "extract-buildings.json"), "utf8")).elements) {
  const name = el.tags?.name;
  const bb = el.bounds;
  if (!name || !bb) continue;
  const lat = (bb.minlat + bb.maxlat) / 2, lon = (bb.minlon + bb.maxlon) / 2;
  const footprint_tiles = [
    Math.max(1, Math.round((bb.maxlon - bb.minlon) / TILE_DEG_LON)),
    Math.max(1, Math.round((bb.maxlat - bb.minlat) / TILE_DEG_LAT)),
  ];
  buildings.push({ id: uniqueId(name), name, lat, lon, tile: toTile(lat, lon), footprint_tiles });
}

// ---- roads: group ways by street name, flatten geometry to tile runs ----
const byName = new Map();
for (const el of JSON.parse(readFileSync(join(HERE, "extract-roads.json"), "utf8")).elements) {
  const name = el.tags?.name, geom = el.geometry;
  if (!name || !geom) continue;
  if (!byName.has(name)) byName.set(name, []);
  byName.get(name).push(el);
}
const roads = [];
for (const [name, ways] of byName) {
  ways.sort((a, b) => a.id - b.id); // deterministic segment order
  const points = [];
  for (const way of ways)
    for (const p of way.geometry) {
      const t = toTile(p.lat, p.lon);
      const last = points[points.length - 1];
      if (!last || last[0] !== t[0] || last[1] !== t[1]) points.push(t);
    }
  roads.push({ id: uniqueId(name), name, points });
}

// ---- emit ----
const out = {
  grid: { width: GRID_W, height: GRID_H, origin_lat: ORIGIN_LAT, origin_lon: ORIGIN_LON },
  landmarks, buildings, roads,
};
writeFileSync(join(HERE, "tile-coords.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`tile-coords.json: ${landmarks.length} landmarks, ${buildings.length} named buildings, ${roads.length} named roads`);
