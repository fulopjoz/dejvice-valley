/**
 * Berkeley Valley — Stardew-Grade Auto-Tiled Terrain, Roads, Plazas, Cliffs & Animated Creek Tileset
 *
 * Pre-bakes lush 16x16 pixel tiles onto crisp offscreen canvases:
 * - Multi-variant sunlit Pelican-Town grass, Memorial Glade emerald turf, clover, Berkeley Hills sage-gold
 * - 16-state 4-bit NESW smooth rounded transitions for dirt footpaths, cobblestones, brick plazas,
 *   granite plazas, Downtown asphalt with curbs, sidewalks, crosswalks, bridges, and stone staircases
 * - 4-frame animated sparkling Strawberry Creek water with mossy banks & submerged riverbed pebbles
 * - Memorial Stadium mowed emerald turf with yard lines & California Gold "CAL" endzones
 * - Berkeley Hills terraced stone retaining cliffs where elevation changes
 */

import { TILE_SIZE, TILE_TYPES } from '../config.js';
import {
  PAL,
  createPixelCanvas,
  px,
  rect,
  hash2D,
  createRng,
} from './palette.js';

const { GROUND, PATH, WATER, DECOR } = TILE_TYPES;
const T = TILE_SIZE; // 16

/* ============================================================================
 * GROUND TILES (Lush Multi-Variant Stardew Grasses, Glade Turf, Hill Grass)
 * ========================================================================== */

function bakeGrassVariant(variant, mode = 'normal') {
  const { canvas, ctx } = createPixelCanvas(T, T);
  const rng = createRng(1000 + variant * 73 + (mode === 'lush' ? 500 : mode === 'hill' ? 900 : 0));

  let base, mid, hi, shade;
  if (mode === 'lush') {
    base = PAL.gladeMid;
    mid = PAL.gladeSun;
    hi = PAL.gladeHi;
    shade = PAL.gladeShade;
  } else if (mode === 'hill') {
    base = PAL.hillSage;
    mid = PAL.grassSun;
    hi = PAL.hillGoldHi;
    shade = PAL.hillOlive;
  } else if (mode === 'clover') {
    base = PAL.grassMid;
    mid = PAL.grassSun;
    hi = PAL.grassLight;
    shade = PAL.grassShade;
  } else {
    base = PAL.grassMid;
    mid = PAL.grassSun;
    hi = PAL.grassLight;
    shade = PAL.grassBase;
  }

  rect(ctx, 0, 0, T, T, base);

  // Soft organic grass texture mottled patches (Stardew never uses flat solid fills)
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      const r = rng();
      if (r < 0.16) px(ctx, x, y, mid);
      else if (r > 0.87) px(ctx, x, y, shade);
    }
  }

  // Cute Stardew 2-3px upward grass blade tufts
  const tuftCount = mode === 'lush' ? 4 : 3;
  for (let i = 0; i < tuftCount; i++) {
    const bx = 2 + Math.floor(rng() * 12);
    const by = 3 + Math.floor(rng() * 11);
    px(ctx, bx, by, shade);
    px(ctx, bx - 1, by - 1, hi);
    px(ctx, bx + 1, by - 1, mid);
    if (rng() < 0.5) px(ctx, bx, by - 2, hi);
  }

  // Extra golden chaparral wisps on East Berkeley Hills
  if (mode === 'hill') {
    for (let i = 0; i < 3; i++) {
      const gx = 1 + Math.floor(rng() * 13);
      const gy = 2 + Math.floor(rng() * 12);
      px(ctx, gx, gy, PAL.hillGold);
      px(ctx, gx + 1, gy - 1, PAL.hillGoldHi);
    }
  }

  // Clover clusters & tiny springtime flecks
  if (mode === 'clover' || (mode === 'lush' && variant % 3 === 0)) {
    const clovers = mode === 'clover' ? 3 : 1;
    for (let i = 0; i < clovers; i++) {
      const cx = 2 + Math.floor(rng() * 11);
      const cy = 2 + Math.floor(rng() * 11);
      px(ctx, cx, cy, PAL.grassShade);
      px(ctx, cx - 1, cy - 1, PAL.gladeHi);
      px(ctx, cx + 1, cy - 1, PAL.gladeHi);
      px(ctx, cx, cy + 1, PAL.grassLight);
      if (rng() < 0.35) px(ctx, cx, cy - 1, PAL.creamHi);
    }
  }

  return canvas;
}

function bakeSoilVariant(variant) {
  const { canvas, ctx } = createPixelCanvas(T, T);
  const rng = createRng(1900 + variant * 41);
  rect(ctx, 0, 0, T, T, PAL.dirtDark);
  for (let y = 0; y < T; y++) {
    for (let x = 0; x < T; x++) {
      const r = rng();
      if (r < 0.18) px(ctx, x, y, PAL.dirtEdge);
      else if (r > 0.85) px(ctx, x, y, PAL.dirtMid);
    }
  }
  return canvas;
}

function bakeStadiumTurf(isLightStripe) {
  const { canvas, ctx } = createPixelCanvas(T, T);
  const base = isLightStripe ? PAL.turfLight : PAL.turfDark;
  const hi = isLightStripe ? PAL.grassLight : PAL.turfLight;
  const dark = isLightStripe ? PAL.turfDark : PAL.grassShade;
  rect(ctx, 0, 0, T, T, base);
  for (let y = 1; y < T; y += 3) {
    for (let x = 1; x < T; x += 4) {
      px(ctx, x, y, hi);
      px(ctx, x + 2, y + 1, dark);
    }
  }
  return canvas;
}

/* ============================================================================
 * 16-STATE AUTO-TILED PATHS (Bitmask: N=1, E=2, S=4, W=8)
 * ========================================================================== */

/**
 * Bake 16 auto-tile masks for warm ochre Stardew dirt footpaths.
 * Non-connected sides get organic rounded edges, toasted brown border pixels, and grass blades.
 */
