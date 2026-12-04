// Dejvická Valley — Walkable Cozy Stardew Interior Tier (22x16 tiles)
// Contract-driven (docs/contract/world-contract.json → interiors):
//   Tier 1: Studentský pokoj (Student Bed + 3 benches + printer/packaging/sweep bell)
//   Tier 2: Polytechnická dílna (+3 more benches)
//   Tier 3: Vector Space HQ (+3 more benches)
// The contract is the single source of truth for station coordinates/solidity.

import { TILE_SIZE } from '../config.js';
import contract from '../../docs/contract/world-contract.json' with { type: 'json' };

export const STUDIO_W = contract.interiors.grid.w;
export const STUDIO_H = contract.interiors.grid.h;

export const HQ_TIER_NAMES = Object.fromEntries(
  contract.interiors.tiers.map((t) => [t.unlock, t.name_cs]),
);

// Render-ready helpers — route through nameAdapters.js where possible.
export function tierNameCs(tier) {
  const t = contract.interiors.tiers.find((x) => x.unlock === Number(tier));
  return t ? t.name_cs : '';
}
export function tierNameEn(tier) {
  const t = contract.interiors.tiers.find((x) => x.unlock === Number(tier));
  return t ? t.name_en : '';
}

const INTERIOR_STATIONS = contract.interiors.stations;

const STATION_COPY = {
  studio_exit: { name_cs: 'Výstup ven', name_en: 'Exit', desc_cs: 'Přejděte zpět na ulici Dejvické.', desc_en: 'Walk back out into Dejvická Valley.' },
  studio_bed: { name_cs: 'Studentská postel', name_en: 'Student Bed', desc_cs: 'Odpočiňte si a regenerujte 100 % Energie.', desc_en: 'Restore 100% Energy until morning.' },
  station_milestone_board: { name_cs: 'Nástěnka milníků', name_en: 'Milestone Board', desc_cs: 'Sledujte své milníky a postup myšlenek.', desc_en: 'Track your milestones and ideas.' },
  station_3d_printer: { name_cs: '3D tiskárna', name_en: '3D Printer', desc_cs: 'Přeměňte surové zeď na leštěné železo (2,4× hodnota).', desc_en: 'Refine Raw Builds into Polished Hardware (2.4× value).' },
  station_packaging: { name_cs: 'Balicí stůl', name_en: 'Packaging Desk', desc_cs: 'Převeďte zeď na balené edice (3,4× hodnota).', desc_en: 'Transform builds into Boxed Editions (3.4× value).' },
  station_sweep_bell: { name_cs: 'Ranní zvon', name_en: 'Sweep Bell', desc_cs: 'Ranní zvon sklíze všech stolků najednou.', desc_en: 'Ring the brass bell to harvest every Workbench in one chime.' },
};

function stationCopy(record) {
  const base = STATION_COPY[record.id];
  if (base) return base;
  if (record.id.startsWith('bench_')) {
    const n = Number(record.slotIndex ?? record.id.slice(6)) + 1;
    return {
      name_cs: `Pracovní stůl #${n}`,
      name_en: `Workbench #${n}`,
      desc_cs: `Vyrobte prototyp na stolu #${n}.`,
      desc_en: `Craft a prototype at workbench #${n}.`,
    };
  }
  return { name_cs: record.id, name_en: record.id, desc_cs: record.id, desc_en: record.id };
}

/**
 * Converts ONE contract station record ({id, kind, tx, ty, w, h, doorX, doorY,
 * unlockTier, slotIndex, stationKind, solid}) into the upstream studio shape.
 * - doorX/doorY → doorTile: { x, y }
 * - unlocked: tier >= unlockTier (cumulative visibility)
 * - solid: contract solid, and only when unlocked (hidden stations are not solid)
 * - fails loudly on a bad record (never a silent default)
 */
