/**
 * Dejvická Valley — Master Building Sprite Dispatcher (`src/art/buildings.js`)
 *
 * Live bakes — the contract 40-building map (T2 contract walkthrough):
 *   - `buildings/dejviceSlice.js`  (the 4 slice buildings)
 *   - `buildings/dejviceWaveA.js`  (the 13 wave-A + extras)
 *   - `bakeFallbackBuilding`       (neutral fallback for the rest)
 *
 * The dead Berkeley-era art modules (campusCore/campusOuter/downtownShops/
 * southsideAndDorms) were deleted in T7 — no contract building id dispatches
 * to them (verified zero dispatches), so they never render.
 */

import {
  PAL,
  box,
  drawGroundShadow,
  drawGraniteWall,
  drawTiledRoof,
  makeBuildingCanvases,
  drawDoor,
  drawSignboard,
} from './buildings/helpers.js';

import { DEJVICE_SLICE_BUILDERS } from './buildings/dejviceSlice.js';
import { DEJVICE_WAVE_A_BUILDERS } from './buildings/dejviceWaveA.js';
import { locShortName } from '../nameAdapters.js';

function bakeFallbackBuilding(b) {
  const g = makeBuildingCanvases(b, 24, 8, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1);
  drawGroundShadow(ctx, ox - 4, oy + fh - 12, fw + 8, 16, 0.26);
  drawTiledRoof(ctx, ox - 2, oy - 8, fw + 4, 20, 'terracotta', 6);
  box(ctx, ox, oy + 12, fw, fh - 15, PAL.graniteMid, PAL.outStone);
  drawGraniteWall(ctx, ox + 1, oy + 13, fw - 2, fh - 17, 3333);
  drawSignboard(ctx, nctx, cx - 28, oy + 16, 56, 10, (locShortName(b) || b.id).slice(0, 10), PAL.calBlue, PAL.calGoldHi, PAL.outSlate);
  drawDoor(ctx, nctx, cx - 9, oy + fh - 21, 18, 18, { frame: PAL.outWood, panel: PAL.woodMid });
  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

export const BUILDING_BUILDERS = {
  ...DEJVICE_SLICE_BUILDERS,
  ...DEJVICE_WAVE_A_BUILDERS,
};

/**
 * Pre-bake every building sprite in `worldMap.buildings` once at startup.
 */
export function createBuildingSprites(worldMap) {
  const sprites = new Map();
  const list = [];

  for (const b of worldMap.buildings || []) {
    const fn = BUILDING_BUILDERS[b.id] || bakeFallbackBuilding;
    const baked = fn(b);
    const entry = {
      id: b.id,
      def: b,
      ...baked,
    };
    sprites.set(b.id, entry);
    list.push(entry);
  }

  return { sprites, list };
}