function bakeDirtAutoTiles() {
  const tiles = [];
  for (let mask = 0; mask < 16; mask++) {
    const { canvas, ctx } = createPixelCanvas(T, T);
    const hasN = (mask & 1) !== 0;
    const hasE = (mask & 2) !== 0;
    const hasS = (mask & 4) !== 0;
    const hasW = (mask & 8) !== 0;

    const top = hasN ? 0 : 2;
    const bot = hasS ? T : T - 2;
    const left = hasW ? 0 : 2;
    const right = hasE ? T : T - 2;

    // Base warm ochre dirt body
    rect(ctx, left, top, right - left, bot - top, PAL.dirtMid);
    // Sunlit inner center patch
    rect(ctx, left + (hasW ? 0 : 1), top + (hasN ? 0 : 1),
      Math.max(2, right - left - (hasW ? 0 : 1) - (hasE ? 0 : 1)),
      Math.max(2, bot - top - (hasN ? 0 : 1) - (hasS ? 0 : 1)), PAL.dirtLight);

    // Subtle organic pebbles & texture inside dirt
    const rng = createRng(2100 + mask * 53);
    for (let y = top + 1; y < bot - 1; y++) {
      for (let x = left + 1; x < right - 1; x++) {
        const r = rng();
        if (r < 0.14) px(ctx, x, y, PAL.dirtHi);
        else if (r > 0.86) px(ctx, x, y, PAL.dirtMid);
        else if (r > 0.94) px(ctx, x, y, PAL.dirtDark);
      }
    }

    // Soft dark border along non-connected edges
    if (!hasN) {
      rect(ctx, left + 1, top, right - left - 2, 1, PAL.dirtEdge);
      rect(ctx, left + 1, top + 1, right - left - 2, 1, PAL.dirtDark);
      // Grass overhang fringe teeth
      for (let x = left + 2; x < right - 2; x += 3) px(ctx, x, top, PAL.grassShade);
    }
    if (!hasS) {
      rect(ctx, left + 1, bot - 1, right - left - 2, 1, PAL.dirtEdge);
      rect(ctx, left + 1, bot - 2, right - left - 2, 1, PAL.dirtDark);
    }
    if (!hasW) {
      rect(ctx, left, top + 1, 1, bot - top - 2, PAL.dirtEdge);
      rect(ctx, left + 1, top + 1, 1, bot - top - 2, PAL.dirtDark);
    }
    if (!hasE) {
      rect(ctx, right - 1, top + 1, 1, bot - top - 2, PAL.dirtEdge);
      rect(ctx, right - 2, top + 1, 1, bot - top - 2, PAL.dirtDark);
    }

    // Smoothly round outer corners by clearing the 1x1 outer corner pixel
    if (!hasN && !hasW) { ctx.clearRect(left, top, 2, 1); ctx.clearRect(left, top, 1, 2); px(ctx, left + 1, top + 1, PAL.dirtEdge); }
    if (!hasN && !hasE) { ctx.clearRect(right - 2, top, 2, 1); ctx.clearRect(right - 1, top, 1, 2); px(ctx, right - 2, top + 1, PAL.dirtEdge); }
    if (!hasS && !hasW) { ctx.clearRect(left, bot - 1, 2, 1); ctx.clearRect(left, bot - 2, 1, 2); px(ctx, left + 1, bot - 2, PAL.dirtEdge); }
    if (!hasS && !hasE) { ctx.clearRect(right - 2, bot - 1, 2, 1); ctx.clearRect(right - 1, bot - 2, 1, 2); px(ctx, right - 2, bot - 2, PAL.dirtEdge); }

    tiles.push(canvas);
  }
  return tiles;
}

/**
 * Bake 16 auto-tile masks for charming campus cobblestones.
 */
function bakeCobbleAutoTiles() {
  const tiles = [];
  for (let mask = 0; mask < 16; mask++) {
    const { canvas, ctx } = createPixelCanvas(T, T);
    const hasN = (mask & 1) !== 0;
    const hasE = (mask & 2) !== 0;
    const hasS = (mask & 4) !== 0;
    const hasW = (mask & 8) !== 0;
    const top = hasN ? 0 : 1;
    const bot = hasS ? T : T - 1;
    const left = hasW ? 0 : 1;
    const right = hasE ? T : T - 1;

    // Warm mortar base
    rect(ctx, left, top, right - left, bot - top, PAL.sandMortar);

    // Hand-laid rounded paving cobbles in staggered rows
    const stones = [
      [1, 1, 6, 4], [8, 1, 7, 4],
      [0, 6, 4, 4], [5, 6, 6, 4], [12, 6, 4, 4],
      [1, 11, 7, 4], [9, 11, 6, 4],
    ];
    for (let i = 0; i < stones.length; i++) {
      const [sx, sy, sw, sh] = stones[i];
      const x0 = Math.max(left, sx);
      const y0 = Math.max(top, sy);
      const x1 = Math.min(right, sx + sw);
      const y1 = Math.min(bot, sy + sh);
      if (x1 - x0 < 2 || y1 - y0 < 2) continue;
      const r = hash2D(sx + mask, sy, 2300);
      const col = r < 0.35 ? PAL.sandLight : r > 0.72 ? PAL.sandDark : PAL.sandMid;
      rect(ctx, x0, y0, x1 - x0, y1 - y0, col);
      rect(ctx, x0, y0, x1 - x0, 1, PAL.sandHi);
    }

    // Crisp outer edging on non-connected sides
    if (!hasN) rect(ctx, left, top, right - left, 1, PAL.outStone);
    if (!hasS) rect(ctx, left, bot - 1, right - left, 1, PAL.outStone);
    if (!hasW) rect(ctx, left, top, 1, bot - top, PAL.outStone);
    if (!hasE) rect(ctx, right - 1, top, 1, bot - top, PAL.outStone);

    tiles.push(canvas);
  }
  return tiles;
}

/**
 * Bake 16 auto-tile masks for warm Berkeley Brick Plaza (Sproul Plaza, Esplanade, Mining Circle).
 */
