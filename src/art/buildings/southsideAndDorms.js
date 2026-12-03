/**
 * Berkeley Valley — Photo-Accurate Southside, Northside & Residence Hall Pixel Art
 * (`src/art/buildings/southsideAndDorms.js`)
 *
 * Exclusively crafts all 12 Southside/Northside beloved food icons and UC Berkeley
 * residence halls from direct architectural photo study while adhering strictly to
 * Berkeley Valley's crisp 1x Stardew Valley pixel grid (TILE_SIZE = 16, warm colored
 * outlines, top-left sunlit relief, eaves shadows, and glowing `nightCanvas` overlays):
 *
 *   Food Icons (7):
 *   1. `top_dog`         — 2534 Durant Ave: 1966 flat-roof terracotta stacked-brick kiosk,
 *                          twin radial brick arches, sky-blue/yellow-oval backlit hot-dog
 *                          mascot lightbox & red gooseneck barn lamps
 *   2. `chicha_san_chen` — 2400A Bancroft Way: warm mustard-gold upper overhang + blue corner
 *                          glass, taupe brushed header with white "CHICHA San" + bright lime-green
 *                          "C"+"hen", louvered vent & warm cedar interior calligraphy wall
 *   3. `caffe_strada`    — 2300 College Ave: iconic icy-blue standing-seam Mansard pavilion
 *                          roof w/ Victorian white iron cresting, slate-gray columns w/ cream
 *                          curved braces, forest-green "strada" transom, boxwood hedges & patio
 *   4. `gypsys`          — 2519A Durant Ave: iconic sloped hunter-green Durant Center awning
 *                          w/ white oval crest & bold "GYPSY'S TRATTORIA", orange-red fascia,
 *                          draped curtains & glowing green/white/red Italian neon arc sign
 *   5. `mezzo`           — 2442 Telegraph Ave: sage-olive upper wall w/ terracotta window fins,
 *                          bold terracotta fascia stripe, charcoal surround, tension-cable slatted
 *                          canopy, geometric cream/gold/red mosaic knee-wall & orange carrot sign
 *   6. `lavals_pizza`    — 1834 Euclid Ave: 1951 2-story mustard-yellow & burnt-apricot facade,
 *                          deep bottle-teal multi-pane transom storefront, gold "LA VAL'S PIZZA",
 *                          & butter-yellow Art Nouveau hanging sign topped w/ foaming beer mug
 *   7. `northside_cafe`  — 1878 Euclid Ave: 1920s chamfered corner building w/ stepped cream
 *                          parapet, oxblood coping, fluted pilasters, bright terracotta-coral
 *                          arched clerestory transoms, gold arch logo & espresso mosaic-tile base
 *
 *   Residence Halls (5):
 *   8. `unit1_dorm`      — 2650 Haste St: towering 1959 Warnecke pale concrete high-rise w/
 *                          exposed diagonal seismic X-braces, steel-blue shear wall & floating
 *                          roof trellis + Slottman/Christian glass stairwell & corrugated bay box
 *   9. `unit2_dorm`      — 2650 Haste/Dwight: warm sandstone-ochre 9-story X-brace tower w/
 *                          stacked balconies + Wada/Towle coral-terracotta, butter-yellow & slate
 *                          color-blocked infill towers, corrugated bays & terracotta pergola
 *  10. `unit3_dorm`      — 2400 Durant Ave: crisp off-white concrete tower w/ projecting vertical
 *                          fins & sawtooth eyebrow roof canopies, slender California fan palms,
 *                          periwinkle-blue Café 3 Commons columns/railings & gold "UNIT 3" banner
 *  11. `blackwell_dorm`  — 2401 Durant Ave: 2018 David Blackwell Hall crisp off-white panel grid
 *                          w/ staggered golden-mustard recessed window bays, 3-story stacked glass
 *                          study lounges, warm redwood-cedar ground lobby & bronze canopy
 *  12. `foothill_dorm`   — 2700 Hearst Ave: hillside Bay Area shingle chalet compound w/ steep
 *                          forest-pine green roofs, octagonal sage-green cupola lantern, white
 *                          diamond-lattice Swiss balconies, two-tone sage/cedar walls & redwood logs
 */

import {
  T,
  PAL,
  makeBuildingCanvases,
  drawDoor,
  drawSignboard,
  drawCornice,
  drawStairs,
  drawEavesShadow,
  drawWarmGlow,
  drawConcreteWall,
  drawStuccoWall,
  drawStringLights,
  drawIvyCluster,
  px,
  rect,
  box,
  roundBox,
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
} from './helpers.js';

/* ============================================================================
 * LOCAL ARCHITECTURAL PIXEL HELPERS (Strictly Integer 1x Pixel Grid)
 * ========================================================================== */

/** Crisp integer Bresenham pixel line (for seismic X-braces, tension cables, roof gables). */
function drawPixelLine(ctx, x0, y0, x1, y1, color, thickness = 1) {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;
  ctx.fillStyle = color;
  while (true) {
    ctx.fillRect(ix0, iy0, thickness, thickness);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = err * 2;
    if (e2 > -dy) { err -= dy; ix0 += sx; }
    if (e2 < dx) { err += dx; iy0 += sy; }
  }
}

/** Resolve pixel X center of `b.doorTile` inside the building canvas. */
function getDoorCenterX(b, ox) {
  if (b && b.doorTile && typeof b.doorTile.x === 'number') {
    return ox + (b.doorTile.x - b.tx) * T + (T >> 1);
  }
  return ox + ((b.w * T) >> 1);
}

/** Top Dog's distinctive stacked-bond terracotta brick wall with crisp horizontal/vertical mortar. */
function drawStackedBrickWall(ctx, x, y, w, h, seed = 1966) {
  const mortar = '#5e3126';
  const hi = '#cf6344';
  const mid = '#b44e34';
  const dark = '#8f3924';
  rect(ctx, x, y, w, h, mortar);
  for (let row = 0; row < h; row += 3) {
    for (let col = 0; col < w; col += 7) {
      const bw = Math.min(6, w - col);
      const bh = Math.min(2, h - row);
      const r = hash2D(x + col, y + row, seed);
      const c = r < 0.24 ? hi : r > 0.74 ? dark : mid;
      rect(ctx, x + col, y + row, bw, bh, c);
      if (r < 0.14 && bw >= 3) px(ctx, x + col + 1, y + row, '#e37b59');
    }
  }
  // Base shadow along sidewalk
  if (h >= 6) {
    rect(ctx, x, y + h - 2, w, 2, '#69291a');
  }
}

/** Radial terracotta brick arch header ring for Top Dog's iconic semicircular openings. */
function drawBrickArchHeader(ctx, cx, cy, outerR, innerR) {
  for (let dy = -outerR; dy <= 0; dy++) {
    for (let dx = -outerR; dx <= outerR; dx++) {
      const d = Math.hypot(dx, dy);
      if (d <= outerR && d >= innerR) {
        const ang = Math.atan2(-dy, dx);
        const voussoir = Math.floor((ang / Math.PI) * 11);
        const isJoint = Math.abs(((ang / Math.PI) * 11) - Math.round((ang / Math.PI) * 11)) < 0.14;
        let col = (voussoir & 1) === 0 ? '#cf6244' : '#a8442c';
        if (d > outerR - 1.0) col = PAL.outBrick;
        else if (isJoint) col = '#5a2b20';
        px(ctx, cx + dx, cy + dy, col);
      }
    }
  }
}

/** Corrugated silver-gray cantilevered architectural metal bay (Unit 1 & Unit 2 infill towers). */
function drawCorrugatedBay(ctx, nctx, x, y, w, h, seed = 401) {
  // Deep cast shadow underneath cantilevered bay
  drawEavesShadow(ctx, x + 2, y + h, w - 2, 4);
  box(ctx, x, y, w, h, '#8e96a1', PAL.outSlate);
  for (let row = 1; row < h - 1; row += 2) {
    rect(ctx, x + 1, y + row, w - 2, 1, (row & 2) === 0 ? '#b2bac4' : '#7a838f');
  }
  // Left sunlit bevel & right shaded rim
  rect(ctx, x + 1, y + 1, 2, h - 2, '#cbd2db');
  rect(ctx, x + w - 2, y + 1, 1, h - 2, '#5c6470');
  // Recessed awning & casement windows inside corrugated box
  if (w >= 20 && h >= 16) {
    const winW = Math.min(10, Math.floor((w - 8) * 0.5));
    const rows = h >= 28 ? 2 : 1;
    for (let r = 0; r < rows; r++) {
      const wy = y + 3 + r * Math.floor((h - 5) / rows);
      const wh = Math.min(11, Math.floor((h - 6) / rows) - 2);
      drawDormWindow(ctx, nctx, x + 3, wy, winW, wh, {
        frame: '#49515c',
        lit: hash2D(x + 3, wy, seed) > 0.25,
      });
      if (w >= 26) {
        drawDormWindow(ctx, nctx, x + w - winW - 3, wy, winW, wh, {
          frame: '#49515c',
          lit: hash2D(x + 15, wy, seed + 7) > 0.28,
        });
      }
    }
  }
}

/** Crisp multi-story dorm window with subtle day reflection, blinds hint & lived-in night glow. */
function drawDormWindow(ctx, nctx, x, y, w, h, opts = {}) {
  const {
    frame = PAL.concDark,
    glass = '#4d6f8a',
    glassDark = '#324d63',
    glassHi = '#8ab3cc',
    lit = true,
    warmColor = PAL.winNightMid,
    blinds = true,
    mullion = w >= 8,
  } = opts;

  rect(ctx, x, y, w, h, frame);
  const gx = x + 1;
  const gy = y + 1;
  const gw = Math.max(1, w - 2);
  const gh = Math.max(1, h - 2);
  rect(ctx, gx, gy, gw, gh, glass);
  rect(ctx, gx, gy, gw, 1, glassDark);
  if (blinds && gh >= 4) {
    // Subtle pale dorm blinds/curtain sliver near top or side
    rect(ctx, gx, gy + 1, gw, 1, '#a9bbc7');
  }
  if (gw >= 3 && gh >= 3) {
    px(ctx, gx, gy + gh - 2, glassHi);
    px(ctx, gx + 1, gy + gh - 1, glassHi);
  }
  if (mullion && gw >= 5) {
    rect(ctx, gx + (gw >> 1), gy, 1, gh, frame);
  }

  if (nctx && lit) {
    nctx.save();
    nctx.globalAlpha = 0.92;
    rect(nctx, gx, gy, gw, gh, warmColor);
    if (gw >= 2 && gh >= 2) {
      rect(nctx, gx, gy + gh - 2, gw, Math.min(2, gh), PAL.winNightHi);
    }
    if (gw >= 3 && gh >= 3) {
      rect(nctx, gx + 1, gy + gh - 2, Math.max(1, gw - 2), 1, PAL.winNightCore);
    }
    if (mullion && gw >= 5) {
      rect(nctx, gx + (gw >> 1), gy, 1, gh, PAL.outWarm);
    }
    nctx.restore();
  }
}

/** 3/4 oblique flat architectural roof deck with parapet coping & rooftop mechanical penthouse. */
function drawFlatRoofDeck(ctx, x, y, w, h, opts = {}) {
  const {
    deck = '#b7b3a8',
    parapet = PAL.concHi,
    parapetShade = PAL.concDark,
    outline = PAL.outStone,
    penthouse = true,
    penthouseCol = PAL.concLight,
  } = opts;

  box(ctx, x, y, w, h, deck, outline);
  rect(ctx, x + 1, y + 1, w - 2, 1, parapet);
  rect(ctx, x + 1, y + h - 2, w - 2, 1, parapetShade);
  rect(ctx, x + 1, y + 1, 1, h - 2, parapet);
  if (penthouse && w >= 42 && h >= 7) {
    const pw = Math.min(26, Math.floor(w * 0.24));
    const px0 = x + Math.floor(w * 0.62) - (pw >> 1);
    box(ctx, px0, y - 5, pw, 8, penthouseCol, outline);
    rect(ctx, px0 + 1, y - 4, pw - 2, 2, parapet);
    // Tiny rooftop vent louvers
    for (let vx = px0 + 4; vx < px0 + pw - 4; vx += 4) {
      rect(ctx, vx, y - 1, 2, 2, PAL.charcoalDark);
    }
  }
}

/** Authentic UC Berkeley orange-over-gold vertical Residential Hall monument sign. */
function drawHousingMonumentSign(ctx, nctx, x, y, w, label, topCol = '#d45a2a', botCol = '#e6c24c') {
  const h = 14;
  // Yellow/gold lower plinth
  box(ctx, x + 2, y + 7, w - 2, 7, botCol, PAL.outWarm);
  // Terracotta-orange cantilevered upper plaque
  box(ctx, x, y, w, 9, topCol, PAL.outWarm);
  rect(ctx, x + 1, y + 1, w - 2, 1, 'rgba(255,250,235,0.28)');
  drawCenteredPixelText(ctx, label, x + 1, y + 2, w - 2, PAL.creamHi, 1, PAL.outDark);
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.78;
    drawCenteredPixelText(nctx, label, x + 1, y + 2, w - 2, PAL.winNightCore, 1);
    nctx.restore();
  }
}

/** Slender California fan palm tree (iconic silhouette rising beside Unit 3's pale tower). */
function drawSlenderPalm(ctx, cx, crownY, baseY) {
  // Subtle leaning ringed palm trunk
  const h = Math.max(12, baseY - crownY);
  for (let i = 0; i < h; i++) {
    const t = i / h;
    const sway = Math.round(Math.sin(t * Math.PI) * -1.4);
    const tx = cx + sway;
    const ty = crownY + i;
    px(ctx, tx - 1, ty, PAL.outStone);
    px(ctx, tx, ty, (i % 3 === 0) ? '#9c8f7d' : '#786d5f');
    px(ctx, tx + 1, ty, '#595047');
  }
  // Shaggy dry frond collar right under crown
  rect(ctx, cx - 2, crownY, 5, 3, '#8f724d');
  // Starburst palm frond crown
  const fronds = [
    [-7, -3], [-6, -6], [-3, -7], [0, -8], [4, -7], [7, -5], [8, -2], [6, 2], [-6, 2],
  ];
  for (const [fx, fy] of fronds) {
    drawPixelLine(ctx, cx, crownY - 1, cx + fx, crownY + fy, PAL.outLeaf, 1);
    drawPixelLine(ctx, cx, crownY - 2, cx + Math.round(fx * 0.8), crownY + Math.round(fy * 0.8) - 1, PAL.oakMid, 1);
  }
  pixelEllipse(ctx, cx, crownY - 3, 4.2, 3.0, PAL.oakDark);
  pixelEllipse(ctx, cx - 1, crownY - 4, 3.0, 2.0, PAL.oakHi);
}

/** Steep triangular pitched gable roof (Foothill hillside Swiss-chalet gables). */
function drawSteepGable(ctx, cx, peakY, halfW, h, hi, mid, dark, outline) {
  for (let row = 0; row < h; row++) {
    const t = h > 1 ? row / (h - 1) : 1;
    const hw = Math.max(1, Math.round(halfW * t));
    const py = peakY + row;
    px(ctx, cx - hw - 1, py, outline);
    px(ctx, cx + hw, py, outline);
    rect(ctx, cx - hw, py, hw, 1, (row % 3 === 0) ? hi : mid);
    rect(ctx, cx, py, hw, 1, (row % 3 === 2) ? dark : mid);
  }
  // Crisp white/cream bargeboard gable fascia trim along slopes
  drawPixelLine(ctx, cx, peakY, cx - halfW, peakY + h - 1, PAL.creamHi, 1);
  drawPixelLine(ctx, cx, peakY, cx + halfW, peakY + h - 1, PAL.creamMid, 1);
  drawPixelLine(ctx, cx, peakY - 1, cx - halfW - 1, peakY + h - 1, outline, 1);
  drawPixelLine(ctx, cx, peakY - 1, cx + halfW + 1, peakY + h - 1, outline, 1);
}

/* ============================================================================
 * 1. TOP DOG (2534 Durant Ave — Iconic 1966 Terracotta Brick Kiosk & Lightbox!)
 * ========================================================================== */

function bakeTopDog(b) {
  // Footprint: (89, 88, w=6, h=5) -> 96x80 px; doorTile: (92, 93) -> doorCx = ox + 56
  // Intimate 1-story flat-roof brick kiosk so tall dorm towers dwarf it realistically!
  const g = makeBuildingCanvases(b, 16, 10, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 4, oy + fh - 12, fw + 8, 16, 0.28);

  // Subtle flat tar-and-gravel roof deck visible in 3/4 oblique top strip
  drawFlatRoofDeck(ctx, ox, oy - 3, fw, 7, {
    deck: '#5c5550',
    parapet: '#c95c3f',
    parapetShade: '#7a2f1e',
    outline: PAL.outBrick,
    penthouse: false,
  });

  // Main 1-story flat-parapet terracotta brick body
  const wallY = oy + 4;
  const wallH = fh - 7; // 73px
  box(ctx, ox, wallY, fw, wallH, '#b44e34', PAL.outBrick);
  // Signature Top Dog vertical brick soldier course parapet coping along roofline
  for (let bx = ox + 1; bx < ox + fw - 1; bx += 3) {
    const col = ((bx / 3) & 1) === 0 ? '#cc6042' : '#ab462e';
    rect(ctx, bx, wallY + 1, 2, 6, col);
    rect(ctx, bx + 2, wallY + 1, 1, 6, '#5c2c20');
  }
  rect(ctx, ox + 1, wallY + 7, fw - 2, 1, '#5e2c20');
  rect(ctx, ox + 1, wallY + 8, fw - 2, 1, '#dc7454');

  // Stacked-bond warm terracotta brick facade
  drawStackedBrickWall(ctx, ox + 1, wallY + 9, fw - 2, wallH - 10, 1966);

  // Authentic silver metal electrical conduit pipe running down corner edge (front_01/02)
  rect(ctx, ox + fw - 6, wallY + 10, 2, wallH - 12, '#a8b0b8');
  rect(ctx, ox + fw - 5, wallY + 10, 1, wallH - 12, '#69717a');
  box(ctx, ox + fw - 8, wallY + 46, 5, 7, '#2d3238', PAL.outSlate); // electrical box

  // --- LEFT SEMICIRCULAR BRICK-ARCHED WALK-UP WINDOW (front_01.jpg) ---
  const winCx = ox + 23;
  const winArchY = oy + 35;
  drawBrickArchHeader(ctx, winCx, winArchY, 13, 10);
  // Arched fanlight glass above aluminum service frame
  pixelEllipse(ctx, winCx, winArchY, 9.5, 9.5, '#3b4a52');
  rect(ctx, winCx - 10, winArchY, 20, 40, '#b4bdc4'); // lower clipped below
  // Paint crisp aluminum window surround
  box(ctx, winCx - 10, winArchY, 20, 38, '#c5cdd4', '#5c6670');
  // Openable top awning glass hopper + warm interior counter
  box(ctx, winCx - 9, winArchY + 1, 18, 9, '#d8e3eb', '#69747d');
  rect(ctx, winCx - 8, winArchY + 2, 16, 2, '#f0f7fc'); // angled sky reflection
  // Left dark interior opening showing grill glow + right pinned menu/clippings glass!
  rect(ctx, winCx - 8, winArchY + 11, 8, 16, '#362720');
  rect(ctx, winCx + 1, winArchY + 11, 7, 16, '#566b78');
  // Pinned cream & pale-blue menu/newspaper flyers on right pane (front_01.jpg!)
  rect(ctx, winCx + 2, winArchY + 12, 5, 4, '#f2e8cf');
  rect(ctx, winCx + 2, winArchY + 17, 5, 4, '#c7e3e0');
  rect(ctx, winCx + 2, winArchY + 22, 5, 4, '#f7e58c');
  // Lower aluminum kick panel & posted photo strip
  rect(ctx, winCx - 8, winArchY + 28, 16, 4, '#47362e');
  rect(ctx, winCx - 7, winArchY + 29, 14, 2, '#e6b85c'); // hot dog photo strip
  rect(ctx, winCx - 8, winArchY + 33, 16, 4, '#9ea7b0');

  // Night warm amber glow inside arched service window!
  if (nctx) {
    // Clip arch fanlight glow cleanly to upper semicircle above winArchY
    for (let dy = -8; dy < 0; dy++) {
      for (let dx = -8; dx <= 8; dx++) {
        if (dx * dx + dy * dy <= 64) px(nctx, winCx + dx, winArchY + dy, PAL.winNightMid);
      }
    }
    rect(nctx, winCx - 8, winArchY + 11, 8, 16, PAL.winNightGlow);
    rect(nctx, winCx - 7, winArchY + 12, 6, 13, PAL.winNightCore);
    rect(nctx, winCx + 1, winArchY + 12, 6, 14, PAL.winNightHi);
  }

  // --- RIGHT SEMICIRCULAR BRICK-ARCHED ENTRANCE DOORWAY (aligned to doorCx!) ---
  const dArchY = oy + 33;
  drawBrickArchHeader(ctx, doorCx, dArchY, 13, 10);
  // Arched fanlight transom above dark-green/black door frame
  pixelEllipse(ctx, doorCx, dArchY, 9.5, 9.5, '#3b4e4c');
  rect(ctx, doorCx - 10, dArchY, 20, 44, '#1e302b');
  // Dark forest-charcoal door surround + "2534" lintel
  box(ctx, doorCx - 10, dArchY, 20, oy + fh - 3 - dArchY, '#1c2b26', PAL.outDark);
  rect(ctx, doorCx - 9, dArchY + 1, 18, 3, '#283d36');
  rect(ctx, doorCx - 4, dArchY + 2, 8, 1, PAL.creamHi); // "2534" house number glint
  // Interior warm doorway recess + propped-open swinging glass door on right side with yellow menu flyers!
  const innerDoorH = oy + fh - 4 - (dArchY + 4);
  rect(ctx, doorCx - 8, dArchY + 4, 16, innerDoorH, '#4a3121');
  // Glowing golden grill/counter inside open doorway
  rect(ctx, doorCx - 7, dArchY + 7, 9, innerDoorH - 8, '#754c2e');
  rect(ctx, doorCx - 6, dArchY + 12, 7, 3, '#f7d86a'); // menu board glow inside
  // Open dark-green door leaf swung outward on right with iconic YELLOW "since 1966" & menu flyers!
  box(ctx, doorCx + 2, dArchY + 5, 9, innerDoorH + 1, '#233630', PAL.outDark);
  rect(ctx, doorCx + 4, dArchY + 7, 5, 13, '#4c615b'); // glass pane on door
  rect(ctx, doorCx + 4, dArchY + 8, 4, 5, '#f5de58');  // yellow menu sheet taped on door!
  rect(ctx, doorCx + 4, dArchY + 14, 4, 4, '#f0e6d2'); // flyer
  rect(ctx, doorCx + 3, dArchY + 21, 7, 3, '#d9b526'); // iconic yellow "since 1966" strip!
  // Threshold concrete step
  rect(ctx, doorCx - 11, oy + fh - 3, 22, 2, PAL.graniteLight);
  rect(ctx, doorCx - 11, oy + fh - 1, 22, 1, PAL.graniteDark);

  // Night doorway warm spill + arch fanlight glow (night_01.jpg!)
  if (nctx) {
    // Semicircular fanlight glow clipped cleanly above door lintel
    for (let dy = -8; dy < 0; dy++) {
      for (let dx = -8; dx <= 8; dx++) {
        if (dx * dx + dy * dy <= 64) px(nctx, doorCx + dx, dArchY + dy, PAL.winNightHi);
      }
    }
    rect(nctx, doorCx - 8, dArchY + 5, 10, innerDoorH - 2, PAL.winNightMid);
    rect(nctx, doorCx - 7, dArchY + 7, 8, innerDoorH - 5, PAL.winNightCore);
    nctx.save();
    nctx.globalAlpha = 0.55;
    rect(nctx, doorCx - 10, oy + fh - 3, 20, 5, PAL.winNightHi);
    nctx.restore();
  }

  // --- TWO TERRACOTTA-RED GOOSENECK BARN LAMPS (front_02.jpg & night_01.jpg!) ---
  for (const lx of [winCx, doorCx]) {
    // Curved dark-red iron gooseneck pipe
    rect(ctx, lx - 1, wallY + 7, 2, 4, '#7d2f22');
    rect(ctx, lx - 2, wallY + 9, 4, 2, '#c7523a');
    // Flared terracotta barn-lamp shade
    rect(ctx, lx - 3, wallY + 11, 6, 2, '#d65d42');
    rect(ctx, lx - 4, wallY + 13, 8, 2, '#b0402a');
    rect(ctx, lx - 3, wallY + 15, 6, 1, '#fff3b8'); // warm bulb underside
    if (nctx) {
      drawWarmGlow(nctx, lx, wallY + 16, 6, 4, PAL.winNightHi, 0.52);
      rect(nctx, lx - 3, wallY + 15, 6, 1, '#ffffff');
    }
  }

  // --- ICONIC BACKLIT "top dog" SKY-BLUE & YELLOW OVAL HANGING LIGHTBOX SIGN! ---
  // Mounted prominently at upper left-center corner (detail_01.jpg, front_02.jpg, night_01.jpg)
  const sx = ox + 15;
  const sy = oy - 13;
  const sw = 54;
  const sh = 19;
  // Iron mounting bracket to brick parapet
  rect(ctx, sx + sw, sy + 5, 5, 2, '#692a1e');
  rect(ctx, sx + sw, sy + 13, 5, 2, '#692a1e');
  // Drop shadow on brick
  drawEavesShadow(ctx, sx + 1, sy + sh, sw - 1, 3);
  // Silver aluminum lightbox frame + BRIGHT SKY-BLUE background (#1594d4)!
  box(ctx, sx, sy, sw, sh, '#1594d4', '#445466');
  rect(ctx, sx + 1, sy + 1, sw - 2, 1, '#d8e2eb'); // crisp aluminum top trim
  rect(ctx, sx + 1, sy + sh - 2, sw - 2, 1, '#b0bec9');
  // BRIGHT YELLOW OVAL (#f7dc2f) filling the lightbox!
  pixelEllipse(ctx, sx + sw * 0.5, sy + sh * 0.5, sw * 0.45, sh * 0.37, '#f7dc2f');
  pixelEllipse(ctx, sx + sw * 0.5, sy + sh * 0.5 - 1, sw * 0.41, sh * 0.30, '#ffe84d');
  // Crisp dark-charcoal "TOP" (left) and "DOG" (right) flanking the dancing hot dog mascot!
  drawPixelText(ctx, 'TOP', sx + 6, sy + 7, '#1c242b', 1);
  drawPixelText(ctx, 'DOG', sx + sw - 17, sy + 7, '#1c242b', 1);
  // Iconic orange-red smiling hot dog mascot wearing a straw boater hat in center!
  const mx = sx + (sw >> 1);
  rect(ctx, mx - 2, sy + 5, 5, 1, '#ffffff');     // straw boater brim
  rect(ctx, mx - 1, sy + 4, 3, 1, '#e8b658');     // hat crown
  rect(ctx, mx - 1, sy + 6, 3, 7, '#d95b2b');     // hot dog body!
  px(ctx, mx, sy + 7, '#ff8e5c');                 // sunlit highlight
  px(ctx, mx - 2, sy + 9, '#1c242b');             // jaunty arm
  px(ctx, mx + 2, sy + 9, '#1c242b');             // hand on hip
  px(ctx, mx - 1, sy + 13, '#1c242b');            // crossed legs
  px(ctx, mx + 1, sy + 13, '#1c242b');

  // Brilliant glowing backlit lightbox at night (night_01.jpg!) — halo FIRST so text stays razor-sharp!
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.28;
    pixelEllipse(nctx, sx + sw * 0.5, sy + sh * 0.5, sw * 0.56, sh * 0.72, '#8ae0ff');
    nctx.globalAlpha = 0.96;
    rect(nctx, sx + 1, sy + 1, sw - 2, sh - 2, '#1eaef2');
    pixelEllipse(nctx, sx + sw * 0.5, sy + sh * 0.5, sw * 0.45, sh * 0.37, '#ffef59');
    drawPixelText(nctx, 'TOP', sx + 6, sy + 7, '#1c242b', 1);
    drawPixelText(nctx, 'DOG', sx + sw - 17, sy + 7, '#1c242b', 1);
    rect(nctx, mx - 2, sy + 5, 5, 1, '#ffffff');
    rect(nctx, mx - 1, sy + 6, 3, 7, '#e65f2e');
    px(nctx, mx - 1, sy + 13, '#1c242b');
    px(nctx, mx + 1, sy + 13, '#1c242b');
    nctx.restore();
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
 * 2. CHICHA SAN CHEN (2400A Bancroft Way — Modern Gold Overhang & Lime "C"!)
 * ========================================================================== */

function bakeChichaSanChen(b) {
  // Footprint: (66, 88, w=6, h=4) -> 96x64 px; doorTile: (69, 92) -> doorCx = ox + 56
  const g = makeBuildingCanvases(b, 28, 8, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 14, 0.26);

  // --- UPPER MODERN MIXED-USE OVERHANG (front_02.jpg, corner_01.jpg, side_01.jpg) ---
  // Sleek warm mustard-ochre / golden-tan vertical metal panel facade overhanging Bancroft!
  const upY = oy - 22;
  const upH = 26;
  box(ctx, ox - 2, upY, fw + 4, upH, '#cca454', PAL.outWarm);
  rect(ctx, ox - 1, upY + 1, fw + 2, 2, '#e8c776'); // sunlit top coping
  // Vertical architectural metal panel seams
  for (let px0 = ox + 6; px0 < ox + fw; px0 += 10) {
    rect(ctx, px0, upY + 2, 1, upH - 3, '#9c7834');
    rect(ctx, px0 + 1, upY + 2, 1, upH - 3, '#dec06f');
  }
  // Horizontal mid-seam between 2nd floor band & spandrel
  rect(ctx, ox - 1, upY + 18, fw + 2, 1, '#8c692a');

  // Expansive blue-sky reflective upper corner curtain-wall windows (front_02.jpg!)
  const cwX = ox + 36;
  const cwW = fw - 38;
  box(ctx, cwX, upY + 3, cwW, 15, '#4c75a1', PAL.outSlate);
  rect(ctx, cwX + 1, upY + 4, cwW - 2, 5, '#78a5d1'); // bright sky reflection
  for (let mx = cwX + 12; mx < cwX + cwW - 4; mx += 14) {
    rect(ctx, mx, upY + 4, 2, 13, '#303c4a');
  }
  // Left upper narrow dark-framed architectural windows
  drawDormWindow(ctx, nctx, ox + 5, upY + 4, 8, 13, { frame: '#2e333a', lit: true, warmColor: PAL.winNightHi });
  drawDormWindow(ctx, nctx, ox + 19, upY + 4, 8, 13, { frame: '#2e333a', lit: false });
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.45;
    rect(nctx, cwX + 2, upY + 5, cwW - 4, 11, PAL.winNightHi);
    nctx.restore();
  }

  // Deep dark-charcoal modern cantilevered soffit underside + recessed linear LED strips!
  box(ctx, ox - 2, oy + 4, fw + 4, 5, '#33363b', PAL.outSlate);
  rect(ctx, ox + 10, oy + 6, 20, 1, '#e8e4d8');
  rect(ctx, ox + 46, oy + 6, 24, 1, '#e8e4d8');
  drawEavesShadow(ctx, ox, oy + 9, fw, 3);
  if (nctx) {
    rect(nctx, ox + 10, oy + 6, 20, 1, PAL.winNightCore);
    rect(nctx, ox + 46, oy + 6, 24, 1, PAL.winNightCore);
  }

  // --- GROUND-FLOOR CHICHA SAN CHEN STOREFRONT (front_01.jpg & front_02.jpg) ---
  const gfY = oy + 9;
  const gfH = fh - 12; // 52px
  box(ctx, ox, gfY, fw, gfH, '#787266', PAL.outStone);

  // Left concrete structural pier (light gray, exactly as in front_01/02)
  box(ctx, ox, gfY, 6, gfH, '#b8b3a8', PAL.outStone);
  rect(ctx, ox + 1, gfY + 1, 2, gfH - 2, '#d4d0c5');
  // Right sleek corner column
  box(ctx, ox + fw - 5, gfY, 5, gfH, '#a6a196', PAL.outStone);

  // Warm taupe brushed-metal storefront fascia header (`y = gfY .. gfY + 16`)
  rect(ctx, ox + 6, gfY + 1, fw - 11, 15, '#7a7467');
  rect(ctx, ox + 6, gfY + 1, fw - 11, 1, '#948d7e');
  rect(ctx, ox + 6, gfY + 15, fw - 11, 1, '#4c483f');
  // Subtle panel divider seam in header
  rect(ctx, ox + 46, gfY + 1, 1, 15, '#59544a');

  // Dark bronze louvered vent grille on right of sign (front_01 & front_02!)
  box(ctx, ox + fw - 27, gfY + 3, 20, 10, '#302f2b', '#22211e');
  for (let ly = gfY + 4; ly < gfY + 12; ly += 2) {
    rect(ctx, ox + fw - 26, ly, 18, 1, '#4f4d46');
  }

  // ICONIC "CHICHA San Chen" 3D SIGNAGE WITH BRIGHT LIME-GREEN "C"!
  const sigX = ox + 10;
  drawPixelText(ctx, 'CHICHA', sigX, gfY + 2, '#fbfaf5', 1, '#262420');
  drawPixelText(ctx, 'SAN', sigX, gfY + 9, '#fbfaf5', 1, '#262420');
  drawPixelText(ctx, 'C', sigX + 15, gfY + 9, '#62d929', 1, '#204512'); // Signature tea-leaf lime C!
  drawPixelText(ctx, 'HEN', sigX + 19, gfY + 9, '#fbfaf5', 1, '#262420');
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.96;
    drawPixelText(nctx, 'CHICHA', sigX, gfY + 2, '#ffffff', 1);
    drawPixelText(nctx, 'SAN', sigX, gfY + 9, '#ffffff', 1);
    drawPixelText(nctx, 'C', sigX + 15, gfY + 9, '#76ff33', 1);
    drawPixelText(nctx, 'HEN', sigX + 19, gfY + 9, '#ffffff', 1);
    nctx.restore();
  }

  // --- FLOOR-TO-CEILING BRONZE-FRAMED GLASS WINDOWS + DOUBLE ENTRY DOORS ---
  const winY = gfY + 16;
  const winH = gfH - 17; // 35px
  // Low poured-concrete sidewalk knee wall beneath left glass windows
  rect(ctx, ox + 6, oy + fh - 8, 39, 5, '#9e998e');
  rect(ctx, ox + 6, oy + fh - 8, 39, 1, '#bcb7ac');

  // Left 3-pane storefront glazing (showing warm teapresso bar, neon tea-cup decal & hanging pendants!)
  const leftWinH = winH - 5;
  box(ctx, ox + 6, winY, 39, leftWinH, '#4a697d', '#4f483d');
  rect(ctx, ox + 7, winY + 1, 37, 2, '#324857');
  // Warm interior counter & glowing pendant lamps visible behind glass!
  rect(ctx, ox + 7, winY + leftWinH - 9, 37, 8, '#8c6b48');
  rect(ctx, ox + 7, winY + leftWinH - 10, 37, 2, '#e3cfa3'); // counter top
  for (const plx of [ox + 13, ox + 25, ox + 37]) {
    rect(ctx, plx, winY + 2, 1, 5, '#3b2e24');
    rect(ctx, plx - 1, winY + 7, 3, 2, '#f5c25b'); // warm brass pendant lamp
  }
  // Tiny warm yellow neon teacup outline decal in left glass (front_01.jpg!)
  rect(ctx, ox + 10, winY + 13, 5, 4, '#ffd966');
  rect(ctx, ox + 11, winY + 14, 3, 2, '#4a697d');
  // Green "5-10 min" / boba poster on right glass pane (front_01.jpg!)
  rect(ctx, ox + 32, winY + 13, 8, 9, '#4c8f3d');
  rect(ctx, ox + 33, winY + 15, 6, 2, '#f5f2e6');
  // Bronze vertical mullions + diagonal sky reflection glints
  rect(ctx, ox + 19, winY, 2, leftWinH, '#4f483d');
  rect(ctx, ox + 31, winY, 2, leftWinH, '#4f483d');
  px(ctx, ox + 9, winY + 5, '#a8d1e8');
  px(ctx, ox + 10, winY + 4, '#a8d1e8');
  px(ctx, ox + 22, winY + 6, '#a8d1e8');

  // --- SLEEK DOUBLE GLASS ENTRANCE DOORS (aligned to doorCx = ox + 56, "2400A") ---
  const dX = doorCx - 11; // ox + 45
  const dW = 24;
  box(ctx, dX, winY, dW, winH, '#362a20', '#4f483d');
  // Transom glass above doors with tiny "2400A" glint
  rect(ctx, dX + 1, winY + 1, dW - 2, 6, '#5c7c91');
  rect(ctx, dX + 7, winY + 4, 10, 1, '#e8e4d8');
  rect(ctx, dX + 1, winY + 7, dW - 2, 1, '#4f483d');
  // Open double doors revealing iconic VERTICAL CEDAR WOOD CALLIGRAPHY WALL ("吃茶三千", detail_01.jpg!)
  const woodX = dX + 6;
  const woodW = 12;
  drawWoodWall(ctx, woodX, winY + 9, woodW, winH - 10, 'vertical', 1998);
  // Crisp backlit white & bright lime-green tea calligraphy + red Chinese seal stamp!
  rect(ctx, woodX + 2, winY + 12, 3, 4, '#ffffff');  // 吃
  rect(ctx, woodX + 2, winY + 17, 3, 4, '#66e02b');  // 茶 (bright tea green!)
  rect(ctx, woodX + 6, winY + 12, 4, 2, '#ffffff');  // 三
  rect(ctx, woodX + 6, winY + 15, 4, 2, '#ffffff');
  rect(ctx, woodX + 6, winY + 18, 4, 4, '#ffffff');  // 千
  rect(ctx, woodX + 8, winY + 23, 2, 2, '#e02b2b');  // Red Taiwanese tea seal stamp!
  // Glass door frames swung cleanly at left & right jambs
  rect(ctx, dX + 1, winY + 8, 4, winH - 9, '#5e7d91');
  rect(ctx, dX + dW - 5, winY + 8, 4, winH - 9, '#5e7d91');
  rect(ctx, dX + 4, winY + 8, 1, winH - 9, '#3e3932');
  rect(ctx, dX + dW - 5, winY + 8, 1, winH - 9, '#3e3932');

  // Right corner glass window & low dark-bronze greenery planter box (front_02.jpg!)
  const rwX = dX + dW + 1; // ox + 70
  const rwW = ox + fw - 5 - rwX; // 21px
  box(ctx, rwX, winY, rwW, leftWinH, '#4f6f85', '#4f483d');
  rect(ctx, rwX + 2, winY + 4, rwW - 4, 6, '#87b0c9');
  // Dark corner planter with crisp green ornamental shrubs
  box(ctx, rwX, oy + fh - 10, rwW, 7, '#4a3d33', PAL.outWarm);
  for (let gx = rwX + 2; gx < rwX + rwW - 3; gx += 4) {
    pixelEllipse(ctx, gx + 1, oy + fh - 11, 2.5, 2.2, PAL.oakDark);
    px(ctx, gx, oy + fh - 12, PAL.oakHi);
  }

  // Night warm backlit glow across teapresso bar, wood calligraphy wall & doorway!
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.80;
    rect(nctx, ox + 7, winY + 2, 12, leftWinH - 3, PAL.winNightMid);
    rect(nctx, ox + 21, winY + 2, 10, leftWinH - 3, PAL.winNightHi);
    rect(nctx, ox + 33, winY + 2, 11, leftWinH - 3, PAL.winNightMid);
    // Warm soft doorway glow preserving the glowing cedar calligraphy wall & red seal!
    nctx.globalAlpha = 0.48;
    rect(nctx, dX + 2, winY + 9, dW - 4, winH - 10, PAL.winNightMid);
    nctx.globalAlpha = 0.96;
    rect(nctx, woodX + 2, winY + 12, 3, 4, '#ffffff');
    rect(nctx, woodX + 2, winY + 17, 3, 4, '#76ff33');
    rect(nctx, woodX + 6, winY + 12, 4, 2, '#ffffff');
    rect(nctx, woodX + 6, winY + 15, 4, 2, '#ffffff');
    rect(nctx, woodX + 6, winY + 18, 4, 4, '#ffffff');
    rect(nctx, woodX + 8, winY + 23, 2, 2, '#ff4040');
    nctx.globalAlpha = 0.78;
    rect(nctx, rwX + 1, winY + 2, rwW - 2, leftWinH - 3, PAL.winNightMid);
    nctx.globalAlpha = 0.42;
    rect(nctx, dX, oy + fh - 3, dW, 4, PAL.winNightHi);
    nctx.restore();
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
 * 3. CAFFE STRADA (2300 College Ave — Icy-Blue Mansard Pavilion & Patio!)
 * ========================================================================== */

