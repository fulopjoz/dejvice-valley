// Dejvická Valley — slice art pack (T3)
// The four slice buildings (contract IDs metro_dejvicka, ntk, fel, dejvicka_kolej)
// drawn as Stardew-grade pixel art. All geometry derives from the frozen contract
// (wall sizes from contract tiles; names from contract) — no hand-tuned coordinates.

import {
  PAL,
  createPixelCanvas,
  px,
  rect,
  box,
  roundBox,
  drawGroundShadow,
  drawTiledRoof,
  drawGraniteWall,
  drawWindow,
} from '../palette.js';
import {
  makeBuildingCanvases,
  drawDoor,
  drawSignboard,
  drawEavesShadow,
  drawWarmGlow,
} from './helpers.js';
import { locShortName } from '../../nameAdapters.js';

export const T = 16;

function centerX(g) {
  return g.ox + g.fw / 2;
}

/**
 * Dejvická kolej — dormitory (7x6), terracotta pitched roof, warm cream stucco, rows of windows.
 * Art notes: "Dorm block at Zikova 538/19".
 */
function bakeDejvickaKolej(b) {
  const g = makeBuildingCanvases(b, 26, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  drawGroundShadow(ctx, ox - 2, oy + fh - 6, fw + 4, 12, 0.32);
  drawTiledRoof(ctx, ox - 1, oy - 20, fw + 2, 20, 'terracotta', 5);
  rect(ctx, ox - 1, oy - 1, fw + 2, 2, PAL.roofLight);

  // Stucco walls with granite base
  box(ctx, ox, oy, fw, fh, PAL.creamMid, PAL.outWarm);
  drawGraniteWall(ctx, ox, oy + fh - 6, fw, 6, 640);
  drawEavesShadow(ctx, ox, oy, fw, 3);

  // Two window rows (4 cols), warm-lit at night
  const cols = Math.max(3, Math.floor(fw / 26));
  for (let row = 0; row < 2; row++) {
    for (let c = 0; c < cols; c++) {
      const wx = ox + 8 + c * Math.floor((fw - 16) / Math.max(1, cols - 1));
      const wy = oy + 14 + row * 26;
      drawWindow(ctx, nctx, wx, wy, 10, 8, { arched: false, lit: true, warmColor: PAL.winNightMid });
    }
  }

  drawDoor(ctx, nctx, centerX(g) - 8, oy + fh - 14, 16, 14, { arched: true });
  drawSignboard(ctx, nctx, ox + 12, oy - 6, fw - 24, 9, locShortName(b) || b.id, PAL.redwoodMid, PAL.creamHi, PAL.outDark);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * Technická knihovna (NTK) — compact library block (10x7), rounded green roof,
 * concrete balconies, day-lit atrium. Art notes: "rounded atrium, green balcony".
 */
function bakeNtk(b) {
  const g = makeBuildingCanvases(b, 26, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  drawGroundShadow(ctx, ox - 2, oy + fh - 6, fw + 4, 12, 0.32);

  // Rounded green canopy over a flat roofline
  roundBox(ctx, ox - 2, oy - 18, fw + 4, 15, '#5cb05e', PAL.outLeaf);
  for (let x = ox; x <= ox + fw; x++) {
    px(ctx, x, oy - 17, '#7fd172');
  }
  rect(ctx, ox - 2, oy - 6, fw + 4, 3, '#3f8b48');
  rect(ctx, ox - 2, oy - 3, fw + 4, 1, '#63c46c');

  // Concrete facade
  box(ctx, ox, oy, fw, fh, '#b7aeb3', PAL.outDark);
  box(ctx, ox - 1, oy, fw + 2, 2, PAL.roofLight);

  // Three balcony strips with balusters
  for (let row = 0; row < 3; row++) {
    const by = oy + 12 + row * 26;
    rect(ctx, ox + 2, by, fw - 4, 3, PAL.graniteDark);
    rect(ctx, ox + 2, by + 3, fw - 4, 1, PAL.graniteMid);
    for (let x = ox + 5; x < ox + fw - 5; x += 7) {
      rect(ctx, x, by + 4, 2, 7, PAL.graniteMid);
    }
  }

  // Window field between balconies
  const cols = 6;
  for (let row = 0; row < 3; row++) {
    for (let c = 0; c < cols; c++) {
      const wx = ox + 8 + c * Math.floor((fw - 18) / Math.max(1, cols - 1));
      const wy = oy + 8 + row * 26;
      drawWindow(ctx, nctx, wx, wy, 8, 10, { arched: false, mullions: false, lit: true, warmColor: PAL.winNightMid });
    }
  }

  drawDoor(ctx, nctx, centerX(g) - 9, oy + fh - 15, 18, 15, { arched: true });
  drawSignboard(ctx, nctx, ox + 14, oy - 8, fw - 28, 8, 'NTK', '#2f5d3a', PAL.creamHi, PAL.outDark);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * FEL — nine-storey academic building (9x6), granite block with cornice band
 * and a dense window grid. Art notes: "9-storey granite block".
 */
function bakeFel(b) {
  const g = makeBuildingCanvases(b, 26, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  drawGroundShadow(ctx, ox - 2, oy + fh - 4, fw + 4, 12, 0.34);

  // Granite-ish facade
  drawGraniteWall(ctx, ox, oy, fw, fh, 715);
  rect(ctx, ox, oy, fw, 3, PAL.graniteHi);
  rect(ctx, ox, oy + fh - 4, fw, 4, PAL.graniteDark);

  // Cornice band at top
  rect(ctx, ox - 2, oy - 3, fw + 4, 5, PAL.graniteHi);
  rect(ctx, ox - 2, oy + 1, fw + 4, 1, '#1f2b33');

  // Dense window grid (4 cols x 3 rows)
  const cols = 4;
  const rows = 3;
  for (let row = 0; row < rows; row++) {
    for (let c = 0; c < cols; c++) {
      const wx = ox + 10 + c * Math.floor((fw - 22) / Math.max(1, cols - 1));
      const wy = oy + 12 + row * 26;
      drawWindow(ctx, nctx, wx, wy, 9, 9, { arched: false, lit: (row + c) % 3 !== 0, warmColor: PAL.winNightMid });
    }
  }

  drawDoor(ctx, nctx, centerX(g) - 8, oy + fh - 13, 16, 13, { arched: false });
  drawSignboard(ctx, nctx, ox + 16, oy - 10, fw - 32, 9, 'FEL', '#2f4b5d', PAL.creamHi, PAL.outDark);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * Městská koleje — transit concourse (8x5), modern flat roof, glass vestibule band,
 * minimal signs. Art notes: "modern transit, glass vestibule".
 */
function bakeMetroDejvicka(b) {
  const g = makeBuildingCanvases(b, 24, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  drawGroundShadow(ctx, ox - 2, oy + fh - 5, fw + 4, 11, 0.30);

  // Modern flat roof slab
  box(ctx, ox - 3, oy - 10, fw + 6, 10, '#5c6a78', PAL.outSlate);
  rect(ctx, ox - 3, oy - 10, fw + 6, 1, '#7b8a99');

  // Concrete facade
  box(ctx, ox, oy, fw, fh, '#8d9397', PAL.outStone);

  // Glass vestibule band (south face) with warm night tint
  rect(ctx, ox + 6, oy + fh - 16, fw - 12, 11, PAL.winDayMid);
  rect(ctx, ox + 6, oy + fh - 16, fw - 12, 1, PAL.winDayHi);
  for (let x = ox + 10; x < ox + fw - 10; x += 16) {
    rect(ctx, x, oy + fh - 16, 1, 11, PAL.outStone);
  }
  drawWarmGlow(nctx, ox + fw / 2, oy + fh - 9, fw / 2 - 4, 9, PAL.winNightMid, 0.35);

  // Entrance door
  drawDoor(ctx, nctx, centerX(g) - 9, oy + fh - 14, 18, 14, { arched: false, glass: false });

  // Signboard with contract English name
  drawSignboard(ctx, nctx, ox + 8, oy - 6, fw - 16, 8, 'DEJVICKÁ', '#1d4459', PAL.creamHi, PAL.outSlate);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

export const DEJVICE_SLICE_BUILDERS = {
  dejvicka_kolej: bakeDejvickaKolej,
  ntk: bakeNtk,
  fel: bakeFel,
  metro_dejvicka: bakeMetroDejvicka,
};
