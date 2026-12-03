/**
 * Berkeley Valley — Photo-Accurate Tier-1 Campus Core Buildings (`src/art/buildings/campusCore.js`)
 *
 * All 8 iconic central UC Berkeley landmarks crafted directly from real photographs in
 * `/Users/tiger/Documents/Berkeley Simulator/reference-images/` while preserving cohesive
 * 1× Stardew Valley pixel-art craft, warm colored outlines, and glowing night overlays:
 *   1. sather_gate   — 4 granite piers w/ ribbed globe lanterns, pale verdigris lattice arch,
 *                      "SATHER GATE" frieze, "FIAT LUX" oval starburst crest & side wicket gates
 *   2. campanile     — 307-ft pale Sierra granite shaft, 5 vertical slit windows, carved Roman
 *                      clock w/ patina-green hands, triple grilled belfry w/ bronze bells,
 *                      4 corner obelisk pinnacles & verdigris-silver pyramidal spire + spiked finial
 *   3. doe_library   — Full-width 12-column Corinthian colonnade, 11 tall dark-mullioned windows,
 *                      "THE UNIVERSITY LIBRARY", terracotta roof w/ 3 patina skylight monitors,
 *                      curved granite steps & flanking glass-pyramid terrace skylights
 *   4. moffitt_fsm   — 1970 Brutalist cantilevered precast concrete slabs w/ notched slot railings,
 *                      blank stair towers, recessed triple bronze doors, blue book drop & FSM Café
 *   5. sproul_hall   — 1941 neoclassical pale granite, 4 tall Ionic columns & triangular pediment,
 *                      Juliet balconies, triple entry doors, Mario Savio steps & terracotta hip roof
 *   6. mlk_union     — Cantilevered steel-grid sun-trellis pergola roof, cream concrete fin piers
 *                      w/ warm terracotta spandrels, angled modern glass atrium & folded-plate canopy
 *   7. wheeler_hall  — Pale Sierra granite Beaux-Arts hall: twin end-pavilions w/ giant arched
 *                      windows, 6-column Ionic colonnade, parapet stone urns, 7 ground arches w/
 *                      signature golden-ochre double doors & broad granite steps
 *   8. south_hall    — 1873 Second Empire red brick on rusticated gray granite base, buff stone
 *                      pilasters & arches, steep slate Mansard w/ paired arched dormers, twin red-brick
 *                      corner towers, iron cresting & symmetrical T-shaped grand stone staircase!
 */

import {
  T,
  PAL,
  createPixelCanvas,
  px,
  rect,
  box,
  pixelEllipse,
  drawGroundShadow,
  drawGraniteWall,
  drawBrickWall,
  drawWoodWall,
  drawTiledRoof,
  drawWindow,
  drawAwning,
  drawPixelText,
  drawCenteredPixelText,
  hash2D,
  makeBuildingCanvases,
  drawDoor,
  drawSignboard,
  drawPixelSign,
  drawColumn,
  drawArchedWindow,
  drawPediment,
  drawCornice,
  drawMansardRoof,
  drawShingleRoof,
  drawStairs,
  drawEavesShadow,
  drawWarmGlow,
  drawConcreteWall,
  drawStringLights,
} from './helpers.js';

// Photo-matched bespoke tones for UC Berkeley's historic granite, patina & brick
const CORE_PAL = {
  sierraWhite: '#f6f4ee',
  sierraLight: '#e9e6de',
  sierraMid: '#d5d1c7',
  sierraShade: '#b5b0a5',
  sierraDeep: '#8c877c',

  // Real Sather Gate airy mint-verdigris patina bronze
  verdigrisHi: '#b4e4d0',
  verdigrisLight: '#8cc9b2',
  verdigrisMid: '#63a38c',
  verdigrisDark: '#3f7362',
  verdigrisOut: '#24453a',

  // Real Campanile smooth weathered silver-verdigris pyramidal spire
  spireHi: '#e4ebe2',
  spireMid: '#c8d6c7',
  spireShade: '#9fb0a0',

  // Real South Hall dusty Victorian brick, buff trim & rusticated gray basement
  shBrickHi: '#b86c58',
  shBrickMid: '#9c5644',
  shBrickDark: '#7d4032',
  shBuffHi: '#d8ceb9',
  shBuffMid: '#bfb39b',
  shBuffDark: '#998d77',
  shBaseLight: '#9ea1a4',
  shBaseMid: '#7f8387',
  shBaseDark: '#5d6166',

  // Real Wheeler Hall iconic golden-ochre wooden arched doors
  wheelerDoorHi: '#f0ca6e',
  wheelerDoorMid: '#d6a43e',
  wheelerDoorDark: '#9e701e',

  // Real MLK Student Union muted terracotta-rose masonry spandrel
  mlkRoseHi: '#b8766d',
  mlkRoseMid: '#9c5e56',
  mlkRoseDark: '#78443e',

  // Real Moffitt Brutalist precast concrete
  mofHi: '#e2dfd7',
  mofLight: '#cdc9c0',
  mofMid: '#b0aca2',
  mofDark: '#87837a',
  mofShadow: '#54514b',
};

/* ============================================================================
 * 1. SATHER GATE (Split base piers + pass-under bronze arch, side wickets & 4 lanterns!)
 * ========================================================================== */