function bakeCaffeStrada(b) {
  // Footprint: (103, 88, w=7, h=5) -> 112x80 px; doorTile: (106, 93) -> doorCx = ox + 56 (center!)
  const g = makeBuildingCanvases(b, 32, 10, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 5, oy + fh - 12, fw + 10, 16, 0.28);

  // --- ICONIC STEEP PALE ICY-BLUE STANDING-SEAM MANSARD PAVILION ROOF! ---
  // Directly matches corner_01.jpg, side_01.jpg, detail_01.jpg!
  const roofX = ox + 4;
  const roofW = fw - 8; // 104px
  const roofY = oy - 24; // 8px from canvas top (room for Victorian cresting at y=3..7!)
  const roofH = 31;
  const insetTop = 10;

  for (let row = 0; row < roofH; row++) {
    const t = row / (roofH - 1);
    const ins = Math.round(insetTop * (1 - t));
    const rx = roofX + ins;
    const rw = roofW - ins * 2;
    const py = roofY + row;
    px(ctx, rx - 1, py, '#526570');
    px(ctx, rx + rw, py, '#526570');
    // Left sunlit icy-blue metal slope + right slightly cooler silver-blue facet
    const splitX = rx + Math.floor(rw * 0.72);
    rect(ctx, rx, py, splitX - rx, 1, row === 0 ? '#eef7fa' : '#cce0e8');
    rect(ctx, splitX, py, rx + rw - splitX, 1, '#a9c2cc');
  }
  // Crisp angled standing-seam ribs converging upward toward the ridge!
  for (let i = 1; i <= 11; i++) {
    const u = i / 12;
    const tx = Math.round(roofX + insetTop + (roofW - insetTop * 2) * u);
    const bx = Math.round(roofX + roofW * u);
    drawPixelLine(ctx, tx, roofY + 1, bx, roofY + roofH - 1, u < 0.72 ? '#9db6c2' : '#7f99a6', 1);
    drawPixelLine(ctx, tx + 1, roofY + 1, bx + 1, roofY + roofH - 1, u < 0.72 ? '#e3f1f7' : '#bfd5de', 1);
  }
  // White cornice cap along top of Mansard + ORNATE VICTORIAN IRON CRESTING FINIALS (detail_01.jpg!)
  const topX = roofX + insetTop;
  const topW = roofW - insetTop * 2;
  rect(ctx, topX - 1, roofY - 1, topW + 2, 2, '#f5f2e6');
  rect(ctx, topX, roofY - 2, topW, 1, '#788891');
  // Delicate lacy white/cream Victorian finials along top ridge
  for (let fx = topX + 1; fx <= topX + topW - 1; fx += 4) {
    rect(ctx, fx, roofY - 6, 1, 4, '#f5f2e6');
    px(ctx, fx, roofY - 7, '#ffffff');
    if (fx + 2 < topX + topW) px(ctx, fx + 2, roofY - 4, '#d8e0e3');
  }
  rect(ctx, topX, roofY - 3, topW, 1, '#d8e0e3');

  // --- CREAM-WHITE DENTIL CORNICE + WARM GOLDEN RECESSED PAVILION SOFFIT ---
  const corY = oy + 7;
  drawCornice(ctx, ox - 2, corY, fw + 4, 6, {
    hi: '#fffdf5',
    mid: '#f2ead8',
    dark: '#bfb5a0',
    outline: '#5a6369',
    dentils: true,
  });
  // Warm golden-butter pavilion ceiling soffit (glows golden-amber at night in detail_01.jpg!)
  rect(ctx, ox + 1, corY + 6, fw - 2, 6, '#dbbf76');
  rect(ctx, ox + 1, corY + 6, fw - 2, 2, '#b89b54'); // recessed shadow
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.72;
    rect(nctx, ox + 2, corY + 6, fw - 4, 6, PAL.winNightMid);
    rect(nctx, ox + 6, corY + 7, fw - 12, 3, PAL.winNightCore);
    nctx.restore();
  }

  // --- STOREFRONT GLASS WALL BEHIND OPEN PAVILION (front_02.jpg) ---
  const wallY = corY + 12; // oy + 19
  const wallH = fh - 38;   // 42px
  box(ctx, ox + 4, wallY, fw - 8, wallH, '#6b757a', '#444d52');

  // Tall full-height slate-gray framed café windows left & right of center entrance
  const leftWinXs = fw >= 108 ? [ox + 8, ox + 24] : [ox + 8, ox + 22];
  const rightWinXs = fw >= 108 ? [ox + fw - 38, ox + fw - 22] : [ox + fw - 23];
  const cafeWinW = fw >= 108 ? 14 : 13;
  for (const wx of [...leftWinXs, ...rightWinXs]) {
    drawWindow(ctx, nctx, wx, wallY + 4, cafeWinW, wallH - 7, {
      frame: '#808b91',
      sill: '#596369',
      mullions: false,
      warmColor: PAL.winNightHi,
    });
    // Warm sunlit coffeehouse interior shelf/counter hint
    rect(ctx, wx + 2, wallY + wallH - 12, cafeWinW - 4, 6, '#87623e');
  }

  // CENTER TRANSOM WITH ICONIC DEEP FOREST-GREEN "strada" PLAQUE (front_02.jpg & side_01.jpg!)
  const trX = doorCx - 16; // ox + 40
  box(ctx, trX, wallY + 2, 32, 14, '#d9d4c5', '#5d676d');
  // Thin crimson accent rule above dark forest-green "strada" sign
  rect(ctx, trX + 4, wallY + 4, 24, 1, '#c43e33');
  box(ctx, trX + 3, wallY + 5, 26, 9, '#1f422b', '#142c1d');
  drawCenteredPixelText(ctx, 'STRADA', trX + 3, wallY + 7, 26, PAL.creamHi, 1);
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.92;
    rect(nctx, trX + 4, wallY + 6, 24, 7, '#275236');
    drawCenteredPixelText(nctx, 'STRADA', trX + 3, wallY + 7, 26, PAL.winNightCore, 1);
    nctx.restore();
  }

  // Open Black-Framed French Double Doors centered on doorCx (front_02.jpg!)
  const dX = doorCx - 12;
  const dY = wallY + 16;
  const dH = wallH - 16;
  box(ctx, dX, dY, 24, dH, '#593d26', '#212629');
  // Warm golden espresso bar & pastry display inside!
  rect(ctx, dX + 4, dY + 2, 16, dH - 3, '#c78c44');
  rect(ctx, dX + 5, dY + 3, 14, 5, '#f2cc72'); // warm menu board behind counter
  rect(ctx, dX + 5, dY + dH - 8, 14, 6, '#7a4b26'); // espresso counter
  rect(ctx, dX + 12, dY + dH - 11, 5, 3, '#d9532f'); // red Italian espresso machine!
  // Black French door leaves propped open left & right
  box(ctx, dX - 2, dY + 1, 6, dH - 1, '#2a3034', '#171a1c');
  rect(ctx, dX - 1, dY + 3, 4, 9, '#5e7d91');
  box(ctx, dX + 20, dY + 1, 6, dH - 1, '#2a3034', '#171a1c');
  rect(ctx, dX + 21, dY + 3, 4, 9, '#5e7d91');
  if (nctx) {
    rect(nctx, dX + 4, dY + 2, 16, dH - 2, PAL.winNightHi);
    rect(nctx, dX + 6, dY + 4, 12, dH - 6, PAL.winNightCore);
  }

  // --- ICONIC SLATE-GRAY PAVILION COLUMNS + CREAM-WHITE CURVED ARCH BRACES! ---
  const colXs = [ox + 2, doorCx - 19, doorCx + 15, ox + fw - 7];
  const colTop = corY + 11;
  const colBot = oy + fh - 12;
  for (const cx0 of colXs) {
    // Slate-gray square column shaft
    box(ctx, cx0, colTop, 5, colBot - colTop, '#808b91', '#495257');
    rect(ctx, cx0 + 1, colTop + 1, 2, colBot - colTop - 2, '#9ba6ad');
    // Cream-white collar cap
    rect(ctx, cx0 - 1, colTop, 7, 2, '#f5efe0');
    // Graceful cream-white curved arch braces curving left & right up into cornice!
    if (cx0 > ox + 4) {
      drawPixelLine(ctx, cx0 - 1, colTop + 8, cx0 - 7, colTop + 1, '#f2ead8', 2);
      drawPixelLine(ctx, cx0 - 1, colTop + 9, cx0 - 7, colTop + 2, '#b8b09e', 1);
    }
    if (cx0 < ox + fw - 10) {
      drawPixelLine(ctx, cx0 + 5, colTop + 8, cx0 + 11, colTop + 1, '#f2ead8', 2);
      drawPixelLine(ctx, cx0 + 5, colTop + 9, cx0 + 11, colTop + 2, '#b8b09e', 1);
    }
  }

  // --- FAMOUS OPEN-AIR PATIO, BOXWOOD HEDGES, RAILINGS & ROUND BISTRO TABLES ---
  const patY = oy + fh - 20;
  // Warm tiled patio floor deck
  box(ctx, ox, patY, fw, 17, '#c7b89c', '#6e6556');
  rect(ctx, ox + 2, patY + 1, fw - 4, 2, '#ded2ba');
  // Center white granite entry steps aligned cleanly to doorCx (side_01.jpg!)
  drawStairs(ctx, doorCx - 13, oy + fh - 9, 26, 3, {
    stepDepth: 3,
    treadHi: PAL.graniteHi,
    treadLight: PAL.graniteLight,
    riser: PAL.graniteDark,
  });

  // Slate-gray patio wooden balustrades w/ white ball-finial posts (front_01 & patio_01!)
  const leftRailW = Math.max(12, doorCx - 16 - (ox + 4));
  const rightRailX = doorCx + 15;
  const rightRailW = Math.max(10, ox + fw - 4 - rightRailX);
  for (const [rx, rw] of [[ox + 4, leftRailW], [rightRailX, rightRailW]]) {
    rect(ctx, rx, patY + 4, rw, 2, '#8b969c');
    for (let px0 = rx + 2; px0 < rx + rw - 1; px0 += 4) {
      rect(ctx, px0, patY + 6, 1, 7, '#6b757a');
    }
  }
  // Cute round wooden bistro tables placed clearly in sunny patio bays between hedges & steps!
  const hedgeW = fw >= 108 ? 24 : 18;
  const bistroXs = fw >= 108 ? [ox + 30, ox + fw - 32] : [ox + 26, doorCx + 20];
  for (const tx0 of bistroXs) {
    rect(ctx, tx0, patY + 8, 2, 6, '#383d42');
    pixelEllipse(ctx, tx0 + 1, patY + 7, 5.5, 2.5, PAL.outWood);
    pixelEllipse(ctx, tx0 + 1, patY + 6, 4.5, 2.0, PAL.woodLight);
    px(ctx, tx0, patY + 5, '#ffffff');     // ceramic latte cup
    px(ctx, tx0 + 3, patY + 6, '#e6b873'); // croissant!
  }

  // Tall iconic manicured BOXWOOD HEDGES flanking left & right patio edges (side_01.jpg!)
  for (const [hx, hw] of [[ox - 2, hedgeW], [ox + fw - hedgeW + 2, hedgeW]]) {
    box(ctx, hx, patY + 2, hw, 15, PAL.oakMid, PAL.outLeaf);
    rect(ctx, hx + 1, patY + 3, hw - 2, 3, PAL.oakHi);
    rect(ctx, hx + 1, patY + 13, hw - 2, 3, PAL.oakDeep);
    // Crisp leafy boxwood pixel texture
    for (let py = patY + 4; py < patY + 15; py += 2) {
      for (let px0 = hx + 2; px0 < hx + hw - 2; px0 += 3) {
        const r = hash2D(px0, py, 2300);
        if (r < 0.35) px(ctx, px0, py, PAL.oakHi);
        else if (r > 0.68) px(ctx, px0, py, PAL.oakDark);
      }
    }
    // Weathered gray timber planter curb along sidewalk
    box(ctx, hx, patY + 14, hw, 4, '#8a857a', '#4f4c45');
    rect(ctx, hx + 1, patY + 15, hw - 2, 1, '#a8a296');
  }

  // Lush overhanging sunlit tree foliage framing upper-left corner (front_01.jpg & corner_01.jpg!)
  drawIvyCluster(ctx, ox - 5, oy + 1, 24, 16, 2301, false);
  drawIvyCluster(ctx, ox + fw - 15, oy + 4, 18, 12, 2302, false);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 4. GYPSY'S TRATTORIA ITALIANA (2519A Durant — Green Awning & Tricolor Neon!)
 * ========================================================================== */

function bakeGypsys(b) {
  // Footprint: (81, 88, w=6, h=5) -> 96x80 px; doorTile: (84, 93) -> doorCx = ox + 56
  const g = makeBuildingCanvases(b, 20, 8, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 4, oy + fh - 12, fw + 8, 16, 0.28);

  // Low-slung Durant Center rear roof fascia & hint of cedar food-court rafters on right (front_01/02)
  drawFlatRoofDeck(ctx, ox + 2, oy - 8, fw - 4, 10, {
    deck: '#7d7870',
    parapet: '#c9b8a0',
    parapetShade: '#8a7c69',
    outline: PAL.outWarm,
    penthouse: false,
  });

  // --- ICONIC HUGE HUNTER-GREEN SLOPED "DURANT CENTER / GYPSY'S" AWNING! ---
  // Directly matches front_01.jpg, front_02.jpg, side_01.jpg!
  const awTopY = oy;
  const awSlopeH = 22;
  const awValH = 9;
  for (let row = 0; row < awSlopeH; row++) {
    const t = row / (awSlopeH - 1);
    const flare = Math.round(t * 3);
    const rx = ox - flare;
    const rw = fw + flare * 2;
    const col = row < 3 ? '#299467' : row < 16 ? '#1c7c54' : '#166b47';
    px(ctx, rx - 1, awTopY + row, '#0d3d28');
    px(ctx, rx + rw, awTopY + row, '#0d3d28');
    rect(ctx, rx, awTopY + row, rw, 1, col);
    // Subtle vertical canvas seam lines
    for (let sx = rx + 12; sx < rx + rw - 10; sx += 18) {
      px(ctx, sx, awTopY + row, '#125438');
    }
  }
  rect(ctx, ox - 1, awTopY - 1, fw + 2, 1, '#0d3d28');

  // Centered WHITE OVAL "DURANT CENTER" crest badge on green awning slope!
  const crestCx = ox + (fw >> 1);
  const crestCy = awTopY + 11;
  pixelEllipse(ctx, crestCx, crestCy, 19, 8.2, '#ffffff');
  pixelEllipse(ctx, crestCx, crestCy, 17, 6.8, '#1c7c54');
  pixelEllipse(ctx, crestCx, crestCy, 16, 5.8, '#ffffff');
  pixelEllipse(ctx, crestCx, crestCy, 14.8, 4.8, '#1a704b');
  drawCenteredPixelText(ctx, 'DURANT', crestCx - 14, crestCy - 2, 28, '#ffffff', 1);

  // Straight vertical lower awning valance with bold white "GYPSY'S TRATTORIA"!
  const valY = awTopY + awSlopeH;
  box(ctx, ox - 3, valY, fw + 6, awValH, '#146141', '#0c3b27');
  drawCenteredPixelText(ctx, "GYPSY'S TRATTORIA", ox - 2, valY + 2, fw + 4, '#ffffff', 1, '#0c3b27');
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.72;
    drawCenteredPixelText(nctx, "GYPSY'S TRATTORIA", ox - 2, valY + 2, fw + 4, '#e6fff0', 1);
    nctx.restore();
  }

  // --- BOLD ORANGE-RED PAINTED FASCIA BEAM UNDER AWNING (front_01.jpg!) ---
  const beamY = valY + awValH; // oy + 31
  box(ctx, ox, beamY, fw, 5, '#d94e32', PAL.outBrick);
  rect(ctx, ox + 1, beamY + 1, fw - 2, 1, '#f06e51');
  drawEavesShadow(ctx, ox, beamY + 5, fw, 3);

  // --- DARK CHARCOAL-FRAMED STOREFRONT WINDOWS & ENTRANCE (oy + 36 .. oy + fh - 3) ---
  const stY = beamY + 5;
  const stH = oy + fh - 3 - stY; // 41px
  box(ctx, ox, stY, fw, stH, '#25292e', '#171a1e');

  // Low light-gray concrete sidewalk curb base
  rect(ctx, ox + 1, oy + fh - 8, fw - 2, 5, '#b5b2a8');
  rect(ctx, ox + 1, oy + fh - 8, fw - 2, 1, '#d6d2c7');

  // Wide left-center Italian Trattoria display window (`ox + 4 .. ox + 46`)
  const winX = ox + 4;
  const winW = 42;
  const winH = stH - 7;
  box(ctx, winX, stY + 2, winW, winH, '#2d2420', '#181c20');
  // Draped cream curtain valances along top of window (front_01.jpg!)
  for (let cx0 = winX + 2; cx0 < winX + winW - 3; cx0 += 10) {
    pixelEllipse(ctx, cx0 + 4, stY + 4, 5.5, 3.2, '#cfc3ab');
    pixelEllipse(ctx, cx0 + 4, stY + 3, 4.5, 2.2, '#e6dcc5');
  }
  // Warm amber interior trattoria back glow
  rect(ctx, winX + 2, stY + 8, winW - 4, winH - 14, '#473024');
  // ICONIC ITALIAN TRICOLOR NEON SIGN INSIDE WINDOW (detail_01.jpg & front_01.jpg!)
  // Bright neon GREEN top, WHITE middle, RED bottom + curved green & red neon arcs!
  const nx = winX + 6;
  const ny = stY + 10;
  // Curved concentric neon green & red arcs on right
  pixelEllipse(ctx, nx + 23, ny + 6, 8, 7, '#29e862');
  pixelEllipse(ctx, nx + 22, ny + 6, 6.8, 5.8, '#473024');
  pixelEllipse(ctx, nx + 22, ny + 6, 5.2, 4.5, '#ff4848');
  pixelEllipse(ctx, nx + 21, ny + 6, 4.0, 3.4, '#473024');
  // Neon lettering bars (Green "GYPSY'S" / White "TRATTORIA" / Red "ITALIANA")
  rect(ctx, nx, ny + 2, 18, 2, '#3dff77');
  rect(ctx, nx, ny + 5, 21, 2, '#ffffff');
  rect(ctx, nx, ny + 8, 18, 2, '#ff4d4d');
  // Tiny blue/red "OPEN" neon sign on far left
  box(ctx, winX + 3, stY + 13, 8, 5, '#1d2d4a', '#4ca6ff');
  rect(ctx, winX + 4, stY + 15, 6, 1, '#ff5959');
  // Colorful illustrated pasta-dish photo strip along bottom window sill (front_01.jpg!)
  rect(ctx, winX + 2, stY + winH - 6, winW - 4, 5, '#e8dfc8');
  for (let px0 = winX + 3; px0 < winX + winW - 4; px0 += 6) {
    rect(ctx, px0, stY + winH - 5, 4, 3, (px0 % 12 === 0) ? '#d95432' : '#4fa34d');
  }
  // Vertical window mullion
  rect(ctx, winX + 20, stY + 2, 2, winH, '#1e2226');

  // --- MAIN ENTRANCE DOORWAY ALIGNED TO doorCx (ox + 56) ---
  const dX = doorCx - 9; // ox + 47
  const dW = 19;
  drawDoor(ctx, nctx, dX, stY + 3, dW, stH - 4, {
    frame: '#181c20',
    panel: '#2f353b',
    doubleDoor: true,
    steps: true,
    warmColor: PAL.winNightGlow,
  });

  // Right window bay + Durant Food Court orange/green directory sign hint (`ox + 68 .. ox + fw - 3`)
  const rwX = dX + dW + 2; // ox + 68
  const rwW = ox + fw - 3 - rwX; // 25px
  box(ctx, rwX, stY + 2, rwW, winH, '#362721', '#181c20');
  // Draped valance + "PIZZA" glow + mini colorful food court directory board
  pixelEllipse(ctx, rwX + rwW * 0.5, stY + 4, 9, 3, '#ded3bc');
  rect(ctx, rwX + 3, stY + 10, rwW - 6, 2, '#ff8e47');
  rect(ctx, rwX + 2, stY + winH - 6, rwW - 4, 5, '#e8dfc8');
  // Mini Durant Center orange-and-green tenant board at right corner (front_01.jpg!)
  box(ctx, ox + fw - 11, oy + fh - 19, 12, 16, '#22262b', PAL.outWarm);
  for (let row = 0; row < 4; row++) {
    rect(ctx, ox + fw - 10, oy + fh - 18 + row * 3, 10, 2, (row & 1) === 0 ? '#eb7328' : '#3ca856');
  }

  // Radiant neon & warm trattoria night illumination!
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.72;
    rect(nctx, winX + 2, stY + 6, winW - 4, winH - 8, PAL.winNightGlow);
    rect(nctx, rwX + 2, stY + 6, rwW - 4, winH - 8, PAL.winNightMid);
    nctx.globalAlpha = 1.0;
    // Crisp glowing Italian tricolor neon!
    pixelEllipse(nctx, nx + 23, ny + 6, 8, 7, '#3dff77');
    pixelEllipse(nctx, nx + 22, ny + 6, 6.2, 5.2, '#473024');
    pixelEllipse(nctx, nx + 22, ny + 6, 5.0, 4.3, '#ff4d4d');
    pixelEllipse(nctx, nx + 21, ny + 6, 3.6, 3.0, '#473024');
    rect(nctx, nx, ny + 2, 18, 2, '#66ff94');
    rect(nctx, nx, ny + 5, 21, 2, '#ffffff');
    rect(nctx, nx, ny + 8, 18, 2, '#ff6666');
    rect(nctx, winX + 4, stY + 15, 6, 1, '#ff6666');
    nctx.restore();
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
 * 5. MEZZO (2442 Telegraph Ave — Red Trim Stripe, Mosaic Tiles & Carrot Sign!)
 * ========================================================================== */