export function contractStationToStudio(record, tier = 1) {
  if (!record || typeof record !== 'object') throw new Error('contractStationToStudio: record must be an object');
  if (!record.id || !record.kind) throw new Error(`contractStationToStudio: record missing id/kind: ${JSON.stringify(record)}`);
  const tx = Number(record.tx), ty = Number(record.ty), w = Number(record.w), h = Number(record.h);
  const doorX = Number(record.doorX), doorY = Number(record.doorY), unlockTier = Number(record.unlockTier);
  if (!Number.isFinite(tx) || !Number.isFinite(ty) || !Number.isFinite(w) || !Number.isFinite(h)) {
    throw new Error(`contractStationToStudio: ${record.id} has non-finite coordinates/size`);
  }
  if (!Number.isFinite(doorX) || !Number.isFinite(doorY)) {
    throw new Error(`contractStationToStudio: ${record.id} missing doorX/doorY`);
  }
  if (!Number.isFinite(unlockTier)) {
    throw new Error(`contractStationToStudio: ${record.id} missing unlockTier`);
  }
  const unlocked = tier >= unlockTier;
  const copy = stationCopy(record);
  return {
    id: record.id,
    kind: record.kind,
    slotIndex: record.slotIndex ?? null,
    stationKind: record.stationKind ?? null,
    tx, ty, w, h,
    doorTile: { x: doorX, y: doorY },
    solid: Boolean(record.solid) && unlocked,
    unlocked,
    unlockTier,
    name_cs: copy.name_cs,
    name_en: copy.name_en,
    shortName_cs: copy.name_cs,
    shortName_en: copy.name_en,
    description: copy.desc_cs,
    description_en: copy.desc_en,
  };
}