function bakeSatherGate(b) {
  // Footprint: (75, 74, w=7, h=2) -> 112x32 px; solidTiles at x=75 & x=81.
  // Extra side padding holds the two real flanking pedestrian wicket gates & outer piers!
  const padTop = 54;
  const padSide = 26;
  const padBot = 6;
  const fw = b.w * T; // 112
  const fh = b.h * T; // 32
  const cw = fw + padSide * 2; // 164
  const ch = fh + padTop + padBot; // 92

  const base = createPixelCanvas(cw, ch);
  const over = createPixelCanvas(cw, ch);
  const nightOver = createPixelCanvas(cw, ch);
  const ctx = base.ctx;
  const octx = over.ctx;
  const nctx = nightOver.ctx;

  const ox = padSide;
  const oy = padTop;

  // Inner tall piers align to solidTiles x=75 (ox+2..16) and x=81 (ox+96..110)
  const innerL = ox + 2;
  const innerR = ox + fw - 16;
  // Outer slightly shorter piers flanking the 2 side pedestrian wicket gates
  const outerL = innerL - 22;
  const outerR = innerR + 22;

  const drawGranitePierBase = (px0, tall = true) => {
    const w = tall ? 14 : 11;
    const h = tall ? 24 : 21;
    const topY = oy + 26 - h;
    drawGroundShadow(ctx, px0 - 2, oy + 20, w + 4, 9, 0.26);
    // Stepped white Sierra granite plinth
    box(ctx, px0 - 1, oy + 22, w + 2, 5, CORE_PAL.sierraLight, PAL.outStone);
    box(ctx, px0, topY, w, h - 3, CORE_PAL.sierraLight, PAL.outStone);
    rect(ctx, px0 + 1, topY + 1, Math.max(2, w - 5), h - 5, CORE_PAL.sierraWhite);
    rect(ctx, px0 + w - 3, topY + 1, 2, h - 5, CORE_PAL.sierraShade);
    // Subtle carved dedication inscription lines on inner piers ("ERECTED BY JANE K. SATHER")
    if (tall) {
      rect(ctx, px0 + 3, oy + 11, 8, 1, CORE_PAL.sierraShade);
      rect(ctx, px0 + 4, oy + 13, 6, 1, CORE_PAL.sierraDeep);
      rect(ctx, px0 + 3, oy + 15, 8, 1, CORE_PAL.sierraShade);
    }
  };

  // --- BASE LAYER: 4 Sierra Granite Pier Bases + Flanking Bridge Balustrades ---
  drawGranitePierBase(innerL, true);
  drawGranitePierBase(innerR, true);
  drawGranitePierBase(outerL, false);
  drawGranitePierBase(outerR, false);

  // Subtle white granite stone balustrades hugging far left & far right outer edges
  for (const bx of [outerL - 6, outerR + 11]) {
    box(ctx, bx, oy + 14, 6, 11, CORE_PAL.sierraLight, PAL.outStone);
    rect(ctx, bx + 1, oy + 15, 4, 2, CORE_PAL.sierraWhite);
    rect(ctx, bx + 2, oy + 18, 2, 5, CORE_PAL.sierraDeep);
  }

  // Vertical pierced verdigris filigree pilasters hugging inside of main piers (lower halves on base)
  for (const vx of [innerL + 14, innerR - 5]) {
    rect(ctx, vx, oy + 3, 5, 22, CORE_PAL.verdigrisOut);
    rect(ctx, vx + 1, oy + 4, 3, 20, CORE_PAL.verdigrisLight);
    for (let fy = oy + 5; fy < oy + 23; fy += 3) {
      px(ctx, vx + 2, fy, CORE_PAL.verdigrisOut);
    }
  }

  // --- OVERHEAD LAYER (drawn ABOVE player & NPCs so you walk right underneath!) ---
  const drawPierUpperAndLantern = (px0, tall = true) => {
    const w = tall ? 14 : 11;
    const capY = tall ? oy - 16 : oy - 11;
    const shaftBot = tall ? oy + 3 : oy + 6;
    // Upper white granite pier shaft & projecting Classical cap cornice
    box(octx, px0, capY + 4, w, shaftBot - (capY + 4), CORE_PAL.sierraLight, PAL.outStone);
    rect(octx, px0 + 1, capY + 5, Math.max(2, w - 5), shaftBot - (capY + 6), CORE_PAL.sierraWhite);
    rect(octx, px0 + w - 3, capY + 5, 2, shaftBot - (capY + 6), CORE_PAL.sierraShade);
    box(octx, px0 - 2, capY, w + 4, 5, CORE_PAL.sierraWhite, PAL.outStone);
    rect(octx, px0 - 1, capY + 3, w + 2, 1, CORE_PAL.sierraShade);

    // Ornate verdigris bronze pedestal + ribbed milk-glass globe lantern w/ pointed spire!
    const lcx = px0 + (w >> 1);
    const lcy = capY - 8;
    rect(octx, lcx - 3, capY - 3, 6, 3, CORE_PAL.verdigrisDark);
    rect(octx, lcx - 2, capY - 4, 4, 1, CORE_PAL.verdigrisHi);
    pixelEllipse(octx, lcx, lcy, 5.2, 5.2, CORE_PAL.verdigrisOut);
    pixelEllipse(octx, lcx, lcy, 4.1, 4.1, '#d8e3dc');
    pixelEllipse(octx, lcx - 0.8, lcy - 0.8, 2.7, 2.7, '#f7faf5');
    // Verdigris bronze ribs across glass globe
    rect(octx, lcx - 4, lcy, 9, 1, CORE_PAL.verdigrisDark);
    rect(octx, lcx, lcy - 4, 1, 9, CORE_PAL.verdigrisDark);
    // Pointed finial spire on top of globe
    rect(octx, lcx - 1, lcy - 7, 3, 2, CORE_PAL.verdigrisDark);
    px(octx, lcx, lcy - 9, CORE_PAL.verdigrisHi);

    // Warm golden milk-glass globe glow at dusk/night!
    drawWarmGlow(nctx, lcx, lcy, 7, 7, PAL.winNightHi, 0.72);
    pixelEllipse(nctx, lcx, lcy, 3.8, 3.8, PAL.winNightCore);
  };

  drawPierUpperAndLantern(innerL, true);
  drawPierUpperAndLantern(innerR, true);
  drawPierUpperAndLantern(outerL, false);
  drawPierUpperAndLantern(outerR, false);

  // Two Flanking Pale-Verdigris Pedestrian Side Wicket Gates (with circular ring transoms!)
  const drawSideWicket = (wx, ww) => {
    // Upper transom panel with ornate circular rings
    box(octx, wx, oy - 7, ww, 9, CORE_PAL.verdigrisDark, CORE_PAL.verdigrisOut);
    rect(octx, wx + 1, oy - 6, ww - 2, 1, CORE_PAL.verdigrisHi);
    rect(octx, wx + 1, oy + 1, ww - 2, 1, CORE_PAL.verdigrisHi);
    for (let rx = wx + 2; rx < wx + ww - 2; rx += 4) {
      rect(octx, rx, oy - 4, 3, 4, CORE_PAL.verdigrisLight);
      px(octx, rx + 1, oy - 3, CORE_PAL.verdigrisOut);
    }
    // Delicate filigree side jambs descending
    rect(octx, wx, oy + 2, 3, 21, CORE_PAL.verdigrisLight);
    rect(octx, wx + ww - 3, oy + 2, 3, 21, CORE_PAL.verdigrisLight);
    for (let fy = oy + 4; fy < oy + 22; fy += 3) {
      px(octx, wx + 1, fy, CORE_PAL.verdigrisOut);
      px(octx, wx + ww - 2, fy, CORE_PAL.verdigrisOut);
    }
  };
  drawSideWicket(outerL + 11, innerL - (outerL + 11));
  drawSideWicket(innerR + 14, outerR - (innerR + 14));

  // Sweeping Graceful Pale-Verdigris Bronze Archway spanning the 80px center!
  const archL = innerL + 14;
  const archR = innerR;
  const archSpan = archR - archL;
  const archMid = (archL + archR) * 0.5;

  // Upper pierced vertical pilasters meeting the arch springline
  for (const vx of [archL, archR - 5]) {
    rect(octx, vx, oy - 13, 5, 17, CORE_PAL.verdigrisOut);
    rect(octx, vx + 1, oy - 12, 3, 15, CORE_PAL.verdigrisLight);
    for (let fy = oy - 10; fy < oy + 2; fy += 3) {
      px(octx, vx + 2, fy, CORE_PAL.verdigrisOut);
    }
  }

  for (let x = archL; x < archR; x++) {
    const norm = (x - archMid) / (archSpan * 0.5); // -1..1
    const rise = Math.round((1 - norm * norm) * 14);
    const yBot = oy - 11 - rise;
    const yTop = yBot - 11;

    // Outer border & bright sunlit verdigris top crest
    rect(octx, x, yTop - 1, 1, 2, CORE_PAL.verdigrisOut);
    rect(octx, x, yTop + 1, 1, 2, CORE_PAL.verdigrisHi);
    rect(octx, x, yTop + 3, 1, 5, CORE_PAL.verdigrisMid);
    rect(octx, x, yBot - 3, 1, 2, CORE_PAL.verdigrisLight);
    rect(octx, x, yBot - 1, 1, 2, CORE_PAL.verdigrisOut);

    // Open filigree scrollwork rings along flanks of arch
    if (Math.abs(x - archMid) > 22) {
      if (((x - archL) % 4) === 1) {
        rect(octx, x, yTop + 4, 2, 3, CORE_PAL.verdigrisOut);
        px(octx, x, yTop + 5, CORE_PAL.verdigrisHi);
      }
    }
  }

  // Curved "SATHER GATE" Bronze Lettering Panel in center of arch!
  const bannerW = 48;
  const bannerX = Math.floor(archMid - bannerW * 0.5);
  const bannerY = oy - 34;
  box(octx, bannerX, bannerY, bannerW, 9, CORE_PAL.verdigrisDark, CORE_PAL.verdigrisOut);
  rect(octx, bannerX + 1, bannerY + 1, bannerW - 2, 1, CORE_PAL.verdigrisHi);
  drawCenteredPixelText(octx, 'SATHER GATE', bannerX + 1, bannerY + 2, bannerW - 2, CORE_PAL.verdigrisHi, 1, CORE_PAL.verdigrisOut);

  // Iconic Oval Laurel-Wreath Starburst Crest ("FIAT LUX" 5-pointed star & radiating sunbeams!)
  const crestY = bannerY - 8;
  // Flanking laurel foliage leaves hugging the oval crest
  pixelEllipse(octx, archMid - 10, crestY + 3, 6, 5, CORE_PAL.verdigrisOut);
  pixelEllipse(octx, archMid - 10, crestY + 3, 5, 4, CORE_PAL.verdigrisMid);
  pixelEllipse(octx, archMid + 10, crestY + 3, 6, 5, CORE_PAL.verdigrisOut);
  pixelEllipse(octx, archMid + 10, crestY + 3, 5, 4, CORE_PAL.verdigrisMid);
  px(octx, archMid - 12, crestY + 1, CORE_PAL.verdigrisHi);
  px(octx, archMid + 12, crestY + 1, CORE_PAL.verdigrisHi);

  // Oval beaded verdigris medallion frame
  pixelEllipse(octx, archMid, crestY, 9.5, 11.5, CORE_PAL.verdigrisOut);
  pixelEllipse(octx, archMid, crestY, 8.2, 10.2, CORE_PAL.verdigrisLight);
  pixelEllipse(octx, archMid, crestY, 6.6, 8.6, CORE_PAL.verdigrisDark);
  // Radiating sunburst beams + central 5-pointed star!
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    for (let r = 2; r <= 6; r += 2) {
      px(octx, Math.round(archMid + Math.cos(ang) * r), Math.round(crestY + Math.sin(ang) * (r * 1.15)), CORE_PAL.verdigrisHi);
    }
  }
  // Star center glint
  rect(octx, Math.round(archMid) - 1, crestY - 2, 3, 3, '#e4f7ee');
  px(octx, Math.round(archMid), crestY - 3, '#ffffff');

  // Subtle golden uplighting on "SATHER GATE" & starburst crest at night!
  nctx.save();
  nctx.globalAlpha = 0.80;
  drawCenteredPixelText(nctx, 'SATHER GATE', bannerX + 1, bannerY + 2, bannerW - 2, PAL.winNightHi, 1);
  drawWarmGlow(nctx, archMid, crestY, 7, 8, PAL.winNightHi, 0.35);
  nctx.restore();

  return {
    baseCanvas: base.canvas,
    nightCanvas: null,
    overCanvas: over.canvas,
    overNightCanvas: nightOver.canvas,
    worldX: b.tx * T - padSide,
    worldY: b.ty * T - padTop,
    sortY: (b.ty + 1) * T + 4,
    overSortY: (b.ty + b.h + 1) * T + 22,
    passUnder: true,
  };
}

/* ============================================================================
 * 2. SATHER TOWER / THE CAMPANILE (307-ft Sierra Granite + Roman Clock + Corner Obelisks!)
 * ========================================================================== */