function bakeMezzo(b) {
  // Footprint: (69, 97, w=6, h=5) -> 96x80 px; doorTile: (72, 102) -> doorCx = ox + 56
  // Keep padSide = 6 so it sits cleanly beside Blackwell Hall without overlap!
  const g = makeBuildingCanvases(b, 24, 6, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 3, oy + fh - 12, fw + 6, 16, 0.26);

  // --- UPPER 2ND-STORY TELEGRAPH FACADE (front_02.jpg, side_01.jpg, street_01.jpg) ---
  // Warm sage-olive architectural stucco with vertical terracotta-red window fins!
  const upY = oy - 18;
  const upH = 26;
  box(ctx, ox, upY, fw, upH, '#9ca392', PAL.outStone);
  drawStuccoWall(ctx, ox + 1, upY + 1, fw - 2, upH - 2, '#9ca392', '#b0b8a6', '#848c7b', 2442);
  // Crisp off-white architectural left panel block (front_02.jpg!)
  rect(ctx, ox + 1, upY + 1, 26, upH - 2, '#e6e3d8');
  rect(ctx, ox + 27, upY + 1, 1, upH - 2, '#7d8277');

  // Narrow tall modern upper windows flanked by bright terracotta-red vertical trim fins!
  for (const [wx, hasRedFin] of [[ox + 8, false], [ox + 36, true], [ox + 56, false], [ox + 76, true]]) {
    if (hasRedFin) {
      rect(ctx, wx - 3, upY + 4, 3, 18, '#d14b3c');
      rect(ctx, wx - 3, upY + 4, 1, 18, '#eb6859');
    }
    drawDormWindow(ctx, nctx, wx, upY + 4, 10, 18, {
      frame: '#43484f',
      lit: hash2D(wx, upY, 2442) > 0.25,
      warmColor: PAL.winNightHi,
    });
  }

  // --- ICONIC BOLD CONTINUOUS TERRACOTTA-RED HORIZONTAL FASCIA STRIPE! ---
  const stripeY = oy + 8;
  box(ctx, ox - 1, stripeY, fw + 2, 6, '#cf4738', PAL.outBrick);
  rect(ctx, ox, stripeY + 1, fw, 1, '#eb6759');
  drawEavesShadow(ctx, ox, stripeY + 6, fw, 2);

  // --- GROUND-FLOOR DARK CHARCOAL-SLATE SURROUND (front_01/02 & side_01) ---
  const gfY = stripeY + 6; // oy + 14
  const gfH = oy + fh - 3 - gfY; // 63px
  box(ctx, ox, gfY, fw, gfH, '#4b5057', PAL.outSlate);
  rect(ctx, ox + 1, gfY + 1, fw - 2, 2, '#626870');

  // Upper bright transom window strip (`y = gfY + 5 .. gfY + 14`)
  const trY = gfY + 5;
  for (const [tx, tw] of [[ox + 4, 38], [ox + 45, 22], [ox + 70, 22]]) {
    box(ctx, tx, trY, tw, 9, '#b8d4e3', '#33373d');
    rect(ctx, tx + 1, trY + 1, tw - 2, 2, '#eef7fc');
    for (let mx = tx + 10; mx < tx + tw - 4; mx += 11) {
      rect(ctx, mx, trY + 1, 2, 7, '#d6d4cc');
    }
    if (nctx) {
      rect(nctx, tx + 1, trY + 1, tw - 2, 7, PAL.winNightHi);
    }
  }

  // Slatted Steel-and-Timber Canopy Pergola hung by Crisp Diagonal Tension Cables (front_01 & front_02!)
  const canY = trY + 9; // gfY + 14
  // Diagonal steel tension rods up to charcoal frieze
  for (const cx0 of [ox + 10, ox + 36, ox + 56, ox + 80]) {
    drawPixelLine(ctx, cx0, gfY + 3, cx0 - 6, canY, '#d8dfe6', 1);
    drawPixelLine(ctx, cx0, gfY + 3, cx0 + 6, canY, '#d8dfe6', 1);
  }
  box(ctx, ox - 1, canY, fw + 2, 5, '#9ea6b0', '#3a4047');
  rect(ctx, ox, canY + 1, fw, 1, '#dce3eb');
  // Slatted pergola ribs
  for (let sx = ox + 3; sx < ox + fw - 2; sx += 5) {
    rect(ctx, sx, canY + 2, 2, 2, '#636a73');
  }
  drawEavesShadow(ctx, ox, canY + 5, fw, 3);

  // --- SUNNY STOREFRONT WINDOWS + BRONZE LOUVERS + PATCHWORK MOSAIC TILE BASE ---
  const winY = canY + 6;
  const mosaicY = oy + fh - 15;
  const winH = mosaicY - winY;

  for (const [wx, ww] of [[ox + 4, 38], [ox + 70, 22]]) {
    box(ctx, wx, winY, ww, winH, '#4f6e80', '#33373d');
    // Warm sunlit dining interior behind glass
    rect(ctx, wx + 2, winY + 2, ww - 4, 9, '#7395a8');
    rect(ctx, wx + 2, winY + 11, ww - 4, winH - 13, '#705841');
    // Vertical glass mullions
    if (ww > 24) {
      rect(ctx, wx + 13, winY + 1, 2, winH - 2, '#c9c6bc');
      rect(ctx, wx + 25, winY + 1, 2, winH - 2, '#c9c6bc');
    }
    // Signature horizontal dark-bronze slatted window screens across lower half (front_01/02!)
    for (let ly = winY + 10; ly < mosaicY - 1; ly += 3) {
      rect(ctx, wx + 1, ly, ww - 2, 1, '#5c4b3c');
      rect(ctx, wx + 1, ly + 1, ww - 2, 1, '#3b3027');
    }
    if (nctx) {
      nctx.save();
      nctx.globalAlpha = 0.68;
      rect(nctx, wx + 2, winY + 2, ww - 4, winH - 4, PAL.winNightHi);
      // Re-stamp warm backlit slatted blind shadow bars on night overlay
      nctx.globalAlpha = 0.45;
      for (let ly = winY + 10; ly < mosaicY - 1; ly += 3) {
        rect(nctx, wx + 1, ly, ww - 2, 1, PAL.outWarm);
      }
      nctx.restore();
    }

    // SIGNATURE MEZZO GEOMETRIC PATCHWORK MOSAIC TILE BASE (cream, ochre-gold & terracotta-red!)
    const tileCols = ['#f0e6ce', '#e3be68', '#d9ceb4', '#e8c976', '#d44c3b'];
    box(ctx, wx, mosaicY, ww, 12, '#ede3cb', '#43474d');
    for (let row = 0; row < 3; row++) {
      const ty = mosaicY + 1 + row * 3;
      for (let col = 0; col < ww - 2; col += 5) {
        const idx = Math.floor(hash2D(wx + col, ty, 2443) * 10);
        const c = idx === 0 ? tileCols[4] : tileCols[idx % 4];
        rect(ctx, wx + 1 + col, ty, Math.min(4, ww - 2 - col), 2, c);
      }
    }
  }

  // --- RECESSED WARM CEDAR ENTRYWAY ALIGNED TO doorCx (ox + 56, front_01.jpg!) ---
  const entX = doorCx - 11; // ox + 45
  const entW = 22;
  // Warm redwood/cedar portal soffit & side reveals
  box(ctx, entX, winY, entW, oy + fh - 3 - winY, '#8a5228', '#33373d');
  rect(ctx, entX + 1, winY + 1, entW - 2, 4, '#a66836'); // warm cedar ceiling reveal
  px(ctx, doorCx, winY + 2, PAL.creamHi);               // recessed entry downlight
  // Open silver-framed glass double doors showing warm glowing Mezzo salad bar!
  const dX = entX + 2;
  const dW = entW - 4;
  const dY = winY + 5;
  const dH = oy + fh - 3 - dY;
  box(ctx, dX, dY, dW, dH, '#59422e', '#b8c0c7');
  rect(ctx, dX + 2, dY + 2, dW - 4, dH - 4, '#9c6b3b'); // warm wood counter inside
  rect(ctx, dX + 3, dY + 3, dW - 6, 4, '#e8d4a2');      // lit menu / kitchen shelf
  rect(ctx, dX + 5, dY + 2, 2, 2, '#22262b');           // black industrial pendant lamp
  rect(ctx, dX + dW - 7, dY + 2, 2, 2, '#22262b');
  // Glass door edges swung open + cute wooden sandwich A-frame stool on right (front_01.jpg!)
  rect(ctx, dX, dY, 2, dH, '#dce3eb');
  rect(ctx, dX + dW - 2, dY, 2, dH, '#dce3eb');
  box(ctx, dX + dW - 4, oy + fh - 10, 5, 7, '#deb578', PAL.outWood);
  // Concrete sidewalk threshold
  rect(ctx, entX, oy + fh - 3, entW, 2, PAL.graniteLight);

  if (nctx) {
    rect(nctx, dX + 2, dY + 2, dW - 4, dH - 3, PAL.winNightHi);
    rect(nctx, dX + 4, dY + 4, dW - 8, dH - 7, PAL.winNightCore);
    drawWarmGlow(nctx, doorCx, winY + 3, 5, 3, PAL.winNightCore, 0.75);
    nctx.save();
    nctx.globalAlpha = 0.48;
    rect(nctx, entX, oy + fh - 3, entW, 4, PAL.winNightHi);
    nctx.restore();
  }

  // --- ICONIC HANGING ORANGE-CARROT "MEZZO" SIGN! (front_01.jpg) ---
  // Mounted prominently under the slatted canopy at left-center so it pops instantly!
  const sgX = ox + 10;
  const sgY = canY + 3;
  const sgW = 33;
  const sgH = 15;
  drawEavesShadow(ctx, sgX + 1, sgY + sgH, sgW - 1, 2);
  box(ctx, sgX, sgY, sgW, sgH, '#d8d4c8', '#524f49');
  // Subtle horizontal weathered-wood plank texture on sign face
  rect(ctx, sgX + 1, sgY + 4, sgW - 2, 1, '#c4bfb2');
  rect(ctx, sgX + 1, sgY + 9, sgW - 2, 1, '#c4bfb2');
  // Leafy GREEN carrot greens on left + bright ORANGE horizontal carrot body!
  rect(ctx, sgX + 3, sgY + 3, 3, 5, '#2c8a36');
  px(ctx, sgX + 2, sgY + 2, '#3db048');
  px(ctx, sgX + 2, sgY + 7, '#3db048');
  px(ctx, sgX + 5, sgY + 2, '#3db048');
  // Bright orange tapering carrot silhouette!
  rect(ctx, sgX + 6, sgY + 3, 13, 5, '#f07824');
  rect(ctx, sgX + 19, sgY + 4, 7, 3, '#f07824');
  rect(ctx, sgX + 26, sgY + 5, 4, 2, '#eb6a15');
  rect(ctx, sgX + 7, sgY + 3, 10, 1, '#ffa04d'); // carrot highlight
  // Crisp green "MEZZO" lettering directly beneath carrot!
  drawCenteredPixelText(ctx, 'MEZZO', sgX + 6, sgY + 9, 25, '#25782e', 1);
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.85;
    rect(nctx, sgX + 1, sgY + 1, sgW - 2, sgH - 2, '#f0ebd8');
    rect(nctx, sgX + 3, sgY + 3, 3, 5, '#3cc448');
    rect(nctx, sgX + 6, sgY + 3, 13, 5, '#ff8d33');
    rect(nctx, sgX + 19, sgY + 4, 7, 3, '#ff8d33');
    drawCenteredPixelText(nctx, 'MEZZO', sgX + 6, sgY + 9, 25, '#25782e', 1);
    nctx.restore();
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
 * 6. LA VAL'S PIZZA (1834 Euclid Ave — Mustard/Apricot & Beer-Mug Art Nouveau!)
 * ========================================================================== */

function bakeLavalsPizza(b) {
  // Footprint: (67, 8, w=7, h=5) -> 112x80 px; doorTile: (70, 13) -> doorCx = ox + 56 (center!)
  const g = makeBuildingCanvases(b, 30, 10, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 4, oy + fh - 12, fw + 8, 16, 0.28);

  // --- HISTORIC 2ND STORY (Warm Mustard-Ochre Stucco & Terracotta Eaves Brackets, front_01.jpg!) ---
  drawTiledRoof(ctx, ox - 2, oy - 26, fw + 4, 9, 'terracotta', 4);
  const upY = oy - 17;
  const upH = 22;
  box(ctx, ox, upY, fw, upH, '#cca94e', PAL.outWarm);
  drawStuccoWall(ctx, ox + 1, upY + 1, fw - 2, upH - 2, '#cca94e', '#dec068', '#b08d3a', 1834);
  // Warm terracotta rafter brackets beneath roof eaves
  for (let bx = ox + 4; bx < ox + fw - 4; bx += 9) {
    rect(ctx, bx, upY + 1, 2, 3, '#8f4c2a');
  }
  // Paired vintage double-hung 2nd-floor windows (4 pairs across Euclid facade!)
  for (const wx of [ox + 8, ox + 32, ox + 64, ox + 88]) {
    drawWindow(ctx, nctx, wx, upY + 5, 14, 14, {
      frame: '#7d6230',
      sill: '#b58d3e',
      lit: hash2D(wx, upY, 1834) > 0.25,
      warmColor: PAL.winNightMid,
    });
  }

  // --- BURNT-APRICOT / PUMPKIN-TERRACOTTA CLASSICAL ENTABLATURE & CORNICE (front_01 & side_01!) ---
  const frY = oy + 5;
  drawCornice(ctx, ox - 2, frY, fw + 4, 5, {
    hi: '#e69b65',
    mid: '#cc7c47',
    dark: '#995328',
    outline: PAL.outWood,
    dentils: true,
  });
  box(ctx, ox, frY + 5, fw, 9, '#cc7c47', PAL.outWood);
  rect(ctx, ox + 1, frY + 6, fw - 2, 2, '#df935c');
  // Ornate carved corbel consoles on left & right piers (side_01.jpg!)
  for (const cx0 of [ox + 2, ox + fw - 8]) {
    box(ctx, cx0, frY + 5, 6, 9, '#b86837', PAL.outWood);
    rect(ctx, cx0 + 1, frY + 6, 2, 6, '#e39b66');
  }
  // Vintage silver gooseneck wall downlights mounted along cornice (front_01.jpg!)
  for (const lx of [ox + 26, ox + 56, ox + 86]) {
    rect(ctx, lx, frY - 2, 2, 3, '#8a949c');
    rect(ctx, lx - 2, frY + 1, 5, 2, '#d8e0e6');
    if (nctx) drawWarmGlow(nctx, lx, frY + 5, 7, 4, PAL.winNightHi, 0.50);
  }

  // --- GROUND-FLOOR DEEP BOTTLE-TEAL-GREEN HISTORIC STOREFRONT (front_01 & detail_01!) ---
  const stY = frY + 14; // oy + 19
  const stH = oy + fh - 3 - stY; // 58px
  box(ctx, ox, stY, fw, stH, '#254a47', '#132927');
  // Warm burnt-apricot brick/stucco side piers framing storefront
  rect(ctx, ox + 1, stY, 5, stH - 1, '#c47543');
  rect(ctx, ox + fw - 6, stY, 5, stH - 1, '#b06435');

  // SIGNATURE TALL MULTI-PANE SQUARE TRANSOM WINDOW GRID (front_01.jpg!)
  const trY = stY + 2;
  const trH = 14;
  box(ctx, ox + 7, trY, fw - 14, trH, '#395758', '#162e2c');
  // Fine horizontal & vertical transom muntins creating rows of small square glass panes
  rect(ctx, ox + 8, trY + 5, fw - 16, 1, '#1d3b38');
  rect(ctx, ox + 8, trY + 9, fw - 16, 1, '#1d3b38');
  for (let gx = ox + 13; gx < ox + fw - 8; gx += 6) {
    rect(ctx, gx, trY + 1, 1, trH - 2, '#1d3b38');
  }
  // Subtle sky reflection along top panes
  rect(ctx, ox + 8, trY + 1, fw - 16, 2, '#547a7a');
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.42;
    rect(nctx, ox + 8, trY + 1, fw - 16, trH - 2, PAL.winNightMid);
    nctx.restore();
  }

  // BOLD GOLDEN-YELLOW "LA VAL'S PIZZA" SIGN BEAM ACROSS STOREFRONT (front_01.jpg!)
  const signBeamY = trY + trH; // stY + 16
  box(ctx, ox + 6, signBeamY, fw - 12, 9, '#1a3836', '#102422');
  drawCenteredPixelText(ctx, "LA VAL'S PIZZA", ox + 18, signBeamY + 2, fw - 26, '#f2c849', 1, '#0d1c1b');
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.94;
    drawCenteredPixelText(nctx, "LA VAL'S PIZZA", ox + 18, signBeamY + 2, fw - 26, '#ffe066', 1);
    nctx.restore();
  }

  // --- LOWER STOREFRONT DISPLAY WINDOWS & RECESSED TEAL ENTRANCE (doorCx = ox + 56) ---
  const lwY = signBeamY + 9; // stY + 25
  const lwH = oy + fh - 3 - lwY; // 33px
  // Warm burnt-apricot kickplate base along lower walls
  rect(ctx, ox + 6, oy + fh - 10, fw - 12, 7, '#c47543');
  rect(ctx, ox + 6, oy + fh - 10, fw - 12, 1, '#e39662');

  // Left & right big cozy pizzeria windows
  for (const [wx, ww, hasOpen] of [[ox + 8, 36, false], [ox + 68, 36, true]]) {
    box(ctx, wx, lwY, ww, lwH - 7, '#3d3026', '#162e2c');
    // Warm brick-oven interior & cozy booths visible inside!
    rect(ctx, wx + 2, lwY + 2, ww - 4, lwH - 11, '#5e3d28');
    rect(ctx, wx + 2, lwY + 2, ww - 4, 3, '#3b5959'); // subtle glass top reflection
    // Mid vertical teal mullion
    rect(ctx, wx + (ww >> 1), lwY + 1, 2, lwH - 9, '#1e3e3b');
    // Golden "Happy Hour / Microbrews" lettering along lower glass (front_01.jpg!)
    rect(ctx, wx + 3, lwY + lwH - 11, ww - 6, 1, '#f2c849');
    if (hasOpen) {
      // Glowing blue-and-red "OPEN" neon sign in right window!
      box(ctx, wx + 4, lwY + 5, 11, 6, '#1f2e4d', '#54b2ff');
      rect(ctx, wx + 6, lwY + 7, 7, 2, '#ff4d4d');
    } else {
      // Cozy red-checkered pizza table & glowing oven inside left window
      rect(ctx, wx + 5, lwY + 14, 10, 5, '#c94136');
      rect(ctx, wx + 7, lwY + 12, 6, 2, '#f2c849'); // fresh pie!
    }
    if (nctx) {
      nctx.save();
      nctx.globalAlpha = 0.80;
      rect(nctx, wx + 2, lwY + 2, ww - 4, lwH - 11, PAL.winNightGlow);
      rect(nctx, wx + 4, lwY + 4, ww - 8, lwH - 15, PAL.winNightHi);
      // Preserve dark teal center mullion silhouette over glowing display glass!
      rect(nctx, wx + (ww >> 1), lwY + 1, 2, lwH - 9, '#182e2c');
      if (hasOpen) {
        nctx.globalAlpha = 1.0;
        box(nctx, wx + 4, lwY + 5, 11, 6, '#274880', '#70c8ff');
        rect(nctx, wx + 6, lwY + 7, 7, 2, '#ff6666');
      }
      nctx.restore();
    }
  }

  // Recessed Bottle-Teal Entrance Doorway aligned to doorCx = ox + 56 (detail_01.jpg!)
  const dX = doorCx - 9; // ox + 47
  drawDoor(ctx, nctx, dX, lwY, 18, lwH, {
    frame: '#142b29',
    panel: '#254c49',
    doubleDoor: false,
    steps: true,
    warmColor: PAL.winNightGlow,
  });
  // Gold "1834" arch decal on doorway glass (detail_01.jpg!)
  rect(ctx, dX + 5, lwY + 6, 8, 1, '#f5ce51');
  rect(ctx, dX + 6, lwY + 8, 6, 1, '#f5ce51');

  // --- ICONIC ART NOUVEAU BUTTER-YELLOW "LA VAL'S" SIGN + FOAMING BEER MUG TOPPER! ---
  // Directly from detail_01.jpg & side_01.jpg! Mounted prominently at upper left!
  const anX = ox - 5;
  const anY = oy + 12;
  const anW = 42;
  const anH = 15;
  // Giant golden foaming BEER MUG silhouette perched atop the Art Nouveau sign (side_01.jpg!)
  box(ctx, anX + 12, anY - 9, 12, 10, '#e8b63a', '#1c2b29');
  rect(ctx, anX + 24, anY - 7, 3, 6, '#1c2b29'); // mug handle
  rect(ctx, anX + 24, anY - 6, 2, 4, '#e8b63a');
  // Frothy white beer foam crowning the mug!
  pixelEllipse(ctx, anX + 18, anY - 9, 6.2, 2.5, '#ffffff');
  pixelEllipse(ctx, anX + 15, anY - 10, 3.5, 2.0, '#fffaf0');
  // Butter-yellow Art Nouveau framed sign box with coral-red "LA VAL'S"!
  drawEavesShadow(ctx, anX + 1, anY + anH, anW - 1, 2);
  box(ctx, anX, anY, anW, anH, '#f7dc7c', '#1c2b29');
  // Delicate dark-green Art Nouveau corner scrollwork frame
  rect(ctx, anX + 2, anY + 2, anW - 4, 1, '#264036');
  rect(ctx, anX + 2, anY + anH - 3, anW - 4, 1, '#264036');
  px(ctx, anX + 2, anY + 3, '#264036');
  px(ctx, anX + anW - 3, anY + 3, '#264036');
  // Bold CORAL-RED "LA VAL'S" lettering!
  drawCenteredPixelText(ctx, "LA VAL'S", anX + 2, anY + 5, anW - 4, '#d94545', 1);
  // Tiny signature dark-green "LA BURRITA" hanging sub-sign underneath (detail_01.jpg!)
  box(ctx, anX + 4, anY + anH, anW - 8, 6, '#1e5440', '#102e23');
  rect(ctx, anX + 8, anY + anH + 2, anW - 16, 2, '#db4d42');

  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.90;
    rect(nctx, anX + 1, anY + 1, anW - 2, anH - 2, '#ffeb94');
    drawCenteredPixelText(nctx, "LA VAL'S", anX + 2, anY + 5, anW - 4, '#d93d3d', 1);
    nctx.restore();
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
 * 7. NORTHSIDE CAFÉ (1878 Euclid Ave — 1920s Corner Parapet & Terracotta Transoms!)
 * ========================================================================== */

function bakeNorthsideCafe(b) {
  // Footprint: (79, 8, w=7, h=5) -> 112x80 px; doorTile: (82, 13) -> doorCx = ox + 56 (center!)
  const g = makeBuildingCanvases(b, 26, 10, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 4, oy + fh - 12, fw + 8, 16, 0.28);

  // --- STEPPED 1920s CREAM-PARCHMENT PARAPET FRIEZE W/ OXBLOOD COPING (front_01 & side_01!) ---
  const parY = oy - 12;
  // Higher stepped central chamfered corner parapet (`ox + 22 .. ox + fw - 22`)
  box(ctx, ox + 22, parY - 4, fw - 44, 21, '#eae3ce', '#783c38');
  rect(ctx, ox + 21, parY - 5, fw - 42, 2, '#7d3d38'); // deep oxblood-burgundy coping
  rect(ctx, ox + 22, parY - 3, fw - 44, 1, '#f7f2e4');
  // Left & right wing parapet sections
  box(ctx, ox, parY, 24, 17, '#e3dcc5', '#783c38');
  rect(ctx, ox - 1, parY - 1, 25, 2, '#7d3d38');
  box(ctx, ox + fw - 24, parY, 24, 17, '#dfd7bf', '#783c38');
  rect(ctx, ox + fw - 24, parY - 1, 25, 2, '#7d3d38');
  // Lower oxblood cornice molding belt separating parapet from storefront
  rect(ctx, ox, oy + 4, fw, 2, '#7d3d38');
  rect(ctx, ox, oy + 6, fw, 1, '#5e2c28');

  // --- MAIN SAGE-OLIVE WALL BODY (`oy + 7 .. oy + fh - 3`) ---
  const bodyY = oy + 7;
  const bodyH = oy + fh - 3 - bodyY; // 70px
  box(ctx, ox, bodyY, fw, bodyH, '#7d8a73', '#495243');

  // --- ICONIC BRIGHT TERRACOTTA-CORAL UPPER ARCHED CLERESTORY TRANSOMS! ---
  // Directly matches front_01.jpg, side_01.jpg, street_01.jpg!
  const trY = bodyY + 1;
  const trH = 22;
  // Left wing paired arched terracotta transom windows (`ox + 4 .. ox + 21`)
  box(ctx, ox + 4, trY, 17, trH - 2, '#d46342', '#7a3320');
  for (const wx of [ox + 6, ox + 13]) {
    drawWindow(ctx, nctx, wx, trY + 2, 6, trH - 6, {
      arched: true,
      frame: '#c95736',
      sill: '#a64326',
      mullions: true,
      warmColor: PAL.winNightHi,
    });
  }
  // Right wing paired arched terracotta transom windows (`ox + fw - 21 .. ox + fw - 4`)
  box(ctx, ox + fw - 21, trY, 17, trH - 2, '#c95736', '#7a3320');
  for (const wx of [ox + fw - 19, ox + fw - 12]) {
    drawWindow(ctx, nctx, wx, trY + 2, 6, trH - 6, {
      arched: true,
      frame: '#c95736',
      sill: '#a64326',
      mullions: true,
      warmColor: PAL.winNightHi,
    });
  }

  // Center bay terracotta clerestory surround (`ox + 28 .. ox + fw - 28`)
  box(ctx, ox + 28, trY, fw - 56, trH, '#d46342', '#7a3320');
  // Fine decorative dentil ticks below central transom sign (front_01.jpg!)
  for (let dx = ox + 30; dx < ox + fw - 30; dx += 3) {
    px(ctx, dx, trY + trH - 5, '#8c3720');
  }
  // Flanking narrow terracotta arched panes on left & right of center sign
  drawWindow(ctx, nctx, ox + 30, trY + 2, 6, trH - 5, { arched: true, frame: '#d46342', sill: '#9e4024', warmColor: PAL.winNightHi });
  drawWindow(ctx, nctx, ox + fw - 36, trY + 2, 6, trH - 5, { arched: true, frame: '#d46342', sill: '#9e4024', warmColor: PAL.winNightHi });

  // CENTER CORNER DARK TRANSOM SIGN WITH GOLD ARCH-SPIRE LOGO & "NORTHSIDE"!
  const nsX = ox + 38;
  const nsW = fw - 76; // 36px
  box(ctx, nsX, trY + 2, nsW, 14, '#362c2b', '#873620');
  // Iconic gold/cream Northside Café arch + spire emblem above text!
  const lCx = nsX + (nsW >> 1);
  rect(ctx, lCx - 6, trY + 7, 13, 1, '#e8cf82');
  rect(ctx, lCx - 4, trY + 6, 9, 1, '#e8cf82');
  rect(ctx, lCx - 2, trY + 5, 5, 1, '#e8cf82');
  px(ctx, lCx, trY + 4, '#fff0b3'); // spire peak!
  rect(ctx, lCx - 3, trY + 7, 7, 1, '#362c2b'); // inner arch cutout
  drawCenteredPixelText(ctx, 'NORTHSIDE', nsX + 1, trY + 9, nsW - 2, PAL.creamHi, 1);
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.90;
    rect(nctx, lCx - 4, trY + 6, 9, 1, PAL.winNightCore);
    px(nctx, lCx, trY + 4, '#ffffff');
    drawCenteredPixelText(nctx, 'NORTHSIDE', nsX + 1, trY + 9, nsW - 2, PAL.winNightCore, 1);
    nctx.restore();
  }

  // Horizontal sage-olive lintel beam separating transoms from main café storefront (front_01.jpg!)
  const lintelY = trY + trH; // oy + 30
  rect(ctx, ox + 1, lintelY, fw - 2, 4, '#8b997e');
  rect(ctx, ox + 1, lintelY, fw - 2, 1, '#a6b598');
  drawEavesShadow(ctx, ox + 1, lintelY + 4, fw - 2, 2);

  // --- FLUTED PALE BUTTER-CREAM CLASSICAL PILASTERS + OVAL MEDALLION CARTOUCHES! ---
  // Directly matches front_01.jpg & side_01.jpg!
  for (const pilX of [ox + 21, ox + fw - 28]) {
    // Ornate terracotta oval medallion cartouche up on parapet!
    box(ctx, pilX, parY - 2, 7, 10, '#8d9c82', '#525c4b');
    pixelEllipse(ctx, pilX + 3.5, parY + 3, 2.4, 3.2, '#c95842');
    px(ctx, pilX + 3, parY + 2, '#f5d482'); // golden relief rosette
    // Tall fluted pale butter-cream pilaster running full height!
    box(ctx, pilX, oy + 6, 7, bodyH + 1, '#e8cf9b', '#7a684a');
    rect(ctx, pilX + 2, oy + 7, 1, bodyH - 1, '#c9af7b'); // vertical flute 1
    rect(ctx, pilX + 4, oy + 7, 1, bodyH - 1, '#c9af7b'); // vertical flute 2
    rect(ctx, pilX + 1, oy + 7, 1, bodyH - 1, '#f7e5bc'); // sunlit highlight
  }

  // --- GROUND-FLOOR CAFÉ WINDOWS, OAK DOORWAY & ESPRESSO MOSAIC-TILE KNEE WALL ---
  const stY = lintelY + 4; // oy + 34
  const tileY = oy + fh - 17; // espresso mosaic tile base starts here!
  const winH = tileY - stY;

  // Wide café windows (left wing, left-of-door, right-of-door, right wing)
  const winBays = [
    [ox + 3, 17],
    [ox + 29, 17],
    [ox + 66, 17],
    [ox + fw - 20, 17],
  ];
  for (const [wx, ww] of winBays) {
    box(ctx, wx, stY, ww, winH, '#363b3e', '#1e2124');
    // Warm sunlit café interior + wooden chairs + copper pendant lamps!
    rect(ctx, wx + 2, stY + 2, ww - 4, winH - 4, '#4e595e');
    rect(ctx, wx + 3, stY + 3, ww - 6, 6, '#394145'); // dark upper shade blind
    // Warm wooden café chair backs visible along sill (front_01.jpg!)
    for (let cx0 = wx + 3; cx0 < wx + ww - 4; cx0 += 5) {
      rect(ctx, cx0, tileY - 7, 3, 5, '#c9934c');
    }
    // Glowing warm pendant dome inside
    rect(ctx, wx + (ww >> 1) - 2, stY + 5, 4, 2, '#d48248');
    if (nctx) {
      nctx.save();
      nctx.globalAlpha = 0.85;
      rect(nctx, wx + 2, stY + 2, ww - 4, winH - 4, PAL.winNightHi);
      rect(nctx, wx + 4, stY + 4, ww - 8, winH - 8, PAL.winNightCore);
      nctx.restore();
    }
  }

  // SIGNATURE DARK ESPRESSO-BROWN SQUARE MOSAIC-TILE KNEE WALL + BRIGHT CRIMSON STRIPE!
  // Directly from front_01.jpg & side_01.jpg!
  for (const [tx, tw] of [[ox + 1, 20], [ox + 28, 18], [ox + 66, 18], [ox + fw - 21, 20]]) {
    // Bright crimson-red ceramic trim stripe directly beneath windows!
    rect(ctx, tx, tileY, tw, 2, '#c23a32');
    rect(ctx, tx, tileY + 2, tw, 1, '#7a221d');
    // Espresso-brown grid of tiny mosaic tiles
    box(ctx, tx, tileY + 3, tw, 11, '#3d2a23', '#261915');
    for (let py = tileY + 4; py < tileY + 13; py += 2) {
      for (let px0 = tx + 1; px0 < tx + tw - 1; px0 += 2) {
        if (((px0 + py) & 2) === 0) px(ctx, px0, py, '#4f382f');
      }
    }
    // Iconic tiny cream-and-red diamond tile medallion centered in each espresso panel!
    const mCx = tx + (tw >> 1);
    const mCy = tileY + 8;
    px(ctx, mCx, mCy - 1, PAL.creamHi);
    px(ctx, mCx, mCy + 1, PAL.creamHi);
    px(ctx, mCx - 1, mCy, PAL.creamHi);
    px(ctx, mCx + 1, mCy, PAL.creamHi);
    px(ctx, mCx, mCy, '#d9483b');
  }

  // Recessed Warm Natural OAK-WOOD Glass Door aligned cleanly to doorCx = ox + 56 (front_01.jpg!)
  const dX = doorCx - 9; // ox + 47
  const dH = oy + fh - 3 - stY;
  // Shaded recessed entryway vestibule
  box(ctx, dX, stY, 18, dH, '#2f3430', '#1e2124');
  rect(ctx, dX + 1, stY + 1, 16, 6, '#50646e'); // clear glass door transom
  px(ctx, doorCx, stY + 2, PAL.creamHi);        // tiny entry ceiling light bulb
  // Natural golden-oak door frame + glass pane + "1878" glint
  drawDoor(ctx, nctx, dX + 2, stY + 7, 14, dH - 7, {
    frame: '#7d4a22',
    panel: '#b87a3d',
    doubleDoor: false,
    steps: true,
    warmColor: PAL.winNightHi,
  });
  rect(ctx, dX + 6, stY + 10, 6, 1, '#ffe082'); // golden "1878" numbers on door glass!

  // Projecting BURGUNDY-BROWN BRACKETED BLADE SIGN on right corner (front_01 & side_01!)
  const bX = ox + fw - 4;
  const bY = lintelY - 2;
  rect(ctx, bX - 2, bY, 13, 1, '#262120'); // iron hanging arm
  box(ctx, bX, bY + 1, 12, 13, '#6b423c', '#3d2420');
  rect(ctx, bX + 1, bY + 2, 10, 1, '#d9c6a3');
  // Miniature white arch logo inside blade sign
  rect(ctx, bX + 3, bY + 6, 6, 1, PAL.creamHi);
  rect(ctx, bX + 4, bY + 5, 4, 1, PAL.creamHi);
  px(ctx, bX + 6, bY + 4, PAL.calGoldHi);
  rect(ctx, bX + 2, bY + 9, 8, 1, PAL.creamHi);
  rect(ctx, bX + 3, bY + 11, 6, 1, PAL.creamMid);
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.80;
    rect(nctx, bX + 1, bY + 2, 10, 11, '#8c5a51');
    rect(nctx, bX + 3, bY + 6, 6, 1, PAL.winNightCore);
    rect(nctx, bX + 2, bY + 9, 8, 1, PAL.winNightCore);
    nctx.restore();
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
 * 8. UNIT 1 RESIDENCE HALL (2650 Haste — Warnecke X-Brace Tower + Infill Suite!)
 * ========================================================================== */