export function createStudioInterior(tierInput = 1) {
  const tier = Math.max(1, Math.min(3, Math.floor(Number(tierInput) || 1)));
  const width = STUDIO_W;
  const height = STUDIO_H;
  const tileSize = TILE_SIZE;
  const collision = new Uint8Array(width * height);

  const idx = (x, y) => y * width + x;
  const inBounds = (x, y) => x >= 0 && y >= 0 && x < width && y < height;
  const setColl = (x, y, v) => {
    if (inBounds(x, y)) collision[idx(x, y)] = v;
  };

  // Perimeter interior walls (back wall y=0..2, left x=0, right x=21, bottom y=15 except doorway x=10..12)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (y <= 2 || x === 0 || x === width - 1 || y === height - 1) {
        setColl(x, y, 1);
      }
    }
  }
  // Open cozy bottom welcome mat doorway (x=10..12, y=14..15)
  for (let x = 10; x <= 12; x++) {
    setColl(x, 14, 0);
  }

  // Contract-driven: only the tier's visible stations exist (cumulative visibility).
  const interiorTier = contract.interiors.tiers.find((t) => t.unlock === tier) || contract.interiors.tiers[0];
  const visibleIds = new Set(interiorTier.visible_stations);
  const stations = INTERIOR_STATIONS
    .filter((s) => visibleIds.has(s.id))
    .map((s) => contractStationToStudio(s, tier));

  // Stamp solid unlocked stations into collision grid
  for (const st of stations) {
    if (st.solid && st.unlocked) {
      for (let y = st.ty; y < st.ty + st.h; y++) {
        for (let x = st.tx; x < st.tx + st.w; x++) {
          setColl(x, y, 1);
        }
      }
    }
  }

  // Cozy side furniture collision (left wall mini-fridge / trophy shelf at x=1, y=7..9)
  setColl(1, 7, 1);
  setColl(1, 8, 1);

  // Always guarantee spawnTile, exitTile, and every unlocked station's doorTile are walkable!
  const spawnTile = { ...(interiorTier.spawnTile || { x: 11, y: 13, dir: 'up' }) };
  const exitTile = { ...(interiorTier.exitTile || { x: 11, y: 14 }) };
  setColl(spawnTile.x, spawnTile.y, 0);
  setColl(exitTile.x, exitTile.y, 0);
  for (const st of stations) {
    if (st.unlocked && st.doorTile) {
      setColl(st.doorTile.x, st.doorTile.y, 0);
    }
  }

  const stationById = new Map(stations.map((s) => [s.id, s]));

  function isTileBlocked(tx, ty) {
    const x = Math.floor(tx);
    const y = Math.floor(ty);
    if (!inBounds(x, y)) return true;
    return collision[idx(x, y)] === 1;
  }

  function isBlocked(px, py, radius = 4.2) {
    const pts = [
      [px - radius, py - radius],
      [px + radius, py - radius],
      [px - radius, py + radius],
      [px + radius, py + radius],
      [px, py],
    ];
    for (const [cx, cy] of pts) {
      if (isTileBlocked(Math.floor(cx / tileSize), Math.floor(cy / tileSize))) return true;
    }
    return false;
  }

  function getTileAt(tx, ty) {
    const x = Math.floor(tx);
    const y = Math.floor(ty);
    return {
      tx: x,
      ty: y,
      ground: 0,
      path: 9, // warm wood floor footsteps!
      water: 0,
      decor: 0,
      blocked: isTileBlocked(x, y),
      elevation: 0,
      zone: { id: 'studio', name_cs: interiorTier.name_cs, name_en: interiorTier.name_en },
    };
  }

  function findNearestWalkableTile(tx, ty) {
    const sx = Math.max(1, Math.min(width - 2, Math.round(tx)));
    const sy = Math.max(3, Math.min(height - 2, Math.round(ty)));
    if (!isTileBlocked(sx, sy)) return { x: sx, y: sy };
    for (let r = 1; r <= 6; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const nx = sx + dx;
          const ny = sy + dy;
          if (nx >= 1 && ny >= 3 && nx < width - 1 && ny < height - 1 && !isTileBlocked(nx, ny)) {
            return { x: nx, y: ny };
          }
        }
      }
    }
    return { x: spawnTile.x, y: spawnTile.y };
  }

  function getInteractableNear(px, py, dir = 'up', maxDist = 28) {
    const dirOffsets = {
      up: { x: 0, y: -9 },
      down: { x: 0, y: 9 },
      left: { x: -9, y: 0 },
      right: { x: 9, y: 0 },
    };
    const off = dirOffsets[dir] || { x: 0, y: 0 };
    const probeX = px + off.x;
    const probeY = py + off.y;

    let best = null;
    let bestScore = Infinity;

    for (const st of stations) {
      if (!st.unlocked) continue;
      const bx1 = st.tx * tileSize;
      const by1 = st.ty * tileSize;
      const bx2 = (st.tx + st.w) * tileSize;
      const by2 = (st.ty + st.h) * tileSize;
      const clampedX = Math.max(bx1, Math.min(bx2, probeX));
      const clampedY = Math.max(by1, Math.min(by2, probeY));
      const dProbeBox = Math.hypot(probeX - clampedX, probeY - clampedY);

      const cx = (st.tx + st.w * 0.5) * tileSize;
      const cy = (st.ty + st.h * 0.5) * tileSize;
      const doorX = (st.doorTile.x + 0.5) * tileSize;
      const doorY = (st.doorTile.y + 0.5) * tileSize;
      const dDoor = Math.hypot(px - doorX, py - doorY);

      // Slightly bias facing box hits so adjacent workbenches feel ultra-precise!
      const effectiveDist = Math.min(dProbeBox, dDoor + 4);
      if (effectiveDist <= maxDist && effectiveDist < bestScore) {
        bestScore = effectiveDist;
        best = {
          kind: 'studio_station',
          id: st.id,
          data: st,
          dist: effectiveDist,
          x: cx,
          y: st.kind === 'exit' ? cy - 2 : by1,
        };
      }
    }

    return best;
  }

  return {
    tier,
    width,
    height,
    tileSize,
    spawnTile,
    exitTile,
    stations,
    isBlocked,
    isTileBlocked,
    getTileAt,
    findNearestWalkableTile,
    getInteractableNear,
    getStationById: (id) => stationById.get(id) || null,
  };
}
