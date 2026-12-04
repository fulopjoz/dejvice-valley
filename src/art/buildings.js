/**
 * Berkeley Valley — Master Building Sprite Dispatcher (`src/art/buildings.js`)
 *
 * Combines all 36 photo-accurate Stardew-grade handcrafted UC Berkeley & Downtown
 * pixel-art buildings across 4 modular architectural packs:
 *   - `buildings/campusCore.js`        (8 Tier-1 Campus Core landmarks)
 *   - `buildings/campusOuter.js`       (10 Outer Campus, Athletics & East Hills landmarks)
 *   - `buildings/downtownShops.js`     (6 Highlighted Downtown Berkeley & BART shops)
 *   - `buildings/southsideAndDorms.js` (12 Southside/Northside food icons & Residence Halls)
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

import { CAMPUS_CORE_BUILDERS } from './buildings/campusCore.js';
import { CAMPUS_OUTER_BUILDERS } from './buildings/campusOuter.js';
import { DOWNTOWN_BUILDERS } from './buildings/downtownShops.js';
import { SOUTHSIDE_DORM_BUILDERS } from './buildings/southsideAndDorms.js';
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
  ...CAMPUS_CORE_BUILDERS,
  ...CAMPUS_OUTER_BUILDERS,
  ...DOWNTOWN_BUILDERS,
  ...SOUTHSIDE_DORM_BUILDERS,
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