function bakeUnit1Dorm(b) {
  // Footprint: (98, 97, w=9, h=6) -> 144x96 px; doorTile: (102, 103) -> doorCx = ox + 72 (center!)
  // Calibrated padTop = 40px so roofline stays crisp & clear of Durant Ave's north curb/lampposts!
  const g = makeBuildingCanvases(b, 40, 8, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 72

  drawGroundShadow(ctx, ox - 5, oy + fh - 14, fw + 10, 18, 0.30);

  // =========================================================================
  // LEFT / CENTER: ICONIC 1959 WARNECKE HIGH-RISE TOWER (oblique_01.jpg!)
  // Pale concrete piers + EXPOSED SEISMIC X-BRACES + STEEL-BLUE SHEAR WALL +
  // FLOATING ROOFTOP CONCRETE TRELLIS CANOPY!
  // =========================================================================
  const tX = ox;
  const tW = 94;
  const tTop = oy - 30; // 10px from canvas top; canopy top = oy - 35 (worldY 1517, clears Durant lampposts!)
  const tBot = oy + fh - 3;

  // Floating cantilevered concrete rooftop trellis canopy & low mechanical penthouse (oblique_01.jpg!)
  drawFlatRoofDeck(ctx, tX + 2, tTop - 1, tW - 4, 5, {
    deck: '#c9c4b8',
    parapet: '#ebe7dc',
    parapetShade: '#8c877c',
    penthouse: true,
    penthouseCol: '#dbd7cc',
  });
  // Thin projecting floating canopy slab on short corner pillars
  box(ctx, tX - 2, tTop - 5, tW + 4, 3, '#ebe7dc', PAL.outStone);
  for (let px0 = tX + 2; px0 < tX + tW; px0 += 14) {
    rect(ctx, px0, tTop - 2, 2, 2, '#a6a196');
  }
  drawEavesShadow(ctx, tX, tTop + 4, tW, 3);

  // Main tower concrete carcass
  box(ctx, tX, tTop + 4, tW, tBot - (tTop + 4), '#d8d4c8', PAL.outStone);
  drawConcreteWall(ctx, tX + 1, tTop + 5, tW - 2, tBot - (tTop + 5), {
    hi: '#ebe7dc',
    light: '#dad6ca',
    mid: '#c7c2b6',
    dark: '#999488',
    panelH: 14,
    panelW: 16,
    seed: 1001,
  });

  // SIGNATURE STEEL-BLUE VERTICAL SHEAR WALL BAND ON LEFT OF TOWER (oblique_01.jpg!)
  const sbW = 20;
  box(ctx, tX + 2, tTop + 5, sbW, tBot - (tTop + 26), '#4e697d', PAL.outSlate);
  rect(ctx, tX + 3, tTop + 6, 3, tBot - (tTop + 28), '#648399'); // sunlit left edge
  for (let fy = tTop + 18; fy < tBot - 24; fy += 14) {
    rect(ctx, tX + 3, fy, sbW - 2, 1, '#394f61'); // horizontal concrete slab joints
    // Narrow corridor slit windows in steel-blue shear wall
    drawDormWindow(ctx, nctx, tX + 8, fy - 10, 8, 7, {
      frame: '#2d3f4d',
      lit: hash2D(tX + 8, fy, 1002) > 0.35,
      warmColor: PAL.winNightHi,
      mullion: false,
    });
  }

  // MAIN 6-STORY SEISMIC X-BRACE WINDOW BAYS (`tX + 24 .. tX + tW - 3`, 4 wide structural bays!)
  const bayStart = tX + 24;
  const bayW = 17;
  const floorH = 14;
  const numFloors = 6;
  // Pass 1: Floor spandrels, dorm room windows & vertical structural concrete piers
  for (let fl = 0; fl < numFloors; fl++) {
    const fy = tTop + 6 + fl * floorH;
    for (let bi = 0; bi < 4; bi++) {
      const bx = bayStart + bi * bayW;
      rect(ctx, bx, fy + 10, bayW, 3, '#e3dfd3');
      rect(ctx, bx, fy + 13, bayW, 1, '#999488');
      const lit = hash2D(bx, fl, 1011) > 0.28;
      const warmTint = ((bx + fl * 7) % 3 === 0) ? '#ffe494' : PAL.winNightMid;
      drawDormWindow(ctx, nctx, bx + 2, fy + 1, bayW - 4, 9, {
        frame: '#6c7378',
        lit,
        warmColor: warmTint,
      });
      rect(ctx, bx, fy, 2, floorH, '#ebe7dc');
      rect(ctx, bx + bayW - 1, fy, 1, floorH, '#a6a196');
    }
  }
  // Pass 2: EXPOSED SEISMIC DIAGONAL X-BRACING EXOSKELETON across bays 0, 1, 2 (oblique_01.jpg!)
  // Drawn AFTER all windows so full 2-story monumental X-frames sit crisply in front of glass!
  for (let fl = 0; fl < numFloors; fl += 2) {
    if (fl + 1 >= numFloors) break;
    const fy = tTop + 6 + fl * floorH;
    const xTop = fy + 1;
    const xBot = fy + floorH * 2 - 2;
    for (let bi = 0; bi < 3; bi++) {
      const bx = bayStart + bi * bayW + 1;
      const bw = bayW - 2;
      drawPixelLine(ctx, bx + 1, xTop + 1, bx + bw - 1, xBot + 1, 'rgba(38, 36, 34, 0.36)', 2);
      drawPixelLine(ctx, bx + bw - 1, xTop + 1, bx + 1, xBot + 1, 'rgba(38, 36, 34, 0.36)', 2);
      drawPixelLine(ctx, bx, xTop, bx + bw - 1, xBot, '#ebe7dc', 2);
      drawPixelLine(ctx, bx + bw - 1, xTop, bx, xBot, '#dedad0', 2);
      // Silhouette concrete X-braces across glowing night windows for true architectural depth!
      if (nctx) {
        drawPixelLine(nctx, bx, xTop, bx + bw - 1, xBot, '#4a5263', 2);
        drawPixelLine(nctx, bx + bw - 1, xTop, bx, xBot, '#4a5263', 2);
      }
    }
  }

  // =========================================================================
  // RIGHT: CONTEMPORARY 2005 INFILL SUITE WING (front_01.jpg & side_01.jpg!)
  // Tall vertical blue-glass stairwell + pale cream/slate walls + CANTILEVERED
  // CORRUGATED SILVER-GRAY WINDOW BAY!
  // =========================================================================
  const infX = tX + tW; // ox + 94
  const infW = fw - tW; // 50px
  const infTop = oy - 22;

  drawFlatRoofDeck(ctx, infX, infTop - 3, infW, 6, {
    deck: '#a6acb5',
    parapet: '#d8dde3',
    parapetShade: '#757d87',
    penthouse: false,
  });

  // Tall vertical reflective BLUE-GLASS STAIRWELL TOWER (front_01.jpg & side_01.jpg!)
  const stwW = 14;
  box(ctx, infX, infTop + 2, stwW, tBot - (infTop + 2), '#335c8a', PAL.outSlate);
  rect(ctx, infX + 1, infTop + 3, 4, tBot - (infTop + 4), '#598bc2'); // bright sky specular strip
  for (let sy = infTop + 15; sy < tBot - 8; sy += 14) {
    // Horizontal concrete floor landing slab visible behind blue glass
    rect(ctx, infX + 1, sy, stwW - 2, 2, '#243c59');
    if (nctx) {
      // Warm interior stairwell ceiling light on every landing (side_01.jpg!)
      rect(nctx, infX + 2, sy - 11, stwW - 4, 10, 'rgba(255, 224, 128, 0.55)');
      rect(nctx, infX + 5, sy - 9, 4, 2, PAL.winNightCore);
    }
  }

  // Right infill stucco block in authentic pale butter-cream & slate-gray (front_01.jpg!)
  const rX = infX + stwW; // ox + 108
  const rW = infW - stwW; // 36px
  box(ctx, rX, infTop + 2, rW, tBot - (infTop + 2), '#cfc9ab', PAL.outStone);
  rect(ctx, rX + 1, infTop + 3, 14, tBot - (infTop + 4), '#ded8ba'); // pale cream strip
  rect(ctx, rX + 15, infTop + 3, rW - 16, tBot - (infTop + 4), '#697282'); // slate-gray strip
  // Lower dorm windows under cantilevered bay
  drawDormWindow(ctx, nctx, rX + 4, oy + fh - 36, 11, 13, { frame: '#454c54', lit: true, warmColor: PAL.winNightMid });
  drawDormWindow(ctx, nctx, rX + 20, oy + fh - 36, 11, 13, { frame: '#454c54', lit: false });
  if (rW >= 46) {
    drawDormWindow(ctx, nctx, rX + 35, oy + fh - 36, 11, 13, { frame: '#454c54', lit: true, warmColor: PAL.winNightHi });
  }

  // ICONIC CANTILEVERED CORRUGATED SILVER-GRAY METAL BAY BOX (front_01.jpg!)
  drawCorrugatedBay(ctx, nctx, rX + 3, infTop + 7, rW - 4, 42, 1055);

  // =========================================================================
  // GROUND-LEVEL COURTYARD COMMONS, ENTRANCE & "UNIT 1" MONUMENT SIGN!
  // =========================================================================
  const gfY = oy + fh - 26;
  // Recessed dark concrete podium & glazed commons lobby
  box(ctx, ox + 1, gfY, tW - 2, 23, '#9c988d', PAL.outStone);
  // Wide glazed ground-floor lounge windows flanking entrance
  drawWindow(ctx, nctx, ox + 6, gfY + 5, 22, 14, { frame: '#4c545e', sill: '#7d7a70', warmColor: PAL.winNightHi });
  drawWindow(ctx, nctx, ox + 32, gfY + 5, 22, 14, { frame: '#4c545e', sill: '#7d7a70', warmColor: PAL.winNightCore });
  // Angled modernist silver courtyard fence slats along right base (front_01.jpg!)
  rect(ctx, ox + 96, oy + fh - 13, fw - 98, 10, '#aba79d');
  for (let fx = ox + 98; fx < ox + fw - 4; fx += 4) {
    drawPixelLine(ctx, fx, oy + fh - 15, fx + 2, oy + fh - 6, '#d4dce3', 1);
  }

  // Sleek concrete canopy & double glass dorm lobby doors aligned right to doorCx = ox + 72!
  const dX = doorCx - 11; // ox + 61
  box(ctx, dX - 4, gfY - 1, 30, 4, '#dedad0', PAL.outStone);
  drawEavesShadow(ctx, dX - 3, gfY + 3, 28, 3);
  drawDoor(ctx, nctx, dX, gfY + 4, 22, 19, {
    frame: '#3d454f',
    panel: '#52606e',
    doubleDoor: true,
    steps: true,
    warmColor: PAL.winNightCore,
  });

  // Crisp terracotta-over-gold "UNIT 1" UC Berkeley Housing Monument Sign (mask night window bleed behind sign!)
  if (nctx) {
    rect(nctx, ox + 12, oy + fh - 15, 32, 14, '#592919');
  }
  drawHousingMonumentSign(ctx, nctx, ox + 12, oy + fh - 15, 32, 'UNIT 1', '#c9572b', '#e6c24c');

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 9. UNIT 2 RESIDENCE HALL (Ochre X-Brace Tower + Coral/Yellow Wada Blocks!)
 * ========================================================================== */

function bakeUnit2Dorm(b) {
  // Footprint: (112, 97, w=9, h=6) -> 144x96 px; doorTile: (116, 103) -> doorCx = ox + 72 (center!)
  // Calibrated padTop = 42px so ochre tower & Wada blocks align cleanly below Durant Ave's curb/lampposts!
  const g = makeBuildingCanvases(b, 42, 8, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 72

  drawGroundShadow(ctx, ox - 5, oy + fh - 14, fw + 10, 18, 0.30);

  // =========================================================================
  // LEFT: TOWERING 1959 WARM SANDSTONE-OCHRE HIGH-RISE TOWER (back_01.jpg!)
  // Exposed diagonal X-braces + stacked open-air corner balconies + roof trellis!
  // =========================================================================
  const tX = ox;
  const tW = 66;
  const tTop = oy - 31; // 11px from canvas top; canopy top = oy - 36 (worldY 1516, clears Durant lampposts!)
  const tBot = oy + fh - 3;

  // Floating warm sandstone-ochre rooftop pergola canopy & mechanical penthouse (back_01.jpg!)
  drawFlatRoofDeck(ctx, tX + 2, tTop - 1, tW - 4, 5, {
    deck: '#bfb288',
    parapet: '#ded2a4',
    parapetShade: '#8c805d',
    penthouse: true,
    penthouseCol: '#cfc297',
  });
  box(ctx, tX - 2, tTop - 5, tW + 4, 3, '#e3d6a8', PAL.outWarm);
  for (let px0 = tX + 2; px0 < tX + tW; px0 += 12) {
    rect(ctx, px0, tTop - 2, 2, 2, '#9e9169');
  }
  drawEavesShadow(ctx, tX, tTop + 4, tW, 3);

  // Warm sandstone-ochre concrete high-rise facade (`#c9be94`!)
  box(ctx, tX, tTop + 4, tW, tBot - (tTop + 4), '#c9be94', PAL.outWarm);
  drawConcreteWall(ctx, tX + 1, tTop + 5, tW - 2, tBot - (tTop + 5), {
    hi: '#e3d8ae',
    light: '#d1c59b',
    mid: '#bfb38a',
    dark: '#948863',
    panelH: 14,
    panelW: 16,
    seed: 2002,
  });

  // 3 structural bays: Left 2 bays have exposed diagonal X-braces; Right bay has stacked open balconies!
  const bayW = 20;
  const floorH = 14;
  const numFloors = 6;
  // Pass 1: All floor windows, spandrels & piers
  for (let fl = 0; fl < numFloors; fl++) {
    const fy = tTop + 6 + fl * floorH;
    for (let bi = 0; bi < 3; bi++) {
      const bx = tX + 3 + bi * bayW;
      rect(ctx, bx, fy + 10, bayW, 3, '#ded3a9');
      const lit = hash2D(bx, fl, 2022) > 0.26;
      drawDormWindow(ctx, nctx, bx + 2, fy + 1, bayW - 4, 9, {
        frame: '#6b634b',
        lit,
        warmColor: (fl & 1) === 0 ? PAL.winNightHi : PAL.winNightMid,
      });
      rect(ctx, bx, fy, 2, floorH, '#e3d8ae');
    }
    // Iconic cantilevered open-air balconies on bay 2 every 2nd floor (back_01.jpg!)
    if ((fl % 2) === 1) {
      const balX = tX + 3 + 2 * bayW - 1;
      rect(ctx, balX, fy + 9, bayW + 2, 2, '#e6dbae');
      rect(ctx, balX, fy + 11, bayW + 2, 1, '#5e553f');
      rect(ctx, balX, fy + 5, bayW + 2, 1, '#3b424a');
      for (let rx = balX + 1; rx <= balX + bayW; rx += 3) {
        rect(ctx, rx, fy + 6, 1, 3, '#4c545e');
      }
    }
  }
  // Pass 2: Full 2-story exposed diagonal concrete X-braces drawn cleanly IN FRONT of all windows!
  for (let fl = 0; fl < numFloors; fl += 2) {
    if (fl + 1 >= numFloors) break;
    const fy = tTop + 6 + fl * floorH;
    const xTop = fy + 1;
    const xBot = fy + floorH * 2 - 2;
    for (let bi = 0; bi < 2; bi++) {
      const bx = tX + 4 + bi * bayW;
      const bw = bayW - 2;
      drawPixelLine(ctx, bx + 1, xTop + 1, bx + bw - 1, xBot + 1, 'rgba(42, 34, 24, 0.36)', 2);
      drawPixelLine(ctx, bx + bw - 1, xTop + 1, bx + 1, xBot + 1, 'rgba(42, 34, 24, 0.36)', 2);
      drawPixelLine(ctx, bx, xTop, bx + bw - 1, xBot, '#e6dbae', 2);
      drawPixelLine(ctx, bx + bw - 1, xTop, bx, xBot, '#d6ca9f', 2);
      if (nctx) {
        drawPixelLine(nctx, bx, xTop, bx + bw - 1, xBot, '#5c5442', 2);
        drawPixelLine(nctx, bx + bw - 1, xTop, bx, xBot, '#5c5442', 2);
      }
    }
  }

  // =========================================================================
  // RIGHT: ICONIC COLOR-BLOCKED WADA / TOWLE INFILL TOWERS!
  // Coral-Terracotta (#de7a57) + Butter-Mustard Yellow (#ebc66c) + Slate-Gray (#636c78)
  // + Cantilevered Corrugated Silver-Gray Metal Penthouse Boxes (front_01, side_02, back_01!)
  // =========================================================================
  const wX = tX + tW - 2; // ox + 64
  const cTop = oy - 24;
  const blockH = tBot - cTop;

  // Bay A: CORAL-TERRACOTTA TOWER (`w = 27`) with upper corrugated silver bay box!
  box(ctx, wX, cTop + 5, 27, blockH - 5, '#de7a57', PAL.outBrick);
  rect(ctx, wX + 1, cTop + 6, 2, blockH - 7, '#f09473');
  // Corrugated silver-gray penthouse bay crowning coral tower (side_02 & back_01!)
  drawCorrugatedBay(ctx, nctx, wX - 1, cTop - 2, 28, 20, 2101);
  for (let fl = 0; fl < 4; fl++) {
    const wy = cTop + 22 + fl * 15;
    if (wy + 11 > tBot - 22) break;
    drawDormWindow(ctx, nctx, wX + 3, wy, 10, 11, { frame: '#5a626b', lit: hash2D(wX, fl, 2102) > 0.25 });
    drawDormWindow(ctx, nctx, wX + 15, wy, 9, 11, { frame: '#5a626b', lit: hash2D(wX + 15, fl, 2103) > 0.30 });
  }

  // Bay B: SUNNY BUTTER-YELLOW TOWER (`w = 27`) with stepped corrugated mid-bay (side_02.jpg!)
  const yX = wX + 27; // ox + 91
  box(ctx, yX, cTop + 9, 27, blockH - 9, '#ebc66c', PAL.outWarm);
  rect(ctx, yX + 1, cTop + 10, 2, blockH - 11, '#f7da8a');
  // Mid-height cantilevered corrugated silver box jutting out (side_02 & back_01!)
  drawCorrugatedBay(ctx, nctx, yX + 1, cTop + 12, 26, 28, 2104);
  for (let fl = 0; fl < 3; fl++) {
    const wy = cTop + 44 + fl * 15;
    if (wy + 11 > tBot - 16) break;
    drawDormWindow(ctx, nctx, yX + 3, wy, 9, 11, { frame: '#5a626b', lit: hash2D(yX, fl, 2105) > 0.22, warmColor: PAL.winNightHi });
    drawDormWindow(ctx, nctx, yX + 15, wy, 9, 11, { frame: '#5a626b', lit: hash2D(yX + 15, fl, 2106) > 0.28 });
  }

  // Bay C: SLATE-CHARCOAL & BLUE-GLASS END TOWER (`w = 28`)
  const sX = yX + 27; // ox + 118
  const sW = ox + fw - sX; // 26px
  box(ctx, sX, cTop + 14, sW, blockH - 14, '#616a75', PAL.outSlate);
  rect(ctx, sX + 1, cTop + 15, 2, blockH - 16, '#7c8794');
  // Tall vertical corner glass bay reflecting California sky!
  for (let fl = 0; fl < 4; fl++) {
    const wy = cTop + 19 + fl * 16;
    if (wy + 12 > tBot - 14) break;
    drawDormWindow(ctx, nctx, sX + 4, wy, sW - 8, 12, {
      frame: '#3d444d',
      glass: '#6997ad',
      glassHi: '#b0d9eb',
      lit: hash2D(sX, fl, 2107) > 0.25,
      warmColor: PAL.winNightHi,
    });
  }

  // =========================================================================
  // GROUND-LEVEL TERRACOTTA ENTRY PERGOLA, FIELDSTONE WALL & "UNIT 2" SIGN!
  // Directly matches front_01.jpg, courtyard_01.jpg, side_01.jpg!
  // =========================================================================
  const entY = oy + fh - 26;
  const pX = doorCx - 18;
  const pW = 36;
  // Low California rustic fieldstone/cobble courtyard retaining wall (front_01.jpg!)
  const leftWallW = Math.max(24, pX - 6 - (ox + 1));
  const rightWallX = pX + pW + 6;
  const rightWallW = Math.max(18, ox + fw - 1 - rightWallX);
  for (const [wx, ww] of [[ox + 1, leftWallW], [rightWallX, rightWallW]]) {
    box(ctx, wx, oy + fh - 13, ww, 10, '#9c8b78', '#544a3f');
    for (let sx = wx + 2; sx < wx + ww - 3; sx += 5) {
      const r = hash2D(sx, oy, 2110);
      rect(ctx, sx, oy + fh - 11, 4, 3, r < 0.35 ? '#c4b099' : r > 0.7 ? '#806e5c' : '#b09176');
      rect(ctx, sx + 1, oy + fh - 7, 4, 3, r > 0.5 ? '#c4b099' : '#8f7d6a');
    }
    // Modern silver pipe handrail above stone wall
    rect(ctx, wx, oy + fh - 16, ww, 1, '#c5ced6');
    for (let rx = wx + 3; rx < wx + ww - 2; rx += 9) {
      rect(ctx, rx, oy + fh - 15, 1, 3, '#8b959e');
    }
  }
  // Subtle spring cherry-blossom shrubs flanking walkway cleanly outside pergola (side_01.jpg!)
  for (const bx0 of [pX - 4, pX + pW + 4]) {
    pixelEllipse(ctx, bx0, oy + fh - 14, 5, 4, PAL.oakDark);
    pixelEllipse(ctx, bx0, oy + fh - 15, 4, 3, PAL.blossomMid);
    px(ctx, bx0 - 1, oy + fh - 16, PAL.blossomHi);
  }

  // Iconic warm TERRACOTTA ARCHITECTURAL ENTRY PERGOLA CANOPY centered on doorCx!
  // Steel canopy deck + terracotta beam & heavy terracotta square columns (front_01.jpg!)
  box(ctx, pX - 2, entY - 1, pW + 4, 3, '#98a3ad', PAL.outSlate);
  box(ctx, pX, entY + 2, pW, 4, '#c25838', PAL.outBrick);
  rect(ctx, pX + 1, entY + 3, pW - 2, 1, '#de7857');
  drawEavesShadow(ctx, pX, entY + 6, pW, 3);
  // Left & right terracotta entry columns
  box(ctx, pX + 1, entY + 6, 4, 17, '#b54c2e', PAL.outBrick);
  box(ctx, pX + pW - 5, entY + 6, 4, 17, '#b54c2e', PAL.outBrick);
  // Welcoming double glass dorm entrance doors aligned right to doorCx!
  drawDoor(ctx, nctx, doorCx - 11, entY + 6, 22, 17, {
    frame: '#3d454f',
    panel: '#52606e',
    doubleDoor: true,
    steps: true,
    warmColor: PAL.winNightCore,
  });

  // Iconic UC Berkeley orange-over-yellow "UNIT 2" Monument Sign (courtyard_01 & side_01!)
  drawHousingMonumentSign(ctx, nctx, ox + 10, oy + fh - 16, 32, 'UNIT 2', '#d45226', '#ebc94d');

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 10. UNIT 3 RESIDENCE HALL (Sawtooth Roof Fins, Palms & Periwinkle Café 3!)
 * ========================================================================== */

function bakeUnit3Dorm(b) {
  // Footprint: (51, 97, w=8, h=6) -> 128x96 px; doorTile: (55, 103) -> doorCx = ox + 72
  // Generous padTop = 56px for iconic crisp off-white tower + slender California fan palms!
  const g = makeBuildingCanvases(b, 56, 8, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 72

  drawGroundShadow(ctx, ox - 5, oy + fh - 14, fw + 10, 18, 0.30);

  // =========================================================================
  // UPPER CRISP OFF-WHITE TOWER W/ PROJECTING FIN RIBS & SAWTOOTH CANOPIES!
  // Directly matches courtyard_01.jpg & detail_01.jpg!
  // =========================================================================
  const tX = ox + 6;
  const tW = fw - 10; // 118px
  const tTop = oy - 44;
  const gfY = oy + fh - 30; // Ground-level Café 3 / Commons starts here!

  // Recessed rooftop concrete slab
  drawFlatRoofDeck(ctx, tX + 2, tTop - 1, tW - 4, 5, {
    deck: '#c9c5b8',
    parapet: '#f0ece0',
    parapetShade: '#a6a193',
    penthouse: true,
    penthouseCol: '#e6e2d5',
  });

  // Main pale cream/off-white concrete tower wall
  box(ctx, tX, tTop + 3, tW, gfY - (tTop + 3), '#e3dfd2', PAL.outStone);
  drawConcreteWall(ctx, tX + 1, tTop + 4, tW - 2, gfY - (tTop + 4), {
    hi: '#f2efe4',
    light: '#e6e2d5',
    mid: '#d6d1c3',
    dark: '#aba596',
    panelH: 14,
    panelW: 16,
    seed: 3003,
  });

  // ICONIC VERTICAL PROJECTING CONCRETE FIN RIBS + INDIVIDUAL SAWTOOTH EYEBROW ROOF CANOPIES!
  // (courtyard_01.jpg & detail_01.jpg)
  const bayW = 16;
  const numBays = 6; // Left 6 bays = dorm rooms; far-right bay = stacked open fire-escape balconies!
  const floorH = 14;
  const numFloors = 7;

  for (let bi = 0; bi < numBays; bi++) {
    const bx = tX + 4 + bi * bayW;
    // Projecting individual rooftop floating eyebrow concrete slab over each bay!
    box(ctx, bx - 1, tTop - 4, bayW + 1, 4, '#f5f2e6', PAL.outStone);
    rect(ctx, bx, tTop - 3, bayW - 1, 1, '#ffffff');
    drawEavesShadow(ctx, bx, tTop, bayW, 3);

    // Recessed pale-tan dorm window bay across all upper floors down to Café 3 deck!
    for (let fl = 0; fl < numFloors; fl++) {
      const fy = tTop + 5 + fl * floorH;
      if (fy + 10 > gfY - 1) break;
      // Spandrel wall band between floors
      rect(ctx, bx + 2, fy + 10, bayW - 3, Math.min(4, gfY - (fy + 10)), '#cfc9ba');
      const lit = hash2D(bx, fl, 3033) > 0.26;
      drawDormWindow(ctx, nctx, bx + 2, fy + 1, bayW - 4, 9, {
        frame: '#6b7075',
        lit,
        warmColor: ((bi + fl) % 3 === 0) ? PAL.winNightHi : PAL.winNightMid,
      });
    }
    // Tall projecting crisp white concrete vertical fin rib!
    rect(ctx, bx, tTop, 2, gfY - tTop, '#f5f2e6');
    rect(ctx, bx + 2, tTop + 1, 1, gfY - tTop - 1, '#a8a395'); // crisp rib cast shadow!
  }
  // Closing vertical fin rib before balcony stack
  const balX = tX + 4 + numBays * bayW; // tX + 100
  rect(ctx, balX, tTop, 2, gfY - tTop, '#f5f2e6');
  rect(ctx, balX + 2, tTop + 1, 1, gfY - tTop - 1, '#a8a395');

  // FAR-RIGHT END-WALL STACK OF RECESSED OPEN-AIR BALCONIES (courtyard_01.jpg!)
  const balW = tX + tW - (balX + 3) - 1;
  if (balW >= 10) {
    rect(ctx, balX + 3, tTop + 4, balW, gfY - (tTop + 4), '#8a8579');
    for (let fl = 0; fl < numFloors; fl++) {
      const fy = tTop + 5 + fl * floorH;
      if (fy + 12 > gfY - 2) break;
      rect(ctx, balX + 3, fy + 1, balW, 7, '#545049'); // shaded recessed balcony cavity
      rect(ctx, balX + 3, fy + 8, balW, 3, '#3b4047'); // dark horizontal balcony railing
      for (let rx = balX + 4; rx < balX + 3 + balW; rx += 3) {
        px(ctx, rx, fy + 9, '#7c848c');
      }
      rect(ctx, balX + 2, fy + 11, balW + 2, 2, '#ebe7da'); // concrete balcony slab
    }
  }

  // =========================================================================
  // GROUND-LEVEL CAFÉ 3 / UNIT 3 COMMONS PERIWINKLE-BLUE COLONNADE!
  // Directly matches front_01.jpg — unmistakable cobalt/periwinkle-blue square
  // columns & vertical picket railings + glowing Café 3 dining glass + GOLD BANNER!
  // =========================================================================
  // Crisp white concrete coffered porch slab overhang
  box(ctx, ox - 2, gfY, fw + 4, 5, '#f0ece0', PAL.outStone);
  rect(ctx, ox - 1, gfY + 1, fw + 2, 1, '#ffffff');
  drawEavesShadow(ctx, ox, gfY + 5, fw, 3);

  // Recessed floor-to-ceiling dark-bronze framed CAFÉ 3 DINING GLASS WALL (front_01.jpg!)
  const cafY = gfY + 5;
  const cafH = oy + fh - 3 - cafY; // 22px
  box(ctx, ox + 1, cafY, fw - 2, cafH, '#363b40', '#1f2326');
  // Expansive warm-lit Café 3 glazing spans
  for (let gx = ox + 5; gx < ox + fw - 12; gx += 14) {
    if (Math.abs(gx + 6 - doorCx) < 12) continue;
    rect(ctx, gx, cafY + 2, 11, cafH - 4, '#5a6b59'); // reflective greenery + warm café glow
    rect(ctx, gx + 1, cafY + 3, 9, cafH - 7, '#8c7d48');
    // Tubular warm golden dining-hall pendant lights inside (front_01.jpg!)
    rect(ctx, gx + 5, cafY + 3, 2, 6, '#f7d959');
    if (nctx) {
      rect(nctx, gx + 1, cafY + 2, 9, cafH - 4, PAL.winNightHi);
      rect(nctx, gx + 3, cafY + 4, 5, cafH - 8, PAL.winNightCore);
    }
  }

  // Welcoming Café 3 / Unit 3 Commons glass entrance aligned to doorCx = ox + 72!
  drawDoor(ctx, nctx, doorCx - 10, cafY + 3, 20, cafH - 3, {
    frame: '#262b30',
    panel: '#3d4854',
    doubleDoor: true,
    steps: true,
    warmColor: PAL.winNightCore,
  });

  // SIGNATURE PERIWINKLE / COBALT-BLUE SQUARE COLUMNS & PICKET RAILINGS (front_01.jpg!)
  const colBlue = '#4e5da8';
  const colBlueHi = '#6e7ec9';
  const colBlueDark = '#33407d';
  const colXs = [ox + 1, ox + 30, ox + 56, ox + 86, ox + fw - 7];
  for (const cx0 of colXs) {
    box(ctx, cx0, cafY - 1, 6, cafH + 1, colBlue, colBlueDark);
    rect(ctx, cx0 + 1, cafY, 2, cafH - 1, colBlueHi);
  }
  // Periwinkle-blue vertical picket walkway railings between columns (leaving doorCx clear!)
  for (const [rx, rw] of [[ox + 7, 23], [ox + 36, 20], [ox + 92, fw - 99]]) {
    rect(ctx, rx, oy + fh - 12, rw, 2, colBlueHi);
    rect(ctx, rx, oy + fh - 4, rw, 1, colBlueDark);
    for (let px0 = rx + 2; px0 < rx + rw - 1; px0 += 3) {
      rect(ctx, px0, oy + fh - 10, 1, 6, colBlue);
    }
  }

  // ICONIC CAL GOLD & BLUE "UNIT 3" WELCOME BANNER STRUNG BETWEEN BLUE COLUMNS (front_01.jpg!)
  const bnX = ox + 33;
  const bnY = cafY + 2;
  const bnW = 26;
  const bnH = 11;
  // Tiny guy-wires tying banner corners to the blue columns
  px(ctx, bnX - 2, bnY, '#d8dfe6');
  px(ctx, bnX - 1, bnY + 1, '#d8dfe6');
  px(ctx, bnX + bnW, bnY + 1, '#d8dfe6');
  px(ctx, bnX + bnW + 1, bnY, '#d8dfe6');
  box(ctx, bnX, bnY, bnW, bnH, '#f5c23b', '#9e6b10');
  rect(ctx, bnX + 1, bnY + bnH - 3, bnW - 2, 2, '#e36436'); // warm orange-coral lower ribbon accent
  drawCenteredPixelText(ctx, 'UNIT 3', bnX + 1, bnY + 2, bnW - 2, '#223b8f', 1);
  if (nctx) {
    nctx.save();
    // Clean opaque banner backing on nightCanvas so Café 3 glass behind doesn't bleed through!
    nctx.globalAlpha = 0.96;
    box(nctx, bnX, bnY, bnW, bnH, '#ffd659', '#9e6b10');
    rect(nctx, bnX + 1, bnY + bnH - 3, bnW - 2, 2, '#e36436');
    drawCenteredPixelText(nctx, 'UNIT 3', bnX + 1, bnY + 2, bnW - 2, '#223b8f', 1);
    nctx.restore();
  }

  // --- ICONIC SLENDER CALIFORNIA FAN PALM TREES RISING AT LEFT EDGE (detail_01.jpg!) ---
  drawSlenderPalm(ctx, ox + 3, oy - 44, oy + fh - 5);
  drawSlenderPalm(ctx, ox + 13, oy - 36, oy + fh - 5);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 11. BLACKWELL HALL (2401 Durant — Crisp White/Mustard Grid & Redwood Lobby!)
 * ========================================================================== */

function bakeBlackwellDorm(b) {
  // Footprint: (61, 97, w=7, h=6) -> 112x96 px; doorTile: (64, 103) -> doorCx = ox + 56 (center!)
  // Keep padSide = 6 so it sits cleanly between Unit 3 & Mezzo!
  // Directly matches front_01.jpg, detail_01.jpg, side_01.jpg, side_02.jpg!
  const g = makeBuildingCanvases(b, 48, 6, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 4, oy + fh - 14, fw + 8, 18, 0.30);

  // =========================================================================
  // UPPER 5-STORY CONTEMPORARY ARCHITECTURAL FACADE (2018 David Blackwell Hall!)
  // Crisp off-white panel grid + STAGGERED GOLDEN-MUSTARD RECESSED BAYS +
  // 3 STACKED DOUBLE-HEIGHT GLASS STUDY LOUNGES!
  // =========================================================================
  const topY = oy - 40;
  const lobbyY = oy + fh - 26;
  const upperH = lobbyY - topY; // 110px

  // Sleek steel safety rail along modern flat roofline (side_02.jpg!)
  rect(ctx, ox + 2, topY - 3, fw - 4, 1, '#9ea6b0');
  for (let rx = ox + 4; rx < ox + fw - 2; rx += 8) {
    rect(ctx, rx, topY - 2, 1, 2, '#7d8691');
  }
  drawFlatRoofDeck(ctx, ox, topY, fw, 5, {
    deck: '#c9c6be',
    parapet: '#f2f0ea',
    parapetShade: '#b8b4aa',
    penthouse: false,
  });

  // Crisp off-white / silver-gray architectural composite cladding carcass
  box(ctx, ox, topY + 4, fw, upperH - 4, '#e6e3dc', PAL.outStone);
  // Subtle crisp composite panel grid seams (side_01.jpg & side_02.jpg!)
  for (let py = topY + 18; py < lobbyY; py += 17) {
    rect(ctx, ox + 1, py, fw - 2, 1, '#c4c0b6');
  }
  for (let px0 = ox + 12; px0 < ox + fw - 4; px0 += 12) {
    rect(ctx, px0, topY + 5, 1, upperH - 6, '#d1cdc2');
  }
  // Left sunlit crisp edge highlight
  rect(ctx, ox + 1, topY + 5, 2, upperH - 6, '#f7f5f0');

  // --- LEFT & RIGHT WINGS: STAGGERED BOLD GOLDEN-MUSTARD RECESSED WINDOW BAYS! ---
  // Directly captures the signature checkerboard white-and-ochre rhythm of front_01.jpg!
  const bayFloors = [topY + 9, topY + 43, topY + 77]; // 3 monumental 2-story modular bands!
  const bandH = 26;
  const goldBase = '#d69f29';
  const goldHi = '#ebb944';
  const goldDark = '#a87816';

  for (let i = 0; i < bayFloors.length; i++) {
    const by = bayFloors[i];
    const shift = (i & 1) === 0 ? 0 : 4;

    // Left wing staggered golden-mustard modular bay (`ox + 4 .. ox + 35`)
    const lx = ox + 4 + shift;
    box(ctx, lx, by, 26, bandH, goldBase, '#6e5218');
    rect(ctx, lx + 1, by + 1, 24, 2, goldHi);
    rect(ctx, lx + 1, by + 1, 1, bandH - 2, goldHi);
    rect(ctx, lx + 1, by + bandH - 2, 24, 1, goldDark);
    // Crisp dark-bronze staggered vertical dorm windows punched into golden bay!
    drawDormWindow(ctx, nctx, lx + 3, by + 3, 6, 9, { frame: '#2a2e33', lit: hash2D(lx, i, 4001) > 0.22, mullion: false });
    drawDormWindow(ctx, nctx, lx + 15, by + 3, 6, 9, { frame: '#2a2e33', lit: hash2D(lx + 15, i, 4002) > 0.25, mullion: false });
    drawDormWindow(ctx, nctx, lx + 3, by + 14, 6, 9, { frame: '#2a2e33', lit: hash2D(lx, i + 9, 4003) > 0.28, mullion: false });
    drawDormWindow(ctx, nctx, lx + 15, by + 14, 6, 9, { frame: '#2a2e33', lit: hash2D(lx + 15, i + 9, 4004) > 0.20, mullion: false });

    // Right wing staggered golden-mustard modular bay (`ox + fw - 34 .. ox + fw - 4`)
    const rx = ox + fw - 30 - shift;
    box(ctx, rx, by, 26, bandH, goldBase, '#6e5218');
    rect(ctx, rx + 1, by + 1, 24, 2, goldHi);
    rect(ctx, rx + 1, by + bandH - 2, 24, 1, goldDark);
    drawDormWindow(ctx, nctx, rx + 4, by + 3, 6, 9, { frame: '#2a2e33', lit: hash2D(rx, i, 4011) > 0.24, mullion: false });
    drawDormWindow(ctx, nctx, rx + 16, by + 3, 6, 9, { frame: '#2a2e33', lit: hash2D(rx + 16, i, 4012) > 0.22, mullion: false });
    drawDormWindow(ctx, nctx, rx + 4, by + 14, 6, 9, { frame: '#2a2e33', lit: hash2D(rx, i + 9, 4013) > 0.26, mullion: false });
    drawDormWindow(ctx, nctx, rx + 16, by + 14, 6, 9, { frame: '#2a2e33', lit: hash2D(rx + 16, i + 9, 4014) > 0.25, mullion: false });

    // --- CENTERPIECE: 3 STACKED DOUBLE-HEIGHT GLASS STUDY LOUNGES! (front_01.jpg!) ---
    const lgW = fw >= 124 ? 40 : 36;
    const lgX = ox + Math.floor((fw - lgW) * 0.5);
    // Crisp projecting white horizontal floor slab framing each double-height glass lounge
    rect(ctx, lgX - 2, by - 4, lgW + 4, 4, '#f2f0ea');
    rect(ctx, lgX - 2, by - 1, lgW + 4, 1, '#9c988e');
    // Expansive dark-bronze curtain wall glass with vertical sun-shade fins (detail_01.jpg!)
    box(ctx, lgX, by, lgW, bandH + 2, '#3c5769', '#252a30');
    rect(ctx, lgX + 1, by + 1, lgW - 2, 5, '#6a91ab'); // bright sky reflection
    // Interior warm study-lounge mezzanine floor + warm glowing ceiling lights
    rect(ctx, lgX + 2, by + 13, lgW - 4, 2, '#2d3238');
    for (let mx = lgX + 8; mx < lgX + lgW - 4; mx += 9) {
      rect(ctx, mx, by + 1, 2, bandH, '#252a30'); // vertical architectural fins
    }
    if (nctx) {
      nctx.save();
      nctx.globalAlpha = i === 1 ? 0.90 : 0.78;
      rect(nctx, lgX + 2, by + 2, lgW - 4, bandH - 2, PAL.winNightHi);
      rect(nctx, lgX + 4, by + 4, lgW - 8, 8, PAL.winNightCore);
      rect(nctx, lgX + 4, by + 16, lgW - 8, 9, PAL.winNightCore);
      // Re-stamp dark curtain-wall mullions cleanly over warm lounge glow!
      rect(nctx, lgX + 2, by + 13, lgW - 4, 2, '#252a30');
      for (let mx = lgX + 8; mx < lgX + lgW - 4; mx += 9) {
        rect(nctx, mx, by + 1, 2, bandH, '#252a30');
      }
      nctx.restore();
    }
  }

  // Crisp white horizontal belt beam separating upper white/gold facade from redwood lobby!
  box(ctx, ox - 1, lobbyY - 4, fw + 2, 5, '#f2f0ea', PAL.outStone);
  drawEavesShadow(ctx, ox, lobbyY + 1, fw, 3);

  // =========================================================================
  // GROUND-FLOOR WARM REDWOOD-CEDAR CLADDING, GLASS LOUNGE & BRONZE CANOPY!
  // Directly matches front_01.jpg & side_01.jpg!
  // =========================================================================
  const lobH = oy + fh - 3 - lobbyY; // 23px
  box(ctx, ox, lobbyY, fw, lobH, '#8f4d22', PAL.outWood);
  // Warm vertical redwood/cedar architectural cladding panels across ground floor!
  drawWoodWall(ctx, ox + 1, lobbyY + 1, fw - 2, lobH - 2, 'vertical', 2401);

  // Expansive floor-to-ceiling study-lounge windows left & right of entrance!
  for (const [wx, ww] of [[ox + 6, 26], [ox + fw - 32, 26]]) {
    box(ctx, wx, lobbyY + 3, ww, lobH - 4, '#446175', '#2a2e33');
    rect(ctx, wx + 1, lobbyY + 4, ww - 2, 3, '#739cb5');
    rect(ctx, wx + (ww >> 1), lobbyY + 3, 2, lobH - 4, '#2a2e33');
    if (nctx) {
      rect(nctx, wx + 2, lobbyY + 4, ww - 4, lobH - 6, PAL.winNightHi);
      rect(nctx, wx + 4, lobbyY + 6, ww - 8, lobH - 10, PAL.winNightCore);
      rect(nctx, wx + (ww >> 1), lobbyY + 4, 2, lobH - 6, '#2a2e33');
    }
  }

  // SLEEK DARK-BRONZE CANTILEVERED CANOPY WITH "BLACKWELL" SIGNAGE OVER doorCx! (side_01.jpg!)
  const canX = doorCx - 22; // ox + 34
  const canW = 44;
  // Dimensional silver/white "BLACKWELL" letters perched cleanly on bronze canopy fascia!
  box(ctx, canX, lobbyY + 1, canW, 8, '#4a433d', '#24201d');
  rect(ctx, canX + 1, lobbyY + 2, canW - 2, 1, '#6e645c');
  drawCenteredPixelText(ctx, 'BLACKWELL', canX + 1, lobbyY + 2, canW - 2, '#f5f2e6', 1, '#24201d');
  drawEavesShadow(ctx, canX + 1, lobbyY + 9, canW - 2, 3);
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.92;
    drawCenteredPixelText(nctx, 'BLACKWELL', canX + 1, lobbyY + 2, canW - 2, PAL.winNightCore, 1);
    nctx.restore();
  }

  // Modern dark-bronze double glass lobby doors aligned right to doorCx = ox + 56!
  drawDoor(ctx, nctx, doorCx - 11, lobbyY + 9, 22, lobH - 9, {
    frame: '#262422',
    panel: '#3d3834',
    doubleDoor: true,
    steps: true,
    warmColor: PAL.winNightCore,
  });

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 12. FOOTHILL STUDENT HOUSING (2700 Hearst — Pine Roofs, Cupola & Redwood Logs!)
 * ========================================================================== */

function bakeFoothillDorm(b) {
  // Footprint: (126, 10, w=11, h=6) -> 176x96 px; doorTile: (131, 16) -> doorCx = ox + 88 (center!)
  // Directly matches front_01.jpg, detail_01.jpg, courtyard_01.jpg, side_01.jpg, aerial_01.jpg!
  const g = makeBuildingCanvases(b, 46, 10, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 88

  drawGroundShadow(ctx, ox - 5, oy + fh - 14, fw + 10, 18, 0.30);

  // Foothill's signature deep forest-pine green roof palette (aerial_01 & side_01!)
  const pineHi = '#46705b';
  const pineMid = '#2f5241';
  const pineDark = '#1f382c';
  const pineOut = '#15261e';
  // Signature sage-celadon vertical board-and-batten upper siding (front_01, detail_01, side_01!)
  const sageHi = '#adc2b3';
  const sageMid = '#8ea696';
  const sageDark = '#6a8272';

  const wallBot = oy + fh - 3;

  // =========================================================================
  // LEFT WING: DINING COMMONS + ICONIC OCTAGONAL SAGE-GREEN CUPOLA LANTERN!
  // Directly matches front_01.jpg!
  // =========================================================================
  const lwX = ox;
  const lwW = 60;
  // Steep forest-pine green roof over left dining wing
  drawSteepGable(ctx, lwX + 30, oy - 22, 32, 18, pineHi, pineMid, pineDark, pineOut);

  // SIGNATURE OCTAGONAL SAGE-GREEN GLASS LANTERN CUPOLA rising high on left (front_01.jpg!)
  const cupX = lwX + 12;
  const cupY = oy - 36;
  const cupW = 30;
  const cupH = 18;
  // Pyramidal pine-green cupola cap + spire finial
  drawSteepGable(ctx, cupX + 15, cupY - 8, 16, 9, pineHi, pineMid, pineDark, pineOut);
  rect(ctx, cupX + 14, cupY - 12, 2, 5, '#c9b378'); // slender brass finial spire!
  // Octagonal vertical board-and-batten sage-celadon drum + 4 tall dark-framed clerestory panes!
  box(ctx, cupX, cupY, cupW, cupH, sageMid, pineOut);
  rect(ctx, cupX + 1, cupY + 1, 6, cupH - 2, sageHi);
  rect(ctx, cupX + cupW - 7, cupY + 1, 6, cupH - 2, sageDark);
  for (const wx of [cupX + 3, cupX + 9, cupX + 16, cupX + 22]) {
    drawDormWindow(ctx, nctx, wx, cupY + 3, 5, 12, {
      frame: '#263830',
      lit: true,
      warmColor: PAL.winNightHi,
      mullion: false,
    });
  }

  // Left wing lower structure: dark timber eaves gallery + DUSTY-ROSE TERRACOTTA DINING WALL
  // + STEEL-BLUE GLAZED FRENCH DOORS + PEELED REDWOOD LOG COLUMNS (front_01.jpg!)
  const lwBodyY = oy - 4;
  box(ctx, lwX, lwBodyY, lwW, wallBot - lwBodyY, '#382a24', PAL.outWood);
  // Upper dark shaded timber veranda gallery w/ Craftsman timber railings & clerestory windows
  rect(ctx, lwX + 2, lwBodyY + 2, lwW - 4, 24, '#2e241f');
  for (let vx = lwX + 4; vx < lwX + 16; vx += 3) {
    rect(ctx, vx, lwBodyY + 4, 1, 20, '#4f4239'); // vertical veranda screen bars (front_01.jpg!)
  }
  drawWindow(ctx, nctx, lwX + 22, lwBodyY + 8, 22, 14, { frame: '#1f2622', sill: '#4d3b32', warmColor: PAL.winNightMid });
  // Dusty-rose terracotta dining commons portal wall (`#b87c73`, front_01.jpg!)
  const roseY = lwBodyY + 26;
  box(ctx, lwX, roseY, lwW, wallBot - roseY, '#b87c73', '#6b423c');
  rect(ctx, lwX + 1, roseY + 1, lwW - 2, 2, '#cf948a');
  // Iconic STEEL-BLUE framed glazed dining hall doors (`#557f96`, front_01.jpg!)
  for (const dx of [lwX + 8, lwX + 24, lwX + 40]) {
    box(ctx, dx, wallBot - 30, 12, 28, '#557f96', '#2e4a59');
    rect(ctx, dx + 2, wallBot - 28, 8, 22, '#3d5d70');
    rect(ctx, dx + 5, wallBot - 28, 2, 22, '#6d9cb5');
    if (nctx) {
      rect(nctx, dx + 2, wallBot - 28, 8, 22, PAL.winNightMid);
      rect(nctx, dx + 3, wallBot - 26, 6, 18, PAL.winNightCore);
    }
  }
  // 3 MASSIVE PEELED REDWOOD LOG COLUMNS with silver metal collar caps (front_01.jpg!)
  for (const rx of [lwX + 19, lwX + 35, lwX + 51]) {
    box(ctx, rx, lwBodyY + 2, 5, wallBot - lwBodyY - 4, '#8c4b26', PAL.outWood);
    rect(ctx, rx + 1, lwBodyY + 3, 2, wallBot - lwBodyY - 6, '#ad6236'); // round log highlight
    // Brushed metal collar cap & base band!
    rect(ctx, rx, lwBodyY + 2, 5, 3, '#c9d2d9');
    rect(ctx, rx, wallBot - 5, 5, 2, '#8b959e');
  }
  // Lush hillside ivy climbing left dusty-rose wing wall (front_01.jpg!)
  drawIvyCluster(ctx, lwX - 2, roseY - 2, 13, 32, 2701, false);

  // =========================================================================
  // RIGHT WING: TWO-TONE HILLSIDE RESIDENCE HALL (detail_01.jpg & side_01.jpg!)
  // Upper sage-celadon vertical board-and-batten + lower warm reddish cedar shingles
  // + steep forest-pine green pitched roof + sage balconies + peeled redwood colonnade!
  // =========================================================================
  const rwX = ox + 114;
  const rwW = fw - 114; // 62px
  // Steep forest-pine green roof + raised dormer ridge vent (side_01.jpg!)
  box(ctx, rwX + 20, oy - 31, 18, 11, pineDark, pineOut);
  rect(ctx, rwX + 22, oy - 29, 14, 7, '#1a2922'); // dark horizontal roof louver
  drawTiledRoof(ctx, rwX - 2, oy - 22, rwW + 4, 18, 'slate', 6);
  // Tint roof rows rich Foothill forest-pine green cleanly!
  for (let row = 0; row < 18; row++) {
    const ins = Math.round(6 * (1 - row / 17));
    const rx0 = rwX - 2 + ins;
    const rw0 = rwW + 4 - ins * 2;
    rect(ctx, rx0, oy - 22 + row, rw0, 1, (row % 3 === 0) ? pineHi : (row % 3 === 2) ? pineDark : pineMid);
    px(ctx, rx0 - 1, oy - 22 + row, pineOut);
    px(ctx, rx0 + rw0, oy - 22 + row, pineOut);
  }
  rect(ctx, rwX - 3, oy - 4, rwW + 6, 1, pineOut);
  drawEavesShadow(ctx, rwX, oy - 3, rwW, 3);

  // UPPER STORY: Pale SAGE-CELADON vertical board-and-batten siding (detail_01 & side_01!)
  const sageY = oy - 3;
  const sageH = 24;
  box(ctx, rwX, sageY, rwW, sageH, sageMid, pineOut);
  for (let sx = rwX + 2; sx < rwX + rwW - 2; sx += 3) {
    rect(ctx, sx, sageY + 1, 1, sageH - 2, sageHi);
    rect(ctx, sx + 2, sageY + 1, 1, sageH - 2, sageDark);
  }
  // Paired dark-pine framed dorm windows on sage-green top floor
  for (const wx of [rwX + 6, rwX + 25, rwX + 44]) {
    drawWindow(ctx, nctx, wx, sageY + 5, 13, 15, {
      frame: pineDark,
      sill: pineOut,
      lit: hash2D(wx, sageY, 2702) > 0.22,
      warmColor: PAL.winNightHi,
    });
  }

  // LOWER 2 STORIES: Rich warm REDDISH-BROWN CEDAR WOOD SHINGLES (detail_01 & courtyard_01!)
  const shY = sageY + sageH; // oy + 21
  const shH = wallBot - shY; // 72px
  box(ctx, rwX, shY, rwW, shH, PAL.redwoodMid, PAL.outWood);
  drawWoodWall(ctx, rwX + 1, shY + 1, rwW - 2, shH - 18, 'shingle', 2700);
  // Subtle hillside stone foundation & dark recessed ground-floor arcade w/ peeled redwood columns
  drawGraniteWall(ctx, rwX + 1, wallBot - 17, rwW - 2, 16, 2703);
  rect(ctx, rwX + 3, wallBot - 16, rwW - 6, 14, '#2b201a');
  for (let rx = rwX + 8; rx < rwX + rwW - 6; rx += 14) {
    box(ctx, rx, wallBot - 17, 5, 16, '#874824', PAL.outWood);
    rect(ctx, rx, wallBot - 17, 5, 2, '#c5cfd6'); // silver collar cap
  }
  // Warm glowing shingled residence hall windows + sage-green hillside balcony box (detail_01.jpg!)
  for (const wx of [rwX + 6, rwX + 43]) {
    drawWindow(ctx, nctx, wx, shY + 7, 13, 15, { frame: pineDark, sill: PAL.woodDeep, lit: true, warmColor: PAL.winNightMid });
    drawWindow(ctx, nctx, wx, shY + 29, 13, 15, { frame: pineDark, sill: PAL.woodDeep, lit: hash2D(wx, 2, 2704) > 0.3, warmColor: PAL.winNightHi });
  }
  // Projecting sage-green board-and-batten hillside balcony stack in center of right wing!
  for (const by of [shY + 14, shY + 36]) {
    rect(ctx, rwX + 23, by - 6, 16, 6, '#2b221d'); // shaded balcony door recess
    box(ctx, rwX + 22, by, 18, 9, sageMid, pineOut);
    rect(ctx, rwX + 23, by + 1, 16, 2, sageHi);
    for (let sx = rwX + 25; sx < rwX + 38; sx += 3) {
      rect(ctx, sx, by + 3, 1, 5, sageDark);
    }
    drawEavesShadow(ctx, rwX + 23, by + 9, 16, 2);
  }

  // =========================================================================
  // CENTER CHALET GABLED BAY: WHITE DIAMOND-LATTICE SWISS BALCONIES & PORTAL!
  // Directly matches courtyard_01.jpg! Aligned cleanly on doorCx = ox + 88!
  // =========================================================================
  const cX = ox + 58;
  const cW = 60; // spans ox+58 .. ox+118, dead-centered on doorCx = ox + 88!
  // Connecting cedar-shingle facade behind gabled bay
  box(ctx, cX, oy - 6, cW, wallBot - (oy - 6), PAL.redwoodMid, PAL.outWood);
  drawWoodWall(ctx, cX + 1, oy - 5, cW - 2, wallBot - (oy - 5) - 2, 'shingle', 2705);
  // Tall dark-pine framed corner bay windows flanking Swiss chalet balcony (courtyard_01.jpg!)
  for (const wx of [cX + 4, cX + cW - 16]) {
    box(ctx, wx, oy + 4, 12, 42, '#283d36', pineOut);
    drawWindow(ctx, nctx, wx + 1, oy + 6, 10, 16, { frame: '#283d36', sill: PAL.creamMid, lit: true, warmColor: PAL.winNightHi });
    rect(ctx, wx + 2, oy + 23, 8, 5, '#e8e3d1'); // cream spandrel panel between stacked windows!
    drawWindow(ctx, nctx, wx + 1, oy + 29, 10, 15, { frame: '#283d36', sill: '#283d36', lit: hash2D(wx, 7, 2706) > 0.25, warmColor: PAL.winNightMid });
  }

  // ICONIC PROJECTING SWISS-CHALET GABLED BALCONY TOWER (courtyard_01.jpg!)
  const gbX = doorCx - 16; // ox + 72
  const gbW = 32;
  // Steep forest-pine green roof gable with white diamond-perforated Swiss bargeboard!
  drawSteepGable(ctx, doorCx, oy - 36, 18, 17, pineHi, pineMid, pineDark, pineOut);
  // White Swiss-chalet triangular timber fretwork inside gable peak
  for (let row = 4; row < 15; row++) {
    const hw = Math.max(1, row - 2);
    rect(ctx, doorCx - hw, oy - 36 + row, hw * 2, 1, '#f2efe4');
  }
  // Arched shadowed upper loggia opening inside gable
  rect(ctx, doorCx - 7, oy - 26, 14, 9, '#2b2420');
  pixelEllipse(ctx, doorCx, oy - 26, 7, 4, '#2b2420');
  // 2 stacked projecting WHITE DIAMOND-PERFORATED CHALET BALCONIES supported by dark-pine posts!
  for (const by of [oy - 14, oy + 10]) {
    // Dark recessed porch alcove behind balcony
    rect(ctx, gbX + 2, by - 10, gbW - 4, 11, '#3b2b22');
    // Crisp WHITE balcony panel with dark diamond cutout pattern (courtyard_01.jpg!)
    box(ctx, gbX, by, gbW, 11, '#f5f2e8', '#33453e');
    for (let dx = gbX + 4; dx < gbX + gbW - 3; dx += 5) {
      px(ctx, dx, by + 3, '#33453e');
      px(ctx, dx + 2, by + 6, '#33453e');
    }
    drawEavesShadow(ctx, gbX + 1, by + 11, gbW - 2, 3);
  }
  // Vertical pine-green structural balcony posts running cleanly up the bay
  for (const px0 of [gbX + 1, gbX + 9, gbX + gbW - 10, gbX + gbW - 3]) {
    rect(ctx, px0, oy - 24, 2, 46, '#374c44');
  }
  // White decorative scalloped Swiss-chalet apron frieze hanging under lower balcony!
  rect(ctx, gbX + 4, oy + 22, gbW - 8, 6, '#ebe7db');
  for (let dx = gbX + 6; dx < gbX + gbW - 5; dx += 4) {
    px(ctx, dx, oy + 24, '#374c44');
    px(ctx, dx, oy + 27, PAL.redwoodDark);
  }

  // --- GROUND-LEVEL FOOTHILL MAIN ENTRANCE PORTAL ALIGNED TO doorCx = ox + 88 ---
  const pY = oy + fh - 34;
  // Shaded cedar-and-stone entrance recess flanked by ivy-wrapped redwood log columns!
  box(ctx, doorCx - 17, pY, 34, 31, '#3b261c', PAL.outWood);
  // Crisp "FOOTHILL" Craftsman timber signboard right over entry!
  drawSignboard(ctx, nctx, doorCx - 24, pY - 2, 48, 9, 'FOOTHILL', '#213b2e', PAL.calGoldHi, PAL.woodLight);
  // Ivy-draped peeled redwood log columns flanking entry steps (courtyard_01.jpg!)
  for (const cx0 of [doorCx - 17, doorCx + 12]) {
    box(ctx, cx0, pY + 7, 5, 24, '#874824', PAL.outWood);
    rect(ctx, cx0, pY + 7, 5, 2, '#c5cfd6');
    drawIvyCluster(ctx, cx0 - 2, pY + 12, 9, 17, 2708 + cx0, false);
  }
  // Cozy welcoming Craftsman double doorway aligned right on doorCx = ox + 88!
  drawDoor(ctx, nctx, doorCx - 10, pY + 9, 20, 22, {
    frame: '#1f362b',
    panel: '#8f4f28',
    doubleDoor: true,
    steps: true,
    warmColor: PAL.winNightCore,
  });

  // Warm Craftsman hillside globe lamp glowing softly by courtyard entry (detail_01.jpg!)
  const glX = ox + 55;
  const glY = wallBot - 16;
  rect(ctx, glX, glY + 3, 2, 13, '#212629');
  pixelEllipse(ctx, glX + 1, glY, 3, 3.2, '#e6edf2');
  if (nctx) {
    drawWarmGlow(nctx, glX + 1, glY, 7, 7, PAL.winNightHi, 0.72);
    pixelEllipse(nctx, glX + 1, glY, 2.5, 2.5, '#ffffff');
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
 * 13. IB'S CHEESESTEAKS (2513 Durant — Jet-Black, Yellow Oval & Red Trim!)
 * ========================================================================== */

function bakeIbsCheesesteaks(b) {
  // Footprint: (91, 107, w=6, h=5) -> 96x80 px; doorTile: (94, 112) -> doorCx = ox + 56
  // Directly matches front_01.jpg, detail_01.jpg, side_01.jpg!
  const g = makeBuildingCanvases(b, 18, 5, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56
  const cx = ox + (fw >> 1);

  drawGroundShadow(ctx, ox - 3, oy + fh - 12, fw + 6, 16, 0.28);

  // Subtle flat roof parapet cap
  drawFlatRoofDeck(ctx, ox + 1, oy - 7, fw - 2, 7, {
    deck: '#5c5852',
    parapet: '#3b3e42',
    parapetShade: '#1c1e21',
    outline: PAL.outSlate,
    penthouse: false,
  });

  // ICONIC JET-BLACK UPPER FACADE FRIEZE (`oy .. oy + 31`) (front_01 & side_01!)
  const frY = oy;
  const frH = 31;
  box(ctx, ox, frY, fw, frH, '#232629', '#141618');
  rect(ctx, ox + 1, frY + 1, fw - 2, 2, '#35393e');

  // Overhead angled spotlight goosenecks lighting the black fascia (front_01 & side_01!)
  for (const lx of [ox + 6, ox + fw - 7]) {
    rect(ctx, lx, frY - 2, 2, 4, '#9aa2ab');
    rect(ctx, lx - 1, frY + 2, 4, 2, '#f7ecc4');
    if (nctx) drawWarmGlow(nctx, lx + 1, frY + 5, 6, 4, PAL.winNightCore, 0.65);
  }

  // HUGE ICONIC BACKLIT GOLDEN-YELLOW OVAL "I.B.'S" SIGN! (detail_01.jpg & side_01.jpg!)
  const ovCx = cx;
  const ovCy = frY + 11;
  pixelEllipse(ctx, ovCx, ovCy + 1, 22, 9.5, '#111315'); // crisp drop rim
  pixelEllipse(ctx, ovCx, ovCy, 21, 8.8, '#2d3136');
  pixelEllipse(ctx, ovCx, ovCy, 19.5, 7.6, '#f2c94c');
  pixelEllipse(ctx, ovCx, ovCy - 1, 17, 5.8, '#ffe073');
  // Bold CRIMSON-RED "I.B.'S" letters centered in yellow oval!
  drawCenteredPixelText(ctx, "I.B.'S", ovCx - 16, ovCy - 2, 32, '#cc2b30', 1, '#7a191c');

  // Bold 3D RED "CHEESESTEAKS" lettering along lower edge of black frieze (front_01 & side_01!)
  drawCenteredPixelText(ctx, 'CHEESESTEAKS', ox + 2, frY + 23, fw - 4, '#e03a34', 1, '#121315');

  // Night backlit glowing cream-yellow "I.B.'S" oval with cool rim halo (side_01.jpg!)
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.30;
    pixelEllipse(nctx, ovCx, ovCy, 24, 11, '#a8d8ff');
    nctx.globalAlpha = 0.96;
    pixelEllipse(nctx, ovCx, ovCy, 19.5, 7.6, '#fff6cc');
    drawCenteredPixelText(nctx, "I.B.'S", ovCx - 16, ovCy - 2, 32, '#db2e34', 1);
    nctx.globalAlpha = 0.90;
    drawCenteredPixelText(nctx, 'CHEESESTEAKS', ox + 2, frY + 23, fw - 4, '#ff4d45', 1);
    nctx.restore();
  }

  // --- GROUND-FLOOR STOREFRONT: BRIGHT SUNSHINE-YELLOW SIDE PILASTERS & RED WINDOW TRIM! ---
  const stY = frY + frH; // oy + 31
  const stH = oy + fh - 3 - stY; // 46px
  box(ctx, ox, stY, fw, stH, '#25282b', '#15171a');
  // Iconic BRIGHT SUNSHINE-YELLOW stucco left & right framing piers (`#f2cf35`, front_01.jpg!)
  box(ctx, ox, stY, 7, stH, '#f2cf35', '#8c7216');
  rect(ctx, ox + 1, stY + 1, 2, stH - 2, '#ffe875');
  box(ctx, ox + fw - 7, stY, 7, stH, '#e6c02e', '#8c7216');
  rect(ctx, ox + fw - 6, stY + 1, 2, stH - 2, '#ffe875');
  // Bold crimson-red inner storefront border trim (front_01.jpg!)
  rect(ctx, ox + 7, stY, fw - 14, 2, '#cf362d');
  rect(ctx, ox + 7, stY, 2, stH - 1, '#cf362d');
  rect(ctx, ox + fw - 9, stY, 2, stH - 1, '#cf362d');

  // Left wide cheesesteak parlor window (`ox + 9 .. ox + 46`) revealing bright yellow menu boards!
  const winX = ox + 9;
  const winW = 37;
  const winH = stH - 5;
  box(ctx, winX, stY + 2, winW, winH, '#362d26', '#1a1d20');
  // Iconic RED interior wall + melted yellow cheese drip trim + bright YELLOW illuminated menu boards (side_01!)
  rect(ctx, winX + 2, stY + 4, winW - 4, 9, '#b5322c');
  for (let dx = winX + 3; dx < winX + winW - 3; dx += 4) {
    rect(ctx, dx, stY + 11, 2, (dx & 4) === 0 ? 3 : 2, '#ffe052'); // melted cheese drip border!
  }
  rect(ctx, winX + 3, stY + 16, 14, 13, '#f7d84a'); // yellow cheesesteak menu board 1
  rect(ctx, winX + 19, stY + 16, 15, 13, '#f7d84a'); // yellow burgers menu board 2
  rect(ctx, winX + 4, stY + 18, 12, 1, '#b5322c');
  rect(ctx, winX + 20, stY + 18, 13, 1, '#b5322c');
  rect(ctx, winX + 2, stY + winH - 7, winW - 4, 5, '#4c4640'); // stainless grill counter
  // Dark window mullions & "2513" transom glint
  rect(ctx, winX + 18, stY + 2, 2, winH, '#1d2024');
  rect(ctx, winX + 2, stY + 14, winW - 4, 2, '#1d2024');
  rect(ctx, winX + 14, stY + 10, 9, 1, '#ffe875'); // "2513"

  // Right window sliver (`ox + 68 .. ox + fw - 9`) w/ Warriors/Cal poster & yellow menus
  const rwX = doorCx + 11; // ox + 67
  const rwW = Math.max(12, ox + fw - 9 - rwX);
  box(ctx, rwX, stY + 2, rwW, winH, '#4a2a24', '#1a1d20');
  rect(ctx, rwX + 2, stY + 14, rwW - 4, 14, '#f2cf35');
  rect(ctx, rwX + 3, stY + 6, rwW - 6, 6, '#2a5699'); // Warriors TV screen inside (side_01.jpg!)

  // Main black-framed glass entrance door aligned cleanly to doorCx = ox + 56!
  drawDoor(ctx, nctx, doorCx - 9, stY + 3, 18, stH - 4, {
    frame: '#191c20',
    panel: '#2c3036',
    doubleDoor: false,
    steps: true,
    warmColor: PAL.winNightCore,
  });

  // Warm blazing late-night yellow menu & interior glow on nightCanvas (side_01.jpg!)
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.85;
    rect(nctx, winX + 2, stY + 4, winW - 4, winH - 6, PAL.winNightHi);
    rect(nctx, winX + 3, stY + 16, 14, 13, '#fff6a8');
    rect(nctx, winX + 19, stY + 16, 15, 13, '#fff6a8');
    rect(nctx, winX + 18, stY + 2, 2, winH, '#1d2024');
    rect(nctx, winX + 2, stY + 14, winW - 4, 2, '#1d2024');
    rect(nctx, rwX + 2, stY + 4, rwW - 4, winH - 6, PAL.winNightMid);
    rect(nctx, rwX + 3, stY + 6, rwW - 6, 6, '#66b2ff');
    nctx.restore();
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
 * 14. ARTICHOKE BASILLE'S PIZZA (2590 Durant — Dark Mansard & White Artichokes!)
 * ========================================================================== */

function bakeArtichokePizza(b) {
  // Footprint: (114, 107, w=6, h=5) -> 96x80 px; doorTile: (117, 112) -> doorCx = ox + 56
  // Directly matches front_01.jpg, detail_01.jpg, side_01.jpg!
  const g = makeBuildingCanvases(b, 24, 5, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 3, oy + fh - 12, fw + 6, 16, 0.28);

  // --- ICONIC DARK CHARCOAL-GREEN STANDING-SEAM SLOPED METAL MANSARD ROOF (front_01 & side_01!) ---
  const rfY = oy - 12;
  const rfH = 22;
  for (let row = 0; row < rfH; row++) {
    const ins = Math.round(7 * (1 - row / (rfH - 1)));
    const rx = ox + ins;
    const rw = fw - ins * 2;
    px(ctx, rx - 1, rfY + row, '#18211e');
    px(ctx, rx + rw, rfY + row, '#18211e');
    rect(ctx, rx, rfY + row, rw, 1, row < 3 ? '#46544f' : '#2f3b37');
  }
  // Crisp angled metal standing-seam ribs
  for (let i = 1; i <= 8; i++) {
    const u = i / 9;
    const tx = Math.round(ox + 7 + (fw - 14) * u);
    const bx = Math.round(ox + fw * u);
    drawPixelLine(ctx, tx, rfY + 1, bx, rfY + rfH - 1, '#1d2623', 1);
    drawPixelLine(ctx, tx + 1, rfY + 1, bx + 1, rfY + rfH - 1, '#4d5c56', 1);
  }
  rect(ctx, ox + 6, rfY - 1, fw - 12, 1, '#18211e');

  // --- SIGNATURE ANGLED TRAPEZOIDAL CORNER BLADE SIGN AT TOP-RIGHT (detail_01 & side_01!) ---
  const bsX = ox + fw - 26;
  const bsY = oy - 21;
  box(ctx, bsX, bsY, 24, 19, '#1c2120', '#0f1211');
  rect(ctx, bsX + 1, bsY + 1, 22, 17, '#1c2120');
  rect(ctx, bsX + 2, bsY + 2, 20, 1, '#e8ece6'); // white pinstripe border
  rect(ctx, bsX + 2, bsY + 16, 20, 1, '#e8ece6');
  drawCenteredPixelText(ctx, 'PIZZA', bsX + 2, bsY + 4, 20, '#f5f7f2', 1);
  // Crisp miniature white pixel Artichoke crown icon on corner blade sign!
  pixelEllipse(ctx, bsX + 12, bsY + 12, 4.2, 3.2, '#e8ede4');
  px(ctx, bsX + 8, bsY + 14, '#d1dbd0');
  px(ctx, bsX + 16, bsY + 14, '#d1dbd0');
  px(ctx, bsX + 12, bsY + 10, '#ffffff');

  // --- FULL-WIDTH BLACK SIGN BAND W/ GLOWING WHITE "ARTICHOKE" + TWIN ARTICHOKE LOGOS! ---
  const sgY = rfY + rfH; // oy + 10
  box(ctx, ox - 2, sgY, fw + 4, 13, '#171c1b', '#0d100f');
  rect(ctx, ox - 1, sgY + 1, fw + 2, 1, '#313a38');
  drawCenteredPixelText(ctx, 'ARTICHOKE PIZZA', ox + 10, sgY + 4, fw - 20, '#fafcf7', 1);
  // Twin iconic glowing white pixel Artichoke emblems flanking the sign (front_01.jpg!)
  for (const ax of [ox + 5, ox + fw - 6]) {
    pixelEllipse(ctx, ax, sgY + 6, 3.2, 3.2, '#f2f7ee');
    px(ctx, ax, sgY + 3, '#ffffff');
    px(ctx, ax - 3, sgY + 8, '#dce6d8');
    px(ctx, ax + 3, sgY + 8, '#dce6d8');
    rect(ctx, ax - 1, sgY + 9, 2, 2, '#e8f0e4');
  }
  drawEavesShadow(ctx, ox, sgY + 13, fw, 3);

  // Brilliant white backlit marquee lettering & artichokes at night (front_01.jpg!)
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.98;
    drawCenteredPixelText(nctx, 'ARTICHOKE PIZZA', ox + 10, sgY + 4, fw - 20, '#ffffff', 1);
    for (const ax of [ox + 5, ox + fw - 6]) {
      pixelEllipse(nctx, ax, sgY + 6, 3.4, 3.4, '#ffffff');
    }
    nctx.restore();
  }

  // --- MUTED SAGE-OLIVE GREEN HORIZONTAL CLAPBOARD STOREFRONT (front_01 & side_01!) ---
  const stY = sgY + 13; // oy + 23
  const stH = oy + fh - 3 - stY; // 54px
  box(ctx, ox, stY, fw, stH, '#506353', '#273329');
  // Subtle horizontal sage-olive clapboard wood siding planks
  for (let py = stY + 4; py < stY + stH - 2; py += 5) {
    rect(ctx, ox + 1, py, fw - 2, 1, '#3d4d40');
    rect(ctx, ox + 1, py + 1, fw - 2, 1, '#617865');
  }

  // Left vertical-mullioned "PIZZA" glass windows (`ox + 4 .. ox + 36`)
  for (const wx of [ox + 4, ox + 20]) {
    box(ctx, wx, stY + 5, 14, stH - 12, '#3d4740', '#202922');
    rect(ctx, wx + 2, stY + 7, 10, stH - 16, '#5e4b3c');
    rect(ctx, wx + 2, stY + 7, 10, 4, '#6d8278'); // glass glare
    if (nctx) {
      rect(nctx, wx + 2, stY + 7, 10, stH - 16, PAL.winNightHi);
    }
  }

  // OPEN DOUBLE SLICE-SHOP ENTRANCE AT doorCx = ox + 56 SHOWING SUBWAY TILE, WOOD COUNTER & "CAL" FLAG!
  const dX = doorCx - 14; // ox + 42
  const dW = 28;
  box(ctx, dX, stY + 5, dW, stH - 5, '#ede8dc', '#1c241e');
  // Crisp white subway-tile interior back wall + glowing warm brass Edison bulbs (front_01.jpg!)
  for (let py = stY + 9; py < stY + 28; py += 4) {
    rect(ctx, dX + 2, py, dW - 4, 1, '#d1ccc0');
  }
  for (const bx0 of [dX + 6, dX + 14, dX + 22]) {
    rect(ctx, bx0, stY + 6, 1, 3, '#3b322b');
    rect(ctx, bx0 - 1, stY + 9, 3, 2, '#ffe48a');
  }
  // Iconic NAVY BLUE "CAL" FLAG hanging on back wall inside Artichoke Berkeley (front_01.jpg!)
  box(ctx, dX + 13, stY + 13, 12, 8, '#102d59', '#091a36');
  rect(ctx, dX + 15, stY + 16, 8, 2, '#f7c93e'); // gold "Cal" script!
  // Rich dark-walnut pizza display counter + giant cheesy slices on marble top!
  rect(ctx, dX + 2, stY + 26, dW - 4, 3, '#f2efe6'); // marble counter top
  rect(ctx, dX + 5, stY + 24, 5, 2, '#f0be4a');      // giant artichoke pie!
  rect(ctx, dX + 12, stY + 24, 5, 2, '#e6783c');     // Sicilian slice tray!
  box(ctx, dX + 2, stY + 29, dW - 4, 13, '#5c3c24', '#332012');
  // Checkered tile floor threshold & black door frame edges
  rect(ctx, dX + 2, stY + 42, dW - 4, 6, '#ded8c8');
  rect(ctx, dX + 4, stY + 43, dW - 8, 4, '#292c2e'); // black welcome floor mat
  rect(ctx, dX - 1, oy + fh - 3, dW + 2, 2, PAL.graniteLight);

  // Right green clapboard standing-shelf alcove + tiny caged marine wall lamps (detail_01.jpg!)
  const rx0 = dX + dW + 3; // ox + 73
  const rw0 = ox + fw - 4 - rx0;
  if (rw0 >= 14) {
    box(ctx, rx0, stY + 8, rw0, stH - 14, '#394a3c', '#232e25');
    for (let lx = rx0 + 4; lx < rx0 + rw0 - 2; lx += 7) {
      rect(ctx, lx, stY + 9, 2, 3, '#b8c2ba'); // industrial caged ceiling lights
      if (nctx) drawWarmGlow(nctx, lx + 1, stY + 13, 4, 3, PAL.winNightHi, 0.55);
    }
    rect(ctx, rx0, stY + stH - 18, rw0, 3, '#637a67'); // outdoor eating ledge
  }

  // Classic sticker-bombed sidewalk trash drum beside entrance (front_01 & side_01!)
  box(ctx, ox + 32, oy + fh - 17, 8, 14, '#2f3842', '#1a2026');
  rect(ctx, ox + 33, oy + fh - 14, 3, 2, '#ff6666');
  rect(ctx, ox + 36, oy + fh - 11, 3, 2, '#ffe052');
  rect(ctx, ox + 33, oy + fh - 8, 4, 2, '#66d9ff');

  // Warm late-night pizza counter interior glow on nightCanvas (front_01.jpg!)
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.78;
    rect(nctx, dX + 2, stY + 6, dW - 4, stH - 10, PAL.winNightHi);
    rect(nctx, dX + 4, stY + 10, dW - 8, 18, PAL.winNightCore);
    // Preserve Cal blue banner silhouette inside night glow!
    rect(nctx, dX + 13, stY + 13, 12, 8, '#163d78');
    rect(nctx, dX + 15, stY + 16, 8, 2, '#ffe066');
    nctx.globalAlpha = 0.45;
    rect(nctx, dX, oy + fh - 3, dW, 4, PAL.winNightHi);
    nctx.restore();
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
 * 15. 1951 COFFEE COMPANY (2410 Channing — Terracotta Arcade & Bright Patio!)
 * ========================================================================== */

function bakeCoffee1951(b) {
  // Footprint: (73, 116, w=6, h=5) -> 96x80 px; doorTile: (76, 121) -> doorCx = ox + 56
  // Directly matches front_01.jpg, detail_01.jpg, side_01.jpg!
  const g = makeBuildingCanvases(b, 20, 5, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 3, oy + fh - 12, fw + 6, 16, 0.28);

  // Upper terracotta-rose parapet frieze (`oy - 10 .. oy + 14`) (front_01.jpg!)
  const topY = oy - 10;
  box(ctx, ox, topY, fw, 24, '#9c584e', '#572d28');
  drawStuccoWall(ctx, ox + 1, topY + 1, fw - 2, 22, '#9c584e', '#b36b60', '#82453c', 1951);
  rect(ctx, ox - 1, topY - 1, fw + 2, 2, '#6e3a33');
  // Subtle crisp "1951 COFFEE" emblem banner centered cleanly on upper terracotta fascia!
  box(ctx, ox + 20, topY + 5, fw - 40, 12, '#302b2a', '#572d28');
  // Multicolor signature 1951 digits (coral-pink, sky-blue, yellow, white — side_01.jpg!)
  drawPixelText(ctx, '1', ox + 25, topY + 8, '#f05675', 1);
  drawPixelText(ctx, '9', ox + 29, topY + 8, '#66c9e8', 1);
  drawPixelText(ctx, '5', ox + 33, topY + 8, '#f7d84a', 1);
  drawPixelText(ctx, '1', ox + 37, topY + 8, '#ffffff', 1);
  drawPixelText(ctx, 'CAFE', ox + 45, topY + 8, '#f5efe0', 1);
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.92;
    drawPixelText(nctx, '1', ox + 25, topY + 8, '#ff7391', 1);
    drawPixelText(nctx, '9', ox + 29, topY + 8, '#85e0ff', 1);
    drawPixelText(nctx, '5', ox + 33, topY + 8, '#ffeb66', 1);
    drawPixelText(nctx, '1', ox + 37, topY + 8, '#ffffff', 1);
    drawPixelText(nctx, 'CAFE', ox + 45, topY + 8, PAL.winNightCore, 1);
    nctx.restore();
  }

  // --- RECESSED ESPRESSO-FRAMED GLASS STOREFRONT BEHIND COLONNADE (`oy + 14 .. oy + fh - 16`) ---
  const arcY = oy + 14;
  const arcBot = oy + fh - 16;
  const arcH = arcBot - arcY; // 50px
  box(ctx, ox + 2, arcY, fw - 4, arcH, '#4f2c27', '#331c19');
  drawEavesShadow(ctx, ox + 2, arcY, fw - 4, 4);

  // Recessed dark-bronze framed café windows & doors in the 3 arcade bays
  for (const [bx, bw, isDoor] of [[ox + 11, 22, false], [doorCx - 12, 24, true], [ox + fw - 23, 14, false]]) {
    // Upper dark-bronze divided transom panes
    box(ctx, bx, arcY + 4, bw, 9, '#4c6573', '#231e1d');
    rect(ctx, bx + (bw >> 1), arcY + 4, 1, 9, '#231e1d');
    if (isDoor) {
      drawDoor(ctx, nctx, bx + 2, arcY + 13, bw - 4, arcH - 13, {
        frame: '#231e1d',
        panel: '#382c29',
        doubleDoor: true,
        steps: false,
        warmColor: PAL.winNightHi,
      });
      // Iconic colorful rainbow welcome stripe on floor leading into 1951 Coffee (front_01.jpg!)
      rect(ctx, doorCx - 3, arcBot, 2, 13, '#f05675');
      rect(ctx, doorCx - 1, arcBot, 2, 13, '#f7d84a');
      rect(ctx, doorCx + 1, arcBot, 2, 13, '#5cc9eb');
    } else {
      box(ctx, bx, arcY + 13, bw, arcH - 13, '#3b4a52', '#231e1d');
      rect(ctx, bx + 2, arcY + 15, bw - 4, arcH - 17, '#614a38');
      if (nctx) rect(nctx, bx + 2, arcY + 15, bw - 4, arcH - 17, PAL.winNightMid);
    }
    if (nctx) rect(nctx, bx + 1, arcY + 5, bw - 2, 7, PAL.winNightMid);
  }

  // --- ICONIC CHUNKY TERRACOTTA ARCADE COLUMNS ON CONCRETE PLINTHS + WARM SCONCES! ---
  const colXs = [ox + 1, ox + 34, doorCx + 13, ox + fw - 10];
  for (const cx0 of colXs) {
    // Upper dusty-rose stucco pier shaft
    box(ctx, cx0, arcY - 1, 9, arcH - 14, '#a65e53', '#5c2f29');
    rect(ctx, cx0 + 1, arcY, 2, arcH - 16, '#bf7469');
    // Light-gray poured concrete pedestal base (`#b8baba`, front_01 & side_01!)
    box(ctx, cx0, arcBot - 15, 9, 16, '#b8baba', '#6b7070');
    rect(ctx, cx0 + 1, arcBot - 14, 3, 14, '#d1d4d4');
    // Glowing vertical warm architectural wall-sconce lamp mounted on every column!
    box(ctx, cx0 + 3, arcY + 7, 3, 9, '#fff0b3', '#4d4840');
    rect(ctx, cx0 + 4, arcY + 8, 1, 7, '#ffffff');
    if (nctx) {
      drawWarmGlow(nctx, cx0 + 4, arcY + 11, 4, 6, PAL.winNightHi, 0.56);
      rect(nctx, cx0 + 3, arcY + 7, 3, 9, '#ffffff');
    }
  }

  // --- VIBRANT SIDEWALK PATIO: CEDAR SUCCULENT PLANTER, BRIGHT YELLOW/RED TABLES & A-FRAME! ---
  const patY = arcBot; // oy + fh - 16
  // Warm sidewalk apron
  rect(ctx, ox, patY, fw, 13, '#cfc9bc');
  rect(ctx, ox + 1, patY, fw - 2, 1, '#b5afa2');
  // Re-stamp colorful rainbow entrance stripe cleanly on sidewalk apron
  rect(ctx, doorCx - 3, patY, 2, 13, '#eb5475');
  rect(ctx, doorCx - 1, patY, 2, 13, '#f7d84a');
  rect(ctx, doorCx + 1, patY, 2, 13, '#52c2e6');

  // Chunky natural cedar wood planter box overflowing with rosettes & succulents (side_01.jpg!)
  box(ctx, ox + 2, patY + 3, 24, 10, '#c49664', PAL.outWood);
  rect(ctx, ox + 3, patY + 6, 22, 1, '#9c7144');
  rect(ctx, ox + 3, patY + 9, 22, 1, '#9c7144');
  for (let sx = ox + 4; sx < ox + 24; sx += 5) {
    pixelEllipse(ctx, sx + 1, patY + 2, 3.2, 2.4, PAL.oakDark);
    pixelEllipse(ctx, sx + 1, patY + 1, 2.3, 1.8, (sx % 10 === 0) ? '#7ab57c' : PAL.oakHi);
  }
  px(ctx, ox + 14, patY, '#e63e3e'); // tiny crimson succulent flower!

  // Bright SUNSHINE YELLOW & CORAL RED outdoor metal bistro tables (side_01.jpg!)
  // Yellow bistro table left of rainbow path
  rect(ctx, ox + 34, patY + 6, 2, 6, '#bda11e');
  pixelEllipse(ctx, ox + 35, patY + 5, 5.5, 2.4, '#8c7514');
  pixelEllipse(ctx, ox + 35, patY + 4, 4.8, 2.0, '#ffe347');
  // Red bistro table right of rainbow path
  rect(ctx, doorCx + 14, patY + 6, 2, 6, '#a32929');
  pixelEllipse(ctx, doorCx + 15, patY + 5, 5.2, 2.2, '#7d1e1e');
  pixelEllipse(ctx, doorCx + 15, patY + 4, 4.5, 1.8, '#f04b43');

  // Iconic Black "1951 COFFEE" A-frame chalkboard sign at right edge (side_01.jpg!)
  box(ctx, ox + fw - 14, patY + 1, 11, 12, '#27292c', '#121315');
  rect(ctx, ox + fw - 12, patY + 4, 2, 2, '#f05675');
  rect(ctx, ox + fw - 10, patY + 4, 2, 2, '#66c9e8');
  rect(ctx, ox + fw - 8, patY + 4, 2, 2, '#f7d84a');
  rect(ctx, ox + fw - 12, patY + 8, 7, 1, '#eb5475');
  rect(ctx, ox + fw - 12, patY + 9, 7, 1, '#52c2e6');

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 16. YIFANG TAIWAN FRUIT TEA (2516 Bancroft — Espresso Trim & Pineapple Sign!)
 * ========================================================================== */

function bakeYifangTea(b) {
  // Footprint: (73, 107, w=6, h=5) -> 96x80 px; doorTile: (76, 112) -> doorCx = ox + 56
  // Directly matches front_01.jpg & side_01.jpg!
  const g = makeBuildingCanvases(b, 24, 5, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 3, oy + fh - 12, fw + 6, 16, 0.28);

  // --- HISTORIC 2ND-STORY CREAM-WHITE BANCROFT FACADE + DARK EAVES BRACKETS (side_01.jpg!) ---
  const upY = oy - 18;
  box(ctx, ox, upY, fw, 24, '#f0ead8', '#7a7467');
  rect(ctx, ox + 1, upY + 1, fw - 2, 3, '#3b2d26'); // dark wood roof eaves overhang
  for (let bx = ox + 4; bx < ox + fw - 4; bx += 10) {
    rect(ctx, bx, upY + 4, 2, 3, '#4f3d33'); // classical wood roof corbels
  }
  // Tall classical 2nd-story windows with dark-brown sill hoods & tiny sculpted white rosette!
  for (const wx of [ox + 10, ox + 40, ox + 70]) {
    rect(ctx, wx - 1, upY + 8, 16, 2, '#3d2f28');
    drawWindow(ctx, nctx, wx, upY + 10, 14, 13, {
      frame: '#d6cfbd',
      sill: '#3d2f28',
      lit: hash2D(wx, upY, 2516) > 0.3,
      warmColor: PAL.winNightMid,
    });
  }

  // --- BOLD DARK ESPRESSO-BROWN WOODEN ENTABLATURE & PILASTERS (side_01.jpg!) ---
  const entY = oy + 6;
  drawCornice(ctx, ox - 1, entY, fw + 2, 7, {
    hi: '#4a3d37',
    mid: '#302723',
    dark: '#1c1614',
    outline: '#120e0d',
    dentils: false,
  });

  const stY = entY + 7; // oy + 13
  const stH = oy + fh - 3 - stY; // 64px
  box(ctx, ox, stY, fw, stH, '#2e2521', '#171210');

  // Heavy dark espresso-brown classical storefront pilasters framing left & right edges!
  for (const px0 of [ox, ox + fw - 10]) {
    box(ctx, px0, stY, 10, stH, '#302723', '#171210');
    rect(ctx, px0 + 2, stY + 4, 6, stH - 12, '#241c19'); // recessed pilaster flute panel
    rect(ctx, px0 + 1, stY + 1, 2, stH - 2, '#473a34');
    box(ctx, px0 - 1, oy + fh - 11, 12, 8, '#382e29', '#171210'); // plinth base
  }

  // --- ICONIC CREAM-PARCHMENT "YI FANG" TAIWAN FRUIT TEA BANNER HEADER (side_01.jpg!) ---
  const banX = ox + 10;
  const banW = fw - 20; // 76px
  box(ctx, banX, stY + 2, banW, 13, '#f5ecd4', '#594431');
  rect(ctx, banX + 2, stY + 4, banW - 4, 1, '#c9b487'); // subtle traditional border line
  drawCenteredPixelText(ctx, 'YI FANG TEA', banX + 2, stY + 6, banW - 4, '#3d2d22', 1);
  // Tiny traditional red Taiwanese oval family seal stamp on banner!
  rect(ctx, banX + banW - 7, stY + 5, 3, 5, '#c92e2e');
  // Small dark multi-pane transom bar directly beneath cream banner
  rect(ctx, banX, stY + 15, banW, 6, '#3b4a52');
  for (let tx = banX + 12; tx < banX + banW - 4; tx += 14) {
    rect(ctx, tx, stY + 15, 2, 6, '#4d3a2c');
  }

  // --- WARM HONEY-CEDAR WINDOW & DOORWAY + INDIGO NOREN CURTAINS + TAN TILE BASE ---
  const lwY = stY + 21; // oy + 34
  const tileY = oy + fh - 16;
  const winH = tileY - lwY;

  // Left tea-bar display window (`ox + 11 .. ox + 45`) framed in warm honey-oak wood (front_01 & side_01!)
  box(ctx, ox + 11, lwY, 34, winH, '#526770', '#8f5f34');
  // Authentic INDIGO JAPANESE/TAIWANESE NOREN CURTAIN draped at top of window w/ white fruit icons (front_01!)
  rect(ctx, ox + 12, lwY + 1, 32, 8, '#3d4c73');
  rect(ctx, ox + 22, lwY + 4, 1, 5, '#526770'); // noren split 1
  rect(ctx, ox + 33, lwY + 4, 1, 5, '#526770'); // noren split 2
  px(ctx, ox + 17, lwY + 4, '#f5f2e6'); // white citrus icon
  px(ctx, ox + 27, lwY + 4, '#f5f2e6'); // white pineapple icon
  px(ctx, ox + 38, lwY + 4, '#f5f2e6'); // white apple icon
  // Warm bright glowing fruit-tea counter + circular black "一芳" glass decal!
  rect(ctx, ox + 12, lwY + 9, 32, winH - 10, '#856544');
  pixelEllipse(ctx, ox + 28, lwY + 18, 6, 6, '#262422');
  rect(ctx, ox + 25, lwY + 16, 6, 1, '#ffffff');
  rect(ctx, ox + 27, lwY + 18, 2, 4, '#ffffff');
  // Tan square ceramic tile knee-wall directly beneath window (side_01.jpg!)
  box(ctx, ox + 11, tileY, 34, 13, '#a68b76', '#5e4b3d');
  for (let py = tileY + 3; py < tileY + 12; py += 3) rect(ctx, ox + 12, py, 32, 1, '#c9b7a5');
  for (let px0 = ox + 14; px0 < ox + 44; px0 += 4) rect(ctx, px0, tileY + 1, 1, 11, '#c9b7a5');

  // Warm honey-cedar framed glass entrance aligned cleanly to doorCx = ox + 56!
  drawDoor(ctx, nctx, doorCx - 9, lwY, 18, oy + fh - 3 - lwY, {
    frame: '#8f5f34',
    panel: '#b07b48',
    doubleDoor: false,
    steps: true,
    warmColor: PAL.winNightHi,
  });
  // Small glowing fruit-tea menu strip beside door
  box(ctx, doorCx + 10, lwY + 2, 11, winH - 2, '#594431', '#2e2521');
  rect(ctx, doorCx + 12, lwY + 5, 7, 14, '#f5e2a3');
  box(ctx, doorCx + 10, tileY, 11, 13, '#a68b76', '#5e4b3d');

  // --- ICONIC SQUARE WHITE HANGING PINEAPPLE BLADE SIGN AT RIGHT CORNER (side_01.jpg!) ---
  const sgX = ox + fw - 17;
  const sgY = stY + 5;
  rect(ctx, sgX - 1, sgY - 2, 20, 1, '#1c1816'); // black iron hanging bracket
  box(ctx, sgX, sgY, 18, 19, '#f2f0eb', '#4d4843');
  // Detailed miniature pixel PINEAPPLE illustration inside square white sign!
  rect(ctx, sgX + 7, sgY + 2, 4, 2, '#3d593a'); // pineapple leafy crown
  px(ctx, sgX + 8, sgY + 1, '#3d593a');
  px(ctx, sgX + 10, sgY + 1, '#3d593a');
  pixelEllipse(ctx, sgX + 9, sgY + 7, 3.6, 4.0, '#363636');
  pixelEllipse(ctx, sgX + 9, sgY + 7, 2.6, 3.0, '#d9cfc1');
  px(ctx, sgX + 8, sgY + 6, '#363636');
  px(ctx, sgX + 10, sgY + 8, '#363636');
  // Tiny "YI FANG" bars + red seal dot on hanging sign
  rect(ctx, sgX + 3, sgY + 13, 10, 2, '#242220');
  rect(ctx, sgX + 4, sgY + 16, 8, 1, '#66635e');
  rect(ctx, sgX + 14, sgY + 11, 2, 3, '#c92e2e'); // signature red seal!

  // Warm Taiwanese tea-house night illumination!
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.84;
    rect(nctx, banX + 1, stY + 3, banW - 2, 11, '#fff3cc');
    drawCenteredPixelText(nctx, 'YI FANG TEA', banX + 2, stY + 6, banW - 4, '#3d2d22', 1);
    rect(nctx, ox + 12, lwY + 9, 32, winH - 10, PAL.winNightHi);
    rect(nctx, doorCx + 12, lwY + 5, 7, 14, PAL.winNightCore);
    rect(nctx, sgX + 1, sgY + 1, 16, 17, '#faf7ed');
    pixelEllipse(nctx, sgX + 9, sgY + 7, 3.2, 3.6, '#363636');
    rect(nctx, sgX + 3, sgY + 13, 10, 2, '#242220');
    rect(nctx, sgX + 14, sgY + 11, 2, 3, '#e63939');
    nctx.restore();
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
 * 17. D'YAR MEDITERRANEAN (2511 Durant — Wine Stucco, Green Awning & Neon!)
 * ========================================================================== */

function bakeDyarMed(b) {
  // Footprint: (66, 116, w=6, h=5) -> 96x80 px; doorTile: (69, 121) -> doorCx = ox + 56
  // Directly matches front_01.jpg, side_01.jpg, street_01.jpg!
  const g = makeBuildingCanvases(b, 18, 5, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56
  const cx = ox + (fw >> 1);

  drawGroundShadow(ctx, ox - 3, oy + fh - 12, fw + 6, 16, 0.28);

  // Rich WINE-BURGUNDY / PLUM 1-story Durant storefront carcass (front_01 & side_01!)
  const wallY = oy - 8;
  const wallH = oy + fh - 3 - wallY; // 85px
  box(ctx, ox, wallY, fw, wallH, '#7d4343', '#422020');
  drawStuccoWall(ctx, ox + 1, wallY + 1, fw - 2, wallH - 2, '#7d4343', '#915252', '#663434', 2511);
  rect(ctx, ox - 1, wallY - 1, fw + 2, 2, '#592c2c');

  // Classic vintage cream signboard mounted above awning (front_01 & side_01!)
  box(ctx, cx - 22, wallY + 3, 44, 9, '#e6e0cc', '#522929');
  drawCenteredPixelText(ctx, "D'YAR MED", cx - 20, wallY + 5, 40, '#2e546b', 1);

  // --- ICONIC CURVED DEEP FOREST-GREEN CANVAS AWNING ("D'YAR / FALAFEL") ---
  const awY = oy + 6;
  const awH = 22;
  for (let row = 0; row < awH; row++) {
    const flare = row < 8 ? Math.round((row / 7) * 3) : 3;
    const rx = ox - flare + 1;
    const rw = fw + flare * 2 - 2;
    const col = row < 4 ? '#1d7553' : row < 15 ? '#135c40' : '#0e4a33';
    px(ctx, rx - 1, awY + row, '#082b1e');
    px(ctx, rx + rw, awY + row, '#082b1e');
    rect(ctx, rx, awY + row, rw, 1, col);
  }
  rect(ctx, ox, awY - 1, fw, 1, '#082b1e');
  drawCenteredPixelText(ctx, "D'YAR", ox + 2, awY + 6, fw - 4, '#ffffff', 1, '#082b1e');
  drawCenteredPixelText(ctx, 'FALAFEL - KABAB', ox + 2, awY + 14, fw - 4, '#e8f5ee', 1, '#082b1e');
  drawEavesShadow(ctx, ox, awY + awH, fw, 3);
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.78;
    drawCenteredPixelText(nctx, "D'YAR", ox + 2, awY + 6, fw - 4, '#ffffff', 1);
    nctx.restore();
  }

  // --- TERRACOTTA-TRIMMED WINDOWS W/ GLOWING RED "FALAFEL" & "KABAB" NEON + WOOD PANELING ---
  const stY = awY + awH + 1; // oy + 29
  const panY = oy + fh - 21;
  const winH = panY - stY;

  // Vertical wood-planked wine-burgundy lower wainscoting (side_01.jpg!)
  box(ctx, ox + 4, panY, 44, 18, '#8a4335', '#4a2018');
  for (let wx = ox + 8; wx < ox + 46; wx += 5) {
    rect(ctx, wx, panY + 1, 1, 16, '#632c22');
  }
  // Warm terracotta-orange window trim band ("SALADS - FALAFEL - GYRO")
  rect(ctx, ox + 4, panY - 3, 44, 3, '#c76136');

  // 3-pane storefront window (`ox + 4 .. ox + 48`) with glowing RED NEON "FALAFEL" & "KABAB"!
  box(ctx, ox + 4, stY, 44, winH - 2, '#2d2424', '#6b3324');
  // Window mullions
  rect(ctx, ox + 18, stY + 1, 2, winH - 4, '#8a4335');
  rect(ctx, ox + 33, stY + 1, 2, winH - 4, '#8a4335');
  // Glowing red neon tubes ("FALAFEL" + blue/green "OPEN" in middle pane, red "KABAB" in right pane!)
  rect(ctx, ox + 20, stY + 4, 12, 2, '#ff473d'); // red FALAFEL neon!
  rect(ctx, ox + 22, stY + 7, 8, 2, '#59b2ff');  // blue OPEN neon!
  rect(ctx, ox + 23, stY + 9, 6, 1, '#4df076');  // green underline!
  rect(ctx, ox + 36, stY + 4, 10, 2, '#ff473d'); // red KABAB neon!
  // Colorful gyro/falafel plate posters in lower window!
  rect(ctx, ox + 6, stY + 11, 10, 12, '#e8d8b5');
  rect(ctx, ox + 8, stY + 13, 6, 5, '#c97c38');
  rect(ctx, ox + 21, stY + 11, 10, 12, '#e8d8b5');
  rect(ctx, ox + 23, stY + 13, 6, 5, '#4e9c46');

  // Recessed warm dark-wood entrance door aligned to doorCx = ox + 56!
  drawDoor(ctx, nctx, doorCx - 8, stY + 2, 18, oy + fh - 5 - stY, {
    frame: '#422018',
    panel: '#733b24',
    doubleDoor: false,
    steps: true,
    warmColor: PAL.winNightGlow,
  });

  // Right burgundy flank wall + warm food poster
  box(ctx, doorCx + 12, stY + 2, ox + fw - 4 - (doorCx + 12), winH + 15, '#733a3a', '#422020');
  box(ctx, doorCx + 15, stY + 8, 12, 15, '#e8d8b5', '#422020');

  // SIGNATURE BRIGHT ORANGE HIGH-TOP BARSTOOLS & SILVER ROUND BISTRO TABLES (street_01.jpg!)
  for (const tx0 of [ox + 15, ox + 37]) {
    rect(ctx, tx0, oy + fh - 12, 2, 9, '#a6aeb5');
    rect(ctx, tx0 - 3, oy + fh - 4, 8, 1, '#7a838c');
    pixelEllipse(ctx, tx0 + 1, oy + fh - 12, 5.2, 2.2, '#8b959e');
    pixelEllipse(ctx, tx0 + 1, oy + fh - 13, 4.4, 1.6, '#dce3eb');
    // Bright orange metal stools beside table!
    box(ctx, tx0 - 7, oy + fh - 9, 5, 6, '#e66335', '#7a2b14');
    box(ctx, tx0 + 4, oy + fh - 9, 5, 6, '#e66335', '#7a2b14');
  }

  // Blazing red/blue/green Mediterranean window neon at night!
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.38;
    rect(nctx, ox + 6, stY + 2, 40, winH - 5, PAL.winNightMid);
    nctx.globalAlpha = 1.0;
    rect(nctx, ox + 20, stY + 4, 12, 2, '#ff4d42');
    rect(nctx, ox + 22, stY + 7, 8, 2, '#78d4ff');
    rect(nctx, ox + 23, stY + 9, 6, 1, '#5eff88');
    rect(nctx, ox + 36, stY + 4, 10, 2, '#ff4d42');
    nctx.restore();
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
 * 18. CAL GYRO MEDITERRANEAN (2519 Durant Food Court — Amber Eaves & Navy Sign!)
 * ========================================================================== */

function bakeCalGyro(b) {
  // Footprint: (99, 116, w=6, h=5) -> 96x80 px; doorTile: (102, 121) -> doorCx = ox + 56
  // Directly matches Durant Food Court architecture in front_01.jpg, detail_01.jpg, side_01.jpg!
  // padSide = 4 so it sits seamlessly beside sibling Durant Food Court neighbor Bear's Ramen!
  const g = makeBuildingCanvases(b, 18, 4, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 2, oy + fh - 12, fw + 4, 16, 0.28);

  // --- ICONIC DURANT FOOD COURT CANOPY: TEAL FASCIA, ORANGE-RED RAFTERS & AMBER SLATTED WOOD! ---
  const rfY = oy - 6;
  // Deep emerald-teal upper roof fascia beam (`#1b6e58`, front_01 & side_01!)
  box(ctx, ox, rfY, fw, 7, '#1b6e58', '#0e3d31');
  rect(ctx, ox + 1, rfY + 1, fw - 2, 2, '#2a8f74');

  // Warm golden-amber horizontal slatted cedar wood soffit overhang (`#e09b38`, detail_01.jpg!)
  const sofY = rfY + 7; // oy + 1
  const sofH = 19;
  box(ctx, ox, sofY, fw, sofH, '#e09b38', '#6b4212');
  for (let py = sofY + 2; py < sofY + sofH - 1; py += 2) {
    rect(ctx, ox + 1, py, fw - 2, 1, '#b87620');
  }
  // Bold projecting ORANGE-RED structural rafter bracket ends (`#d15338`, front_01 & side_01!)
  for (const rx of [ox + 6, ox + 30, ox + 58, ox + fw - 12]) {
    box(ctx, rx, rfY + 2, 7, 13, '#d15338', '#6e2315');
    rect(ctx, rx + 1, rfY + 3, 2, 11, '#eb7257');
  }
  drawEavesShadow(ctx, ox, sofY + sofH, fw, 3);

  // --- SIGNATURE PARALLELOGRAM WOOD-FRAMED DEEP NAVY "CAL GYROS" HANGING SIGN (detail_01!) ---
  const sgX = ox + 10;
  const sgY = sofY + 4;
  const sgW = 46;
  const sgH = 14;
  // Skewed parallelogram pixel frame (wood frame + deep royal-navy core + gold letters!)
  for (let row = 0; row < sgH; row++) {
    const skew = Math.round((sgH - 1 - row) * 0.25);
    const rx = sgX + skew;
    rect(ctx, rx - 1, sgY + row, sgW + 2, 1, '#5c4128');
    rect(ctx, rx, sgY + row, sgW, 1, (row <= 1 || row >= sgH - 2) ? '#deb882' : '#162857');
    if (row > 1 && row < sgH - 2) {
      rect(ctx, rx, sgY + row, 2, 1, '#deb882');
      rect(ctx, rx + sgW - 2, sgY + row, 2, 1, '#b8905c');
    }
  }
  drawCenteredPixelText(ctx, 'CAL GYROS', sgX + 3, sgY + 5, sgW - 4, '#f5c94c', 1);
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.92;
    drawCenteredPixelText(nctx, 'CAL GYROS', sgX + 3, sgY + 5, sgW - 4, '#ffe478', 1);
    nctx.restore();
  }

  // --- BLACK-FRAMED FOOD COURT STOREFRONT + BLUE-AND-WHITE MEDITERRANEAN TILES (side_01!) ---
  const stY = sofY + sofH; // oy + 20
  const stH = oy + fh - 3 - stY; // 57px
  box(ctx, ox, stY, fw, stH, '#212529', '#111417');

  // Wide display window on left (`ox + 3 .. ox + 45`) + warm gyro spit counter inside!
  const winH = stH - 15;
  box(ctx, ox + 3, stY + 3, 42, winH, '#362d26', '#14171a');
  rect(ctx, ox + 5, stY + 5, 38, winH - 4, '#5e4430');
  rect(ctx, ox + 22, stY + 3, 2, winH, '#191c20');
  // Glowing blue/red "OPEN" neon sign + rotating gyro spit & colorful menu boards!
  box(ctx, ox + 7, stY + 7, 11, 6, '#1c2b47', '#5cb2ff');
  rect(ctx, ox + 9, stY + 9, 7, 2, '#ff5959');
  rect(ctx, ox + 28, stY + 12, 8, 12, '#a86432'); // vertical gyro rotisserie cone!
  rect(ctx, ox + 27, stY + 10, 10, 2, '#d8dfe6');
  // Vibrant food photos strip above blue-and-white decorative tiles (side_01.jpg!)
  rect(ctx, ox + 5, stY + winH - 6, 38, 5, '#f2e8cf');
  for (let px0 = ox + 7; px0 < ox + 41; px0 += 6) {
    rect(ctx, px0, stY + winH - 5, 4, 3, (px0 % 12 === 0) ? '#d95432' : '#4fa34d');
  }
  // Authentic BLUE-AND-WHITE MEDITERRANEAN MOSAIC TILE BASE (side_01.jpg!)
  const tileY = stY + winH + 3;
  box(ctx, ox + 3, tileY, 42, 11, '#2957a3', '#16305c');
  for (let py = tileY + 2; py < tileY + 10; py += 4) {
    for (let px0 = ox + 5; px0 < ox + 43; px0 += 4) {
      rect(ctx, px0, py, 2, 2, '#eef5ff');
    }
  }

  // Open black-framed glass food court door aligned cleanly to doorCx = ox + 56!
  drawDoor(ctx, nctx, doorCx - 9, stY + 4, 18, stH - 5, {
    frame: '#14171a',
    panel: '#282d33',
    doubleDoor: false,
    steps: true,
    warmColor: PAL.winNightHi,
  });

  // Right storefront pane + mini Durant Food Court octagonal concrete planter & cedar bench (front_01!)
  const rx0 = doorCx + 11; // ox + 67
  const rw0 = ox + fw - 3 - rx0;
  box(ctx, rx0, stY + 3, rw0, winH, '#362d26', '#14171a');
  rect(ctx, rx0 + 2, stY + 5, rw0 - 4, winH - 4, '#594230');
  box(ctx, rx0, tileY, rw0, 11, '#2957a3', '#16305c');
  // Warm cedar outdoor picnic bench & planter tuft at bottom-right
  box(ctx, ox + fw - 26, oy + fh - 11, 22, 8, '#9e9b93', '#54524c');
  rect(ctx, ox + fw - 24, oy + fh - 12, 18, 3, PAL.oakMid);
  px(ctx, ox + fw - 18, oy + fh - 13, PAL.oakHi);
  px(ctx, ox + fw - 12, oy + fh - 13, PAL.oakHi);

  // Night warm food court glow + glowing OPEN sign!
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.80;
    rect(nctx, ox + 5, stY + 5, 38, winH - 4, PAL.winNightHi);
    rect(nctx, rx0 + 2, stY + 5, rw0 - 4, winH - 4, PAL.winNightMid);
    rect(nctx, ox + 22, stY + 3, 2, winH, '#191c20');
    nctx.globalAlpha = 1.0;
    box(nctx, ox + 7, stY + 7, 11, 6, '#274880', '#70c8ff');
    rect(nctx, ox + 9, stY + 9, 7, 2, '#ff6666');
    nctx.restore();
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
 * 19. BEAR'S RAMEN HOUSE (2521D Durant — Yellow Sign, Ramen Wall & Kiosks!)
 * ========================================================================== */

function bakeBearsRamen(b) {
  // Footprint: (105, 116, w=6, h=5) -> 96x80 px; doorTile: (108, 121) -> doorCx = ox + 56
  // Directly matches front_01.jpg & detail_01.jpg! Seamlessly pairs with Cal Gyro (`padSide = 4`)!
  const g = makeBuildingCanvases(b, 18, 4, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 2, oy + fh - 12, fw + 4, 16, 0.28);

  // --- MATCHING DURANT FOOD COURT CANOPY (Teal Fascia, Orange-Red Rafters & Amber Wood Slats!) ---
  const rfY = oy - 6;
  box(ctx, ox, rfY, fw, 7, '#1b6e58', '#0e3d31');
  rect(ctx, ox + 1, rfY + 1, fw - 2, 2, '#2a8f74');

  const sofY = rfY + 7; // oy + 1
  const sofH = 19;
  box(ctx, ox, sofY, fw, sofH, '#e09b38', '#6b4212');
  for (let py = sofY + 2; py < sofY + sofH - 1; py += 2) {
    rect(ctx, ox + 1, py, fw - 2, 1, '#b87620');
  }
  for (const rx of [ox + 6, ox + 34, ox + 64, ox + fw - 12]) {
    box(ctx, rx, rfY + 2, 7, 13, '#d15338', '#6e2315');
    rect(ctx, rx + 1, rfY + 3, 2, 11, '#eb7257');
  }
  // Tiny Edison string light bulbs strung along wood soffit (front_01.jpg!)
  drawStringLights(ctx, nctx, ox + 4, sofY + sofH - 2, ox + fw - 4, sofY + sofH - 2, 2, 7, PAL.winNightCore);
  drawEavesShadow(ctx, ox, sofY + sofH, fw, 3);

  // --- SIGNATURE BRIGHT GOLDEN-YELLOW PARALLELOGRAM "BEAR'S RAMEN" HANGING SIGN (detail_01!) ---
  const sgX = ox + 10;
  const sgY = sofY + 3;
  const sgW = 54;
  const sgH = 15;
  for (let row = 0; row < sgH; row++) {
    const skew = Math.round((sgH - 1 - row) * 0.25);
    const rx = sgX + skew;
    rect(ctx, rx - 1, sgY + row, sgW + 2, 1, '#5c4128');
    rect(ctx, rx, sgY + row, sgW, 1, (row <= 1 || row >= sgH - 2) ? '#deb882' : '#f2c72e');
    if (row > 1 && row < sgH - 2) {
      rect(ctx, rx, sgY + row, 2, 1, '#deb882');
      rect(ctx, rx + sgW - 2, sgY + row, 2, 1, '#b8905c');
    }
  }
  drawCenteredPixelText(ctx, "BEAR'S RAMEN", sgX + 3, sgY + 5, sgW - 4, '#1c1d1f', 1);
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.88;
    rect(nctx, sgX + 4, sgY + 2, sgW - 6, sgH - 4, '#ffe666');
    drawCenteredPixelText(nctx, "BEAR'S RAMEN", sgX + 3, sgY + 5, sgW - 4, '#1c1d1f', 1);
    nctx.restore();
  }

  // --- BLACK-FRAMED RAMEN SHOP WINDOW W/ "GO BEAR'S", RAMEN PHOTO WALL & ORDER KIOSKS! ---
  const stY = sofY + sofH; // oy + 20
  const stH = oy + fh - 3 - stY; // 57px
  box(ctx, ox, stY, fw, stH, '#212529', '#111417');

  // Wide left ramen window (`ox + 3 .. ox + 45`)
  box(ctx, ox + 3, stY + 3, 42, stH - 5, '#3b332c', '#14171a');
  // Warm bright noodle bar counter & white glass pendant lamps inside (front_01.jpg!)
  rect(ctx, ox + 5, stY + 5, 38, stH - 9, '#694f37');
  rect(ctx, ox + 11, stY + 6, 3, 4, '#f2efe6');
  rect(ctx, ox + 28, stY + 6, 3, 4, '#f2efe6');
  // Signature yellow "GO BEAR'S" lettering painted on upper glass (front_01.jpg!)
  drawCenteredPixelText(ctx, "GO BEAR'S", ox + 5, stY + 11, 38, '#ffe052', 1, '#261e16');
  // Red "Open" sign on right side of window
  box(ctx, ox + 35, stY + 18, 8, 5, '#d93636', '#ffffff');
  // Colorful RAMEN BOWL PHOTO GRID filling lower half of window (front_01.jpg!)
  const pgY = stY + 27;
  rect(ctx, ox + 4, pgY, 40, stH - 29, '#f2eee4');
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const bx0 = ox + 5 + col * 10;
      const by0 = pgY + 2 + row * 12;
      rect(ctx, bx0, by0, 8, 10, '#362d26');
      pixelEllipse(ctx, bx0 + 4, by0 + 5, 3.2, 3.2, (col + row) % 2 === 0 ? '#eb8f34' : '#d9483b');
      px(ctx, bx0 + 3, by0 + 4, '#fff2b3'); // ramen egg yolk!
      px(ctx, bx0 + 5, by0 + 6, '#59b54c'); // green scallions!
    }
  }

  // Twin standing silver touchscreen "ORDER HERE" blue-header kiosks outside window (front_01.jpg!)
  for (const kx of [ox + 17, ox + 33]) {
    rect(ctx, kx + 2, oy + fh - 16, 3, 13, '#98a1ab'); // silver pedestal stand
    rect(ctx, kx, oy + fh - 4, 7, 2, '#5c646e');
    box(ctx, kx - 1, oy + fh - 24, 9, 9, '#23282e', '#7a838c'); // tilted touchscreen
    rect(ctx, kx, oy + fh - 26, 7, 2, '#2488db'); // blue "ORDER HERE" topper!
    rect(ctx, kx + 1, oy + fh - 22, 5, 5, '#ffe066'); // glowing tap-to-order screen!
  }

  // Open black-framed glass entrance door aligned cleanly to doorCx = ox + 56!
  drawDoor(ctx, nctx, doorCx - 9, stY + 4, 18, stH - 5, {
    frame: '#14171a',
    panel: '#282d33',
    doubleDoor: false,
    steps: true,
    warmColor: PAL.winNightHi,
  });
  // Right dark-navy / glass side bay (`ox + 67 .. ox + fw - 3`)
  const rx0 = doorCx + 11;
  const rw0 = ox + fw - 3 - rx0;
  box(ctx, rx0, stY + 3, rw0, stH - 5, '#2b323b', '#14171a');
  rect(ctx, rx0 + 2, stY + 6, rw0 - 4, 16, '#526878');
  rect(ctx, rx0 + 2, stY + 24, rw0 - 4, stH - 29, '#192d57'); // navy lower panel (front_01.jpg!)

  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.78;
    rect(nctx, ox + 5, stY + 5, 38, 22, PAL.winNightHi);
    rect(nctx, rx0 + 2, stY + 6, rw0 - 4, 16, PAL.winNightMid);
    nctx.globalAlpha = 0.96;
    drawCenteredPixelText(nctx, "GO BEAR'S", ox + 5, stY + 11, 38, '#fff275', 1);
    for (const kx of [ox + 17, ox + 33]) {
      rect(nctx, kx + 1, oy + fh - 22, 5, 5, '#fff6a3');
    }
    nctx.restore();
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
 * 20. BANSHO RAMEN (2502 Telegraph — Dark Shingles, Crimson Soffit & Brush Logo!)
 * ========================================================================== */

function bakeBanshoRamen(b) {
  // Footprint: (114, 116, w=6, h=5) -> 96x80 px; doorTile: (117, 121) -> doorCx = ox + 56
  // Directly matches front_01.jpg & side_01.jpg!
  const g = makeBuildingCanvases(b, 18, 5, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 3, oy + fh - 12, fw + 6, 16, 0.28);

  // --- SLOPED DARK CHARCOAL-SLATE WOOD SHINGLE OVERHANG + VIBRANT CRIMSON SOFFIT! ---
  // Directly matches side_01.jpg & front_01.jpg!
  const rfY = oy - 10;
  const rfH = 14;
  for (let row = 0; row < rfH; row++) {
    const ins = Math.round(4 * (1 - row / (rfH - 1)));
    const rx = ox - 1 + ins;
    const rw = fw + 2 - ins * 2;
    px(ctx, rx - 1, rfY + row, '#1c232b');
    px(ctx, rx + rw, rfY + row, '#1c232b');
    rect(ctx, rx, rfY + row, rw, 1, (row % 4 === 0) ? '#55616e' : (row % 4 === 3) ? '#2a323b' : '#3d4752');
    for (let sx = rx + 5; sx < rx + rw - 3; sx += 7) {
      px(ctx, sx, rfY + row, '#242b33'); // rough slate shingle vertical joints!
    }
  }
  rect(ctx, ox + 2, rfY - 1, fw - 4, 1, '#1c232b');
  // Vibrant CRIMSON-RED underside soffit plank ceiling (`#c73e47`, side_01.jpg!)
  box(ctx, ox - 1, rfY + rfH, fw + 2, 5, '#c73e47', '#6e1b22');
  for (let sx = ox + 3; sx < ox + fw - 1; sx += 5) {
    rect(ctx, sx, rfY + rfH + 1, 1, 3, '#9c2932');
  }
  drawEavesShadow(ctx, ox, rfY + rfH + 5, fw, 2);

  // --- BRIGHT CRIMSON VERTICAL BOARD-AND-BATTEN SIDING + MATTE-BLACK SIGN HEADER ---
  const stY = rfY + rfH + 5; // oy + 9
  const stH = oy + fh - 3 - stY; // 68px
  box(ctx, ox, stY, fw, stH, '#cc3b44', '#63171e');
  for (let vx = ox + 3; vx < ox + fw - 2; vx += 4) {
    rect(ctx, vx, stY + 1, 1, stH - 2, '#9e2630');
    rect(ctx, vx + 1, stY + 1, 1, stH - 2, '#e0535c');
  }

  // Matte-black upper sign band (`stY + 2 .. stY + 18`) with circular red/white 万象 + "BANSHO RAMEN"!
  const hdX = ox + 4;
  const hdW = fw - 8; // 88px
  box(ctx, hdX, stY + 2, hdW, 15, '#1b1d20', '#111214');
  // Iconic circular white & crimson Zen brush-circle logo ("万象", front_01 & side_01!)
  const cCx = hdX + 10;
  const cCy = stY + 9;
  pixelEllipse(ctx, cCx, cCy, 6.2, 6.2, '#ffffff');
  pixelEllipse(ctx, cCx, cCy, 5.2, 5.2, '#cc2b34');
  pixelEllipse(ctx, cCx + 1, cCy + 1, 3.8, 3.8, '#ffffff');
  // Tiny crimson brush calligraphy inside circle
  rect(ctx, cCx - 2, cCy - 1, 5, 1, '#a61c24');
  rect(ctx, cCx, cCy - 1, 1, 4, '#a61c24');
  px(ctx, cCx - 2, cCy + 2, '#a61c24');
  // Bold white brush-style "BANSHO RAMEN" lettering!
  drawCenteredPixelText(ctx, 'BANSHO RAMEN', hdX + 18, stY + 7, hdW - 20, '#ffffff', 1, '#0d0e10');
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.96;
    pixelEllipse(nctx, cCx, cCy, 6.0, 6.0, '#ffffff');
    pixelEllipse(nctx, cCx, cCy, 5.0, 5.0, '#e63540');
    pixelEllipse(nctx, cCx + 1, cCy + 1, 3.6, 3.6, '#ffffff');
    drawCenteredPixelText(nctx, 'BANSHO RAMEN', hdX + 18, stY + 7, hdW - 20, '#ffffff', 1);
    nctx.restore();
  }

  // --- BLACK-FRAMED GLASS STOREFRONT, RAMEN POSTERS, RED "OPEN" NEON & CRIMSON KNEE-WALL ---
  const winY = stY + 18; // oy + 27
  const kwY = oy + fh - 13;
  const winH = kwY - winY;

  // Left wide ramen display window (`ox + 5 .. ox + 45`)
  box(ctx, ox + 5, winY, 40, winH, '#363d42', '#17191c');
  rect(ctx, ox + 7, winY + 2, 36, winH - 4, '#544336');
  rect(ctx, ox + 24, winY + 1, 2, winH - 2, '#17191c');
  // Bright glowing RED "OPEN" neon sign in upper pane (front_01 & side_01!)
  box(ctx, ox + 9, winY + 4, 12, 6, '#1c2438', '#4c7cff');
  rect(ctx, ox + 11, winY + 6, 8, 2, '#ff4545');
  // Signature yellow-header Panda/Ramen bowl posters lining lower window (side_01.jpg!)
  for (const px0 of [ox + 8, ox + 27]) {
    box(ctx, px0, winY + 14, 14, winH - 17, '#292724', '#17191c');
    rect(ctx, px0 + 1, winY + 15, 12, 4, '#f5d242'); // bright yellow poster top header!
    pixelEllipse(ctx, px0 + 7, winY + 25, 4.5, 4.2, '#e69b42'); // steaming ramen bowl!
    px(ctx, px0 + 6, winY + 24, '#fff2b3');
    px(ctx, px0 + 9, winY + 25, '#59b54c');
  }
  // Vertical crimson plank knee-wall beneath window (side_01.jpg!)
  box(ctx, ox + 5, kwY, 40, 10, '#c9343e', '#63171e');
  for (let vx = ox + 8; vx < ox + 44; vx += 4) rect(ctx, vx, kwY + 1, 1, 8, '#8f1e27');

  // Black-framed glass entrance double door aligned cleanly to doorCx = ox + 56!
  drawDoor(ctx, nctx, doorCx - 9, winY, 18, oy + fh - 3 - winY, {
    frame: '#15171a',
    panel: '#282b30',
    doubleDoor: true,
    steps: true,
    warmColor: PAL.winNightHi,
  });

  // Right black-framed side window (`ox + 67 .. ox + fw - 5`) + vertical crimson knee-wall
  const rx0 = doorCx + 11;
  const rw0 = ox + fw - 5 - rx0;
  box(ctx, rx0, winY, rw0, winH, '#363d42', '#17191c');
  rect(ctx, rx0 + 2, winY + 2, rw0 - 4, winH - 4, '#594738');
  box(ctx, rx0 + 3, winY + 16, rw0 - 6, 13, '#f5ebd1', '#17191c');
  box(ctx, rx0, kwY, rw0, 10, '#c9343e', '#63171e');

  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.78;
    rect(nctx, ox + 7, winY + 2, 36, winH - 4, PAL.winNightHi);
    rect(nctx, rx0 + 2, winY + 2, rw0 - 4, winH - 4, PAL.winNightMid);
    rect(nctx, ox + 24, winY + 1, 2, winH - 2, '#17191c');
    nctx.globalAlpha = 1.0;
    box(nctx, ox + 9, winY + 4, 12, 6, '#223359', '#669cff');
    rect(nctx, ox + 11, winY + 6, 8, 2, '#ff5959');
    nctx.restore();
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
 * 21. BLONDIE'S PIZZA (2340 Telegraph — Turquoise Mosaic & 3D Pizza Slice Sign!)
 * ========================================================================== */

function bakeBlondiesPizza(b) {
  // Footprint: (80, 107, w=6, h=5) -> 96x80 px; doorTile: (83, 112) -> doorCx = ox + 56
  // Directly matches front_01.jpg, detail_01.jpg, side_01.jpg!
  const g = makeBuildingCanvases(b, 24, 5, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 3, oy + fh - 12, fw + 6, 16, 0.28);

  // --- HISTORIC 2-STORY WARM RED-BRICK TELEGRAPH UPPER WALL (front_01.jpg!) ---
  const upY = oy - 18;
  box(ctx, ox, upY, fw, 24, PAL.brickMid, PAL.outBrick);
  drawBrickWall(ctx, ox + 1, upY + 1, fw - 2, 22, 'red', 2340);
  // Twin tall upper brick windows crowned with distinctive sandstone keystone lintels (front_01.jpg!)
  for (const wx of [ox + 16, ox + 60]) {
    // Flared cream-sandstone keystone lintel
    rect(ctx, wx - 2, upY + 3, 20, 3, '#e3cfa3');
    rect(ctx, wx + 6, upY + 2, 4, 4, '#f2e2bc');
    drawWindow(ctx, nctx, wx, upY + 6, 16, 16, {
      frame: '#262b30',
      sill: '#c9b58c',
      lit: hash2D(wx, upY, 2340) > 0.28,
      warmColor: PAL.winNightHi,
    });
  }

  // --- COOL SLATE-BLUE-GRAY GROUND-FLOOR STOREFRONT SURROUND (front_01 & side_01!) ---
  const frY = oy + 6;
  box(ctx, ox - 1, frY, fw + 2, 14, '#566470', '#2d363d');
  rect(ctx, ox, frY + 1, fw, 2, '#73828f');
  rect(ctx, ox - 1, frY + 12, fw + 2, 2, '#7a8a96'); // subtle cantilevered eyebrow ledge
  drawEavesShadow(ctx, ox, frY + 14, fw, 3);

  const stY = frY + 14; // oy + 20
  const stH = oy + fh - 3 - stY; // 57px
  box(ctx, ox, stY, fw, stH, '#5b6770', '#2f373d');

  // --- LEFT WINDOW: BOLD CRIMSON-RED FOLDING FRAME + ICONIC TURQUOISE PEACE-SIGN MOSAIC BASE! ---
  const wX = ox + 5;
  const wW = 36;
  const mosY = oy + fh - 19;
  const winH = mosY - (stY + 6);
  // Crimson-red wooden window surround (`#a8282b`, front_01 & detail_01!)
  box(ctx, wX, stY + 6, wW, winH, '#4f3828', '#a8282b');
  rect(ctx, wX + 1, stY + 7, wW - 2, winH - 2, '#704b30');
  // Red multi-pane mullions (transom + folding casement bars)
  rect(ctx, wX + 1, stY + 14, wW - 2, 2, '#a8282b');
  rect(ctx, wX + 12, stY + 7, 2, winH - 2, '#a8282b');
  rect(ctx, wX + 24, stY + 7, 2, winH - 2, '#a8282b');
  // Warm interior menu board & pizza oven glow inside folding window (detail_01.jpg!)
  rect(ctx, wX + 3, stY + 17, wW - 6, 8, '#f0d88b');

  // ICONIC SKY-BLUE / TURQUOISE MOSAIC TILE KNEE-WALL W/ PEACE-SIGN PIZZA MEDALLION! (detail_01.jpg!)
  box(ctx, wX, mosY, wW, 16, '#7bd4ed', '#3c8096');
  // Mottled mosaic blue/teal/white shimmer strips
  for (let py = mosY + 7; py < mosY + 15; py += 2) {
    for (let px0 = wX + 2; px0 < wX + wW - 2; px0 += 4) {
      const r = hash2D(px0, py, 2341);
      rect(ctx, px0, py, 3, 1, r < 0.35 ? '#3c7eb8' : r > 0.7 ? '#d8f4fc' : '#58b3d6');
    }
  }
  // Cream-orange mosaic "BLONDIE'S" text strip across top of turquoise tiles!
  drawCenteredPixelText(ctx, "BLONDIE'S", wX + 1, mosY + 2, wW - 2, '#f5d4a6', 1, '#9c523b');
  // Circular PIZZA PEACE-SIGN MOSAIC MEDALLION dead center in turquoise tile base (detail_01!)
  const pCx = wX + (wW >> 1);
  const pCy = mosY + 11;
  pixelEllipse(ctx, pCx, pCy, 4.5, 4.5, '#f2e8cf');
  pixelEllipse(ctx, pCx, pCy, 3.4, 3.4, '#c44636'); // pepperoni pizza circle!
  rect(ctx, pCx, pCy - 3, 1, 7, '#f7e58c');          // peace sign vertical stem
  px(ctx, pCx - 2, pCy + 2, '#f7e58c');              // peace sign left arm
  px(ctx, pCx + 2, pCy + 2, '#f7e58c');              // peace sign right arm

  // Glowing Red "TODAY'S SPECIAL" wall menu lightbox between window & door (front_01 & side_01!)
  box(ctx, ox + 42, stY + 22, 8, 15, '#e03c32', '#dce3eb');
  rect(ctx, ox + 43, stY + 24, 6, 3, '#ffe052');
  pixelEllipse(ctx, ox + 46, stY + 32, 2.5, 2.5, '#f2b84b');

  // Crimson-red framed wide double glass doors aligned to doorCx = ox + 56 showing glowing drink coolers!
  const dX = doorCx - 6; // ox + 50 (spans ox+50 .. ox+88, centered cleanly around doorCx!)
  const dW = ox + fw - 6 - dX; // 38px wide double entry + storefront bay!
  box(ctx, dX, stY + 6, dW, oy + fh - 3 - (stY + 6), '#a8282b', '#691719');
  // Warm amber upper transom glass above double doors
  rect(ctx, dX + 2, stY + 8, dW - 4, 9, '#c99442');
  rect(ctx, dX + (dW >> 1), stY + 8, 2, 9, '#a8282b');
  // Open crimson double glass entrance showing warmly lit beverage shelves & counter (front_01.jpg!)
  const inY = stY + 19;
  const inH = oy + fh - 3 - inY;
  rect(ctx, dX + 3, inY, dW - 6, inH, '#30231b');
  for (let sy = inY + 4; sy < oy + fh - 9; sy += 5) {
    rect(ctx, dX + 6, sy, dW - 12, 3, '#f7d86a'); // glowing stocked soda & pizza shelves!
    rect(ctx, dX + 8, sy + 1, 4, 2, '#4cc466');
    rect(ctx, dX + 15, sy + 1, 5, 2, '#eb593b');
  }
  // Open crimson door jambs on left & right
  rect(ctx, dX + 1, inY, 4, inH, '#b82c30');
  rect(ctx, dX + dW - 5, inY, 4, inH, '#b82c30');
  rect(ctx, doorCx - 12, oy + fh - 3, 24, 2, PAL.graniteLight);

  // --- LEGENDARY HANGING RED "BLONDIE'S" SIGN + GIANT 3D PEPPERONI PIZZA SLICE! (side_01.jpg!) ---
  const snX = ox + 3;
  const snY = frY + 1;
  box(ctx, snX, snY, 36, 13, '#e02828', '#7a1212');
  drawCenteredPixelText(ctx, "BLONDIE'S", snX + 1, snY + 2, 34, '#ffe442', 1, '#7a1212');
  drawCenteredPixelText(ctx, 'PIZZA', snX + 1, snY + 8, 34, '#ffe442', 1);
  // Giant sculpted 3D cheesy pizza slice jutting out right underneath sign (side_01.jpg!)
  const pzX = snX + 6;
  const pzY = snY + 13;
  // Golden-brown crust arc on right + melted yellow cheese triangle pointing left!
  for (let row = 0; row < 9; row++) {
    const pw = 6 + row * 2;
    rect(ctx, pzX + 16 - pw, pzY + row, pw + 3, 1, '#f2c738');
    rect(ctx, pzX + 18, pzY + row, 4, 1, '#a65a28'); // puffy baked crust!
    px(ctx, pzX + 15 - pw, pzY + row, '#692a17');
  }
  rect(ctx, pzX - 2, pzY + 9, 25, 1, '#692a17');
  // Pepperoni & olive/mushroom toppings on the 3D pizza slice!
  pixelEllipse(ctx, pzX + 12, pzY + 4, 2.2, 1.8, '#b82525');
  pixelEllipse(ctx, pzX + 5, pzY + 6, 2.0, 1.6, '#b82525');
  px(ctx, pzX + 10, pzY + 7, '#f2eee4'); // mushroom!
  px(ctx, pzX + 15, pzY + 6, '#363636'); // black olive!

  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.80;
    rect(nctx, wX + 2, stY + 8, wW - 4, winH - 4, PAL.winNightHi);
    rect(nctx, wX + 1, stY + 14, wW - 2, 2, '#691719');
    nctx.globalAlpha = 0.72;
    rect(nctx, dX + 2, stY + 8, dW - 4, 9, PAL.winNightHi);
    rect(nctx, dX + 5, inY + 2, dW - 10, inH - 4, PAL.winNightCore);
    rect(nctx, ox + 43, stY + 23, 6, 13, '#ff7866');
    nctx.globalAlpha = 0.94;
    rect(nctx, snX + 1, snY + 1, 34, 11, '#ff3d3d');
    drawCenteredPixelText(nctx, "BLONDIE'S", snX + 1, snY + 2, 34, '#fff266', 1);
    drawCenteredPixelText(nctx, 'PIZZA', snX + 1, snY + 8, 34, '#fff266', 1);
    nctx.restore();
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
 * 22. STUFFED INN (1829 Euclid — Seafoam Jade Ceramic Tiles & Cherry-Red Door!)
 * ========================================================================== */

function bakeStuffedInn(b) {
  // Footprint: (67, 13, w=6, h=5) -> 96x80 px; doorTile: (70, 18) -> doorCx = ox + 56
  // Directly matches front_01.jpg & side_01.jpg!
  const g = makeBuildingCanvases(b, 20, 6, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 3, oy + fh - 12, fw + 6, 16, 0.28);

  // Vintage Northside commercial roof cap + subtle brick side frame (side_01.jpg!)
  drawFlatRoofDeck(ctx, ox, oy - 10, fw, 9, {
    deck: '#7d756b',
    parapet: '#5ea694',
    parapetShade: '#2d5c50',
    outline: '#1e3d35',
    penthouse: false,
  });

  // --- GLOSSY SEAFOAM JADE-TEAL SQUARE CERAMIC TILE FACADE (front_01 & side_01!) ---
  const wallY = oy - 1;
  const wallH = oy + fh - 3 - wallY; // 78px
  box(ctx, ox, wallY, fw, wallH, '#478c7b', '#234a41');
  // Warm vintage red-brick side trim framing left edge (side_01.jpg!)
  drawBrickWall(ctx, ox + 1, wallY + 1, 7, wallH - 2, 'red', 1829);
  // Crisp square jade-teal ceramic tile grid across entire storefront surround!
  for (let py = wallY + 4; py < wallY + wallH - 2; py += 5) {
    rect(ctx, ox + 8, py, fw - 9, 1, '#32695b');
    rect(ctx, ox + 8, py + 1, fw - 9, 1, '#61ab99');
  }
  for (let px0 = ox + 12; px0 < ox + fw - 2; px0 += 6) {
    rect(ctx, px0, wallY + 1, 1, wallH - 2, '#32695b');
  }
  // Recessed dark jade upper awning/sign fascia
  box(ctx, ox + 8, wallY + 2, fw - 10, 14, '#2d5e52', '#1a3831');
  // Iconic hanging curved ribbon sign: Cream oval w/ teal "STUFFED INN" & cream ribbon banner (front_01!)
  const snX = ox + 14;
  const snY = wallY + 3;
  const snW = 54;
  roundBox(ctx, snX, snY, snW, 11, '#f5ecd4', '#5c3c24');
  drawCenteredPixelText(ctx, 'STUFFED INN', snX + 1, snY + 3, snW - 2, '#215950', 1);
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.85;
    roundBox(nctx, snX, snY, snW, 11, '#fff5d9', '#5c3c24');
    drawCenteredPixelText(nctx, 'STUFFED INN', snX + 1, snY + 3, snW - 2, '#215950', 1);
    nctx.restore();
  }

  // --- ANGLED DISPLAY WINDOWS, ROUND WOOD MEDALLION & BRIGHT CHERRY-RED DOOR! ---
  const stY = wallY + 19; // oy + 18
  const tileY = oy + fh - 17;
  const winH = tileY - stY;

  // Left storefront display window (`ox + 10 .. ox + 44`) with aluminum edge
  box(ctx, ox + 10, stY, 34, winH, '#3f5254', '#c5cdd4');
  // Warm cozy deli interior + green chalkboard sandwich menu inside!
  rect(ctx, ox + 12, stY + 2, 30, winH - 4, '#5e4c3b');
  rect(ctx, ox + 13, stY + 19, 15, 9, '#1f4a33'); // green sandwich menu board inside
  // Iconic ROUND CREAM WOODEN "Sandwich Indulgence / Stuffed Inn" medallion hanging in window!
  pixelEllipse(ctx, ox + 24, stY + 12, 8.2, 8.2, '#4a6b6e');
  pixelEllipse(ctx, ox + 24, stY + 12, 7.2, 7.2, '#f2e6cc');
  rect(ctx, ox + 19, stY + 11, 10, 2, '#853c28');
  rect(ctx, ox + 20, stY + 14, 8, 2, '#853c28');
  // Classic white-with-green-letters "OPEN" sign along lower glass (front_01 & side_01!)
  box(ctx, ox + 25, stY + winH - 12, 16, 9, '#f5f2e8', '#226b4a');
  drawCenteredPixelText(ctx, 'OPEN', ox + 26, stY + winH - 10, 14, '#1b6e47', 1);

  // SIGNATURE BRIGHT CHERRY-RED WOODEN FRONT DOOR (`#d62828`) aligned cleanly to doorCx = ox + 56!
  const dX = doorCx - 9; // ox + 47
  // Vintage iron security barred transom directly above doorway (front_01 & side_01!)
  box(ctx, dX, stY, 18, 12, '#2d3538', '#1a2926');
  for (let bx = dX + 3; bx < dX + 16; bx += 3) rect(ctx, bx, stY + 1, 1, 10, '#171c1e');
  rect(ctx, dX + 1, stY + 5, 16, 1, '#171c1e');
  // Bright cherry-red paneled wooden door with brass knob & festive green wreath! (side_01.jpg!)
  box(ctx, dX, stY + 12, 18, oy + fh - 3 - (stY + 12), '#d62828', '#7a1414');
  rect(ctx, dX + 2, stY + 14, 14, 17, '#6b5139'); // upper door window pane
  // Festive mini green & red berry wreath hanging on cherry-red door!
  pixelEllipse(ctx, doorCx, stY + 22, 4.2, 4.2, PAL.oakDark);
  pixelEllipse(ctx, doorCx, stY + 22, 2.0, 2.0, '#6b5139');
  px(ctx, doorCx - 2, stY + 20, '#ff4747');
  px(ctx, doorCx + 2, stY + 23, '#ff4747');
  // Lower recessed red wooden door panels + brass handle + stone step
  box(ctx, dX + 3, stY + 34, 5, 9, '#b81f1f', '#8a1616');
  box(ctx, dX + 10, stY + 34, 5, 9, '#b81f1f', '#8a1616');
  px(ctx, dX + 3, stY + 31, PAL.calGoldHi);
  rect(ctx, dX - 1, oy + fh - 3, 20, 2, PAL.graniteLight);

  // Right bay window (`ox + 67 .. ox + fw - 4`) with white "1829" tile address & teal tiled base!
  const rx0 = doorCx + 11;
  const rw0 = ox + fw - 4 - rx0;
  box(ctx, rx0, stY, rw0, winH, '#3f5254', '#c5cdd4');
  rect(ctx, rx0 + 2, stY + 2, rw0 - 4, winH - 4, '#594838');
  rect(ctx, rx0 + 6, stY + 9, 6, 3, '#e8e4d8'); // hanging interior white enamel lamp shade!

  // Cute white sidewalk A-frame w/ turquoise & gold "Stuffed Inn" oval at bottom left (side_01.jpg!)
  box(ctx, ox + 12, oy + fh - 16, 14, 14, '#f5f2ea', '#9ea6ad');
  pixelEllipse(ctx, ox + 19, oy + fh - 10, 5.2, 3.6, '#3bd4b8');
  rect(ctx, ox + 15, oy + fh - 8, 8, 2, '#f0c435');

  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.80;
    rect(nctx, ox + 12, stY + 2, 30, winH - 4, PAL.winNightHi);
    rect(nctx, dX + 2, stY + 14, 14, 17, PAL.winNightCore);
    rect(nctx, rx0 + 2, stY + 2, rw0 - 4, winH - 4, PAL.winNightHi);
    nctx.globalAlpha = 0.45;
    rect(nctx, dX, oy + fh - 3, 18, 4, PAL.winNightHi);
    nctx.restore();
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
 * 23. ABE'S CAFE (1832 Euclid — Mustard/Apricot, Red Awning & Coffee Cup Sign!)
 * ========================================================================== */

function bakeAbesCafe(b) {
  // Footprint: (98, 13, w=6, h=5) -> 96x80 px; doorTile: (101, 18) -> doorCx = ox + 56
  // Directly matches front_01.jpg & side_01.jpg (same historic Euclid Ave building as La Val's!)
  const g = makeBuildingCanvases(b, 28, 6, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 3, oy + fh - 12, fw + 6, 16, 0.28);

  // --- HISTORIC 2-STORY EUCLID AVE MUSTARD-OCHRE & BURNT-APRICOT FACADE (side_01.jpg!) ---
  drawTiledRoof(ctx, ox - 1, oy - 24, fw + 2, 8, 'terracotta', 4);
  const upY = oy - 16;
  box(ctx, ox, upY, fw, 20, '#cca94e', PAL.outWarm);
  drawStuccoWall(ctx, ox + 1, upY + 1, fw - 2, 18, '#cca94e', '#dec068', '#b08d3a', 1832);
  for (let bx = ox + 4; bx < ox + fw - 4; bx += 9) rect(ctx, bx, upY + 1, 2, 3, '#8f4c2a');
  for (const wx of [ox + 10, ox + 40, ox + 70]) {
    drawWindow(ctx, nctx, wx, upY + 4, 14, 13, {
      frame: '#7d6230',
      sill: '#b58d3e',
      lit: hash2D(wx, upY, 1832) > 0.3,
      warmColor: PAL.winNightMid,
    });
  }

  // Burnt-apricot cornice frieze + vintage gooseneck lights (front_01 & side_01!)
  const frY = oy + 4;
  drawCornice(ctx, ox - 1, frY, fw + 2, 6, {
    hi: '#e69b65',
    mid: '#cc7c47',
    dark: '#995328',
    outline: PAL.outWood,
    dentils: true,
  });

  // Ground-floor deep bottle-teal multi-pane square transom grid (`oy + 10 .. oy + 24`)
  const stY = frY + 6; // oy + 10
  const stH = oy + fh - 3 - stY; // 67px
  box(ctx, ox, stY, fw, stH, '#c47543', PAL.outWood);
  // Tall bottle-teal transom grid
  box(ctx, ox + 5, stY + 2, fw - 10, 13, '#335252', '#172e2d');
  rect(ctx, ox + 6, stY + 7, fw - 12, 1, '#1a3635');
  for (let gx = ox + 12; gx < ox + fw - 6; gx += 6) rect(ctx, gx, stY + 2, 1, 13, '#1a3635');

  // Cream-and-photo Breakfast/Bagel menu sign band on left + HANGING WHITE COFFEE CUP BLADE SIGN!
  box(ctx, ox + 5, stY + 15, 50, 10, '#f5efe0', '#59422e');
  rect(ctx, ox + 7, stY + 17, 14, 1, '#262422');
  rect(ctx, ox + 7, stY + 20, 12, 1, '#262422');
  // Tiny colorful bagel/croissant/matcha menu photos on right half of menu board (front_01.jpg!)
  rect(ctx, ox + 25, stY + 17, 7, 6, '#e68c45');
  rect(ctx, ox + 34, stY + 17, 7, 6, '#62b553');
  rect(ctx, ox + 43, stY + 17, 9, 6, '#db6a42');

  // --- BRIGHT CRIMSON-RED SLOPED RETRACTABLE AWNING (`#cc3732`, front_01.jpg!) ---
  const awY = stY + 25; // oy + 35
  drawAwning(ctx, ox + 4, awY, fw - 8, 9, '#cc3732', '#d9453f', '#6b1815');
  drawCenteredPixelText(ctx, "ABE'S CAFE", ox + 5, awY + 2, fw - 10, '#fffaf0', 1, '#6b1815');
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.80;
    drawCenteredPixelText(nctx, "ABE'S CAFE", ox + 5, awY + 2, fw - 10, PAL.winNightCore, 1);
    nctx.restore();
  }

  // Hanging White Square "ABE'S CAFE" Steaming Espresso Cup Blade Sign (front_01.jpg!)
  const blX = ox + fw - 23;
  const blY = stY + 11;
  rect(ctx, blX - 2, blY - 1, 20, 1, '#1c1d1f');
  box(ctx, blX, blY, 18, 15, '#faf7f0', '#5c4b3c');
  // Steaming brown espresso cup icon!
  rect(ctx, blX + 6, blY + 5, 6, 4, '#6e4023');
  rect(ctx, blX + 5, blY + 9, 8, 1, '#6e4023');
  px(ctx, blX + 12, blY + 6, '#6e4023'); // cup handle
  px(ctx, blX + 8, blY + 3, '#c9935b');  // rising coffee steam!
  px(ctx, blX + 10, blY + 2, '#c9935b');
  rect(ctx, blX + 3, blY + 11, 12, 1, '#4f3a29');

  // --- SUNNY CAFÉ WINDOWS W/ RED STRIPE, RED DOOR & SILVER BISTRO TABLES (front_01!) ---
  const lwY = awY + 10; // oy + 45
  const lwH = oy + fh - 3 - lwY; // 32px
  // Left display window (`ox + 6 .. ox + 44`) w/ red "Breakfast-Coffee" stripe & shiny red soda cans!
  box(ctx, ox + 6, lwY, 38, lwH - 8, '#4c6670', '#2b2421');
  rect(ctx, ox + 8, lwY + 2, 34, lwH - 12, '#7d6247');
  // Signature red horizontal window decal stripe ("Breakfast - Lunch - Coffee")
  rect(ctx, ox + 7, lwY + 13, 36, 3, '#d1322c');
  rect(ctx, ox + 9, lwY + 14, 32, 1, '#ffffff');
  // Row of silver/red drink cans lined neatly on window sill (front_01.jpg!)
  for (let cx0 = ox + 8; cx0 < ox + 40; cx0 += 4) {
    rect(ctx, cx0, lwY + 17, 2, 4, '#d8dfe6');
    px(ctx, cx0, lwY + 18, '#d93636');
  }
  box(ctx, ox + 6, oy + fh - 11, 38, 8, '#b56a3b', PAL.outWood);

  // Warm crimson-framed café door aligned to doorCx = ox + 56!
  drawDoor(ctx, nctx, doorCx - 9, lwY, 18, lwH, {
    frame: '#8f1f1c',
    panel: '#ba2d29',
    doubleDoor: false,
    steps: true,
    warmColor: PAL.winNightHi,
  });

  // Right bay window (`ox + 67 .. ox + fw - 6`)
  const rx0 = doorCx + 11;
  const rw0 = ox + fw - 6 - rx0;
  box(ctx, rx0, lwY, rw0, lwH - 8, '#4c6670', '#2b2421');
  rect(ctx, rx0 + 2, lwY + 2, rw0 - 4, lwH - 12, '#7a5f45');
  rect(ctx, rx0 + 1, lwY + 13, rw0 - 2, 3, '#d1322c');
  box(ctx, rx0, oy + fh - 11, rw0, 8, '#b56a3b', PAL.outWood);

  // Cute silver metal bistro sidewalk tables & chairs out front (front_01.jpg!)
  for (const tx0 of [ox + 22, ox + fw - 16]) {
    rect(ctx, tx0, oy + fh - 9, 2, 7, '#a8b2bd');
    pixelEllipse(ctx, tx0 + 1, oy + fh - 9, 5.2, 2.2, '#694c38');
    pixelEllipse(ctx, tx0 + 1, oy + fh - 10, 4.4, 1.6, '#a67b5b');
  }

  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.82;
    rect(nctx, ox + 8, lwY + 2, 34, lwH - 12, PAL.winNightHi);
    rect(nctx, rx0 + 2, lwY + 2, rw0 - 4, lwH - 12, PAL.winNightHi);
    rect(nctx, blX + 1, blY + 1, 16, 13, '#fff6db');
    rect(nctx, blX + 6, blY + 5, 6, 4, '#6e4023');
    nctx.restore();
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
 * 24. THE FREEHOUSE (2700 Bancroft / College — 1926 Tudor Revival Gastropub!)
 * ========================================================================== */

function bakeFreehouse(b) {
  // Footprint: (131, 107, w=9, h=6) -> 144x96 px; doorTile: (135, 113) -> doorCx = ox + 72 (center!)
  // Iconic 1926 Walter Ratcliff Tudor Revival Westminster House: steep dark-slate gabled roofs,
  // twin red-brick chimneys, cream half-timbered upper gable, red-brown brick & shingle lower walls,
  // arched pub entry, warm leaded tavern windows, "THE FREEHOUSE" sign & string-lit beer patio w/ fire pit!
  const g = makeBuildingCanvases(b, 34, 8, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 72

  drawGroundShadow(ctx, ox - 5, oy + fh - 14, fw + 10, 18, 0.30);

  // --- TWIN TALL TUDOR RED-BRICK CHIMNEYS RISING BEHIND STEEP SLATE ROOFS ---
  for (const chX of [ox + 22, ox + fw - 34]) {
    box(ctx, chX, oy - 30, 12, 22, PAL.brickMid, PAL.outBrick);
    drawBrickWall(ctx, chX + 1, oy - 29, 10, 20, 'red', 1926 + chX);
    box(ctx, chX - 1, oy - 31, 14, 3, PAL.graniteMid, PAL.outBrick); // stone chimney cap
    rect(ctx, chX + 2, oy - 33, 3, 2, PAL.brickDark); // twin terracotta chimney pots!
    rect(ctx, chX + 7, oy - 33, 3, 2, PAL.brickDark);
  }

  // --- STEEP DARK-SLATE TUDOR ROOF WINGS + DRAMATIC CENTER CROSS-GABLE ---
  drawTiledRoof(ctx, ox - 2, oy - 16, fw + 4, 22, 'slate', 8);
  drawEavesShadow(ctx, ox, oy + 6, fw, 3);

  // Main Tudor pub building body (`oy + 6 .. oy + fh - 26`)
  const bodyY = oy + 6;
  const patY = oy + fh - 25;
  const bodyH = patY - bodyY; // 65px
  box(ctx, ox, bodyY, fw, bodyH, PAL.brickMid, PAL.outBrick);
  // Warm reddish-brown Tudor brick lower story + dark-brown Craftsman wood shingles on upper side wings!
  drawWoodWall(ctx, ox + 1, bodyY + 1, fw - 2, 26, 'shingle', 1926);
  drawBrickWall(ctx, ox + 1, bodyY + 27, fw - 2, bodyH - 28, 'red', 1927);
  // Dark espresso Tudor belt-course timber beam separating upper & lower floors
  box(ctx, ox - 1, bodyY + 25, fw + 2, 4, '#4a2e1d', '#29170d');
  rect(ctx, ox, bodyY + 26, fw, 1, '#6b452d');

  // --- PROMINENT HALF-TIMBERED CREAM STUCCO CENTER TUDOR GABLE! ---
  const gbW = 54;
  const gbX = doorCx - (gbW >> 1); // ox + 45
  // Steep dark-slate center cross-gable peak
  drawSteepGable(ctx, doorCx, oy - 31, 30, 25, PAL.slateHi, PAL.slateMid, PAL.slateDark, PAL.outSlate);
  // Cream stucco triangular tympanum inside gable peak with dark-espresso Tudor half-timber beams!
  for (let row = 5; row < 24; row++) {
    const hw = Math.max(1, Math.round(row * 1.08));
    rect(ctx, doorCx - hw, oy - 31 + row, hw * 2, 1, '#ebe2cc');
  }
  // Center gable upper rectangular cream half-timbered bay (`oy - 7 .. bodyY + 25`)
  box(ctx, gbX, oy - 7, gbW, 33, '#ebe2cc', '#3b2416');
  // Rich dark-espresso Tudor half-timber beams (vertical studs, horizontal rail & diagonal braces!)
  rect(ctx, doorCx - 1, oy - 25, 2, 50, '#472c1c');
  rect(ctx, gbX + 12, oy - 7, 2, 32, '#472c1c');
  rect(ctx, gbX + gbW - 14, oy - 7, 2, 32, '#472c1c');
  rect(ctx, gbX, oy + 7, gbW, 2, '#472c1c');
  drawPixelLine(ctx, gbX + 2, oy - 5, gbX + 12, oy + 6, '#472c1c', 2);
  drawPixelLine(ctx, gbX + gbW - 3, oy - 5, gbX + gbW - 13, oy + 6, '#472c1c', 2);
  drawPixelLine(ctx, doorCx - 10, oy - 16, doorCx - 1, oy - 8, '#472c1c', 2);
  drawPixelLine(ctx, doorCx + 10, oy - 16, doorCx + 1, oy - 8, '#472c1c', 2);
  // Warm glowing diamond-leaded Tudor casement windows in center half-timbered gable!
  drawWindow(ctx, nctx, doorCx - 11, oy + 10, 10, 13, { frame: '#3b2416', sill: '#5c3a24', warmColor: PAL.winNightHi });
  drawWindow(ctx, nctx, doorCx + 2, oy + 10, 10, 13, { frame: '#3b2416', sill: '#5c3a24', warmColor: PAL.winNightHi });

  // Warm multipane tavern casement windows on left & right wings (2 floors!)
  for (const wx of [ox + 12, ox + 28, ox + fw - 40, ox + fw - 24]) {
    drawWindow(ctx, nctx, wx, bodyY + 7, 12, 15, { frame: '#2a4734', sill: '#472c1c', warmColor: PAL.winNightMid });
  }
  for (const wx of [ox + 10, ox + 28, ox + fw - 44, ox + fw - 26]) {
    drawWindow(ctx, nctx, wx, bodyY + 34, 15, 22, {
      arched: true,
      frame: '#264230',
      sill: PAL.graniteMid,
      warmColor: PAL.winNightGlow,
    });
  }

  // --- CLASSIC "THE FREEHOUSE" PUB SIGNBOARD, ARCHED OAK DOOR & IRON LANTERNS! ---
  drawSignboard(ctx, nctx, doorCx - 29, bodyY + 25, 58, 10, 'THE FREEHOUSE', '#1d3b2b', PAL.calGoldHi, '#a8843c');
  // Arched dark-oak Tudor pub doorway aligned right on doorCx = ox + 72!
  drawDoor(ctx, nctx, doorCx - 10, bodyY + 38, 20, patY - (bodyY + 38), {
    frame: '#3b2416',
    panel: '#693d22',
    arched: true,
    doubleDoor: true,
    steps: false,
    warmColor: PAL.winNightCore,
  });
  // Twin warm wrought-iron pub wall lanterns flanking the arched doorway!
  for (const lx of [doorCx - 16, doorCx + 14]) {
    box(ctx, lx, bodyY + 42, 4, 6, '#ffe07d', '#242220');
    rect(ctx, lx - 1, bodyY + 41, 6, 1, '#242220');
    if (nctx) drawWarmGlow(nctx, lx + 2, bodyY + 45, 7, 7, PAL.winNightHi, 0.72);
  }
  // Lush Berkeley ivy climbing Tudor brick corners
  drawIvyCluster(ctx, ox - 2, bodyY + 26, 12, 24, 1928, false);
  drawIvyCluster(ctx, ox + fw - 10, bodyY + 26, 12, 24, 1929, false);

  // --- FAMOUS LIVELY OUTDOOR BEER GARDEN COURTYARD PATIO W/ FIRE PIT & STRING LIGHTS! ---
  box(ctx, ox, patY, fw, 22, '#b89472', '#5c3c24');
  // Warm courtyard stone pavers
  for (let py = patY + 5; py < patY + 20; py += 5) {
    rect(ctx, ox + 2, py, fw - 4, 1, '#9c7857');
  }
  // Center brick entry walkway & steps aligned to doorCx = ox + 72
  rect(ctx, doorCx - 13, patY, 26, 22, '#c9b89c');
  drawStairs(ctx, doorCx - 13, oy + fh - 9, 26, 3, { stepDepth: 3 });

  // Low dark-timber pub courtyard fence along front left & right edges
  for (const [fx, fw0] of [[ox, 56], [doorCx + 15, fw - (doorCx + 15 - ox)]]) {
    box(ctx, fx, oy + fh - 10, fw0, 7, '#5c3a22', '#2e1b0e');
    rect(ctx, fx + 1, oy + fh - 9, fw0 - 2, 1, '#855836');
    for (let px0 = fx + 8; px0 < fx + fw0 - 4; px0 += 12) {
      rect(ctx, px0, oy + fh - 12, 3, 9, '#422816');
    }
  }
  // Glowing courtyard STONE FIRE PIT on left patio + warm pub beer table on right patio!
  pixelEllipse(ctx, ox + 28, patY + 9, 8.5, 5.2, PAL.outStone);
  pixelEllipse(ctx, ox + 28, patY + 9, 7.2, 4.2, PAL.graniteMid);
  pixelEllipse(ctx, ox + 28, patY + 8, 4.8, 2.8, PAL.fireDark);
  pixelEllipse(ctx, ox + 28, patY + 7, 3.2, 2.2, PAL.fireMid);
  px(ctx, ox + 28, patY + 6, PAL.fireHi);
  if (nctx) {
    drawWarmGlow(nctx, ox + 28, patY + 7, 14, 9, PAL.fireMid, 0.72);
    pixelEllipse(nctx, ox + 28, patY + 7, 4, 2.5, PAL.fireHi);
  }
  // Wooden pub table + two frothy pint mugs on right courtyard patio!
  box(ctx, ox + fw - 44, patY + 5, 24, 10, PAL.woodMid, PAL.outWood);
  rect(ctx, ox + fw - 42, patY + 6, 20, 4, PAL.woodHi);
  rect(ctx, ox + fw - 38, patY + 4, 2, 3, PAL.calGold); // golden pint glass!
  px(ctx, ox + fw - 38, patY + 3, '#ffffff');           // foam!
  rect(ctx, ox + fw - 28, patY + 5, 2, 3, PAL.woodDark); // stout pint!
  px(ctx, ox + fw - 28, patY + 4, '#ffffff');

  // Draped golden Edison patio string lights crisscrossing the Freehouse beer garden!
  drawStringLights(ctx, nctx, ox + 4, patY + 1, doorCx - 14, patY - 1, 5, 6, PAL.winNightCore);
  drawStringLights(ctx, nctx, doorCx + 14, patY - 1, ox + fw - 4, patY + 1, 5, 6, PAL.winNightCore);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 25. MOE'S BOOKS (2476 Telegraph — 4-Story Literary Landmark & Red-White Awning!)
 * ========================================================================== */

function bakeMoesBooks(b) {
  // Footprint: (78, 125, w=7, h=6) -> 112x96 px; doorTile: (81, 131) -> doorCx = ox + 56 (center!)
  // Iconic 4-story Telegraph Ave bookstore: tall cream-tan vintage commercial facade, 3 upper stories
  // packed with cozy glowing bookshelves, forest-green "MOE'S BOOKS" marquee, vertical "BOOKS" blade sign,
  // unmistakable RED-AND-WHITE CANDY-STRIPE AWNING & book-lined display windows!
  const g = makeBuildingCanvases(b, 36, 6, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 4, oy + fh - 12, fw + 8, 16, 0.30);

  // --- STEPPED HISTORIC TELEGRAPH CORNICE & 3 UPPER READING-ROOM FLOORS (`oy - 28 .. oy + 30`) ---
  const topY = oy - 28;
  drawCornice(ctx, ox - 2, topY, fw + 4, 6, {
    hi: '#f2ead4',
    mid: '#d9ceb4',
    dark: '#9e9278',
    outline: PAL.outWarm,
    dentils: true,
  });

  const upY = topY + 6; // oy - 22
  const marqY = oy + 32;
  box(ctx, ox, upY, fw, marqY - upY, '#ded4bc', '#6b604d');
  drawStuccoWall(ctx, ox + 1, upY + 1, fw - 2, marqY - upY - 2, '#ded4bc', '#ede4ce', '#c4b89d', 2476);

  // Subtle decorative terracotta belt courses separating floors 2, 3 & 4!
  for (const fy of [upY + 18, upY + 36]) {
    rect(ctx, ox + 1, fy, fw - 2, 2, '#b8a98a');
    rect(ctx, ox + 1, fy + 2, fw - 2, 1, '#8c7f66');
  }

  // 3 Upper Reading-Room Floors × 4 tall windows each — packed with visible tiny pixel BOOKSHELVES!
  const floorYs = [upY + 3, upY + 21, upY + 39];
  const winXs = [ox + 8, ox + 32, ox + 62, ox + 86];
  const bookCols = ['#c94236', '#2e69a6', '#e6b83c', '#3c8c4e', '#8c4c9e', '#d97a38'];
  for (let fl = 0; fl < floorYs.length; fl++) {
    const wy = floorYs[fl];
    for (let wi = 0; wi < winXs.length; wi++) {
      const wx = winXs[wi];
      const lit = hash2D(wx, fl, 2476) > 0.22;
      drawWindow(ctx, nctx, wx, wy, 18, 13, {
        frame: '#264532',
        sill: '#9e9278',
        mullions: true,
        lit,
        warmColor: PAL.winNightHi,
      });
      // Tiny colorful pixel book spines lined across shelf inside reading-room windows!
      for (let bx = wx + 2; bx < wx + 15; bx += 2) {
        px(ctx, bx, wy + 10, bookCols[(bx + fl + wi) % bookCols.length]);
        px(ctx, bx, wy + 9, bookCols[(bx + fl * 2) % bookCols.length]);
      }
    }
  }

  // Vintage vertical projecting "BOOKS" blade sign hanging off left upper facade!
  const blX = ox - 5;
  const blY = upY + 12;
  box(ctx, blX, blY, 9, 36, '#1e422e', '#10261a');
  rect(ctx, blX + 1, blY + 1, 7, 34, '#245238');
  const bkLetters = ['B', 'O', 'O', 'K', 'S'];
  for (let i = 0; i < bkLetters.length; i++) {
    drawPixelText(ctx, bkLetters[i], blX + 3, blY + 3 + i * 6, '#ffebb0', 1);
    if (nctx) drawPixelText(nctx, bkLetters[i], blX + 3, blY + 3 + i * 6, PAL.winNightCore, 1);
  }

  // --- CLASSIC FOREST-GREEN "MOE'S BOOKS" MARQUEE + ICONIC RED-AND-WHITE CANDY-STRIPE AWNING! ---
  box(ctx, ox, marqY, fw, 12, '#1c3d2b', '#0f2419');
  rect(ctx, ox + 1, marqY + 1, fw - 2, 1, '#316347');
  drawCenteredPixelText(ctx, "MOE'S BOOKS", ox + 2, marqY + 4, fw - 4, '#fff2c2', 1, '#0d1f15');
  if (nctx) {
    nctx.save();
    nctx.globalAlpha = 0.94;
    drawCenteredPixelText(nctx, "MOE'S BOOKS", ox + 2, marqY + 4, fw - 4, PAL.winNightCore, 1);
    nctx.restore();
  }

  // ICONIC RED-AND-WHITE CANDY-STRIPE AWNING spanning full Telegraph storefront!
  const awY = marqY + 12; // oy + 44
  drawAwning(ctx, ox + 1, awY, fw - 2, 11, '#d6332e', '#faf6eb', '#6e1917');
  drawEavesShadow(ctx, ox, awY + 11, fw, 3);

  // --- GROUND-FLOOR BOOK-PACKED LITERARY DISPLAY WINDOWS & WOODEN DOUBLE DOORS! ---
  const gfY = awY + 11; // oy + 55
  const gfH = oy + fh - 3 - gfY; // 38px
  box(ctx, ox, gfY, fw, gfH, '#4f3524', PAL.outWood);

  // Left & right massive literary display windows crammed with colorful tiny books & posters!
  for (const [wx, ww] of [[ox + 4, 38], [ox + fw - 42, 38]]) {
    box(ctx, wx, gfY + 3, ww, gfH - 11, '#382a1f', '#1d3b2b');
    // Warm golden wood-shelved bookshop window display!
    rect(ctx, wx + 2, gfY + 5, ww - 4, gfH - 15, '#664a30');
    // 3 shelves of crisp multicolored tiny pixel books standing upright & stacked!
    for (let s = 0; s < 3; s++) {
      const sy = gfY + 11 + s * 7;
      rect(ctx, wx + 2, sy, ww - 4, 1, '#3b2415');
      for (let bx = wx + 3; bx < wx + ww - 4; bx += 3) {
        const bh = 4 + ((bx + s) & 1);
        const col = bookCols[(bx + s * 3) % bookCols.length];
        rect(ctx, bx, sy - bh, 2, bh, col);
      }
    }
    // Dark green wooden wainscoting beneath display window
    box(ctx, wx, oy + fh - 11, ww, 8, '#1e402d', '#11261a');
    if (nctx) {
      nctx.save();
      nctx.globalAlpha = 0.78;
      rect(nctx, wx + 2, gfY + 5, ww - 4, gfH - 15, PAL.winNightHi);
      // Keep warm silhouettes of book shelves visible in night glow!
      for (let s = 0; s < 3; s++) {
        rect(nctx, wx + 2, gfY + 11 + s * 7, ww - 4, 1, '#52341b');
      }
      nctx.restore();
    }
  }

  // Recessed vintage wooden bookshop double doors aligned cleanly to doorCx = ox + 56!
  drawDoor(ctx, nctx, doorCx - 10, gfY + 4, 20, gfH - 4, {
    frame: '#1d3b2b',
    panel: '#734526',
    doubleDoor: true,
    steps: true,
    warmColor: PAL.winNightCore,
  });

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 26. AMOEBA MUSIC (2455 Telegraph — Rainbow Cornice Mural & Multi-Color Neon!)
 * ========================================================================== */

function bakeAmoebaMusic(b) {
  // Footprint: (91, 116, w=7, h=5) -> 112x80 px; doorTile: (94, 121) -> doorCx = ox + 56 (center!)
  // Iconic original Telegraph Ave record store: hand-painted RAINBOW MURAL CORNICE FRIEZE,
  // blazing multi-color neon "AMOEBA" marquee + glowing neon stars & colorful vinyl album displays!
  const g = makeBuildingCanvases(b, 24, 5, 6);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = getDoorCenterX(b, ox); // ox + 56

  drawGroundShadow(ctx, ox - 3, oy + fh - 12, fw + 6, 16, 0.28);

  // --- ICONIC HAND-PAINTED RAINBOW CORNICE MURAL FRIEZE ALONG ROOFLINE! ---
  const murY = oy - 16;
  const murH = 19;
  box(ctx, ox - 1, murY, fw + 2, murH, '#211c29', '#14101a');
  const rainbow = ['#eb4444', '#f58c2e', '#fae046', '#46c762', '#3da6eb', '#9b5ce6'];
  // Vibrant wavy hand-painted rainbow bands sweeping across upper Telegraph frieze!
  for (let px0 = ox; px0 < ox + fw; px0++) {
    const wave = Math.round(Math.sin((px0 - ox) * 0.14) * 2.2);
    for (let bi = 0; bi < rainbow.length; bi++) {
      const y0 = murY + 2 + bi * 2 + (wave >> 1);
      if (y0 >= murY + 1 && y0 < murY + murH - 2) {
        rect(ctx, px0, y0, 1, 2, rainbow[bi]);
      }
    }
  }
  // Retro white sunburst/music-note accent pixels dancing along rainbow mural!
  for (let sx = ox + 10; sx < ox + fw - 8; sx += 18) {
    px(ctx, sx, murY + 5, '#ffffff');
    px(ctx, sx + 1, murY + 4, '#ffffff');
    px(ctx, sx + 1, murY + 6, '#ffffff');
    px(ctx, sx + 2, murY + 5, '#ffffff');
  }
  rect(ctx, ox - 1, murY + murH - 1, fw + 2, 2, '#f5d242');

  // --- BLAZING RETRO "AMOEBA" NEON MARQUEE + GLOWING NEON STARS! ---
  const mqY = murY + murH + 1; // oy + 4
  const mqH = 21;
  box(ctx, ox, mqY, fw, mqH, '#1d1c26', '#0f0e14');
  // Neon pink & cyan border tubes framing marquee
  rect(ctx, ox + 2, mqY + 2, fw - 4, 1, '#ff59a6');
  rect(ctx, ox + 2, mqY + mqH - 3, fw - 4, 1, '#4ce0ff');

  // Crisp glowing multi-colored 2x-impact "AMOEBA" marquee centerpiece!
  const amX = ox + 24;
  const amW = fw - 48; // 64px
  roundBox(ctx, amX, mqY + 4, amW, 13, '#2b1830', '#ff4d4d');
  // Alternating vibrant red/yellow/pink/cyan neon letters spelling "AMOEBA MUSIC"!
  const amLetters = [
    ['A', '#ff4d4d'], ['M', '#ffe84d'], ['O', '#ff66b2'],
    ['E', '#5ce6ff'], ['B', '#66ff7a'], ['A', '#ff9933'],
  ];
  for (let i = 0; i < amLetters.length; i++) {
    const [ch, col] = amLetters[i];
    drawPixelText(ctx, ch, amX + 6 + i * 9, mqY + 6, col, 1, '#120a14');
  }
  drawCenteredPixelText(ctx, 'MUSIC', amX + 4, mqY + 12, amW - 8, '#ffe875', 1);

  // Iconic GLOWING NEON STARS flanking both sides of the Amoeba marquee!
  for (const [stx, col] of [[ox + 12, '#ffe84d'], [ox + fw - 13, '#ff59a6']]) {
    const sty = mqY + 10;
    px(ctx, stx, sty - 4, col);
    rect(ctx, stx - 1, sty - 2, 3, 5, col);
    rect(ctx, stx - 4, sty, 9, 1, col);
    px(ctx, stx - 2, sty + 3, col);
    px(ctx, stx + 2, sty + 3, col);
    px(ctx, stx, sty, '#ffffff');
  }
  drawEavesShadow(ctx, ox, mqY + mqH, fw, 3);

  // --- GROUND-FLOOR RECORD STORE WINDOWS PACKED W/ COLORFUL VINYL ALBUM ART & POSTERS! ---
  const stY = mqY + mqH; // oy + 25
  const stH = oy + fh - 3 - stY; // 52px
  box(ctx, ox, stY, fw, stH, '#363240', '#18151f');

  // Expansive left & right album-art display windows (`w = 40`)
  const albCols = ['#e64545', '#f5b82e', '#3da6eb', '#a64ce6', '#46c762', '#f56ca6', '#f2eee4', '#242938'];
  for (const [wx, ww, isLeft] of [[ox + 4, 40, true], [ox + fw - 44, 40, false]]) {
    box(ctx, wx, stY + 4, ww, stH - 13, '#26232e', '#14121a');
    // Glowing neon star & "VINYL" / "CDs" window neon sign at top of glass!
    if (isLeft) {
      drawCenteredPixelText(ctx, 'VINYL', wx + 2, stY + 7, ww - 4, '#5ce6ff', 1);
    } else {
      drawCenteredPixelText(ctx, 'RECORDS', wx + 2, stY + 7, ww - 4, '#ff66b2', 1);
    }
    // 2 rows × 5 columns of vibrant square pixel VINYL ALBUM SLEEVES & black LP records!
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 5; col++) {
        const ax = wx + 3 + col * 7;
        const ay = stY + 15 + row * 10;
        const c1 = albCols[(row * 5 + col + (isLeft ? 0 : 3)) % albCols.length];
        const c2 = albCols[(row * 3 + col + 2) % albCols.length];
        box(ctx, ax, ay, 6, 8, c1, '#14121a');
        rect(ctx, ax + 1, ay + 2, 4, 3, c2);
        // Tiny black vinyl disc peeking out of alternate sleeves!
        if (((row + col) & 1) === 0) px(ctx, ax + 5, ay + 3, '#1a1a1f');
      }
    }
    // Retro teal-and-cream lower tile kickplate
    box(ctx, wx, oy + fh - 11, ww, 8, '#366b78', '#1c3b42');
    rect(ctx, wx + 1, oy + fh - 10, ww - 2, 1, '#58a1b3');
  }

  // Wide glowing record-store double glass doors aligned cleanly to doorCx = ox + 56!
  drawDoor(ctx, nctx, doorCx - 10, stY + 5, 20, stH - 5, {
    frame: '#14121a',
    panel: '#382a45',
    doubleDoor: true,
    steps: true,
    warmColor: PAL.winNightHi,
  });

  // DAZZLING MULTI-COLOR NEON NIGHT ILLUMINATION ON nightCanvas!
  if (nctx) {
    nctx.save();
    // Softly illuminated rainbow mural waves (keeping all 6 vivid colors crisp at night!)
    nctx.globalAlpha = 0.44;
    for (let px0 = ox; px0 < ox + fw; px0 += 2) {
      const wave = Math.round(Math.sin((px0 - ox) * 0.14) * 2.2);
      for (let bi = 0; bi < rainbow.length; bi++) {
        const y0 = murY + 2 + bi * 2 + (wave >> 1);
        if (y0 >= murY + 1 && y0 < murY + murH - 2) {
          rect(nctx, px0, y0, 2, 2, rainbow[bi]);
        }
      }
    }
    nctx.globalAlpha = 0.96;
    rect(nctx, ox + 2, mqY + 2, fw - 4, 1, '#ff73b9');
    rect(nctx, ox + 2, mqY + mqH - 3, fw - 4, 1, '#6be8ff');
    for (let i = 0; i < amLetters.length; i++) {
      const [ch, col] = amLetters[i];
      drawPixelText(nctx, ch, amX + 6 + i * 9, mqY + 6, col, 1);
    }
    drawCenteredPixelText(nctx, 'MUSIC', amX + 4, mqY + 12, amW - 8, '#fff285', 1);
    // Crisp glowing neon stars flanking marquee!
    for (const [stx, col] of [[ox + 12, '#fff066'], [ox + fw - 13, '#ff73b9']]) {
      const sty = mqY + 10;
      nctx.globalAlpha = 0.35;
      pixelEllipse(nctx, stx, sty, 5, 5, col);
      nctx.globalAlpha = 1.0;
      px(nctx, stx, sty - 4, col);
      rect(nctx, stx - 1, sty - 2, 3, 5, col);
      rect(nctx, stx - 4, sty, 9, 1, col);
      px(nctx, stx - 2, sty + 3, col);
      px(nctx, stx + 2, sty + 3, col);
      px(nctx, stx, sty, '#ffffff');
    }
    // Glowing neon "VINYL" & "RECORDS" + warm lit album display windows!
    nctx.globalAlpha = 0.58;
    rect(nctx, ox + 6, stY + 14, 36, stH - 25, PAL.winNightHi);
    rect(nctx, ox + fw - 42, stY + 14, 36, stH - 25, PAL.winNightHi);
    nctx.globalAlpha = 1.0;
    drawCenteredPixelText(nctx, 'VINYL', ox + 6, stY + 7, 36, '#75f0ff', 1);
    drawCenteredPixelText(nctx, 'RECORDS', ox + fw - 42, stY + 7, 36, '#ff80c4', 1);
    nctx.restore();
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
 * EXPORTED BUILDER MAP (ALL 26 SOUTHSIDE, COLLEGE, NORTHSIDE & DORM BUILDINGS)
 * ========================================================================== */

export const SOUTHSIDE_DORM_BUILDERS = {
  // Original 12 Southside/Northside Icons & Residence Halls
  top_dog: bakeTopDog,
  chicha_san_chen: bakeChichaSanChen,
  caffe_strada: bakeCaffeStrada,
  gypsys: bakeGypsys,
  mezzo: bakeMezzo,
  lavals_pizza: bakeLavalsPizza,
  northside_cafe: bakeNorthsideCafe,
  unit1_dorm: bakeUnit1Dorm,
  unit2_dorm: bakeUnit2Dorm,
  unit3_dorm: bakeUnit3Dorm,
  blackwell_dorm: bakeBlackwellDorm,
  foothill_dorm: bakeFoothillDorm,
  // 14 New Mega-Expansion Southside, College Ave, Telegraph & Northside Icons!
  ibs_cheesesteaks: bakeIbsCheesesteaks,
  artichoke_pizza: bakeArtichokePizza,
  coffee_1951: bakeCoffee1951,
  yifang_tea: bakeYifangTea,
  dyar_med: bakeDyarMed,
  cal_gyro: bakeCalGyro,
  bears_ramen: bakeBearsRamen,
  bansho_ramen: bakeBanshoRamen,
  blondies_pizza: bakeBlondiesPizza,
  stuffed_inn: bakeStuffedInn,
  abes_cafe: bakeAbesCafe,
  freehouse: bakeFreehouse,
  moes_books: bakeMoesBooks,
  amoeba_music: bakeAmoebaMusic,
};