function bakeBrickPlazaAutoTiles() {
  const tiles = [];
  for (let mask = 0; mask < 16; mask++) {
    const { canvas, ctx } = createPixelCanvas(T, T);
    const hasN = (mask & 1) !== 0;
    const hasE = (mask & 2) !== 0;
    const hasS = (mask & 4) !== 0;
    const hasW = (mask & 8) !== 0;

    rect(ctx, 0, 0, T, T, PAL.plazaMortar);

    // Running-bond warm terracotta/ochre paving bricks (4px high courses)
    for (let row = 0; row < 4; row++) {
      const y = row * 4;
      const stagger = (row & 1) * 4;
      for (let col = -4; col < T; col += 8) {
        const bx = Math.max(0, col + stagger);
        const bw = Math.min(T, col + stagger + 7) - bx;
        if (bw <= 0) continue;
        const hval = hash2D(bx + mask * 3, row, 2500);
        const c = hval < 0.25 ? PAL.plazaBrickHi : hval < 0.5 ? PAL.plazaBrickAlt : hval > 0.78 ? PAL.plazaBrickDark : PAL.plazaBrickMid;
        rect(ctx, bx, y, bw, 3, c);
        // Sunlit top bevel pixel
        rect(ctx, bx, y, Math.max(1, bw - 1), 1, hval > 0.78 ? PAL.plazaBrickMid : PAL.plazaBrickHi);
      }
    }

    // Crisp granite curb trim along open plaza edges
    if (!hasN) { rect(ctx, 0, 0, T, 1, PAL.outWarm); rect(ctx, 0, 1, T, 1, PAL.graniteHi); }
    if (!hasS) { rect(ctx, 0, T - 1, T, 1, PAL.outWarm); rect(ctx, 0, T - 2, T, 1, PAL.graniteDark); }
    if (!hasW) { rect(ctx, 0, 0, 1, T, PAL.outWarm); rect(ctx, 1, 0, 1, T, PAL.graniteHi); }
    if (!hasE) { rect(ctx, T - 1, 0, 1, T, PAL.outWarm); rect(ctx, T - 2, 0, 1, T, PAL.graniteDark); }

    tiles.push(canvas);
  }
  return tiles;
}

/**
 * Bake 16 auto-tile masks for grand Sierra Granite Plaza (Doe Library, Wheeler, Sather Way).
 */
function bakeGranitePlazaAutoTiles() {
  const tiles = [];
  for (let mask = 0; mask < 16; mask++) {
    const { canvas, ctx } = createPixelCanvas(T, T);
    const hasN = (mask & 1) !== 0;
    const hasE = (mask & 2) !== 0;
    const hasS = (mask & 4) !== 0;
    const hasW = (mask & 8) !== 0;

    // 2x2 large Sierra granite slabs per 16x16 tile
    rect(ctx, 0, 0, T, T, PAL.graniteDark);
    const quads = [[0, 0], [8, 0], [0, 8], [8, 8]];
    for (const [qx, qy] of quads) {
      const r = hash2D(qx + mask, qy, 2700);
      const fill = r < 0.35 ? PAL.graniteLight : r > 0.75 ? PAL.graniteMid : PAL.sandLight;
      rect(ctx, qx, qy, 7, 7, fill);
      rect(ctx, qx, qy, 7, 1, PAL.graniteHi);
      rect(ctx, qx, qy, 1, 7, PAL.graniteHi);
    }

    if (!hasN) rect(ctx, 0, 0, T, 1, PAL.outStone);
    if (!hasS) rect(ctx, 0, T - 1, T, 1, PAL.outStone);
    if (!hasW) rect(ctx, 0, 0, 1, T, PAL.outStone);
    if (!hasE) rect(ctx, T - 1, 0, 1, T, PAL.outStone);

    tiles.push(canvas);
  }
  return tiles;
}

/**
 * Bake 16 auto-tile masks for Downtown & Southside asphalt roads with raised curbs.
 */
function bakeAsphaltAutoTiles() {
  const tiles = [];
  for (let mask = 0; mask < 16; mask++) {
    const { canvas, ctx } = createPixelCanvas(T, T);
    const hasN = (mask & 1) !== 0;
    const hasE = (mask & 2) !== 0;
    const hasS = (mask & 4) !== 0;
    const hasW = (mask & 8) !== 0;

    rect(ctx, 0, 0, T, T, PAL.asphaltMid);
    const rng = createRng(3100 + mask * 37);
    for (let y = 0; y < T; y++) {
      for (let x = 0; x < T; x++) {
        const r = rng();
        if (r < 0.12) px(ctx, x, y, PAL.asphaltHi);
        else if (r > 0.86) px(ctx, x, y, PAL.asphaltDark);
      }
    }

    // Crisp sidewalk gutter & curb shadow along road edges
    if (!hasN) { rect(ctx, 0, 0, T, 1, PAL.graniteMid); rect(ctx, 0, 1, T, 1, PAL.asphaltDeep); }
    if (!hasS) { rect(ctx, 0, T - 1, T, 1, PAL.graniteDark); rect(ctx, 0, T - 2, T, 1, PAL.asphaltDeep); }
    if (!hasW) { rect(ctx, 0, 0, 1, T, PAL.graniteMid); rect(ctx, 1, 0, 1, T, PAL.asphaltDeep); }
    if (!hasE) { rect(ctx, T - 1, 0, 1, T, PAL.graniteDark); rect(ctx, T - 2, 0, 1, T, PAL.asphaltDeep); }

    tiles.push(canvas);
  }
  return tiles;
}

function bakeSidewalkTile(variant = 0) {
  const { canvas, ctx } = createPixelCanvas(T, T);
  rect(ctx, 0, 0, T, T, PAL.sandLight);
  // Crisp California sidewalk expansion joints
  rect(ctx, 0, 0, T, 1, PAL.sandHi);
  rect(ctx, 0, 0, 1, T, PAL.sandHi);
  rect(ctx, 0, 8, T, 1, PAL.sandDark);
  rect(ctx, 8, 0, 1, T, PAL.sandDark);
  rect(ctx, 0, T - 1, T, 1, PAL.sandMortar);
  rect(ctx, T - 1, 0, 1, T, PAL.sandMortar);
  if (variant & 1) {
    px(ctx, 4, 4, PAL.sandHi);
    px(ctx, 12, 12, PAL.sandMid);
  }
  return canvas;
}

function bakeCrosswalkTile(horizontal = true) {
  const { canvas, ctx } = createPixelCanvas(T, T);
  rect(ctx, 0, 0, T, T, PAL.asphaltMid);
  if (horizontal) {
    // Crossing a vertical street (stripes run vertically or horizontally across road)
    for (let y = 2; y < T; y += 5) {
      rect(ctx, 1, y, T - 2, 3, PAL.crosswalk);
      rect(ctx, 1, y + 2, T - 2, 1, PAL.graniteMid);
    }
  } else {
    for (let x = 2; x < T; x += 5) {
      rect(ctx, x, 1, 3, T - 2, PAL.crosswalk);
      rect(ctx, x + 2, 1, 1, T - 2, PAL.graniteMid);
    }
  }
  return canvas;
}

