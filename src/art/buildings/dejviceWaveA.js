// Dejvická Valley — wave-A + notable non-slice art pack (T4)
// Themed procedural builders for the visually notable buildings beyond the four
// slice buildings: the 14 wave-A expansion records (docs/contract/wave-a.json)
// plus the notable v1 non-slice buildings (VŠCHT, rektorát, the two menzas,
// hotel international). Remaining buildings keep the neutral fallback in
// buildings.js. All geometry derives from the frozen contract footprint
// (b.tx/ty/w/h → 16px tiles); palettes are fixed per building kind — no
// Math.random, no image assets, fully deterministic.

import {
  PAL,
  px,
  rect,
  box,
  pixelEllipse,
  drawGroundShadow,
  drawGraniteWall,
  drawBrickWall,
  drawTiledRoof,
  drawWindow,
  drawAwning,
  drawCenteredPixelText,
  hash2D,
} from '../palette.js';

import {
  makeBuildingCanvases,
  drawDoor,
  drawSignboard,
  drawPixelSign,
  drawColumn,
  drawArchedWindow,
  drawPediment,
  drawCornice,
  drawStairs,
  drawEavesShadow,
  drawWarmGlow,
  drawStuccoWall,
} from './helpers.js';

function centerX(g) {
  return g.ox + g.fw / 2;
}

// Night window scatter: deterministic per (building seed, column, row).
function litBy(seed, i, row, threshold = 0.45) {
  return hash2D(i * 7 + 3, row * 13 + 5, seed) > threshold;
}

/**
 * ÚOCHB — Institute of Organic Chemistry and Biochemistry AV ČR (5x4, research).
 * Art notes: cool grey-blue lab block, flat roof, horizontal ribbon windows,
 * rooftop vent stacks, small ÚOCHB plaque; cooler than the warm dorm quarter.
 */
