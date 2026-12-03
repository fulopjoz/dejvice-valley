/**
 * Berkeley Valley — Highlighted Downtown Berkeley & North Shattuck Gourmet Ghetto Buildings
 * (`src/art/buildings/downtownShops.js`)
 *
 * Photo-accurate, handcrafted 1x logical-pixel Stardew Valley renditions of all
 * 16 iconic Downtown Berkeley & Gourmet Ghetto landmarks:
 *   1.  `bart_plaza`          — Downtown Berkeley BART sweeping curved glass & silver-steel canopy
 *   2.  `asha_tea`            — 2086 University Ave travertine limestone arched arcade & 舍 medallion
 *   3.  `jupiter`             — 2181 Shattuck Ave 1890s clinker-brick gable, blue neon script & beer garden
 *   4.  `sliver_downtown`     — 2174 Shattuck Ave brick-pilaster & pale-gray facade, red slice disc & patio
 *   5.  `marugame_udon`       — 1919 Shattuck Ave charcoal-slate piers, red hanko seal & white chochin lantern
 *   6.  `heytea`              — 2125 Shattuck Ave standing-seam/corrugated silver fascia & backlit logo
 *   7.  `imm_thai`            — 2068 University Ave steel-blue food-cart frieze, maroon awning & white imm sign
 *   8.  `ippudo`              — 2015 Shattuck Ave silver louvered canopy, standing white IPPUDO, cedar shutters & red 一風堂 blade
 *   9.  `teaspoon`            — 2129 University Ave historic 1908 Acheson tan-brick facade & teal Teaspoon boba bar
 *   10. `toss_noodle`         — 2272 Shattuck Ave matte espresso wall, glowing orange vertical TOSS cube & noodle-slurp mural
 *   11. `chez_panisse`        — 1517 Shattuck Ave redwood Craftsman cottage, arched driftwood CHEZ PANISSE gateway & brick steps
 *   12. `cha_thai_tea`        — 1796 Shattuck Ave coral-rose Victorian, black fire escape, round wood-rim cha sign & red bistro set
 *   13. `cheese_board_bakery` — 1504 Shattuck Ave sage awning, burnt-orange bifold windows, carved paddle sign & fairy-lit jazz patio
 *   14. `berkeley_bowl_market`— 2020 Oregon St banded taupe masonry, gooseneck lamps, giant white conical canopy & produce crates
 *   15. `bampfa`              — 2155 Center/Oxford St sweeping curved brushed stainless-steel cipher over 1939 sawtooth plant & big screen
 *   16. `skydeck_tower`       — 2150 Shattuck Ave 1969 vertical-finned bronze-sandstone tower & illuminated wraparound SKYDECK penthouse
 *
 * Every entrance aligns cleanly with `b.doorTile` on the 16px tile grid.
 */

import {
  PAL,
  px,
  rect,
  box,
  roundBox,
  pixelEllipse,
  drawGroundShadow,
  drawBrickWall,
  drawWoodWall,
  drawTiledRoof,
  drawShingleRoof,
  drawCornice,
  drawWindow,
  drawConcreteWall,
  drawStairs,
  drawEavesShadow,
  drawWarmGlow,
  drawStuccoWall,
  drawStringLights,
  drawIvyCluster,
  drawPixelText,
  drawCenteredPixelText,
  hash2D,
  makeBuildingCanvases,
} from './helpers.js';

/* ============================================================================
 * LOCAL PHOTO-ACCURATE PIXEL HELPERS (Strict 1x integer grid — zero mixels)
 * ========================================================================== */

/** Crisp integer Bresenham pixel line for steel ribs, seismic braces & handrails. */
function drawPixelLine(ctx, x0, y0, x1, y1, color, thickness = 1) {
  let xi = Math.round(x0);
  let yi = Math.round(y0);
  const xe = Math.round(x1);
  const ye = Math.round(y1);
  const dx = Math.abs(xe - xi);
  const dy = Math.abs(ye - yi);
  const sx = xi < xe ? 1 : -1;
  const sy = yi < ye ? 1 : -1;
  let err = dx - dy;
  ctx.fillStyle = color;
  while (true) {
    ctx.fillRect(xi, yi, thickness, thickness);
    if (xi === xe && yi === ye) break;
    const e2 = err * 2;
    if (e2 > -dy) { err -= dy; xi += sx; }
    if (e2 < dx) { err += dx; yi += sy; }
  }
}

/** Draw warm pale cream-beige travertine/limestone slab wall (Asha Tea House, 2086 University). */
function drawTravertineWall(ctx, x, y, w, h, seed = 301) {
  const hi = '#efe7d6';
  const light = '#e4dac5';
  const mid = '#d5c9b1';
  const dark = '#bfb299';
  const seam = '#ab9e86';

  rect(ctx, x, y, w, h, light);
  // Subtle vertical travertine stone panel joints & gentle organic weathering streaks
  for (let col = 0; col < w; col++) {
    const r = hash2D(x + col, y, seed);
    if (col > 0 && col % 12 === 0) {
      rect(ctx, x + col, y, 1, h, seam);
      if (col + 1 < w) rect(ctx, x + col + 1, y, 1, h, hi);
    } else if (r < 0.24) {
      rect(ctx, x + col, y, 1, h, mid);
    } else if (r > 0.84) {
      rect(ctx, x + col, y, 1, h, hi);
    }
    // Delicate natural limestone pitting/grain
    for (let row = 0; row < h; row += 3) {
      const rv = hash2D(x + col, y + row, seed + 7);
      if (rv < 0.08) px(ctx, x + col, y + row, dark);
      else if (rv > 0.93) px(ctx, x + col, y + row, hi);
    }
  }
  // Subtle horizontal stone ashlar course lines
  for (let row = 10; row < h - 2; row += 12) {
    rect(ctx, x, y + row, w, 1, 'rgba(130, 118, 98, 0.28)');
  }
}

/** Draw historic 1890s mottled clinker brick masonry (Jupiter, 2181 Shattuck Ave). */
function drawClinkerBrickWall(ctx, x, y, w, h, seed = 409) {
  const mortar = '#c2b3a3';
  const bricks = ['#a84f3b', '#8f3f2f', '#ba634a', '#6e3428', '#522c26', '#7d3a2c', '#c77558', '#3f2624'];

  rect(ctx, x, y, w, h, mortar);
  for (let row = 0; row < h; row += 3) {
    const stagger = ((row / 3) & 1) * 3;
    for (let col = -stagger; col < w; col += 6) {
      const bx = Math.max(0, col);
      const bw = Math.min(w, col + 5) - bx;
      if (bw <= 0) continue;
      const r = hash2D(x + col, y + row, seed);
      const idx = Math.floor(r * bricks.length) % bricks.length;
      rect(ctx, x + bx, y + row, bw, Math.min(2, h - row), bricks[idx]);
      // Occasional kiln-fired highlight fleck
      if (bw >= 3 && r > 0.86) {
        px(ctx, x + bx + 1, y + row, '#d99375');
      }
    }
  }
}

/** Draw matte charcoal-slate architectural stone pier panels (Marugame Udon, 1919 Shattuck). */
function drawSlatePanelPier(ctx, x, y, w, h, seed = 505) {
  const hi = '#747a82';
  const light = '#636870';
  const mid = '#545961';
  const dark = '#42464d';
  const seam = '#363a40';

  rect(ctx, x, y, w, h, mid);
  // Left sunlit bevel, right shaded bevel
  rect(ctx, x, y, 1, h, hi);
  if (w >= 4) rect(ctx, x + 1, y, 1, h, light);
  rect(ctx, x + w - 1, y, 1, h, dark);

  // Horizontal ashlar stone panel joints every 7px
  for (let row = 0; row < h; row += 7) {
    const r = hash2D(x, y + row, seed);
    const panelCol = r < 0.35 ? light : r > 0.7 ? dark : mid;
    if (w > 3) rect(ctx, x + 1, y + row, w - 2, Math.min(6, h - row), panelCol);
    if (row > 0) {
      rect(ctx, x, y + row, w, 1, seam);
      if (row + 1 < h) rect(ctx, x + 1, y + row + 1, Math.max(1, w - 2), 1, hi);
    }
  }
}

/** Bold crisp 5x7 architectural channel-letter pixel font (for HEYTEA & bold modern fascia). */
const BOLD_5X7 = {
  H: ['11011', '11011', '11011', '11111', '11011', '11011', '11011'],
  E: ['11111', '11000', '11000', '11110', '11000', '11000', '11111'],
  Y: ['11011', '11011', '01110', '00100', '00100', '00100', '00100'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  A: ['01110', '11011', '11011', '11111', '11011', '11011', '11011'],
};

function drawBoldText5x7(ctx, text, x, y, color, shadowColor = null, spacing = 2) {
  let cx = x | 0;
  const cy = y | 0;
  for (const ch of text.toUpperCase()) {
    const g = BOLD_5X7[ch];
    if (!g) { cx += 4; continue; }
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (g[r][c] === '1') {
          if (shadowColor) px(ctx, cx + c + 1, cy + r + 1, shadowColor);
          px(ctx, cx + c, cy + r, color);
        }
      }
    }
    cx += 5 + spacing;
  }
}

/** Tight crisp 3x5 letters with custom kerning so "SLIVER" fits inside the red circular disc. */
const TIGHT_GLYPHS = {
  S: ['011', '100', '010', '001', '110'],
  L: ['10', '10', '10', '10', '11'],
  I: ['1', '1', '1', '1', '1'],
  V: ['101', '101', '101', '101', '010'],
  E: ['111', '100', '110', '100', '111'],
  R: ['110', '101', '110', '101', '101'],
};

function drawTightWord(ctx, word, cx, y, color, shadowColor = null) {
  let totalW = 0;
  for (let i = 0; i < word.length; i++) {
    const g = TIGHT_GLYPHS[word[i]];
    if (g) totalW += g[0].length + (i < word.length - 1 ? 1 : 0);
  }
  let x0 = Math.round(cx - totalW * 0.5);
  for (const ch of word) {
    const g = TIGHT_GLYPHS[ch];
    if (!g) continue;
    for (let r = 0; r < g.length; r++) {
      for (let c = 0; c < g[r].length; c++) {
        if (g[r][c] === '1') {
          if (shadowColor) px(ctx, x0 + c, y + r + 1, shadowColor);
          px(ctx, x0 + c, y + r, color);
        }
      }
    }
    x0 += g[0].length + 1;
  }
}

/** Draw the iconic BART `ba` logo (black 'b' + cyan-blue 'a' with tiny white top glint). */
function drawBartLogo(ctx, nctx, x, y) {
  const bDark = '#232830';
  const aBlue = '#1b8ce8';
  const aHi = '#6ec8ff';

  // Tiny "BART" bar hint above
  rect(ctx, x + 2, y, 7, 1, bDark);
  // Bold 'b' (left)
  rect(ctx, x, y + 1, 2, 7, bDark);
  rect(ctx, x + 1, y + 3, 4, 5, bDark);
  rect(ctx, x + 2, y + 4, 2, 3, '#c8ced6'); // inner counter
  // Overlapping bright blue 'a' (right)
  rect(ctx, x + 5, y + 3, 5, 5, aBlue);
  rect(ctx, x + 6, y + 2, 3, 1, aBlue);
  rect(ctx, x + 6, y + 5, 2, 2, '#c8ced6'); // inner counter
  px(ctx, x + 8, y + 3, aHi);

  if (nctx) {
    rect(nctx, x + 5, y + 3, 5, 5, aBlue);
    rect(nctx, x + 6, y + 2, 3, 1, aHi);
    px(nctx, x + 7, y + 4, '#b8ebff');
  }
}

/* ============================================================================
 * 1. DOWNTOWN BERKELEY BART PLAZA (`bart_plaza`)
 *    Ref: transit-outer/downtown-berkeley-bart/{front_01,side_01,night_01,night_02}
 *    Footprint: (6, 48, 8, 5) -> 128x80 px, doorTile (10, 53) -> ox + 64..80
 * ========================================================================== */

function bakeBartPlaza(b) {
  const g = makeBuildingCanvases(b, 42, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1);

  const steelHi = '#e1e5ea';
  const steelLight = '#c4cbd2';
  const steelMid = '#9da5ae';
  const steelDark = '#707882';
  const steelOutline = '#39414a';
  const glassHi = '#b8daf0';
  const glassMid = '#7fa9c9';
  const glassDark = '#4e7391';
  const glassTint = 'rgba(130, 185, 224, 0.48)';

  // Ground shadow under entire plaza apron
  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 16, 0.26);

  // --- 1. Striped Interlocking Gray Granite Paver Plaza (front_01.jpg & side_01.jpg) ---
  box(ctx, ox, oy + 12, fw, fh - 14, '#9fa5ac', steelOutline);
  const paverCols = ['#b4bac0', '#a3a9b0', '#91979f', '#c0c5cb', '#878e96'];
  for (let py = oy + 13; py < oy + fh - 3; py += 4) {
    const rowIdx = ((py - oy) / 4) | 0;
    const shift = (rowIdx & 1) * 5;
    for (let px0 = ox + 1; px0 < ox + fw - 1; px0 += 10) {
      const colIdx = Math.floor(hash2D(px0 + shift, py, 601) * paverCols.length);
      const pw = Math.min(9, ox + fw - 1 - px0);
      rect(ctx, px0, py, pw, Math.min(3, oy + fh - 3 - py), paverCols[colIdx]);
    }
    rect(ctx, ox + 1, py + 3, fw - 2, 1, '#798088');
  }
  // Flush luminous glass sidewalk skylight strip on right plaza edge (front_01.jpg)
  box(ctx, ox + fw - 15, oy + 26, 11, 34, '#b8d7e8', steelMid);
  for (let sy = oy + 32; sy < oy + 58; sy += 6) {
    rect(ctx, ox + fw - 14, sy, 9, 1, steelLight);
  }

  // --- 2. Subterranean Escalator Well & Twin Stainless Escalators (front_01, night_01) ---
  // Back tiled subway concourse descending downward
  const portalL = ox + 20;
  const portalR = ox + fw - 20;
  const portalW = portalR - portalL; // 88px

  // Open subway descent recess behind the escalators
  box(ctx, portalL + 6, oy + 18, portalW - 12, 34, '#323c4a', steelOutline);
  // Brightly lit white-tiled subway stairwell walls deep inside (night_01.jpg)
  rect(ctx, portalL + 10, oy + 22, portalW - 20, 14, '#c9d7e3');
  for (let ty = oy + 24; ty < oy + 36; ty += 3) {
    rect(ctx, portalL + 10, ty, portalW - 20, 1, '#a3b6c7');
  }
  // Crisp stepped metal escalator treads descending in left & right lanes
  for (let sy = oy + 32; sy < oy + 56; sy += 3) {
    rect(ctx, portalL + 15, sy, 20, 2, (sy & 1) ? '#596370' : '#737d8a');
    rect(ctx, portalL + 15, sy + 2, 20, 1, '#2f3742');
    rect(ctx, portalL + 53, sy, 20, 2, (sy & 1) ? '#596370' : '#737d8a');
    rect(ctx, portalL + 53, sy + 2, 20, 1, '#2f3742');
  }

  // Three curved-nose brushed stainless-steel escalator balustrades (left, center-divider, right)
  const balustXs = [portalL + 9, portalL + 36, portalL + 46, portalL + 73];
  for (const bx of balustXs) {
    // Ground drop shadow
    rect(ctx, bx - 1, oy + 58, 9, 2, 'rgba(30, 34, 42, 0.35)');
    // Curved metallic stainless body
    roundBox(ctx, bx, oy + 40, 7, 19, steelMid, steelOutline);
    rect(ctx, bx + 1, oy + 41, 2, 16, steelHi);
    rect(ctx, bx + 5, oy + 41, 1, 16, steelDark);
    // Black rubber moving handrail wrapping top & rounded nose!
    rect(ctx, bx + 1, oy + 40, 5, 2, '#282d35');
    rect(ctx, bx, oy + 42, 1, 14, '#282d35');
    rect(ctx, bx + 6, oy + 42, 1, 14, '#282d35');
  }
  // Iconic red-and-yellow "For Your Safety" oval decals on the front escalator noses!
  for (const dx of [portalL + 10, portalL + 74]) {
    rect(ctx, dx + 1, oy + 48, 5, 6, '#f5f2e8');
    rect(ctx, dx + 1, oy + 48, 5, 2, '#d9382e');
    px(ctx, dx + 2, oy + 51, '#e6b822');
    px(ctx, dx + 4, oy + 51, '#e6b822');
  }
  // Center steel stairwell railing between the two escalators (night_01.jpg)
  rect(ctx, cx - 2, oy + 36, 4, 22, steelLight);
  rect(ctx, cx - 1, oy + 36, 1, 22, steelHi);

  // --- 3. Iconic Sweeping Curved Glass-and-Silver-Steel Vaulted Canopy Shell! ---
  // Back curved glass roof curving upward from rear (oy+16) toward soaring front brow (oy-28)
  for (let row = 0; row < 40; row++) {
    const t = row / 39; // 0 = top front brow, 1 = rear lower curve
    // Gentle outward flare toward front brow, sweeping narrower slightly back
    const sideInset = Math.round(t * 7);
    const rx = portalL - 8 + sideInset;
    const rw = portalW + 16 - sideInset * 2;
    const ry = oy - 28 + row;
    // Translucent glass roof tint (leaving interior depth visible below!)
    if (row < 16) {
      rect(ctx, rx, ry, rw, 1, row < 5 ? glassHi : row < 11 ? glassMid : glassDark);
    } else {
      ctx.fillStyle = glassTint;
      ctx.fillRect(rx, ry, rw, 1);
    }
    // Crisp sky specular diagonal reflection on upper glass canopy
    if (row >= 3 && row <= 14) {
      rect(ctx, rx + 10 + row, ry, 5, 1, 'rgba(235, 248, 255, 0.55)');
      rect(ctx, rx + rw - 24 - row, ry, 3, 1, 'rgba(235, 248, 255, 0.35)');
    }
  }

  // Horizontal brushed-silver structural roof purlins + spider-glass clamp dots (front_01.jpg!)
  const purlinYs = [oy - 23, oy - 16, oy - 9, oy - 2, oy + 5, oy + 12];
  for (let i = 0; i < purlinYs.length; i++) {
    const py = purlinYs[i];
    const inset = Math.round((i / purlinYs.length) * 6);
    const pxL = portalL - 5 + inset;
    const pxR = portalR + 5 - inset;
    rect(ctx, pxL, py, pxR - pxL, 2, steelLight);
    rect(ctx, pxL, py + 2, pxR - pxL, 1, steelDark);
    // Tiny silver spider-clamp dots gripping the glass panes
    for (let sx = pxL + 10; sx < pxR - 8; sx += 14) {
      px(ctx, sx, py - 1, steelHi);
      px(ctx, sx + 1, py - 1, steelOutline);
    }
  }

  // Curved glass side-flanks with rhythmic slanted silver mullions (front_01.jpg right & left sides!)
  for (let s = 0; s < 5; s++) {
    const lx0 = portalL - 6 + s * 3;
    const ly0 = oy - 22 + s * 8;
    const lx1 = portalL - 1 + s * 2;
    const ly1 = oy + 56 - s * 4;
    drawPixelLine(ctx, lx0, ly0, lx1, ly1, steelHi, 1);
    drawPixelLine(ctx, lx0 + 1, ly0, lx1 + 1, ly1, steelDark, 1);

    const rx0 = portalR + 6 - s * 3;
    const ry0 = oy - 22 + s * 8;
    const rx1 = portalR + 1 - s * 2;
    const ry1 = oy + 56 - s * 4;
    drawPixelLine(ctx, rx0, ry0, rx1, ry1, steelHi, 1);
    drawPixelLine(ctx, rx0 - 1, ry0, rx1 - 1, ry1, steelDark, 1);
  }

  // --- 4. Bold Flared Silver-Steel Front Portal Frame & Cantilevered Brow (front_01.jpg) ---
  // Thick top cantilevered silver brow beam
  box(ctx, portalL - 10, oy - 31, portalW + 20, 6, steelLight, steelOutline);
  rect(ctx, portalL - 9, oy - 30, portalW + 18, 2, steelHi);
  rect(ctx, portalL - 9, oy - 26, portalW + 18, 1, steelDark);

  // Left & Right signature diagonal flared steel A-frame portal struts (\ | ... | /)
  for (let step = 0; step <= 85; step++) {
    const t = step / 85;
    const y = oy - 26 + step;
    // Outer angled steel leg leaning inward toward base
    const lxOuter = Math.round(portalL - 9 + t * 11);
    const rxOuter = Math.round(portalR + 9 - t * 11);
    rect(ctx, lxOuter, y, 4, 1, steelLight);
    px(ctx, lxOuter, y, steelOutline);
    px(ctx, lxOuter + 1, y, steelHi);
    px(ctx, lxOuter + 3, y, steelDark);

    rect(ctx, rxOuter - 3, y, 4, 1, steelLight);
    px(ctx, rxOuter - 3, y, steelHi);
    px(ctx, rxOuter - 1, y, steelDark);
    px(ctx, rxOuter, y, steelOutline);
  }
  // Inner vertical steel jamb posts framing the open escalator mouth
  box(ctx, portalL, oy - 14, 5, 74, steelMid, steelOutline);
  rect(ctx, portalL + 1, oy - 13, 2, 72, steelHi);
  box(ctx, portalR - 5, oy - 14, 5, 74, steelMid, steelOutline);
  rect(ctx, portalR - 4, oy - 13, 2, 72, steelHi);

  // --- 5. Iconic Brushed-Silver Header Beam: `ba Downtown Berkeley` (front_01 & night_01) ---
  const beamX = portalL + 2;
  const beamY = oy - 15;
  const beamW = portalW - 4; // 84px
  box(ctx, beamX, beamY, beamW, 13, '#c4cad1', steelOutline);
  rect(ctx, beamX + 1, beamY + 1, beamW - 2, 2, steelHi);
  rect(ctx, beamX + 1, beamY + 11, beamW - 2, 1, steelDark);
  drawEavesShadow(ctx, beamX + 2, beamY + 13, beamW - 4, 3);

  // `ba` BART emblem + crisp "BART BERKELEY" raised dark lettering
  drawBartLogo(ctx, nctx, beamX + 4, beamY + 2);
  drawPixelText(ctx, 'DOWNTOWN BART', beamX + 17, beamY + 4, '#2b313a', 1, '#e6ebf0');
  // Subtle dark brushed metallic underside soffit strip
  rect(ctx, beamX + 3, beamY + 12, beamW - 6, 1, '#434a54');

  // --- 6. Iconic Vertical Backlit BART Transit Pylon (left plaza, night_02.jpg) ---
  const pylX = ox + 3;
  const pylY = oy + 20;
  drawGroundShadow(ctx, pylX - 1, pylY + 42, 11, 5, 0.28);
  box(ctx, pylX, pylY, 8, 44, '#474f59', steelOutline);
  rect(ctx, pylX + 1, pylY + 1, 6, 6, PAL.bartBlue);
  rect(ctx, pylX + 2, pylY + 3, 4, 2, '#ffffff');
  // Backlit white vertical route strip
  rect(ctx, pylX + 2, pylY + 8, 4, 26, '#e8f4fc');
  for (let dy = pylY + 10; dy < pylY + 32; dy += 4) {
    rect(ctx, pylX + 3, dy, 2, 1, '#30506b');
  }
  rect(ctx, pylX + 1, pylY + 35, 6, 8, '#363d47');

  // --- 7. White Cylindrical Plaza Security Bollards (front_01 & side_01) ---
  for (const [bx, by] of [[ox + fw - 7, oy + 52], [ox + fw - 12, oy + 62], [ox + 12, oy + 62]]) {
    rect(ctx, bx - 1, by + 11, 5, 2, 'rgba(30, 34, 42, 0.30)');
    box(ctx, bx, by, 4, 12, '#e2e6eb', steelDark);
    rect(ctx, bx + 1, by + 1, 1, 10, '#ffffff');
  }

  // --- 8. NIGHT LIGHTING OVERLAY (side_01.jpg & night_01.jpg) ---
  // Cool luminous white-blue LED wash glowing inside the vaulted glass canopy (split cleanly around solid silver sign beam!)
  nctx.save();
  // Upper glass canopy roof glow ABOVE the opaque silver sign beam (oy - 25 .. oy - 16)
  nctx.globalAlpha = 0.56;
  for (let row = 0; row < 10; row++) {
    const sideInset = Math.round((row / 28) * 5);
    const rx = portalL - 3 + sideInset;
    const rw = portalW + 6 - sideInset * 2;
    rect(nctx, rx, oy - 25 + row, rw, 1, row % 5 === 0 ? '#ffffff' : '#c7e9ff');
  }
  // Interior vaulted glass ceiling glow BELOW the opaque silver sign beam (oy - 1 .. oy + 18)
  nctx.globalAlpha = 0.62;
  for (let row = 0; row < 19; row++) {
    const sideInset = Math.round(((row + 10) / 28) * 5);
    const rx = portalL + 4 + sideInset;
    const rw = portalW - 8 - sideInset * 2;
    rect(nctx, rx, oy - 1 + row, rw, 1, row % 6 === 0 ? '#ffffff' : '#bfe6ff');
  }
  // Glowing glass side-flanks outside portal legs
  nctx.globalAlpha = 0.48;
  rect(nctx, portalL - 4, oy + 4, 6, 48, '#b8e3ff');
  rect(nctx, portalR - 2, oy + 4, 6, 48, '#b8e3ff');
  // Bright interior recessed LED canopy dots along ceiling purlins below sign beam
  nctx.globalAlpha = 0.96;
  for (let ly = oy + 2; ly <= oy + 14; ly += 6) {
    for (let lx = portalL + 14; lx <= portalR - 14; lx += 16) {
      rect(nctx, lx, ly, 3, 2, '#ffffff');
    }
  }
  // Bright subterranean subway concourse glow behind escalators
  nctx.globalAlpha = 0.72;
  rect(nctx, portalL + 10, oy + 20, portalW - 20, 16, '#d9f3ff');
  rect(nctx, portalL + 16, oy + 38, 18, 16, '#8cd2ff');
  rect(nctx, portalL + 54, oy + 38, 18, 16, '#8cd2ff');
  // Luminous crisp light trapezoid spilling out onto the gray paver plaza!
  nctx.globalAlpha = 0.36;
  rect(nctx, portalL + 4, oy + 58, portalW - 8, 14, '#d9f0ff');
  nctx.globalAlpha = 0.20;
  rect(nctx, portalL - 4, oy + 70, portalW + 8, 8, '#b8e2ff');
  // Glowing vertical BART transit pylon!
  nctx.globalAlpha = 0.92;
  rect(nctx, pylX + 1, pylY + 1, 6, 6, PAL.bartGlow);
  rect(nctx, pylX + 2, pylY + 8, 4, 26, '#e8f8ff');
  // Crisp high-contrast backlit BART blue `ba` logo + illuminated silver fascia header text!
  nctx.globalAlpha = 0.32;
  rect(nctx, beamX + 2, beamY + 1, beamW - 4, 11, '#d6ebff');
  nctx.globalAlpha = 0.96;
  rect(nctx, beamX + 9, beamY + 5, 5, 5, '#29a3ff');
  rect(nctx, beamX + 10, beamY + 4, 3, 1, '#8cd6ff');
  drawPixelText(nctx, 'DOWNTOWN BART', beamX + 17, beamY + 4, '#1b2636', 1);
  nctx.restore();

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 2. ASHA TEA HOUSE (`asha_tea` — 2086 University Ave)
 *    Ref: food-tier1/asha-tea-house/{front_01,front_02,corner_01,side_01}
 *    Footprint: (7, 31, 6, 5) -> 96x80 px, doorTile (10, 36) -> ox + 48..64
 * ========================================================================== */