function bakeBridgeTile(orientation = 'ns') {
  // Charming Berkeley stone-and-timber arched bridge over Strawberry Creek
  const { canvas, ctx } = createPixelCanvas(T, T);
  if (orientation === 'ns') {
    // Running North-South over an East-West creek
    rect(ctx, 0, 0, T, T, PAL.woodLight);
    for (let y = 0; y < T; y += 4) {
      rect(ctx, 2, y, T - 4, 3, (y % 8 === 0) ? PAL.sandLight : PAL.sandMid);
      rect(ctx, 2, y + 3, T - 4, 1, PAL.sandMortar);
    }
    // Stone bridge rails along west/east edges
    rect(ctx, 0, 0, 2, T, PAL.graniteDark);
    rect(ctx, 0, 0, 1, T, PAL.outStone);
    rect(ctx, 1, 0, 1, T, PAL.graniteHi);
    rect(ctx, T - 2, 0, 2, T, PAL.graniteDark);
    rect(ctx, T - 1, 0, 1, T, PAL.outStone);
    rect(ctx, T - 2, 0, 1, T, PAL.graniteLight);
    // Decorative stone balustrade posts
    rect(ctx, 0, 2, 2, 3, PAL.graniteHi);
    rect(ctx, T - 2, 2, 2, 3, PAL.graniteHi);
    rect(ctx, 0, 11, 2, 3, PAL.graniteHi);
    rect(ctx, T - 2, 11, 2, 3, PAL.graniteHi);
  } else {
    // Running East-West
    rect(ctx, 0, 0, T, T, PAL.sandMid);
    for (let x = 0; x < T; x += 4) {
      rect(ctx, x, 2, 3, T - 4, (x % 8 === 0) ? PAL.sandLight : PAL.sandMid);
      rect(ctx, x + 3, 2, 1, T - 4, PAL.sandMortar);
    }
    rect(ctx, 0, 0, T, 2, PAL.graniteHi);
    rect(ctx, 0, 0, T, 1, PAL.outStone);
    rect(ctx, 0, T - 2, T, 2, PAL.graniteDark);
    rect(ctx, 0, T - 1, T, 1, PAL.outStone);
  }
  return canvas;
}

function bakeStairsTile(vertical = true) {
  const { canvas, ctx } = createPixelCanvas(T, T);
  if (vertical) {
    // Steps ascending north-south
    for (let y = 0; y < T; y += 4) {
      rect(ctx, 0, y, T, 2, PAL.graniteHi);
      rect(ctx, 0, y + 2, T, 1, PAL.graniteMid);
      rect(ctx, 0, y + 3, T, 1, PAL.graniteDeep);
    }
    rect(ctx, 0, 0, 1, T, PAL.outStone);
    rect(ctx, T - 1, 0, 1, T, PAL.outStone);
  } else {
    // Steps ascending east-west (e.g. Charter Hill / Stadium hillside)
    for (let x = 0; x < T; x += 4) {
      rect(ctx, x, 0, 2, T, PAL.graniteHi);
      rect(ctx, x + 2, 0, 1, T, PAL.graniteMid);
      rect(ctx, x + 3, 0, 1, T, PAL.graniteDeep);
    }
    rect(ctx, 0, 0, T, 1, PAL.outStone);
    rect(ctx, 0, T - 1, T, 1, PAL.outStone);
  }
  return canvas;
}

/* ============================================================================
 * 4-FRAME ANIMATED SPARKLING STRAWBERRY CREEK WATER (16-state auto-tiled banks)
 * ========================================================================== */

function bakeWaterAutoTiles() {
  // Returns frames[0..3][mask 0..15]
  const frames = [];
  for (let f = 0; f < 4; f++) {
    const maskTiles = [];
    for (let mask = 0; mask < 16; mask++) {
      const { canvas, ctx } = createPixelCanvas(T, T);
      const hasN = (mask & 1) !== 0;
      const hasE = (mask & 2) !== 0;
      const hasS = (mask & 4) !== 0;
      const hasW = (mask & 8) !== 0;

      // Rich cerulean water body
      rect(ctx, 0, 0, T, T, PAL.waterMid);
      // Subtle deeper current stripe & submerged riverbed pebbles
      rect(ctx, 0, 5, T, 6, PAL.waterDark);
      rect(ctx, 0, 6, T, 4, PAL.waterMid);

      // Submerged smooth creek pebbles (deterministic)
      if ((mask & 5) !== 0) {
        px(ctx, 4, 10, PAL.pebbleB);
        px(ctx, 5, 10, PAL.pebbleA);
        px(ctx, 11, 7, PAL.pebbleB);
      }

      // Animated shimmering flow ripples drifting WEST (east->west creek flow!)
      const shift = (4 - f) * 4;
      for (let r = 0; r < 3; r++) {
        const rx = ((r * 6 + shift) % 14) + 1;
        const ry = 3 + r * 4 + ((f + r) & 1);
        if (ry > 2 && ry < T - 2) {
          rect(ctx, rx, ry, 3, 1, PAL.waterHi);
          if (((f + r) & 1) === 0) {
            px(ctx, rx + 1, ry, PAL.waterSparkle);
          }
        }
      }
      // Crisp animated white sun-glint diamond
      const gx = ((7 + shift) % 12) + 2;
      const gy = 6 + (f & 1) * 3;
      px(ctx, gx, gy, PAL.waterSparkle);
      if (f === 0 || f === 2) px(ctx, gx + 1, gy, PAL.waterFoam);

      // Auto-tiled mossy creek embankments & bank shadows
      if (!hasN) {
        // North bank: overhanging grass + mossy stone bank + dark water shadow lip!
        rect(ctx, 0, 0, T, 2, PAL.grassShade);
        rect(ctx, 0, 1, T, 2, PAL.dirtEdge);
        rect(ctx, 0, 2, T, 1, PAL.outWater);
        rect(ctx, 0, 3, T, 1, PAL.waterDeep);
        // Little bank stones & moss
        rect(ctx, 3, 1, 3, 2, PAL.graniteDark);
        px(ctx, 4, 1, PAL.oakMid);
        rect(ctx, 11, 1, 3, 2, PAL.graniteDark);
        // Animated foam tick along north shore
        px(ctx, (2 + f * 3) % 14, 3, PAL.waterFoam);
      }
      if (!hasS) {
        rect(ctx, 0, T - 2, T, 2, PAL.dirtDark);
        rect(ctx, 0, T - 1, T, 1, PAL.grassShade);
        rect(ctx, 0, T - 3, T, 1, PAL.waterFoam);
        rect(ctx, 5, T - 2, 3, 1, PAL.graniteMid);
      }
      if (!hasW) {
        rect(ctx, 0, 0, 2, T, PAL.dirtEdge);
        rect(ctx, 2, 0, 1, T, PAL.waterDeep);
      }
      if (!hasE) {
        rect(ctx, T - 2, 0, 2, T, PAL.dirtEdge);
        rect(ctx, T - 3, 0, 1, T, PAL.waterDeep);
      }

      maskTiles.push(canvas);
    }
    frames.push(maskTiles);
  }
  return frames;
}