function bakeUochbLab(b) {
  const g = makeBuildingCanvases(b, 30, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = centerX(g);

  drawGroundShadow(ctx, ox - 2, oy + fh - 6, fw + 4, 12, 0.32);

  // Flat roof slab with gravel tone + three vent stacks
  box(ctx, ox - 2, oy - 10, fw + 4, 10, '#6b7784', PAL.outSlate);
  rect(ctx, ox - 2, oy - 10, fw + 4, 1, '#8d99a6');
  for (let i = 0; i < 3; i++) {
    const vx = ox + 10 + i * 28;
    box(ctx, vx, oy - 16, 8, 8, '#57626f', PAL.outSlate);
    rect(ctx, vx, oy - 16, 8, 2, '#3f4854');
  }

  // Pale concrete façade, cool grey-blue
  box(ctx, ox, oy, fw, fh, '#a8b2bd', PAL.outSlate);
  rect(ctx, ox, oy + fh - 5, fw, 5, '#8b95a1');
  rect(ctx, ox, oy + fh - 5, fw, 1, '#c2cad3');

  // Two horizontal ribbon-window bands
  for (let row = 0; row < 2; row++) {
    const ry = oy + 8 + row * 16;
    rect(ctx, ox + 6, ry, fw - 12, 6, PAL.winDayMid);
    rect(ctx, ox + 6, ry, fw - 12, 1, PAL.winDayHi);
    for (let x = ox + 10; x < ox + fw - 10; x += 8) rect(ctx, x, ry, 1, 6, PAL.outSlate);
    if (row === 0) rect(nctx, ox + 6, ry, fw - 12, 6, PAL.winNightMid);
  }

  // ÚOCHB plaque over the entrance
  box(ctx, cx - 18, oy + fh - 27, 36, 9, PAL.charcoalDark, PAL.outSlate);
  drawCenteredPixelText(ctx, 'UOCHB', cx - 17, oy + fh - 25, 34, PAL.creamHi, 1);

  drawDoor(ctx, nctx, cx - 10, oy + fh - 16, 20, 16, { doubleDoor: true, glass: true });
  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * Dům armády — Palác Bajkal (3x2, culture). Art notes: monumental neoclassical
 * façade with pilasters, a corner dome and a cinema-style marquee on the
 * plaza's west edge.
 */
function bakeDumArmady(b) {
  const g = makeBuildingCanvases(b, 42, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = centerX(g);

  drawGroundShadow(ctx, ox - 2, oy + fh - 6, fw + 4, 12, 0.34);

  // Pale stucco block
  box(ctx, ox, oy, fw, fh, PAL.creamMid, PAL.outWarm);
  drawStuccoWall(ctx, ox + 1, oy + 1, fw - 2, fh - 2, PAL.creamMid, PAL.creamHi, PAL.creamDark, 881);

  // Cornice + corner dome (patina copper) with finial
  drawCornice(ctx, ox - 2, oy - 5, fw + 4, 5, { hi: PAL.creamHi, mid: PAL.creamMid, dark: PAL.creamDark, outline: PAL.outWarm });
  pixelEllipse(ctx, ox + fw - 12, oy - 13, 10, 9, '#7fae9a', 1);
  pixelEllipse(ctx, ox + fw - 12, oy - 13, 5, 4, '#a5cfc0');
  rect(ctx, ox + fw - 13, oy - 26, 2, 8, PAL.patinaDeep);
  px(ctx, ox + fw - 12, oy - 27, PAL.patinaHi);

  // Corinthian pilasters
  for (let i = 0; i < 3; i++) {
    drawColumn(ctx, ox + 4 + i * 18, oy + 4, 4, fh - 8, {
      hi: PAL.creamHi, light: PAL.creamMid, mid: PAL.creamDark, dark: '#c9b98f', outline: PAL.outWarm, order: 'corinthian',
    });
  }

  // Upper windows flanking the marquee
  for (let i = 0; i < 2; i++) {
    drawWindow(ctx, nctx, ox + 12 + i * 18, oy + 3, 7, 8, { lit: true, warmColor: PAL.winNightMid });
  }

  // Cinema marquee over the entrance
  drawPixelSign(ctx, nctx, cx - 13, oy + fh - 21, 26, 7, 'BAJKAL', {
    bg: '#5d1f28', fg: PAL.calGoldHi, neonBorder: PAL.winNightHi,
  });
  drawWarmGlow(nctx, cx, oy + fh - 10, 16, 7, PAL.winNightHi, 0.4);

  drawDoor(ctx, nctx, cx - 8, oy + fh - 10, 16, 10, { arched: true });
  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * Stará čistírna odpadních vod (3x2, culture). Art notes: long red-brick
 * engine hall with arched windows, a tall chimney and exposed iron pipes;
 * national monument, now a museum.
 */
function bakeStaraCistirna(b) {
  const g = makeBuildingCanvases(b, 46, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = centerX(g);

  drawGroundShadow(ctx, ox - 2, oy + fh - 6, fw + 4, 12, 0.34);

  // Red-brick engine hall
  box(ctx, ox, oy, fw, fh, PAL.brickMid, PAL.outBrick);
  drawBrickWall(ctx, ox + 1, oy + 1, fw - 2, fh - 2, 'red', 4077);
  rect(ctx, ox - 1, oy - 3, fw + 2, 3, PAL.brickHi);

  // Tall brick chimney with cap
  box(ctx, ox + fw - 16, oy - 30, 10, 30, '#8a4a3c', PAL.outDark);
  rect(ctx, ox + fw - 18, oy - 31, 14, 3, '#5f332a');
  rect(ctx, ox + fw - 12, oy - 30, 1, 30, '#a3604f');

  // Arched hall windows
  for (let i = 0; i < 3; i++) {
    drawArchedWindow(ctx, nctx, ox + 6 + i * 14, oy + 9, 8, 11, { lit: i !== 1, keystone: PAL.brickHi });
  }

  // Exposed iron pipes with rivets
  rect(ctx, ox + 3, oy + fh - 7, fw - 22, 3, '#4a3b32');
  for (let x = ox + 6; x < ox + fw - 20; x += 6) px(ctx, x, oy + fh - 7, '#6b564a');
  rect(ctx, ox + 5, oy + 3, 3, fh - 10, '#4a3b32');

  drawSignboard(ctx, nctx, ox + 6, oy - 11, 26, 8, 'MUZEUM', PAL.brickDark, PAL.creamHi, PAL.outDark);
  drawDoor(ctx, nctx, cx - 7, oy + fh - 12, 14, 12, { arched: true, doubleDoor: true });
  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * Husův sbor (2x2, culture). Art notes: red-brick neo-Gothic church and
 * college with a tall pointed window and a small bell tower; heritage-listed.
 */
function bakeHusuvSbor(b) {
  const g = makeBuildingCanvases(b, 48, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  drawGroundShadow(ctx, ox - 2, oy + fh - 6, fw + 4, 12, 0.34);

  // Brick nave
  box(ctx, ox, oy, fw, fh, PAL.brickMid, PAL.outBrick);
  drawBrickWall(ctx, ox + 1, oy + 1, fw - 2, fh - 2, 'red', 2648);

  // Bell tower with gothic spire
  box(ctx, ox + 1, oy - 26, 12, 26, PAL.brickMid, PAL.outBrick);
  rect(ctx, ox + 4, oy - 20, 2, 6, PAL.charcoalDark);
  rect(ctx, ox + 8, oy - 20, 2, 6, PAL.charcoalDark);
  for (let r = 0; r < 11; r++) {
    const half = Math.max(0, 5 - Math.floor((r * 5) / 11));
    rect(ctx, ox + 7 - half, oy - 27 - r, half * 2 + 1, 1, r % 3 === 0 ? PAL.slateMid : PAL.slateDark);
  }
  rect(ctx, ox + 7, oy - 41, 1, 4, PAL.patinaDeep);
  px(ctx, ox + 6, oy - 40, PAL.patinaDeep);
  px(ctx, ox + 8, oy - 40, PAL.patinaDeep);

  // Tall pointed window + arched portal
  drawArchedWindow(ctx, nctx, ox + 16, oy + 5, 9, 13, { lit: true, keystone: PAL.brickHi });
  drawWarmGlow(nctx, ox + 20, oy + 11, 9, 7, PAL.winNightHi, 0.4);

  drawDoor(ctx, nctx, ox + 10, oy + fh - 14, 12, 14, { arched: true, doubleDoor: true });
  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * Kostel svatého Vojtěcha (2x1, culture). Art notes: brick seminary basilica
 * front with a rose window and copper-green roof; a tall thin landmark.
 */
function bakeSvatyVojtech(b) {
  const g = makeBuildingCanvases(b, 54, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = centerX(g);

  drawGroundShadow(ctx, ox - 2, oy + fh - 6, fw + 4, 12, 0.34);

  // Basilica front rises well above the 1-tile footprint row
  box(ctx, ox, oy - 22, fw, fh + 22, PAL.brickMid, PAL.outBrick);
  drawBrickWall(ctx, ox + 1, oy - 21, fw - 2, fh + 20, 'red', 2855);

  // Copper gable roof + side copper edges
  drawPediment(ctx, cx, oy - 36, fw - 2, 14, { trim: PAL.patinaMid, fill: PAL.brickMid, shadow: PAL.brickDark, outline: PAL.outBrick });
  rect(ctx, ox - 2, oy - 22, 2, fh + 20, PAL.patinaMid);
  rect(ctx, ox + fw, oy - 22, 2, fh + 20, PAL.patinaMid);
  rect(ctx, ox - 2, oy - 23, fw + 4, 2, PAL.patinaHi);

  // Rose window with spokes
  pixelEllipse(ctx, cx, oy - 10, 6, 6, PAL.patinaDark);
  pixelEllipse(ctx, cx, oy - 10, 4, 4, PAL.winDayMid);
  px(ctx, cx - 3, oy - 10, PAL.patinaHi); px(ctx, cx + 3, oy - 10, PAL.patinaHi);
  px(ctx, cx, oy - 13, PAL.patinaHi); px(ctx, cx, oy - 7, PAL.patinaHi);
  drawWarmGlow(nctx, cx, oy - 10, 8, 8, PAL.winNightHi, 0.5);

  // Side arched windows + portal
  drawArchedWindow(ctx, nctx, ox + 3, oy + 2, 6, 8, { lit: true });
  drawArchedWindow(ctx, nctx, ox + fw - 9, oy + 2, 6, 8, { lit: false });
  drawDoor(ctx, nctx, cx - 6, oy + fh - 12, 12, 12, { arched: true });
  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * Nádraží Praha-Dejvice (3x1, transit). Art notes: small ochre station hall
 * with a clock, tiled roof and a short platform canopy — heavy-rail sibling
 * of the metro entrance.
 */
function bakeNadrazi(b) {
  const g = makeBuildingCanvases(b, 32, 12, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = centerX(g);

  drawGroundShadow(ctx, ox - 2, oy + fh - 5, fw + 4, 11, 0.30);

  // Ochre stucco hall
  box(ctx, ox, oy, fw, fh, '#d9a24a', PAL.outWarm);
  drawStuccoWall(ctx, ox + 1, oy + 1, fw - 2, fh - 2, '#d9a24a', '#ecc27a', '#b07f33', 511);

  // Terracotta tiled roof + station clock on the eaves band
  drawTiledRoof(ctx, ox - 2, oy - 10, fw + 4, 10, 'terracotta', 3);
  pixelEllipse(ctx, cx, oy - 5, 3, 3, PAL.creamHi);
  px(ctx, cx - 3, oy - 5, PAL.outDark); px(ctx, cx + 3, oy - 5, PAL.outDark);
  px(ctx, cx, oy - 8, PAL.outDark); px(ctx, cx, oy - 2, PAL.outDark);
  px(ctx, cx, oy - 5, PAL.outDark); px(ctx, cx + 1, oy - 5, PAL.outDark);

  // Flanking windows
  drawWindow(ctx, nctx, ox + 3, oy + 5, 8, 6, { lit: true, warmColor: PAL.winNightMid });
  drawWindow(ctx, nctx, ox + fw - 11, oy + 5, 8, 6, { lit: true, warmColor: PAL.winNightMid });

  // Platform canopy jutting right
  rect(ctx, ox + fw - 2, oy + 1, 12, 3, '#5c6a78');
  rect(ctx, ox + fw - 2, oy + 1, 12, 1, '#7b8a99');
  rect(ctx, ox + fw + 3, oy + 4, 1, fh - 4, PAL.outSlate);
  rect(ctx, ox + fw + 9, oy + 4, 1, fh - 4, PAL.outSlate);

  drawDoor(ctx, nctx, cx - 7, oy + fh - 12, 14, 12, { glass: true, doubleDoor: true });
  drawWarmGlow(nctx, cx, oy + fh - 6, 12, 6, PAL.winNightHi, 0.35);
  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * Skleněný palác (2x3, landmark). Art notes: white modernist façade with
 * continuous glass balconies and a prominent corner; catches day/night light
 * with warm window glow after dusk.
 */
function bakeSklenenyPalac(b) {
  const g = makeBuildingCanvases(b, 22, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = centerX(g);

  drawGroundShadow(ctx, ox - 2, oy + fh - 6, fw + 4, 12, 0.30);

  // White modernist slab
  box(ctx, ox, oy, fw, fh, '#eae6df', PAL.outStone);
  rect(ctx, ox - 2, oy - 7, fw + 4, 7, '#d8d3c9');
  rect(ctx, ox - 2, oy - 7, fw + 4, 1, '#f4f1ea');

  // Prominent lit corner
  rect(ctx, ox, oy, 3, fh, '#f6f3ed');
  rect(ctx, ox + 3, oy, 1, fh, '#c9c3b8');

  // Continuous glass balconies
  for (let row = 0; row < 2; row++) {
    const ry = oy + 6 + row * 14;
    rect(ctx, ox + 5, ry, fw - 10, 6, PAL.winDayMid);
    rect(ctx, ox + 5, ry, fw - 10, 1, PAL.winDayHi);
    rect(ctx, ox + 5, ry + 6, fw - 10, 2, PAL.graniteLight);
    for (let x = ox + 7; x < ox + fw - 7; x += 4) rect(ctx, x, ry + 6, 1, 2, PAL.graniteMid);
    if (row === 0) rect(nctx, ox + 5, ry, fw - 10, 6, PAL.winNightMid);
  }
  drawWarmGlow(nctx, cx, oy + fh - 12, 12, 8, PAL.winNightMid, 0.3);

  drawCenteredPixelText(ctx, 'PALAC', ox, oy - 6, fw, PAL.graniteDark, 1);
  drawDoor(ctx, nctx, cx - 8, oy + fh - 16, 16, 16, { glass: true, doubleDoor: true });
  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * Victoria Palace (3x2, landmark). Art notes: slim white-and-glass 2024 tower
 * with stacked balconies — a modern skyline accent behind the plaza.
 */
function bakeVictoriaPalace(b) {
  const g = makeBuildingCanvases(b, 40, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = centerX(g);

  drawGroundShadow(ctx, ox - 2, oy + fh - 6, fw + 4, 12, 0.30);

  // Slim tower rising above the footprint row, low side setbacks
  box(ctx, ox + 8, oy - 12, fw - 16, fh + 12, '#e3e7ea', PAL.outStone);
  box(ctx, ox + 2, oy + 4, 8, fh - 4, '#d5dadd', PAL.outStone);
  box(ctx, ox + fw - 10, oy + 4, 8, fh - 4, '#d5dadd', PAL.outStone);

  // Stacked glass balconies with white spandrels
  for (let ry = oy - 8, row = 0; ry < oy + fh - 6; ry += 9, row++) {
    rect(ctx, ox + 12, ry, fw - 24, 4, PAL.winDayMid);
    rect(ctx, ox + 12, ry, fw - 24, 1, PAL.winDayHi);
    rect(ctx, ox + 12, ry + 4, fw - 24, 2, '#f0f3f5');
    if (litBy(11321, 1, row, 0.5)) rect(nctx, ox + 12, ry, fw - 24, 4, PAL.winNightMid);
  }

  // Rooftop machinery + antenna
  box(ctx, cx - 6, oy - 18, 12, 6, '#b9bfc4', PAL.outStone);
  rect(ctx, cx, oy - 24, 1, 6, PAL.outSlate);
  px(ctx, cx, oy - 25, '#c0392b');
  px(nctx, cx, oy - 25, '#ff6b5e');

  rect(ctx, cx - 11, oy + fh - 16, 22, 3, '#c7ccd1');
  drawDoor(ctx, nctx, cx - 8, oy + fh - 13, 16, 13, { glass: true, doubleDoor: true });
  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * Hotel International (7x8). Art notes: 1950s socialist-realist Sorela
 * stepped tower — a significant Prague 6 orientation point with tiered
 * massing, warm sand stucco and dark window strips.
 */
function bakeHotelInternational(b) {
  const g = makeBuildingCanvases(b, 40, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = centerX(g);
  const sand = '#d9bd8f', sandHi = '#ecd3a7', sandShade = '#b2946a', strip = '#8a6f4d';

  drawGroundShadow(ctx, ox - 2, oy + fh - 6, fw + 4, 12, 0.32);

  // Three stepped tiers, widest at the base
  const tiers = [
    { x: ox, w: fw, y: oy + 68, h: fh - 68 },
    { x: ox + 12, w: fw - 24, y: oy + 28, h: 40 },
    { x: ox + 26, w: fw - 52, y: oy + 4, h: 24 },
  ];
  for (let t = 0; t < tiers.length; t++) {
    const { x, w, y, h } = tiers[t];
    box(ctx, x, y, w, h, sand, PAL.outWarm);
    drawStuccoWall(ctx, x + 1, y + 1, w - 2, h - 2, sand, sandHi, sandShade, 2555 + t * 17);
  }
  for (let t = 0; t < tiers.length; t++) {
    const { x, w, y, h } = tiers[t];
    // Sorela vertical pilaster strips + window rows
    for (let wx = x + 8; wx < x + w - 10; wx += 20) rect(ctx, wx, y + 2, 2, h - 4, strip);
    const rows = t === 0 ? 3 : t === 1 ? 2 : 1;
    for (let row = 0; row < rows; row++) {
      const wy = y + 6 + row * 16;
      for (let wx = x + 12, i = 0; wx < x + w - 12; wx += 20, i++) {
        drawWindow(ctx, nctx, wx, wy, 8, 9, { lit: litBy(9091 + t, i, row), warmColor: PAL.winNightMid });
      }
    }
  }
  // Setback terrace railings + eaves shadow on the lower tier's surface
  for (let t = 1; t < tiers.length; t++) {
    const below = tiers[t - 1];
    rect(ctx, below.x + 2, below.y - 2, below.w - 4, 2, sandShade);
    drawEavesShadow(ctx, below.x, below.y, below.w, 3);
  }

  // Rooftop flag on the crest
  rect(ctx, cx, oy - 9, 1, 13, PAL.outDark);
  rect(ctx, cx + 1, oy - 9, 8, 5, '#a33b45');
  rect(nctx, cx + 1, oy - 9, 8, 5, '#d16a75');

  // Entrance marquee
  drawPixelSign(ctx, nctx, cx - 20, oy + fh - 24, 40, 8, 'HOTEL', {
    bg: '#5d2733', fg: PAL.creamHi, neonBorder: PAL.calGoldHi,
  });
  drawWarmGlow(nctx, cx, oy + fh - 12, 24, 8, PAL.winNightHi, 0.4);
  drawDoor(ctx, nctx, cx - 10, oy + fh - 16, 20, 16, { glass: true, doubleDoor: true });
  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * VŠCHT (9x7). Art notes: campus of chemistry buildings — a large warm brick
 * academic block with fume stacks, a light central risalit and a granite base.
 */
function bakeVscht(b) {
  const g = makeBuildingCanvases(b, 32, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = centerX(g);

  drawGroundShadow(ctx, ox - 2, oy + fh - 6, fw + 4, 12, 0.34);

  // Big brick block + granite base
  box(ctx, ox, oy, fw, fh, PAL.brickMid, PAL.outBrick);
  drawBrickWall(ctx, ox + 1, oy + 1, fw - 2, fh - 2, 'red', 26477);
  drawGraniteWall(ctx, ox, oy + fh - 8, fw, 8, 264);

  // Flat roof with two fume stacks + pipe rack
  rect(ctx, ox - 2, oy - 6, fw + 4, 6, PAL.concMid);
  box(ctx, ox + 18, oy - 22, 10, 22, PAL.brickDark, PAL.outDark);
  rect(ctx, ox + 16, oy - 23, 14, 3, '#5f332a');
  box(ctx, ox + fw - 30, oy - 18, 10, 18, PAL.brickDark, PAL.outDark);
  rect(ctx, ox + 12, oy - 9, 36, 2, '#57626f');
  rect(ctx, ox + 20, oy - 7, 1, 7, '#57626f');
  rect(ctx, ox + 38, oy - 7, 1, 7, '#57626f');

  // Window grid (windows drawn first; the risalit overlays the centre)
  for (let row = 0; row < 3; row++) {
    const wy = oy + 12 + row * 32;
    for (let i = 0, wx = ox + 10; i < 6; i++, wx += 22) {
      drawWindow(ctx, nctx, wx, wy, 10, 12, { lit: litBy(26477014, i, row), warmColor: PAL.winNightMid });
    }
  }

  // Central light risalit with tall windows + entrance
  box(ctx, cx - 20, oy - 6, 40, fh + 6, PAL.creamMid, PAL.outWarm);
  drawStuccoWall(ctx, cx - 19, oy, 38, fh - 8, PAL.creamMid, PAL.creamHi, PAL.creamDark, 505);
  for (let row = 0; row < 2; row++) {
    drawWindow(ctx, nctx, cx - 16, oy + 12 + row * 32, 8, 12, { lit: row === 0 });
    drawWindow(ctx, nctx, cx + 8, oy + 12 + row * 32, 8, 12, { lit: row === 1 });
  }
  drawSignboard(ctx, nctx, cx - 16, oy + fh - 30, 32, 8, 'VSCHT', PAL.charcoalDark, PAL.creamHi, PAL.outWarm);
  drawDoor(ctx, nctx, cx - 10, oy + fh - 14, 20, 14, { doubleDoor: true });
  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * Rektorát ČVUT (8x6). Art notes: CTU central administration — a dignified
 * pale admin row with a columned portico, steps and rooftop flagpoles.
 */
function bakeRektorat(b) {
  const g = makeBuildingCanvases(b, 30, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = centerX(g);

  drawGroundShadow(ctx, ox - 2, oy + fh - 6, fw + 4, 12, 0.32);

  // Pale stucco admin block + granite base
  box(ctx, ox, oy, fw, fh, PAL.creamMid, PAL.outWarm);
  drawStuccoWall(ctx, ox + 1, oy + 1, fw - 2, fh - 2, PAL.creamMid, PAL.creamHi, PAL.creamDark, 663);
  drawGraniteWall(ctx, ox, oy + fh - 6, fw, 6, 663);
  drawCornice(ctx, ox - 2, oy - 5, fw + 4, 5, { hi: PAL.creamHi, mid: PAL.creamMid, dark: PAL.creamDark, outline: PAL.outWarm });

  // Regular tall-window grid
  for (let row = 0; row < 3; row++) {
    const wy = oy + 12 + row * 28;
    for (let i = 0, wx = ox + 6; i < 7; i++, wx += 16) {
      drawWindow(ctx, nctx, wx, wy, 8, 12, { lit: litBy(6639565, i, row), warmColor: PAL.winNightMid });
    }
  }

  // Central portico: pediment + four columns + steps
  drawPediment(ctx, cx, oy + fh - 40, 64, 10, { trim: PAL.creamHi, fill: PAL.creamMid, shadow: PAL.creamDark, outline: PAL.outWarm });
  drawDoor(ctx, nctx, cx - 10, oy + fh - 18, 20, 14, { doubleDoor: true });
  for (let i = 0; i < 4; i++) {
    drawColumn(ctx, cx - 27 + i * 15, oy + fh - 30, 5, 26, { order: 'ionic', outline: PAL.outWarm });
  }
  drawStairs(ctx, cx - 24, oy + fh - 2, 48, 3, { stepDepth: 2 });
  // Rooftop flagpoles
  const flags = [PAL.calBlue, '#e8e4dc', '#a33b45'];
  for (let i = 0; i < 3; i++) {
    const fx = cx - 24 + i * 24;
    rect(ctx, fx, oy - 16, 1, 11, PAL.outSlate);
    rect(ctx, fx + 1, oy - 16, 7, 4, flags[i]);
  }
  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/**
 * Menza (shared): menza_studentsky_dum (6x5) + technicka_menza (5x4).
 * Art notes: warm SUZ canteens — cream stucco, long serving-window band,
 * striped awning over the entrance and a big MENZA sign; awning accent is
 * derived deterministically from the building id.
 */
function bakeMenza(b) {
  const g = makeBuildingCanvases(b, 28, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = centerX(g);
  const isTech = b.id === 'technicka_menza';
  const accentA = isTech ? '#2f7d74' : '#a33b45';
  const accentB = isTech ? '#5cb3a8' : '#d16a5e';

  drawGroundShadow(ctx, ox - 2, oy + fh - 6, fw + 4, 12, 0.30);

  // Cream canteen block + brick base
  box(ctx, ox, oy, fw, fh, PAL.creamMid, PAL.outWarm);
  drawStuccoWall(ctx, ox + 1, oy + 1, fw - 2, fh - 2, PAL.creamMid, PAL.creamHi, PAL.creamDark, 2555);
  drawBrickWall(ctx, ox, oy + fh - 6, fw, 6, 'red', 2555);

  // Flat roof + kitchen vent
  box(ctx, ox - 2, oy - 8, fw + 4, 8, PAL.concMid, PAL.outStone);
  box(ctx, ox + 10, oy - 14, 8, 6, '#8d9397', PAL.outStone);

  // Serving-window band (warm glow at night)
  rect(ctx, ox + 8, oy + 16, fw - 16, 10, PAL.winDayMid);
  rect(ctx, ox + 8, oy + 16, fw - 16, 1, PAL.winDayHi);
  for (let x = ox + 14; x < ox + fw - 10; x += 10) rect(ctx, x, oy + 16, 1, 10, PAL.outWarm);
  rect(nctx, ox + 8, oy + 16, fw - 16, 10, PAL.winNightMid);

  // Striped awning + entrance
  drawAwning(ctx, cx - 18, oy + fh - 26, 36, 6, accentA, accentB);
  drawSignboard(ctx, nctx, cx - 24, oy - 12, 48, 9, 'MENZA', isTech ? '#274f49' : '#7d2a33', PAL.creamHi, PAL.outWarm);
  drawWarmGlow(nctx, cx, oy + fh - 12, 20, 8, PAL.winNightHi, 0.4);
  drawDoor(ctx, nctx, cx - 9, oy + fh - 14, 18, 14, { glass: true, doubleDoor: true });
  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

// Wave-A ids (docs/contract/wave-a.json) + notable v1 non-slice ids.
// Every entry renders from its contract footprint; unlisted buildings keep
// the neutral fallback in src/art/buildings.js.
export const DEJVICE_WAVE_A_BUILDERS = {
  ustav_organicke_chemie_a_biochemie_av_cr: bakeUochbLab,
  dum_armady: bakeDumArmady,
  stara_cistirna_odpadnich_vod: bakeStaraCistirna,
  husuv_sbor: bakeHusuvSbor,
  svaty_vojtech: bakeSvatyVojtech,
  nadrazi_praha_dejvice: bakeNadrazi,
  skleneny_palac: bakeSklenenyPalac,
  victoria_palace: bakeVictoriaPalace,
  hotel_international: bakeHotelInternational,
  vscht: bakeVscht,
  rektorat: bakeRektorat,
  menza_studentsky_dum: bakeMenza,
  technicka_menza: bakeMenza,
};
