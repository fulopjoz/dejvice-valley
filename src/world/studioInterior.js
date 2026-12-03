// Berkeley Valley — Walkable Cozy Stardew Interior Startup HQ (22x16 tiles)
// Seamlessly upgrades across 3 tiers:
//   Tier 1: Cozy Dorm Desk (3 Workbenches + Starter Mini-Printer + Packaging Corner)
//   Tier 2: Jacobs Makerspace Studio (6 Workbenches + Animated 3D Printer + Maya's Solar Bot)
//   Tier 3: Downtown SkyDeck Penthouse HQ (9 Workbenches + Bay Skyline + Partner Wall)

import { TILE_SIZE } from '../config.js';

export const STUDIO_W = 22;
export const STUDIO_H = 16;

export const HQ_TIER_NAMES = {
  1: 'Cozy Dorm Desk',
  2: 'Jacobs Makerspace Studio',
  3: 'Downtown SkyDeck Penthouse HQ',
};

const BENCH_COORDS = [
  // Tier 1 (3 unlocked)
  { slotIndex: 0, tx: 6, ty: 6, unlockTier: 1 },
  { slotIndex: 1, tx: 9, ty: 6, unlockTier: 1 },
  { slotIndex: 2, tx: 12, ty: 6, unlockTier: 1 },
  // Tier 2 (6 unlocked)
  { slotIndex: 3, tx: 6, ty: 9, unlockTier: 2 },
  { slotIndex: 4, tx: 9, ty: 9, unlockTier: 2 },
  { slotIndex: 5, tx: 12, ty: 9, unlockTier: 2 },
  // Tier 3 (9 unlocked)
  { slotIndex: 6, tx: 15, ty: 6, unlockTier: 3 },
  { slotIndex: 7, tx: 15, ty: 9, unlockTier: 3 },
  { slotIndex: 8, tx: 18, ty: 6, unlockTier: 3 },
];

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

  const stations = [
    {
      id: 'studio_exit',
      kind: 'exit',
      name: 'Exit to Berkeley Campus',
      shortName: 'Exit to Campus',
      tx: 10,
      ty: 14,
      w: 3,
      h: 1,
      doorTile: { x: 11, y: 14 },
      solid: false,
      unlocked: true,
      unlockTier: 1,
      description: 'Step back outside into Berkeley Valley.',
    },
    {
      id: 'studio_bed',
      kind: 'bed',
      name: 'Cozy Founder Bed',
      shortName: 'Sleep (End Day)',
      tx: 2,
      ty: 3,
      w: 2,
      h: 3,
      doorTile: { x: 4, y: 5 },
      solid: true,
      unlocked: true,
      unlockTier: 1,
      description: 'Rest until 8:30 AM to restore 100% Energy, tally Sproul & Partner revenue, and advance builds!',
    },
    {
      id: 'station_milestone_board',
      kind: 'milestone_board',
      name: 'Founder Milestone Corkboard',
      shortName: 'Milestone Board',
      tx: 10,
      ty: 2,
      w: 3,
      h: 1,
      doorTile: { x: 11, y: 3 },
      solid: false,
      unlocked: true,
      unlockTier: 1,
      description: 'Track your 5 "From Sproul Table to SkyDeck" milestones, Local Shop Partners & HQ upgrades!',
    },
    ...BENCH_COORDS.map((b) => ({
      id: `bench_${b.slotIndex}`,
      kind: 'workbench',
      slotIndex: b.slotIndex,
      name: `Workbench #${b.slotIndex + 1}`,
      shortName: `Workbench #${b.slotIndex + 1}`,
      tx: b.tx,
      ty: b.ty,
      w: 2,
      h: 1,
      doorTile: { x: b.tx, y: b.ty + 1 },
      solid: tier >= b.unlockTier,
      unlocked: tier >= b.unlockTier,
      unlockTier: b.unlockTier,
      description:
        tier >= b.unlockTier
          ? 'Craft, tinker & harvest Berkeley startup prototypes!'
          : `Unlocks at Studio HQ Tier ${b.unlockTier}.`,
    })),
    {
      id: 'station_3d_printer',
      kind: 'refiner',
      stationKind: 'printer',
      name: tier >= 2 ? 'Jacobs 3D Printer & Laser' : 'Desktop Mini 3D Printer',
      shortName: '3D Printer (×2.4)',
      tx: 17,
      ty: 4,
      w: 2,
      h: 1,
      doorTile: { x: 17, y: 5 },
      solid: true,
      unlocked: true,
      unlockTier: 1,
      description: 'Refine Raw Builds into Polished Hardware (2.4× sale value, preserving Star Quality!).',
    },
    {
      id: 'station_packaging',
      kind: 'refiner',
      stationKind: 'packaging',
      name: 'Haas Design & Packaging Desk',
      shortName: 'Packaging Desk (×3.4)',
      tx: 17,
      ty: 10,
      w: 2,
      h: 1,
      doorTile: { x: 17, y: 11 },
      solid: true,
      unlocked: true,
      unlockTier: 1,
      description: 'Transform builds into Boxed Launch Editions with poppy-paper sleeves (3.4× sale value!).',
    },
    {
      id: 'station_sweep_bell',
      kind: 'sweep',
      name: 'One-Tap Morning Harvest Bell',
      shortName: 'Harvest Sweep Bell',
      tx: 14,
      ty: 12,
      w: 1,
      h: 1,
      doorTile: { x: 14, y: 13 },
      solid: true,
      unlocked: true,
      unlockTier: 1,
      description: 'Ring the brass bell (unlocked at Milestone 4) to harvest & tinker every Workbench in one chime!',
    },
  ];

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
  const spawnTile = { x: 11, y: 13, dir: 'up' };
  const exitTile = { x: 11, y: 14 };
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
      zone: { id: 'studio', name: HQ_TIER_NAMES[tier], subtitle: `Studio HQ · Tier ${tier}` },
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
    tierName: HQ_TIER_NAMES[tier],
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