function bakeAshaTea(b) {
  const g = makeBuildingCanvases(b, 38, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  const stoneOut = '#63594a';
  const stoneHi = '#f3ecdc';
  const stoneLight = '#e5dbc6';
  const stoneDark = '#b8aa90';
  const bronzeDark = '#3d3024';
  const bronzeMid = '#5c4936';
  const bronzeHi = '#7d664e';

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 15, 0.26);

  // --- 1. 3/4 Oblique Commercial Flat Stone Roof Deck ---
  box(ctx, ox + 1, oy - 24, fw - 2, 13, '#c8c0b2', stoneOut);
  rect(ctx, ox + 2, oy - 23, fw - 4, 2, stoneHi);
  // Subtle rooftop mechanical louver & sunlit skylight hatch
  box(ctx, ox + 14, oy - 21, 18, 7, '#a8a093', stoneOut);
  rect(ctx, ox + 16, oy - 19, 14, 1, '#d9d3c7');
  rect(ctx, ox + 16, oy - 17, 14, 1, '#7d776c');
  box(ctx, ox + 58, oy - 20, 20, 6, '#9cb6c7', stoneOut);
  rect(ctx, ox + 59, oy - 19, 18, 2, '#c8e0f0');

  // --- 2. Monumental Solid Travertine Parapet Frieze Band (front_02.jpg) ---
  box(ctx, ox - 1, oy - 12, fw + 2, 23, stoneLight, stoneOut);
  drawTravertineWall(ctx, ox, oy - 11, fw, 21, 701);
  // Crisp stone coping top cap & deep projecting shadow frieze lip
  rect(ctx, ox - 1, oy - 12, fw + 2, 2, stoneHi);
  rect(ctx, ox - 1, oy + 9, fw + 2, 2, stoneDark);
  rect(ctx, ox - 1, oy + 11, fw + 2, 1, stoneOut);
  drawEavesShadow(ctx, ox, oy + 12, fw, 3);

  // --- 3. Main Limestone-Travertine Arched Arcade Body (oy + 12 .. oy + fh - 3) ---
  const wallY = oy + 12;
  const wallH = fh - 15; // 65px
  box(ctx, ox, wallY, fw, wallH, stoneLight, stoneOut);
  drawTravertineWall(ctx, ox + 1, wallY + 1, fw - 2, wallH - 2, 709);

  // Three Monumental Equal Semicircular Arches (`front_01.jpg` & `front_02.jpg`):
  // Arch 1: ox+4..30 (Left Café Seating Window)
  // Arch 2: ox+35..61 (Entrance Arch w/ circular 舍 medallion & door aligned to ox+48..60!)
  // Arch 3: ox+66..92 (Right Iconic "ASHA" Display Window w/ bronze rail!)
  const arches = [
    { x: ox + 4, w: 26, kind: 'left_window' },
    { x: ox + 35, w: 26, kind: 'entrance' },
    { x: ox + 66, w: 26, kind: 'asha_window' },
  ];

  const archTop = wallY + 5;      // oy + 17
  const archBot = wallY + wallH - 5; // oy + 72 (plinth below on non-door bays!)
  const archR = 13;               // radius for 26px arch

  for (const a of arches) {
    const acx = a.x + archR;
    const springY = archTop + archR; // center Y of semicircle
    const bayBot = a.kind === 'entrance' ? wallY + wallH - 1 : archBot;

    // Deep recessed travertine curved reveal + dark glass interior fill
    for (let py = archTop; py < bayBot; py++) {
      let halfSpan = archR;
      if (py < springY) {
        const dy = springY - py;
        halfSpan = Math.floor(Math.sqrt(Math.max(0, archR * archR - dy * dy)));
      }
      const lx = acx - halfSpan;
      const rx = acx + halfSpan;
      // Outer limestone reveal outline + sunlit left curve / shaded right curve
      px(ctx, lx - 1, py, stoneOut);
      px(ctx, rx, py, stoneOut);
      if (halfSpan >= 2) {
        // Cream-stone deep curved arch reveal (left warm sunlight, right cool shade!)
        rect(ctx, lx, py, 2, 1, stoneHi);
        rect(ctx, rx - 2, py, 2, 1, stoneDark);
      }
      // Bronze frame & glass interior
      if (halfSpan >= 4) {
        px(ctx, lx + 2, py, bronzeDark);
        px(ctx, rx - 3, py, bronzeDark);
        const gx0 = lx + 3;
        const gw = (rx - 3) - gx0;
        if (gw > 0) {
          // Sky-reflecting upper arch glass transitioning to warm timber tea-house interior!
          const isUpper = py < wallY + 34;
          const glassCol = isUpper
            ? (py < archTop + 8 ? '#304963' : '#4a6e91')
            : (py < wallY + 52 ? '#3d3026' : '#2d231c');
          rect(ctx, gx0, py, gw, 1, glassCol);
          // Subtle sky diagonal reflection glint on upper arch glass
          if (isUpper && py > archTop + 5 && (py - archTop) < gw - 2) {
            px(ctx, gx0 + (py - archTop) - 3, py, '#7ba4c7');
          }
        }
      }
    }

    // Interior warm details + bronze mullions + night glow for each arch
    if (a.kind === 'left_window' || a.kind === 'asha_window') {
      // Warm interior wooden tea-bar glow & hanging pendant lights!
      const gx = a.x + 3;
      const gw = a.w - 6; // 20px
      // Horizontal dark bronze transom mullion
      rect(ctx, gx, wallY + 34, gw, 1, bronzeMid);
      // Warm timber tea-bar counter & seated silhouettes inside lower window
      rect(ctx, gx + 1, wallY + 50, gw - 2, 8, '#6e4d32');
      rect(ctx, gx + 1, wallY + 50, gw - 2, 2, '#a87c4f');
      // Tiny hanging warm Edison pendant lamps inside!
      for (const lx of [acx - 5, acx + 4]) {
        rect(ctx, lx, wallY + 35, 1, 5, bronzeDark);
        rect(ctx, lx - 1, wallY + 40, 3, 2, '#f5d282');
      }
      // Subtle translucent frosted grid band at very bottom of glass (front_01.jpg!)
      for (let fx = gx + 1; fx < gx + gw - 1; fx += 2) {
        rect(ctx, fx, bayBot - 5, 1, 4, 'rgba(220, 210, 195, 0.25)');
      }
      // Iconic horizontal dark-bronze sidewalk guardrail across window front (front_01.jpg!)
      rect(ctx, a.x + 1, bayBot - 11, a.w - 2, 1, bronzeHi);
      rect(ctx, a.x + 1, bayBot - 10, a.w - 2, 1, bronzeDark);
      rect(ctx, a.x + 5, bayBot - 10, 1, 10, bronzeDark);
      rect(ctx, a.x + a.w - 6, bayBot - 10, 1, 10, bronzeDark);

      // Raised travertine limestone curb plinth directly underneath non-door bays!
      box(ctx, a.x - 1, bayBot, a.w + 2, 5, stoneLight, stoneOut);
      rect(ctx, a.x, bayBot + 1, a.w, 1, stoneHi);

      // Nighttime cozy warm amber tea-bar glow spilling through the tall arched glass!
      nctx.save();
      for (let py = archTop + 4; py < bayBot - 1; py++) {
        let halfSpan = archR - 3;
        if (py < springY) {
          const dy = springY - py;
          halfSpan = Math.max(0, Math.floor(Math.sqrt(Math.max(0, archR * archR - dy * dy))) - 3);
        }
        if (halfSpan > 0) {
          nctx.globalAlpha = py < wallY + 34 ? 0.35 : 0.78;
          rect(nctx, acx - halfSpan, py, halfSpan * 2, 1, py < wallY + 34 ? PAL.winNightMid : PAL.winNightHi);
        }
      }
      // Bright pendant bulb cores at night
      nctx.globalAlpha = 0.95;
      for (const lx of [acx - 5, acx + 4]) {
        drawWarmGlow(nctx, lx, wallY + 41, 3, 3, PAL.winNightCore, 0.85);
      }
      // Re-stamp bronze mullion & railing silhouette in night layer
      nctx.globalAlpha = 0.85;
      rect(nctx, gx, wallY + 34, gw, 1, bronzeDark);
      rect(nctx, a.x + 1, bayBot - 11, a.w - 2, 2, bronzeDark);
      nctx.restore();
    }

    if (a.kind === 'asha_window') {
      // Crisp white "ASHA" & tiny "TEA HOUSE" bar centered in the right arched glass (front_01.jpg!)
      // Subtle dark-tinted glass backing band keeps ASHA razor-legible both day & night!
      rect(ctx, a.x + 3, wallY + 36, a.w - 6, 11, '#261e19');
      drawCenteredPixelText(ctx, 'ASHA', a.x + 3, wallY + 38, a.w - 6, '#ffffff', 1, '#120e0b');
      // Subtle "TEA HOUSE" fine underline dots
      for (let dx = acx - 7; dx <= acx + 7; dx += 2) {
        px(ctx, dx, wallY + 45, '#e8e0cf');
      }
      nctx.save();
      nctx.globalAlpha = 0.72;
      rect(nctx, a.x + 3, wallY + 36, a.w - 6, 11, '#3b2b1d');
      nctx.globalAlpha = 0.98;
      drawCenteredPixelText(nctx, 'ASHA', a.x + 3, wallY + 38, a.w - 6, '#ffffff', 1);
      nctx.restore();
    }

    if (a.kind === 'left_window') {
      // Cozy tea-leaf canister display & matcha whisk bar silhouette inside left window
      rect(ctx, acx - 6, wallY + 46, 3, 4, PAL.matchaMid);
      rect(ctx, acx - 1, wallY + 45, 3, 5, '#d6b47c');
      rect(ctx, acx + 4, wallY + 46, 3, 4, PAL.matchaHi);
    }

    if (a.kind === 'entrance') {
      // --- ENTRANCE ARCH (aligned to doorTile x=10 -> ox + 48..64!) ---
      // 1) Iconic Circular Cream/Ivory Medallion Logo with calligraphic `舍` (front_01.jpg!)
      const medY = wallY + 17;
      pixelEllipse(ctx, acx, medY, 6, 6, '#4d4133');
      pixelEllipse(ctx, acx, medY, 5.2, 5.2, '#f5efe1');
      // Tiny golden-brown `舍` roof + mouth pixel strokes inside medallion!
      px(ctx, acx, medY - 3, '#7d5f3b');
      px(ctx, acx - 1, medY - 2, '#7d5f3b');
      px(ctx, acx + 1, medY - 2, '#7d5f3b');
      px(ctx, acx - 2, medY - 1, '#7d5f3b');
      px(ctx, acx + 2, medY - 1, '#7d5f3b');
      rect(ctx, acx - 2, medY, 5, 1, '#7d5f3b');
      px(ctx, acx, medY - 1, '#7d5f3b');
      rect(ctx, acx - 1, medY + 2, 3, 2, '#7d5f3b');
      px(ctx, acx, medY + 2, '#f5efe1');
      // Soft illuminated medallion glow at night
      drawWarmGlow(nctx, acx, medY, 5.5, 5.5, '#fff3cf', 0.65);

      // 2) Tall dark-bronze-framed glass entrance door (ox + 44..60, directly covering doorTile!)
      const doorX = a.x + 9;  // ox + 44
      const doorY = wallY + 34;
      const doorW = 14;       // spans ox + 44..58
      const doorH = bayBot - doorY;
      // Left slim vertical sidelight glass pane (`front_01.jpg`)
      rect(ctx, a.x + 3, doorY, 5, doorH, '#362d25');
      rect(ctx, a.x + 4, doorY + 1, 3, doorH - 4, '#594836');
      // Main dark-bronze framed glass door
      box(ctx, doorX, doorY, doorW, doorH, '#4f3d2d', bronzeDark);
      rect(ctx, doorX + 2, doorY + 2, doorW - 4, doorH - 9, '#7a5c3c');
      // Warm lit menu boards visible inside doorway
      rect(ctx, doorX + 3, doorY + 4, 3, 4, '#2b2019');
      rect(ctx, doorX + 7, doorY + 4, 3, 4, '#2b2019');
      // Tiny crisp white "2086" transom address hint
      rect(ctx, doorX + 4, doorY + 1, 6, 1, '#f2ecdc');
      // Warm brass pull handle on left stile (front_01.jpg)
      rect(ctx, doorX + 2, doorY + 15, 1, 5, PAL.calGoldHi);
      // Recessed stone entry floor threshold
      rect(ctx, a.x + 2, bayBot, a.w - 4, 3, '#cfc6b6');
      rect(ctx, a.x + 2, bayBot + 3, a.w - 4, 1, '#9e9586');

      // Warm golden night doorway glow + threshold sidewalk spill!
      nctx.save();
      nctx.globalAlpha = 0.85;
      rect(nctx, doorX + 2, doorY + 2, doorW - 4, doorH - 6, PAL.winNightHi);
      rect(nctx, doorX + 3, doorY + 5, doorW - 6, doorH - 12, PAL.winNightCore);
      nctx.globalAlpha = 0.55;
      rect(nctx, a.x + 4, doorY + 2, 3, doorH - 6, PAL.winNightMid);
      nctx.globalAlpha = 0.48;
      rect(nctx, a.x + 2, bayBot, a.w - 4, 5, PAL.winNightHi);
      nctx.restore();
    }
  }

  // --- 4. Projecting Natural Light-Oak Wood Hanging Blade Sign on Pier 3 (front_01.jpg!) ---
  const bSignX = ox + 60;
  const bSignY = wallY + 18;
  // Black wrought-iron wall mounting bracket
  rect(ctx, bSignX, bSignY, 12, 1, '#262422');
  px(ctx, bSignX, bSignY + 1, '#262422');
  px(ctx, bSignX + 4, bSignY + 1, '#262422');
  px(ctx, bSignX + 10, bSignY + 1, '#262422');
  // Warm natural light-oak rectangular plaque
  box(ctx, bSignX + 2, bSignY + 2, 11, 7, '#d9b580', '#70522e');
  rect(ctx, bSignX + 3, bSignY + 3, 9, 1, '#ebd0a2');
  rect(ctx, bSignX + 4, bSignY + 5, 7, 1, '#fff9eb'); // crisp white mini "ASHA" bar
  px(ctx, bSignX + 10, bSignY + 4, '#6e4c2a');         // tiny 舍 mark

  // --- 5. Iconic Dark-Walnut Sidewalk A-Frame Sign beside Entrance (front_01 & front_02!) ---
  const afX = ox + 26;
  const afY = wallY + wallH - 11;
  drawGroundShadow(ctx, afX - 1, afY + 11, 10, 3, 0.28);
  box(ctx, afX, afY, 8, 12, '#694022', '#382010');
  rect(ctx, afX + 1, afY + 1, 6, 5, '#8c5b34');
  // Tiny circular gold `舍` emblem on A-frame
  rect(ctx, afX + 3, afY + 2, 2, 2, '#f5e6c4');
  // Fine white tea text lines on lower board
  rect(ctx, afX + 2, afY + 8, 4, 1, '#f2e8d3');
  rect(ctx, afX + 2, afY + 10, 4, 1, '#d6c5a3');

  // --- 6. Subtle Vintage Dark-Green Berkeley Globe Streetlamp on Far-Left Curb (front_02.jpg) ---
  const lpX = ox - 4;
  const lpBot = oy + fh - 1;
  drawGroundShadow(ctx, lpX - 2, lpBot - 1, 7, 4, 0.26);
  rect(ctx, lpX, lpBot - 36, 3, 36, '#274d3d');
  rect(ctx, lpX + 1, lpBot - 36, 1, 35, '#41735d');
  box(ctx, lpX - 1, lpBot - 5, 5, 5, '#274d3d', '#193328');
  pixelEllipse(ctx, lpX + 1, lpBot - 40, 3.5, 4, '#274d3d');
  pixelEllipse(ctx, lpX + 1, lpBot - 40, 2.5, 3, '#f7f3e6');
  px(ctx, lpX, lpBot - 41, '#ffffff');
  drawWarmGlow(nctx, lpX + 1, lpBot - 40, 6.5, 6.5, PAL.winNightHi, 0.78);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 3. JUPITER (`jupiter` — 2181 Shattuck Ave)
 *    Ref: food-tier1/jupiter/{front_01,front_02,detail_01,patio_01,patio_02,street_01}
 *    Footprint: (21, 60, 8, 6) -> 128x96 px, doorTile (24, 66) -> ox + 48..64
 * ========================================================================== */

/** Hand-drawn pixel recreation of Jupiter's famous diagonal electric-blue neon script + red planet dot! */
function drawJupiterNeonScript(ctx, nctx, x, y) {
  const backing = '#1b2330';
  const dayTube = '#a6dcf2';
  const dayCore = '#e0f6ff';
  const neonBlue = '#2eb8ff';
  const neonCore = '#d6f8ff';

  // Pixel stroke segments spelling diagonal cursive "Jupiter" + sweeping underline swash!
  const strokes = [
    // Sweeping cursive 'J' with lower left loop
    [0, 14, 14, 2], [2, 13, 6, 15], [6, 15, 11, 11], [10, 2, 18, 0],
    // 'u'
    [16, 8, 15, 11], [15, 11, 19, 10], [20, 7, 19, 11],
    // 'p' with descender tail
    [23, 7, 20, 15], [23, 7, 27, 7], [27, 7, 26, 10], [26, 10, 22, 10],
    // 'i' stem (planet Jupiter sits above at x+31, y-1!)
    [30, 6, 29, 10],
    // 't' with crossbar
    [34, 3, 33, 10], [31, 5, 38, 4],
    // 'e' loop
    [38, 8, 43, 7], [43, 7, 42, 5], [42, 5, 39, 6], [39, 6, 39, 9], [39, 9, 44, 9],
    // 'r' flourish
    [46, 5, 45, 9], [46, 6, 50, 5], [50, 5, 49, 9], [49, 9, 53, 8],
    // Iconic sweeping curved underline swash beneath "Jupiter"
    [11, 15, 28, 12], [28, 12, 54, 11],
  ];

  // Dark metal sign channel backing + cast shadow
  for (const [x0, y0, x1, y1] of strokes) {
    drawPixelLine(ctx, x + x0 + 1, y + y0 + 1, x + x1 + 1, y + y1 + 1, backing, 2);
  }
  // Daytime glass neon tubing
  for (const [x0, y0, x1, y1] of strokes) {
    drawPixelLine(ctx, x + x0, y + y0, x + x1, y + y1, dayTube, 1);
  }
  // Highlight glints on daytime tube
  px(ctx, x + 13, y + 1, dayCore);
  px(ctx, x + 34, y + 4, dayCore);
  px(ctx, x + 28, y + 12, dayCore);

  // Iconic Orange-Red Planet Jupiter dot above the 'i' (with tiny Great Red Spot!)
  const pxC = x + 32;
  const pyC = y + 1;
  pixelEllipse(ctx, pxC, pyC, 4, 3.8, '#2b1e1c');
  pixelEllipse(ctx, pxC, pyC, 3.2, 3, '#c43e29');
  pixelEllipse(ctx, pxC, pyC, 2.2, 2, '#5e231c');
  rect(ctx, pxC - 2, pyC, 3, 1, '#f26a3d'); // Great Red Spot ring!

  // BLAZING NIGHT NEON GLOW (detail_01.jpg!)
  if (nctx) {
    nctx.save();
    // Soft blue brick bounce aura behind script
    nctx.globalAlpha = 0.28;
    pixelEllipse(nctx, x + 28, y + 9, 32, 11, neonBlue);
    // Bright electric blue neon strokes
    nctx.globalAlpha = 0.72;
    for (const [x0, y0, x1, y1] of strokes) {
      drawPixelLine(nctx, x + x0, y + y0, x + x1, y + y1, neonBlue, 2);
    }
    // Crisp blazing icy-white neon tube cores
    nctx.globalAlpha = 0.98;
    for (const [x0, y0, x1, y1] of strokes) {
      drawPixelLine(nctx, x + x0, y + y0, x + x1, y + y1, neonCore, 1);
    }
    // Glowing orange-red Planet Jupiter neon ring + Great Red Spot!
    nctx.globalAlpha = 0.50;
    pixelEllipse(nctx, pxC, pyC, 6, 5.5, '#ff4d1a');
    nctx.globalAlpha = 0.95;
    pixelEllipse(nctx, pxC, pyC, 3.4, 3.2, '#ff6d2e');
    pixelEllipse(nctx, pxC, pyC, 2.1, 1.9, '#3d1610');
    rect(nctx, pxC - 2, pyC, 3, 1, '#ffd480');
    nctx.restore();
  }
}

function bakeJupiter(b) {
  const g = makeBuildingCanvases(b, 44, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  const corniceHi = '#6e8c84';
  const corniceMid = '#4c665f';
  const corniceDark = '#2d3f3b';
  const maroonHi = '#7d2926';
  const maroonDark = '#4a1715';
  const brickOut = '#3d1f18';

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 16, 0.28);

  // --- 1. LEFT WING: Ochre-Terracotta Stucco "BEER GARDEN" Annex (street_01.jpg) ---
  const wingW = 46;
  const wingX = ox + 1;
  // Weathered dark slate pitched roof behind left wing
  box(ctx, wingX, oy - 18, wingW + 6, 13, PAL.slateDark, PAL.outSlate);
  for (let ry = oy - 16; ry < oy - 6; ry += 3) {
    rect(ctx, wingX + 2, ry, wingW + 2, 1, PAL.slateMid);
  }
  // Warm ochre-terracotta stucco upper wall (`BEER GARDEN ←` from street_01.jpg!)
  box(ctx, wingX, oy - 7, wingW + 2, 26, '#d9a473', PAL.outWarm);
  drawStuccoWall(ctx, wingX + 1, oy - 6, wingW, 24, '#d9a473', '#ebc094', '#b88254', 811);
  // Top dark patina-green cornice cap
  rect(ctx, wingX - 1, oy - 8, wingW + 3, 2, corniceMid);
  rect(ctx, wingX - 1, oy - 9, wingW + 3, 1, corniceHi);
  drawEavesShadow(ctx, wingX + 1, oy - 6, wingW, 2);
  // Crisp painted "BEER GARDEN" signage on the ochre stucco!
  drawCenteredPixelText(ctx, 'BEER', wingX + 2, oy - 2, wingW - 4, '#593322', 1);
  drawCenteredPixelText(ctx, 'GARDEN', wingX + 2, oy + 5, wingW - 4, '#593322', 1);
  // Small arrow pointing toward entrance/patio
  rect(ctx, wingX + 16, oy + 12, 14, 1, '#593322');
  px(ctx, wingX + 28, oy + 11, '#593322');
  px(ctx, wingX + 28, oy + 13, '#593322');

  // Lower dark-green cornice & brick-framed beer garden archway back-wall (`front_01.jpg` left!)
  box(ctx, wingX - 1, oy + 19, wingW + 3, 4, corniceMid, corniceDark);
  rect(ctx, wingX, oy + 20, wingW + 1, 1, corniceHi);
  box(ctx, wingX, oy + 23, wingW + 2, 26, '#8f3f2f', brickOut);
  drawClinkerBrickWall(ctx, wingX + 1, oy + 24, wingW, 24, 813);
  // Red-framed glass transom window above garden passage (`front_01.jpg` far left!)
  box(ctx, wingX + 5, oy + 29, 34, 10, '#c24332', '#6e2119');
  rect(ctx, wingX + 7, oy + 31, 30, 6, PAL.winDayMid);
  for (let mx = wingX + 14; mx < wingX + 35; mx += 8) {
    rect(ctx, mx, oy + 31, 1, 6, '#c24332');
  }
  rect(nctx, wingX + 7, oy + 31, 30, 6, PAL.winNightMid);

  // --- 2. MAIN RIGHT MASS: 1890s Peaked-Gable Clinker-Brick Livery Building (front_01.jpg) ---
  const mainX = ox + 46;
  const mainW = 80; // ox + 46 .. ox + 126
  const mainCx = mainX + (mainW >> 1); // ox + 86
  const gableBaseY = oy - 8;
  const gablePeakY = oy - 36;
  const gableH = gableBaseY - gablePeakY; // 28px

  // Dark weathered slate roof behind the peaked brick gable
  for (let row = 0; row < gableH; row++) {
    const t = row / (gableH - 1);
    const hw = Math.round((mainW * 0.5) * t);
    rect(ctx, mainCx - hw - 2, gablePeakY + row - 2, hw * 2 + 4, 2, PAL.slateDark);
  }

  // Peaked triangular clinker-brick gable wall!
  for (let row = 0; row < gableH; row++) {
    const t = row / (gableH - 1);
    const hw = Math.max(2, Math.round((mainW * 0.5 - 2) * t));
    const py = gablePeakY + row;
    const lx = mainCx - hw;
    const rw = hw * 2;
    // Draw clinker brick row inside gable triangle
    const mortar = '#c2b3a3';
    rect(ctx, lx, py, rw, 1, (row % 3 === 2) ? mortar : '#9c4835');
    if (row % 3 !== 2) {
      const stagger = ((row / 3) & 1) * 3;
      for (let bx = lx + stagger; bx < lx + rw; bx += 6) {
        const r = hash2D(bx, py, 821);
        const col = r < 0.25 ? '#592d27' : r < 0.55 ? '#8f3f2f' : r < 0.8 ? '#ba634a' : '#733428';
        rect(ctx, bx, py, Math.min(5, lx + rw - bx), 1, col);
      }
    }
    // Weathered patina-slate gable cornice raking trim!
    rect(ctx, lx - 2, py, 3, 1, corniceDark);
    px(ctx, lx - 1, py, corniceHi);
    rect(ctx, lx + rw - 1, py, 3, 1, corniceDark);
    px(ctx, lx + rw, py, corniceMid);
  }
  // Tiny rooftop brick chimney stack peeking behind apex (`front_01.jpg`!)
  box(ctx, mainCx - 4, gablePeakY - 4, 7, 5, '#7a382c', brickOut);
  // Authentic horizontal patina-green cornice returns at both eaves (`front_01.jpg`!)
  box(ctx, mainX - 2, gableBaseY - 2, 10, 4, corniceMid, corniceDark);
  rect(ctx, mainX - 1, gableBaseY - 1, 8, 1, corniceHi);
  box(ctx, mainX + mainW - 8, gableBaseY - 2, 10, 4, corniceMid, corniceDark);
  rect(ctx, mainX + mainW - 7, gableBaseY - 1, 8, 1, corniceHi);

  // Main 2-story clinker brick facade (`oy - 8 .. oy + 64`, 72px tall!)
  box(ctx, mainX, gableBaseY, mainW, 72, '#8f3f2f', brickOut);
  drawClinkerBrickWall(ctx, mainX + 1, gableBaseY + 1, mainW - 2, 70, 829);

  // --- 2nd Story Burgundy-Framed Multi-Pane Pub Windows (front_01 & front_02!) ---
  const upY = oy - 3;
  // Left upper window (22x17px, 3 sections)
  box(ctx, mainX + 7, upY, 22, 17, maroonHi, maroonDark);
  rect(ctx, mainX + 9, upY + 2, 18, 13, '#3c4a57');
  rect(ctx, mainX + 9, upY + 5, 18, 1, maroonHi); // transom bar
  rect(ctx, mainX + 13, upY + 2, 1, 13, maroonHi);
  rect(ctx, mainX + 22, upY + 2, 1, 13, maroonHi);
  rect(ctx, mainX + 6, upY + 17, 24, 2, '#9e4d3a'); // brick sill
  // Right wider upper window (34x17px, 4 sections)
  box(ctx, mainX + 40, upY, 33, 17, maroonHi, maroonDark);
  rect(ctx, mainX + 42, upY + 2, 29, 13, '#3c4a57');
  rect(ctx, mainX + 42, upY + 5, 29, 1, maroonHi);
  rect(ctx, mainX + 48, upY + 2, 1, 13, maroonHi);
  rect(ctx, mainX + 64, upY + 2, 1, 13, maroonHi);
  rect(ctx, mainX + 39, upY + 17, 35, 2, '#9e4d3a');

  // Night warm amber upper pub windows!
  nctx.save();
  nctx.globalAlpha = 0.82;
  rect(nctx, mainX + 9, upY + 2, 18, 13, PAL.winNightGlow);
  rect(nctx, mainX + 14, upY + 6, 8, 9, PAL.winNightHi);
  rect(nctx, mainX + 42, upY + 2, 29, 13, PAL.winNightMid);
  rect(nctx, mainX + 49, upY + 6, 15, 9, PAL.winNightHi);
  // Mullion silhouettes over glowing glass
  rect(nctx, mainX + 9, upY + 5, 18, 1, maroonDark);
  rect(nctx, mainX + 13, upY + 2, 1, 13, maroonDark);
  rect(nctx, mainX + 22, upY + 2, 1, 13, maroonDark);
  rect(nctx, mainX + 42, upY + 5, 29, 1, maroonDark);
  rect(nctx, mainX + 48, upY + 2, 1, 13, maroonDark);
  rect(nctx, mainX + 64, upY + 2, 1, 13, maroonDark);
  nctx.restore();

  // --- THE ICONIC ELECTRIC-BLUE "Jupiter" NEON SCRIPT SIGN + ORANGE PLANET DOT! ---
  drawJupiterNeonScript(ctx, nctx, mainX + 10, oy + 19);

  // --- 1st Story Arched Brick Windows (1 wide segmental arch + 3 narrow arches, front_01!) ---
  const lwY = oy + 41;
  // Wide left segmental-arched window (`ox+52..74`, 22x18px)
  for (let wx = 0; wx < 22; wx++) {
    const norm = (wx - 10.5) / 11;
    const archRise = Math.round((1 - norm * norm) * 3);
    // Radial brick arch header
    rect(ctx, mainX + 6 + wx, lwY - 2 - archRise, 1, 2, (wx & 1) ? '#c47b60' : '#80382a');
    rect(ctx, mainX + 6 + wx, lwY - archRise, 1, 18 + archRise, maroonDark);
    if (wx >= 2 && wx <= 19) {
      rect(ctx, mainX + 6 + wx, lwY + 1 - archRise, 1, 16 + archRise, '#362e29');
    }
  }
  // Vertical burgundy mullions + hanging warm pub pendant lamps inside wide arch!
  rect(ctx, mainX + 13, lwY - 1, 1, 18, maroonHi);
  rect(ctx, mainX + 20, lwY - 1, 1, 18, maroonHi);
  rect(ctx, mainX + 10, lwY + 5, 2, 3, PAL.calGoldHi);
  rect(ctx, mainX + 16, lwY + 4, 2, 3, PAL.calGoldHi);
  nctx.save();
  nctx.globalAlpha = 0.85;
  rect(nctx, mainX + 8, lwY, 18, 16, PAL.winNightGlow);
  drawWarmGlow(nctx, mainX + 11, lwY + 6, 3.5, 3.5, PAL.winNightCore, 0.9);
  drawWarmGlow(nctx, mainX + 17, lwY + 5, 3.5, 3.5, PAL.winNightCore, 0.9);
  rect(nctx, mainX + 13, lwY, 1, 16, maroonDark);
  rect(nctx, mainX + 20, lwY, 1, 16, maroonDark);
  nctx.restore();

  // Three narrow tall arched pub windows on right (`front_01.jpg`!)
  for (const ax of [mainX + 34, mainX + 49, mainX + 64]) {
    // Brick arch crown
    rect(ctx, ax, lwY - 1, 9, 2, '#c47b60');
    rect(ctx, ax + 1, lwY - 2, 7, 1, '#80382a');
    // Deep maroon arched frame + warm interior
    rect(ctx, ax, lwY + 1, 9, 17, maroonDark);
    rect(ctx, ax + 1, lwY, 7, 1, maroonDark);
    rect(ctx, ax + 2, lwY + 1, 5, 15, '#302824');
    rect(ctx, ax + 2, lwY + 8, 5, 1, maroonHi);
    px(ctx, ax + 4, lwY + 4, PAL.calGold);
    rect(nctx, ax + 2, lwY + 2, 5, 14, PAL.winNightMid);
    rect(nctx, ax + 3, lwY + 4, 3, 6, PAL.winNightCore);
  }

  // --- 3. BELOVED LUSH BRICK-WALLED BEER GARDEN PATIO COURTYARD (patio_01 & patio_02!) ---
  const patY = oy + 49;
  const patH = fh - 51; // 45px
  // Flagstone & warm brick courtyard ground (extending across left garden & front terrace!)
  box(ctx, ox + 1, patY, 46, patH, '#b87654', brickOut);
  box(ctx, ox + 46, oy + 63, fw - 47, fh - 65, '#b87654', brickOut);
  // Warm patio cobblestone grid texture
  for (let py = patY + 2; py < oy + fh - 3; py += 5) {
    const startX = py < oy + 64 ? ox + 2 : ox + 2;
    const spanW = py < oy + 64 ? 44 : fw - 4;
    rect(ctx, startX, py, spanW, 1, '#995c3e');
    for (let cx0 = startX + ((py & 1) * 4); cx0 < startX + spanW - 2; cx0 += 8) {
      px(ctx, cx0, py + 2, '#d49672');
    }
  }

  // Heavy Redwood Timber Pergola Trellis on left garden (patio_01 & patio_02!)
  const pergX = ox + 3;
  const pergY = patY - 4;
  // Vertical cedar support posts
  box(ctx, pergX + 1, pergY + 4, 4, 24, PAL.redwoodMid, PAL.outWood);
  box(ctx, pergX + 35, pergY + 4, 4, 24, PAL.redwoodMid, PAL.outWood);
  // Horizontal pergola main beam & rhythmic notched rafters
  box(ctx, pergX - 1, pergY + 2, 43, 5, PAL.redwoodHi, PAL.outWood);
  for (let rx = pergX + 1; rx < pergX + 40; rx += 5) {
    rect(ctx, rx, pergY - 1, 2, 7, PAL.redwoodMid);
    px(ctx, rx, pergY - 1, PAL.woodHi);
  }
  // Lush cascading emerald vines & bright orange-red bougainvillea flowers over pergola!
  drawIvyCluster(ctx, pergX, pergY - 3, 41, 10, 841, true);
  // Extra vivid bougainvillea crimson-orange blooms (`patio_01.jpg`!)
  for (const [fx, fy] of [[pergX + 6, pergY], [pergX + 18, pergY + 2], [pergX + 29, pergY - 1], [pergX + 36, pergY + 3]]) {
    rect(ctx, fx, fy, 2, 2, '#eb5334');
    px(ctx, fx, fy, '#ff8e59');
  }

  // Red-Trimmed Garden Entrance Archway right over `doorTile x=24` (`ox + 48..64`, center `ox+56`!)
  const gateX = ox + 47;
  const gateY = oy + 56;
  box(ctx, gateX, gateY, 3, 35, '#b83c2d', '#5c1b14');
  box(ctx, gateX + 15, gateY, 3, 35, '#b83c2d', '#5c1b14');
  box(ctx, gateX - 1, gateY - 2, 20, 4, '#c74736', '#5c1b14');
  // Warm welcome stone threshold at bottom of doorway (`doorTile x=24`)
  rect(ctx, gateX + 2, oy + fh - 5, 14, 4, PAL.sandLight);
  rect(ctx, gateX + 2, oy + fh - 2, 14, 1, PAL.sandDark);
  // Warm glow through open beer garden gate at night
  nctx.save();
  nctx.globalAlpha = 0.45;
  rect(nctx, gateX + 3, oy + fh - 12, 12, 12, PAL.winNightHi);
  nctx.restore();

  // Terracotta-Red Patio Umbrella & Bistro Seating on Left Patio (`patio_01.jpg`!)
  const umbX = ox + 22;
  const umbY = oy + 72;
  drawGroundShadow(ctx, umbX - 10, umbY + 7, 20, 7, 0.25);
  rect(ctx, umbX, umbY + 2, 2, 11, PAL.woodDark);
  pixelEllipse(ctx, umbX + 1, umbY, 11, 6, '#8c281c');
  pixelEllipse(ctx, umbX + 1, umbY - 1, 10, 5, '#d94d34');
  pixelEllipse(ctx, umbX, umbY - 2, 6, 3, '#f07154');
  px(ctx, umbX + 1, umbY - 4, PAL.calGoldHi);

  // Iconic Crackling Stone Courtyard Fire Pit on Right Patio (`patio_02.jpg`!)
  const fpX = ox + 88;
  const fpY = oy + 77;
  pixelEllipse(ctx, fpX, fpY + 2, 10, 5.5, PAL.outStone);
  pixelEllipse(ctx, fpX, fpY + 1, 9, 4.5, PAL.graniteMid);
  pixelEllipse(ctx, fpX, fpY + 1, 6.5, 3, '#3b241d');
  // Lively multi-tone pixel flames!
  pixelEllipse(ctx, fpX, fpY, 4.5, 3, PAL.fireDark);
  pixelEllipse(ctx, fpX, fpY - 1, 3.2, 2.5, PAL.fireMid);
  rect(ctx, fpX - 1, fpY - 3, 2, 3, PAL.fireHi);
  px(ctx, fpX + 2, fpY - 2, PAL.fireMid);
  px(ctx, fpX - 2, fpY - 2, PAL.fireHi);
  // Warm flickering fiery orange-amber firelight aura at night (keeps flames vivid & fiery!)
  nctx.save();
  nctx.globalAlpha = 0.42;
  pixelEllipse(nctx, fpX, fpY + 1, 14, 8, '#ff621a');
  nctx.globalAlpha = 0.72;
  pixelEllipse(nctx, fpX, fpY, 8, 5, '#ff9429');
  nctx.globalAlpha = 0.96;
  pixelEllipse(nctx, fpX, fpY - 1, 4, 3, PAL.fireHi);
  rect(nctx, fpX - 1, fpY - 3, 2, 2, '#ffffff');
  nctx.restore();

  // Second warm terracotta patio umbrella & beer garden table on far right patio
  const tX = ox + 109;
  const tY = oy + 74;
  drawGroundShadow(ctx, tX - 8, tY + 6, 16, 6, 0.24);
  rect(ctx, tX, tY + 1, 2, 10, PAL.woodDark);
  pixelEllipse(ctx, tX + 1, tY, 8.5, 4.5, '#8c281c');
  pixelEllipse(ctx, tX + 1, tY - 1, 7.5, 3.8, '#d94d34');
  pixelEllipse(ctx, tX, tY - 2, 4, 2, '#f07154');

  // Low Brick Courtyard Retaining Wall & Flower-Box Railing along south perimeter (`patio_01.jpg`!)
  const wallBotY = oy + fh - 8;
  // Left patio brick wall + dark iron planter box with flowers
  box(ctx, ox + 1, wallBotY, 46, 6, PAL.brickMid, brickOut);
  drawBrickWall(ctx, ox + 2, wallBotY + 1, 44, 4, 'red', 851);
  rect(ctx, ox + 1, wallBotY - 3, 46, 2, '#2d3338');
  for (let fx = ox + 4; fx < ox + 44; fx += 4) {
    px(ctx, fx, wallBotY - 4, (fx % 8 === 0) ? PAL.oakHi : PAL.oakMid);
    if (fx % 12 === 0) px(ctx, fx + 1, wallBotY - 4, PAL.poppyHi);
    else if (fx % 12 === 4) px(ctx, fx + 1, wallBotY - 4, PAL.flowerPink);
  }
  // Right patio brick wall + flower boxes
  box(ctx, ox + 65, wallBotY, 61, 6, PAL.brickMid, brickOut);
  drawBrickWall(ctx, ox + 66, wallBotY + 1, 59, 4, 'red', 855);
  rect(ctx, ox + 65, wallBotY - 3, 61, 2, '#2d3338');
  for (let fx = ox + 68; fx < ox + 123; fx += 4) {
    px(ctx, fx, wallBotY - 4, (fx % 8 === 0) ? PAL.oakHi : PAL.oakMid);
    if (fx % 12 === 0) px(ctx, fx + 1, wallBotY - 4, '#ff7340');
    else if (fx % 12 === 8) px(ctx, fx + 1, wallBotY - 4, PAL.flowerWhite);
  }

  // Iconic Golden Cafe String Lights draped across pergola & courtyard (`patio_02.jpg`!)
  drawStringLights(ctx, nctx, ox + 4, pergY + 7, ox + 44, pergY + 7, 3, 6, PAL.winNightCore);
  drawStringLights(ctx, nctx, ox + 44, oy + 58, ox + 122, oy + 62, 6, 9, PAL.winNightHi);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 4. SLIVER PIZZERIA (`sliver_downtown` — 2174 Shattuck Ave)
 *    Ref: food-tier1/sliver-shattuck/{front_01,front_02,side_01,street_01}
 *    Footprint: (7, 65, 6, 5) -> 96x80 px, doorTile (10, 70) -> ox + 48..64
 * ========================================================================== */

/** Draw Sliver's unmistakable bold circular bright-red sign w/ white pizza slice & SLIVER text! */
function drawSliverDiscSign(ctx, nctx, cx, cy, r = 12) {
  // Cast drop shadow on cool blue-gray fascia
  pixelEllipse(ctx, cx + 1, cy + 2, r, r, 'rgba(38, 46, 56, 0.35)');
  // Vibrant Sliver crimson-red disc with sunlit bevel
  pixelEllipse(ctx, cx, cy, r, r, '#8c1d18');
  pixelEllipse(ctx, cx, cy, r - 1, r - 1, '#de3730');
  pixelEllipse(ctx, cx - 1, cy - 1, r - 3, r - 3, '#eb4c44');

  // Stylized white triangular pizza slice emblem in upper half (`front_01.jpg`!)
  for (let row = 0; row < 7; row++) {
    const hw = Math.max(1, Math.round((6 - row) * 0.65));
    rect(ctx, cx - hw, cy - 9 + row, hw * 2 + 1, 1, '#ffffff');
  }
  // Signature diagonal red slash across lower pizza tip (`front_01.jpg`!)
  drawPixelLine(ctx, cx - 4, cy - 3, cx + 4, cy - 6, '#de3730', 1);
  // Curved white crust edge on top right
  rect(ctx, cx - 3, cy - 9, 7, 1, '#fff5f2');

  // Crisp pure-white "SLIVER" lettering centered in lower half of red disc!
  drawTightWord(ctx, 'SLIVER', cx, cy + 1, '#ffffff', '#941e19');
  // Tiny "pizzeria" accent dot row underneath
  for (let dx = cx - 5; dx <= cx + 5; dx += 2) {
    px(ctx, dx, cy + 8, '#ffd9d6');
  }

  // Night glowing crimson disc & bright white emblem!
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.30;
    pixelEllipse(nctx, cx, cy, r + 4, r + 4, '#ff594d');
    nctx.globalAlpha = 0.85;
    pixelEllipse(nctx, cx, cy, r - 1, r - 1, '#f24b42');
    nctx.globalAlpha = 0.98;
    for (let row = 0; row < 7; row++) {
      const hw = Math.max(1, Math.round((6 - row) * 0.65));
      rect(nctx, cx - hw, cy - 9 + row, hw * 2 + 1, 1, '#ffffff');
    }
    drawPixelLine(nctx, cx - 4, cy - 3, cx + 4, cy - 6, '#f24b42', 1);
    drawTightWord(nctx, 'SLIVER', cx, cy + 1, '#ffffff');
    nctx.restore();
  }
}

function bakeSliverDowntown(b) {
  const g = makeBuildingCanvases(b, 42, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1);

  const blueGrayHi = '#cad5de';
  const blueGrayMid = '#b4c1cb';
  const blueGrayDark = '#94a2ae';
  const slateFrame = '#2c323b';
  const brickOut = '#4a2117';

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 15, 0.26);

  // --- 1. 3/4 Urban Commercial Roof Deck & Terracotta Red-Brick Parapet (`front_02.jpg`) ---
  box(ctx, ox + 1, oy - 31, fw - 2, 9, '#9da3aa', PAL.outSlate);
  rect(ctx, ox + 2, oy - 30, fw - 4, 2, '#bfc6cd');
  // Red-brick horizontal parapet cap spanning roofline
  box(ctx, ox, oy - 24, fw, 7, PAL.brickMid, brickOut);
  drawBrickWall(ctx, ox + 1, oy - 23, fw - 2, 5, 'red', 901);
  rect(ctx, ox - 1, oy - 25, fw + 2, 2, '#d9d4c9'); // pale stone coping cap

  // --- 2. Main 2-Story Cool Pale Blue-Gray Concrete Infill Wall (`front_01` & `front_02`) ---
  box(ctx, ox, oy - 17, fw, fh - 3, blueGrayMid, PAL.outSlate);
  drawStuccoWall(ctx, ox + 10, oy - 16, fw - 20, 44, blueGrayMid, blueGrayHi, blueGrayDark, 905);

  // Left & Right Tall Red-Brick Pilasters flanking the bay (`front_01.jpg` & `front_02.jpg`!)
  box(ctx, ox, oy - 18, 10, 83, PAL.brickMid, brickOut);
  drawBrickWall(ctx, ox + 1, oy - 17, 8, 81, 'red', 911);
  box(ctx, ox + fw - 10, oy - 18, 10, 83, PAL.brickMid, brickOut);
  drawBrickWall(ctx, ox + fw - 9, oy - 17, 8, 81, 'red', 913);

  // --- 3. Upper Commercial Floor Windows (`front_02.jpg`) ---
  // Horizontal concrete cornice divider between 2nd floor and ground fascia
  box(ctx, ox + 9, oy + 1, fw - 18, 4, blueGrayHi, blueGrayDark);
  drawEavesShadow(ctx, ox + 10, oy + 5, fw - 20, 2);

  for (const wx of [ox + 15, ox + 51]) {
    box(ctx, wx, oy - 14, 30, 14, '#36414f', slateFrame);
    rect(ctx, wx + 2, oy - 12, 26, 10, '#47596e');
    // Dark charcoal window mullions
    rect(ctx, wx + 2, oy - 6, 26, 1, slateFrame);
    rect(ctx, wx + 14, oy - 12, 2, 10, slateFrame);
    // Subtle sky diagonal glint
    px(ctx, wx + 4, oy - 10, '#8db1cc');
    px(ctx, wx + 5, oy - 11, '#8db1cc');
    // Soft evening office glow on right loft window
    if (wx > ox + 30) {
      nctx.save();
      nctx.globalAlpha = 0.62;
      rect(nctx, wx + 2, oy - 12, 26, 10, PAL.winNightMid);
      rect(nctx, wx + 2, oy - 6, 26, 1, slateFrame);
      rect(nctx, wx + 14, oy - 12, 2, 10, slateFrame);
      nctx.restore();
    }
  }

  // --- 4. Ground-Floor Cool Blue-Gray Fascia: Red SLIVER Disc, Vent, Bell & Bistro Lights! ---
  // Rectangular horizontal-louvered aluminum vent grille (upper right of disc, front_01.jpg!)
  box(ctx, ox + 65, oy + 7, 14, 9, '#cad2d9', '#5a636e');
  for (let ly = oy + 8; ly < oy + 15; ly += 2) {
    rect(ctx, ox + 66, ly, 12, 1, '#39414a');
  }
  // Tiny round vintage rust-red fire-alarm bell (far upper-right, front_01.jpg!)
  pixelEllipse(ctx, ox + 82, oy + 12, 2.5, 2.5, '#59291e');
  pixelEllipse(ctx, ox + 82, oy + 11.5, 1.8, 1.8, '#9e4f39');

  // THE ICONIC CIRCULAR BRIGHT-RED SLIVER SIGN!
  drawSliverDiscSign(ctx, nctx, cx, oy + 16, 12);

  // Matching small circular red hanging blade sign projecting from left brick pier (`front_01.jpg`!)
  rect(ctx, ox - 3, oy + 21, 5, 2, slateFrame);
  pixelEllipse(ctx, ox - 4, oy + 22, 4.5, 4.5, '#8c1d18');
  pixelEllipse(ctx, ox - 4, oy + 22, 3.5, 3.5, '#e03931');
  rect(ctx, ox - 5, oy + 20, 3, 2, '#ffffff'); // tiny white slice
  rect(ctx, ox - 6, oy + 23, 4, 1, '#ffffff');
  drawWarmGlow(nctx, ox - 4, oy + 22, 4.5, 4.5, '#ff594d', 0.65);

  // Diagonal café bistro string lights draped in front of the fascia (`front_01.jpg`!)
  // Routed cleanly above the "SLIVER" text band so the red sign stays 100% crisp!
  drawStringLights(ctx, nctx, ox + 10, oy + 13, ox + fw - 10, oy + 4, 2, 6, PAL.winNightCore);

  // Re-stamp crisp white "SLIVER" text on top so the wire never slices through a letter!
  drawTightWord(ctx, 'SLIVER', cx, oy + 17, '#ffffff', '#941e19');
  drawTightWord(nctx, 'SLIVER', cx, oy + 17, '#ffffff');

  // --- 5. Floor-to-Ceiling Black-Framed Glass Storefront w/ Seismic X-Braces & Neon OPEN ---
  const sfX = ox + 10;
  const sfY = oy + 29;
  const sfW = fw - 20; // 76px
  const sfH = 36;      // oy + 29 .. oy + 65
  box(ctx, sfX, sfY, sfW, sfH, '#252c36', slateFrame);

  // Left Glass Window (`sfX+2..sfX+29`), Center-Right Door (`sfX+31..sfX+54`, dead-center on doorTile x=10!), Right Window (`sfX+56..sfX+74`)
  const panes = [
    { x: sfX + 2, w: 27, kind: 'left' },
    { x: sfX + 31, w: 23, kind: 'door' },
    { x: sfX + 56, w: 18, kind: 'right' },
  ];

  for (const p of panes) {
    // Warm dark-tinted pizzeria interior behind clear glass
    rect(ctx, p.x, sfY + 2, p.w, sfH - 4, '#36322f');
    rect(ctx, p.x, sfY + 2, p.w, 10, '#46586b'); // upper sky reflection
    // Warm amber interior dining glow & brick oven background
    rect(ctx, p.x + 1, sfY + 14, p.w - 2, sfH - 18, '#543c2c');
    // Subtle warm hanging wood menu art
    rect(ctx, p.x + 3, sfY + 16, p.w - 6, 5, '#7a4530');
    rect(ctx, p.x + 4, sfY + 17, 4, 3, '#c43b33');
    rect(ctx, p.x + p.w - 8, sfY + 17, 4, 3, PAL.calGold);
  }

  // Signature Diagonal Silver-Gray Steel Seismic Braces visible right behind left & right glass (`front_01.jpg`!)
  drawPixelLine(ctx, sfX + 8, sfY + sfH - 4, sfX + 25, sfY + 5, '#9ea7b0', 2);
  drawPixelLine(ctx, sfX + 71, sfY + sfH - 4, sfX + 58, sfY + 5, '#9ea7b0', 2);

  // Center-Right Black-Framed Glass Entrance Door (`ox + 44..62`, dead-center on `doorTile x=10` at ox+56!)
  const dX = sfX + 34; // ox + 44
  const dW = 18;       // ox + 44..62 (center ox + 53, squarely covering doorTile x=10!)
  box(ctx, dX, sfY + 10, dW, sfH - 10, '#2e2722', '#1a1f26');
  rect(ctx, dX + 2, sfY + 12, dW - 4, sfH - 15, '#664a35');
  // Warm glowing sourdough pizza counter & green sauce jars visible through glass door!
  rect(ctx, dX + 3, sfY + 22, dW - 6, 4, PAL.woodLight);
  px(ctx, dX + 5, sfY + 20, PAL.matchaHi); // legendary Sliver green sauce bottle!
  px(ctx, dX + 8, sfY + 21, PAL.calGoldHi); // fresh pizza slice!
  // Crisp red-white "2174" address transom & silver push bar
  rect(ctx, dX + 5, sfY + 6, 8, 2, '#f06256');
  rect(ctx, dX + 3, sfY + 23, 1, 5, '#d6dce2');

  // Glowing Vertical Neon "OPEN" Sign hanging inside right storefront window (`front_01.jpg`!)
  const opX = sfX + 62;
  const opY = sfY + 7;
  box(ctx, opX, opY, 6, 11, '#2a333d', '#87929e');
  rect(ctx, opX + 2, opY + 2, 2, 7, '#fff29c');
  px(ctx, opX + 2, opY + 4, '#2a333d');
  px(ctx, opX + 2, opY + 6, '#2a333d');
  drawWarmGlow(nctx, opX + 3, opY + 5, 6, 7, '#ffe878', 0.85);

  // Night warm pizzeria interior spill through all 3 tall glass bays!
  nctx.save();
  for (const p of panes) {
    nctx.globalAlpha = p.kind === 'door' ? 0.88 : 0.72;
    rect(nctx, p.x + 1, sfY + 10, p.w - 2, sfH - 13, PAL.winNightMid);
    rect(nctx, p.x + 2, sfY + 16, p.w - 4, sfH - 21, PAL.winNightHi);
  }
  // Re-stamp crisp diagonal seismic brace shadows inside glowing glass
  nctx.globalAlpha = 0.65;
  drawPixelLine(nctx, sfX + 8, sfY + sfH - 4, sfX + 25, sfY + 5, '#3b424c', 2);
  drawPixelLine(nctx, sfX + 71, sfY + sfH - 4, sfX + 58, sfY + 5, '#3b424c', 2);
  // Warm golden doorway sidewalk spill
  nctx.globalAlpha = 0.45;
  rect(nctx, dX - 1, sfY + sfH, dW + 2, 9, PAL.winNightHi);
  nctx.restore();

  // --- 6. Iconic Gray Paver Sidewalk + Black Steel Wire-Mesh Bistro Patio (`front_01.jpg`!) ---
  const patY = oy + 65;
  // Crisp checkered light/mid gray Shattuck sidewalk apron (`front_01.jpg`)
  rect(ctx, ox, patY, fw, fh - 67, '#b5bbc2');
  for (let sy = patY; sy < oy + fh - 2; sy += 4) {
    for (let sx = ox; sx < ox + fw; sx += 6) {
      const alt = (((sx - ox) / 6 + (sy - patY) / 4) | 0) & 1;
      rect(ctx, sx, sy, Math.min(5, ox + fw - sx), Math.min(3, oy + fh - 2 - sy), alt ? '#c5cbd1' : '#a1a8b0');
    }
  }

  // Left & Right Black Metal Wire-Mesh Sidewalk Dining Corrals (leaving open entrance at ox+42..64!)
  const corrals = [
    { x: ox + 2, w: 39, tableX: ox + 20 },
    { x: ox + 65, w: 29, tableX: ox + 79 },
  ];
  for (const c of corrals) {
    // Sleek black round bistro café table & two Tolix metal stools inside corral!
    drawGroundShadow(ctx, c.tableX - 7, patY + 5, 15, 5, 0.25);
    // Stools
    box(ctx, c.tableX - 9, patY + 2, 5, 5, '#383e47', '#1d2126');
    box(ctx, c.tableX + 5, patY + 2, 5, 5, '#383e47', '#1d2126');
    // Round black table top
    pixelEllipse(ctx, c.tableX, patY + 2, 6, 3.2, '#1d2126');
    pixelEllipse(ctx, c.tableX, patY + 1.5, 5, 2.4, '#3e454f');
    // Black steel wire-mesh fence railing along front edge (`front_01.jpg`!)
    const fY = patY + 4;
    rect(ctx, c.x, fY, c.w, 2, '#1e2228');       // top rail
    rect(ctx, c.x, fY + 7, c.w, 2, '#1e2228');   // bottom rail
    rect(ctx, c.x, fY, 2, 9, '#1e2228');         // left post
    rect(ctx, c.x + c.w - 2, fY, 2, 9, '#1e2228'); // right post
    // Crisp wire-mesh grid inside black fence frame
    for (let gx = c.x + 4; gx < c.x + c.w - 2; gx += 3) {
      rect(ctx, gx, fY + 2, 1, 5, 'rgba(32, 36, 44, 0.55)');
    }
    rect(ctx, c.x + 2, fY + 4, c.w - 4, 1, 'rgba(32, 36, 44, 0.45)');
  }

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 5. MARUGAME UDON (`marugame_udon` — 1919 Shattuck Ave)
 *    Ref: food-downtown/marugame-udon/{front_01,side_01,detail_01}
 *    Footprint: (21, 31, 7, 5) -> 112x80 px, doorTile (24, 36) -> ox + 48..64
 * ========================================================================== */

function bakeMarugameUdon(b) {
  const g = makeBuildingCanvases(b, 42, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  const champHi = '#e3dcd0';
  const champMid = '#c7bfb0';
  const champDark = '#8d8678';
  const slateOut = '#2a2e33';

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 16, 0.26);

  // --- 1. Contemporary Upper Mixed-Use Story w/ Vertical Brise-Soleil Fins (`front_01.jpg`) ---
  box(ctx, ox + 1, oy - 34, fw - 2, 8, '#a6a9ad', slateOut);
  rect(ctx, ox + 2, oy - 33, fw - 4, 2, '#c8cbd0');
  box(ctx, ox, oy - 27, fw, 22, '#3a3e45', slateOut);
  // Rhythmic vertical pale-concrete architectural fins alternating with dark recessed windows!
  for (let fx = ox + 1; fx < ox + fw - 1; fx += 7) {
    // Deep recessed dark-glass modern apartment slot
    rect(ctx, fx + 2, oy - 25, 5, 19, '#2b323b');
    rect(ctx, fx + 3, oy - 24, 3, 7, '#465466');
    // Subtle warm apartment night light in alternating slots
    if (hash2D(fx, oy, 1001) > 0.45) {
      nctx.save();
      nctx.globalAlpha = 0.55;
      rect(nctx, fx + 3, oy - 23, 3, 14, PAL.winNightMid);
      nctx.restore();
    }
    // Crisp projecting pale-taupe vertical fin
    rect(ctx, fx, oy - 26, 2, 20, '#d8d4ca');
    px(ctx, fx, oy - 26, '#f0ece1');
    rect(ctx, fx + 2, oy - 26, 1, 20, '#9e9a90');
  }

  // --- 2. Crisp Projecting White Cantilevered Soffit Overhang Slab (`front_01` & `side_01`!) ---
  box(ctx, ox - 3, oy - 7, fw + 6, 7, '#ece9e1', slateOut);
  rect(ctx, ox - 2, oy - 6, fw + 4, 2, '#ffffff');
  rect(ctx, ox - 2, oy - 2, fw + 4, 1, '#c4bfb4');
  // Recessed warm soffit downlights positioned cleanly over piers & doorway (away from red seal!)
  for (const lx of [ox + 4, ox + 55, ox + 90, ox + 105]) {
    rect(ctx, lx, oy - 1, 3, 1, '#fff3c4');
    drawWarmGlow(nctx, lx + 1, oy, 4, 2, PAL.winNightHi, 0.50);
  }
  drawEavesShadow(ctx, ox, oy, fw, 3);

  // --- 3. Ground Floor Dark Louvered Fascia + Charcoal-Slate Piers + Glass Bays ---
  const wallY = oy;
  const wallH = fh - 12; // 68px (oy..oy+68, concrete steps & agave below!)
  box(ctx, ox, wallY, fw, wallH, '#25292e', slateOut);

  // Continuous Dark Horizontal-Louvered Transom Fascia Bar (`oy+2..oy+18`)
  rect(ctx, ox + 10, oy + 2, fw - 20, 16, '#1f2328');
  for (let ly = oy + 3; ly < oy + 17; ly += 2) {
    rect(ctx, ox + 10, ly, fw - 20, 1, '#313740');
  }

  // Outer Massive Charcoal-Slate Stone-Clad Structural Piers (`front_01.jpg`!)
  drawSlatePanelPier(ctx, ox, wallY, 10, wallH, 1011);
  drawSlatePanelPier(ctx, ox + fw - 10, wallY, 10, wallH, 1013);
  // Inner vertical slate piers rising from steps to the fascia sign beam
  drawSlatePanelPier(ctx, ox + 39, oy + 18, 7, wallH - 18, 1017);
  drawSlatePanelPier(ctx, ox + 68, oy + 18, 10, wallH - 18, 1019);

  // --- 4. ICONIC CRIMSON RED HANKO SEAL + BACKLIT WHITE "MARUGAME UDON" SIGN (`front_01`!) ---
  const signY = oy + 4;
  const sealX = ox + 15;
  // Bold Crimson-Red Square Japanese Hanko Seal (`丸亀製麺`, 11x11px!)
  roundBox(ctx, sealX, signY, 11, 11, '#d92824', '#7a1412');
  rect(ctx, sealX + 1, signY + 1, 9, 1, '#f0524d');
  // Crisp white tiny kanji stroke clusters inside red seal (2x2 grid of 4 characters!)
  rect(ctx, sealX + 2, signY + 2, 3, 1, '#ffffff');
  px(ctx, sealX + 3, signY + 3, '#ffffff');
  rect(ctx, sealX + 2, signY + 4, 3, 1, '#ffffff');
  rect(ctx, sealX + 6, signY + 2, 3, 1, '#ffffff');
  rect(ctx, sealX + 7, signY + 3, 2, 2, '#ffffff');
  rect(ctx, sealX + 2, signY + 6, 3, 3, '#ffffff');
  px(ctx, sealX + 3, signY + 7, '#d92824');
  rect(ctx, sealX + 6, signY + 6, 3, 1, '#ffffff');
  rect(ctx, sealX + 6, signY + 8, 3, 1, '#ffffff');
  px(ctx, sealX + 7, signY + 7, '#ffffff');

  // Crisp bold pure-white channel letters "MARUGAME UDON" + subtle "UDON & TEMPURA" line!
  const txtX = sealX + 14; // ox + 29, width 51px -> ends ox + 80 (comfortably inside ox+102!)
  drawPixelText(ctx, 'MARUGAME UDON', txtX, signY + 1, '#ffffff', 1, '#121519');
  // Subtle "UDON & TEMPURA" fine white subtitle pixel bar below (`front_01.jpg`)
  for (let dx = txtX; dx < txtX + 38; dx += 2) {
    px(ctx, dx, signY + 8, (dx % 6 === 0) ? '#b8bec7' : '#e8edf2');
    if (dx % 4 === 0) px(ctx, dx + 1, signY + 9, '#d6dce3');
  }

  // Night backlit glowing red hanko seal + luminous white MARUGAME UDON channel letters!
  nctx.save();
  nctx.globalAlpha = 0.42;
  pixelEllipse(nctx, sealX + 5, signY + 5, 9, 8, '#ff4038');
  nctx.globalAlpha = 0.92;
  roundBox(nctx, sealX, signY, 11, 11, '#f03832', '#b01c18');
  rect(nctx, sealX + 2, signY + 2, 3, 1, '#ffffff');
  rect(nctx, sealX + 6, signY + 2, 3, 2, '#ffffff');
  rect(nctx, sealX + 2, signY + 6, 3, 2, '#ffffff');
  rect(nctx, sealX + 6, signY + 6, 3, 2, '#ffffff');
  nctx.globalAlpha = 0.98;
  drawPixelText(nctx, 'MARUGAME UDON', txtX, signY + 1, '#ffffff', 1);
  nctx.globalAlpha = 0.72;
  for (let dx = txtX; dx < txtX + 36; dx += 2) {
    px(nctx, dx, signY + 8, '#ffffff');
  }
  nctx.restore();

  // --- 5. Champagne-Aluminum Framed Double-Height Glass Storefront Bays (`front_01` & `detail_01`) ---
  const bayTop = oy + 19;
  const bayBot = oy + 68;
  const bayH = bayBot - bayTop; // 49px

  // LEFT BAY (`ox + 10..39`, w=29): Steamy Udon Kitchen Display Window!
  box(ctx, ox + 10, bayTop, 29, bayH, '#363b42', champDark);
  rect(ctx, ox + 11, bayTop + 1, 27, 2, champHi);
  rect(ctx, ox + 11, bayTop + 1, 2, bayH - 2, champMid);
  rect(ctx, ox + 36, bayTop + 1, 2, bayH - 2, champMid);
  // Upper dark glass + warm interior udon kitchen counter & warm timber shelving!
  rect(ctx, ox + 13, bayTop + 3, 23, 14, '#475666');
  rect(ctx, ox + 13, bayTop + 17, 23, 20, '#5e462d');
  // Horizontal dark mullion
  rect(ctx, ox + 13, bayTop + 17, 23, 1, slateOut);
  // Warm glowing hanging kitchen pendant lights & steamy noodle kettle inside
  for (const kx of [ox + 18, ox + 28]) {
    rect(ctx, kx, bayTop + 18, 1, 4, '#2b241d');
    rect(ctx, kx - 1, bayTop + 22, 3, 2, PAL.calGoldHi);
  }
  // Frosted pale sage-gray lower privacy glass band (`front_01.jpg` right window detail!)
  rect(ctx, ox + 13, bayTop + 37, 23, 10, '#8d9994');
  rect(ctx, ox + 13, bayTop + 37, 23, 1, '#a9b5b0');

  // CENTER ENTRANCE BAY (`ox + 46..68`, w=22, centered RIGHT on `ox + 57` = `doorTile x=24`!)
  box(ctx, ox + 46, bayTop, 22, bayH, '#384654', champDark);
  rect(ctx, ox + 47, bayTop + 1, 20, 2, champHi);
  // Tall upper glass transom
  rect(ctx, ox + 48, bayTop + 3, 18, 18, '#53697d');
  px(ctx, ox + 50, bayTop + 6, '#90b3cf');
  px(ctx, ox + 51, bayTop + 7, '#90b3cf');
  // Champagne-Anodized Double Glass Entrance Doors (`detail_01.jpg`!)
  const dY = bayTop + 21;
  const dH = bayBot - dY; // 28px
  box(ctx, ox + 47, dY, 20, dH, champMid, champDark);
  rect(ctx, ox + 48, dY + 1, 18, 1, champHi);
  // Left & Right glass door panels
  rect(ctx, ox + 49, dY + 3, 7, dH - 6, '#59422a');
  rect(ctx, ox + 58, dY + 3, 7, dH - 6, '#59422a');
  // Gleaming vertical stainless push/pull handles (`detail_01.jpg`)
  rect(ctx, ox + 55, dY + 12, 1, 7, '#eef2f5');
  rect(ctx, ox + 58, dY + 12, 1, 7, '#eef2f5');
  // Tiny crisp white "ENTRANCE" & blue ADA sticker hints (`detail_01.jpg`!)
  rect(ctx, ox + 51, dY + 15, 3, 3, '#f2f5f7');
  rect(ctx, ox + 60, dY + 15, 3, 3, '#f2f5f7');
  rect(ctx, ox + 65, dY + 18, 2, 2, '#1f78d1');

  // RIGHT DINING WINDOW BAY (`ox + 78..102`, w=24): Bright Dining Hall & Tempura Bar
  box(ctx, ox + 78, bayTop, 24, bayH, '#363b42', champDark);
  rect(ctx, ox + 79, bayTop + 1, 22, 2, champHi);
  rect(ctx, ox + 79, bayTop + 1, 2, bayH - 2, champMid);
  rect(ctx, ox + 99, bayTop + 1, 2, bayH - 2, champMid);
  rect(ctx, ox + 81, bayTop + 3, 18, 14, '#475666');
  rect(ctx, ox + 81, bayTop + 17, 18, 20, '#694e31');
  rect(ctx, ox + 89, bayTop + 3, 1, 44, slateOut); // crisp vertical black glass mullion
  rect(ctx, ox + 81, bayTop + 17, 18, 1, slateOut);
  rect(ctx, ox + 84, bayTop + 21, 3, 2, PAL.calGoldHi);
  rect(ctx, ox + 93, bayTop + 21, 3, 2, PAL.calGoldHi);
  // Frosted pale sage-gray lower band (`front_01.jpg`!)
  rect(ctx, ox + 81, bayTop + 37, 18, 10, '#8d9994');
  rect(ctx, ox + 81, bayTop + 37, 18, 1, '#a9b5b0');

  // Night warm amber udon-kitchen & dining glow spilling through all 3 bays!
  nctx.save();
  nctx.globalAlpha = 0.78;
  rect(nctx, ox + 13, bayTop + 18, 23, 19, PAL.winNightMid);
  rect(nctx, ox + 15, bayTop + 21, 19, 13, PAL.winNightHi);
  rect(nctx, ox + 49, dY + 3, 7, dH - 6, PAL.winNightHi);
  rect(nctx, ox + 58, dY + 3, 7, dH - 6, PAL.winNightHi);
  rect(nctx, ox + 81, bayTop + 18, 18, 19, PAL.winNightMid);
  rect(nctx, ox + 83, bayTop + 21, 14, 13, PAL.winNightHi);
  // Soft frosted-band bottom light diffusion
  nctx.globalAlpha = 0.35;
  rect(nctx, ox + 13, bayTop + 37, 23, 10, PAL.winNightMid);
  rect(nctx, ox + 81, bayTop + 37, 18, 10, PAL.winNightMid);
  // Warm threshold light spill down onto concrete entrance steps
  nctx.globalAlpha = 0.45;
  rect(nctx, ox + 46, bayBot, 22, 10, PAL.winNightHi);
  nctx.restore();

  // --- 6. ICONIC STANDING WHITE JAPANESE CHOCHIN PAPER LANTERN (`side_01.jpg`!) ---
  // Stands proudly right beside the entrance against the center-right slate pier!
  const lCx = ox + 73;
  const lTop = oy + 42;
  // Miniature corrugated silver-gray sloped gable rooflet crowning the lantern (`side_01.jpg`)
  for (let row = 0; row < 4; row++) {
    const hw = 3 + row;
    rect(ctx, lCx - hw, lTop + row, hw * 2 + 1, 1, row === 0 ? '#d8dee6' : '#8d959e');
  }
  rect(ctx, lCx - 6, lTop + 4, 13, 1, slateOut);
  // Tall cylindrical pure-white Japanese paper lantern (`9x17px`)
  roundBox(ctx, lCx - 4, lTop + 6, 9, 17, '#f7f5ee', '#454a52');
  rect(ctx, lCx - 3, lTop + 7, 2, 15, '#ffffff');
  rect(ctx, lCx + 3, lTop + 7, 1, 15, '#d6d2c7');
  // Subtle horizontal bamboo paper ribs
  for (let ry = lTop + 9; ry <= lTop + 19; ry += 3) {
    rect(ctx, lCx - 3, ry, 7, 1, '#e3dfd3');
  }
  // Tiny crimson red seal top & bottom + crisp vertical black calligraphy strokes (`丸亀製麺`!)
  rect(ctx, lCx - 1, lTop + 7, 3, 2, '#d92824');
  rect(ctx, lCx, lTop + 10, 1, 9, '#1f2329');
  px(ctx, lCx - 1, lTop + 11, '#1f2329');
  px(ctx, lCx + 1, lTop + 13, '#1f2329');
  px(ctx, lCx - 1, lTop + 15, '#1f2329');
  px(ctx, lCx + 1, lTop + 17, '#1f2329');
  rect(ctx, lCx - 1, lTop + 20, 3, 2, '#d92824');
  // Brushed stainless wheeled pedestal base
  box(ctx, lCx - 4, lTop + 23, 9, 3, '#b8bec7', slateOut);
  // Warm luminous glowing white-gold chochin paper lantern at night!
  drawWarmGlow(nctx, lCx, lTop + 14, 9, 12, '#ffe9a8', 0.60);
  nctx.save();
  nctx.globalAlpha = 0.94;
  roundBox(nctx, lCx - 4, lTop + 6, 9, 17, '#fff7d6', '#b88b4a');
  rect(nctx, lCx - 1, lTop + 7, 3, 2, '#f03e37');
  rect(nctx, lCx, lTop + 10, 1, 9, '#2b241d');
  rect(nctx, lCx - 1, lTop + 20, 3, 2, '#f03e37');
  nctx.restore();

  // --- 7. Broad Pale-Concrete Entrance Steps, Tubular Stainless Handrails & Agave Bed (`front_01.jpg`) ---
  drawStairs(ctx, ox + 2, oy + 68, 72, 3, {
    stepDepth: 3,
    treadHi: '#e3e0d8',
    treadLight: '#d0cdc4',
    riser: '#9e9b93',
    outline: '#63615c',
  });
  // Sleek gleaming tubular silver-stainless handrails flanking the entrance steps (`front_01.jpg`!)
  for (const hx of [ox + 42, ox + 68]) {
    drawPixelLine(ctx, hx, oy + 62, hx + 6, oy + 72, '#e6ecf2', 1);
    drawPixelLine(ctx, hx, oy + 63, hx + 6, oy + 73, '#7d858f', 1);
    rect(ctx, hx, oy + 63, 1, 6, '#cfd6de');
    rect(ctx, hx + 6, oy + 72, 1, 5, '#cfd6de');
  }
  // Lush green agave & California succulent sidewalk planter strip on right (`front_01.jpg`!)
  box(ctx, ox + 76, oy + 69, 34, 8, '#544636', '#332a20');
  for (let ax = ox + 80; ax <= ox + 106; ax += 6) {
    // Spiky succulent rosette
    px(ctx, ax, oy + 67, '#99c959');
    rect(ctx, ax - 2, oy + 69, 5, 2, '#6ba142');
    rect(ctx, ax - 1, oy + 68, 3, 4, '#4c7d32');
    px(ctx, ax - 2, oy + 68, '#b5de76');
    px(ctx, ax + 2, oy + 68, '#85ba4e');
  }

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 6. HEYTEA (`heytea` — 2125 Shattuck Ave)
 *    Ref: food-downtown/heytea/{front_01,side_01}
 *    Footprint: (21, 45, 6, 5) -> 96x80 px, doorTile (24, 50) -> ox + 48..64
 * ========================================================================== */

/** Hand-drawn pixel recreation of HEYTEA's famous minimalist white side-profile tea-drinker logo! */
function drawHeyteaLogo(ctx, nctx, x, y) {
  // 15x13 bitmap of the iconic minimalist line-art head tilted sipping from an angled tea cup!
  const mask = [
    '......11111....',
    '.....11...11...',
    '....11.....11..',
    '...11...11..11.',
    '..11.....1..11.',
    '.1111...11..11.',
    '11..11.....11..',
    '11.111....11...',
    '.11.11.1111....',
    '..1111..11.....',
    '...11...11.....',
    '........11.....',
  ];
  // Daytime crisp 3D white channel emblem with subtle brushed-pewter shadow
  for (let r = 0; r < mask.length; r++) {
    for (let c = 0; c < mask[r].length; c++) {
      if (mask[r][c] === '1') {
        px(ctx, x + c + 1, y + r + 1, '#5d636b');
        px(ctx, x + c, y + r, '#ffffff');
      }
    }
  }
  // Night warm-white halo backlight radiating behind the emblem (`side_01.jpg`!)
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.42;
    pixelEllipse(nctx, x + 7, y + 6, 10, 8, '#fff7db');
    nctx.globalAlpha = 0.96;
    for (let r = 0; r < mask.length; r++) {
      for (let c = 0; c < mask[r].length; c++) {
        if (mask[r][c] === '1') px(nctx, x + c, y + r, '#ffffff');
      }
    }
    nctx.restore();
  }
}

function bakeHeytea(b) {
  const g = makeBuildingCanvases(b, 36, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  const metalHi = '#d6dbe0';
  const metalLight = '#bec4cb';
  const metalMid = '#a5abb3';
  const metalDark = '#7d838c';
  const metalOut = '#42474f';

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 15, 0.25);

  // --- 1. Upper Vertical Standing-Seam Anodized Silver-Gray Metal Facade (`front_01.jpg`!) ---
  box(ctx, ox, oy - 26, fw, 27, metalLight, metalOut);
  // Crisp dark coping parapet strip at top
  rect(ctx, ox - 1, oy - 27, fw + 2, 2, '#5a6069');
  rect(ctx, ox, oy - 26, fw, 1, metalHi);
  // Signature vertical standing-seam metal ribs every 8px (`front_01.jpg`)!
  for (let sx = ox + 1; sx < ox + fw - 1; sx++) {
    const mod = (sx - ox) % 8;
    const col = mod === 0 ? metalDark : mod === 1 ? metalHi : mod === 7 ? '#969ca4' : metalLight;
    rect(ctx, sx, oy - 25, 1, 25, col);
  }

  // --- 2. Projecting Horizontal-Corrugated Brushed-Pewter Sign Fascia Box (`front_01` & `side_01`) ---
  const fasX = ox - 2;
  const fasY = oy + 1;
  const fasW = fw + 4; // 100px
  const fasH = 23;
  box(ctx, fasX, fasY, fasW, fasH, metalMid, metalOut);
  // Crisp finely horizontal corrugated / ribbed pewter-silver metal texture!
  for (let ry = fasY + 1; ry < fasY + fasH - 1; ry++) {
    const phase = (ry - fasY) % 3;
    const col = phase === 0 ? '#c4c9cf' : phase === 1 ? '#a2a8b0' : '#898f98';
    rect(ctx, fasX + 1, ry, fasW - 2, 1, col);
  }
  // Mitered silver side edge trim & deep overhanging soffit shadow below
  rect(ctx, fasX + 1, fasY + 1, 2, fasH - 2, metalHi);
  rect(ctx, fasX + fasW - 3, fasY + 1, 2, fasH - 2, metalDark);
  rect(ctx, fasX + 1, fasY + fasH, fasW - 2, 2, '#3a3f47'); // dark recessed soffit underside
  drawEavesShadow(ctx, ox, fasY + fasH + 2, fw, 3);

  // --- 3. THE ICONIC BACKLIT WHITE HEYTEA LOGO + BOLD 3D CHANNEL LETTERS (`front_01` & `side_01`) ---
  drawHeyteaLogo(ctx, nctx, ox + 13, fasY + 5);
  // Crisp bold 5x7 3D channel letters: "HEYTEA" (6*7 - 2 = 40px wide, plus spacing 3px -> 45px!)
  drawBoldText5x7(ctx, 'HEYTEA', ox + 34, fasY + 8, '#ffffff', '#5b6169', 3);

  // Gorgeous Warm-White Halo Backlight behind "HEYTEA" & crisp soffit LED glow (`side_01.jpg`!)
  nctx.save();
  nctx.globalAlpha = 0.34;
  pixelEllipse(nctx, ox + 56, fasY + 11, 28, 7, '#fff6d6');
  nctx.globalAlpha = 0.98;
  drawBoldText5x7(nctx, 'HEYTEA', ox + 34, fasY + 8, '#ffffff', null, 3);
  // Recessed linear warm-white soffit under-glow strip lighting the wall directly underneath!
  nctx.globalAlpha = 0.55;
  rect(nctx, ox + 2, fasY + fasH + 1, fw - 4, 3, '#fff7e0');
  nctx.restore();

  // --- 4. Lower Matte-Gray Geometric Architectural Panel Storefront (`front_01.jpg`) ---
  const wallY = fasY + fasH + 2; // oy + 26
  const wallH = fh - 28;         // 52px (oy + 26 .. oy + 78)
  box(ctx, ox, wallY, fw, wallH, '#babec2', metalOut);

  // Left Matte-Gray Architectural Grid Wall (`ox + 1 .. ox + 47`)
  const gridR = ox + 47;
  rect(ctx, ox + 1, wallY + 1, gridR - ox - 1, wallH - 2, '#bcbfc4');
  // Subtle geometric recessed seam grid (`front_01.jpg`: 3 vertical columns × 2 rows)
  for (const gx of [ox + 16, ox + 32, gridR - 1]) {
    rect(ctx, gx, wallY + 2, 1, wallH - 4, '#8d9299');
    px(ctx, gx + 1, wallY + 2, '#d2d6db');
  }
  rect(ctx, ox + 2, wallY + 2, gridR - ox - 3, 1, '#8d9299');
  rect(ctx, ox + 2, wallY + 34, gridR - ox - 3, 1, '#8d9299');
  rect(ctx, ox + 2, wallY + 35, gridR - ox - 3, 1, '#d2d6db');
  // Tiny square silver louvered wall vent in top-left panel (`front_01.jpg`!)
  box(ctx, ox + 6, wallY + 5, 6, 5, '#c8ccd1', '#696e75');
  rect(ctx, ox + 7, wallY + 6, 4, 1, '#4d5259');
  rect(ctx, ox + 7, wallY + 8, 4, 1, '#4d5259');

  // --- 5. Bright Minimalist Recessed Glass Entrance Doorway (`ox + 48..70`, dead-on doorTile!) ---
  const dX = ox + 48;
  const dW = 22; // spans ox + 48..70 (centered on ox + 59, squarely aligned with doorTile x=24!)
  // Metallic roll-up security shutter box above doorway (`side_01.jpg`)
  box(ctx, dX, wallY + 1, dW, 5, '#9ea4ac', metalOut);
  rect(ctx, dX + 1, wallY + 2, dW - 2, 1, metalHi);
  // Recessed ultra-clean bright minimalist white-tiled tea studio interior (`front_01` & `side_01`!)
  box(ctx, dX, wallY + 6, dW, wallH - 6, '#eef0f2', metalOut);
  // Subtle clean white square wall tiles inside studio
  for (let ty = wallY + 12; ty < wallY + wallH - 3; ty += 7) {
    rect(ctx, dX + 2, ty, dW - 4, 1, '#d7dbe0');
  }
  rect(ctx, dX + 10, wallY + 7, 1, wallH - 8, '#d7dbe0');
  // Recessed ceiling spotlight & tiny "2125" dark transom number
  rect(ctx, dX + 5, wallY + 8, 3, 1, '#ffffff');
  rect(ctx, dX + 2, wallY + 10, 4, 2, '#3a4048');
  // Sleek silver-framed glass entrance door standing slightly propped open (`front_01.jpg`!)
  box(ctx, dX + 6, wallY + 11, 13, wallH - 12, '#cfd6dc', '#5f6670');
  rect(ctx, dX + 8, wallY + 13, 9, wallH - 17, '#dfe6ec');
  // Diagonal glass reflection + silver D-pull handle
  drawPixelLine(ctx, dX + 9, wallY + 19, dX + 15, wallY + 13, '#ffffff', 1);
  rect(ctx, dX + 16, wallY + 28, 1, 5, '#7a818a');
  // Dark gray recessed entry threshold mat
  rect(ctx, dX + 1, wallY + wallH - 2, dW - 2, 2, '#6b7078');

  // Bright minimalist white-ivory studio glow pouring out of the open doorway at night (`side_01.jpg`!)
  nctx.save();
  nctx.globalAlpha = 0.88;
  rect(nctx, dX + 2, wallY + 7, dW - 4, wallH - 9, '#fffef5');
  nctx.globalAlpha = 0.45;
  rect(nctx, dX - 1, wallY + wallH - 1, dW + 2, 7, '#fff9e6');
  nctx.restore();

  // --- 6. Far-Right Matte-Gray Panel w/ Iconic White "HEYTEA GO / SCAN TO ORDER" QR Plaque ---
  const rX = ox + 70;
  rect(ctx, rX, wallY + 1, ox + fw - 1 - rX, wallH - 2, '#b8bcc2');
  // Crisp white acrylic QR order sign (`front_01.jpg` & `side_01.jpg`!)
  const qrX = ox + 78;
  const qrY = wallY + 17;
  box(ctx, qrX, qrY, 9, 13, '#f7f8fa', '#80858c');
  // Tiny crisp QR code matrix dots + "SCAN TO ORDER" lines
  rect(ctx, qrX + 2, qrY + 2, 5, 5, '#2b3038');
  px(ctx, qrX + 3, qrY + 3, '#f7f8fa');
  px(ctx, qrX + 5, qrY + 3, '#f7f8fa');
  px(ctx, qrX + 4, qrY + 5, '#f7f8fa');
  rect(ctx, qrX + 2, qrY + 9, 5, 1, '#40464f');
  rect(ctx, qrX + 3, qrY + 11, 3, 1, '#6c727a');

  // --- 7. Real-Life Sidewalk Details (`front_01.jpg` & `side_01.jpg`!) ---
  // Far-left leaning wooden-framed colorful customer Polaroid photo collage board (`front_01.jpg`!)
  const colX = ox + 3;
  const colY = oy + fh - 15;
  drawGroundShadow(ctx, colX - 1, colY + 12, 16, 3, 0.25);
  box(ctx, colX, colY, 14, 13, '#c7965c', '#694622');
  const polaroidColors = ['#f5e8d0', '#e86f5c', '#5ea6d9', '#f2c752', '#8ac46c', '#d989b5', '#ffffff'];
  for (let py = colY + 2; py < colY + 11; py += 2) {
    for (let px0 = colX + 2; px0 < colX + 12; px0 += 2) {
      const idx = Math.floor(hash2D(px0, py, 1109) * polaroidColors.length);
      rect(ctx, px0, py, 2, 2, polaroidColors[idx]);
    }
  }

  // Sleek minimalist matte-black & ice-blue A-frame menu board (`side_01.jpg`!)
  const easX = ox + 27;
  const easY = oy + fh - 14;
  drawGroundShadow(ctx, easX - 1, easY + 12, 12, 3, 0.26);
  box(ctx, easX, easY, 10, 13, '#2b3038', '#171a1f');
  rect(ctx, easX + 1, easY + 1, 8, 10, '#cbe0e6'); // pale glacier-blue minimalist poster!
  rect(ctx, easX + 2, easY + 3, 5, 1, '#e8cf68');  // subtle yellow tea-drink highlight
  rect(ctx, easX + 2, easY + 5, 4, 1, '#e8cf68');
  px(ctx, easX + 7, easY + 2, '#ffffff');          // tiny white HEYTEA corner mark

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 7. IMM THAI STREET FOOD (`imm_thai` — 2068 University Ave)
 *    Ref: food-downtown/imm-thai/{front_01,side_01,detail_01,street_01}
 *    Footprint: (4, 37, 6, 5) -> 96x80 px, doorTile (7, 42) -> ox + 48..64
 * ========================================================================== */

/** Draw a tiny crisp white Thai street-food pushcart silhouette (7x6px) for Imm Thai's iconic blue frieze! */
function drawTinyThaiCart(ctx, x, y, col = '#ffffff') {
  rect(ctx, x + 1, y, 5, 1, col);       // cart roof canopy
  px(ctx, x + 1, y + 1, col);          // left pole
  px(ctx, x + 5, y + 1, col);          // right pole
  rect(ctx, x, y + 2, 7, 1, col);      // push bar & counter top
  rect(ctx, x + 1, y + 3, 5, 2, col);  // cart cabinet
  px(ctx, x + 2, y + 5, col);          // left wheel
  px(ctx, x + 4, y + 5, col);          // right wheel
}

function bakeImmThai(b) {
  const g = makeBuildingCanvases(b, 36, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  const stuccoBase = '#d6c6ac';
  const stuccoHi = '#e8dac2';
  const stuccoDark = '#b09f84';
  const maroonHi = '#7d2a30';
  const maroonMid = '#5c1c22';
  const maroonDark = '#3d1115';
  const immBlue = '#23517a';
  const immBlueHi = '#326b9e';
  const immBlueDark = '#173754';
  const immRed = '#c72c2c';
  const creamTrim = '#ece8de';

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 15, 0.25);

  // --- 1. 2-Story Downtown University Ave Warm Sand-Beige Stucco Commercial Body ---
  box(ctx, ox + 1, oy - 25, fw - 2, 8, '#a69d90', PAL.outStone);
  rect(ctx, ox + 2, oy - 24, fw - 4, 2, '#ccc4b8');
  box(ctx, ox, oy - 18, fw, fh + 15, stuccoBase, PAL.outWarm);
  drawStuccoWall(ctx, ox + 1, oy - 17, fw - 2, 26, stuccoBase, stuccoHi, stuccoDark, 1201);
  // Subtle upper story architectural windows
  for (const wx of [ox + 10, ox + 40, ox + 70]) {
    drawWindow(ctx, nctx, wx, oy - 13, 16, 11, {
      frame: creamTrim,
      sill: stuccoDark,
      mullions: true,
      lit: wx !== ox + 40,
      warmColor: PAL.winNightMid,
    });
  }

  // --- 2. Deep Burgundy-Maroon Flat Cantilevered Awning Canopy (`side_01` & `street_01`!) ---
  box(ctx, ox - 2, oy + 1, fw + 4, 9, maroonMid, maroonDark);
  rect(ctx, ox - 1, oy + 2, fw + 2, 2, maroonHi);
  for (let rx = ox + 12; rx < ox + fw - 4; rx += 16) {
    rect(ctx, rx, oy + 2, 1, 7, maroonDark);
  }
  drawEavesShadow(ctx, ox, oy + 10, fw, 3);

  // --- 3. Pale-Cream Framed Upper Clerestory Transom Windows (`front_01` & `side_01`!) ---
  box(ctx, ox + 2, oy + 11, fw - 4, 12, '#3c4c5c', creamTrim);
  for (let tx = ox + 17; tx < ox + fw - 6; tx += 15) {
    rect(ctx, tx, oy + 11, 2, 12, creamTrim);
  }
  // Subtle sky reflection in clerestory glass
  for (let tx = ox + 4; tx < ox + fw - 8; tx += 15) {
    rect(ctx, tx + 1, oy + 13, 9, 3, '#67849e');
  }

  // --- 4. ICONIC STEEL-BLUE THAI FOOD-CART REPEATING FRIEZE BAND (`front_01` & `side_01`!) ---
  const frY = oy + 24;
  box(ctx, ox + 1, frY, fw - 2, 10, immBlue, immBlueDark);
  rect(ctx, ox + 2, frY + 1, fw - 4, 1, immBlueHi);
  for (let cx0 = ox + 4; cx0 <= ox + fw - 11; cx0 += 11) {
    drawTinyThaiCart(ctx, cx0, frY + 2, '#f5f8fc');
  }
  drawEavesShadow(ctx, ox + 2, frY + 10, fw - 4, 2);

  // --- 5. White-Aluminum Framed Street-Food Storefront Glass & Warm Tan Tile Wainscoting ---
  const sfY = oy + 35;
  const sfH = fh - 38; // 42px (oy+35..oy+77)
  box(ctx, ox + 2, sfY, fw - 4, sfH, '#362c24', creamTrim);

  // Left Display Window (`ox+4..ox+42`): posted white menus + hanging "OPEN" sign + glowing interior!
  rect(ctx, ox + 4, sfY + 1, 38, sfH - 13, '#384654');
  rect(ctx, ox + 4, sfY + 11, 38, sfH - 23, '#523b28'); // warm dining interior
  // Warm hanging Edison street-food bulbs inside left window (`side_01.jpg`!)
  for (const bx of [ox + 12, ox + 24, ox + 35]) {
    rect(ctx, bx, sfY + 3, 1, 4, '#241e18');
    rect(ctx, bx - 1, sfY + 7, 3, 2, PAL.calGoldHi);
  }
  // Two crisp white posted menu sheets on far-left glass (`front_01.jpg`!)
  box(ctx, ox + 6, sfY + 15, 7, 9, '#f5f6f7', '#5a7fa3');
  rect(ctx, ox + 7, sfY + 17, 5, 1, '#9fb0bf');
  rect(ctx, ox + 7, sfY + 19, 5, 1, '#9fb0bf');
  box(ctx, ox + 14, sfY + 15, 7, 9, '#f5f6f7', '#5a7fa3');
  rect(ctx, ox + 15, sfY + 17, 5, 1, '#9fb0bf');
  // Hanging white square "OPEN" sign (`front_01` & `side_01`!)
  box(ctx, ox + 27, sfY + 13, 8, 8, '#f7f8fa', '#35495e');
  rect(ctx, ox + 29, sfY + 15, 4, 1, immBlue);
  rect(ctx, ox + 29, sfY + 18, 4, 1, immBlue);

  // Warm Terracotta-Tan Square Tile Wainscoting below left & right windows (`side_01` & `street_01`!)
  for (const [wx, ww] of [[ox + 3, 40], [ox + 68, 25]]) {
    const wy = oy + fh - 14;
    box(ctx, wx, wy, ww, 11, '#a87854', '#5c3c26');
    for (let ty = wy + 1; ty < wy + 10; ty += 4) {
      rect(ctx, wx + 1, ty + 3, ww - 2, 1, '#7a5237');
      for (let tx = wx + 1; tx < wx + ww - 2; tx += 4) {
        const r = hash2D(tx, ty, 1211);
        rect(ctx, tx, ty, 3, 3, r < 0.35 ? '#ba8861' : r > 0.72 ? '#8f6242' : '#a87854');
      }
    }
  }

  // Center-Right White-Framed Glass Entrance Door (`ox + 45..66`, dead-center on `doorTile x=7` -> ox+56!)
  const dX = ox + 45;
  const dW = 21;
  box(ctx, dX, sfY + 1, dW, sfH - 2, '#473425', creamTrim);
  rect(ctx, dX + 2, sfY + 2, dW - 4, 7, '#4c3e32'); // transom ("2068")
  rect(ctx, dX + 6, sfY + 4, 9, 2, '#f0ece1');
  // Propped-open white-framed glass door leaf revealing cozy warm Thai dining room!
  box(ctx, dX + 2, sfY + 10, dW - 4, sfH - 11, '#61442c', creamTrim);
  rect(ctx, dX + 4, sfY + 12, dW - 8, sfH - 18, '#7a5738');
  rect(ctx, dX + 4, sfY + 24, dW - 8, 4, '#c72c2c'); // red Thai diner chairs inside!
  rect(ctx, dX + 14, sfY + 20, 1, 6, '#e2e6eb');     // vertical silver door pull
  rect(ctx, dX + 1, oy + fh - 3, dW - 2, 2, '#c8c0b4');

  // Right Window (`ox+68..ox+92`) w/ Iconic White Rectangular "IMM" Window Sign (`front_01.jpg`!)
  rect(ctx, ox + 68, sfY + 1, 24, sfH - 13, '#3c4e61');
  rect(ctx, ox + 68, sfY + 12, 24, sfH - 24, '#543c29');
  // Crisp white lightbox sign with blue cart circle + red "IMM" (`front_01.jpg`!)
  box(ctx, ox + 70, sfY + 8, 20, 12, '#ffffff', '#637180');
  pixelEllipse(ctx, ox + 74, sfY + 14, 3, 3, immBlue);
  px(ctx, ox + 74, sfY + 14, '#ffffff');
  drawPixelText(ctx, 'IMM', ox + 78, sfY + 11, immRed, 1);

  // --- 6. ICONIC HANGING SQUARE WHITE "imm / Thai Street Food" BLADE SIGN (`detail_01` & `side_01`!) ---
  const bsX = ox + 66;
  const bsY = oy + 5;
  // Bracket bar under maroon awning + tiny black spotlight housing
  rect(ctx, bsX + 2, bsY - 1, 18, 2, creamTrim);
  box(ctx, bsX, bsY + 1, 22, 20, '#ffffff', '#6e7680');
  // Navy-blue circular emblem + white pushcart inside!
  pixelEllipse(ctx, bsX + 11, bsY + 7, 5, 5, immBlue);
  drawTinyThaiCart(ctx, bsX + 8, bsY + 4, '#ffffff');
  // Bold crimson-red "IMM" + dark-blue "Thai Street Food" dots
  drawCenteredPixelText(ctx, 'IMM', bsX + 1, bsY + 13, 20, immRed, 1);
  for (let dx = bsX + 4; dx <= bsX + 17; dx += 2) {
    px(ctx, dx, bsY + 19, immBlueDark);
  }

  // --- 7. NIGHT LIGHTING OVERLAY (`detail_01.jpg` warm spotlight + glowing Thai dining room!) ---
  nctx.save();
  // Illuminated hanging square "imm" blade sign + warm spotlight cone
  drawWarmGlow(nctx, bsX + 11, bsY + 11, 13, 12, '#fff5db', 0.45);
  nctx.globalAlpha = 0.94;
  box(nctx, bsX + 1, bsY + 2, 20, 18, '#fffcf2', '#c8c0b0');
  pixelEllipse(nctx, bsX + 11, bsY + 7, 5, 5, '#2b6699');
  drawTinyThaiCart(nctx, bsX + 8, bsY + 4, '#ffffff');
  drawCenteredPixelText(nctx, 'IMM', bsX + 1, bsY + 13, 20, '#eb3b3b', 1);
  // Warm golden street-food dining glow through left window, door & right window!
  nctx.globalAlpha = 0.80;
  rect(nctx, ox + 5, sfY + 9, 36, sfH - 22, PAL.winNightMid);
  rect(nctx, ox + 7, sfY + 12, 32, sfH - 28, PAL.winNightHi);
  rect(nctx, dX + 4, sfY + 12, dW - 8, sfH - 15, PAL.winNightHi);
  rect(nctx, ox + 69, sfY + 11, 22, sfH - 24, PAL.winNightMid);
  // Bright hanging bulbs & glowing white right-window IMM lightbox
  nctx.globalAlpha = 0.96;
  for (const bx of [ox + 12, ox + 24, ox + 35]) {
    drawWarmGlow(nctx, bx, sfY + 8, 3, 3, PAL.winNightCore, 0.85);
  }
  box(nctx, ox + 70, sfY + 8, 20, 12, '#ffffff', '#d8e0e8');
  pixelEllipse(nctx, ox + 74, sfY + 14, 3, 3, '#2b6699');
  drawPixelText(nctx, 'IMM', ox + 78, sfY + 11, '#eb3b3b', 1);
  // Warm doorway spill onto University Ave sidewalk
  nctx.globalAlpha = 0.45;
  rect(nctx, dX - 1, oy + fh - 3, dW + 2, 7, PAL.winNightHi);
  nctx.restore();

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 8. IPPUDO BERKELEY (`ippudo` — 2015 Shattuck Ave)
 *    Ref: food-downtown/ippudo-berkeley/{front_01,side_01,detail_01,street_01}
 *    Footprint: (4, 68, 6, 5) -> 96x80 px, doorTile (7, 73) -> ox + 48..64
 * ========================================================================== */

function bakeIppudo(b) {
  const g = makeBuildingCanvases(b, 36, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  const wallLight = '#d8d7d2';
  const wallMid = '#bab8b2';
  const wallDark = '#8c8a84';
  const wallOut = '#3d4045';
  const cedarHi = '#cc8752';
  const cedarMid = '#9e5d32';
  const cedarDark = '#613318';
  const ippudoRed = '#d62420';
  const ippudoRedHi = '#f0433e';
  const ippudoRedDark = '#7d110e';

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 15, 0.26);

  // --- 1. Modern White & Warm-Gray 2nd Story w/ Tall Dark Glass Windows (`side_01.jpg`) ---
  box(ctx, ox + 1, oy - 25, fw - 2, 7, '#a8adb3', wallOut);
  box(ctx, ox, oy - 19, fw, fh + 10, wallMid, wallOut);
  // Crisp white upper architectural piers & dark tinted 2nd-floor windows (`side_01.jpg`)
  rect(ctx, ox + 1, oy - 18, fw - 2, 27, '#e6e8ea');
  // Wide dark-tinted upper glass bays directly behind the standing white "IPPUDO" letters (`front_01.jpg`!)
  for (const [wx, ww] of [[ox + 5, 16], [ox + 25, 42], [ox + 71, 20]]) {
    box(ctx, wx, oy - 16, ww, 24, '#26313d', '#191f26');
    rect(ctx, wx + 2, oy - 14, ww - 4, 9, '#445a70');
    // Subtle warm golden overhead pendant visible inside upper Ippudo loft (`street_01.jpg`!)
    if (wx === ox + 25) {
      px(ctx, wx + 21, oy - 12, PAL.calGoldHi);
      rect(nctx, wx + 2, oy - 14, ww - 4, 15, PAL.winNightMid);
    }
  }

  // --- 2. ICONIC STANDING WHITE 3D "IPPUDO" LETTERS ATOP SILVER SLATTED CANOPY (`front_01`!) ---
  const canY = oy + 8;
  // Projecting slatted brushed-aluminum sunshade canopy (`front_01` & `side_01`!)
  box(ctx, ox - 2, canY, fw + 4, 7, '#d5dce3', '#5a626b');
  for (let ly = canY + 1; ly < canY + 6; ly += 2) {
    rect(ctx, ox - 1, ly, fw + 2, 1, '#f2f6fa');
    rect(ctx, ox - 1, ly + 1, fw + 2, 1, '#9ca4ad');
  }
  // Brushed aluminum mounting brackets underneath canopy
  for (const bx of [ox + 10, ox + 38, ox + 66, ox + 88]) {
    rect(ctx, bx, canY + 7, 3, 2, '#7d858f');
  }
  drawEavesShadow(ctx, ox + 1, canY + 7, fw - 2, 3);

  // Standing pure-white 3D "IPPUDO" channel letters perched right atop the silver canopy (`front_01.jpg`!)
  const signW = 40;
  const signX = ox + 26;
  // Dark glass contrast recess directly behind letters so crisp white "IPPUDO" reads effortlessly!
  rect(ctx, signX + 1, canY - 8, signW - 2, 8, '#1e2730');
  drawCenteredPixelText(ctx, 'IPPUDO', signX, canY - 7, signW, '#ffffff', 1, '#12171d');
  // Razor-crisp backlit pure-white IPPUDO letters at night!
  nctx.save();
  nctx.globalAlpha = 0.85;
  rect(nctx, signX + 1, canY - 8, signW - 2, 8, '#1d2633');
  nctx.globalAlpha = 0.98;
  drawCenteredPixelText(nctx, 'IPPUDO', signX, canY - 7, signW, '#ffffff', 1);
  nctx.restore();

  // --- 3. Ground Floor Storefront: Gray Piers, Double Glass Doors & Horizontal Cedar Shutters! ---
  const sfY = oy + 17;
  const sfBot = oy + 68;
  const sfH = sfBot - sfY; // 51px
  // Left smooth architectural gray pier (`ox+1..ox+13`) with crisp tiny "2015" street number!
  rect(ctx, ox + 1, sfY, 13, sfH, wallLight);
  rect(ctx, ox + 13, sfY, 1, sfH, wallDark);
  rect(ctx, ox + 4, sfY + 6, 6, 2, '#2d3238'); // "2015" address

  // Left Glass Window (`ox+14..ox+40`) w/ Low Half-Height Horizontal Cedar Slats (`front_01.jpg`!)
  box(ctx, ox + 14, sfY, 27, sfH, '#364552', '#262b30');
  rect(ctx, ox + 16, sfY + 2, 23, 18, '#536c82');
  rect(ctx, ox + 16, sfY + 20, 23, 28, '#543c29');
  // Low horizontal cedar wood-slat screen across lower half of left bay
  for (let sy = sfY + 30; sy < sfBot - 2; sy += 2) {
    rect(ctx, ox + 15, sy, 25, 1, (sy % 4 === 0) ? cedarHi : cedarMid);
    rect(ctx, ox + 15, sy + 1, 25, 1, '#261a12');
  }

  // Center-Right Tall Double Glass Entrance Doors (`ox + 41..66`, centered dead-on `doorTile x=7` -> ox+56!)
  const dX = ox + 42;
  const dW = 24; // spans ox + 42..66 (doorTile x=7 is ox + 48..64!)
  box(ctx, dX, sfY, dW, sfH, '#2e353d', '#1c2026');
  // Left & right full-height glass door leaves with brushed silver stainless kickplates!
  rect(ctx, dX + 2, sfY + 2, 9, sfH - 8, '#4f3a29');
  rect(ctx, dX + 13, sfY + 2, 9, sfH - 8, '#4f3a29');
  rect(ctx, dX + 2, sfY + 2, 9, 12, '#5c7891');
  rect(ctx, dX + 13, sfY + 2, 9, 12, '#5c7891');
  // Signature brushed-aluminum bottom kickplates & gleaming vertical handles
  rect(ctx, dX + 2, sfBot - 6, 9, 5, '#cfd6de');
  rect(ctx, dX + 13, sfBot - 6, 9, 5, '#cfd6de');
  rect(ctx, dX + 10, sfY + 22, 1, 9, '#eef2f5');
  rect(ctx, dX + 13, sfY + 22, 1, 9, '#eef2f5');
  // Cute tiny crimson ramen-bowl poster inside glass door (`front_01.jpg`!)
  box(ctx, dX + 15, sfY + 19, 6, 8, '#c9332b', '#f2e8dc');
  pixelEllipse(ctx, dX + 18, sfY + 23, 2, 1.5, '#f5e6c4');

  // RIGHT THIRD (`ox + 67..94`): ICONIC FULL-HEIGHT HORIZONTAL WARM-CEDAR SLATTED SHUTTERS (`front_01`!)
  box(ctx, ox + 67, sfY, 27, sfH, '#291c14', '#1d2126');
  for (let sy = sfY + 1; sy < sfBot - 1; sy += 2) {
    rect(ctx, ox + 68, sy, 25, 1, (sy % 4 === 0) ? cedarHi : cedarMid);
    rect(ctx, ox + 68, sy + 1, 25, 1, cedarDark);
  }
  // Black central vertical steel divider post splitting the twin wood-slat panels!
  rect(ctx, ox + 80, sfY, 2, sfH, '#252930');

  // --- 4. ICONIC CRIMSON-RED VERTICAL "一風堂 IPPUDO" HANGING BLADE SIGN (`side_01` & `detail_01`!) ---
  const rbX = ox - 5;
  const rbY = oy + 16;
  rect(ctx, rbX + 8, rbY + 2, 5, 2, '#1f2329');
  rect(ctx, rbX + 8, rbY + 18, 5, 2, '#1f2329');
  box(ctx, rbX, rbY, 10, 22, ippudoRed, '#241313');
  rect(ctx, rbX + 1, rbY + 1, 8, 1, ippudoRedHi);
  rect(ctx, rbX + 1, rbY + 20, 8, 1, ippudoRedDark);
  // Crisp white vertical Japanese calligraphy strokes (`一風堂`) + white IPPUDO bar!
  rect(ctx, rbX + 3, rbY + 3, 4, 1, '#ffffff');  // 一
  rect(ctx, rbX + 3, rbY + 5, 4, 4, '#ffffff');  // 風
  rect(ctx, rbX + 4, rbY + 6, 2, 2, ippudoRed);
  rect(ctx, rbX + 3, rbY + 11, 4, 4, '#ffffff'); // 堂
  px(ctx, rbX + 4, rbY + 12, ippudoRed);
  rect(ctx, rbX + 2, rbY + 17, 6, 1, '#ffffff'); // IPPUDO
  rect(ctx, rbX + 3, rbY + 19, 4, 1, '#ffd9d6');

  // --- 5. Elevated Pale-Concrete Entry Porch, Yellow Safety-Stripe Steps & Black Handrails (`front_01`!) ---
  const stY = oy + 67;
  box(ctx, ox + 12, stY, 58, 10, '#d8dad6', '#7b7e7a');
  rect(ctx, ox + 13, stY + 1, 56, 2, '#eceee9');
  // 3 stepped risers on right end with crisp yellow safety nosing stripes (`front_01.jpg`!)
  for (let s = 0; s < 3; s++) {
    const sy = stY + 2 + s * 3;
    const sx = ox + 46 + s * 3;
    rect(ctx, sx, sy, 22 - s * 2, 2, '#e3e5e0');
    rect(ctx, sx, sy, 22 - s * 2, 1, '#e8c83c'); // yellow concrete step strip!
    rect(ctx, sx, sy + 2, 22 - s * 2, 1, '#9ea19c');
  }
  // Sleek thin matte-black tubular steel handrails (`front_01.jpg`!)
  rect(ctx, ox + 14, stY - 5, 34, 1, '#262b32');
  for (const px0 of [ox + 15, ox + 29, ox + 46]) {
    rect(ctx, px0, stY - 5, 1, 8, '#262b32');
  }
  drawPixelLine(ctx, ox + 47, stY - 5, ox + 66, stY + 4, '#262b32', 1);
  rect(ctx, ox + 66, stY + 4, 1, 6, '#262b32');
  // Brushed stainless ADA push-button post (`front_01.jpg`)
  box(ctx, ox + 19, stY - 7, 4, 10, '#cfd6de', '#59616b');

  // --- 6. NIGHT LIGHTING OVERLAY (warm golden glow leaking through horizontal cedar slats + blazing red blade!) ---
  nctx.save();
  // Glowing red 一風堂 blade sign!
  drawWarmGlow(nctx, rbX + 5, rbY + 11, 9, 13, '#ff453d', 0.45);
  nctx.globalAlpha = 0.94;
  box(nctx, rbX + 1, rbY + 1, 8, 20, '#f23630', '#941714');
  rect(nctx, rbX + 3, rbY + 3, 4, 1, '#ffffff');
  rect(nctx, rbX + 3, rbY + 5, 4, 4, '#ffffff');
  rect(nctx, rbX + 3, rbY + 11, 4, 4, '#ffffff');
  rect(nctx, rbX + 2, rbY + 17, 6, 1, '#ffffff');
  // Warm golden ramen-bar glow through glass doors & left window
  nctx.globalAlpha = 0.84;
  rect(nctx, ox + 16, sfY + 16, 23, 14, PAL.winNightMid);
  rect(nctx, dX + 2, sfY + 12, 9, sfH - 18, PAL.winNightHi);
  rect(nctx, dX + 13, sfY + 12, 9, sfH - 18, PAL.winNightHi);
  // Signature warm amber light ribbons gleaming BETWEEN the horizontal wooden slats!
  nctx.globalAlpha = 0.65;
  for (let sy = sfY + 5; sy < sfBot - 4; sy += 4) {
    rect(nctx, ox + 69, sy, 23, 1, PAL.winNightGlow);
  }
  // Warm threshold light across concrete steps
  nctx.globalAlpha = 0.42;
  rect(nctx, dX, sfBot, dW, 10, PAL.winNightHi);
  nctx.restore();

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 9. TEASPOON (`teaspoon` — 2129 University Ave, Historic 1908 Acheson Building!)
 *    Ref: food-downtown/teaspoon/{front_01,side_01,street_01}
 *    Footprint: (30, 37, 6, 5) -> 96x80 px, doorTile (33, 42) -> ox + 48..64
 * ========================================================================== */

function bakeTeaspoon(b) {
  const g = makeBuildingCanvases(b, 42, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  const brickOut = '#4a3220';
  const corniceDark = '#5c3424';
  const corniceMid = '#7d4932';
  const corniceHi = '#a36548';
  const tealHi = '#5ed6c8';
  const tealMid = '#32aba0';
  const tealDark = '#1d756d';
  const slateFrame = '#2c343d';

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 15, 0.26);

  // --- 1. Historic 1908 Acheson Building: Grand Bracketed Terracotta Cornice & Tan Brick (`front_01.jpg`) ---
  // Projecting grand corbeled classical cornice crown (`oy - 32 .. oy - 22`)
  box(ctx, ox - 3, oy - 32, fw + 6, 9, corniceMid, corniceDark);
  rect(ctx, ox - 2, oy - 31, fw + 4, 2, corniceHi);
  rect(ctx, ox - 3, oy - 33, fw + 6, 2, '#d6cbb8'); // pale top coping parapet
  // Ornate rhythmic classical dentil brackets under cornice (`front_01.jpg`!)
  for (let bx = ox + 1; bx < ox + fw - 2; bx += 5) {
    rect(ctx, bx, oy - 25, 2, 3, corniceDark);
    px(ctx, bx, oy - 25, corniceHi);
  }
  drawEavesShadow(ctx, ox, oy - 23, fw, 3);

  // Warm Golden-Buff / Honey-Tan Historic Acheson Brick Wall (`oy - 23 .. oy + 26`)
  box(ctx, ox, oy - 23, fw, fh + 20, '#b59669', brickOut);
  drawBrickWall(ctx, ox + 1, oy - 22, fw - 2, 48, 'tan', 1301);

  // Upper 2nd & 3rd Floor Classic Windows w/ Flared Splayed Sandstone Lintels + Central Arched Bay (`front_01.jpg`!)
  // Left & Right pairs of rectangular sash windows w/ signature flared stone header lintels
  for (const rowY of [oy - 17, oy + 1]) {
    for (const wx of [ox + 8, ox + 70]) {
      // Flared sandstone flat-arch header lintel (`front_01.jpg`!)
      rect(ctx, wx - 2, rowY - 2, 22, 2, '#d9c6a0');
      rect(ctx, wx - 1, rowY - 1, 20, 1, '#a8926a');
      drawWindow(ctx, nctx, wx, rowY, 18, 12, {
        frame: '#6b482e',
        sill: '#d9c6a0',
        mullions: true,
        lit: (rowY > oy - 10) || (wx > ox + 40),
        warmColor: PAL.winNightMid,
      });
    }
  }
  // Iconic Central Terracotta-Arch Relief Bay (`front_01.jpg` center column!)
  const midX = ox + 37;
  pixelEllipse(ctx, midX + 11, oy - 11, 11, 8, '#7a442d');
  pixelEllipse(ctx, midX + 11, oy - 11, 9, 6, '#9e5a3d');
  px(ctx, midX + 11, oy - 13, '#d9a47c'); // decorative cartouche
  drawWindow(ctx, nctx, midX + 2, oy - 10, 18, 10, { frame: '#6b482e', sill: '#d9c6a0', warmColor: PAL.winNightHi });
  drawWindow(ctx, nctx, midX + 2, oy + 4, 18, 10, { frame: '#6b482e', sill: '#d9c6a0', warmColor: PAL.winNightMid });

  // Horizontal Classical Stone Belt Course Divider above Ground-Floor Retail (`front_01.jpg`!)
  drawCornice(ctx, ox - 1, oy + 18, fw + 2, 5, {
    hi: '#e6d7b8',
    mid: '#c9b48d',
    dark: '#8c7754',
    outline: brickOut,
    dentils: true,
  });

  // --- 2. Ground-Floor TEASPOON Boba Cafe Storefront (2129 University Ave!) ---
  const sfY = oy + 23;
  const sfH = fh - 26; // 54px (oy+23..oy+77)
  // Framing historic golden-tan brick piers w/ bronze capitals (`front_01.jpg`)
  box(ctx, ox, sfY, 8, sfH, '#b59669', brickOut);
  drawBrickWall(ctx, ox + 1, sfY + 1, 6, sfH - 2, 'tan', 1311);
  box(ctx, ox + fw - 8, sfY, 8, sfH, '#b59669', brickOut);
  drawBrickWall(ctx, ox + fw - 7, sfY + 1, 6, sfH - 2, 'tan', 1313);
  // Ornate gilded capitals atop brick ground piers
  rect(ctx, ox, sfY, 8, 3, PAL.calGold);
  rect(ctx, ox + fw - 8, sfY, 8, 3, PAL.calGold);

  // Crisp Modern Teaspoon Teal & Cream Signboard Fascia (`ox+8..ox+88, oy+24..oy+37`)
  box(ctx, ox + 8, sfY + 1, fw - 16, 13, '#f7f5ee', tealDark);
  rect(ctx, ox + 9, sfY + 2, fw - 18, 2, tealHi);
  rect(ctx, ox + 9, sfY + 12, fw - 18, 1, tealMid);
  // Cute tiny golden-teal spoon emblem on left of sign + crisp "TEASPOON" lettering!
  const spX = ox + 16;
  const spY = sfY + 7;
  pixelEllipse(ctx, spX, spY, 2.5, 2, tealMid);
  rect(ctx, spX + 2, spY, 6, 1, tealDark);
  drawPixelText(ctx, 'TEASPOON', ox + 28, sfY + 5, tealDark, 1, '#d8f0ed');
  // Subtle backlit sign glow at night!
  nctx.save();
  nctx.globalAlpha = 0.65;
  rect(nctx, ox + 9, sfY + 2, fw - 18, 11, '#d9fff9');
  nctx.globalAlpha = 0.96;
  drawPixelText(nctx, 'TEASPOON', ox + 28, sfY + 5, '#135750', 1);
  nctx.restore();

  // Wide Bright Modern Boba-Bar Glass Storefront (`oy + 37 .. oy + 76`)
  const glY = sfY + 14; // oy + 37
  const glH = sfH - 15; // 39px
  box(ctx, ox + 8, glY, fw - 16, glH, '#2e3842', slateFrame);

  // Left Display Window (`ox + 10..44`): Warm wood tea bar, pastel boba cups & glowing pendants!
  rect(ctx, ox + 10, glY + 2, 34, glH - 5, '#466173');
  rect(ctx, ox + 10, glY + 12, 34, glH - 15, '#73583c');
  // Bright white marble boba order counter + pastel boba drinks (taro lavender, matcha, mango!)
  rect(ctx, ox + 11, glY + 24, 32, 10, '#e8e4da');
  rect(ctx, ox + 11, glY + 24, 32, 2, '#ffffff');
  // 3 colorful boba drinks on counter!
  rect(ctx, ox + 15, glY + 19, 4, 5, PAL.lavenderMid);
  px(ctx, ox + 17, glY + 17, tealHi);
  rect(ctx, ox + 23, glY + 19, 4, 5, PAL.matchaHi);
  px(ctx, ox + 25, glY + 17, tealHi);
  rect(ctx, ox + 31, glY + 19, 4, 5, '#ffb84d');
  px(ctx, ox + 33, glY + 17, tealHi);
  // Warm hanging pendant globes
  for (const px0 of [ox + 18, ox + 32]) {
    rect(ctx, px0, glY + 3, 1, 5, slateFrame);
    pixelEllipse(ctx, px0, glY + 9, 2, 2, PAL.winNightCore);
  }
  // Low teal-accent window base trim
  rect(ctx, ox + 10, oy + fh - 6, 34, 3, tealMid);

  // Center-Right Sleek Glass Entrance Door (`ox + 46..66`, dead-center on `doorTile x=33` -> ox+56!)
  const dX = ox + 46;
  const dW = 20;
  box(ctx, dX, glY + 2, dW, glH - 2, '#3d4c59', '#1e242b');
  rect(ctx, dX + 2, glY + 4, dW - 4, glH - 6, '#876847');
  // Crisp white "2129" address & teal vertical door handle
  rect(ctx, dX + 6, glY + 6, 8, 2, '#ffffff');
  rect(ctx, dX + 4, glY + 18, 2, 7, tealHi);
  rect(ctx, dX + 1, oy + fh - 3, dW - 2, 2, '#d4cdc0');

  // Right Cozy Window Seating Bay (`ox + 68..86`)
  rect(ctx, ox + 68, glY + 2, 18, glH - 5, '#466173');
  rect(ctx, ox + 68, glY + 13, 18, glH - 16, '#694f37');
  rect(ctx, ox + 71, glY + 24, 12, 4, '#d9b580'); // cafe window bar
  rect(ctx, ox + 68, oy + fh - 6, 18, 3, tealMid);

  // Cute Teal & Cream Boba A-Frame Sidewalk Easel on left (`street_01.jpg`!)
  const eaX = ox + 14;
  const eaY = oy + fh - 12;
  drawGroundShadow(ctx, eaX - 1, eaY + 10, 10, 3, 0.25);
  box(ctx, eaX, eaY, 8, 11, '#f7f5ee', tealDark);
  rect(ctx, eaX + 1, eaY + 1, 6, 3, tealMid);
  rect(ctx, eaX + 3, eaY + 5, 2, 3, PAL.lavenderMid); // boba cup icon

  // Night cozy warm boba-cafe glow!
  nctx.save();
  nctx.globalAlpha = 0.80;
  rect(nctx, ox + 11, glY + 10, 32, glH - 15, PAL.winNightHi);
  rect(nctx, dX + 2, glY + 4, dW - 4, glH - 6, PAL.winNightHi);
  rect(nctx, ox + 69, glY + 10, 16, glH - 15, PAL.winNightMid);
  drawWarmGlow(nctx, ox + 18, glY + 9, 4, 4, PAL.winNightCore, 0.90);
  drawWarmGlow(nctx, ox + 32, glY + 9, 4, 4, PAL.winNightCore, 0.90);
  nctx.globalAlpha = 0.45;
  rect(nctx, dX - 1, oy + fh - 3, dW + 2, 7, PAL.winNightHi);
  nctx.restore();

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 10. TOSS NOODLE BAR (`toss_noodle` — 2272 Shattuck Ave)
 *     Ref: food-downtown/toss-noodle-bar/{front_01,side_01,detail_01,street_01}
 *     Footprint: (31, 74, 6, 5) -> 96x80 px, doorTile (34, 79) -> ox + 48..64
 * ========================================================================== */

function bakeTossNoodle(b) {
  const g = makeBuildingCanvases(b, 36, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  const espHi = '#6e6055';
  const espMid = '#54483f';
  const espDark = '#3b322b';
  const espOut = '#26201c';
  const tossOrg = '#eb5826';
  const tossOrgHi = '#ff7b47';
  const oakHi = '#cc8f52';
  const oakMid = '#a36b38';
  const oakDark = '#6b4220';

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 15, 0.26);

  // --- 1. Matte Dark Espresso-Taupe Modern Commercial Facade (`front_01` & `side_01`!) ---
  box(ctx, ox + 1, oy - 25, fw - 2, 7, '#756b62', espOut);
  box(ctx, ox, oy - 19, fw, fh + 16, espMid, espOut);
  drawStuccoWall(ctx, ox + 1, oy - 18, fw - 2, fh + 14, espMid, espHi, espDark, 1401);
  // Subtle upper story modern loft windows
  for (const wx of [ox + 12, ox + 52]) {
    drawWindow(ctx, nctx, wx, oy - 13, 30, 14, {
      frame: espDark,
      sill: espHi,
      mullions: true,
      lit: wx > ox + 30,
      warmColor: PAL.winNightMid,
    });
  }

  // Deep Recessed Entrance Overhang Soffit (`front_01.jpg` & `street_01.jpg`!)
  box(ctx, ox + 6, oy + 5, fw - 12, 8, espDark, espOut);
  rect(ctx, ox + 6, oy + 4, fw - 12, 2, espHi); // crisp steel conduit / soffit lip
  // Warm recessed ceiling downlight cans inside overhang (`street_01.jpg`!)
  for (const lx of [ox + 22, ox + 74]) {
    rect(ctx, lx, oy + 9, 3, 2, '#fff0ba');
    drawWarmGlow(nctx, lx + 1, oy + 12, 7, 5, PAL.winNightHi, 0.55);
  }
  drawEavesShadow(ctx, ox + 7, oy + 13, fw - 14, 3);

  // --- 2. Recessed Storefront Bay: Left Window w/ Neon OPEN + Warm Oak Double Doors (`front_01`!) ---
  const sfY = oy + 26;
  const sfH = fh - 29; // 51px (oy+26..oy+77)
  // Left wall menu case + vertical orange mini "TOSS" plaque (`front_01.jpg`!)
  box(ctx, ox + 4, oy + 29, 9, 17, tossOrg, '#f5f2eb');
  for (let ty = oy + 31; ty <= oy + 41; ty += 3) {
    rect(ctx, ox + 7, ty, 3, 2, '#ffffff');
  }
  box(ctx, ox + 4, oy + 49, 10, 22, '#69625c', '#b5b0a8'); // glass-covered menu photo board!
  rect(ctx, ox + 6, oy + 51, 3, 4, tossOrg);
  rect(ctx, ox + 10, oy + 51, 3, 4, '#f5f2eb');
  rect(ctx, ox + 6, oy + 57, 3, 4, '#e6b84d');
  rect(ctx, ox + 10, oy + 57, 3, 4, '#f5f2eb');
  rect(ctx, ox + 6, oy + 63, 6, 5, '#e8e4dc');

  // Dark-framed Left Display Window w/ Blazing Red/Blue Neon "OPEN" Sign (`front_01` & `street_01`!)
  const lwX = ox + 17;
  box(ctx, lwX, sfY, 22, sfH, '#29221d', '#171412');
  rect(ctx, lwX + 2, sfY + 2, 18, 6, '#3b4a57'); // upper transom
  rect(ctx, lwX + 2, sfY + 9, 18, sfH - 14, '#473628');
  // Glowing red-framed neon "OPEN" sign (`front_01.jpg`!)
  box(ctx, lwX + 4, sfY + 12, 14, 7, '#291a1a', '#ff5436');
  rect(ctx, lwX + 6, sfY + 14, 10, 3, '#ff9d80');
  drawWarmGlow(nctx, lwX + 11, sfY + 15, 9, 6, '#ff5938', 0.85);
  // Subtle wooden dining table visible inside window
  rect(ctx, lwX + 4, sfY + 34, 14, 3, oakHi);

  // Warm Natural-Oak Wood Framed Double Glass Doors (`ox + 41..71`, centered dead-on `doorTile x=34` -> ox+56!)
  const dX = ox + 41;
  const dW = 30; // spans ox + 41..71 (doorTile x=34 is ox + 48..64!)
  box(ctx, dX, sfY, dW, sfH, oakMid, '#171412');
  // Left & Right warm honey-oak wood door leaves with silver stainless kickplates!
  for (const leafX of [dX + 1, dX + 16]) {
    box(ctx, leafX, sfY + 1, 13, sfH - 2, oakMid, oakDark);
    rect(ctx, leafX + 1, sfY + 2, 11, 1, oakHi);
    // Large clear glass door pane showing cozy glowing noodle bar interior!
    rect(ctx, leafX + 2, sfY + 4, 9, sfH - 12, '#5e4530');
    rect(ctx, leafX + 2, sfY + 4, 9, 10, '#627c8c'); // sunlit street reflection
    // Brushed-aluminum bottom kickplate (`front_01.jpg`!)
    rect(ctx, leafX + 1, sfY + sfH - 7, 11, 5, '#cfd4d9');
  }
  // Vertical white "2272" street number on center wooden stile + twin gleaming vertical silver handles!
  for (let ny = sfY + 3; ny <= sfY + 10; ny += 2) {
    px(ctx, dX + 15, ny, '#f5f2eb');
  }
  rect(ctx, dX + 13, sfY + 24, 1, 9, '#eef2f5');
  rect(ctx, dX + 16, sfY + 24, 1, 9, '#eef2f5');

  // --- 3. THE ICONIC GLOWING BRIGHT ORANGE VERTICAL "TOSS" LIGHTBOX CUBE (`front_01` & `street_01`!) ---
  const cubeX = ox + 48; // centered cleanly above double oak doors!
  const cubeY = oy + 6;
  const cubeW = 16;
  const cubeH = 22;
  // Projecting 3D cube bevel + crisp white frame bezel + vibrant Toss orange face!
  box(ctx, cubeX, cubeY, cubeW, cubeH, tossOrg, '#f7f5f0');
  rect(ctx, cubeX + cubeW - 3, cubeY + 1, 2, cubeH - 2, '#c43e16'); // 3D right cube face!
  rect(ctx, cubeX + 1, cubeY + cubeH, cubeW - 1, 2, '#b0b5ba');     // white cube underside!
  // Crisp vertical stacked white "T / O / S / S" noodle-curved lettering (`front_01.jpg`!)
  // 'T'
  rect(ctx, cubeX + 4, cubeY + 2, 5, 1, '#ffffff');
  rect(ctx, cubeX + 6, cubeY + 3, 1, 3, '#ffffff');
  // 'O'
  box(ctx, cubeX + 4, cubeY + 7, 5, 4, tossOrg, '#ffffff');
  // Wavy noodle 'S' + 'S'
  rect(ctx, cubeX + 5, cubeY + 12, 4, 1, '#ffffff');
  px(ctx, cubeX + 4, cubeY + 13, '#ffffff');
  rect(ctx, cubeX + 5, cubeY + 14, 3, 1, '#ffffff');
  px(ctx, cubeX + 8, cubeY + 15, '#ffffff');
  rect(ctx, cubeX + 4, cubeY + 16, 4, 1, '#ffffff');
  px(ctx, cubeX + 8, cubeY + 17, '#ffffff');
  rect(ctx, cubeX + 4, cubeY + 18, 4, 1, '#ffffff');
  // Tiny "NOODLE BAR" underline dots
  rect(ctx, cubeX + 3, cubeY + 20, 8, 1, '#ffe0d4');

  // --- 4. CHARMING REAL-LIFE NOODLE-SLURPING GIRL MURAL ON RIGHT WALL (`front_01` & `detail_01`!) ---
  const mX = ox + 76;
  const mY = oy + 44;
  box(ctx, mX, mY, 14, 17, '#e8e2d5', espDark);
  // Black hair bun + pale profile face facing left!
  pixelEllipse(ctx, mX + 9, mY + 4, 3.5, 2.8, '#232429');
  rect(ctx, mX + 5, mY + 4, 4, 4, '#f0d4b8');
  px(ctx, mX + 6, mY + 5, '#232429'); // eye
  // Bright golden-yellow noodle strand hanging down into white bowl!
  rect(ctx, mX + 5, mY + 7, 1, 6, '#f2c94c');
  // White noodle bowl held by hand!
  rect(ctx, mX + 3, mY + 12, 6, 3, '#ffffff');
  rect(ctx, mX + 4, mY + 12, 4, 1, '#f2c94c');
  rect(ctx, mX + 8, mY + 14, 4, 2, '#f0d4b8');

  // --- 5. NIGHT LIGHTING OVERLAY (`street_01.jpg`!) ---
  nctx.save();
  // Glowing tangerine-orange TOSS 3D lightbox cube casting warm orange halo!
  drawWarmGlow(nctx, cubeX + 8, cubeY + 11, 14, 15, '#ff7738', 0.55);
  nctx.globalAlpha = 0.96;
  box(nctx, cubeX, cubeY, cubeW, cubeH, tossOrgHi, '#ffffff');
  rect(nctx, cubeX + 4, cubeY + 2, 5, 1, '#ffffff');
  rect(nctx, cubeX + 6, cubeY + 3, 1, 3, '#ffffff');
  box(nctx, cubeX + 4, cubeY + 7, 5, 4, tossOrgHi, '#ffffff');
  rect(nctx, cubeX + 5, cubeY + 12, 4, 1, '#ffffff');
  rect(nctx, cubeX + 5, cubeY + 14, 3, 1, '#ffffff');
  rect(nctx, cubeX + 4, cubeY + 16, 4, 1, '#ffffff');
  rect(nctx, cubeX + 4, cubeY + 18, 4, 1, '#ffffff');
  // Mini orange left plaque glow
  nctx.globalAlpha = 0.85;
  rect(nctx, ox + 5, oy + 30, 7, 15, tossOrgHi);
  // Warm golden noodle-bar dining glow pouring out of the oak double glass doors!
  nctx.globalAlpha = 0.82;
  rect(nctx, lwX + 2, sfY + 19, 18, sfH - 24, PAL.winNightMid);
  rect(nctx, dX + 3, sfY + 5, 9, sfH - 13, PAL.winNightHi);
  rect(nctx, dX + 18, sfY + 5, 9, sfH - 13, PAL.winNightHi);
  nctx.globalAlpha = 0.48;
  rect(nctx, dX - 1, oy + fh - 3, dW + 2, 7, PAL.winNightHi);
  nctx.restore();

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 11. CHEZ PANISSE (`chez_panisse` — 1517 Shattuck Ave, North Shattuck Gourmet Ghetto!)
 *     Ref: transit-outer/chez-panisse/{front_01,side_01}
 *     Footprint: (8, 6, 8, 6) -> 128x96 px, doorTile (12, 12) -> ox + 64..80
 * ========================================================================== */

function bakeChezPanisse(b) {
  const g = makeBuildingCanvases(b, 40, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  const driftHi = '#b8b0a2';
  const driftMid = '#8f8678';
  const driftDark = '#5e574c';
  const driftOut = '#363029';
  const brickStepHi = '#cf6d4e';
  const brickStepMid = '#ab4c32';
  const brickStepDark = '#78301d';
  const gardenWall = '#a86b5c';

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 16, 0.28);

  // --- 1. Historic 2-Story Bay Area Redwood Craftsman Cottage (Chez Panisse Café upstairs!) ---
  // Steep warm cedar-shingle pitched roof with cozy attic dormer (`oy - 32 .. oy - 8`)
  drawShingleRoof(ctx, ox + 2, oy - 30, fw - 4, 24, {
    style: 'wood',
    hipInset: 10,
    rafterTails: true,
    rafterColor: PAL.woodDeep,
  });
  // Charming upstairs gable dormer window peeking out of the shingled roof
  box(ctx, ox + 50, oy - 24, 28, 15, PAL.redwoodMid, PAL.outWood);
  drawTiledRoof(ctx, ox + 47, oy - 31, 34, 8, 'wood', 6);
  drawWindow(ctx, nctx, ox + 55, oy - 21, 18, 10, {
    frame: PAL.woodHi,
    sill: PAL.woodDeep,
    warmColor: PAL.winNightGlow,
  });

  // Main warm vertical redwood-board Craftsman cottage facade (`oy - 6 .. oy + 52`)
  box(ctx, ox + 4, oy - 6, fw - 8, 58, PAL.redwoodMid, PAL.outWood);
  drawWoodWall(ctx, ox + 5, oy - 5, fw - 10, 56, 'vertical', 1501);
  // Warm candlelit Craftsman multi-pane dining room windows (downstairs & upstairs Café)
  for (const wx of [ox + 12, ox + 36, ox + 90]) {
    drawWindow(ctx, nctx, wx, oy + 4, 18, 18, {
      frame: PAL.woodDark,
      sill: PAL.woodHi,
      warmColor: PAL.winNightGlow,
    });
  }
  // Recessed candlelit wood front dining doorway at top of the red-brick staircase (`side_01.jpg`!)
  const topDoorX = ox + 58;
  box(ctx, topDoorX, oy + 20, 24, 28, '#2b1b12', PAL.outWood);
  rect(ctx, topDoorX + 2, oy + 22, 11, 24, '#472a19'); // warm Dutch-style oak door leaf
  rect(ctx, topDoorX + 14, oy + 22, 8, 22, '#5e3c24'); // warm candlelit sidelight glass
  px(ctx, topDoorX + 17, oy + 31, PAL.calGoldHi);       // glowing candle sconces inside!
  px(ctx, topDoorX + 19, oy + 35, PAL.fireMid);
  nctx.save();
  nctx.globalAlpha = 0.85;
  rect(nctx, topDoorX + 14, oy + 23, 8, 20, PAL.winNightGlow);
  drawWarmGlow(nctx, topDoorX + 17, oy + 32, 6, 8, PAL.winNightHi, 0.72);
  nctx.restore();

  // --- 2. Lush Courtyard Garden Floor, Terracotta Retaining Wall & Ornamental Fence (`front_01.jpg`!) ---
  const ydY = oy + 46;
  const ydH = fh - 48; // 48px
  // Sunlit terracotta-brick garden courtyard landing (`front_01.jpg`)
  box(ctx, ox + 2, ydY, fw - 4, ydH, '#b8684b', '#52291c');
  for (let py = ydY + 3; py < oy + fh - 4; py += 5) {
    rect(ctx, ox + 4, py, fw - 8, 1, '#8c4832');
  }

  // Left Rustic Redwood Courtyard Tree Trunk + Cozy Garden Bench (`front_01.jpg` far left!)
  box(ctx, ox + 3, oy + 14, 11, 76, '#695c50', '#383029');
  for (let by = oy + 18; by < oy + 86; by += 5) {
    rect(ctx, ox + 5, by, 7, 1, '#4d433a');
    px(ctx, ox + 6, by + 2, '#85786a');
  }
  drawIvyCluster(ctx, ox, oy + 2, 24, 20, 1511, false);
  // White Chippendale-style garden bench & terracotta clay herb pots (`front_01.jpg`!)
  box(ctx, ox + 17, oy + 52, 20, 12, '#dedad0', '#696259');
  rect(ctx, ox + 19, oy + 54, 16, 4, '#b8b2a6');
  // Iconic terracotta clay potted rosemary/olive plants flanking stairs!
  for (const [px0, py0] of [[ox + 41, oy + 62], [ox + 89, oy + 54]]) {
    box(ctx, px0, py0, 7, 6, '#c76846', '#6b2f1c');
    rect(ctx, px0 - 1, py0, 9, 2, '#de825f');
    pixelEllipse(ctx, px0 + 3, py0 - 3, 4.5, 3.5, PAL.oakDark);
    pixelEllipse(ctx, px0 + 3, py0 - 4, 3.5, 2.5, PAL.oakHi);
  }

  // --- 3. Iconic Cascading Terracotta-Red Brick Entry Staircase (`front_01` & `side_01`!) ---
  // Centered right on `doorTile x=12` -> `ox + 64..80` (center `ox + 72`!)
  const stX = ox + 52;
  const stW = 36; // spans ox + 52..88 (squarely over doorTile!)
  for (let s = 0; s < 8; s++) {
    const sy = oy + 52 + s * 5;
    rect(ctx, stX, sy, stW, 3, (s & 1) ? brickStepHi : brickStepMid);
    rect(ctx, stX, sy + 3, stW, 2, brickStepDark);
    // Individual brick tread joints
    for (let bx = stX + 4 + ((s & 1) * 3); bx < stX + stW - 2; bx += 7) {
      rect(ctx, bx, sy, 1, 3, '#612516');
    }
  }
  // Curved wrought-iron bronze handrails descending both sides of brick stairs (`front_01.jpg`!)
  drawPixelLine(ctx, stX + 1, oy + 54, stX - 2, oy + 87, '#59483b', 2);
  drawPixelLine(ctx, stX + stW - 2, oy + 54, stX + stW + 1, oy + 87, '#59483b', 2);

  // --- 4. Right Dusty-Terracotta Concrete Low Wall, Leaf-Medallion Picket Fence & Menu Box (`front_01`!) ---
  const wallR = ox + 90;
  const wallRW = 36;
  // Dusty terracotta concrete curb wall along bottom right (`front_01.jpg`)
  box(ctx, wallR, oy + 76, wallRW, 17, gardenWall, '#59332a');
  rect(ctx, wallR + 1, oy + 77, wallRW - 2, 2, '#c48372');
  // Ornamental vertical steel picket fence with pale oval leaf medallions (`front_01.jpg`!)
  rect(ctx, wallR, oy + 46, wallRW, 2, driftMid);
  rect(ctx, wallR, oy + 73, wallRW, 2, driftMid);
  for (let fx = wallR + 3; fx < wallR + wallRW - 2; fx += 5) {
    rect(ctx, fx, oy + 48, 1, 25, '#3b4540');
    // Pale-gray oval leaf medallion accents woven on fence pickets!
    rect(ctx, fx - 1, oy + 56, 3, 2, '#c4cac6');
    rect(ctx, fx - 1, oy + 65, 3, 2, '#c4cac6');
  }
  drawIvyCluster(ctx, wallR + 2, oy + 48, wallRW - 4, 24, 1521, false);
  // Iconic Bronze-Hooded Glass Daily Menu Display Box mounted on right fence (`front_01.jpg`!)
  const mbX = wallR + 18;
  const mbY = oy + 55;
  box(ctx, mbX, mbY, 13, 14, '#f5f2e8', '#4d3b2e');
  rect(ctx, mbX - 1, mbY - 2, 15, 3, '#6b5342'); // curved bronze hood
  rect(ctx, mbX + 2, mbY + 3, 9, 1, '#544a42');
  rect(ctx, mbX + 2, mbY + 6, 9, 1, '#7a6f66');
  rect(ctx, mbX + 2, mbY + 9, 7, 1, '#7a6f66');
  drawWarmGlow(nctx, mbX + 6, mbY + 7, 8, 8, PAL.winNightHi, 0.65);

  // Left matching low terracotta curb wall + garden picket gate (`ox+14..ox+48`)
  box(ctx, ox + 14, oy + 76, 36, 17, gardenWall, '#59332a');
  rect(ctx, ox + 15, oy + 77, 34, 2, '#c48372');
  for (let fx = ox + 17; fx < ox + 48; fx += 5) {
    rect(ctx, fx, oy + 48, 1, 28, '#3b4540');
  }
  drawIvyCluster(ctx, ox + 15, oy + 48, 32, 24, 1525, false);

  // --- 5. THE WORLD-FAMOUS WEATHERED DRIFTWOOD "CHEZ PANISSE" ARCHED PERGOLA GATEWAY (`front_01` & `side_01`!) ---
  const gateL = ox + 42;
  const gateR = ox + 94;
  const gateW = gateR - gateL; // 52px, centered at ox + 68 (over doorTile x=12 -> ox+72!)
  const gateCx = gateL + (gateW >> 1);
  // Tall weathered gray-timber pergola posts & overhead trellis beam spanning full width!
  box(ctx, gateL, oy + 28, 4, 65, driftMid, driftOut);
  rect(ctx, gateL + 1, oy + 29, 1, 63, driftHi);
  box(ctx, gateR - 4, oy + 28, 4, 65, driftMid, driftOut);
  rect(ctx, gateR - 3, oy + 29, 1, 63, driftHi);
  box(ctx, ox + 12, oy + 25, fw - 24, 5, driftMid, driftOut);
  rect(ctx, ox + 13, oy + 26, fw - 26, 1, driftHi);
  // Lush cascading wisteria & Japanese maple foliage draping over the pergola rafters (`side_01.jpg`!)
  drawIvyCluster(ctx, ox + 14, oy + 16, fw - 28, 12, 1531, false);

  // THE ICONIC CURVED ARCHED DRIFTWOOD "CHEZ PANISSE" SIGN BEAM (`front_01` & `side_01`!)
  for (let sx = gateL + 2; sx <= gateR - 2; sx++) {
    const norm = (sx - gateCx) / (gateW * 0.5);
    const lift = Math.round((1 - norm * norm) * 6);
    const ay = oy + 37 - lift;
    rect(ctx, sx, ay, 1, 9, driftMid);
    px(ctx, sx, ay, driftOut);
    px(ctx, sx, ay + 1, driftHi);
    px(ctx, sx, ay + 8, driftOut);
  }
  // Iconic vintage hooded copper gooseneck lamp centered right above the CHEZ PANISSE arch (`side_01.jpg`!)
  pixelEllipse(ctx, gateCx, oy + 27, 4, 3, '#4a3528');
  px(ctx, gateCx, oy + 29, PAL.winNightCore);
  // Soft translucent golden downlight washing the arch BEFORE drawing crisp night lettering!
  nctx.save();
  nctx.globalAlpha = 0.28;
  pixelEllipse(nctx, gateCx, oy + 35, 22, 9, PAL.winNightMid);
  nctx.globalAlpha = 0.90;
  px(nctx, gateCx, oy + 29, PAL.winNightCore);
  nctx.restore();
  // Crisp white-outlined warm bronze "CHEZ PANISSE" lettering curving gently along the wooden arch!
  const label = 'CHEZ PANISSE';
  let lx = gateCx - 24;
  for (let i = 0; i < label.length; i++) {
    const ch = label[i];
    const norm = ((lx + 1) - gateCx) / (gateW * 0.5);
    const lift = Math.round((1 - norm * norm) * 6);
    const cy = oy + 39 - lift;
    if (ch !== ' ') {
      drawPixelText(ctx, ch, lx, cy, '#ffffff', 1, '#5e3d28');
      drawPixelText(nctx, ch, lx, cy, '#fff7dc', 1, '#3b2416');
    }
    lx += 4;
  }

  // Cozy warm courtyard lantern glow & brick-step night spill!
  drawWarmGlow(nctx, ox + 46, oy + 48, 8, 8, PAL.winNightGlow, 0.65);
  nctx.save();
  nctx.globalAlpha = 0.36;
  rect(nctx, stX + 2, oy + 78, stW - 4, 15, PAL.winNightMid);
  nctx.restore();

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 12. CHA THAI TEA (`cha_thai_tea` — 1796 Shattuck Ave)
 *     Ref: transit-outer/cha-thai-tea/front_01.jpg
 *     Footprint: (30, 6, 6, 6) -> 96x96 px, doorTile (33, 12) -> ox + 48..64
 * ========================================================================== */

function bakeChaThaiTea(b) {
  const g = makeBuildingCanvases(b, 40, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  const coralHi = '#e8a28e';
  const coralMid = '#d48672';
  const coralDark = '#ad6655';
  const coralOut = '#5c3128';
  const creamStone = '#f0e9da';
  const creamShade = '#cfc5b2';
  const ironDark = '#1d2228';
  const oakMid = '#a86e3d';
  const oakHi = '#c98d57';
  const chaRed = '#9e2124';
  const bistroRed = '#d4353c';

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 16, 0.26);

  // --- 1. Historic Coral-Rose 2-Story North Shattuck Commercial Facade (`front_01.jpg`!) ---
  box(ctx, ox - 2, oy - 30, fw + 4, 7, coralDark, coralOut);
  rect(ctx, ox - 1, oy - 29, fw + 2, 2, coralHi);
  drawCornice(ctx, ox - 2, oy - 24, fw + 4, 4, {
    hi: '#f2e8d8',
    mid: creamStone,
    dark: creamShade,
    outline: coralOut,
    dentils: true,
  });

  // Main warm coral-salmon stucco upper & ground facade (`front_01.jpg`!)
  box(ctx, ox, oy - 20, fw, fh + 17, coralMid, coralOut);
  drawStuccoWall(ctx, ox + 1, oy - 19, fw - 2, 48, coralMid, coralHi, coralDark, 1601);

  // 2nd Story Cream-Framed Windows w/ Decorative Cream Medallions (`front_01.jpg`)
  for (const wx of [ox + 10, ox + 40, ox + 68]) {
    drawWindow(ctx, nctx, wx, oy - 14, 18, 18, {
      frame: creamStone,
      sill: creamShade,
      mullions: true,
      lit: wx !== ox + 40,
      warmColor: PAL.winNightMid,
    });
  }

  // Iconic Projecting Black Wrought-Iron Upper Fire Escape Balcony (`front_01.jpg`!)
  const feX = ox + 30;
  const feY = oy + 5;
  const feW = 42;
  drawEavesShadow(ctx, feX, feY + 10, feW, 4);
  rect(ctx, feX, feY, feW, 2, ironDark);
  rect(ctx, feX, feY + 9, feW, 2, ironDark);
  for (let rx = feX; rx <= feX + feW; rx += 3) {
    rect(ctx, rx, feY, 1, 10, ironDark);
  }
  // Angled fire-escape stair stringer rising upper left
  drawPixelLine(ctx, feX + 2, feY - 12, feX + 18, feY + 1, ironDark, 2);

  // --- 2. Ground-Floor Cream Classical Pilasters & Tall Black-Framed Storefront (`front_01.jpg`!) ---
  const sfY = oy + 26;
  const sfH = fh - 29; // 67px (oy+26..oy+93)
  // Cream-ivory fluted stucco framing pilasters w/ vintage corbel capitals (`front_01.jpg`!)
  for (const px0 of [ox + 1, ox + 72, ox + fw - 7]) {
    box(ctx, px0, sfY, 6, sfH, creamStone, '#8c8070');
    rect(ctx, px0 + 1, sfY + 1, 2, sfH - 2, '#faf6ec');
    rect(ctx, px0 - 1, sfY, 8, 4, creamStone);
    rect(ctx, px0, sfY + 2, 6, 1, coralDark);
  }
  // Cream transom lintel across storefront top
  rect(ctx, ox + 1, sfY - 3, fw - 2, 3, creamStone);
  rect(ctx, ox + 1, sfY, fw - 2, 1, '#8c8070');

  // LEFT LARGE BLACK-FRAMED WINDOW BAY (`ox + 7..45`) atop White/Black/Gold Mosaic Tile Bulkhead!
  const lwX = ox + 7;
  const lwW = 38;
  box(ctx, lwX, sfY + 1, lwW, sfH - 16, '#2e3f52', ironDark);
  rect(ctx, lwX + 2, sfY + 3, lwW - 4, 24, '#547da6'); // crisp blue sky reflection!
  rect(ctx, lwX + 2, sfY + 27, lwW - 4, sfH - 44, '#6e5840'); // warm minimalist interior
  // Black window divider mullions
  rect(ctx, lwX + 19, sfY + 1, 2, sfH - 16, ironDark);
  rect(ctx, lwX + 2, sfY + 16, lwW - 4, 2, ironDark);
  // Warm interior wall sconce orb (`front_01.jpg`!)
  pixelEllipse(ctx, lwX + 31, sfY + 28, 2, 2, PAL.winNightCore);

  // SIGNATURE WHITE SQUARE CERAMIC TILE BULKHEAD w/ BLACK & GOLD CHECKER STRIPE (`front_01.jpg`!)
  const tileY = oy + fh - 17;
  box(ctx, lwX, tileY, lwW, 14, '#f0f2f0', '#595d61');
  for (let ty = tileY + 1; ty < tileY + 13; ty += 3) {
    rect(ctx, lwX + 1, ty + 2, lwW - 2, 1, '#c4c9c8');
  }
  for (let tx = lwX + 3; tx < lwX + lwW - 2; tx += 4) {
    rect(ctx, tx, tileY + 1, 1, 12, '#c4c9c8');
  }
  // Black & warm-gold decorative accent tile border near top & bottom (`front_01.jpg`!)
  for (let tx = lwX + 1; tx < lwX + lwW - 2; tx += 4) {
    rect(ctx, tx, tileY + 2, 3, 2, (tx % 8 === 1) ? '#23262b' : '#b8944f');
  }
  rect(ctx, lwX + 1, tileY + 11, lwW - 2, 2, '#23262b');

  // CENTER-RIGHT WARM NATURAL-OAK GLASS ENTRANCE DOOR (`ox + 46..71`, centered dead-on `doorTile x=33` -> ox+56!)
  const dX = ox + 46;
  const dW = 26; // spans ox + 46..72 (doorTile x=33 is ox + 48..64!)
  // Black-framed upper multi-pane transom glass (`front_01.jpg`!)
  box(ctx, dX, sfY + 1, dW, 20, '#3d5873', ironDark);
  rect(ctx, dX + 12, sfY + 1, 2, 20, ironDark);
  rect(ctx, dX + 2, sfY + 10, dW - 4, 2, ironDark);
  // Tall Warm Natural-Oak Framed Glass Door (`front_01.jpg`!)
  const doorY = sfY + 21;
  const doorH = sfH - 22;
  box(ctx, dX, doorY, dW, doorH, '#362d24', ironDark);
  // Interior diagonal cedar-wood tea counter & warm golden studio inside (`front_01.jpg`!)
  rect(ctx, dX + 12, doorY + 2, 12, doorH - 4, '#b89b72');
  rect(ctx, dX + 13, doorY + 22, 11, 14, '#8c6239'); // chevron wood counter!
  // Propped-open warm oak door leaf on left half of opening
  box(ctx, dX + 2, doorY + 1, 11, doorH - 2, oakMid, '#593618');
  rect(ctx, dX + 3, doorY + 2, 9, 1, oakHi);
  rect(ctx, dX + 4, doorY + 4, 7, doorH - 9, '#69849c');
  // Tiny white "OPEN" sticker + vertical "1796" address strip on left black jamb!
  rect(ctx, dX + 5, doorY + 13, 5, 2, '#ffffff');
  rect(ctx, dX - 2, doorY + 1, 2, 8, '#1a1d21');
  for (let ay = doorY + 2; ay <= doorY + 7; ay += 2) px(ctx, dX - 1, ay, '#ffffff');
  // Cozy brown welcome doormat
  rect(ctx, dX + 6, oy + fh - 5, 14, 3, '#9c7853');

  // Far-Right Neighbor Window Sliver (`ox + 78..89`)
  box(ctx, ox + 78, sfY + 1, 11, sfH - 4, '#364d63', ironDark);
  rect(ctx, ox + 80, sfY + 4, 7, 14, '#5a82a8');

  // --- 3. THE ICONIC ROUND WOOD-RIMMED "cha / Thai Tea" HANGING BLADE SIGN (`front_01.jpg`!) ---
  const scX = ox + 45;
  const scY = oy + 22;
  // Heavy black iron mounting bracket
  rect(ctx, scX + 8, scY - 2, 7, 5, ironDark);
  // Circular warm-wood rim + crisp cream face (`r=10px`!)
  pixelEllipse(ctx, scX + 1, scY + 1, 10.5, 10.5, 'rgba(30, 22, 20, 0.35)');
  pixelEllipse(ctx, scX, scY, 10, 10, '#6e4726');
  pixelEllipse(ctx, scX, scY, 9, 9, '#a67546');
  pixelEllipse(ctx, scX, scY, 8, 8, '#f5f2eb');
  // Bold rich burgundy-crimson "CHA" + tiny "THAI TEA" dots!
  drawCenteredPixelText(ctx, 'CHA', scX - 7, scY - 4, 15, chaRed, 1, '#ebd6d0');
  for (let dx = scX - 5; dx <= scX + 5; dx += 2) {
    px(ctx, dx, scY + 3, '#4a2021');
  }

  // --- 4. ICONIC BRIGHT RED PARISIAN METAL BISTRO TABLE & FOLDING CHAIRS (`front_01.jpg`!) ---
  const btX = ox + 24;
  const btY = oy + fh - 11;
  drawGroundShadow(ctx, btX - 11, btY + 8, 22, 5, 0.28);
  // Left & Right bright red folding bistro chairs
  rect(ctx, btX - 10, btY + 1, 4, 8, bistroRed);
  rect(ctx, btX - 10, btY + 1, 1, 9, '#8c1d22');
  rect(ctx, btX + 7, btY + 1, 4, 8, bistroRed);
  rect(ctx, btX + 10, btY + 1, 1, 9, '#8c1d22');
  // Round bright red Parisian bistro tabletop!
  rect(ctx, btX, btY + 3, 2, 7, '#8c1d22');
  pixelEllipse(ctx, btX + 1, btY + 2, 7, 3.2, '#8c1d22');
  pixelEllipse(ctx, btX + 1, btY + 1.5, 6, 2.5, bistroRed);
  rect(ctx, btX - 2, btY + 1, 4, 1, '#f0696e');

  // --- 5. NIGHT LIGHTING OVERLAY ---
  nctx.save();
  // Illuminated round wood-rimmed CHA blade sign!
  drawWarmGlow(nctx, scX, scY, 12, 12, '#fff0cc', 0.55);
  nctx.globalAlpha = 0.94;
  pixelEllipse(nctx, scX, scY, 8, 8, '#fffaf0');
  drawCenteredPixelText(nctx, 'CHA', scX - 7, scY - 4, 15, '#b82529', 1);
  // Warm golden Thai tea shop glow through tall window & open oak doorway!
  nctx.globalAlpha = 0.80;
  rect(nctx, lwX + 2, sfY + 18, lwW - 4, sfH - 35, PAL.winNightMid);
  rect(nctx, lwX + 4, sfY + 22, lwW - 8, sfH - 42, PAL.winNightHi);
  rect(nctx, dX + 11, doorY + 2, 13, doorH - 4, PAL.winNightHi);
  rect(nctx, dX + 4, doorY + 5, 7, doorH - 11, PAL.winNightMid);
  drawWarmGlow(nctx, lwX + 31, sfY + 28, 4, 4, PAL.winNightCore, 0.92);
  nctx.globalAlpha = 0.45;
  rect(nctx, dX, oy + fh - 4, dW, 8, PAL.winNightHi);
  nctx.restore();

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 13. CHEESE BOARD COLLECTIVE (`cheese_board_bakery` — 1504/1512 Shattuck Ave)
 *     Ref: transit-outer/cheese-board/{front_01,side_01,street_01}
 *     Footprint: (22, 6, 7, 6) -> 112x96 px, doorTile (25, 12) -> ox + 48..64
 * ========================================================================== */

function bakeCheeseBoardBakery(b) {
  const g = makeBuildingCanvases(b, 38, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1);

  const plasterHi = '#f2ede1';
  const plasterMid = '#e0d9c8';
  const plasterDark = '#b8b09e';
  const sageAwnHi = '#96a194';
  const sageAwnMid = '#788276';
  const sageAwnDark = '#545c52';
  const redwoodHi = '#db763d';
  const redwoodMid = '#b85525';
  const redwoodDark = '#783214';

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 16, 0.26);

  // --- 1. Historic North Shattuck 2-Story Cream-Clapboard & Plaster Facade (`street_01.jpg`) ---
  drawTiledRoof(ctx, ox - 2, oy - 28, fw + 4, 13, 'slate', 5);
  box(ctx, ox, oy - 15, fw, fh + 12, plasterMid, PAL.outStone);
  drawStuccoWall(ctx, ox + 1, oy - 14, fw - 2, 26, plasterMid, plasterHi, plasterDark, 1701);
  // Subtle horizontal pale-sage clapboard siding panel center upper (`street_01.jpg`!)
  rect(ctx, ox + 18, oy - 13, fw - 36, 22, '#cfd6c9');
  for (let cy = oy - 11; cy < oy + 8; cy += 3) {
    rect(ctx, ox + 18, cy, fw - 36, 1, '#aeb8a8');
  }
  // Upper North Shattuck bakery loft windows
  for (const wx of [ox + 12, ox + 44, ox + 78]) {
    drawWindow(ctx, nctx, wx, oy - 10, 20, 14, {
      frame: plasterHi,
      sill: plasterDark,
      mullions: true,
      lit: true,
      warmColor: PAL.winNightMid,
    });
  }

  // --- 2. Signature Sloping Sage-Gray Canvas & Corrugated Awning Canopy (`side_01` & `street_01`!) ---
  const awY = oy + 11;
  box(ctx, ox - 2, awY, fw + 4, 13, sageAwnMid, '#3b423a');
  rect(ctx, ox - 1, awY + 1, fw + 2, 2, sageAwnHi);
  // Subtle architectural ribs + corrugated awning underside (`side_01.jpg`!)
  for (let rx = ox + 4; rx < ox + fw - 2; rx += 6) {
    rect(ctx, rx, awY + 3, 1, 8, sageAwnDark);
  }
  rect(ctx, ox - 1, awY + 11, fw + 2, 2, sageAwnDark);
  // Crisp vintage "CHEESE BOARD" lettering across awning valance (`front_01` & `street_01`!)
  drawCenteredPixelText(ctx, 'CHEESE BOARD', ox + 4, awY + 4, fw - 8, '#f7f4eb', 1, '#3b423a');
  drawCenteredPixelText(nctx, 'CHEESE BOARD', ox + 4, awY + 4, fw - 8, '#fff7db', 1);
  drawEavesShadow(ctx, ox, awY + 13, fw, 3);

  // --- 3. Iconic Hanging Carved Rustic Wooden Cheese-Paddle Sign (`side_01.jpg`!) ---
  const pdX = ox + 80;
  const pdY = awY + 11;
  px(ctx, pdX + 3, pdY - 1, '#2b2d30');
  px(ctx, pdX + 18, pdY - 1, '#2b2d30');
  box(ctx, pdX, pdY, 22, 11, '#5e432d', '#2b1d12');
  // Carved warm-tan wooden cheese-board paddle silhouette inside sign (`side_01.jpg`!)
  rect(ctx, pdX + 3, pdY + 3, 10, 5, '#c79e69');
  rect(ctx, pdX + 13, pdY + 5, 6, 2, '#c79e69');
  rect(ctx, pdX + 4, pdY + 4, 8, 3, '#8f653c');

  // --- 4. Warm Redwood-Orange Framed Fold-Open Bifold Windows & Transoms (`front_01` & `street_01`!) ---
  const sfY = oy + 26;
  const sfBot = oy + 76;
  const sfH = sfBot - sfY; // 50px
  // Plaster piers framing the warm bakery bays
  rect(ctx, ox + 1, sfY, fw - 2, sfH, plasterMid);

  // Left Wide Open-Air Bakery/Pizza Bifold Window (`ox + 6..42`)
  box(ctx, ox + 6, sfY, 36, 12, redwoodMid, redwoodDark); // upper burnt-orange transom!
  rect(ctx, ox + 8, sfY + 2, 32, 8, '#4a3d2d');
  for (const mx of [ox + 18, ox + 29]) rect(ctx, mx, sfY + 2, 2, 8, redwoodHi);
  // Warm Tiffany stained-glass yellow pendant lamp hanging inside (`street_01.jpg`!)
  rect(ctx, ox + 24, sfY + 2, 1, 3, '#2b241d');
  pixelEllipse(ctx, ox + 24, sfY + 7, 3, 2, '#f5d969');
  // Main fold-open window bay (`ox + 6..42, sfY+12..sfBot-4`)
  box(ctx, ox + 6, sfY + 12, 36, sfH - 15, redwoodMid, redwoodDark);
  rect(ctx, ox + 8, sfY + 14, 32, sfH - 19, '#5e3d28');
  // Daily pizza chalkboard menu & warm brick sourdough oven wall inside (`front_01.jpg`!)
  box(ctx, ox + 11, sfY + 17, 12, 10, '#262b30', PAL.woodHi);
  rect(ctx, ox + 13, sfY + 19, 8, 1, '#9de072'); // green daily veg pizza special!
  rect(ctx, ox + 13, sfY + 22, 6, 1, '#fff5d6');
  rect(ctx, ox + 26, sfY + 24, 12, 8, '#9e3b2e'); // warm red interior accent wall (`street_01`)!
  // Black outdoor wall heater mounted beneath transom (`street_01.jpg`!)
  box(ctx, ox + 15, sfY + 11, 12, 3, '#2c3138', '#15181c');

  // Center Wide Open Redwood-Framed Double Entrance (`ox + 46..66`, centered dead-on `doorTile x=25` -> ox+56!)
  const dX = ox + 46;
  const dW = 20;
  box(ctx, dX, sfY, dW, 12, redwoodMid, redwoodDark);
  rect(ctx, dX + 2, sfY + 2, dW - 4, 8, '#594128');
  rect(ctx, dX + 9, sfY + 2, 2, 8, redwoodHi);
  box(ctx, dX, sfY + 12, dW, sfH - 12, redwoodMid, redwoodDark);
  rect(ctx, dX + 2, sfY + 14, dW - 4, sfH - 15, '#7a5230'); // warm inviting open sourdough bakery!
  // Fresh golden sourdough loaves & daily pizza counter visible inside!
  rect(ctx, dX + 4, sfY + 34, 12, 4, PAL.woodHi);
  pixelEllipse(ctx, dX + 7, sfY + 33, 2.5, 1.5, '#e8b35a');
  pixelEllipse(ctx, dX + 13, sfY + 33, 2.5, 1.5, '#d99c42');

  // Right Cozy Bakery Display Window & Vintage Dark-Green Neighbor Door (`ox + 70..104`)
  box(ctx, ox + 70, sfY + 2, 24, sfH - 6, redwoodMid, redwoodDark);
  rect(ctx, ox + 72, sfY + 4, 20, sfH - 10, '#69492e');
  rect(ctx, ox + 72, sfY + 14, 20, 2, redwoodHi);
  // Cheese wheels & artisanal baguettes in window!
  pixelEllipse(ctx, ox + 78, sfY + 32, 4, 2.5, '#f2d06b');
  pixelEllipse(ctx, ox + 87, sfY + 32, 3.5, 2, '#e6b84c');
  // Iconic dark forest-green paneled side door (`street_01.jpg` far right!)
  box(ctx, ox + 97, sfY + 14, 11, sfH - 14, '#244032', '#14261d');
  px(ctx, ox + 99, sfY + 34, PAL.calGoldHi);

  // --- 5. Beloved Sidewalk Jazz & Sourdough Bistro Patio + Fairy-Lit Shattuck Tree (`front_01` & `street_01`!) ---
  const patY = oy + 76;
  rect(ctx, ox, patY, fw, fh - 78, '#b8b5ad');
  // Left & Right slatted wood-and-steel sidewalk café tables w/ sourdough pizza box!
  for (const tx of [ox + 22, ox + 84]) {
    drawGroundShadow(ctx, tx - 9, patY + 9, 18, 5, 0.24);
    // Slatted wood chairs (`front_01.jpg`!)
    box(ctx, tx - 9, patY + 3, 5, 6, PAL.woodLight, '#545b63');
    box(ctx, tx + 5, patY + 3, 5, 6, PAL.woodLight, '#545b63');
    // Round silver-gray café table + golden pizza box!
    pixelEllipse(ctx, tx, patY + 4, 6, 3, '#545b63');
    pixelEllipse(ctx, tx, patY + 3.5, 5, 2.2, '#b8bfc7');
    rect(ctx, tx - 2, patY + 2, 4, 2, '#f2d999'); // iconic Cheese Board pizza box!
  }
  // Tiny brass acoustic guitar / jazz stand on right sidewalk!
  rect(ctx, ox + 71, patY - 1, 2, 8, PAL.woodMid);
  pixelEllipse(ctx, ox + 72, patY + 6, 2.5, 3, '#d98f45');

  // ICONIC FAIRY-LIGHT-WRAPPED NORTH SHATTUCK STREET TREE TRUNK on far right (`front_01.jpg`!)
  const trX = ox + fw - 7;
  box(ctx, trX, oy + 24, 6, 66, '#5c493a', '#332820');
  drawIvyCluster(ctx, trX - 5, oy + 12, 16, 16, 1731, false);
  // Twinkling golden fairy lights spiraled up the tree trunk (`front_01.jpg`!)
  for (let fy = oy + 28; fy < oy + 84; fy += 5) {
    const fx = trX + 1 + ((fy / 5) % 3);
    px(ctx, fx, fy, PAL.winNightCore);
    drawWarmGlow(nctx, fx, fy, 2.5, 2.5, PAL.winNightHi, 0.85);
  }

  // --- 6. NIGHT LIGHTING OVERLAY (`front_01.jpg` warm golden pizza & jazz glow!) ---
  nctx.save();
  nctx.globalAlpha = 0.82;
  rect(nctx, ox + 8, sfY + 14, 32, sfH - 19, PAL.winNightMid);
  rect(nctx, ox + 10, sfY + 18, 28, sfH - 25, PAL.winNightHi);
  rect(nctx, dX + 2, sfY + 14, dW - 4, sfH - 15, PAL.winNightHi);
  rect(nctx, ox + 72, sfY + 16, 20, sfH - 22, PAL.winNightMid);
  drawWarmGlow(nctx, ox + 24, sfY + 7, 5, 4, PAL.winNightCore, 0.92);
  // Warm golden sidewalk spill onto jazz patio
  nctx.globalAlpha = 0.46;
  rect(nctx, ox + 10, patY, fw - 24, 12, PAL.winNightHi);
  nctx.restore();

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 14. BERKELEY BOWL ORIGINAL (`berkeley_bowl_market` — 2020 Oregon St)
 *     Ref: transit-outer/berkeley-bowl/{front_01,side_01,side_02}
 *     Footprint: (7, 102, 10, 7) -> 160x112 px, doorTile (12, 109) -> ox + 80..96
 * ========================================================================== */

function bakeBerkeleyBowlMarket(b) {
  const g = makeBuildingCanvases(b, 38, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  const blockHi = '#d6ccb8';
  const blockMid = '#bfb4a0';
  const blockBand = '#948977';
  const blockOut = '#47423a';
  const bronzeDark = '#2d2c2a';
  const bronzeMid = '#4a4844';

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 18, 0.26);

  // --- 1. Horizontal-Banded Sand-Taupe Split-Face Masonry Supermarket Mass (`front_01.jpg`!) ---
  // Sloped light-gray market roof peeking behind charcoal metal fascia cap
  box(ctx, ox + 4, oy - 20, fw - 8, 10, '#aeb2b5', blockOut);
  rect(ctx, ox + 6, oy - 19, fw - 12, 2, '#cfd4d8');
  // Main charcoal roof edge fascia trim
  box(ctx, ox - 1, oy - 12, fw + 2, 5, bronzeMid, bronzeDark);
  rect(ctx, ox, oy - 11, fw, 1, '#73706a');

  // Main wide horizontal-striped concrete block supermarket facade (`oy - 7 .. oy + 78`)
  const wallY = oy - 7;
  const wallH = 85;
  box(ctx, ox, wallY, fw, wallH, blockMid, blockOut);
  for (let row = 1; row < wallH - 1; row++) {
    const isDarkBand = (row % 11 === 4 || row % 11 === 5);
    const col = isDarkBand ? blockBand : (row % 11 === 6 ? blockHi : blockMid);
    rect(ctx, ox + 1, wallY + row, fw - 2, 1, col);
    // Crisp concrete masonry block vertical seams
    if (row % 4 === 0) {
      const shift = ((row / 4) & 1) * 5;
      for (let colX = ox + 4 + shift; colX < ox + fw - 2; colX += 10) {
        rect(ctx, colX, wallY + row, 1, 3, 'rgba(85, 78, 68, 0.35)');
      }
    }
  }

  // --- 2. ICONIC "BERKELEY BOWL" RAISED CHARCOAL SIGN + 4 GOOSENECK BARN LAMPS (`front_01.jpg`!) ---
  const signY = oy + 12;
  // Crisp raised dark-bronze channel lettering spanning the masonry facade!
  drawCenteredPixelText(ctx, 'BERKELEY BOWL', ox + 10, signY, 104, '#242321', 1, '#ded5c4');
  // Subtle "MARKETPLACE" fine secondary bar underneath
  drawCenteredPixelText(ctx, 'MARKETPLACE', ox + 10, signY + 7, 104, '#47433d', 1, '#d6ccb8');
  // 4 Authentic Matte-Black Curved Gooseneck Barn Lamps mounted above the sign (`front_01.jpg`!)
  for (const lx of [ox + 26, ox + 48, ox + 70, ox + 92]) {
    rect(ctx, lx, signY - 10, 2, 6, '#1f2124');
    rect(ctx, lx - 2, signY - 5, 6, 3, '#2d3036');
    rect(ctx, lx - 1, signY - 2, 4, 1, PAL.winNightCore);
    // Soft translucent golden barn-lamp wash illuminating the stone sign band at night!
    nctx.save();
    nctx.globalAlpha = 0.24;
    pixelEllipse(nctx, lx + 1, signY + 4, 14, 9, PAL.winNightHi);
    nctx.globalAlpha = 0.92;
    rect(nctx, lx - 1, signY - 2, 4, 2, PAL.winNightCore);
    nctx.restore();
  }
  nctx.save();
  nctx.globalAlpha = 0.96;
  drawCenteredPixelText(nctx, 'BERKELEY BOWL', ox + 10, signY, 104, '#fff7dc', 1, '#241e18');
  nctx.globalAlpha = 0.72;
  drawCenteredPixelText(nctx, 'MARKETPLACE', ox + 10, signY + 7, 104, '#ffe6a3', 1);
  nctx.restore();

  // --- 3. Left Glazed Market Window & Wide Automatic Sliding Glass Entrance (`doorTile x=12` -> ox+88!) ---
  // Far-left tall dark-bronze produce window (`front_01.jpg` left!)
  box(ctx, ox + 5, oy + 28, 22, 46, '#394854', bronzeDark);
  rect(ctx, ox + 7, oy + 30, 18, 42, '#5e788a');
  rect(ctx, ox + 7, oy + 52, 18, 20, '#786240'); // bright grocery aisle glow inside
  rect(ctx, ox + 15, oy + 29, 2, 44, bronzeDark);
  rect(ctx, ox + 6, oy + 48, 20, 2, bronzeDark);

  // Wide Glazed Supermarket Automatic Sliding Doors (`ox + 68..108`, centered dead-on `doorTile x=12` -> ox+88!)
  const dX = ox + 68;
  const dW = 40;
  box(ctx, dX, oy + 34, dW, 44, '#333b42', bronzeDark);
  // Upper clerestory glass + wide bright organic supermarket interior aisles!
  rect(ctx, dX + 2, oy + 36, dW - 4, 10, '#5a788f');
  rect(ctx, dX + 2, oy + 48, dW - 4, 29, '#8c7550');
  // Vibrant colorful grocery produce displays visible right through the glass sliding doors!
  rect(ctx, dX + 5, oy + 62, 10, 8, PAL.oakMid);
  rect(ctx, dX + 17, oy + 62, 8, 8, '#f0a630');
  rect(ctx, dX + 27, oy + 62, 9, 8, '#d94538');
  // Sliding glass door frames
  rect(ctx, dX + 12, oy + 48, 2, 29, bronzeDark);
  rect(ctx, dX + 26, oy + 48, 2, 29, bronzeDark);
  rect(ctx, dX + 19, oy + 48, 2, 29, '#cfd6de'); // central sliding glass seam!

  // Right Glazed Entry Wing (`ox + 114..154`) behind the giant conical canopy (`front_01.jpg` right!)
  box(ctx, ox + 114, oy + 22, 40, 56, '#333b42', bronzeDark);
  rect(ctx, ox + 116, oy + 24, 36, 52, '#5a7080');
  rect(ctx, ox + 116, oy + 46, 36, 30, '#786548');
  rect(ctx, ox + 133, oy + 23, 2, 54, bronzeDark);
  rect(ctx, ox + 115, oy + 44, 38, 2, bronzeDark);

  // Night bright welcoming grocery store glow!
  nctx.save();
  nctx.globalAlpha = 0.84;
  rect(nctx, ox + 7, oy + 48, 18, 24, PAL.winNightMid);
  rect(nctx, dX + 3, oy + 48, dW - 6, 28, PAL.winNightHi);
  rect(nctx, dX + 13, oy + 50, 14, 24, PAL.winNightCore);
  rect(nctx, ox + 116, oy + 45, 36, 30, PAL.winNightMid);
  nctx.globalAlpha = 0.45;
  rect(nctx, dX - 2, oy + 78, dW + 4, 16, PAL.winNightHi);
  nctx.restore();

  // --- 4. Market Apron Plaza, Colorful Organic Produce Crates & Green Shopping Carts! ---
  const apY = oy + 78;
  box(ctx, ox, apY, fw, fh - 80, '#b5b2aa', blockOut);
  for (let px0 = ox + 12; px0 < ox + fw - 8; px0 += 16) {
    rect(ctx, px0, apY + 1, 1, fh - 82, '#99968e');
  }
  // Overflowing Wooden Organic Produce Crates on left apron (`ox + 10..62`)!
  const crates = [
    { x: ox + 10, fruitA: '#e63e2e', fruitB: '#ff704d' }, // heirloom tomatoes
    { x: ox + 25, fruitA: '#f5ce33', fruitB: '#ffe878' }, // Meyer lemons
    { x: ox + 40, fruitA: '#55a638', fruitB: '#8ad457' }, // organic kale & avocados
    { x: ox + 54, fruitA: '#8b46b5', fruitB: '#b97be0' }, // purple eggplants & figs
  ];
  for (const cr of crates) {
    drawGroundShadow(ctx, cr.x - 1, apY + 16, 13, 4, 0.25);
    box(ctx, cr.x, apY + 6, 12, 11, PAL.woodMid, PAL.outWood);
    rect(ctx, cr.x + 1, apY + 10, 10, 1, PAL.woodDark);
    rect(ctx, cr.x + 1, apY + 13, 10, 1, PAL.woodDark);
    // Colorful organic produce piled generously on top!
    rect(ctx, cr.x + 1, apY + 3, 10, 5, cr.fruitA);
    px(ctx, cr.x + 3, apY + 3, cr.fruitB);
    px(ctx, cr.x + 6, apY + 2, cr.fruitB);
    px(ctx, cr.x + 8, apY + 4, cr.fruitB);
  }
  // Signature Forest-Green Berkeley Bowl Shopping Carts lined up right of entrance (`front_01.jpg`!)
  for (let cx0 = ox + 114; cx0 <= ox + 130; cx0 += 5) {
    box(ctx, cx0, apY + 8, 7, 9, '#2e7d47', '#1a4a2a');
    rect(ctx, cx0 + 1, apY + 9, 5, 2, '#53ad6f');
  }
  // Lush California landscaping bush by right plaza curb (`front_01` & `side_02`!)
  drawIvyCluster(ctx, ox + 138, apY + 6, 20, 16, 1809, true);

  // --- 5. THE ICONIC GIANT WHITE CONICAL UMBRELLA TENSION CANOPY (`side_02.jpg` & `front_01` right!) ---
  const umbCx = ox + 131;
  const umbTopY = oy + 42;
  // Thick cylindrical warm-redwood slatted central support column (`side_02.jpg`!)
  box(ctx, umbCx - 4, umbTopY + 14, 9, 38, '#6e452b', '#382012');
  rect(ctx, umbCx - 2, umbTopY + 15, 2, 36, '#8f5d3d');
  rect(ctx, umbCx + 2, umbTopY + 15, 1, 36, '#4d2e1b');
  // Dramatic inverted-cone sculptural white tension fabric canopy (`side_02.jpg`!)
  for (let row = 0; row < 16; row++) {
    const t = row / 15; // 0 = wide top rim, 1 = narrow stem base
    const hw = Math.round(28 * (1 - t * 0.85));
    const col = row === 0 ? '#9ea3a8' : row <= 2 ? '#ffffff' : row < 9 ? '#e8ebe6' : '#cfd4cf';
    rect(ctx, umbCx - hw, umbTopY + row, hw * 2, 1, col);
    px(ctx, umbCx - hw, umbTopY + row, '#696e73');
    px(ctx, umbCx + hw - 1, umbTopY + row, '#696e73');
  }
  // Radiating silver steel tension ribs inside the conical canopy (`side_02.jpg`!)
  drawPixelLine(ctx, umbCx, umbTopY + 15, umbCx - 22, umbTopY + 2, '#9fa5ad', 1);
  drawPixelLine(ctx, umbCx, umbTopY + 15, umbCx - 9, umbTopY + 2, '#9fa5ad', 1);
  drawPixelLine(ctx, umbCx, umbTopY + 15, umbCx + 9, umbTopY + 2, '#9fa5ad', 1);
  drawPixelLine(ctx, umbCx, umbTopY + 15, umbCx + 22, umbTopY + 2, '#9fa5ad', 1);
  // Soft warm uplighting glowing inside the sculptural white umbrella canopy at night!
  drawWarmGlow(nctx, umbCx, umbTopY + 9, 24, 9, '#fff7dc', 0.45);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 15. BAMPFA (`bampfa` — Berkeley Art Museum & Pacific Film Archive, Oxford & Center St)
 *     Ref: Diller Scofidio + Renfro curved brushed stainless-steel cipher over 1939 sawtooth plant
 *     Footprint: (29, 55, 8, 6) -> 128x96 px, doorTile (33, 61) -> ox + 64..80
 * ========================================================================== */

function bakeBampfa(b) {
  const g = makeBuildingCanvases(b, 44, 12, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  const steelHi = '#ecf1f5';
  const steelLight = '#d0d8e0';
  const steelMid = '#aeb8c2';
  const steelDark = '#828d99';
  const steelOut = '#38414d';
  const concLight = '#d8d2c6';
  const concMid = '#bfb8aa';
  const concOut = '#4a453e';

  drawGroundShadow(ctx, ox - 6, oy + fh - 10, fw + 14, 18, 0.28);

  // --- 1. Historic 1939 Art Deco Printing Plant Base w/ Signature Sawtooth Roof Monitors ---
  // Rhythmic north-facing sawtooth skylight roof peaks along back roofline (`oy - 38 .. oy - 20`)!
  for (let s = 0; s < 4; s++) {
    const sx = ox + 6 + s * 28;
    for (let row = 0; row < 15; row++) {
      const rw = Math.max(2, Math.round(row * 1.8));
      rect(ctx, sx, oy - 36 + row, Math.min(27, rw), 1, row < 4 ? '#c4d8e6' : concLight);
      px(ctx, sx, oy - 36 + row, '#5e7e99'); // glazed north-facing skylight vertical face!
      px(ctx, sx + 1, oy - 36 + row, '#9cc4de');
      px(ctx, sx + Math.min(27, rw), oy - 36 + row, concOut);
    }
  }
  // Historic pale-concrete Streamline Moderne orthogonal upper wall behind steel cipher
  box(ctx, ox + 2, oy - 22, fw - 12, 60, concMid, concOut);
  drawConcreteWall(ctx, ox + 3, oy - 21, fw - 14, 58, {
    hi: '#ebe5d8',
    light: concLight,
    mid: concMid,
    dark: '#9c9588',
    panelH: 10,
    panelW: 16,
    seed: 1901,
  });

  // --- 2. Double-Height Transparent Glazed Museum Lobby & Birch-Wood Gallery Steps (`oy + 36 .. oy + 90`) ---
  const lobY = oy + 32;
  const lobH = fh - 35; // 61px
  box(ctx, ox + 42, lobY, fw - 44, lobH, '#2c3742', steelOut);
  // Floor-to-ceiling clear architectural curtain glass revealing warm birch-wood museum atrium!
  rect(ctx, ox + 44, lobY + 2, fw - 48, lobH - 4, '#5a7891');
  rect(ctx, ox + 44, lobY + 18, fw - 48, lobH - 20, '#d9b884'); // iconic pale birch-wood gallery walls!
  // Warm birch-wood stepped amphitheater gallery stair inside lobby!
  for (let st = 0; st < 5; st++) {
    rect(ctx, ox + 86 + st * 4, lobY + 34 + st * 4, 24 - st * 4, 3, (st & 1) ? '#e8ca96' : '#c79f67');
  }
  // Vibrant modern abstract art paintings hanging on illuminated gallery wall inside!
  box(ctx, ox + 50, lobY + 24, 12, 11, '#f7f5ef', '#4a3d31');
  rect(ctx, ox + 52, lobY + 26, 4, 7, '#e0483e');
  rect(ctx, ox + 56, lobY + 26, 4, 4, '#246eb8');
  rect(ctx, ox + 56, lobY + 30, 4, 3, PAL.calGoldHi);

  box(ctx, ox + 98, lobY + 22, 16, 10, '#f7f5ef', '#4a3d31');
  pixelEllipse(ctx, ox + 106, lobY + 27, 4, 3, '#38b5a6');
  rect(ctx, ox + 100, lobY + 24, 4, 5, '#eb6534');

  // Crisp black vertical curtain-wall steel mullions
  for (const mx of [ox + 60, ox + 84, ox + 104]) {
    rect(ctx, mx, lobY + 2, 2, lobH - 4, '#252c36');
  }
  // Wide Glass Museum Entrance Doors aligned right on `doorTile x=33` (`ox + 64..80`, center `ox + 72`!)
  const dX = ox + 62;
  const dW = 22;
  box(ctx, dX, lobY + 30, dW, lobH - 30, '#4a647a', '#1b2026');
  rect(ctx, dX + 2, lobY + 32, 8, lobH - 34, '#e3c796');
  rect(ctx, dX + 12, lobY + 32, 8, lobH - 34, '#e3c796');
  rect(ctx, dX + 9, lobY + 42, 1, 7, '#ffffff');
  rect(ctx, dX + 12, lobY + 42, 1, 7, '#ffffff');
  rect(ctx, dX - 1, oy + fh - 4, dW + 2, 3, '#d4d8dc');

  // --- 3. DRAMATIC SWEEPING CURVED BRUSHED STAINLESS-STEEL CANTILEVERED "CIPHER" VOLUME! ---
  // Fluid curvilinear brushed stainless-steel ribbon weaving across the upper facade and
  // boldly cantilevering outward on the right over Oxford Street!
  for (let row = 0; row < 48; row++) {
    const t = row / 47;
    // Dynamic curved futuristic silhouette bulging smoothly toward the cantilevered right prow!
    const curveL = Math.round(ox - 2 + Math.sin(t * Math.PI * 0.75) * 4);
    const prowCantilever = Math.round(Math.sin(t * Math.PI * 0.92) * 12);
    const curveR = ox + fw - 4 + prowCantilever;
    const rw = Math.max(8, curveR - curveL);
    const ry = oy - 12 + row;

    // Smooth metallic silver reflection gradient catching California sky!
    let col = steelLight;
    if (row < 6) col = steelHi;
    else if (row >= 14 && row <= 22) col = '#e6edf2'; // bright curved specular sky reflection band!
    else if (row > 34) col = steelDark;
    else if (row % 8 === 0) col = steelMid; // crisp horizontal precision stainless-steel panel seam!

    rect(ctx, curveL, ry, rw, 1, col);
    // Vertical precision stainless cladding joints
    for (let sx = curveL + 14; sx < curveR - 6; sx += 18) {
      px(ctx, sx, ry, 'rgba(70, 82, 96, 0.35)');
    }
    px(ctx, curveL, ry, steelOut);
    px(ctx, curveR - 1, ry, steelOut);
  }
  // Curved metallic underside soffit cast shadow beneath the sweeping cantilevered stainless volume!
  drawEavesShadow(ctx, ox + 42, oy + 36, fw - 38, 4);

  // Bold Minimalist Architectural "BAMPFA" Signage on the Gleaming Cantilevered Stainless Prow!
  const sgX = ox + 56;
  const sgY = oy + 12;
  rect(ctx, sgX - 4, sgY - 3, 62, 13, steelLight);
  rect(ctx, sgX - 3, sgY - 2, 60, 1, steelHi);
  drawCenteredPixelText(ctx, 'B A M P F A', sgX - 4, sgY + 1, 62, '#1d242e', 1, '#f2f7fc');
  // Subtle crisp backlit white BAMPFA museum lettering at night!
  nctx.save();
  nctx.globalAlpha = 0.24;
  pixelEllipse(nctx, sgX + 27, sgY + 3, 28, 6, '#d9efff');
  nctx.globalAlpha = 0.98;
  drawCenteredPixelText(nctx, 'B A M P F A', sgX - 4, sgY + 1, 62, '#ffffff', 1, '#1d242e');
  nctx.restore();

  // --- 4. BAMPFA FAMOUS OUTDOOR LED BIG SCREEN & SLOPED MUSEUM LAWN TERRACE (`ox + 2..44`) ---
  // Giant recessed outdoor architectural cinema LED screen on left stainless facade!
  const scX = ox + 4;
  const scY = oy + 12;
  const scW = 34;
  const scH = 22;
  box(ctx, scX, scY, scW, scH, '#1a2029', steelOut);
  // Colorful glowing avant-garde cinema still on the outdoor big screen!
  rect(ctx, scX + 2, scY + 2, scW - 4, 8, '#386ca8'); // blue twilight sky
  rect(ctx, scX + 2, scY + 10, scW - 4, 6, '#e87a4a'); // golden sunset horizon
  rect(ctx, scX + 2, scY + 16, scW - 4, 4, '#243547'); // dark silhouettes
  pixelEllipse(ctx, scX + 22, scY + 10, 4, 4, '#ffe878'); // glowing cinema sun!
  // Vibrant glowing big-screen cinema projection at night!
  nctx.save();
  nctx.globalAlpha = 0.95;
  rect(nctx, scX + 2, scY + 2, scW - 4, 8, '#4a8cd6');
  rect(nctx, scX + 2, scY + 10, scW - 4, 6, '#ff8e52');
  pixelEllipse(nctx, scX + 22, scY + 10, 4, 4, '#fff4a3');
  nctx.globalAlpha = 0.30;
  pixelEllipse(nctx, scX + 17, scY + 34, 22, 10, '#85c4ff'); // cinema light casting onto viewing lawn!
  nctx.restore();

  // Sloped Emerald Outdoor Viewing Lawn & Stepped Concrete Amphitheater Terrace below big screen!
  const lnY = oy + 40;
  box(ctx, ox + 2, lnY, 40, fh - 43, PAL.gladeMid, '#3b662c');
  // Subtle terraced sunlit emerald lawn stripes
  for (let ly = lnY + 2; ly < oy + fh - 12; ly += 6) {
    rect(ctx, ox + 4, ly, 36, 3, PAL.gladeSun);
    px(ctx, ox + 8 + ((ly * 3) % 24), ly + 1, PAL.gladeHi);
  }
  // Low pale concrete stepped viewing curb along south edge of lawn
  box(ctx, ox + 2, oy + fh - 12, 40, 9, '#d6d2c8', concOut);
  rect(ctx, ox + 3, oy + fh - 11, 38, 2, '#edeae1');
  rect(ctx, ox + 3, oy + fh - 7, 38, 1, '#9e998e');

  // --- 5. NIGHT LIGHTING OVERLAY (warm glowing birch-wood art gallery atrium + dramatic stainless uplighting!) ---
  nctx.save();
  nctx.globalAlpha = 0.85;
  rect(nctx, ox + 44, lobY + 18, fw - 48, lobH - 21, PAL.winNightHi);
  rect(nctx, ox + 46, lobY + 22, fw - 52, lobH - 28, PAL.winNightCore);
  // Re-stamp black curtain-wall mullions over warm glowing museum gallery!
  for (const mx of [ox + 60, ox + 84, ox + 104]) {
    rect(nctx, mx, lobY + 18, 2, lobH - 20, '#20262e');
  }
  // Soft cool silver museum uplighting across curved stainless steel prow
  nctx.globalAlpha = 0.28;
  rect(nctx, ox + 46, oy + 20, fw - 42, 14, '#cce4ff');
  // Warm golden doorway threshold spill onto Oxford/Center St plaza
  nctx.globalAlpha = 0.48;
  rect(nctx, dX - 2, oy + fh - 4, dW + 4, 8, PAL.winNightHi);
  nctx.restore();

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 16. BERKELEY SKYDECK PENTHOUSE TOWER (`skydeck_tower` — 2150 Shattuck Ave!)
 *     Ref: sliver-shattuck/side_01.jpg background + 1969 modernist 13-story high-rise & glass penthouse
 *     Footprint: (22, 48, 7, 6) -> 112x96 px, doorTile (25, 54) -> ox + 48..64
 * ========================================================================== */

function bakeSkydeckTower(b) {
  const g = makeBuildingCanvases(b, 58, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1);

  const ribHi = '#e0cca9';
  const ribMid = '#bda37c';
  const ribDark = '#8a7250';
  const towerOut = '#383028';
  const podiumHi = '#ede8dd';
  const podiumMid = '#cfc9bc';
  const podiumDark = '#999285';

  drawGroundShadow(ctx, ox - 5, oy + fh - 10, fw + 10, 18, 0.30);

  // --- 1. CROWN JEWEL: ILLUMINATED WRAPAROUND 360° GLASS "SKYDECK" PENTHOUSE (`oy - 54 .. oy - 34`) ---
  // Sleek cantilevered modernist penthouse flat roof slab & rooftop mechanical spire
  box(ctx, ox + 36, oy - 57, 40, 4, '#7d858f', '#363c45');
  rect(ctx, cx, oy - 62, 2, 6, '#aeb6bf'); // subtle skyline communications mast
  px(ctx, cx, oy - 62, '#ff4d42');         // red aviation beacon!
  px(nctx, cx, oy - 62, '#ff594d');

  // Crisp overhanging penthouse cornice slab
  box(ctx, ox + 2, oy - 53, fw - 4, 4, podiumHi, towerOut);
  rect(ctx, ox + 3, oy - 52, fw - 6, 1, '#ffffff');
  // 360° Wraparound Panoramic Glass Penthouse Floor (home of Berkeley SkyDeck!)
  box(ctx, ox + 5, oy - 49, fw - 10, 15, '#2b4057', towerOut);
  rect(ctx, ox + 7, oy - 47, fw - 14, 11, '#4c7194');
  // Warm golden founder lounge interior visible inside panoramic glass penthouse!
  rect(ctx, ox + 8, oy - 41, fw - 16, 5, '#8c693e');
  for (let mx = ox + 17; mx < ox + fw - 10; mx += 12) {
    rect(ctx, mx, oy - 49, 2, 15, '#26303d');
  }
  // Glowing golden penthouse band + Cal Blue & Gold "SKYDECK" crown badge!
  nctx.save();
  nctx.globalAlpha = 0.92;
  rect(nctx, ox + 7, oy - 47, fw - 14, 11, PAL.winNightHi);
  rect(nctx, ox + 9, oy - 44, fw - 18, 6, PAL.winNightCore);
  for (let mx = ox + 17; mx < ox + fw - 10; mx += 12) {
    rect(nctx, mx, oy - 47, 2, 11, '#26303d');
  }
  nctx.restore();

  // Cal Blue & California Gold Crown Signboard right below the glass penthouse (`oy - 35 .. oy - 25`)
  box(ctx, ox + 1, oy - 35, fw - 2, 11, PAL.calBlueDark, towerOut);
  rect(ctx, ox + 2, oy - 34, fw - 4, 1, PAL.calGold);
  rect(ctx, ox + 2, oy - 26, fw - 4, 1, PAL.calGold);
  drawCenteredPixelText(ctx, 'SKYDECK', ox + 4, oy - 32, fw - 8, PAL.calGoldHi, 1, '#05152b');
  nctx.save();
  nctx.globalAlpha = 0.45;
  pixelEllipse(nctx, cx, oy - 30, 26, 6, PAL.calGold);
  nctx.globalAlpha = 0.98;
  drawCenteredPixelText(nctx, 'SKYDECK', ox + 4, oy - 32, fw - 8, '#ffe985', 1);
  nctx.restore();

  // --- 2. Iconic 1969 Vertical-Finned Warm Bronze-Sandstone Tower Shaft (`oy - 24 .. oy + 42`) ---
  // Matches the real 2150 Shattuck tower visible behind Sliver in `sliver-shattuck/side_01.jpg`!
  box(ctx, ox + 2, oy - 24, fw - 4, 67, '#2d3742', towerOut);

  // Continuous Vertical Architectural Rib Fins alternating with 6 Stories of Dark Ribbon Glass!
  const floorYs = [oy - 22, oy - 11, oy, oy + 11, oy + 22, oy + 33];
  for (let f = 0; f < floorYs.length; f++) {
    const fy = floorYs[f];
    // Horizontal spandrel band between floors
    rect(ctx, ox + 3, fy + 8, fw - 6, 3, ribDark);
    rect(ctx, ox + 3, fy + 8, fw - 6, 1, ribMid);
  }
  // Rhythmic vertical bronze-sandstone structural fins running uninterrupted up the whole shaft!
  for (let col = 0; col < 10; col++) {
    const rx = ox + 3 + col * 11;
    // Vertical glass bay to the right of each fin (except last closing fin)
    if (col < 9) {
      for (let f = 0; f < floorYs.length; f++) {
        const fy = floorYs[f];
        const wx = rx + 4;
        rect(ctx, wx, fy, 7, 8, '#304152');
        rect(ctx, wx, fy, 7, 2, '#4a6278'); // subtle sky glint
        // Lively varied late-night startup & VC office lights (amber + cool cyan monitor glow!)
        const r = hash2D(col, f, 2026);
        if (r > 0.34) {
          nctx.save();
          nctx.globalAlpha = 0.78;
          const litCol = r > 0.78 ? '#9ce6ff' : r > 0.55 ? PAL.winNightHi : PAL.winNightMid;
          rect(nctx, wx + 1, fy + 1, 5, 6, litCol);
          nctx.restore();
        }
      }
    }
    // Crisp projecting vertical warm bronze-sandstone pier rib!
    rect(ctx, rx, oy - 24, 4, 67, ribMid);
    rect(ctx, rx, oy - 24, 1, 67, ribHi);
    rect(ctx, rx + 3, oy - 24, 1, 67, ribDark);
  }

  // --- 3. Heavy Cantilevered Modernist Podium Canopy & Tall Glazed Ground Lobby (`oy + 43 .. oy + 93`) ---
  // Bold projecting pale-limestone concrete podium slab (`sliver-shattuck/side_01.jpg`!)
  box(ctx, ox - 3, oy + 42, fw + 6, 8, podiumMid, towerOut);
  rect(ctx, ox - 2, oy + 43, fw + 4, 2, podiumHi);
  rect(ctx, ox - 2, oy + 48, fw + 4, 1, podiumDark);
  // Warm recessed podium soffit downlights
  for (const lx of [ox + 14, ox + 38, ox + 74, ox + 98]) {
    rect(ctx, lx, oy + 49, 3, 1, '#fff3c4');
    drawWarmGlow(nctx, lx + 1, oy + 51, 5, 3, PAL.winNightHi, 0.55);
  }
  drawEavesShadow(ctx, ox, oy + 50, fw, 4);

  // Tall Double-Height Glazed Ground-Floor Tower Lobby & Classical Limestone Columns!
  const lobY = oy + 50;
  const lobH = fh - 53; // 43px (oy+50..oy+93)
  box(ctx, ox + 1, lobY, fw - 2, lobH, '#2c3947', towerOut);
  // Wide clear lobby windows left & right of entrance
  for (const [gx, gw] of [[ox + 10, 28], [ox + 74, 28]]) {
    rect(ctx, gx, lobY + 3, gw, lobH - 5, '#466178');
    rect(ctx, gx, lobY + 18, gw, lobH - 20, '#6e583b');
    rect(ctx, gx + (gw >> 1), lobY + 3, 2, lobH - 5, '#252c36');
    rect(ctx, gx, lobY + 17, gw, 2, '#252c36');
    nctx.save();
    nctx.globalAlpha = 0.78;
    rect(nctx, gx + 1, lobY + 18, gw - 2, lobH - 21, PAL.winNightMid);
    rect(nctx, gx + (gw >> 1), lobY + 18, 2, lobH - 21, '#252c36');
    nctx.restore();
  }
  // Monumental pale-limestone structural podium columns (`sliver-shattuck/side_01.jpg`!)
  for (const colX of [ox + 2, ox + 38, ox + 68, ox + fw - 8]) {
    box(ctx, colX, lobY, 6, lobH, podiumMid, towerOut);
    rect(ctx, colX + 1, lobY + 1, 2, lobH - 2, podiumHi);
    rect(ctx, colX + 4, lobY + 1, 1, lobH - 2, podiumDark);
  }

  // Sleek Cal-Blue & Gold "2150 SKYDECK" Entrance Marquee + Double Glass Lobby Doors (`doorTile x=25` -> ox+56!)
  const dX = ox + 45;
  const dW = 22; // spans ox + 45..67 (centered dead-on doorTile x=25 -> ox+56!)
  box(ctx, dX - 1, lobY + 2, dW + 2, 10, PAL.calBlue, '#182436');
  rect(ctx, dX, lobY + 3, dW, 1, PAL.calGold);
  drawCenteredPixelText(ctx, '2150', dX, lobY + 5, dW, PAL.calGoldHi, 1);
  drawCenteredPixelText(nctx, '2150', dX, lobY + 5, dW, '#ffe985', 1);

  // Gleaming Brushed-Steel & Glass Revolving/Double Tower Lobby Doors!
  box(ctx, dX, lobY + 13, dW, lobH - 13, '#3b4f63', '#1f262e');
  rect(ctx, dX + 2, lobY + 15, 8, lobH - 17, '#8f7249');
  rect(ctx, dX + 12, lobY + 15, 8, lobH - 17, '#8f7249');
  rect(ctx, dX + 9, lobY + 25, 1, 8, '#ffffff');
  rect(ctx, dX + 12, lobY + 25, 1, 8, '#ffffff');
  // Polished granite lobby entry threshold
  rect(ctx, dX - 2, oy + fh - 4, dW + 4, 3, podiumHi);
  rect(ctx, dX - 2, oy + fh - 1, dW + 4, 1, podiumDark);

  // Modern architectural stone planters w/ sculptural greenery flanking the lobby (`ox+31` & `ox+73`)
  for (const plX of [ox + 30, ox + 75]) {
    box(ctx, plX, oy + fh - 11, 8, 8, podiumMid, towerOut);
    pixelEllipse(ctx, plX + 4, oy + fh - 13, 4, 3, PAL.oakDark);
    pixelEllipse(ctx, plX + 4, oy + fh - 14, 3, 2, PAL.oakHi);
  }

  // Night bright warm golden tower lobby & sidewalk spill!
  nctx.save();
  nctx.globalAlpha = 0.88;
  rect(nctx, dX + 2, lobY + 15, 8, lobH - 17, PAL.winNightHi);
  rect(nctx, dX + 12, lobY + 15, 8, lobH - 17, PAL.winNightHi);
  nctx.globalAlpha = 0.48;
  rect(nctx, dX - 2, oy + fh - 4, dW + 4, 8, PAL.winNightHi);
  nctx.restore();

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * EXPORTED DOWNTOWN & GOURMET GHETTO BUILDING BUILDERS MAP (16 TOTAL)
 * ========================================================================== */

export const DOWNTOWN_BUILDERS = {
  // Original 6 Highlighted Downtown Berkeley landmarks
  bart_plaza: bakeBartPlaza,
  asha_tea: bakeAshaTea,
  jupiter: bakeJupiter,
  sliver_downtown: bakeSliverDowntown,
  marugame_udon: bakeMarugameUdon,
  heytea: bakeHeytea,
  // 10 New Downtown & North Shattuck Gourmet Ghetto landmarks
  imm_thai: bakeImmThai,
  ippudo: bakeIppudo,
  teaspoon: bakeTeaspoon,
  toss_noodle: bakeTossNoodle,
  chez_panisse: bakeChezPanisse,
  cha_thai_tea: bakeChaThaiTea,
  cheese_board_bakery: bakeCheeseBoardBakery,
  berkeley_bowl_market: bakeBerkeleyBowlMarket,
  bampfa: bakeBampfa,
  skydeck_tower: bakeSkydeckTower,
};

export default DOWNTOWN_BUILDERS;