function bakeCampanile(b) {
  // Footprint: (95, 45, w=5, h=6) -> 80x96 px base, soaring 158px proudly into the sky!
  const g = makeBuildingCanvases(b, 158, 12, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1);

  drawGroundShadow(ctx, ox - 5, oy + fh - 18, fw + 16, 22, 0.30);

  // Broad white Sierra granite base terrace & stepped plinth
  const baseTop = oy + fh - 42;
  box(ctx, ox + 4, baseTop, fw - 8, 40, CORE_PAL.sierraLight, PAL.outStone);
  drawGraniteWall(ctx, ox + 5, baseTop + 1, fw - 10, 38, 102);
  // Wide white granite entrance steps
  drawStairs(ctx, ox + 14, oy + fh - 6, fw - 28, 3, { stepDepth: 2, flared: true });
  // Classical stone portal & ornate bronze doors
  box(ctx, cx - 11, oy + fh - 26, 22, 21, CORE_PAL.sierraWhite, PAL.outStone);
  drawDoor(ctx, nctx, cx - 8, oy + fh - 23, 16, 18, {
    frame: CORE_PAL.verdigrisOut,
    panel: CORE_PAL.verdigrisDark,
    arched: true,
    steps: false,
  });

  // Base cornice collar
  drawCornice(ctx, ox + 2, baseTop - 4, fw - 4, 5, { hi: CORE_PAL.sierraWhite, mid: CORE_PAL.sierraLight });

  // Tall, slender, gracefully tapering pale Sierra Granite shaft!
  const shaftTop = oy - 78;
  const shaftBot = baseTop - 4;
  const shaftH = shaftBot - shaftTop;
  for (let y = shaftTop; y <= shaftBot; y++) {
    const t = (y - shaftTop) / shaftH;
    const halfW = Math.round(16 + t * 8); // authentic gentle entasis taper!
    const sx = cx - halfW;
    const sw = halfW * 2;
    px(ctx, sx - 1, y, PAL.outStone);
    px(ctx, sx + sw, y, PAL.outStone);

    // Bright sunlit Sierra white-granite shading (sun from left, subtle ashlar bevel right)
    const leftSun = Math.floor(sw * 0.36);
    const midBand = Math.floor(sw * 0.42);
    rect(ctx, sx, y, leftSun, 1, CORE_PAL.sierraWhite);
    rect(ctx, sx + leftSun, y, midBand, 1, CORE_PAL.sierraLight);
    rect(ctx, sx + leftSun + midBand, y, sw - leftSun - midBand, 1, CORE_PAL.sierraMid);

    // Subtle recessed vertical corner panel grooves (authentic photo detail!)
    if (sw >= 28) {
      px(ctx, sx + 3, y, CORE_PAL.sierraShade);
      px(ctx, sx + sw - 4, y, CORE_PAL.sierraShade);
    }
    // Crisp horizontal ashlar stone courses every 5px
    if ((y - shaftTop) % 5 === 0) {
      rect(ctx, sx, y, sw, 1, CORE_PAL.sierraShade);
    }
  }

  // 5 Authentic Narrow Vertical Slit Windows marching cleanly down the center shaft!
  const slitYs = [shaftTop + 34, shaftTop + 56, shaftTop + 78, shaftTop + 100, shaftTop + 122];
  for (const sy of slitYs) {
    if (sy + 6 < shaftBot - 4) {
      rect(ctx, cx - 2, sy, 4, 7, CORE_PAL.sierraShade);
      rect(ctx, cx - 1, sy + 1, 2, 5, PAL.outSlate);
      rect(nctx, cx - 1, sy + 1, 2, 5, PAL.winNightMid);
    }
  }

  // AUTHENTIC CAMPANILE CLOCK FACE — Carved Roman Numeral Ticks directly on White Granite + Patina-Green Bronze Hands!
  const clockY = shaftTop + 15;
  // Subtle recessed pale stone clock dial (NO fake yellow disk!)
  pixelEllipse(ctx, cx, clockY, 10.5, 10.5, CORE_PAL.sierraWhite);
  for (let h = 0; h < 12; h++) {
    const a = (h / 12) * Math.PI * 2 - Math.PI * 0.5;
    const tx = Math.round(cx + Math.cos(a) * 8.2);
    const ty = Math.round(clockY + Math.sin(a) * 8.2);
    px(ctx, tx, ty, (h % 3 === 0) ? PAL.outStone : CORE_PAL.sierraDeep);
    if (h % 3 === 0) px(ctx, Math.round(cx + Math.cos(a) * 7.2), Math.round(clockY + Math.sin(a) * 7.2), CORE_PAL.sierraDeep);
  }
  // Iconic Patina-Green Bronze Clock Hands (10:20 / 4:25 graceful angle)!
  rect(ctx, cx - 1, clockY - 1, 3, 3, CORE_PAL.verdigrisOut);
  px(ctx, cx, clockY, CORE_PAL.verdigrisLight);
  // Minute hand pointing down-right
  for (let s = 1; s <= 6; s++) {
    px(ctx, cx + Math.round(s * 0.65), clockY + Math.round(s * 0.75), CORE_PAL.verdigrisDark);
  }
  // Hour hand pointing left-up
  for (let s = 1; s <= 4; s++) {
    px(ctx, cx - s, clockY - Math.round(s * 0.55), CORE_PAL.verdigrisDark);
  }
  // Soft warm night floodlight illuminating clock dial
  drawWarmGlow(nctx, cx, clockY, 9.5, 9.5, PAL.winNightHi, 0.42);
  for (let s = 1; s <= 6; s++) px(nctx, cx + Math.round(s * 0.65), clockY + Math.round(s * 0.75), CORE_PAL.verdigrisOut);

  // Carved Rosette Stone Frieze & Projecting Cornice below Belfry
  drawCornice(ctx, cx - 19, shaftTop - 6, 38, 6, { hi: CORE_PAL.sierraWhite, mid: CORE_PAL.sierraLight });
  for (let rx = cx - 15; rx <= cx + 15; rx += 6) {
    px(ctx, rx, shaftTop - 3, CORE_PAL.sierraDeep);
  }

  // Iconic TRIPLE-ARCHED OBSERVATION BELFRY LOGGIA with Iron Grilles & Bronze Carillon Bells!
  const belTop = shaftTop - 32;
  const belH = 26;
  box(ctx, cx - 18, belTop, 36, belH, CORE_PAL.sierraLight, PAL.outStone);
  rect(ctx, cx - 17, belTop + 1, 14, belH - 2, CORE_PAL.sierraWhite);

  const archXs = [cx - 14, cx - 4, cx + 6];
  for (let i = 0; i < 3; i++) {
    const ax = archXs[i];
    // Dark recessed arched opening
    rect(ctx, ax, belTop + 5, 8, 17, '#1d242b');
    rect(ctx, ax + 1, belTop + 4, 6, 1, '#1d242b');
    rect(ctx, ax + 2, belTop + 3, 4, 1, '#1d242b');
    // Hanging bronze carillon bells gleaming inside!
    const bellCol = i === 1 ? PAL.bronzeHi : CORE_PAL.verdigrisMid;
    rect(ctx, ax + 2, belTop + 9, 4, 4, bellCol);
    rect(ctx, ax + 1, belTop + 13, 6, 2, PAL.bronzeDark);
    // Fine vertical security grille bars across arch
    for (let gx = ax + 2; gx < ax + 7; gx += 2) {
      rect(ctx, gx, belTop + 5, 1, 16, 'rgba(38, 44, 52, 0.72)');
    }
    // Warm golden amber belfry glow at dusk/night!
    rect(nctx, ax, belTop + 5, 8, 17, PAL.winNightMid);
    rect(nctx, ax + 1, belTop + 6, 6, 13, PAL.winNightCore);
    // Re-stamp bell & grille silhouettes over warm glow for cinematic magic!
    rect(nctx, ax + 2, belTop + 10, 4, 4, PAL.outWarm);
    rect(nctx, ax + 3, belTop + 5, 1, 16, 'rgba(42, 26, 18, 0.55)');
  }
  // Slender white classical divider columns & baluster railing at bottom of belfry
  for (const colX of [cx - 6, cx + 4]) {
    rect(ctx, colX, belTop + 5, 2, 16, CORE_PAL.sierraWhite);
  }
  rect(ctx, cx - 16, shaftTop - 10, 32, 4, CORE_PAL.sierraWhite);
  for (let bx = cx - 14; bx <= cx + 14; bx += 3) {
    rect(ctx, bx, shaftTop - 9, 1, 2, CORE_PAL.sierraDeep);
  }

  // Bold Projecting Upper Cornice + Ornate Open Parapet Gallery
  drawCornice(ctx, cx - 21, belTop - 5, 42, 5, { hi: CORE_PAL.sierraWhite, mid: CORE_PAL.sierraLight });
  box(ctx, cx - 17, belTop - 12, 34, 7, CORE_PAL.sierraLight, PAL.outStone);
  for (let px0 = cx - 13; px0 <= cx + 11; px0 += 6) {
    rect(ctx, px0, belTop - 10, 3, 3, CORE_PAL.sierraDeep);
  }

  // FOUR Iconic Corner White Granite Obelisk Pinnacles (front 2 prominently framing the spire!)
  for (const obX of [cx - 17, cx + 12]) {
    box(ctx, obX, belTop - 22, 5, 12, CORE_PAL.sierraLight, PAL.outStone);
    rect(ctx, obX + 1, belTop - 21, 2, 10, CORE_PAL.sierraWhite);
    rect(ctx, obX + 1, belTop - 25, 3, 3, CORE_PAL.sierraWhite);
    px(ctx, obX + 2, belTop - 27, CORE_PAL.verdigrisLight); // patina flame tip!
  }

  // Steep Smooth Pale Verdigris-Silver Pyramidal Spire!
  const spireBase = belTop - 12;
  for (let row = 0; row < 28; row++) {
    const t = row / 27;
    const hw = Math.max(2, Math.round(13 * (1 - t)));
    const y = spireBase - row;
    px(ctx, cx - hw - 1, y, PAL.outStone);
    px(ctx, cx + hw, y, PAL.outStone);
    rect(ctx, cx - hw, y, hw, 1, CORE_PAL.spireHi);
    rect(ctx, cx, y, hw, 1, CORE_PAL.spireMid);
    if (hw > 3) px(ctx, cx + hw - 1, y, CORE_PAL.spireShade);
  }

  // Authentic Patina-Green Open Bronze Lantern Finial with Spikes!
  const tipY = spireBase - 28;
  box(ctx, cx - 3, tipY - 6, 6, 7, CORE_PAL.verdigrisDark, CORE_PAL.verdigrisOut);
  rect(ctx, cx - 1, tipY - 5, 2, 4, CORE_PAL.verdigrisHi);
  // Pointed bronze pinnacle spikes
  px(ctx, cx - 3, tipY - 8, CORE_PAL.verdigrisLight);
  px(ctx, cx + 2, tipY - 8, CORE_PAL.verdigrisLight);
  rect(ctx, cx, tipY - 11, 1, 5, CORE_PAL.verdigrisHi);

  // Nighttime golden beacon atop the Campanile lantern spire!
  drawWarmGlow(nctx, cx, tipY - 3, 6, 6, PAL.winNightHi, 0.85);
  rect(nctx, cx - 1, tipY - 5, 2, 4, '#ffffff');

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 3. DOE MEMORIAL LIBRARY (Real Full-Width Corinthian Colonnade + 3 Patina Skylights!)
 * ========================================================================== */

function bakeDoeLibrary(b) {
  // Footprint: (71, 51, w=12, h=7) -> 192x112 px!
  // Faithful to real photo `doe-library/front_01.jpg`: NO fake triangular pediment!
  const g = makeBuildingCanvases(b, 44, 12, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1);

  drawGroundShadow(ctx, ox - 6, oy + fh - 16, fw + 12, 22, 0.30);

  // Deep Red-Terracotta Mission Barrel-Tile Hip Roof (with crisp dark patina-copper eaves crest!)
  drawTiledRoof(ctx, ox - 3, oy - 22, fw + 6, 26, 'terracotta', 10);
  // Ornate patina-green copper eaves gutter & tiny acroteria finials at corners + center!
  rect(ctx, ox - 4, oy + 2, fw + 8, 3, CORE_PAL.verdigrisDark);
  rect(ctx, ox - 3, oy + 2, fw + 6, 1, CORE_PAL.verdigrisHi);
  for (const fx of [ox - 2, cx, ox + fw + 1]) {
    rect(ctx, fx - 1, oy - 26, 3, 5, CORE_PAL.verdigrisDark);
    px(ctx, fx, oy - 27, CORE_PAL.verdigrisHi);
  }
  // THREE Long Horizontal Patina-Green Glass Roof Skylight Monitors along the ridge!
  const skylights = [
    [ox + 20, 42],
    [cx - 18, 36],
    [ox + fw - 62, 42],
  ];
  for (const [sx, sw] of skylights) {
    box(ctx, sx, oy - 24, sw, 9, CORE_PAL.verdigrisMid, CORE_PAL.verdigrisOut);
    rect(ctx, sx + 1, oy - 23, sw - 2, 2, CORE_PAL.verdigrisHi);
    for (let px0 = sx + 3; px0 < sx + sw - 4; px0 += 6) {
      rect(ctx, px0, oy - 20, 4, 4, PAL.winDayHi);
      rect(nctx, px0, oy - 20, 4, 4, PAL.winNightMid);
    }
  }

  // Grand White Sierra Granite Classical Entablature & Frieze ("THE UNIVERSITY LIBRARY")
  const entY = oy + 5;
  drawCornice(ctx, ox - 3, entY, fw + 6, 6, { hi: CORE_PAL.sierraWhite, mid: CORE_PAL.sierraLight });
  box(ctx, ox, entY + 6, fw, 9, CORE_PAL.sierraLight, PAL.outStone);
  rect(ctx, ox + 1, entY + 7, fw - 2, 2, CORE_PAL.sierraWhite);
  drawCenteredPixelText(ctx, 'THE UNIVERSITY LIBRARY', ox + 4, entY + 8, fw - 8, CORE_PAL.sierraDeep, 1);

  // Main Beaux-Arts White Granite Body
  const colTop = entY + 15;
  const colH = 44;
  const groundTop = colTop + colH + 3;
  const groundH = (oy + fh - 10) - groundTop;
  box(ctx, ox, colTop, fw, (oy + fh - 6) - colTop, CORE_PAL.sierraLight, PAL.outStone);
  drawGraniteWall(ctx, ox + 1, colTop + 1, fw - 2, (oy + fh - 8) - colTop, 303);

  // UPPER GRAND READING ROOM COLONNADE:
  // 11 Tall Dark Bronze-Mullioned Reading Room Windows separated by 12 Fluted Corinthian Columns!
  // Left wing (4 bays), wider Central Triple-Bay Portico (cx-22..cx+22), Right wing (4 bays)
  const leftBays = [ox + 10, ox + 26, ox + 42, ox + 58];
  const rightBays = [ox + fw - 70, ox + fw - 54, ox + fw - 38, ox + fw - 22];

  const drawDoeReadingWindow = (wx, ww) => {
    // Deep recessed dark window bay with classic 3x4 bronze mullions
    box(ctx, wx, colTop + 4, ww, colH - 7, '#24303b', PAL.outStone);
    rect(ctx, wx + 1, colTop + 5, ww - 2, colH - 9, PAL.winDayDark);
    rect(ctx, wx + 1, colTop + 5, ww - 2, 3, '#1e2a36');
    // Subtle warm sky gleam
    px(ctx, wx + 2, colTop + colH - 7, PAL.winDayHi);
    px(ctx, wx + 3, colTop + colH - 8, PAL.winDayHi);

    // Nighttime warm amber North Reading Room glow!
    rect(nctx, wx + 1, colTop + 5, ww - 2, colH - 9, PAL.winNightMid);
    rect(nctx, wx + 2, colTop + 9, Math.max(2, ww - 4), colH - 16, PAL.winNightHi);
    if (ww >= 10) {
      rect(nctx, wx + 3, colTop + 14, ww - 6, colH - 24, PAL.winNightCore);
    }

    // Crisp bronze mullions stamped over both Day & Night glass
    for (let my = colTop + 13; my < colTop + colH - 6; my += 9) {
      rect(ctx, wx + 1, my, ww - 2, 1, PAL.bronzeDark);
      rect(nctx, wx + 1, my, ww - 2, 1, PAL.outWarm);
    }
    const midX = wx + (ww >> 1);
    rect(ctx, midX, colTop + 5, 1, colH - 9, PAL.bronzeDark);
    rect(nctx, midX, colTop + 5, 1, colH - 9, PAL.outWarm);
  };

  for (const wx of leftBays) drawDoeReadingWindow(wx, 11);
  for (const wx of rightBays) drawDoeReadingWindow(wx, 11);

  // Central Triple-Bay Grand Window flanked by slender white ionic interior piers!
  drawDoeReadingWindow(cx - 21, 10);
  drawDoeReadingWindow(cx - 8, 16);
  drawDoeReadingWindow(cx + 11, 10);
  rect(ctx, cx - 11, colTop + 4, 3, colH - 7, CORE_PAL.sierraWhite);
  rect(ctx, cx + 8, colTop + 4, 3, colH - 7, CORE_PAL.sierraWhite);

  // 12 Monumental Fluted White Corinthian Columns framing every single bay!
  const colXs = [
    ox + 4, ox + 21, ox + 37, ox + 53, ox + 69,
    cx - 26, cx + 21,
    ox + fw - 75, ox + fw - 59, ox + fw - 43, ox + fw - 27, ox + fw - 10,
  ];
  for (const x of colXs) {
    drawColumn(ctx, x, colTop + 1, 5, colH - 1, {
      hi: CORE_PAL.sierraWhite,
      light: CORE_PAL.sierraLight,
      mid: CORE_PAL.sierraMid,
      dark: CORE_PAL.sierraShade,
      order: 'corinthian',
    });
  }

  // Horizontal Granite Belt Course separating Colonnade from Rusticated Ground Story
  drawCornice(ctx, ox - 1, colTop + colH, fw + 2, 4, { hi: CORE_PAL.sierraWhite, mid: CORE_PAL.sierraLight, dentils: false });

  // Ground-Story Square Windows across both wings
  for (const wx of [...leftBays, ...rightBays]) {
    drawWindow(ctx, nctx, wx + 1, groundTop + 3, 9, Math.max(10, groundH - 8), {
      frame: CORE_PAL.sierraWhite,
      sill: CORE_PAL.sierraShade,
      warmColor: PAL.winNightGlow,
    });
  }

  // Recessed Bronze Double Portal Doors beneath Patina-Green Copper Hood!
  box(ctx, cx - 14, groundTop, 28, groundH + 4, CORE_PAL.sierraWhite, PAL.outStone);
  rect(ctx, cx - 15, groundTop - 2, 30, 3, CORE_PAL.verdigrisDark);
  rect(ctx, cx - 14, groundTop - 2, 28, 1, CORE_PAL.verdigrisHi);
  drawDoor(ctx, nctx, cx - 10, groundTop + 3, 20, groundH, {
    frame: CORE_PAL.verdigrisOut,
    panel: '#2d3b37',
    steps: false,
  });

  // Grand Curved White Sierra Granite Entrance Steps + Flanking Balustrades + Twin Pyramid Skylights!
  drawStairs(ctx, cx - 22, oy + fh - 10, 44, 4, { stepDepth: 2, flared: true, treadHi: CORE_PAL.sierraWhite });
  // Balustrade terraces left & right
  for (const tx of [ox + 2, ox + fw - 54]) {
    box(ctx, tx, oy + fh - 10, 52, 7, CORE_PAL.sierraLight, PAL.outStone);
    rect(ctx, tx + 1, oy + fh - 9, 50, 1, CORE_PAL.sierraWhite);
    for (let bx = tx + 4; bx < tx + 48; bx += 4) {
      rect(ctx, bx, oy + fh - 7, 2, 3, CORE_PAL.sierraDeep);
    }
  }
  // Iconic Pair of Low Glass-Pyramid Roofed Terrace Skylight Pavilions (`front_01.jpg`!)
  for (const px0 of [ox + 26, ox + fw - 44]) {
    box(ctx, px0, oy + fh - 14, 18, 10, CORE_PAL.sierraLight, PAL.outStone);
    // Crisp pyramid glass roof
    for (let r = 0; r < 5; r++) {
      const hw = 9 - r * 2;
      rect(ctx, px0 + 9 - hw, oy + fh - 15 - r, hw * 2, 1, r === 4 ? PAL.winDayHi : PAL.winDayMid);
      px(ctx, px0 + 9 - hw, oy + fh - 15 - r, PAL.outSlate);
      px(ctx, px0 + 8 + hw, oy + fh - 15 - r, PAL.outSlate);
    }
    rect(nctx, px0 + 5, oy + fh - 17, 8, 2, PAL.winNightMid);
  }

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 4. MOFFITT UNDERGRADUATE LIBRARY & FSM CAFÉ (1970 Cantilevered Brutalist Concrete!)
 * ========================================================================== */

function bakeMoffittFsm(b) {
  // Footprint: (55, 37, w=9, h=7) -> 144x112 px; East side faces Memorial Glade w/ FSM Café!
  const g = makeBuildingCanvases(b, 38, 8, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  drawGroundShadow(ctx, ox - 4, oy + fh - 14, fw + 10, 18, 0.28);

  const mainW = fw - 34; // 110px Moffitt Brutalist main block; east 34px sunny FSM Café terrace

  // Flat Brutalist concrete rooftop penthouse + mechanical screen
  box(ctx, ox + 12, oy - 24, mainW - 24, 10, CORE_PAL.mofMid, PAL.outStone);
  rect(ctx, ox + 14, oy - 23, mainW - 28, 3, CORE_PAL.mofHi);
  box(ctx, ox - 2, oy - 14, mainW + 4, 12, CORE_PAL.mofLight, PAL.outStone);
  rect(ctx, ox, oy - 13, mainW, 3, CORE_PAL.mofHi);

  // Main Brutalist body recessed behind concrete corner stair cores
  box(ctx, ox, oy - 2, mainW, fh - 2, CORE_PAL.mofMid, PAL.outStone);

  // 3 Stacked Iconic Cantilevered Precast Concrete Floors with Notched Horizontal Slot Railings!
  for (let floor = 0; floor < 3; floor++) {
    const fy = oy + floor * 26;
    // Deeply shadowed recessed ribbon glass window band (glowing late-night undergrad study warm!)
    rect(ctx, ox + 14, fy, mainW - 28, 12, '#1f262e');
    for (let wx = ox + 16; wx < ox + mainW - 20; wx += 11) {
      const isLit = ((floor * 5 + wx) % 4) !== 0;
      rect(ctx, wx, fy + 2, 9, 9, PAL.winDayDark);
      px(ctx, wx + 1, fy + 8, PAL.winDayHi);
      if (isLit) {
        rect(nctx, wx, fy + 2, 9, 9, PAL.winNightMid);
        rect(nctx, wx + 1, fy + 3, 7, 6, PAL.winNightHi);
      }
    }
    // Cast shadow from concrete ceiling slab above
    drawEavesShadow(ctx, ox + 14, fy, mainW - 28, 3);

    // Signature Moffitt Notched Horizontal Concrete Balcony Rail + Square Spacer Blocks (`front_01.jpg`!)
    rect(ctx, ox + 12, fy + 10, mainW - 24, 3, CORE_PAL.mofHi);
    rect(ctx, ox + 12, fy + 13, mainW - 24, 2, CORE_PAL.mofShadow);
    for (let sx = ox + 18; sx < ox + mainW - 16; sx += 16) {
      rect(ctx, sx, fy + 12, 4, 4, CORE_PAL.mofHi);
      rect(ctx, sx + 3, fy + 12, 1, 4, CORE_PAL.mofDark);
    }

    // Massive Heavy Cantilevered Precast Concrete Spandrel Slab with Panel Seams
    box(ctx, ox - 2, fy + 15, mainW + 4, 10, CORE_PAL.mofLight, PAL.outStone);
    rect(ctx, ox, fy + 16, mainW, 2, CORE_PAL.mofHi);
    rect(ctx, ox, fy + 23, mainW, 1, CORE_PAL.mofDark);
    for (let jx = ox + 22; jx < ox + mainW - 10; jx += 26) {
      rect(ctx, jx, fy + 16, 1, 8, CORE_PAL.mofDark);
    }
  }

  // Solid Brutalist Concrete Corner Stair Tower Slabs framing left & right edges (`side_01.jpg`!)
  for (const tx of [ox, ox + mainW - 14]) {
    box(ctx, tx, oy - 10, 14, fh - 16, CORE_PAL.mofLight, PAL.outStone);
    drawConcreteWall(ctx, tx + 1, oy - 9, 12, fh - 18, { hi: CORE_PAL.mofHi, light: CORE_PAL.mofLight, mid: CORE_PAL.mofMid, dark: CORE_PAL.mofDark, panelH: 10, panelW: 12 });
  }

  // Recessed Ground-Floor Entrance Arcade ("MOFFITT LIBRARY") + 3 Dark Bronze Double Doors!
  const entY = oy + 78;
  rect(ctx, ox + 2, entY, mainW - 4, fh - 81, CORE_PAL.mofShadow);
  box(ctx, ox + 12, entY + 2, mainW - 24, 9, CORE_PAL.mofMid, PAL.outStone);
  drawCenteredPixelText(ctx, 'MOFFITT LIBRARY', ox + 12, entY + 4, mainW - 24, PAL.outWarm, 1);
  // Three signature dark anodized bronze double doors (`front_01.jpg`!)
  for (const dx of [ox + 18, ox + 46, ox + 74]) {
    drawDoor(ctx, nctx, dx, entY + 12, 18, fh - 94, {
      frame: PAL.outSlate,
      panel: '#22262b',
      steps: false,
      warmColor: PAL.winNightHi,
    });
  }
  // Cute Iconic Cal Blue Outdoor Book-Return Drop Box right outside door (`front_01.jpg` bottom-right!)
  box(ctx, ox + mainW - 12, oy + fh - 13, 8, 10, PAL.calBlueHi, PAL.outSlate);
  rect(ctx, ox + mainW - 11, oy + fh - 12, 6, 2, PAL.bartGlow);
  rect(ctx, ox + mainW - 10, oy + fh - 9, 4, 1, PAL.creamHi);

  // Sunny East Wooden Free Speech Movement (FSM) Café Pavilion facing Memorial Glade (`doorTile: 64,41`)!
  const cafeX = ox + mainW - 1;
  const cafeW = fw - mainW + 3;
  box(ctx, cafeX, oy + 16, cafeW, fh - 20, PAL.woodLight, PAL.outWood);
  drawWoodWall(ctx, cafeX + 1, oy + 17, cafeW - 2, fh - 22, 'vertical', 404);
  drawShingleRoof(ctx, cafeX - 2, oy + 4, cafeW + 4, 14, { style: 'wood', hipInset: 3, rafterTails: true });
  drawSignboard(ctx, nctx, cafeX + 2, oy + 20, cafeW - 4, 10, 'FSM CAFE', PAL.woodDeep, PAL.calGoldHi, PAL.outWood);
  drawAwning(ctx, cafeX + 2, oy + 32, cafeW - 4, 8, PAL.calBlueHi, PAL.creamHi, PAL.outWood);
  drawWindow(ctx, nctx, cafeX + 5, oy + 44, cafeW - 10, 20, { frame: PAL.woodDark, sill: PAL.woodHi, warmColor: PAL.winNightHi });
  drawStringLights(ctx, nctx, cafeX + 2, oy + 41, cafeX + cafeW - 2, oy + 41, 3, 5);
  drawDoor(ctx, nctx, cafeX + 9, oy + fh - 24, 15, 20, { frame: PAL.outWood, panel: PAL.woodMid });

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 5. SPROUL HALL (1941 Classical Granite, 4 Ionic Columns, Triangular Pediment & Steps!)
 * ========================================================================== */

function bakeSproulHall(b) {
  // Footprint: (86, 77, w=9, h=7) -> 144x112 px; Iconic Mario Savio steps face Sproul Plaza!
  const g = makeBuildingCanvases(b, 38, 12, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1) + 2;

  drawGroundShadow(ctx, ox - 6, oy + fh - 14, fw + 12, 18, 0.28);

  // Terracotta Mission Barrel-Tile Hip Roof peeking over Classical White Attic Parapet (`sproul-plaza/front_01.jpg`!)
  drawTiledRoof(ctx, ox + 2, oy - 22, fw - 2, 22, 'terracotta', 10);
  // Classical pale gray-ivory attic story & parapet
  box(ctx, ox + 4, oy - 4, fw - 4, 12, CORE_PAL.sierraLight, PAL.outStone);
  rect(ctx, ox + 5, oy - 3, fw - 6, 2, CORE_PAL.sierraWhite);
  for (let awx = ox + 16; awx < ox + fw - 14; awx += 22) {
    rect(ctx, awx, oy, 8, 4, PAL.winDayDark);
  }
  drawCornice(ctx, ox + 1, oy + 6, fw + 2, 5, { hi: CORE_PAL.sierraWhite, mid: CORE_PAL.sierraLight });

  // Main 1941 Neoclassical Pale Granite Body
  const wallY = oy + 11;
  const wallH = fh - 16;
  box(ctx, ox + 4, wallY, fw - 4, wallH, CORE_PAL.sierraLight, PAL.outStone);
  drawGraniteWall(ctx, ox + 5, wallY + 1, fw - 6, wallH - 2, 1212);

  // Symmetrical Wing Windows (3 stories: small square top, tall multi-pane 2nd & 1st!)
  for (const wx of [ox + 12, ox + 27, ox + fw - 36, ox + fw - 21]) {
    drawWindow(ctx, nctx, wx, wallY + 8, 9, 10, { frame: CORE_PAL.sierraWhite, sill: CORE_PAL.sierraShade, mullions: true });
    drawWindow(ctx, nctx, wx, wallY + 26, 9, 18, { frame: CORE_PAL.sierraWhite, sill: CORE_PAL.sierraShade, mullions: true });
    drawWindow(ctx, nctx, wx, wallY + 54, 9, 20, { frame: CORE_PAL.sierraWhite, sill: CORE_PAL.sierraShade, mullions: true });
  }

  // ICONIC PROJECTING CENTRAL PORTICO: 4 Monumental Ionic Columns + Bold Triangular Pediment!
  const portW = 64;
  const portX = cx - (portW >> 1);
  // Dark shadowed recessed portico backdrop behind the 4 Ionic columns
  box(ctx, portX, wallY + 6, portW, wallH - 12, CORE_PAL.sierraShade, PAL.outStone);

  // Bold Classical Triangular Pediment rising proud above cornice!
  drawPediment(ctx, cx, oy - 12, portW + 10, 19, {
    trim: CORE_PAL.sierraWhite,
    fill: CORE_PAL.sierraLight,
    shadow: CORE_PAL.sierraShade,
  });
  box(ctx, portX - 4, wallY + 3, portW + 8, 8, CORE_PAL.sierraLight, PAL.outStone);
  rect(ctx, portX - 3, wallY + 4, portW + 6, 1, CORE_PAL.sierraWhite);
  drawCenteredPixelText(ctx, 'SPROUL HALL', portX, wallY + 5, portW, PAL.outStone, 1);

  // 3 Recessed Central Bays: upper windows, middle doors w/ iron Juliet balconies, 3 tall entry doors!
  const bayXs = [cx - 21, cx - 5, cx + 11];
  for (const bx of bayXs) {
    drawWindow(ctx, nctx, bx, wallY + 14, 10, 10, { frame: CORE_PAL.sierraLight, mullions: false });
    drawWindow(ctx, nctx, bx, wallY + 30, 10, 18, { frame: CORE_PAL.sierraLight, mullions: true, warmColor: PAL.winNightHi });
    // Ornate dark wrought-iron Juliet balcony railing (`sproul-plaza/front_01.jpg`!)
    rect(ctx, bx - 1, wallY + 44, 12, 5, PAL.outSlate);
    for (let ix = bx; ix < bx + 11; ix += 2) px(ctx, ix, wallY + 46, CORE_PAL.sierraMid);
    // Tall glass-paned entry door
    drawDoor(ctx, nctx, bx, wallY + 56, 10, 24, { frame: CORE_PAL.sierraLight, panel: PAL.winDayDark, doubleDoor: false, steps: false });
  }

  // 4 Towering Fluted Ionic Columns standing proud across the portico!
  const colXs = [portX + 1, portX + 19, portX + 39, portX + 57];
  for (const x of colXs) {
    drawColumn(ctx, x, wallY + 10, 6, wallH - 22, {
      hi: CORE_PAL.sierraWhite,
      light: CORE_PAL.sierraLight,
      mid: CORE_PAL.sierraMid,
      dark: CORE_PAL.sierraShade,
      order: 'ionic',
    });
  }

  // Wide Famous Mario Savio Free Speech Movement Granite Steps!
  // Both front grand steps AND west terrace approach steps connecting cleanly to Sproul Plaza (`doorTile: 85,80`)!
  drawStairs(ctx, portX - 8, oy + fh - 11, portW + 16, 4, { stepDepth: 2, flared: true, treadHi: CORE_PAL.sierraWhite });
  drawStairs(ctx, ox - 5, wallY + 26, wallH - 34, 3, { orientation: 'vertical', stepDepth: 3, treadHi: CORE_PAL.sierraWhite });

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 6. MLK JR. STUDENT UNION (Steel-Grid Sun-Trellis Roof + Fin Piers + Glass Atrium!)
 * ========================================================================== */

function bakeMlkUnion(b) {
  // Footprint: (61, 77, w=9, h=6) -> 144x96 px; Faces EAST onto Sproul Plaza (`doorTile: 70,80`)!
  const g = makeBuildingCanvases(b, 38, 10, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  drawGroundShadow(ctx, ox - 4, oy + fh - 12, fw + 10, 16, 0.28);

  // Upper Modernist 4-Story Block (`sproul-plaza/side_01.jpg` & `side_02.jpg`)
  const bodyW = fw - 26;

  // Dramatic Cantilevered Steel-Grid Sun-Trellis Pergola Overhang crowning the roof!
  box(ctx, ox + 10, oy - 24, bodyW - 14, 10, CORE_PAL.sierraLight, PAL.outSlate);
  rect(ctx, ox - 6, oy - 16, bodyW + 16, 3, PAL.outSlate);
  rect(ctx, ox - 5, oy - 15, bodyW + 14, 1, PAL.concHi);
  // Crisp open steel trellis louvers casting rhythm across roof cornice
  for (let lx = ox - 4; lx < ox + bodyW + 8; lx += 5) {
    rect(ctx, lx, oy - 19, 2, 6, PAL.concHi);
    px(ctx, lx, oy - 20, PAL.outSlate);
  }
  drawEavesShadow(ctx, ox, oy - 13, bodyW + 4, 3);

  // Upper building parapet & tall Cream Vertical Concrete Fin Piers alternating with Terracotta-Rose Spandrels!
  box(ctx, ox, oy - 10, bodyW, 56, CORE_PAL.sierraLight, PAL.outStone);
  rect(ctx, ox + 1, oy - 9, bodyW - 2, 7, CORE_PAL.sierraWhite);
  for (let bx = ox + 4; bx < ox + bodyW - 8; bx += 13) {
    // Muted terracotta-rose masonry bay & tall glass windows (`side_01.jpg`!)
    rect(ctx, bx + 4, oy - 2, 9, 44, CORE_PAL.mlkRoseMid);
    rect(ctx, bx + 5, oy, 7, 15, PAL.winDayMid);
    rect(ctx, bx + 5, oy + 22, 7, 17, PAL.winDayMid);
    // Warm student union study lounge lights at night!
    rect(nctx, bx + 5, oy, 7, 15, PAL.winNightHi);
    rect(nctx, bx + 5, oy + 22, 7, 17, PAL.winNightMid);
    // Tall projecting pale-cream concrete fin pier
    rect(ctx, bx, oy - 2, 4, 46, CORE_PAL.sierraWhite);
    rect(ctx, bx + 3, oy - 2, 1, 46, CORE_PAL.sierraShade);
  }
  // Upper terrace glass/metal balustrade balcony
  box(ctx, ox - 1, oy + 42, bodyW + 2, 5, CORE_PAL.sierraWhite, PAL.outSlate);
  for (let rx = ox + 2; rx < ox + bodyW; rx += 3) {
    px(ctx, rx, oy + 44, PAL.concDark);
  }

  // Lower Sleek Angled Modern Glass-and-Aluminum Student Union Atrium (`side_01.jpg`!)
  const atrY = oy + 47;
  const atrH = (oy + fh - 3) - atrY;
  // Slanted crisp aluminum roof brow
  for (let x = ox; x < ox + bodyW + 4; x++) {
    const t = (x - ox) / (bodyW + 4);
    const slopeY = atrY + Math.round(Math.abs(t - 0.38) * 9);
    rect(ctx, x, slopeY, 1, 4, PAL.concHi);
    px(ctx, x, slopeY, PAL.outSlate);
    px(ctx, x, slopeY + 4, PAL.outSlate);
  }
  // Sparkling floor-to-ceiling curtain-wall glass lobby
  box(ctx, ox + 2, atrY + 6, bodyW - 2, atrH - 6, PAL.winDayMid, PAL.outSlate);
  rect(nctx, ox + 4, atrY + 8, bodyW - 6, atrH - 10, PAL.winNightHi);
  for (let mx = ox + 10; mx < ox + bodyW - 4; mx += 11) {
    rect(ctx, mx, atrY + 6, 1, atrH - 6, PAL.outSlate);
    rect(nctx, mx, atrY + 6, 1, atrH - 6, PAL.outWarm);
  }
  // Subtle Cal Gold script accent & "MLK UNION" sign
  drawPixelSign(ctx, nctx, ox + 14, oy - 8, 54, 9, 'MLK UNION', { bg: PAL.calBlue, fg: PAL.calGoldHi, border: PAL.outSlate });
  // Diagonal exterior metal-railed concrete staircase (`side_02.jpg`!)
  for (let s = 0; s < 14; s++) {
    rect(ctx, ox + 64 + s * 2, oy + fh - 5 - s, 5, 2, PAL.concHi);
    px(ctx, ox + 64 + s * 2, oy + fh - 8 - s, PAL.outSlate);
  }
  drawDoor(ctx, nctx, ox + 30, oy + fh - 22, 18, 19, { frame: PAL.outSlate, panel: PAL.charcoalMid });

  // East Sproul-Facing Signature White Zig-Zag Folded-Plate Golden Bear Canopy (`sproul-plaza/front_02.jpg`!)
  const gbX = ox + bodyW - 2;
  const gbW = fw - bodyW + 4;
  box(ctx, gbX, oy + 36, gbW, fh - 39, PAL.winDayDark, PAL.outSlate);
  rect(nctx, gbX + 2, oy + 42, gbW - 4, fh - 48, PAL.winNightMid);
  // Unmistakable white folded-plate zig-zag roof canopy + round golden bear crest!
  for (let i = 0; i < 2; i++) {
    const px0 = gbX - 2 + i * 15;
    for (let r = 0; r < 8; r++) {
      const wThis = 15 - r * 2;
      rect(ctx, px0 + r, oy + 35 - r, Math.max(1, wThis), 1, r < 2 ? PAL.roofLight : CORE_PAL.sierraWhite);
    }
  }
  rect(ctx, gbX - 2, oy + 35, gbW + 4, 2, PAL.outStone);
  pixelEllipse(ctx, gbX + (gbW >> 1), oy + 43, 5, 5, PAL.calBlue);
  pixelEllipse(ctx, gbX + (gbW >> 1), oy + 43, 3.8, 3.8, PAL.calGoldHi);
  drawDoor(ctx, nctx, gbX + 7, oy + fh - 21, 14, 18, { frame: PAL.outSlate, panel: PAL.calBlueDark });

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 7. WHEELER HALL (Twin End-Pavilions, 6-Col Colonnade, Urns & Golden-Ochre Arched Doors!)
 * ========================================================================== */

function bakeWheelerHall(b) {
  // Footprint: (81, 62, w=10, h=6) -> 160x96 px; Faithful to `wheeler-hall/front_01.jpg`!
  const g = makeBuildingCanvases(b, 40, 8, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1);

  drawGroundShadow(ctx, ox - 4, oy + fh - 14, fw + 8, 18, 0.28);

  // Terracotta Red Tile Hip Roof peeking behind White Granite Attic & Classical Stone Urns!
  drawTiledRoof(ctx, ox + 6, oy - 24, fw - 12, 18, 'terracotta', 8);

  // Stepped White Granite Attic Story + Row of Iconic Carved Stone Urn Finials (`front_01.jpg`!)
  box(ctx, ox + 28, oy - 12, fw - 56, 12, CORE_PAL.sierraLight, PAL.outStone);
  rect(ctx, ox + 29, oy - 11, fw - 58, 2, CORE_PAL.sierraWhite);
  for (let ux = ox + 36; ux < ox + fw - 36; ux += 14) {
    // Classic Beaux-Arts carved stone roof urn!
    rect(ctx, ux, oy - 16, 4, 4, CORE_PAL.sierraWhite);
    rect(ctx, ux + 1, oy - 18, 2, 2, CORE_PAL.sierraLight);
    px(ctx, ux + 1, oy - 15, CORE_PAL.sierraShade);
  }
  // Twin taller End-Pavilion Attic Crowns (left & right!)
  for (const px0 of [ox, ox + fw - 30]) {
    box(ctx, px0, oy - 16, 30, 16, CORE_PAL.sierraLight, PAL.outStone);
    rect(ctx, px0 + 1, oy - 15, 28, 3, CORE_PAL.sierraWhite);
    drawWindow(ctx, nctx, px0 + 10, oy - 10, 10, 7, { frame: CORE_PAL.sierraWhite, mullions: false });
  }

  // Grand White Granite Cornice
  drawCornice(ctx, ox - 2, oy, fw + 4, 5, { hi: CORE_PAL.sierraWhite, mid: CORE_PAL.sierraLight });

  // Main Beaux-Arts White Sierra Granite Wall Body
  const wallY = oy + 5;
  const arcadeY = oy + 56;
  box(ctx, ox, wallY, fw, fh - 8, CORE_PAL.sierraLight, PAL.outStone);
  drawGraniteWall(ctx, ox + 1, wallY + 1, fw - 2, fh - 10, 707);

  // TWIN PROJECTING END-PAVILIONS with Giant Tall Semicircular Arched Auditorium Windows!
  for (const px0 of [ox, ox + fw - 30]) {
    box(ctx, px0, wallY, 30, arcadeY - wallY, CORE_PAL.sierraLight, PAL.outStone);
    rect(ctx, px0 + 1, wallY + 1, 5, arcadeY - wallY - 2, CORE_PAL.sierraWhite);
    rect(ctx, px0 + 24, wallY + 1, 5, arcadeY - wallY - 2, CORE_PAL.sierraWhite);
    // Iconic Giant Arched Auditorium Window
    drawArchedWindow(ctx, nctx, px0 + 8, wallY + 7, 14, 34, {
      frame: CORE_PAL.sierraWhite,
      sill: CORE_PAL.sierraShade,
      warmColor: PAL.winNightHi,
    });
    // Little Cal Blue/Gold campus banner below end window (`front_01.jpg`!)
    rect(ctx, px0 + 6, wallY + 43, 18, 4, PAL.calBlue);
    rect(ctx, px0 + 8, wallY + 44, 14, 2, PAL.calGold);
  }

  // CENTRAL 6-COLUMN IONIC COLONNADE spanning 2 upper lecture stories!
  const midX0 = ox + 30;
  const midW = fw - 60; // 100px
  rect(ctx, midX0, wallY + 2, midW, arcadeY - wallY - 2, CORE_PAL.sierraShade);
  for (let i = 0; i < 5; i++) {
    const bx = midX0 + 6 + i * 19;
    drawWindow(ctx, nctx, bx, wallY + 6, 11, 16, { frame: CORE_PAL.sierraWhite, sill: CORE_PAL.sierraMid, warmColor: PAL.winNightHi });
    drawWindow(ctx, nctx, bx, wallY + 28, 11, 16, { frame: CORE_PAL.sierraWhite, sill: CORE_PAL.sierraMid, warmColor: PAL.winNightMid });
  }
  for (let i = 0; i < 6; i++) {
    const colX = midX0 + i * 19;
    drawColumn(ctx, colX, wallY + 2, 5, arcadeY - wallY - 3, {
      hi: CORE_PAL.sierraWhite,
      light: CORE_PAL.sierraLight,
      mid: CORE_PAL.sierraMid,
      dark: CORE_PAL.sierraShade,
      order: 'ionic',
    });
  }

  // Rusticated Ground-Level Arcade of 7 Semicircular Arches housing Wheeler's Signature GOLDEN-OCHRE Doors!
  drawCornice(ctx, ox - 1, arcadeY - 2, fw + 2, 4, { hi: CORE_PAL.sierraWhite, mid: CORE_PAL.sierraLight, dentils: false });
  for (let i = 0; i < 7; i++) {
    const ax = ox + 10 + i * 21;
    // Recessed white stone semicircular arch
    rect(ctx, ax - 1, arcadeY + 6, 14, 24, CORE_PAL.sierraDeep);
    rect(ctx, ax, arcadeY + 4, 12, 2, CORE_PAL.sierraDeep);
    rect(ctx, ax + 2, arcadeY + 3, 8, 1, CORE_PAL.sierraDeep);
    // Iconic Warm Golden-Ochre Wheeler Double Doors glowing warmly at dusk/night!
    drawDoor(ctx, nctx, ax + 1, arcadeY + 9, 10, 20, {
      frame: CORE_PAL.wheelerDoorDark,
      panel: CORE_PAL.wheelerDoorMid,
      arched: true,
      doubleDoor: true,
      steps: false,
      warmColor: PAL.winNightHi,
    });
    rect(ctx, ax + 2, arcadeY + 21, 3, 6, CORE_PAL.wheelerDoorHi);
  }
  drawSignboard(ctx, nctx, cx - 28, arcadeY - 1, 56, 8, 'WHEELER HALL', CORE_PAL.sierraWhite, PAL.outStone, CORE_PAL.sierraShade, false);

  // Broad Famous Wheeler Hall Granite Entrance Steps!
  drawStairs(ctx, ox + 22, oy + fh - 9, fw - 44, 4, { stepDepth: 2, flared: true, treadHi: CORE_PAL.sierraWhite });

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 8. SOUTH HALL (1873 Second Empire Victorian Red Brick, Slate Mansard & T-Staircase!)
 * ========================================================================== */

function bakeSouthHall(b) {
  // Footprint: (86, 52, w=7, h=6) -> 112x96 px; Faithful to `south-hall/front_01.jpg` & `front_02.jpg`!
  const g = makeBuildingCanvases(b, 42, 8, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1);

  drawGroundShadow(ctx, ox - 4, oy + fh - 12, fw + 8, 18, 0.28);

  // Steep Dark-Slate Second Empire Mansard Roof with Subtle Banding & Wrought-Iron Cresting!
  drawMansardRoof(ctx, ox - 2, oy - 22, fw + 4, 26, {
    hi: PAL.slateHi,
    mid: PAL.slateMid,
    dark: PAL.slateDark,
    deep: PAL.slateDeep,
    inset: 6,
    cresting: true,
  });

  // Two Sturdy Red-Brick Rectangular Corner Pavilion Towers / Chimneys rising at Left & Right (`front_01.jpg`!)
  for (const tx of [ox + 2, ox + fw - 16]) {
    box(ctx, tx, oy - 24, 14, 24, CORE_PAL.shBrickMid, PAL.outBrick);
    drawBrickWall(ctx, tx + 1, oy - 23, 12, 22, 'red', 610);
    box(ctx, tx - 1, oy - 26, 16, 4, CORE_PAL.shBuffHi, PAL.outStone);
    rect(ctx, tx + 3, oy - 16, 8, 12, CORE_PAL.shBrickDark);
    rect(ctx, tx + 5, oy - 14, 4, 8, CORE_PAL.shBuffMid);
  }

  // Paired & Tripled Arched Victorian Dormer Windows across the Slate Mansard Roof!
  const dormerXs = [ox + 21, ox + 30, cx - 9, cx + 1, ox + fw - 38, ox + fw - 29];
  for (const dx of dormerXs) {
    box(ctx, dx, oy - 15, 8, 14, CORE_PAL.shBuffHi, PAL.outSlate);
    rect(ctx, dx + 1, oy - 17, 6, 2, CORE_PAL.shBuffMid);
    drawArchedWindow(ctx, nctx, dx + 1, oy - 13, 6, 11, {
      frame: CORE_PAL.shBuffHi,
      sill: CORE_PAL.shBuffDark,
      mullions: false,
      warmColor: PAL.winNightHi,
    });
  }

  // Bracketed Buff-Stone Cornice separating Mansard Roof from 1873 Brick Facade
  drawCornice(ctx, ox - 3, oy + 4, fw + 6, 5, { hi: CORE_PAL.shBuffHi, mid: CORE_PAL.shBuffMid, dark: CORE_PAL.shBuffDark });

  // Warm 1873 Dusty Red-Brown Brick Masonry Body
  const wallY = oy + 9;
  const baseY = oy + fh - 16;
  const wallH = baseY - wallY;
  box(ctx, ox, wallY, fw, wallH, CORE_PAL.shBrickMid, PAL.outBrick);
  drawBrickWall(ctx, ox + 1, wallY + 1, fw - 2, wallH - 2, 'red', 606);

  // Horizontal Buff-Stone Stringcourse Belt dividing 2nd & 1st Floors + Vertical Buff Pilasters!
  rect(ctx, ox + 1, wallY + 31, fw - 2, 4, CORE_PAL.shBuffHi);
  rect(ctx, ox + 1, wallY + 34, fw - 2, 1, CORE_PAL.shBuffDark);
  for (const px0 of [ox + 1, ox + 17, ox + fw - 21, ox + fw - 5]) {
    rect(ctx, px0, wallY + 1, 4, wallH - 2, CORE_PAL.shBuffMid);
    rect(ctx, px0, wallY + 1, 2, wallH - 2, CORE_PAL.shBuffHi);
  }

  // Rusticated Rough-Cut Cool-Gray Granite Basement Base (`front_01.jpg` & `front_02.jpg`!)
  box(ctx, ox, baseY, fw, 15, CORE_PAL.shBaseMid, PAL.outStone);
  for (let row = 0; row < 13; row += 4) {
    const off = ((row / 4) & 1) * 4;
    for (let col = off; col < fw - 2; col += 8) {
      const r = hash2D(col, row, 618);
      rect(ctx, ox + 1 + col, baseY + 1 + row, Math.min(7, fw - 2 - col), 3, r < 0.35 ? CORE_PAL.shBaseLight : r > 0.7 ? CORE_PAL.shBaseDark : CORE_PAL.shBaseMid);
    }
  }
  // Basement windows
  for (const bwx of [ox + 8, ox + 25, ox + fw - 33, ox + fw - 16]) {
    drawWindow(ctx, nctx, bwx, baseY + 3, 7, 9, { frame: CORE_PAL.shBaseDark, mullions: false, lit: bwx % 2 === 0 });
  }

  // Tall Ornate Arched Victorian Windows across both Brick Stories!
  const winXs = [ox + 7, ox + 24, ox + 36, ox + fw - 45, ox + fw - 33, ox + fw - 16];
  for (const wx of winXs) {
    drawArchedWindow(ctx, nctx, wx, wallY + 6, 9, 21, {
      frame: CORE_PAL.shBuffHi,
      sill: CORE_PAL.shBuffDark,
      keystone: CORE_PAL.shBuffHi,
      warmColor: PAL.winNightHi,
    });
    if (Math.abs(wx + 4 - cx) > 14) {
      drawArchedWindow(ctx, nctx, wx, wallY + 38, 9, 21, {
        frame: CORE_PAL.shBuffHi,
        sill: CORE_PAL.shBuffDark,
        keystone: CORE_PAL.shBuffHi,
        warmColor: PAL.winNightMid,
      });
    }
  }

  // Iconic Projecting Buff-Stone Arched Victorian Front Portico + Paired Arched Windows Above!
  drawArchedWindow(ctx, nctx, cx - 10, wallY + 8, 9, 20, { frame: CORE_PAL.shBuffHi, sill: CORE_PAL.shBuffDark });
  drawArchedWindow(ctx, nctx, cx + 1, wallY + 8, 9, 20, { frame: CORE_PAL.shBuffHi, sill: CORE_PAL.shBuffDark });

  box(ctx, cx - 15, wallY + 30, 30, 35, CORE_PAL.shBuffMid, PAL.outStone);
  rect(ctx, cx - 16, wallY + 28, 32, 4, CORE_PAL.shBuffHi);
  // Portico top balustrade + carved stone columns flanking arched entry
  drawColumn(ctx, cx - 14, wallY + 33, 4, 28, { hi: CORE_PAL.shBuffHi, light: CORE_PAL.shBuffMid, mid: CORE_PAL.shBuffDark, dark: PAL.outStone });
  drawColumn(ctx, cx + 10, wallY + 33, 4, 28, { hi: CORE_PAL.shBuffHi, light: CORE_PAL.shBuffMid, mid: CORE_PAL.shBuffDark, dark: PAL.outStone });
  drawDoor(ctx, nctx, cx - 8, wallY + 38, 16, 24, {
    frame: PAL.outWood,
    panel: PAL.redwoodDark,
    arched: true,
    steps: false,
    warmColor: PAL.winNightHi,
  });

  // SIGNATURE DOUBLE-SIDED SYMMETRICAL T-SHAPED GRAND STONE STAIRCASE (`front_01.jpg` & `front_02.jpg`!)
  // Central balustraded landing + stone urn finials
  box(ctx, cx - 14, baseY - 4, 28, 19, CORE_PAL.shBuffMid, PAL.outStone);
  rect(ctx, cx - 13, baseY - 3, 26, 3, CORE_PAL.shBuffHi);
  for (let bx = cx - 11; bx <= cx + 10; bx += 3) {
    rect(ctx, bx, baseY + 1, 1, 5, PAL.outStone);
  }
  // Carved stone urns flanking landing top!
  for (const ux of [cx - 14, cx + 11]) {
    rect(ctx, ux, baseY - 7, 3, 3, CORE_PAL.shBuffHi);
    px(ctx, ux + 1, baseY - 8, PAL.creamHi);
  }
  // Left & Right descending symmetrical stair wings!
  for (let s = 0; s < 5; s++) {
    const sy = baseY + 1 + s * 3;
    const hRem = Math.max(2, 14 - s * 3);
    // Left stair wing descending west
    box(ctx, cx - 18 - s * 3, sy, 4, hRem, CORE_PAL.shBuffMid, PAL.outStone);
    rect(ctx, cx - 17 - s * 3, sy, 3, 2, CORE_PAL.shBuffHi);
    // Right stair wing descending east
    box(ctx, cx + 14 + s * 3, sy, 4, hRem, CORE_PAL.shBuffMid, PAL.outStone);
    rect(ctx, cx + 14 + s * 3, sy, 3, 2, CORE_PAL.shBuffHi);
  }

  drawSignboard(ctx, nctx, cx - 14, wallY + 28, 28, 7, '1873', CORE_PAL.shBrickDark, PAL.calGoldHi, CORE_PAL.shBuffHi, false);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

export const CAMPUS_CORE_BUILDERS = {
  sather_gate: bakeSatherGate,
  campanile: bakeCampanile,
  doe_library: bakeDoeLibrary,
  moffitt_fsm: bakeMoffittFsm,
  sproul_hall: bakeSproulHall,
  mlk_union: bakeMlkUnion,
  wheeler_hall: bakeWheelerHall,
  south_hall: bakeSouthHall,
};