/* ============================================================================
 * GROUND DECOR OVERLAYS (Poppies, Wildflowers, Pebbles, Clover, Leaves, Ferns)
 * ========================================================================== */

function bakeDecorOverlays() {
  const overlays = {};

  // POPPY_PATCH (2 frames for subtle California breeze!)
  overlays[DECOR.POPPY_PATCH] = [0, 1].map((f) => {
    const { canvas, ctx } = createPixelCanvas(T, T);
    const pts = [[3, 5], [10, 4], [6, 11], [12, 10]];
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      const sw = ((i + f) & 1) ? 1 : 0;
      px(ctx, x, y + 2, PAL.oakDark);
      px(ctx, x + 1, y + 1, PAL.oakMid);
      px(ctx, x + sw - 1, y, PAL.poppyDark);
      px(ctx, x + sw, y, PAL.poppyMid);
      px(ctx, x + sw, y - 1, PAL.poppyHi);
    }
    return canvas;
  });

  // WILDFLOWER (2 frames: lavender, pink, white & gold)
  overlays[DECOR.WILDFLOWER] = [0, 1].map((f) => {
    const { canvas, ctx } = createPixelCanvas(T, T);
    const pts = [
      [3, 4, PAL.lavenderHi, PAL.lavenderMid],
      [11, 6, PAL.flowerWhite, PAL.calGold],
      [5, 12, PAL.flowerPink, PAL.blossomDark],
      [12, 12, PAL.poppyHi, PAL.poppyMid],
    ];
    for (let i = 0; i < pts.length; i++) {
      const [x, y, hi, mid] = pts[i];
      const sw = ((i + f) & 1) ? 1 : 0;
      px(ctx, x, y + 1, PAL.oakDark);
      px(ctx, x + sw, y, mid);
      px(ctx, x + sw, y - 1, hi);
    }
    return canvas;
  });

  // PEBBLES
  overlays[DECOR.PEBBLES] = (() => {
    const { canvas, ctx } = createPixelCanvas(T, T);
    rect(ctx, 3, 5, 3, 2, PAL.graniteDark); px(ctx, 3, 5, PAL.graniteHi);
    rect(ctx, 10, 9, 3, 2, PAL.graniteMid); px(ctx, 10, 9, PAL.graniteHi);
    rect(ctx, 6, 12, 2, 1, PAL.graniteDark);
    return [canvas];
  })();

  // CLOVER
  overlays[DECOR.CLOVER] = (() => {
    const { canvas, ctx } = createPixelCanvas(T, T);
    const pts = [[4, 4], [11, 5], [7, 11], [12, 13]];
    for (const [x, y] of pts) {
      px(ctx, x, y, PAL.oakDark);
      px(ctx, x - 1, y - 1, PAL.gladeHi);
      px(ctx, x + 1, y - 1, PAL.grassLight);
      px(ctx, x, y + 1, PAL.gladeSun);
    }
    return [canvas];
  })();

  // FALL_LEAVES (warm golden oak leaves on paths/grass)
  overlays[DECOR.FALL_LEAVES] = (() => {
    const { canvas, ctx } = createPixelCanvas(T, T);
    px(ctx, 3, 4, PAL.poppyMid); px(ctx, 4, 5, PAL.roofMid);
    px(ctx, 11, 7, PAL.calGold); px(ctx, 10, 8, PAL.poppyDark);
    px(ctx, 5, 12, PAL.roofLight); px(ctx, 12, 13, PAL.poppyMid);
    return [canvas];
  })();

  // SHADE_FERN (woodland redwood ferns along Strawberry Creek)
  overlays[DECOR.SHADE_FERN] = (() => {
    const { canvas, ctx } = createPixelCanvas(T, T);
    const cx = 8, cy = 10;
    for (const [dx, dy] of [[-4, -2], [-2, -4], [0, -5], [2, -4], [4, -2], [-3, 1], [3, 1]]) {
      px(ctx, cx + Math.round(dx * 0.5), cy + Math.round(dy * 0.5), PAL.redwoodLeafDark);
      px(ctx, cx + dx, cy + dy, PAL.redwoodLeafHi);
    }
    px(ctx, cx, cy, PAL.redwoodLeafDeep);
    return [canvas];
  })();

  return overlays;
}

/* ============================================================================
 * PUBLIC TILESET BUILDER + STATIC TERRAIN PRE-BAKER
 * ========================================================================== */

export function createTileset() {
  const groundGrass = Array.from({ length: 8 }, (_, i) => bakeGrassVariant(i, 'normal'));
  const groundLush = Array.from({ length: 6 }, (_, i) => bakeGrassVariant(i, 'lush'));
  const groundClover = Array.from({ length: 6 }, (_, i) => bakeGrassVariant(i, 'clover'));
  const groundHill = Array.from({ length: 6 }, (_, i) => bakeGrassVariant(i, 'hill'));
  const groundSoil = Array.from({ length: 4 }, (_, i) => bakeSoilVariant(i));
  const stadiumLight = bakeStadiumTurf(true);
  const stadiumDark = bakeStadiumTurf(false);

  const dirtAuto = bakeDirtAutoTiles();
  const cobbleAuto = bakeCobbleAutoTiles();
  const brickAuto = bakeBrickPlazaAutoTiles();
  const graniteAuto = bakeGranitePlazaAutoTiles();
  const asphaltAuto = bakeAsphaltAutoTiles();
  const sidewalks = [bakeSidewalkTile(0), bakeSidewalkTile(1)];
  const crosswalkH = bakeCrosswalkTile(true);
  const crosswalkV = bakeCrosswalkTile(false);
  const bridgeNS = bakeBridgeTile('ns');
  const bridgeEW = bakeBridgeTile('ew');
  const stairsV = bakeStairsTile(true);
  const stairsH = bakeStairsTile(false);

  const waterFrames = bakeWaterAutoTiles();
  const decorOverlays = bakeDecorOverlays();

  /** Check whether a tile participates in same-group auto-tiling. */
  function samePathGroup(paths, w, h, tx, ty, type) {
    if (tx < 0 || ty < 0 || tx >= w || ty >= h) return true;
    const p = paths[ty * w + tx];
    if (type === PATH.ASPHALT) {
      return p === PATH.ASPHALT || p === PATH.CROSSWALK_H || p === PATH.CROSSWALK_V;
    }
    if (type === PATH.BRICK_PLAZA || type === PATH.GRANITE_PLAZA) {
      return p === type || p === PATH.STAIRS || p === PATH.BRIDGE;
    }
    if (type === PATH.DIRT_PATH) {
      return p !== PATH.NONE;
    }
    return p === type;
  }

  function waterMaskAt(water, w, h, tx, ty) {
    let m = 0;
    const isW = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return true;
      return water[y * w + x] !== WATER.NONE;
    };
    if (isW(tx, ty - 1)) m |= 1;
    if (isW(tx + 1, ty)) m |= 2;
    if (isW(tx, ty + 1)) m |= 4;
    if (isW(tx - 1, ty)) m |= 8;
    return m;
  }

  /**
   * Pre-bake the entire static world ground, auto-tiled paths, roads, bridges,
   * stairs, stadium turf lines, and hillside stone retaining cliffs onto one
   * crisp offscreen canvas for blazing 60 FPS single-blit rendering!
   */
  function bakeWorldTerrainCanvas(worldMap) {
    const w = worldMap.width;
    const h = worldMap.height;
    const { canvas, ctx } = createPixelCanvas(w * T, h * T);

    const { ground, paths, water, decor, elevation } = worldMap;

    // 1. Base Ground Layer
    for (let ty = 0; ty < h; ty++) {
      for (let tx = 0; tx < w; tx++) {
        const idx = ty * w + tx;
        const g = ground[idx];
        const hv = Math.floor(hash2D(tx, ty, 777) * 1000);
        let tile;
        if (g === GROUND.GRASS_LUSH) tile = groundLush[hv % groundLush.length];
        else if (g === GROUND.GRASS_CLOVER) tile = groundClover[hv % groundClover.length];
        else if (g === GROUND.HILL_GRASS) tile = groundHill[hv % groundHill.length];
        else if (g === GROUND.SOIL) tile = groundSoil[hv % groundSoil.length];
        else if (g === GROUND.STADIUM_TURF) tile = (tx & 1) ? stadiumLight : stadiumDark;
        else tile = groundGrass[hv % groundGrass.length];

        ctx.drawImage(tile, tx * T, ty * T);
      }
    }

    // 2. Smooth Hillside Stone Terracing / Retaining Cliffs where elevation steps up!
    if (elevation) {
      for (let ty = 0; ty < h - 1; ty++) {
        for (let tx = 0; tx < w; tx++) {
          const idx = ty * w + tx;
          const e = elevation[idx];
          const eSouth = elevation[(ty + 1) * w + tx];
          const p = paths[idx];
          const pSouth = paths[(ty + 1) * w + tx];
          const isWaterHere = water[idx] !== WATER.NONE || water[(ty + 1) * w + tx] !== WATER.NONE;
          // Only draw decorative stone cliff lip on natural/hill edges (never blocking roads or stairs)
          if (e > eSouth && !isWaterHere && p === PATH.NONE && pSouth === PATH.NONE) {
            const px0 = tx * T;
            const py0 = (ty + 1) * T - 6;
            // Cozy Stardew terraced stone retaining edge with grassy lip
            rect(ctx, px0, py0, T, 2, PAL.grassShade);
            rect(ctx, px0, py0 + 2, T, 4, PAL.graniteDark);
            rect(ctx, px0 + 1, py0 + 2, 6, 3, PAL.graniteMid);
            rect(ctx, px0 + 9, py0 + 2, 6, 3, PAL.graniteMid);
            rect(ctx, px0, py0 + 5, T, 1, PAL.outStone);
            rect(ctx, px0, py0 + 6, T, 2, 'rgba(34, 24, 20, 0.22)');
          }
        }
      }
    }

    // 3. Auto-Tiled Path, Plaza, Road, Crosswalk & Stairs Layer
    for (let ty = 0; ty < h; ty++) {
      for (let tx = 0; tx < w; tx++) {
        const idx = ty * w + tx;
        const p = paths[idx];
        if (p === PATH.NONE || p === PATH.BRIDGE) continue;

        let mask = 0;
        if (samePathGroup(paths, w, h, tx, ty - 1, p)) mask |= 1;
        if (samePathGroup(paths, w, h, tx + 1, ty, p)) mask |= 2;
        if (samePathGroup(paths, w, h, tx, ty + 1, p)) mask |= 4;
        if (samePathGroup(paths, w, h, tx - 1, ty, p)) mask |= 8;

        const px0 = tx * T;
        const py0 = ty * T;

        if (p === PATH.DIRT_PATH) {
          ctx.drawImage(dirtAuto[mask], px0, py0);
        } else if (p === PATH.COBBLE) {
          ctx.drawImage(cobbleAuto[mask], px0, py0);
        } else if (p === PATH.BRICK_PLAZA) {
          ctx.drawImage(brickAuto[mask], px0, py0);
        } else if (p === PATH.GRANITE_PLAZA) {
          ctx.drawImage(graniteAuto[mask], px0, py0);
        } else if (p === PATH.ASPHALT) {
          ctx.drawImage(asphaltAuto[mask], px0, py0);
          // Subtle dashed yellow center lane markings along wide Shattuck / Oxford / Bancroft corridors
          const hasW = (mask & 8) !== 0;
          const hasE = (mask & 2) !== 0;
          const hasN = (mask & 1) !== 0;
          const hasS = (mask & 4) !== 0;
          if (hasW && hasE && hasN && hasS) {
            const nAsph = paths[(ty - 1) * w + tx] === PATH.ASPHALT;
            const sAsph = paths[(ty + 1) * w + tx] === PATH.ASPHALT;
            const wAsph = paths[ty * w + (tx - 1)] === PATH.ASPHALT;
            const eAsph = paths[ty * w + (tx + 1)] === PATH.ASPHALT;
            // Vertical road center dash
            if (nAsph && sAsph && !wAsph && eAsph && (ty % 2 === 0)) {
              rect(ctx, px0 + T - 1, py0 + 4, 1, 8, PAL.roadYellow);
            }
            // Horizontal road center dash
            if (wAsph && eAsph && !nAsph && sAsph && (tx % 2 === 0)) {
              rect(ctx, px0 + 4, py0 + T - 1, 8, 1, PAL.roadYellow);
            }
          }
        } else if (p === PATH.SIDEWALK) {
          ctx.drawImage(sidewalks[(tx + ty) & 1], px0, py0);
        } else if (p === PATH.CROSSWALK_H) {
          ctx.drawImage(crosswalkH, px0, py0);
        } else if (p === PATH.CROSSWALK_V) {
          ctx.drawImage(crosswalkV, px0, py0);
        } else if (p === PATH.STAIRS) {
          // Orient stairs vertically or horizontally based on adjacent stairs/elevation
          const horiz = (tx > 0 && elevation && elevation[idx] !== elevation[idx - 1]);
          ctx.drawImage(horiz ? stairsH : stairsV, px0, py0);
        }
      }
    }

    // 3b. TRUE-TO-LIFE SWEEPING MEMORIAL GLADE EMERALD OVAL BOWL LAWN!
    // Renders an unbroken, smoothly curved manicured emerald bowl directly north of Doe Library
    // with sunlit contour shading, subtle diagonal mowed-lawn sheen, smooth curved granite curb
    // & perimeter walkway (ZERO choppy square tiles or sidewalks cutting across the grass!).
    if (worldMap.gladeOval) {
      const go = worldMap.gladeOval;
      const gx = (go.cx + 0.5) * T;
      const gy = (go.cy + 0.5) * T;
      const rx = Math.max(4 * T, (go.rx || 13) * T);
      const ry = Math.max(3 * T, (go.ry || 7.5) * T);
      const padOuter = Math.ceil(T * 2.2);
      const x0 = Math.max(0, Math.floor(gx - rx - padOuter));
      const x1 = Math.min(w * T - 1, Math.ceil(gx + rx + padOuter));
      const y0 = Math.max(0, Math.floor(gy - ry - padOuter));
      const y1 = Math.min(h * T - 1, Math.ceil(gy + ry + padOuter));

      // Subtle 4x4 Bayer threshold for organic Stardew pixel contour dithering
      const bayerAt = (px0, py0) => {
        const mx = px0 & 3;
        const my = py0 & 3;
        return ((mx & 1) * 8 + (my & 1) * 4 + ((mx >> 1) & 1) * 2 + ((my >> 1) & 1)) / 16;
      };

      // Emerald bowl ramp: sunlit northern slope -> manicured mid -> lush southern shade
      const bowlRamp = ['#99de5d', '#88cf4e', '#76bf44', '#69b23d', '#5aa136'];

      for (let py = y0; py <= y1; py++) {
        const ndy = (py - gy) / ry;
        const ndy2 = ndy * ndy;
        for (let px0 = x0; px0 <= x1; px0++) {
          const ndx = (px0 - gx) / rx;
          const d = Math.sqrt(ndx * ndx + ndy2);
          if (d > 1.15) continue;

          if (d <= 0.965) {
            // INSIDE THE UNBROKEN EMERALD OVAL BOWL!
            // Gentle sunlit slope rising north (ndy < 0 = brighter golden-emerald; ndy > 0 = plush deep emerald)
            const slope = (ndy + 1) * 0.5; // 0 north -> 1 south
            const bowlDepth = (1 - d * d) * 0.12;
            const mowStripe = (Math.floor((px0 + py * 0.65) / 14) & 1) === 0 ? -0.14 : 0.12;
            const micro = (hash2D(px0 >> 1, py >> 1, 9101) - 0.5) * 0.14;
            const val = Math.max(0, Math.min(0.999, 0.24 + slope * 0.56 - bowlDepth + mowStripe + micro));
            const scaled = val * (bowlRamp.length - 1);
            const idx0 = Math.floor(scaled);
            const frac = scaled - idx0;
            const chosen = (frac > bayerAt(px0, py)) ? Math.min(bowlRamp.length - 1, idx0 + 1) : idx0;

            let col = bowlRamp[chosen];
            // Soft cast shadow tucked right inside the north granite curb lip
            if (d > 0.935 && ndy < -0.15) {
              col = '#4c8c30';
            }
            ctx.fillStyle = col;
            ctx.fillRect(px0, py, 1, 1);

            // Delicate sunlit grass blade tufts (very light & airy!)
            if (((px0 * 7 + py * 13) & 31) === 0 && hash2D(px0, py, 9102) < 0.26) {
              ctx.fillStyle = ndy < 0.2 ? '#aae86b' : '#85cc4e';
              ctx.fillRect(px0, py, 1, 1);
              if (py > y0) ctx.fillRect(px0, py - 1, 1, 1);
            }
            // Tiny clover & wildflower accents ONLY near outer grassy rim (0.88..0.95)
            if (d > 0.88 && d < 0.95 && hash2D(px0, py, 9103) < 0.008) {
              const fc = hash2D(px0, py, 9104);
              ctx.fillStyle = fc < 0.45 ? PAL.poppyHi : fc < 0.78 ? PAL.creamHi : PAL.lavenderHi;
              ctx.fillRect(px0, py, 2, 1);
              ctx.fillRect(px0, py - 1, 1, 1);
            }
          } else if (d <= 1.008) {
            // SMOOTH CURVED SIERRA GRANITE CURB LIP RING!
            const isOuterLine = d > 0.996;
            const isInnerLine = d < 0.975;
            const sunlit = (ndx * 0.4 + ndy) < 0.15;
            ctx.fillStyle = isOuterLine || isInnerLine
              ? PAL.outStone
              : sunlit ? PAL.graniteHi : PAL.graniteMid;
            ctx.fillRect(px0, py, 1, 1);
          } else if (d <= 1.135) {
            // SMOOTH CURVED PERIMETER WALKWAY COLLAR AROUND THE OVAL (eliminates jagged corners!)
            const tileX = Math.floor(px0 / T);
            const tileY = Math.floor(py / T);
            const pHere = (tileX >= 0 && tileY >= 0 && tileX < w && tileY < h) ? paths[tileY * w + tileX] : PATH.NONE;
            const isCurbEdge = d > 1.124;
            if (pHere === PATH.NONE || pHere === PATH.COBBLE || pHere === PATH.GRANITE_PLAZA || pHere === PATH.DIRT_PATH) {
              if (isCurbEdge) {
                ctx.fillStyle = PAL.graniteDark;
              } else {
                const joint = ((px0 % 10) === 0 || (py % 10) === 0);
                const r = hash2D(Math.floor(px0 / 10), Math.floor(py / 10), 9110);
                ctx.fillStyle = joint
                  ? PAL.sandMortar
                  : r < 0.38 ? PAL.graniteLight : r > 0.74 ? PAL.sandMid : PAL.sandLight;
              }
              ctx.fillRect(px0, py, 1, 1);
            }
          }
        }
      }

      // Smooth Southern Granite Plaza Landing directly in front (north) of Doe Library framing the Bronze UC Seal!
      const sealLm = (worldMap.landmarks || []).find((l) => l.id === 'uc_seal');
      if (sealLm) {
        const scx = (sealLm.tx + (sealLm.w || 2) * 0.5) * T;
        const scy = (sealLm.ty + (sealLm.h || 2) * 0.5) * T;
        const lx0 = Math.max(0, Math.floor(scx - 42));
        const lx1 = Math.min(w * T - 1, Math.ceil(scx + 42));
        const ly0 = Math.max(0, Math.floor(scy - 22));
        const ly1 = Math.min(h * T - 1, Math.ceil(scy + 24));
        for (let py = ly0; py <= ly1; py++) {
          for (let px0 = lx0; px0 <= lx1; px0++) {
            const ed = Math.hypot((px0 - scx) / 40, (py - scy) / 22);
            if (ed <= 1.0) {
              const rim = ed > 0.93;
              const seam = ((px0 % 8) === 0 || (py % 8) === 0);
              ctx.fillStyle = rim ? PAL.graniteDark : seam ? PAL.graniteMid : PAL.graniteLight;
              ctx.fillRect(px0, py, 1, 1);
            }
          }
        }
      }
    }

    // 4. Static Decor (pebbles, clover, fall leaves, shade ferns; skip inner Glade oval so bowl stays pristine!)
    const isInsideGladeBowl = (tx, ty) => {
      if (!worldMap.gladeOval) return false;
      const go = worldMap.gladeOval;
      const ndx = (tx - go.cx) / Math.max(1, go.rx);
      const ndy = (ty - go.cy) / Math.max(1, go.ry);
      return Math.hypot(ndx, ndy) < 0.90;
    };

    for (let ty = 0; ty < h; ty++) {
      for (let tx = 0; tx < w; tx++) {
        if (isInsideGladeBowl(tx, ty)) continue;
        const idx = ty * w + tx;
        const d = decor[idx];
        if (d === DECOR.PEBBLES || d === DECOR.CLOVER || d === DECOR.FALL_LEAVES || d === DECOR.SHADE_FERN) {
          const list = decorOverlays[d];
          if (list && list[0]) {
            ctx.drawImage(list[0], tx * T, ty * T);
          }
        }
      }
    }

    // 5. Stamp frame-0 creek water into static map too, and pre-collect animated tiles for super-fast dynamic pass!
    const animatedWaterTiles = [];
    const animatedDecorTiles = [];
    const bridgeTiles = [];

    for (let ty = 0; ty < h; ty++) {
      for (let tx = 0; tx < w; tx++) {
        const idx = ty * w + tx;
        const wt = water[idx];
        const pt = paths[idx];
        const dt = decor[idx];

        if (wt !== WATER.NONE) {
          const wMask = waterMaskAt(water, w, h, tx, ty);
          ctx.drawImage(waterFrames[0][wMask], tx * T, ty * T);
          animatedWaterTiles.push({ tx, ty, mask: wMask, isBridge: pt === PATH.BRIDGE });
        }
        if (pt === PATH.BRIDGE) {
          // Determine orientation: if water is left/right, bridge spans north-south!
          const wLeft = tx > 0 && water[ty * w + (tx - 1)] !== WATER.NONE;
          const wRight = tx < w - 1 && water[ty * w + (tx + 1)] !== WATER.NONE;
          const orient = (wLeft || wRight) ? 'ns' : 'ew';
          ctx.drawImage(orient === 'ns' ? bridgeNS : bridgeEW, tx * T, ty * T);
          bridgeTiles.push({ tx, ty, orient });
        }
        if ((dt === DECOR.POPPY_PATCH || dt === DECOR.WILDFLOWER) && !isInsideGladeBowl(tx, ty)) {
          animatedDecorTiles.push({ tx, ty, type: dt });
        }
      }
    }

    return {
      canvas,
      animatedWaterTiles,
      animatedDecorTiles,
      bridgeTiles,
    };
  }

  /**
   * Draw animated water ripples, bridges over animated water, and swaying California poppies
   * ONLY inside the currently visible tile rectangle!
   */
  function drawAnimatedTerrainInView(ctx, terrainBake, startTx, startTy, endTx, endTy, time) {
    const waterFrame = Math.floor(time * 3.2) & 3;
    const flowerFrame = Math.floor(time * 1.8) & 1;

    // Animated Strawberry Creek tiles inside viewport
    const waters = terrainBake.animatedWaterTiles;
    for (let i = 0; i < waters.length; i++) {
      const wt = waters[i];
      if (wt.tx < startTx || wt.tx > endTx || wt.ty < startTy || wt.ty > endTy) continue;
      ctx.drawImage(waterFrames[waterFrame][wt.mask], wt.tx * T, wt.ty * T);
    }

    // Re-stamp bridges cleanly on top of animated creek water!
    const bridges = terrainBake.bridgeTiles;
    for (let i = 0; i < bridges.length; i++) {
      const br = bridges[i];
      if (br.tx < startTx || br.tx > endTx || br.ty < startTy || br.ty > endTy) continue;
      ctx.drawImage(br.orient === 'ns' ? bridgeNS : bridgeEW, br.tx * T, br.ty * T);
    }

    // Swaying California Golden Poppies & Wildflowers
    const decors = terrainBake.animatedDecorTiles;
    for (let i = 0; i < decors.length; i++) {
      const d = decors[i];
      if (d.tx < startTx || d.tx > endTx || d.ty < startTy || d.ty > endTy) continue;
      const list = decorOverlays[d.type];
      if (list) {
        const f = (flowerFrame + ((d.tx + d.ty) & 1)) % list.length;
        ctx.drawImage(list[f], d.tx * T, d.ty * T);
      }
    }
  }

  return {
    bakeWorldTerrainCanvas,
    drawAnimatedTerrainInView,
  };
}
