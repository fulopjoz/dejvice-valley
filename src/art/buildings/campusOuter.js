/**
 * Berkeley Valley — 23 Iconic UC Berkeley Campus, Historic Halls, Frat Row & Sports Venues
 * (`src/art/buildings/campusOuter.js`)
 *
 * Handcrafted 1x logical pixel-art (TILE_SIZE = 16, crisp integer coordinates only)
 * painted directly from UC Berkeley reference photography with Stardew Valley warmth,
 * rich masonry/shingle/tile/concrete pixel textures, cast eave drop shadows, colored
 * outlines (never flat #000000), and atmospheric `nightCanvas` illumination.
 *
 * Buildings & Sports Venues (23):
 *  1. memorial_stadium  2. greek_theatre      3. haas_business    4. hearst_mining
 *  5. cv_starr          6. vlsb               7. physics_hall     8. faculty_club
 *  9. soda_cory_jacobs 10. rsf_haas_pavilion 11. piedmont_frat_row
 * 12. dwinelle_hall    13. wurster_hall      14. evans_hall      15. california_hall
 * 16. zellerbach_hall  17. chemistry_plaza   18. bowles_hall     19. ihouse
 * 20. boalt_law        21. hertz_morrison    22. hellman_tennis  23. witter_soccer
 */

import {
  T,
  PAL,
  px,
  rect,
  box,
  pixelEllipse,
  drawGroundShadow,
  drawGraniteWall,
  drawBrickWall,
  drawWoodWall,
  drawTiledRoof,
  drawCenteredPixelText,
  hash2D,
  makeBuildingCanvases,
  drawDoor,
  drawSignboard,
  drawColumn,
  drawArchedWindow,
  drawPediment,
  drawCornice,
  drawStairs,
  drawEavesShadow,
  drawConcreteWall,
  drawStuccoWall,
  drawStringLights,
  drawIvyCluster,
} from './helpers.js';

/* ============================================================================
 * PHOTO-ACCURATE ARCHITECTURAL PALETTE (Harmonized with Stardew Warm Outlines)
 * ========================================================================== */

const P = {
  // Memorial Stadium ivory Beaux-Arts concrete, golden bleachers & press box
  stadHi: '#f2ece0',
  stadLight: '#e3dccb',
  stadMid: '#cbc3b1',
  stadDark: '#a59d8b',
  stadDeep: '#7c7567',
  bleachHi: '#f0cf6a',
  bleachMid: '#dbb247',
  bleachDark: '#b88d2c',
  bleachShade: '#8c6927',
  giantC: '#8b99a6',
  giantCHi: '#aab6c2',
  pressWhite: '#f0f4f8',
  pressSilver: '#cdd6e0',
  pressSteel: '#8c99a8',
  pressGlass: '#2e4e6e',
  pressGlassHi: '#5b8ab3',

  // Greek Theatre weathered classical concrete + concert lighting
  greekHi: '#ded9ce',
  greekLight: '#cbc5b9',
  greekMid: '#b0aa9e',
  greekDark: '#8c867b',
  greekDeep: '#666158',
  concertPink: '#e68aff',
  concertBlue: '#7cc7ff',

  // Haas School of Business (Charles Moore taupe board-formed, cream attic, teal mullions)
  haasRoofHi: '#d4d2cb',
  haasRoofMid: '#b5b2aa',
  haasRoofDark: '#8f8c84',
  haasRoofDeep: '#6b6962',
  haasTaupeHi: '#aba293',
  haasTaupeMid: '#948b7c',
  haasTaupeDark: '#787063',
  haasCreamHi: '#ebe0c3',
  haasCreamMid: '#d9cba9',
  haasCreamDark: '#bdaf8e',
  haasTealHi: '#5c9189',
  haasTealMid: '#3d6963',
  haasTealDark: '#294a46',
  haasSlate: '#4c5a61',
  haasCourt: '#d9b59e',

  // Hearst Mining pale granite + rich terracotta + dark carved timber brackets
  hmmHi: '#f0eee9',
  hmmLight: '#dedbd4',
  hmmMid: '#c7c3ba',
  hmmDark: '#a39e94',
  hmmDeep: '#7d7870',
  hmmTileHi: '#e06c48',
  hmmTileMid: '#c24d2f',
  hmmTileDark: '#96341c',
  hmmBracket: '#3e291e',
  hmmBracketHi: '#5c3e2e',
  hmmSkylightHi: '#a4d6c2',
  hmmSkylightMid: '#72ad98',
  hmmSkylightDark: '#487a69',

  // C.V. Starr white granite panels, rust-terracotta flat roof, patinated bronze screen
  starrWhiteHi: '#f2f4f6',
  starrWhiteMid: '#dfe4e8',
  starrWhiteDark: '#c2c9d0',
  starrWhiteSeam: '#9fa7b0',
  starrRoofHi: '#c97254',
  starrRoofMid: '#a8553b',
  starrRoofDark: '#823d28',
  starrRoofTrim: '#393d42',
  starrBronzeHi: '#c4a272',
  starrBronzeMid: '#94744c',
  starrBronzeDark: '#694e30',
  starrBronzeDeep: '#3d2d1d',
  starrSlate: '#4b5259',

  // VLSB 1930 warm ivory Art Deco limestone & bronze grilles
  vlsbHi: '#f2ede2',
  vlsbLight: '#e3ddd0',
  vlsbMid: '#ccc5b6',
  vlsbDark: '#aba394',
  vlsbDeep: '#847d70',
  vlsbBronze: '#3b3732',
  vlsbBronzeHi: '#5e584f',
  trexBone: '#f5ebd1',
  trexBoneDark: '#c9b995',

  // Physics Hall (LeConte) cool-warm classical stone & gleaming golden-brass doors
  physHi: '#e8e6de',
  physLight: '#d6d3c9',
  physMid: '#bebbb0',
  physDark: '#99958a',
  physGoldHi: '#f0cf7a',
  physGoldMid: '#d4ab4e',
  physGoldDark: '#a37c2b',

  // Faculty Club rich weathered redwood/cedar shingles & forest green French door
  fcShingleHi: '#b57445',
  fcShingleMid: '#8f552e',
  fcShingleDark: '#6b3b1e',
  fcShingleDeep: '#4a2612',
  fcRoofHi: '#a8603c',
  fcRoofMid: '#824327',
  fcRoofDark: '#5e2d18',
  fcGreenHi: '#347d64',
  fcGreenMid: '#1f5946',
  fcGreenDark: '#133b2e',
  fcOliveDeck: '#7d734b',
  fcOliveDark: '#595234',

  // Soda Hall mottled blue-slate/sage tiles + maroon bands; Jacobs silver/cedar/glass
  sodaTileA: '#7a8f9c',
  sodaTileB: '#637885',
  sodaTileC: '#8fa3ad',
  sodaTileD: '#4e616e',
  sodaSageHi: '#788c84',
  sodaSageMid: '#5f736b',
  sodaSageDark: '#485952',
  sodaMaroon: '#6e3236',
  sodaMaroonHi: '#8a4348',
  jacAlumHi: '#e3e8ee',
  jacAlumMid: '#c8d1db',
  jacAlumDark: '#a4b0bd',
  jacCedarHi: '#d49655',
  jacCedarMid: '#b37539',
  jacSolarHi: '#37587d',
  jacSolarMid: '#243c59',
  jacGlassHi: '#7ab0cc',
  jacGlassMid: '#4c7c99',
  jacGlassDark: '#2c4f66',

  // Haas Pavilion / Harmon Gym cream limestone, dark steel roof trusses, Harmon slate-blue shields
  pavHi: '#f0ebe0',
  pavLight: '#e0dad0',
  pavMid: '#c7c0b4',
  pavDark: '#a19a8d',
  pavTrussDark: '#252c36',
  pavTrussMid: '#3c4654',
  pavTrussHi: '#5b687a',
  pavShieldHi: '#557d9e',
  pavShieldMid: '#3a5d7a',
  pavShieldDark: '#264159',

  // New Campus Halls, Gothic Castle, Spanish Colonial Dome, Brutalist Concrete & Sports Courts
  thorsenHi: '#7d5536',
  thorsenMid: '#5e3d24',
  thorsenDark: '#422917',
  dwinHi: '#ebe2cf',
  dwinLight: '#dbd0ba',
  dwinMid: '#bfb49f',
  dwinDark: '#998f7c',
  dwinSpandrel: '#647873',
  wurstHi: '#c9c4ba',
  wurstLight: '#b3aea4',
  wurstMid: '#969188',
  wurstDark: '#736f67',
  wurstDeep: '#524f49',
  evansHi: '#dad6c7',
  evansLight: '#c6c2b2',
  evansMid: '#aaa697',
  evansDark: '#878376',
  evansTint: '#99a192',
  bowlesHi: '#dcd5c7',
  bowlesLight: '#c7bfb0',
  bowlesMid: '#aba393',
  bowlesDark: '#857e70',
  bowlesDeep: '#5e594f',
  ihouseHi: '#f5efe1',
  ihouseMid: '#e5dcc9',
  ihouseDark: '#c9bfa8',
  ihouseDomeBlue: '#2a5f94',
  ihouseDomeTeal: '#3e8c84',
  ihouseDomeGold: '#f2be38',
  ihouseDomeTerra: '#cf5a38',
  tennisBlueHi: '#3d7cc2',
  tennisBlueMid: '#2d629c',
  tennisBlueDark: '#204a78',
  tennisGreenHi: '#4a8f5f',
  tennisGreenMid: '#38754b',
  tennisGreenDark: '#275736',
};

/* ============================================================================
 * LOCAL CRISP PIXEL-ART ARCHITECTURAL PRIMITIVES (100% Integer Coordinates)
 * ========================================================================== */

/** Crisp Bresenham integer pixel line (no anti-aliased blur). */
function drawLine(ctx, x0, y0, x1, y1, color) {
  let ax = Math.round(x0);
  let ay = Math.round(y0);
  const bx = Math.round(x1);
  const by = Math.round(y1);
  const dx = Math.abs(bx - ax);
  const dy = Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1;
  const sy = ay < by ? 1 : -1;
  let err = dx - dy;
  ctx.fillStyle = color;
  for (let steps = 0; steps < 600; steps++) {
    ctx.fillRect(ax, ay, 1, 1);
    if (ax === bx && ay === by) break;
    const e2 = err * 2;
    if (e2 > -dy) { err -= dy; ax += sx; }
    if (e2 < dx) { err += dx; ay += sy; }
  }
}

/** Draw a semicircular recessed architectural arch opening with radiating stone voussoirs. */
function drawStoneArch(ctx, nctx, cx, topY, rx, rectH, opts = {}) {
  const {
    bg = '#242b33',
    glassTop = null,
    voussoir = PAL.graniteHi,
    voussoirDark = PAL.graniteDark,
    outline = PAL.outStone,
    litNight = false,
    nightColor = PAL.winNightMid,
    nightAlpha = 0.85,
  } = opts;

  const archCy = topY + rx;
  // Outer voussoir arch ring (2px thick)
  for (let dy = -rx - 2; dy <= 0; dy++) {
    for (let dx = -rx - 2; dx <= rx + 2; dx++) {
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d <= rx + 2.2 && d > rx - 0.2) {
        const angle = Math.atan2(dy, dx);
        const seg = Math.floor((angle + Math.PI) * 5) & 1;
        px(ctx, cx + dx, archCy + dy, d > rx + 1.4 ? outline : (seg ? voussoir : voussoirDark));
      }
    }
  }
  // Vertical jambs
  rect(ctx, cx - rx - 2, archCy, 2, rectH, voussoirDark);
  rect(ctx, cx + rx + 1, archCy, 2, rectH, voussoirDark);
  px(ctx, cx - rx - 2, archCy, outline);

  // Dark arched interior
  for (let dy = -rx; dy <= 0; dy++) {
    const hw = Math.floor(Math.sqrt(Math.max(0, rx * rx - dy * dy)));
    const rowColor = glassTop && dy < -Math.floor(rx * 0.2) ? glassTop : bg;
    rect(ctx, cx - hw, archCy + dy, hw * 2 + 1, 1, rowColor);
    if (nctx && litNight) {
      nctx.save();
      nctx.globalAlpha = nightAlpha;
      rect(nctx, cx - hw, archCy + dy, hw * 2 + 1, 1, nightColor);
      nctx.restore();
    }
  }
  rect(ctx, cx - rx, archCy, rx * 2 + 1, rectH, bg);
  if (nctx && litNight) {
    nctx.save();
    nctx.globalAlpha = nightAlpha;
    rect(nctx, cx - rx + 1, archCy, Math.max(1, rx * 2 - 1), rectH, nightColor);
    nctx.restore();
  }
}

/** Draw a fluted Art Deco / classical vertical stone pilaster with custom colors & capital. */
function drawFlutedPilaster(ctx, x, y, w, h, hi, mid, dark, outline = PAL.outStone) {
  box(ctx, x, y, w, h, mid, outline);
  if (w >= 4) {
    rect(ctx, x + 1, y + 1, 1, h - 2, hi);
    rect(ctx, x + w - 2, y + 1, 1, h - 2, dark);
  }
  for (let fx = x + 2; fx < x + w - 2; fx += 2) {
    rect(ctx, fx, y + 3, 1, Math.max(1, h - 6), dark);
  }
  // Stylized capital & base
  rect(ctx, x - 1, y, w + 2, 3, hi);
  rect(ctx, x - 1, y + 3, w + 2, 1, dark);
  rect(ctx, x - 1, y + h - 2, w + 2, 2, dark);
}

/** Draw horizontal board-formed concrete or clapboard siding (Haas Business, Craftsman). */
function drawBoardWall(ctx, x, y, w, h, hi, mid, dark, plankH = 3, seed = 41) {
  rect(ctx, x, y, w, h, mid);
  for (let row = 0; row < h; row += plankH) {
    const r = hash2D(x, y + row, seed);
    const tone = r < 0.28 ? hi : r > 0.72 ? dark : mid;
    rect(ctx, x, y + row, w, Math.min(plankH - 1, h - row), tone);
    if (row + plankH - 1 < h) {
      rect(ctx, x, y + row + plankH - 1, w, 1, dark);
    }
    // Subtle vertical board seam
    for (let col = ((row / plankH) & 1) * 7 + 5; col < w - 2; col += 15) {
      if (hash2D(x + col, y + row, seed + 3) < 0.45) {
        rect(ctx, x + col, y + row, 1, Math.min(plankH - 1, h - row), dark);
      }
    }
  }
  rect(ctx, x, y, w, 1, hi);
}

/** Draw variegated mottled square ceramic tile wall (Soda Hall's signature exterior!). */
function drawMottledTileWall(ctx, x, y, w, h, palette, tileSize = 4, seed = 88) {
  const grout = palette[palette.length - 1];
  rect(ctx, x, y, w, h, grout);
  for (let row = 0; row < h; row += tileSize) {
    for (let col = 0; col < w; col += tileSize) {
      const r = hash2D(x + col, y + row, seed);
      const idx = Math.min(palette.length - 2, Math.floor(r * (palette.length - 1)));
      const tw = Math.min(tileSize - 1, w - col);
      const th = Math.min(tileSize - 1, h - row);
      if (tw > 0 && th > 0) {
        rect(ctx, x + col, y + row, tw, th, palette[idx]);
      }
    }
  }
}

/** Draw a custom-colored tiled hipped roof (supports silver-grey Haas roof, russet C.V. Starr roof, etc.). */
function drawCustomHipRoof(ctx, x, y, w, h, colors, hipInset = 6) {
  const { hi, light, mid, dark, outline } = colors;
  for (let row = 0; row < h; row++) {
    const t = h > 1 ? row / (h - 1) : 1;
    const inset = Math.round(hipInset * (1 - t));
    const rx = x + inset;
    const rw = Math.max(2, w - inset * 2);
    px(ctx, rx - 1, y + row, outline);
    px(ctx, rx + rw, y + row, outline);
    if (row === 0) {
      rect(ctx, rx, y - 1, rw, 1, outline);
      rect(ctx, rx, y, rw, 1, hi);
      continue;
    }
    const band = row % 3 === 0 ? light : row % 3 === 2 ? dark : mid;
    rect(ctx, rx, y + row, rw, 1, band);
    for (let cx = 2; cx < rw - 2; cx += 4) {
      if (row % 3 === 0 && cx < rw * 0.48) px(ctx, rx + cx, y + row, hi);
      else if (row % 3 === 1) px(ctx, rx + cx + 1, y + row, dark);
    }
  }
  rect(ctx, x - 1, y + h, w + 2, 1, outline);
  rect(ctx, x, y + h - 1, w, 1, hi);
  drawEavesShadow(ctx, x + 1, y + h + 1, Math.max(1, w - 2), 3);
}

/** Draw a cozy multi-pane window with custom mullions & warm night interior glow. */
function drawCustomWindow(ctx, nctx, x, y, w, h, opts = {}) {
  const {
    frame = PAL.graniteHi,
    sill = PAL.graniteDark,
    mullionColor = frame,
    glassTop = PAL.winDayDark,
    glassMid = PAL.winDayMid,
    glassHi = PAL.winDayHi,
    cols = 2,
    rows = 2,
    lit = true,
    warmColor = PAL.winNightMid,
    nightAlpha = 0.95,
  } = opts;

  rect(ctx, x, y, w, h, frame);
  const gx = x + 1;
  const gy = y + 1;
  const gw = Math.max(1, w - 2);
  const gh = Math.max(1, h - 2);
  rect(ctx, gx, gy, gw, gh, glassMid);
  rect(ctx, gx, gy, gw, Math.min(2, gh), glassTop);
  if (gw >= 3 && gh >= 4) {
    px(ctx, gx + 1, gy + gh - 2, glassHi);
    px(ctx, gx + 2, gy + gh - 3, glassHi);
  }
  // Vertical & horizontal mullions
  for (let c = 1; c < cols; c++) {
    const mx = gx + Math.round((gw * c) / cols);
    rect(ctx, mx, gy, 1, gh, mullionColor);
  }
  for (let r = 1; r < rows; r++) {
    const my = gy + Math.round((gh * r) / rows);
    rect(ctx, gx, my, gw, 1, mullionColor);
  }
  if (sill) rect(ctx, x - 1, y + h, w + 2, 1, sill);

  if (nctx && lit) {
    nctx.save();
    nctx.globalAlpha = nightAlpha;
    rect(nctx, gx, gy, gw, gh, warmColor);
    if (gw >= 3 && gh >= 3) {
      rect(nctx, gx + 1, gy + Math.floor(gh * 0.45), gw - 2, Math.max(1, Math.floor(gh * 0.4)), PAL.winNightHi);
    }
    for (let c = 1; c < cols; c++) {
      rect(nctx, gx + Math.round((gw * c) / cols), gy, 1, gh, PAL.outWarm);
    }
    for (let r = 1; r < rows; r++) {
      rect(nctx, gx, gy + Math.round((gh * r) / rows), gw, 1, PAL.outWarm);
    }
    nctx.restore();
  }
}

/** Smooth concentric feathered pixel glow on `nightCanvas` (eliminates hard circular disc edges). */
function drawSoftGlow(nctx, cx, cy, rx, ry = rx, color = PAL.winNightHi, alpha = 0.55) {
  if (!nctx) return;
  nctx.save();
  nctx.globalAlpha = alpha * 0.20;
  pixelEllipse(nctx, cx, cy, rx, ry, color, 0.38);
  nctx.globalAlpha = alpha * 0.32;
  pixelEllipse(nctx, cx, cy, rx * 0.72, ry * 0.72, color, 0.30);
  nctx.globalAlpha = alpha * 0.48;
  pixelEllipse(nctx, cx, cy, rx * 0.46, ry * 0.46, color, 0.20);
  nctx.globalAlpha = alpha * 0.78;
  pixelEllipse(nctx, cx, cy, Math.max(1.5, rx * 0.24), Math.max(1.5, ry * 0.24), PAL.winNightCore, 0.12);
  nctx.restore();
}

/** Soft wide low-alpha ambient stadium/court turf illumination (no harsh bullseye core!). */
function drawAmbientWash(nctx, cx, cy, rx, ry, color = '#fff9d6', alpha = 0.24) {
  if (!nctx) return;
  nctx.save();
  nctx.globalAlpha = alpha * 0.45;
  pixelEllipse(nctx, cx, cy, rx, ry, color, 0.35);
  nctx.globalAlpha = alpha * 0.65;
  pixelEllipse(nctx, cx, cy, rx * 0.68, ry * 0.68, color, 0.25);
  nctx.restore();
}

/** Fast scanline-based filled pixel ellipse (30x faster than per-pixel for huge stadium ovals). */
function fastEllipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  const y0 = Math.floor(cy - ry);
  const y1 = Math.ceil(cy + ry);
  const invRy = 1 / Math.max(0.5, ry);
  for (let y = y0; y <= y1; y++) {
    const ny = ((y + 0.5) - cy) * invRy;
    if (ny * ny > 1) continue;
    const hw = Math.floor(Math.sqrt(1 - ny * ny) * rx);
    ctx.fillRect(Math.round(cx - hw), y, hw * 2 + 1, 1);
  }
}

/** Draw a lush pointed miniature cypress/juniper shrub (C.V. Starr terrace & Faculty Club). */
function drawCypressTree(ctx, cx, baseY, h = 14) {
  for (let row = 0; row < h; row++) {
    const t = row / Math.max(1, h - 1);
    const hw = Math.max(0, Math.round(Math.sin(Math.pow(t, 0.72) * Math.PI * 0.85) * 3.4));
    const py = baseY - h + row;
    rect(ctx, cx - hw - 1, py, hw * 2 + 3, 1, PAL.outLeaf);
    rect(ctx, cx - hw, py, hw * 2 + 1, 1, t < 0.35 ? PAL.oakMid : PAL.oakDark);
    if (hw >= 1) px(ctx, cx - Math.max(0, hw - 1), py, PAL.oakHi);
  }
  rect(ctx, cx, baseY, 1, 2, PAL.woodDeep);
}

/* ============================================================================
 * 1. CALIFORNIA MEMORIAL STADIUM (`memorial_stadium`)
 *    Footprint: (133, 48, 20, 16) -> 320x256 px | doorTile: (132, 56) West Edge
 * ========================================================================== */

function bakeMemorialStadium(b) {
  const g = makeBuildingCanvases(b, 48, 16, 16);
  const { ctx, nctx, ox, oy, fw, fh } = g;

  // Stadium ellipse geometry — grand 3/4 oblique oval bowl rising cleanly inside canvas
  const cx = ox + (fw >> 1) + 4;
  const bowlCy = oy + (fh >> 1) - 10;
  const outerRx = 152;
  const outerRy = 114;
  const wallDrop = 30;

  // Ground contact shadow beneath entire oval bowl
  fastEllipse(ctx, cx, bowlCy + wallDrop + 5, outerRx + 6, outerRy + 1, 'rgba(28, 22, 18, 0.28)');

  // --- 1A. EXTERIOR BEAUX-ARTS CREAMY-IVORY LIMESTONE WALL (South & West Curved Bowl Rim, `front_01.jpg`) ---
  // Draw outer silhouette outline once at bottom & sides, then crisp sunlit ivory limestone cylinder above!
  fastEllipse(ctx, cx, bowlCy + wallDrop + 1, outerRx + 1, outerRy + 1, PAL.outStone);
  for (let row = wallDrop; row >= 0; row--) {
    const yOff = bowlCy + row;
    const baseShade = row > wallDrop - 3 ? P.stadDark
      : row % 6 === 0 ? P.stadMid
      : row < 4 ? P.stadHi
      : P.stadLight;
    // Left/right crisp 1px outer vertical edge + bright creamy limestone facade
    rect(ctx, cx - outerRx - 1, yOff, 1, 1, PAL.outStone);
    rect(ctx, cx + outerRx + 1, yOff, 1, 1, PAL.outStone);
    fastEllipse(ctx, cx, yOff, outerRx, outerRy, baseShade);
  }
  // Subtle sunlit left-west highlight on outer creamy limestone drum (`front_01.jpg`)
  ctx.save();
  ctx.globalAlpha = 0.28;
  fastEllipse(ctx, cx - 34, bowlCy + 16, 98, 86, '#ffffff');
  ctx.restore();

  // Upper cornice shadow band & rim silhouette
  fastEllipse(ctx, cx, bowlCy + 2, outerRx + 1, outerRy + 1, PAL.outStone);
  fastEllipse(ctx, cx, bowlCy, outerRx, outerRy, P.stadLight);

  // --- 1B. RHYTHMIC BEAUX-ARTS ARCHED ARCADE WRAPPING SOUTH & WEST RIM (`front_01.jpg`, `front_02.jpg`) ---
  const archCount = 15;
  for (let i = 0; i < archCount; i++) {
    const t = i / (archCount - 1);
    const ang = 2.74 - t * 2.38; // Sweeps WSW -> South -> ESE along visible front skirt!
    const ax = Math.round(cx + Math.cos(ang) * (outerRx - 4));
    const ay = Math.round(bowlCy + Math.sin(ang) * (outerRy - 2));
    const faceSin = Math.sin(ang);
    const aw = Math.max(5, Math.round(9 * (0.48 + 0.52 * faceSin)));
    const ah = 14;
    const halfW = aw >> 1;

    // Radiating stone arch surround + arched upper blue glass lunette (`front_01.jpg`)
    rect(ctx, ax - halfW - 1, ay + 4, aw + 2, ah, P.stadDark);
    rect(ctx, ax - halfW, ay + 3, aw, 1, P.stadHi);
    rect(ctx, ax - halfW, ay + 5, aw, 5, '#3b6ea5');
    if (aw >= 6) {
      rect(ctx, ax - halfW + 1, ay + 4, aw - 2, 1, '#6ba0d6');
    }
    // Lower dark gallery shadow & horizontal metal balcony railing
    rect(ctx, ax - halfW, ay + 10, aw, 7, '#252a32');
    rect(ctx, ax - halfW, ay + 15, aw, 1, P.stadMid);
    // Ground-level square "CONCOURSE" portal underneath each arch
    const pw = Math.max(4, aw - 1);
    rect(ctx, ax - (pw >> 1), ay + 19, pw, 9, '#1f2329');
    px(ctx, ax, ay + 20, PAL.calGold);
    // Hanging vertical Cal Blue banner on alternating piers (`front_01.jpg`)
    if (i % 2 === 1 && faceSin > 0.5) {
      rect(ctx, ax + halfW + 2, ay + 6, 3, 10, PAL.calBlue);
      px(ctx, ax + halfW + 3, ay + 11, PAL.calGoldHi);
    }
    // Warm night concourse glow
    nctx.save();
    nctx.globalAlpha = 0.72;
    rect(nctx, ax - halfW, ay + 11, aw, 5, PAL.winNightMid);
    rect(nctx, ax - (pw >> 1), ay + 20, pw, 7, PAL.winNightHi);
    nctx.restore();
  }

  // --- 1C. GRAND SOUTH MONUMENTAL TRIUMPHAL ENTRY PAVILION (`front_02.jpg`, `aerial_02.jpg`) ---
  const southPavX = cx - 18;
  const southPavY = bowlCy + outerRy - 4;
  box(ctx, southPavX, southPavY, 36, 33, P.stadLight, PAL.outStone);
  drawGraniteWall(ctx, southPavX + 1, southPavY + 1, 34, 31, 1101);
  box(ctx, southPavX + 3, southPavY - 7, 30, 8, P.stadHi, PAL.outStone);
  drawCenteredPixelText(ctx, 'MEMORIAL', southPavX + 3, southPavY - 5, 30, P.stadDeep, 1);
  drawStoneArch(ctx, nctx, cx, southPavY + 8, 8, 15, {
    bg: '#232830',
    voussoir: P.stadHi,
    voussoirDark: P.stadDark,
    litNight: true,
    nightColor: PAL.winNightHi,
    nightAlpha: 0.78,
  });

  // --- 1D. GOLDEN-YELLOW TIERED BLEACHER BOWL & FLUSH GIANT EAST "C" (`aerial_02.jpg`) ---
  const rimRx = outerRx - 7;
  const rimRy = outerRy - 7;
  fastEllipse(ctx, cx, bowlCy, rimRx + 1, rimRy + 1, PAL.outStone);
  fastEllipse(ctx, cx, bowlCy, rimRx, rimRy, P.bleachMid);

  const ringCount = 12;
  for (let r = 0; r < ringCount; r++) {
    const frac = 1 - r * 0.052;
    const rx = Math.round(rimRx * frac);
    const ry = Math.round(rimRy * frac);
    const col = (r % 3 === 0) ? P.bleachHi : (r % 3 === 2) ? P.bleachDark : P.bleachMid;
    fastEllipse(ctx, cx, bowlCy, rx, ry, col);
  }
  for (let a = 0; a < 24; a++) {
    const ang = (a / 24) * Math.PI * 2;
    const x1 = cx + Math.cos(ang) * (rimRx * 0.44);
    const y1 = bowlCy + Math.sin(ang) * (rimRy * 0.44);
    const x2 = cx + Math.cos(ang) * (rimRx - 1);
    const y2 = bowlCy + Math.sin(ang) * (rimRy - 1);
    drawLine(ctx, x1, y1, x2, y2, P.stadMid);
  }

  // Smooth curved shadow cast by the West Press Box onto the West bleachers (no rectangular cutoff!)
  ctx.save();
  ctx.fillStyle = 'rgba(54, 38, 20, 0.34)';
  for (let dy = -70; dy <= 56; dy++) {
    const t = (dy + 70) / 126;
    const curveW = Math.round(Math.sin(t * Math.PI) * 32);
    const ny = dy / rimRy;
    if (ny * ny >= 0.98) continue;
    const outerLeft = Math.round(-Math.sqrt(1 - ny * ny) * rimRx) + 2;
    const innerRight = Math.min(-45, outerLeft + 24 + curveW);
    if (innerRight > outerLeft) {
      ctx.fillRect(cx + outerLeft, bowlCy + dy, innerRight - outerLeft, 1);
    }
  }
  ctx.restore();

  // ICONIC GIANT SILVER-GREY BLOCK "C" PAINTED FLUSH INTO EAST BLEACHERS (`aerial_02.jpg`!)
  const bigCX = cx + 82;
  const bigCY = bowlCy - 18;
  const drawFlushC = (x, y, w, h) => {
    for (let py = y; py < y + h; py++) {
      const isBenchShadow = ((py - bowlCy) % 3 === 0);
      rect(ctx, x, py, w, 1, isBenchShadow ? P.giantC : P.giantCHi);
    }
  };
  drawFlushC(bigCX + 2, bigCY, 22, 6);
  drawFlushC(bigCX + 2, bigCY + 30, 22, 6);
  drawFlushC(bigCX, bigCY + 2, 7, 32);
  drawFlushC(bigCX + 18, bigCY + 5, 7, 5);
  drawFlushC(bigCX + 18, bigCY + 26, 7, 5);

  // North Player Tunnel opening at top center of inner bowl (`aerial_02.jpg`)
  box(ctx, cx - 7, bowlCy - 68, 14, 11, '#1f252c', P.stadDark);
  rect(ctx, cx - 8, bowlCy - 70, 16, 3, P.stadHi);

  // --- 1E. INNER FIELD WALL + LUSH EMERALD CAL FOOTBALL TURF (`aerial_02.jpg`) ---
  const fieldW = 86;
  const fieldH = 120;
  const fx = cx - (fieldW >> 1);
  const fy = bowlCy - (fieldH >> 1) + 2;

  fastEllipse(ctx, cx, bowlCy + 2, 62, 73, P.stadDeep);
  fastEllipse(ctx, cx, bowlCy + 2, 59, 70, '#3b7333');

  box(ctx, fx - 5, fy - 4, fieldW + 10, fieldH + 8, PAL.calBlueDark, PAL.outSlate);
  rect(ctx, fx - 3, fy - 2, fieldW + 6, fieldH + 4, PAL.calBlue);

  rect(ctx, fx - 4, fy + 22, 3, fieldH - 44, PAL.calBlue);
  rect(ctx, fx + fieldW + 1, fy + 22, 3, fieldH - 44, PAL.calBlue);
  for (let sy = fy + 26; sy < fy + fieldH - 26; sy += 6) {
    px(ctx, fx - 3, sy, PAL.calGoldHi);
    px(ctx, fx + fieldW + 2, sy, PAL.calGoldHi);
  }

  const ezH = 15;
  const playY = fy + ezH;
  const playH = fieldH - ezH * 2;
  const stripeH = Math.floor(playH / 10);
  for (let s = 0; s < 10; s++) {
    const sy = playY + s * stripeH;
    const sh = s === 9 ? (playY + playH - sy) : stripeH;
    rect(ctx, fx, sy, fieldW, sh, (s & 1) === 0 ? PAL.turfLight : PAL.turfDark);
    rect(ctx, fx, sy, fieldW, 1, PAL.turfLine);
    for (let hmy = sy + 2; hmy < sy + sh - 1; hmy += 2) {
      px(ctx, fx + 28, hmy, PAL.turfLine);
      px(ctx, fx + fieldW - 29, hmy, PAL.turfLine);
    }
  }
  rect(ctx, fx, playY + playH, fieldW, 1, PAL.turfLine);
  rect(ctx, fx, fy, 1, fieldH, PAL.turfLine);
  rect(ctx, fx + fieldW - 1, fy, 1, fieldH, PAL.turfLine);

  rect(ctx, fx + 1, fy + 1, fieldW - 2, ezH - 1, PAL.calGold);
  rect(ctx, fx + 1, fy + 1, fieldW - 2, 2, PAL.calGoldHi);
  drawCenteredPixelText(ctx, 'CALIFORNIA', fx + 1, fy + 6, fieldW - 2, PAL.calBlueDark, 1);

  rect(ctx, fx + 1, playY + playH + 1, fieldW - 2, ezH - 2, PAL.calGold);
  rect(ctx, fx + 1, playY + playH + 1, fieldW - 2, 2, PAL.calGoldHi);
  drawCenteredPixelText(ctx, 'CALIFORNIA', fx + 1, playY + playH + 5, fieldW - 2, PAL.calBlueDark, 1);

  const midY = playY + (playH >> 1);
  fastEllipse(ctx, cx, midY, 17, 10, PAL.calBlueDark);
  fastEllipse(ctx, cx, midY, 15, 8, PAL.calBlue);
  drawCenteredPixelText(ctx, 'CAL', cx - 14, midY - 4, 28, PAL.calGoldHi, 2, PAL.calBlueDark);

  for (const gy of [fy + 2, fy + fieldH - 4]) {
    rect(ctx, cx - 5, gy, 11, 1, PAL.calGoldHi);
    rect(ctx, cx - 5, gy - 4, 1, 5, PAL.calGoldHi);
    rect(ctx, cx + 5, gy - 4, 1, 5, PAL.calGoldHi);
    rect(ctx, cx, gy, 1, 3, PAL.calGold);
  }

  // --- 1F. ICONIC CURVED WHITE/SILVER WEST PRESS BOX & UNIVERSITY CLUB OVERHANG (`aerial_02.jpg`, `front_01.jpg`) ---
  const pbTop = bowlCy - 72;
  const pbBot = bowlCy + 52;
  for (let py = pbTop; py <= pbBot; py++) {
    const t = (py - pbTop) / (pbBot - pbTop);
    const bowX = Math.round(Math.sin(t * Math.PI) * 18);
    const leftEdge = cx - 138 - bowX;
    const roofW = 28 + Math.round(Math.sin(t * Math.PI) * 5);

    rect(ctx, leftEdge + roofW - 4, py + 2, 7, 2, P.pressGlass);
    px(ctx, leftEdge - 1, py, PAL.outSlate);
    px(ctx, leftEdge + roofW, py, PAL.outSlate);
    const roofCol = (py % 8 === 0) ? P.pressSteel : (py % 4 === 0) ? P.pressSilver : P.pressWhite;
    rect(ctx, leftEdge, py, roofW, 1, roofCol);
    rect(ctx, leftEdge + 1, py, 3, 1, '#ffffff');
    rect(ctx, leftEdge + roofW - 3, py, 2, 1, P.pressSilver);

    if (py % 6 === 2 && py > pbTop + 6 && py < pbBot - 6) {
      rect(ctx, leftEdge + roofW + 1, py, 4, 4, P.pressGlass);
      px(ctx, leftEdge + roofW + 2, py + 1, P.pressGlassHi);
      rect(nctx, leftEdge + roofW + 1, py, 4, 4, PAL.winNightHi);
    }
  }
  const tipX = cx - 139;
  box(ctx, tipX, pbBot, 30, 10, P.pressGlass, PAL.outSlate);
  for (let tx = tipX + 3; tx < tipX + 28; tx += 6) {
    drawLine(ctx, tx, pbBot + 1, tx + 4, pbBot + 8, P.pressSilver);
  }
  rect(ctx, tipX - 1, pbBot - 1, 32, 2, P.pressWhite);
  rect(nctx, tipX + 2, pbBot + 2, 26, 6, PAL.winNightMid);

  // --- 1G. SLEEK INTEGRATED WEST GATE / SIMPSON CENTER PORTAL ALIGNED TO `b.doorTile` ---
  const westDoorY = oy + ((b.doorTile?.y ?? (b.ty + 8)) - b.ty) * T + 8;
  const gateX = ox - 4;
  box(ctx, gateX, westDoorY - 12, 16, 24, P.stadLight, PAL.outStone);
  drawGraniteWall(ctx, gateX + 1, westDoorY - 11, 14, 22, 1122);
  rect(ctx, gateX + 1, westDoorY - 10, 14, 6, PAL.calBlue);
  drawCenteredPixelText(ctx, 'CAL', gateX + 1, westDoorY - 9, 14, PAL.calGoldHi, 1);
  rect(ctx, gateX + 1, westDoorY - 3, 9, 13, '#1d2229');
  rect(ctx, gateX - 4, westDoorY - 5, 4, 13, P.stadHi);
  drawSoftGlow(nctx, gateX + 4, westDoorY + 2, 11, 12, PAL.winNightHi, 0.72);

  // --- 1H. NORTH JUMBOTRON SCOREBOARD & TWIN FLAGPOLES (`aerial_02.jpg`, `side_01.jpg`) ---
  const sbW = 46;
  const sbH = 22;
  const sbX = cx - (sbW >> 1);
  const sbY = bowlCy - outerRy - 18;
  rect(ctx, sbX - 8, sbY - 15, 1, 27, P.pressSilver);
  rect(ctx, sbX - 7, sbY - 14, 7, 4, PAL.calBlue);
  rect(ctx, sbX - 6, sbY - 13, 4, 2, PAL.calGoldHi);
  rect(ctx, sbX + sbW + 7, sbY - 15, 1, 27, P.pressSilver);
  rect(ctx, sbX + sbW + 8, sbY - 14, 7, 4, PAL.awningRedMid);
  rect(ctx, sbX + sbW + 8, sbY - 14, 3, 2, PAL.calBlue);

  box(ctx, sbX - 2, sbY - 2, sbW + 4, sbH + 4, P.stadMid, PAL.outStone);
  box(ctx, sbX, sbY, sbW, sbH, '#161e2b', PAL.outSlate);
  rect(ctx, sbX + 2, sbY + 2, sbW - 4, 5, PAL.calBlue);
  drawCenteredPixelText(ctx, 'CAL BEARS', sbX + 1, sbY + 2, sbW - 2, PAL.calGoldHi, 1);
  drawCenteredPixelText(ctx, '28 - 14', sbX + 1, sbY + 10, sbW - 2, '#fff5b8', 1);
  rect(ctx, sbX + 4, sbY + 17, sbW - 8, 2, PAL.calGold);
  nctx.save();
  nctx.globalAlpha = 0.92;
  rect(nctx, sbX + 1, sbY + 1, sbW - 2, sbH - 2, '#1d4a8a');
  drawCenteredPixelText(nctx, 'CAL BEARS', sbX + 1, sbY + 2, sbW - 2, PAL.calGoldHi, 1);
  drawCenteredPixelText(nctx, '28 - 14', sbX + 1, sbY + 10, sbW - 2, '#ffffff', 1);
  nctx.restore();
  drawSoftGlow(nctx, cx, sbY + 10, 28, 15, '#8cc8ff', 0.44);

  // --- 1I. STADIUM RIM FLOODLIGHT TOWERS & SOFT NIGHT FIELD ILLUMINATION ---
  const lightTowers = [
    [cx - 116, bowlCy - 76],
    [cx + 114, bowlCy - 72],
    [cx - 122, bowlCy + 54],
    [cx + 118, bowlCy + 56],
    [cx + 138, bowlCy - 14],
  ];
  for (const [lx, ly] of lightTowers) {
    rect(ctx, lx, ly - 14, 2, 16, P.pressSteel);
    box(ctx, lx - 5, ly - 19, 12, 6, P.pressWhite, PAL.outSlate);
    for (let bx = lx - 4; bx <= lx + 4; bx += 3) {
      rect(ctx, bx, ly - 18, 2, 4, '#fffce0');
    }
    drawSoftGlow(nctx, lx + 1, ly - 16, 22, 16, '#fff7cc', 0.85);
  }
  drawAmbientWash(nctx, cx, bowlCy + 2, 54, 68, '#fff7cf', 0.28);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 2. HEARST GREEK THEATRE (`greek_theatre`)
 *    Footprint: (126, 27, 13, 10) -> 208x160 px | doorTile: (125, 32) West Edge
 * ========================================================================== */

function bakeGreekTheatre(b) {
  const g = makeBuildingCanvases(b, 52, 12, 10);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1);

  // Ground shadow under monumental classical amphitheatre
  drawGroundShadow(ctx, ox - 4, oy + fh - 16, fw + 10, 22, 0.30);

  // --- 2A. ORGANIC BACKDROP CALIFORNIA EUCALYPTUS GROVE CROWNING THE AMPHITHEATRE (`front_01.jpg`, `aerial_01.jpg`) ---
  const eucClusters = [
    [ox + 6, oy - 22, 13, 11], [ox + 22, oy - 30, 16, 13], [ox + 42, oy - 27, 14, 11],
    [ox + 68, oy - 33, 18, 12], [ox + 92, oy - 29, 15, 11], [ox + 116, oy - 35, 19, 13],
    [ox + 144, oy - 31, 16, 12], [ox + 168, oy - 33, 17, 13], [ox + 190, oy - 26, 15, 12],
    [ox + 202, oy - 20, 12, 10],
  ];
  for (const [ex, ey, rx, ry] of eucClusters) {
    pixelEllipse(ctx, ex, ey, rx, ry, PAL.outLeaf, 0.25);
    pixelEllipse(ctx, ex, ey - 1, rx - 2, ry - 1, PAL.eucDeep, 0.20);
    pixelEllipse(ctx, ex - 2, ey - 3, rx * 0.72, ry * 0.68, PAL.eucDark, 0.22);
    pixelEllipse(ctx, ex - 4, ey - 5, rx * 0.48, ry * 0.42, PAL.eucMid, 0.25);
    pixelEllipse(ctx, ex - 5, ey - 6, rx * 0.26, ry * 0.22, PAL.eucHi, 0.20);
  }

  // --- 2B. MONUMENTAL DORIC STONE COLONNADE STAGE WALL (SKENE) (`front_01.jpg`, `courtyard_01.jpg`) ---
  // Positioned prominently across the upper stage so players immediately recognize the iconic facade!
  const wallX = ox + 8;
  const wallW = fw - 16;   // 192 px wide
  const wallY = oy - 26;
  const wallH = 54;        // Tall classical Doric skene wall!

  // Main classical weathered concrete stage wall
  box(ctx, wallX, wallY, wallW, wallH, P.greekMid, PAL.outStone);
  drawConcreteWall(ctx, wallX + 1, wallY + 1, wallW - 2, wallH - 2, {
    hi: P.greekHi, light: P.greekLight, mid: P.greekMid, dark: P.greekDark, panelH: 10, panelW: 16, seed: 202,
  });

  // Projecting Square Wing Pylons at Far Left & Far Right (`front_01.jpg`)
  for (const wx of [wallX - 4, wallX + wallW - 14]) {
    box(ctx, wx, wallY - 3, 18, wallH + 6, P.greekLight, PAL.outStone);
    rect(ctx, wx + 2, wallY - 1, 14, 3, P.greekHi);
    // Wing pilaster vertical highlight & subtle recessed niche
    rect(ctx, wx + 2, wallY + 6, 3, wallH - 8, P.greekHi);
    rect(ctx, wx + 13, wallY + 6, 3, wallH - 8, P.greekDark);
    rect(ctx, wx + 6, wallY + 12, 6, wallH - 18, P.greekMid);
    // Wing pedestal plinth
    box(ctx, wx - 1, wallY + wallH - 3, 20, 6, P.greekLight, PAL.outStone);
  }

  // Continuous Top Cornice & Carved Entablature Frieze with Circular Medallions (`front_01.jpg`!)
  drawCornice(ctx, wallX - 6, wallY - 5, wallW + 12, 6, {
    hi: P.greekHi, mid: P.greekLight, dark: P.greekDark, outline: PAL.outStone, dentils: true,
  });
  // Frieze band with rhythmic carved circular wreath medallions & triglyphs!
  rect(ctx, wallX + 14, wallY + 1, wallW - 28, 8, P.greekLight);
  rect(ctx, wallX + 14, wallY + 9, wallW - 28, 1, P.greekDark);
  for (let mx = wallX + 20; mx < wallX + wallW - 20; mx += 12) {
    // Carved circular medallion
    pixelEllipse(ctx, mx, wallY + 5, 3, 2.5, P.greekDark);
    pixelEllipse(ctx, mx, wallY + 5, 2, 1.5, P.greekHi);
    // Triglyph groove next to medallion
    rect(ctx, mx + 5, wallY + 2, 2, 6, P.greekDark);
    px(ctx, mx + 6, wallY + 2, P.greekDeep);
  }

  // 12 ENGAGED DORIC FLUTED COLUMNS MARCHING ACROSS THE STAGE WALL (`front_01.jpg` — 6 left, 6 right!)
  const colY = wallY + 11;
  const colH = 38;
  const leftColXs = [wallX + 16, wallX + 28, wallX + 40, wallX + 52, wallX + 64, wallX + 76];
  const rightColXs = [wallX + wallW - 82, wallX + wallW - 70, wallX + wallW - 58, wallX + wallW - 46, wallX + wallW - 34, wallX + wallW - 22];
  for (const colX of [...leftColXs, ...rightColXs]) {
    drawColumn(ctx, colX, colY, 5, colH, {
      hi: P.greekHi, light: P.greekLight, mid: P.greekMid, dark: P.greekDark, outline: PAL.outStone, order: 'doric',
    });
  }

  // Molded wainscot dado plinth along bottom of colonnade
  rect(ctx, wallX + 14, wallY + wallH - 10, wallW - 28, 10, P.greekLight);
  rect(ctx, wallX + 14, wallY + wallH - 11, wallW - 28, 1, P.greekHi);

  // TRIPLE CLASSICAL PORTALS (`front_01.jpg`: tall Royal Center Portal w/ hood + 2 side doors!)
  // Center Royal Portal
  box(ctx, cx - 10, wallY + 24, 20, 30, P.greekHi, PAL.outStone);
  box(ctx, cx - 12, wallY + 21, 24, 4, P.greekHi, PAL.outStone);
  rect(ctx, cx - 7, wallY + 27, 14, 27, '#22272e');
  // Warm interior backstage glimpse
  rect(ctx, cx - 5, wallY + 34, 10, 20, '#3d332c');
  // Flanking Left & Right Stage Portals
  for (const sx of [wallX + 45, wallX + wallW - 53]) {
    box(ctx, sx, wallY + 36, 9, 18, P.greekHi, PAL.outStone);
    rect(ctx, sx + 2, wallY + 38, 5, 16, '#22272e');
  }

  // --- 2C. RAISED CLASSICAL STONE STAGE PLATFORM (`front_01.jpg`) ---
  const stageY = wallY + wallH;
  const stageH = 18;
  box(ctx, wallX - 2, stageY, wallW + 4, stageH, P.greekLight, PAL.outStone);
  rect(ctx, wallX, stageY + 1, wallW, stageH - 5, P.greekMid);
  // Subtle stage floor deck seams
  for (let sx = wallX + 12; sx < wallX + wallW - 8; sx += 16) {
    rect(ctx, sx, stageY + 1, 1, stageH - 5, P.greekDark);
  }
  // Stage front molding apron & drop shadow
  rect(ctx, wallX - 2, stageY + stageH - 4, wallW + 4, 2, P.greekHi);
  rect(ctx, wallX - 2, stageY + stageH - 2, wallW + 4, 2, P.greekDeep);
  drawEavesShadow(ctx, wallX, stageY + stageH, wallW, 3);

  // --- 2D. SEMI-CIRCULAR CONCRETE TIERED AMPHITHEATRE BOWL & ORCHESTRA (`aerial_01.jpg`, `front_01.jpg`) ---
  const bowlTopY = stageY + stageH + 1;
  const maxRx = 98;
  const maxRy = 104;

  // Outer lush terraced grassy hillside lawn ring (`aerial_01.jpg`!)
  for (let dy = 0; dy <= maxRy; dy++) {
    const ny = dy / maxRy;
    if (ny > 1) break;
    const hw = Math.round(Math.sqrt(1 - ny * ny) * (maxRx + 4));
    const py = bowlTopY + dy;
    if (py > oy + fh + 4) break;
    const band = (dy % 6 === 0) ? PAL.grassShade : (dy % 6 === 1) ? PAL.grassLight : PAL.grassMid;
    rect(ctx, cx - hw, py, hw * 2, 1, band);
    px(ctx, cx - hw - 1, py, PAL.outLeaf);
    px(ctx, cx + hw, py, PAL.outLeaf);
  }

  // Upper Concrete Semi-Circular Amphitheatre Seating Tiers (`front_01.jpg` & `aerial_01.jpg`)
  const concRx = 86;
  const concRy = 89;
  for (let dy = 0; dy <= concRy; dy++) {
    const ny = dy / concRy;
    if (ny > 1) break;
    const hw = Math.round(Math.sqrt(1 - ny * ny) * concRx);
    const py = bowlTopY + dy;
    // Distance in elliptical radius to paint crisp concentric curved seat tiers!
    for (let dx = -hw; dx <= hw; dx++) {
      const r = Math.sqrt((dx / concRx) ** 2 + (dy / concRy) ** 2);
      if (r > 1.0) continue;
      let col;
      if (r > 0.96) {
        col = PAL.outStone; // Outer parapet curb
      } else if (r > 0.62 && r < 0.67) {
        col = P.greekHi; // Mid-bowl pale curved diazoma walkway wall (`front_01.jpg`)!
      } else if (r >= 0.67 && r < 0.69) {
        col = P.greekDeep; // Diazoma shadow lip
      } else if (r < 0.30) {
        // Pale circular classical Orchestra floor + slate center circle (`aerial_01.jpg`)
        col = r < 0.17 ? '#758291' : P.greekHi;
      } else {
        // Concentric stepped concrete seating tiers
        const tier = Math.floor(r * 24);
        col = (tier % 2 === 0) ? P.greekLight : P.greekDark;
        // Subtle seat-number stone highlight ticks on upper bowl (`front_01.jpg`)
        if (r > 0.69 && (tier % 2 === 0) && ((dx + dy * 2) % 7 === 0)) {
          col = P.greekHi;
        }
      }
      px(ctx, cx + dx, py, col);
    }
  }

  // Radial concrete stair aisles radiating outward from orchestra through seating bowl (`front_01.jpg`)
  const stairAngles = [0.24, 0.72, 1.22, 1.57, 1.92, 2.42, 2.90];
  for (const ang of stairAngles) {
    const x1 = cx + Math.cos(ang) * 25;
    const y1 = bowlTopY + Math.sin(ang) * 26;
    const x2 = cx + Math.cos(ang) * (concRx - 3);
    const y2 = bowlTopY + Math.sin(ang) * (concRy - 3);
    drawLine(ctx, x1, y1, x2, y2, P.greekHi);
    drawLine(ctx, x1 + 1, y1, x2 + 1, y2, P.greekDeep);
  }

  // --- 2E. INTEGRATED WEST ENTRANCE WING WALL, STEPS & DARK GRANITE PLAQUE (`b.doorTile`) ---
  const westDoorY = oy + ((b.doorTile?.y ?? (b.ty + 5)) - b.ty) * T + 8;
  // Concrete wing retaining wall bridging seamlessly from west gate into amphitheatre bowl (`side_01.jpg`)
  box(ctx, ox - 2, westDoorY - 16, 30, 32, P.greekMid, PAL.outStone);
  rect(ctx, ox - 1, westDoorY - 15, 28, 3, P.greekHi);
  drawStairs(ctx, ox - 2, westDoorY - 8, 18, 5, {
    orientation: 'vertical', stepDepth: 3, treadHi: P.greekHi, treadLight: P.greekLight, riser: P.greekDark,
  });
  // Steel entry handrail & dark granite "THE GREEK THEATRE" plaque (`detail_01.jpg`!)
  rect(ctx, ox - 1, westDoorY + 1, 14, 1, P.pressSteel);
  drawSignboard(ctx, nctx, ox - 3, westDoorY - 24, 28, 9, 'GREEK', '#2f3338', P.greekHi, PAL.outStone, true);

  // --- 2F. DREAMY CONCERT NIGHT ILLUMINATION (`front_02.jpg` — Feathered Violet/Blue/Gold Stage Wash!) ---
  nctx.save();
  nctx.globalAlpha = 0.36;
  rect(nctx, wallX + 12, wallY + 10, wallW - 24, wallH - 10, P.concertPink);
  nctx.restore();
  drawSoftGlow(nctx, cx - 34, stageY + 4, 48, 22, P.concertPink, 0.56);
  drawSoftGlow(nctx, cx + 34, stageY + 4, 48, 22, P.concertBlue, 0.56);
  // Golden stage floor spotlights & glowing Royal Portal
  drawSoftGlow(nctx, cx, wallY + 42, 20, 16, PAL.winNightHi, 0.78);
  drawSoftGlow(nctx, cx - 44, stageY + 6, 18, 9, PAL.winNightMid, 0.65);
  drawSoftGlow(nctx, cx + 44, stageY + 6, 18, 9, PAL.winNightMid, 0.65);
  // Soft warm concert spill over orchestra & seating bowl (`front_02.jpg`)
  drawSoftGlow(nctx, cx, bowlTopY + 34, 54, 30, '#ffb95e', 0.40);
  drawSoftGlow(nctx, ox + 5, westDoorY, 12, 11, PAL.winNightHi, 0.68);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 3. HAAS SCHOOL OF BUSINESS (`haas_business`)
 *    Footprint: (120, 48, 10, 8) -> 160x128 px | doorTile: (124, 56) South Center-Left
 * ========================================================================== */

function bakeHaasBusiness(b) {
  const g = makeBuildingCanvases(b, 44, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  // Align grand central arch & split stairs cleanly to `b.doorTile`
  const doorOffX = ((b.doorTile?.x ?? (b.tx + 5)) - b.tx) * T + 8;
  const archCx = ox + Math.max(54, Math.min(fw - 54, doorOffX));

  drawGroundShadow(ctx, ox - 5, oy + fh - 14, fw + 10, 18, 0.28);

  const haasRoofColors = {
    hi: P.haasRoofHi, light: P.haasRoofHi, mid: P.haasRoofMid, dark: P.haasRoofDark, outline: PAL.outStone,
  };

  // --- 3A. RECESSED BACK COURTYARD WALL & CHEIT HALL UPPER STORY (Visible behind bridge!) ---
  const courtY = oy - 6;
  box(ctx, ox + 36, courtY + 12, fw - 72, fh - 26, '#433e38', PAL.outStone);
  // Deep shaded central portal chamber & distant sunlit Haas Courtyard (`front_01.jpg`, `courtyard_01.jpg`)
  rect(ctx, ox + 44, oy + 26, fw - 88, 56, '#36332f');
  rect(ctx, archCx - 16, oy + 40, 32, 30, P.haasCourt);

  // --- 3B. CENTRAL SKYWAY BRIDGE ROOF + CORBELLED BAY WINDOW (`front_01.jpg`) ---
  const bridgeX = ox + 42;
  const bridgeW = 72;
  const bridgeY = oy - 6;
  // Light silver-grey horizontal shingle roof across the bridge
  drawCustomHipRoof(ctx, bridgeX - 2, bridgeY - 14, bridgeW + 4, 16, haasRoofColors, 3);
  // Bridge warm limestone/cream facade
  box(ctx, bridgeX, bridgeY + 2, bridgeW, 38, P.haasCreamMid, PAL.outStone);
  rect(ctx, bridgeX + 1, bridgeY + 3, bridgeW - 2, 16, P.haasTaupeMid);

  // Three wide Haas teal-mullioned multi-pane bridge windows (`front_01.jpg`)
  drawCustomWindow(ctx, nctx, bridgeX + 4, bridgeY + 5, 19, 13, {
    frame: P.haasTealDark, mullionColor: P.haasTealHi, sill: P.haasCreamHi, cols: 4, rows: 3,
  });
  drawCustomWindow(ctx, nctx, bridgeX + bridgeW - 23, bridgeY + 5, 19, 13, {
    frame: P.haasTealDark, mullionColor: P.haasTealHi, sill: P.haasCreamHi, cols: 4, rows: 3,
  });
  // Center projecting corbelled bay window directly over the arch keystone (`front_01.jpg`!)
  box(ctx, archCx - 12, bridgeY + 4, 24, 16, P.haasCreamHi, PAL.outStone);
  drawCustomWindow(ctx, nctx, archCx - 10, bridgeY + 6, 20, 11, {
    frame: P.haasTealDark, mullionColor: P.haasTealHi, sill: P.haasCreamDark, cols: 5, rows: 2,
  });
  // Carved limestone corbel brackets beneath bay window
  rect(ctx, archCx - 9, bridgeY + 20, 5, 4, P.haasCreamDark);
  rect(ctx, archCx + 4, bridgeY + 20, 5, 4, P.haasCreamDark);

  // --- 3C. LEFT & RIGHT PROJECTING CHEIT / CHOU WINGS (`front_01.jpg` & `front_02.jpg`) ---
  const wings = [
    { x: ox, w: 46, seed: 301 },
    { x: ox + fw - 48, w: 48, seed: 309 },
  ];
  for (const wng of wings) {
    // Stepped silver-grey hipped shingle roof overhanging each wing (`front_01.jpg`)
    drawCustomHipRoof(ctx, wng.x - 3, oy - 26, wng.w + 6, 22, haasRoofColors, 9);

    // UPPER ATTIC FRIEZE: Pale warm cream/buff vertical board-and-batten (`front_01.jpg`!)
    box(ctx, wng.x, oy - 4, wng.w, 22, P.haasCreamMid, PAL.outStone);
    for (let bx = wng.x + 2; bx < wng.x + wng.w - 2; bx += 3) {
      rect(ctx, bx, oy - 3, 1, 20, P.haasCreamDark);
    }
    rect(ctx, wng.x + 1, oy - 3, wng.w - 2, 2, P.haasCreamHi);
    drawEavesShadow(ctx, wng.x + 1, oy - 3, wng.w - 2, 3);

    // Paired upper story Haas teal-mullioned windows inside dark slate frames (`front_01.jpg`)
    drawCustomWindow(ctx, nctx, wng.x + 6, oy + 1, 14, 14, {
      frame: P.haasSlate, mullionColor: P.haasTealHi, sill: P.haasCreamHi, cols: 2, rows: 3,
    });
    drawCustomWindow(ctx, nctx, wng.x + wng.w - 20, oy + 1, 14, 14, {
      frame: P.haasSlate, mullionColor: P.haasTealHi, sill: P.haasCreamHi, cols: 2, rows: 3,
    });

    // MIDDLE STORIES: Warm taupe/brownish-grey board-formed horizontal clapboard concrete (`front_01.jpg`, `side_02.jpg`)
    box(ctx, wng.x, oy + 18, wng.w, 66, P.haasTaupeMid, PAL.outStone);
    drawBoardWall(ctx, wng.x + 1, oy + 19, wng.w - 2, 64, P.haasTaupeHi, P.haasTaupeMid, P.haasTaupeDark, 3, wng.seed);

    // Slate-grey horizontal pergola trellis beams w/ climbing greenery (`front_02.jpg`!)
    rect(ctx, wng.x - 1, oy + 46, wng.w + 2, 3, P.haasSlate);
    for (let px0 = wng.x + 3; px0 < wng.x + wng.w - 3; px0 += 6) {
      rect(ctx, px0, oy + 44, 2, 6, P.haasSlate);
    }
    drawIvyCluster(ctx, wng.x + 4, oy + 43, wng.w - 8, 8, wng.seed + 11, false);

    // Tall 2nd-story & ground-level Haas teal-trimmed windows
    drawCustomWindow(ctx, nctx, wng.x + 7, oy + 24, 14, 18, {
      frame: P.haasSlate, mullionColor: P.haasTealHi, sill: P.haasCreamHi, cols: 2, rows: 3,
    });
    drawCustomWindow(ctx, nctx, wng.x + wng.w - 21, oy + 24, 14, 18, {
      frame: P.haasSlate, mullionColor: P.haasTealHi, sill: P.haasCreamHi, cols: 2, rows: 3,
    });

    // PALE LIMESTONE GROUND PLINTH (`front_01.jpg`)
    box(ctx, wng.x, oy + 84, wng.w, fh - 86, P.haasCreamMid, PAL.outStone);
    drawGraniteWall(ctx, wng.x + 1, oy + 85, wng.w - 2, fh - 88, wng.seed + 5);
    drawCustomWindow(ctx, nctx, wng.x + 8, oy + 92, 13, 18, {
      frame: P.haasTealDark, mullionColor: P.haasTealHi, sill: P.haasCreamHi, cols: 2, rows: 3,
    });
    drawCustomWindow(ctx, nctx, wng.x + wng.w - 21, oy + 92, 13, 18, {
      frame: P.haasTealDark, mullionColor: P.haasTealHi, sill: P.haasCreamHi, cols: 2, rows: 3,
    });
  }

  // --- 3D. ICONIC GIANT SEMICIRCULAR LIMESTONE COURTYARD ARCHWAY (`front_01.jpg`, `courtyard_01.jpg`) ---
  const archTopY = oy + 24;
  const archRx = 24;
  // Thick molded cream-limestone outer arch ring & pillars descending right to the grand staircase!
  for (let dy = -archRx - 5; dy <= 34; dy++) {
    for (let dx = -archRx - 5; dx <= archRx + 5; dx++) {
      const ay = archTopY + archRx + dy;
      if (dy <= 0) {
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= archRx + 5.2 && d >= archRx - 1) {
          const col = d > archRx + 4.3 ? PAL.outStone
            : d > archRx + 2.5 ? P.haasCreamHi
            : d > archRx + 0.5 ? P.haasCreamMid
            : P.haasCreamDark;
          px(ctx, archCx + dx, ay, col);
        }
      } else if (Math.abs(dx) >= archRx - 1 && Math.abs(dx) <= archRx + 5) {
        px(ctx, archCx + dx, ay, Math.abs(dx) >= archRx + 4 ? PAL.outStone : P.haasCreamMid);
      }
    }
  }
  // Subtle shadowy arch interior depth framing sunlit inner courtyard arches (`front_01.jpg`)
  for (let dy = -archRx + 1; dy <= 0; dy++) {
    const hw = Math.floor(Math.sqrt(Math.max(0, (archRx - 1) ** 2 - dy * dy)));
    rect(ctx, archCx - hw, archTopY + archRx + dy, hw * 2 + 1, 1, dy < -12 ? '#2a2e33' : '#433d37');
  }
  // Inner distant Haas courtyard colonnade facade + glass doors glimpsed right inside the big archway!
  rect(ctx, archCx - 16, archTopY + archRx - 3, 32, 34, P.haasCreamMid);
  drawCustomWindow(ctx, nctx, archCx - 13, archTopY + archRx + 1, 26, 22, {
    frame: P.haasCreamHi, mullionColor: P.haasTealHi, sill: P.haasCreamDark, cols: 4, rows: 3, warmColor: PAL.winNightHi,
  });
  // Two delicate courtyard saplings flanking inner archway opening (`front_01.jpg`)
  drawIvyCluster(ctx, archCx - 22, archTopY + archRx + 8, 9, 16, 321, false);
  drawIvyCluster(ctx, archCx + 14, archTopY + archRx + 8, 9, 16, 322, false);

  // --- 3E. GRAND SPLIT ENTRY STAIRCASE RISING STRAIGHT INTO THE ARCH (`doorTile: (124, 56)`, `front_01.jpg`!) ---
  const stairY = oy + fh - 52;
  const stairW = 54;
  const stairX = archCx - (stairW >> 1);
  // Broad split stone flights sweeping continuously from sidewalk all the way up into the arch!
  drawStairs(ctx, stairX, stairY, 24, 17, {
    stepDepth: 3, treadHi: '#a69682', treadLight: '#8e7f6d', riser: '#5c5145', outline: PAL.outStone,
  });
  drawStairs(ctx, archCx + 3, stairY, 24, 17, {
    stepDepth: 3, treadHi: '#a69682', treadLight: '#8e7f6d', riser: '#5c5145', outline: PAL.outStone,
  });
  // Stepped pale limestone outer cheek walls + signature CENTER DIVIDER WALL (`front_01.jpg`)
  box(ctx, stairX - 5, stairY - 2, 5, 53, P.haasCreamHi, PAL.outStone);
  box(ctx, archCx - 2, stairY + 2, 5, 49, P.haasCreamHi, PAL.outStone);
  box(ctx, stairX + stairW, stairY - 2, 5, 53, P.haasCreamHi, PAL.outStone);
  // Subtle sunlit top rail highlight along stair cheek walls
  rect(ctx, stairX - 4, stairY - 1, 2, 50, '#ffffff');
  rect(ctx, archCx - 1, stairY + 3, 2, 46, '#ffffff');

  // Crisp "HAAS" architectural sign & lush landscaping along base wings
  drawSignboard(ctx, nctx, archCx - 16, bridgeY + 22, 32, 8, 'HAAS', P.haasSlate, PAL.calGoldHi, PAL.outStone, true);
  drawIvyCluster(ctx, ox + 4, oy + fh - 12, 34, 12, 333, true);
  drawIvyCluster(ctx, ox + fw - 40, oy + fh - 12, 36, 12, 344, true);

  // Soft feathered night courtyard arch & stair lighting
  drawSoftGlow(nctx, archCx, oy + fh - 56, 22, 16, PAL.winNightHi, 0.72);
  drawSoftGlow(nctx, archCx, oy + fh - 16, 20, 12, PAL.winNightMid, 0.50);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 4. HEARST MEMORIAL MINING BUILDING (`hearst_mining`)
 *    Footprint: (101, 26, 11, 6) -> 176x96 px | doorTile: (106, 32) South Center
 * ========================================================================== */

function bakeHearstMining(b) {
  const g = makeBuildingCanvases(b, 48, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1); // ox + 88 == exact doorTile (106, 32)!

  drawGroundShadow(ctx, ox - 4, oy + fh - 12, fw + 8, 16, 0.28);

  const hmmRoofColors = {
    hi: P.hmmTileHi, light: P.hmmTileHi, mid: P.hmmTileMid, dark: P.hmmTileDark, outline: PAL.outBrick,
  };

  // --- 4A. FLANKING LOWER GRANITE SIDE WINGS (`front_01.jpg`, `aerial_oblique_01.jpg`) ---
  const wingW = 39;
  const wingY = oy + 6;
  const wingH = fh - 10;
  const wingXs = [ox, ox + fw - wingW];

  for (let wi = 0; wi < 2; wi++) {
    const wx = wingXs[wi];
    // Side wing terracotta tile roof
    drawCustomHipRoof(ctx, wx - 2, wingY - 18, wingW + 4, 18, hmmRoofColors, 2);
    // Stepped pale granite gable end parapet wall capping outer edge (`front_01.jpg`!)
    const gx = wi === 0 ? wx - 3 : wx + wingW - 3;
    box(ctx, gx, wingY - 22, 6, 24, P.hmmHi, PAL.outStone);
    box(ctx, gx + 1, wingY - 26, 4, 5, P.hmmLight, PAL.outStone);

    // Pale cool Sierra granite ashlar wall
    box(ctx, wx, wingY, wingW, wingH, P.hmmLight, PAL.outStone);
    drawGraniteWall(ctx, wx + 1, wingY + 1, wingW - 2, wingH - 2, 410 + wi * 13);
    // Deep dark shadow & ornate dark timber eaves brackets (`front_01.jpg`)
    drawEavesShadow(ctx, wx + 1, wingY + 1, wingW - 2, 4);
    for (let bx = wx + 5; bx < wx + wingW - 4; bx += 10) {
      rect(ctx, bx, wingY, 3, 5, P.hmmBracket);
      px(ctx, bx + 1, wingY + 5, P.hmmDark);
    }

    // 2 columns x 2 rows dark-framed rectangular Beaux-Arts windows per side wing (`front_01.jpg`)
    for (let col = 0; col < 2; col++) {
      const winX = wx + 6 + col * 17;
      // Upper floor window
      drawCustomWindow(ctx, nctx, winX, wingY + 11, 10, 14, {
        frame: '#2b2521', mullionColor: '#2b2521', sill: P.hmmDark, cols: 2, rows: 2,
      });
      // Lower taller window w/ carved granite lintel relief plaque (`front_01.jpg`)
      rect(ctx, winX - 1, wingY + 34, 12, 3, P.hmmMid);
      drawCustomWindow(ctx, nctx, winX, wingY + 38, 10, 22, {
        frame: '#2b2521', mullionColor: '#2b2521', sill: P.hmmDark, cols: 2, rows: 3,
      });
    }
    // Lower molded stone water-table base
    rect(ctx, wx, oy + fh - 10, wingW, 6, P.hmmMid);
    rect(ctx, wx, oy + fh - 11, wingW, 1, P.hmmHi);
  }

  // --- 4B. TOWERING CENTRAL PROJECTING GRANITE PAVILION (`front_01.jpg`, `aerial_oblique_01.jpg`) ---
  const pavW = 104;
  const pavX = cx - (pavW >> 1);
  const pavTopY = oy - 6;
  const pavH = fh + 2;

  // Main central terracotta roof
  drawCustomHipRoof(ctx, pavX - 3, pavTopY - 26, pavW + 6, 26, hmmRoofColors, 1);

  // ICONIC 3-BAY PATINA-GREEN GLASS SKYLIGHT MONITOR IN UPPER ROOF (`aerial_oblique_01.jpg`!)
  const skyW = 78;
  const skyX = cx - (skyW >> 1);
  const skyY = pavTopY - 23;
  box(ctx, skyX, skyY, skyW, 11, P.hmmSkylightMid, PAL.outBronze);
  rect(ctx, skyX + 1, skyY + 1, skyW - 2, 2, P.hmmSkylightHi);
  // Glass mullion ribs & 3 copper bay dividers
  for (let rx = skyX + 4; rx < skyX + skyW - 2; rx += 4) {
    rect(ctx, rx, skyY + 1, 1, 9, P.hmmSkylightDark);
  }
  rect(ctx, skyX + 26, skyY, 2, 11, PAL.patinaLight);
  rect(ctx, skyX + 52, skyY, 2, 11, PAL.patinaLight);
  // Warm golden Guastavino dome glow shining up through rooftop skylight at night (`front_02.jpg`)!
  nctx.save();
  nctx.globalAlpha = 0.72;
  rect(nctx, skyX + 2, skyY + 2, skyW - 4, 7, PAL.winNightHi);
  nctx.restore();

  // ICONIC STEPPED PALE-GRANITE PARAPET END GABLES CAPPING BOTH ENDS OF CENTRAL ROOF (`front_01.jpg`!)
  for (let gi = 0; gi < 2; gi++) {
    const gx = gi === 0 ? pavX - 5 : pavX + pavW - 3;
    box(ctx, gx, pavTopY - 28, 8, 28, P.hmmHi, PAL.outStone);
    box(ctx, gx + 1, pavTopY - 34, 6, 7, P.hmmHi, PAL.outStone);
    // Classical tapered gable finial step (`front_01.jpg`)
    rect(ctx, gx + 2, pavTopY - 36, 4, 2, P.hmmHi);
    rect(ctx, gx + 2, pavTopY - 33, 2, 30, '#ffffff');
    rect(ctx, gx + 6, pavTopY - 27, 1, 25, P.hmmDark);
  }

  // Central Pavilion Granitic Wall Body
  box(ctx, pavX, pavTopY, pavW, pavH, P.hmmLight, PAL.outStone);
  drawGraniteWall(ctx, pavX + 1, pavTopY + 1, pavW - 2, pavH - 2, 425);

  // DEEP OVERHANGING EAVES + ORNATE CARVED DARK TIMBER BRACKETS (`front_01.jpg`!)
  rect(ctx, pavX - 4, pavTopY - 2, pavW + 8, 4, P.hmmTileDark);
  rect(ctx, pavX - 3, pavTopY - 1, pavW + 6, 1, P.hmmTileHi);
  drawEavesShadow(ctx, pavX + 1, pavTopY + 2, pavW - 2, 6);
  // 4 pairs of heavy carved dark wooden brackets framing the attic frieze
  const bracketXs = [pavX + 5, pavX + 34, pavX + 64, pavX + pavW - 11];
  for (const bx of bracketXs) {
    box(ctx, bx, pavTopY + 2, 6, 11, P.hmmBracket, PAL.outDark);
    rect(ctx, bx + 1, pavTopY + 3, 2, 8, P.hmmBracketHi);
    // Stone corbel console beneath each timber bracket (`front_01.jpg`)
    box(ctx, bx + 1, pavTopY + 13, 4, 5, P.hmmHi, P.hmmDark);
  }

  // Attic Frieze: 3 small dark square attic clerestory windows centered above the 3 big arches
  const archXs = [cx - 28, cx, cx + 28];
  for (const ax of archXs) {
    drawCustomWindow(ctx, nctx, ax - 4, pavTopY + 5, 8, 7, {
      frame: P.hmmDark, mullionColor: '#292420', sill: P.hmmHi, cols: 1, rows: 1,
    });
  }
  // Horizontal frieze cornice band directly above the triple arches
  rect(ctx, pavX + 2, pavTopY + 15, pavW - 4, 2, P.hmmHi);
  rect(ctx, pavX + 2, pavTopY + 17, pavW - 4, 1, P.hmmDark);

  // TWO CARVED CIRCULAR STONE MEDALLIONS ON OUTER PIERS (`front_01.jpg`!)
  for (const mx of [pavX + 8, pavX + pavW - 8]) {
    pixelEllipse(ctx, mx, pavTopY + 32, 5.2, 5.2, P.hmmDark);
    pixelEllipse(ctx, mx, pavTopY + 32, 4.0, 4.0, P.hmmHi);
    pixelEllipse(ctx, mx, pavTopY + 32, 2.2, 2.2, P.hmmMid);
  }

  // --- 4C. MONUMENTAL TRIPLE DEEPLY-RECESSED ARCHED PORTICO (`front_01.jpg`!) ---
  const archTopY = pavTopY + 24;
  for (let ai = 0; ai < 3; ai++) {
    const ax = archXs[ai];
    const rx = 11;
    // Deep recessed granite arch w/ molded stone surround
    drawStoneArch(ctx, nctx, ax, archTopY, rx, 44, {
      bg: '#23201d',
      voussoir: P.hmmHi,
      voussoirDark: P.hmmDark,
      litNight: true,
      nightColor: PAL.winNightMid,
      nightAlpha: 0.78,
    });
    // Radial fanlight spokes in upper lunette (`front_01.jpg`)
    const lunCy = archTopY + rx;
    for (let sp = -3; sp <= 3; sp++) {
      const ang = -Math.PI * 0.5 + sp * 0.42;
      drawLine(ctx, ax, lunCy, ax + Math.cos(ang) * (rx - 1), lunCy + Math.sin(ang) * (rx - 1), '#4a433d');
    }
    pixelEllipse(ctx, ax, lunCy, 4, 4, '#36302b');

    // INNER WHITE DORIC COLUMNED PORTAL FRAME INSIDE EACH ARCH (`front_01.jpg`!)
    const innerY = lunCy + 2;
    const innerH = 40;
    // Flat projecting stone entablature lintel inside arch
    box(ctx, ax - 10, innerY, 20, 4, P.hmmHi, PAL.outStone);
    rect(ctx, ax - 9, innerY + 1, 18, 1, '#ffffff');
    // Pair of crisp white Doric columns flanking opening
    drawColumn(ctx, ax - 8, innerY + 4, 3, innerH - 4, {
      hi: '#ffffff', light: P.hmmHi, mid: P.hmmMid, dark: P.hmmDark, outline: PAL.outStone, order: 'doric',
    });
    drawColumn(ctx, ax + 5, innerY + 4, 3, innerH - 4, {
      hi: '#ffffff', light: P.hmmHi, mid: P.hmmMid, dark: P.hmmDark, outline: PAL.outStone, order: 'doric',
    });

    if (ai === 1) {
      // CENTER ARCH: Ornate warm bronze-brown panelled double doors (`front_01.jpg`) aligned to doorTile!
      box(ctx, ax - 4, innerY + 6, 9, innerH - 6, PAL.woodMid, PAL.outWood);
      rect(ctx, ax, innerY + 7, 1, innerH - 8, PAL.outWood);
      // Coffered door medallions
      for (let py = innerY + 10; py < innerY + innerH - 6; py += 7) {
        rect(ctx, ax - 3, py, 2, 4, PAL.bronzeHi);
        rect(ctx, ax + 2, py, 2, 4, PAL.bronzeHi);
      }
      drawSoftGlow(nctx, ax, innerY + 24, 12, 16, PAL.winNightHi, 0.80);
    } else {
      // LEFT & RIGHT ARCHES: Tall recessed dark bronze-mullioned glazing
      rect(ctx, ax - 4, innerY + 6, 9, innerH - 7, PAL.winDayDark);
      rect(ctx, ax, innerY + 6, 1, innerH - 7, '#2e2722');
      rect(ctx, ax - 4, innerY + 18, 9, 1, '#2e2722');
      px(ctx, ax - 2, innerY + 11, PAL.winDayHi);
      nctx.save();
      nctx.globalAlpha = 0.82;
      rect(nctx, ax - 3, innerY + 7, 7, innerH - 9, PAL.winNightMid);
      nctx.restore();
    }
  }

  // --- 4D. GRAND WHITE GRANITE ENTRY STAIRS + BRICK LANDING APRON (`front_01.jpg`!) ---
  const stepY = oy + fh - 17;
  drawStairs(ctx, cx - 18, stepY, 36, 5, {
    stepDepth: 3, treadHi: '#ffffff', treadLight: P.hmmHi, riser: P.hmmDark, cheekWalls: true,
  });
  // Warm red-brick Mining Circle plaza apron right at the foot of the granite stairs!
  rect(ctx, cx - 26, oy + fh - 2, 52, 5, PAL.plazaBrickMid);
  rect(ctx, cx - 26, oy + fh - 2, 52, 1, PAL.plazaBrickHi);
  rect(ctx, cx - 26, oy + fh + 2, 52, 1, PAL.plazaBrickDark);

  // Subtle soft exterior lantern glow at base of stairs
  drawSoftGlow(nctx, cx, stepY + 8, 22, 10, PAL.winNightHi, 0.50);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 5. C.V. STARR EAST ASIAN LIBRARY (`cv_starr`)
 *    Footprint: (72, 22, 10, 6) -> 160x96 px | doorTile: (77, 28) South Center-Right
 * ========================================================================== */

function bakeCvStarr(b) {
  const g = makeBuildingCanvases(b, 42, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = ox + ((b.doorTile?.x ?? (b.tx + 5)) - b.tx) * T + 8;

  drawGroundShadow(ctx, ox - 5, oy + fh - 12, fw + 10, 16, 0.28);

  // --- 5A. BROAD WARM RUST-TERRACOTTA FLAT-TILE HIPPED ROOF + RIDGE SKYLIGHT (`front_02.jpg`, `detail_01.jpg`) ---
  const roofY = oy - 26;
  const roofH = 26;
  const starrRoofColors = {
    hi: P.starrRoofHi, light: P.starrRoofHi, mid: P.starrRoofMid, dark: P.starrRoofDark, outline: P.starrRoofTrim,
  };
  drawCustomHipRoof(ctx, ox - 4, roofY, fw + 8, roofH, starrRoofColors, 16);

  // Long pale glass skylight spine running right along the hipped ridge (`aerial_01.jpg`!)
  const skW = fw - 56;
  const skX = ox + 28;
  box(ctx, skX, roofY + 2, skW, 5, PAL.winDayHi, P.starrRoofTrim);
  for (let rx = skX + 5; rx < skX + skW - 2; rx += 6) {
    rect(ctx, rx, roofY + 3, 1, 3, P.starrRoofTrim);
  }
  nctx.save();
  nctx.globalAlpha = 0.65;
  rect(nctx, skX + 2, roofY + 3, skW - 4, 3, PAL.winNightHi);
  nctx.restore();

  // Crisp dark charcoal-bronze overhanging fascia lip beneath eaves (`front_02.jpg`)
  rect(ctx, ox - 5, roofY + roofH, fw + 10, 2, P.starrRoofTrim);

  // --- 5B. PALE SILVER-WHITE LARGE-PANEL GRANITE CLADDING (`front_02.jpg`, `detail_01.jpg`, `side_01.jpg`) ---
  const wallY = oy + 2;
  const upperH = 54;
  box(ctx, ox, wallY, fw, upperH, P.starrWhiteMid, PAL.outStone);
  // Crisp architectural stone panel grid seams
  rect(ctx, ox + 1, wallY + 1, fw - 2, upperH - 2, P.starrWhiteHi);
  for (let py = wallY + 13; py < wallY + upperH - 2; py += 13) {
    rect(ctx, ox + 1, py, fw - 2, 1, P.starrWhiteDark);
  }
  for (let px0 = ox + 12; px0 < ox + fw - 4; px0 += 12) {
    rect(ctx, px0, wallY + 1, 1, upperH - 2, P.starrWhiteSeam);
  }
  drawEavesShadow(ctx, ox + 1, wallY + 1, fw - 2, 3);

  // Narrow vertical recessed shadow slots on Left & Right white granite flanks (`front_02.jpg`, `detail_01.jpg`)
  rect(ctx, ox + 6, wallY + 18, 2, 30, P.starrWhiteSeam);
  rect(ctx, ox + 14, wallY + 22, 2, 26, P.starrWhiteSeam);
  // Signature tall dark vertical window slit on right white granite flank (`front_02.jpg`!)
  box(ctx, ox + fw - 20, wallY + 11, 6, 36, '#232830', P.starrRoofTrim);
  rect(ctx, ox + fw - 19, wallY + 12, 2, 34, PAL.winDayDark);
  rect(nctx, ox + fw - 19, wallY + 13, 4, 32, PAL.winNightMid);
  // Subtle bronze decorative rail on right corner (`side_01.jpg`)
  rect(ctx, ox + fw - 8, wallY + 12, 2, 22, P.starrBronzeDark);

  // --- 5C. SIGNATURE TWO-TIER BRONZE "BOOKSTACK + CRACKED-ICE" LATTICE SUNSCREEN (`front_01.jpg`, `front_02.jpg`) ---
  // The world-famous centerpiece spanning across the Memorial Glade facade!
  const scrX = ox + 22;
  const scrY = wallY + 4;
  const scrW = Math.max(104, fw - 56);
  const scrH = 47;
  const splitY = scrY + 25; // Top half: vertical bookstack grid; Bottom half: cracked-ice angular filigree!

  // Deep bronze-tinted glass backing behind the lattice screen
  box(ctx, scrX, scrY, scrW, scrH, P.starrBronzeDeep, P.starrRoofTrim);
  rect(ctx, scrX + 1, scrY + 1, scrW - 2, scrH - 2, '#2d3740');

  // Night amber study light glowing THROUGH the intricate bronze screen!
  nctx.save();
  nctx.globalAlpha = 0.88;
  rect(nctx, scrX + 2, scrY + 2, scrW - 4, scrH - 4, PAL.winNightMid);
  rect(nctx, scrX + 4, scrY + 8, scrW - 8, scrH - 14, PAL.winNightHi);
  nctx.restore();

  // UPPER HALF: Fine vertical rectilinear bronze bookstack lattice (`front_01.jpg` top half!)
  for (let bx = scrX + 2; bx < scrX + scrW - 2; bx += 3) {
    const shade = (bx % 9 === 0) ? P.starrBronzeHi : P.starrBronzeMid;
    rect(ctx, bx, scrY + 1, 1, splitY - scrY, shade);
    rect(nctx, bx, scrY + 1, 1, splitY - scrY, P.starrBronzeDeep); // Silhouette over night glow!
  }
  // Staggered horizontal short bronze cross-bars (like stacked East Asian books!)
  for (let by = scrY + 3; by < splitY; by += 4) {
    for (let bx = scrX + 2; bx < scrX + scrW - 5; bx += 6) {
      if (hash2D(bx, by, 505) < 0.65) {
        rect(ctx, bx, by, 4, 1, P.starrBronzeHi);
      }
    }
  }
  // Horizontal mid-transom bronze divider bar
  rect(ctx, scrX, splitY, scrW, 2, P.starrBronzeHi);
  rect(nctx, scrX, splitY, scrW, 2, P.starrBronzeDeep);

  // LOWER HALF: Iconic Chinese "Cracked-Ice" (Bingwen) organic angular lattice (`front_01.jpg` bottom half!)
  const iceCells = Math.max(12, Math.floor((scrW - 4) / 8));
  for (let cell = 0; cell < iceCells; cell++) {
    const cx0 = scrX + 2 + cell * 8;
    const cy0 = splitY + 2;
    const hBot = scrY + scrH - 2 - cy0;
    const j1 = Math.floor(hash2D(cell, 1, 555) * 4) - 1;
    const j2 = Math.floor(hash2D(cell, 2, 555) * 5) - 2;
    const midY = cy0 + Math.floor(hBot * 0.5) + j2;
    // Asymmetric intersecting cracked-ice bronze branches (no mechanical repeating X's!)
    drawLine(ctx, cx0 + Math.max(0, j1), cy0, cx0 + 4 + j2, midY, P.starrBronzeHi);
    drawLine(ctx, cx0 + 4 + j2, midY, cx0 + 7, cy0 + hBot, P.starrBronzeMid);
    drawLine(ctx, cx0 + 7, cy0 + 1 + Math.abs(j1), cx0 + 3, midY + 1, P.starrBronzeHi);
    drawLine(ctx, cx0 + 3, midY + 1, cx0 + 1, cy0 + hBot, P.starrBronzeMid);
    drawLine(ctx, cx0, midY - 2, cx0 + 8, midY + 3, P.starrBronzeHi);
    // Crisp dark filigree silhouette over glowing night reading room!
    drawLine(nctx, cx0 + Math.max(0, j1), cy0, cx0 + 4 + j2, midY, P.starrBronzeDeep);
    drawLine(nctx, cx0 + 4 + j2, midY, cx0 + 7, cy0 + hBot, P.starrBronzeDeep);
    drawLine(nctx, cx0 + 7, cy0 + 1 + Math.abs(j1), cx0 + 3, midY + 1, P.starrBronzeDeep);
    drawLine(nctx, cx0 + 3, midY + 1, cx0 + 1, cy0 + hBot, P.starrBronzeDeep);
  }
  // Major vertical bronze structural mullions every 16px across full screen
  for (let mx = scrX + 16; mx < scrX + scrW - 4; mx += 16) {
    rect(ctx, mx, scrY + 1, 1, scrH - 2, P.starrBronzeHi);
  }

  // --- 5D. CONCRETE RETAINING PLINTH, ROW OF UPRIGHT JUNIPERS & ENTRANCE TERRACE (`front_02.jpg`, `side_01.jpg`) ---
  const plinthY = wallY + upperH;
  const plinthH = fh - upperH - 4;
  box(ctx, ox, plinthY, fw, plinthH, PAL.concLight, PAL.outStone);
  drawConcreteWall(ctx, ox + 1, plinthY + 1, fw - 2, plinthH - 2, {
    hi: PAL.concHi, light: PAL.concLight, mid: PAL.concMid, dark: PAL.concDark, panelH: 9, panelW: 16, seed: 519,
  });

  // Dark charcoal granite accent wall on right half (`front_02.jpg`, `side_01.jpg`)
  box(ctx, doorCx + 16, plinthY + 4, fw - (doorCx - ox) - 18, plinthH - 8, P.starrSlate, PAL.outSlate);

  // Iconic row of slender pointed green junipers/cypresses perched along concrete terrace (`front_01.jpg`, `front_02.jpg`)
  const juniperXs = [ox + 26, ox + 36, ox + 46, ox + 56, ox + 66];
  for (const jx of juniperXs) {
    drawCypressTree(ctx, jx, plinthY + 15, 16);
  }
  // Stepped low retaining terrace wall right in front of the junipers (`front_01.jpg`)
  box(ctx, ox + 16, plinthY + 15, 56, 14, PAL.concHi, PAL.outStone);
  rect(ctx, ox + 17, plinthY + 16, 54, 2, '#ffffff');
  drawIvyCluster(ctx, ox + 18, plinthY + 25, 52, 8, 530, false);

  // --- 5E. SLEEK CANTILEVERED GLASS ENTRY CANOPY & BROAD TERRACE STAIRS AT `doorTile: (77, 28)` (`side_01.jpg`) ---
  // Centered cleanly at `doorCx = ox + 88`!
  const entW = 30;
  const entX = doorCx - (entW >> 1);
  // Dark charcoal granite surround & tall glass entrance doors
  box(ctx, entX, plinthY + 1, entW, 24, P.starrSlate, PAL.outSlate);
  drawDoor(ctx, nctx, doorCx - 9, plinthY + 5, 18, 19, {
    frame: P.starrBronzeDark, panel: PAL.winDayDark, glass: true, doubleDoor: true, steps: false,
  });
  // Signature floating pale blue-green cantilevered glass entrance canopy (`side_01.jpg`!)
  rect(ctx, entX - 4, plinthY + 1, entW + 8, 3, PAL.patinaHi);
  rect(ctx, entX - 4, plinthY + 4, entW + 8, 1, P.starrRoofTrim);
  drawEavesShadow(ctx, entX - 2, plinthY + 5, entW + 4, 2);
  // Broad granite terrace stairs descending directly onto tile (77, 28)
  drawStairs(ctx, entX - 2, plinthY + 24, entW + 4, 4, {
    stepDepth: 3, treadHi: P.starrWhiteHi, treadLight: PAL.concLight, riser: PAL.concDark, cheekWalls: true,
  });
  // Crisp subtle "C.V. STARR" dark plaque
  drawSignboard(ctx, nctx, entX + 36, plinthY + 7, 30, 8, 'STARR', P.starrSlate, P.starrWhiteHi, PAL.outSlate, true);

  // Soft feathered night entry canopy glow
  drawSoftGlow(nctx, doorCx, plinthY + 16, 18, 11, PAL.winNightHi, 0.70);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 6. VALLEY LIFE SCIENCES BUILDING (`vlsb`)
 *    Footprint: (41, 32, 11, 7) -> 176x112 px | doorTile: (46, 39) South Center
 * ========================================================================== */

function bakeVlsb(b) {
  const g = makeBuildingCanvases(b, 54, 10, 10);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1); // ox + 88 == exact doorTile (46, 39)!

  drawGroundShadow(ctx, ox - 5, oy + fh - 14, fw + 10, 18, 0.30);

  // --- 6A. PENTHOUSE MECHANICAL SCREEN & ROOFTOP COURTYARD SKYLIGHT (`front_01.jpg`, `aerial_01.jpg`) ---
  const topY = oy - 36;
  // Rooftop mechanical penthouse behind center crest (`front_01.jpg`!)
  box(ctx, cx - 26, topY - 12, 52, 14, P.vlsbMid, PAL.outStone);
  rect(ctx, cx - 22, topY - 8, 44, 6, P.vlsbBronze);
  for (let ly = topY - 7; ly <= topY - 3; ly += 2) {
    rect(ctx, cx - 21, ly, 42, 1, P.vlsbDark);
  }

  // --- 6B. MAIN 1930 ART DECO IVORY-LIMESTONE BODY (`front_01.jpg`, `front_02.jpg`) ---
  const bodyH = fh + 26; // Tall monumental 4-story fortress!
  box(ctx, ox, topY, fw, bodyH, P.vlsbLight, PAL.outStone);
  drawConcreteWall(ctx, ox + 1, topY + 1, fw - 2, bodyH - 2, {
    hi: P.vlsbHi, light: P.vlsbLight, mid: P.vlsbMid, dark: P.vlsbDark, panelH: 12, panelW: 16, seed: 601,
  });

  // Slightly taller stepped Art Deco corner end pavilions (`front_02.jpg`)
  for (const px0 of [ox - 2, ox + fw - 12]) {
    box(ctx, px0, topY - 3, 14, bodyH + 3, P.vlsbHi, PAL.outStone);
    rect(ctx, px0 + 2, topY + 2, 10, 4, P.vlsbMid);
    rect(ctx, px0 + 4, topY + 14, 6, bodyH - 24, P.vlsbLight);
  }

  // --- 6C. ICONIC ART DECO PALMETTE / ANTEFIX PARAPET CROWN (`front_01.jpg`, `side_01.jpg`!) ---
  rect(ctx, ox - 2, topY - 1, fw + 4, 3, P.vlsbHi);
  rect(ctx, ox, topY + 2, fw, 2, P.vlsbDark);
  // Rhythmic carved palmette crest fins marching across the entire roofline!
  for (let ax = ox + 12; ax <= ox + fw - 14; ax += 10) {
    rect(ctx, ax - 1, topY - 4, 3, 3, P.vlsbHi);
    px(ctx, ax, topY - 5, '#ffffff');
    px(ctx, ax - 2, topY - 2, PAL.outStone);
    px(ctx, ax + 2, topY - 2, PAL.outStone);
  }

  // --- 6D. UPPER ATTIC STORY: 9 SQUARE FRAMED ATTIC WINDOWS (`front_01.jpg`) ---
  const atticY = topY + 8;
  for (let i = 0; i < 9; i++) {
    const wx = ox + 15 + i * 17;
    box(ctx, wx - 1, atticY - 1, 11, 11, P.vlsbHi, P.vlsbDark);
    const isCenterVent = i === 4;
    if (isCenterVent) {
      // Center louvered dark attic bay (`front_01.jpg`!)
      rect(ctx, wx, atticY, 9, 9, '#232830');
      for (let ly = atticY + 1; ly < atticY + 8; ly += 2) {
        rect(ctx, wx + 1, ly, 7, 1, '#444b54');
      }
    } else {
      drawCustomWindow(ctx, nctx, wx, atticY, 9, 9, {
        frame: P.vlsbBronze, mullionColor: P.vlsbBronzeHi, sill: P.vlsbDark, cols: 2, rows: 2,
        lit: (i % 3 !== 1),
      });
    }
  }

  // --- 6E. BOLD DENTIL CORNICE & "THE LIFE SCIENCES" CARVED FRIEZE (`front_01.jpg`, `side_01.jpg`) ---
  const friezeY = topY + 22;
  drawCornice(ctx, ox - 1, friezeY, fw + 2, 4, {
    hi: P.vlsbHi, mid: P.vlsbLight, dark: P.vlsbDark, outline: PAL.outStone, dentils: true,
  });
  rect(ctx, ox + 12, friezeY + 4, fw - 24, 9, P.vlsbLight);
  drawCenteredPixelText(ctx, 'THE LIFE SCIENCES', ox + 12, friezeY + 6, fw - 24, P.vlsbDeep, 1);
  // Carved Art Deco square rosette motifs flanking the lettering
  for (const rx of [ox + 18, ox + 26, ox + fw - 29, ox + fw - 21]) {
    box(ctx, rx, friezeY + 6, 5, 5, P.vlsbHi, P.vlsbDark);
    px(ctx, rx + 2, friezeY + 8, P.vlsbDeep);
  }

  // --- 6F. MONUMENTAL 3-STORY FLUTED ART DECO PILASTERS & 9 TALL WINDOW BAYS (`front_01.jpg`) ---
  const bayTopY = friezeY + 14;
  const bayH = 78; // Extends right down to the top of the grand stairs — zero blank wall gap!
  const bayW = 11;
  const pierW = 6;
  const stride = bayW + pierW; // 17 px per bay -> 9 bays = 153 px + 1 pier = 159 px
  const startX = cx - Math.floor((9 * stride + pierW) * 0.5);

  for (let i = 0; i < 9; i++) {
    const bx = startX + pierW + i * stride;
    const isCenter3 = (i >= 3 && i <= 5);

    if (isCenter3) {
      // CENTER 3 BAYS: Dark-bronze DIAMOND DIAGRID GRILLE over glass atrium (`front_01.jpg`, `side_01.jpg`!)
      rect(ctx, bx, bayTopY, bayW, bayH - 18, '#1f262e');
      rect(ctx, bx + 1, bayTopY + 2, bayW - 2, bayH - 22, '#2d3942');
      // Night warm museum atrium glow (silhouetting T. rex!)
      nctx.save();
      nctx.globalAlpha = 0.85;
      rect(nctx, bx + 1, bayTopY + 2, bayW - 2, bayH - 22, PAL.winNightMid);
      if (i === 4) {
        rect(nctx, bx + 1, bayTopY + 12, bayW - 2, bayH - 34, PAL.winNightCore);
      }
      nctx.restore();

      // Crisp diagonal diamond-lattice bronze grille (`X-X-X`) over glass (`side_01.jpg`)
      for (let dy = 0; dy < bayH - 22; dy += 6) {
        drawLine(ctx, bx, bayTopY + dy, bx + bayW - 1, bayTopY + dy + 6, P.vlsbBronzeHi);
        drawLine(ctx, bx + bayW - 1, bayTopY + dy, bx, bayTopY + dy + 6, P.vlsbBronzeHi);
        drawLine(nctx, bx, bayTopY + dy, bx + bayW - 1, bayTopY + dy + 6, P.vlsbBronze);
        drawLine(nctx, bx + bayW - 1, bayTopY + dy, bx, bayTopY + dy + 6, P.vlsbBronze);
      }

      // ICONIC T. REX SKELETON SILHOUETTE VISIBLE INSIDE CENTER ATRIUM GLASS (Bay 4)!
      if (i === 4) {
        const tx = bx + 2;
        const ty = bayTopY + 24;
        rect(ctx, tx + 4, ty, 4, 3, P.trexBone);         // Skull
        px(ctx, tx + 6, ty + 1, '#26211c');              // Eye socket
        rect(ctx, tx + 5, ty + 3, 3, 1, P.trexBoneDark); // Jaw
        rect(ctx, tx + 2, ty + 3, 3, 2, P.trexBone);     // Neck
        rect(ctx, tx + 1, ty + 5, 5, 5, P.trexBone);     // Ribcage
        px(ctx, tx + 2, ty + 6, '#3a332a');
        px(ctx, tx + 4, ty + 6, '#3a332a');
        px(ctx, tx + 2, ty + 8, '#3a332a');
        rect(ctx, tx, ty + 8, 2, 2, P.trexBoneDark);     // Tail
        rect(ctx, tx + 2, ty + 10, 1, 5, P.trexBone);    // Left leg
        rect(ctx, tx + 4, ty + 10, 1, 5, P.trexBone);    // Right leg
        // Night museum spotlight silhouette of T. rex
        rect(nctx, tx + 4, ty, 4, 3, '#3b2419');
        rect(nctx, tx + 1, ty + 5, 5, 5, '#3b2419');
        rect(nctx, tx + 2, ty + 10, 1, 5, '#3b2419');
        rect(nctx, tx + 4, ty + 10, 1, 5, '#3b2419');
      }

      // Dark-bronze cantilevered rectangular doorway canopy & double doors landing right on top of stairs!
      const doorY = bayTopY + bayH - 19;
      box(ctx, bx - 1, doorY, bayW + 2, 5, P.vlsbBronze, PAL.outDark);
      rect(ctx, bx, doorY + 1, bayW, 1, P.vlsbBronzeHi);
      if (i === 4) {
        rect(ctx, bx + 2, doorY + 2, bayW - 4, 1, PAL.calGoldHi);
      }
      drawDoor(ctx, nctx, bx, doorY + 5, bayW, 14, {
        frame: P.vlsbBronze, panel: '#2b2a28', glass: true, doubleDoor: false, steps: false,
      });
    } else {
      // OUTER 6 BAYS: Tall 3-story recessed dark steel-mullioned biology lab windows (`front_01.jpg`)
      drawCustomWindow(ctx, nctx, bx, bayTopY, bayW, bayH - 16, {
        frame: P.vlsbBronze, mullionColor: P.vlsbBronzeHi, sill: P.vlsbDark,
        glassTop: '#1e2c3b', glassMid: '#2d4459', glassHi: '#5a81a1',
        cols: 2, rows: 5, lit: (i !== 8),
      });
      // Carved circular biological relief medallion + Art Deco fluting right beneath each outer window (`front_01.jpg`!)
      const medY = bayTopY + bayH - 9;
      pixelEllipse(ctx, bx + (bayW >> 1), medY, 3.2, 3.2, P.vlsbDark);
      pixelEllipse(ctx, bx + (bayW >> 1), medY, 2.0, 2.0, P.vlsbHi);
      // Dark recessed basement lab window right at the lower plinth (`front_01.jpg`!)
      drawCustomWindow(ctx, nctx, bx + 1, oy + fh - 14, bayW - 2, 9, {
        frame: P.vlsbDark, mullionColor: P.vlsbBronze, sill: P.vlsbDeep, cols: 2, rows: 1, lit: (i % 2 === 0),
      });
    }
  }

  // 10 Monumental Full-Height Fluted Art Deco Pilasters with stylized fan capitals!
  for (let p = 0; p <= 9; p++) {
    const px0 = startX + p * stride;
    drawFlutedPilaster(ctx, px0, bayTopY - 1, pierW, bayH + 1, P.vlsbHi, P.vlsbLight, P.vlsbDark, PAL.outStone);
    px(ctx, px0 + 2, bayTopY, '#ffffff');
    px(ctx, px0 + 3, bayTopY, '#ffffff');
  }
  // Horizontal Art Deco carved wave molding separating upper colonnade from basement story (`front_01.jpg`)
  rect(ctx, ox + 12, oy + fh - 17, fw - 24, 2, P.vlsbHi);
  rect(ctx, ox + 12, oy + fh - 15, fw - 24, 1, P.vlsbDark);

  // --- 6G. BROAD ENTRY STAIRCASE + TRIPLE HANDRAILS + SEMICIRCULAR PLAZA PAD (`front_01.jpg`!) ---
  const stY = oy + fh - 16;
  const stW = 54;
  drawStairs(ctx, cx - (stW >> 1), stY, stW, 5, {
    stepDepth: 3, treadHi: P.vlsbHi, treadLight: P.vlsbMid, riser: P.vlsbDeep, cheekWalls: true,
  });
  rect(ctx, cx - 10, stY - 1, 2, 16, P.vlsbBronzeHi);
  rect(ctx, cx + 9, stY - 1, 2, 16, P.vlsbBronzeHi);
  // Low lush Berkeley landscaping shrubs flanking the staircase (`front_01.jpg`)
  drawIvyCluster(ctx, ox + 6, oy + fh - 8, 36, 9, 640, false);
  drawIvyCluster(ctx, ox + fw - 44, oy + fh - 8, 38, 9, 641, false);
  // Subtle curved semicircular concrete entry landing apron right at `doorTile: (46, 39)`!
  pixelEllipse(ctx, cx, oy + fh + 2, 32, 6, P.vlsbDark);
  pixelEllipse(ctx, cx, oy + fh + 1, 30, 5, P.vlsbHi);

  // Soft feathered night atrium threshold spill glow
  drawSoftGlow(nctx, cx, stY + 4, 26, 11, PAL.winNightHi, 0.65);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 7. PHYSICS HALL — LeConte / Physics North (`physics_hall`)
 *    Footprint: (105, 41, 9, 6) -> 144x96 px | doorTile: (109, 47) South Center
 * ========================================================================== */

function bakePhysicsHall(b) {
  const g = makeBuildingCanvases(b, 44, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1); // ox + 72 == exact doorTile (109, 47)!

  drawGroundShadow(ctx, ox - 4, oy + fh - 12, fw + 8, 16, 0.28);

  const roofY = oy - 24;
  const wallY = oy - 4;
  const wallH = fh + 1;

  // --- 7A. CENTRAL HIPPED TERRACOTTA MISSION-TILE ROOF + COPPER SKYLIGHT (`front_01.jpg`, `aerial_01.jpg`) ---
  drawTiledRoof(ctx, ox + 16, roofY, fw - 32, 20, 'terracotta', 4);
  // Pale weathered copper roof monitor (`aerial_01.jpg`)
  box(ctx, cx - 22, roofY + 3, 44, 6, PAL.patinaMid, PAL.outBronze);
  rect(ctx, cx - 20, roofY + 4, 40, 2, PAL.patinaHi);

  // --- 7B. MAIN CLASSICAL GREY-CREAM GRANITE FACADE (`front_01.jpg`) ---
  box(ctx, ox, wallY, fw, wallH, P.physLight, PAL.outStone);
  drawGraniteWall(ctx, ox + 1, wallY + 1, fw - 2, wallH - 2, 707);

  // Continuous molded entablature cornice
  drawCornice(ctx, ox - 2, wallY, fw + 4, 5, {
    hi: P.physHi, mid: P.physLight, dark: P.physDark, outline: PAL.outStone, dentils: true,
  });

  // --- 7C. TWIN PROJECTING PEDIMENTED END PAVILIONS (`front_01.jpg`!) ---
  const endW = 28;
  const endXs = [ox - 1, ox + fw - endW + 1];
  for (let ei = 0; ei < 2; ei++) {
    const ex = endXs[ei];
    const ecx = ex + (endW >> 1);
    // Classical triangular granite pediment crowning each wing (`front_01.jpg`)
    drawPediment(ctx, ecx, roofY + 4, endW + 4, 16, {
      trim: P.physHi, fill: P.physMid, shadow: P.physDark, outline: PAL.outStone,
    });
    // Slightly projecting stone wing facade
    box(ctx, ex, wallY + 4, endW, wallH - 5, P.physLight, PAL.outStone);
    drawGraniteWall(ctx, ex + 1, wallY + 5, endW - 2, wallH - 7, 720 + ei * 9);
    // Triple grouped multi-pane tall windows on 3rd & 2nd stories (`front_01.jpg`)
    drawCustomWindow(ctx, nctx, ex + 4, wallY + 12, 20, 16, {
      frame: P.physDark, mullionColor: P.physHi, sill: P.physHi, cols: 3, rows: 3,
    });
    // Carved stone spandrel relief band between stories
    rect(ctx, ex + 4, wallY + 30, 20, 4, P.physMid);
    rect(ctx, ex + 5, wallY + 31, 18, 2, P.physHi);
    drawCustomWindow(ctx, nctx, ex + 4, wallY + 36, 20, 22, {
      frame: P.physDark, mullionColor: P.physHi, sill: P.physHi, cols: 3, rows: 3,
    });
    // Ground floor lab window
    drawCustomWindow(ctx, nctx, ex + 6, wallY + 67, 16, 15, {
      frame: P.physDark, mullionColor: P.physMid, sill: P.physDark, cols: 2, rows: 2,
    });
  }

  // --- 7D. ENGAGED IONIC HALF-COLUMNS & PAIRED MULTI-PANE WINDOWS (`front_01.jpg`!) ---
  // 5 bays across the central 88px span separated by 6 tall Ionic engaged columns!
  const baySpanX = ox + endW + 2;
  const colCount = 6;
  const bayW = 12;
  const colW = 4;
  const stride = bayW + colW; // 16px * 5 = 80px + 4px = 84px
  const colStartX = cx - Math.floor((5 * stride + colW) * 0.5);
  const colTopY = wallY + 8;
  const colH = 54;

  for (let bi = 0; bi < 5; bi++) {
    const bx = colStartX + colW + bi * stride;
    // Upper 3rd-story paired windows
    drawCustomWindow(ctx, nctx, bx + 1, colTopY + 3, 10, 17, {
      frame: P.physDark, mullionColor: P.physHi, sill: P.physHi, cols: 2, rows: 3,
    });
    // Carved classical spandrel relief panel between floors (`front_01.jpg`)
    box(ctx, bx + 1, colTopY + 22, 10, 6, P.physMid, P.physDark);
    rect(ctx, bx + 3, colTopY + 24, 6, 2, P.physHi);
    // 2nd-story paired tall windows
    drawCustomWindow(ctx, nctx, bx + 1, colTopY + 30, 10, 20, {
      frame: P.physDark, mullionColor: P.physHi, sill: P.physHi, cols: 2, rows: 3,
    });
    // Ground-floor basement/lab windows on flanking bays (center bay has grand entrance!)
    if (bi !== 2) {
      drawCustomWindow(ctx, nctx, bx + 1, wallY + 67, 10, 16, {
        frame: P.physDark, mullionColor: P.physMid, sill: P.physDark, cols: 2, rows: 2,
      });
    }
  }
  // Engaged fluted Ionic columns w/ curled scroll capitals (`front_01.jpg`)
  for (let ci = 0; ci < colCount; ci++) {
    const colX = colStartX + ci * stride;
    drawColumn(ctx, colX, colTopY, colW, colH, {
      hi: '#ffffff', light: P.physHi, mid: P.physMid, dark: P.physDark, outline: PAL.outStone, order: 'ionic',
    });
  }
  // Rusticated stone belt course dividing ground floor from upper colonnade
  rect(ctx, baySpanX - 2, wallY + 62, fw - endW * 2 + 2, 3, P.physHi);
  rect(ctx, baySpanX - 2, wallY + 65, fw - endW * 2 + 2, 1, P.physDark);

  // --- 7E. ICONIC GOLDEN-BRASS COFFERED DOUBLE DOORS & RED-BRICK/GRANITE STEPS (`detail_01.jpg`!) ---
  // Centered right at `cx = ox + 72` (`doorTile: (109, 47)`)!
  const portW = 24;
  const portX = cx - (portW >> 1);
  const portY = wallY + 56;
  // Classical stone portal hood & carved "PHYSICS" lintel
  box(ctx, portX - 2, portY - 4, portW + 4, 6, P.physHi, PAL.outStone);
  box(ctx, portX, portY + 2, portW, 38, P.physLight, PAL.outStone);
  // Glowing golden-amber transom window above doors (`front_01.jpg`!)
  drawCustomWindow(ctx, nctx, portX + 4, portY + 4, portW - 8, 8, {
    frame: P.physGoldDark, mullionColor: P.physGoldHi, sill: P.physGoldMid,
    glassTop: P.physGoldDark, glassMid: P.physGoldHi, glassHi: PAL.winNightCore,
    cols: 3, rows: 1, lit: true, warmColor: PAL.winNightCore,
  });
  // Gleaming 6-panel golden-oak/brass coffered double doors (`detail_01.jpg`!)
  const dX = portX + 4;
  const dY = portY + 13;
  const dW = portW - 8;
  const dH = 24;
  box(ctx, dX, dY, dW, dH, P.physGoldMid, P.physGoldDark);
  rect(ctx, cx, dY + 1, 1, dH - 2, PAL.outWood); // Center seam
  // 3 stacked coffered panels on each leaf (`detail_01.jpg`)
  for (const py of [dY + 2, dY + 9, dY + 17]) {
    const ph = py === dY + 9 ? 6 : 4;
    box(ctx, dX + 2, py, 5, ph, P.physGoldHi, P.physGoldDark);
    box(ctx, cx + 2, py, 5, ph, P.physGoldHi, P.physGoldDark);
  }
  // Iconic RED-BRICK CENTER / GRANITE-FLANKED ENTRY STEPS (`detail_01.jpg`!)
  const stY = oy + fh - 6;
  for (let s = 0; s < 4; s++) {
    const sy = stY + s * 2;
    // Granite outer treads
    rect(ctx, portX - 4, sy, 6, 2, (s & 1) ? P.physLight : P.physHi);
    rect(ctx, portX + portW - 2, sy, 6, 2, (s & 1) ? P.physLight : P.physHi);
    // Warm red-brick center treads (`detail_01.jpg`!)
    rect(ctx, portX + 2, sy, portW - 4, 1, PAL.brickHi);
    rect(ctx, portX + 2, sy + 1, portW - 4, 1, PAL.brickDark);
  }
  // Black iron stair railings
  rect(ctx, portX - 4, stY - 3, 1, 10, PAL.charcoalDark);
  rect(ctx, portX + portW + 3, stY - 3, 1, 10, PAL.charcoalDark);

  // Cleanly chiseled "PHYSICS" classical lettering inside stone frieze band (no clunky box!)
  rect(ctx, cx - 22, wallY + 4, 44, 6, P.physLight);
  drawCenteredPixelText(ctx, 'PHYSICS', cx - 22, wallY + 5, 44, '#5e5a51', 1);

  // Soft feathered night doorway warm spill glow
  drawSoftGlow(nctx, cx, portY + 22, 18, 15, PAL.winNightHi, 0.72);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 8. THE FACULTY CLUB (`faculty_club`)
 *    Footprint: (105, 59, 8, 5) -> 128x80 px | doorTile: (108, 64) South Center-Left
 * ========================================================================== */

function bakeFacultyClub(b) {
  const g = makeBuildingCanvases(b, 42, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = ox + ((b.doorTile?.x ?? (b.tx + 3)) - b.tx) * T + 8;

  drawGroundShadow(ctx, ox - 5, oy + fh - 12, fw + 10, 16, 0.30);

  // --- 8A. COZY RED-BRICK CHIMNEY + STEEP BROWN-SHINGLE MULTI-GABLE ROOF (`detail_01.jpg`, `side_01.jpg`, `aerial_01.jpg`) ---
  // Brick Arts & Crafts chimney rising on left roofline
  box(ctx, ox + 14, oy - 36, 10, 22, PAL.brickMid, PAL.outBrick);
  drawBrickWall(ctx, ox + 15, oy - 35, 8, 20, 'red', 808);
  box(ctx, ox + 13, oy - 38, 12, 3, PAL.brickHi, PAL.outBrick);

  // Main long steep redwood/brown-shingle roof (`side_01.jpg` & `aerial_01.jpg`)
  const fcRoofColors = {
    hi: P.fcRoofHi, light: P.fcRoofHi, mid: P.fcRoofMid, dark: P.fcRoofDark, outline: PAL.outWood,
  };
  drawCustomHipRoof(ctx, ox - 3, oy - 24, fw + 6, 22, fcRoofColors, 7);

  // Steep Arts & Crafts Cross-Gable Wing on the Right (`aerial_01.jpg` + Maybeck lodge silhouette!)
  const gabCx = ox + fw - 26;
  const gabW = 46;
  const gabH = 22;
  const gabTopY = oy - 30;
  for (let row = 0; row < gabH; row++) {
    const t = row / (gabH - 1);
    const hw = Math.max(2, Math.round(t * (gabW * 0.5)));
    const py = gabTopY + row;
    // Exposed dark timber bargeboard & warm shingle gable interior
    rect(ctx, gabCx - hw - 2, py, 3, 1, PAL.outWood);
    rect(ctx, gabCx + hw, py, 3, 1, PAL.outWood);
    rect(ctx, gabCx - hw + 1, py, Math.max(1, hw * 2 - 1), 1, (row % 3 === 0) ? P.fcShingleDark : P.fcShingleMid);
  }
  // Exposed Maybeck timber gable truss beams
  rect(ctx, gabCx - 16, gabTopY + 14, 32, 2, PAL.woodDeep);
  rect(ctx, gabCx - 1, gabTopY + 4, 2, 11, PAL.woodDeep);
  drawCustomWindow(ctx, nctx, gabCx - 5, gabTopY + 10, 10, 9, {
    frame: PAL.creamHi, mullionColor: PAL.creamHi, sill: PAL.woodDeep, cols: 2, rows: 2,
  });

  // Exposed dark timber rafter tails under eaves
  for (let rx = ox + 2; rx < ox + fw - 2; rx += 6) {
    rect(ctx, rx, oy - 1, 2, 3, PAL.woodDeep);
  }

  // --- 8B. RICH WEATHERED REDWOOD / CEDAR BROWN-SHINGLE WALLS (`detail_01.jpg`, `side_01.jpg`!) ---
  const wallY = oy;
  const wallH = fh - 10;
  box(ctx, ox, wallY, fw, wallH, P.fcShingleMid, PAL.outWood);
  // Handcrafted staggered redwood cedar shingle courses
  for (let row = 1; row < wallH - 1; row += 3) {
    const stag = ((row / 3) & 1) * 2;
    for (let col = 1; col < fw - 1; col += 4) {
      const r = hash2D(ox + col + stag, wallY + row, 815);
      const c = r < 0.24 ? P.fcShingleHi : r > 0.74 ? P.fcShingleDark : P.fcShingleMid;
      rect(ctx, ox + col, wallY + row, Math.min(4, fw - 1 - col), Math.min(2, wallH - 1 - row), c);
      if (col + 3 < fw - 1) px(ctx, ox + col + 3, wallY + row + 1, P.fcShingleDeep);
    }
    if (row + 2 < wallH - 1) {
      rect(ctx, ox + 1, wallY + row + 2, fw - 2, 1, P.fcShingleDark);
    }
  }
  drawEavesShadow(ctx, ox + 1, wallY + 1, fw - 2, 3);

  // Cream-plaster basement foundation plinth w/ tiny iron-grilled lower windows (`detail_01.jpg`, `side_01.jpg`)
  const basePlinthY = oy + fh - 12;
  box(ctx, ox, basePlinthY, fw, 10, PAL.creamMid, PAL.outStone);
  rect(ctx, ox + 1, basePlinthY + 1, fw - 2, 1, PAL.creamHi);
  for (const bwx of [ox + 8, ox + 22, ox + fw - 26]) {
    rect(ctx, bwx, basePlinthY + 3, 10, 5, '#2b3338');
    rect(ctx, bwx + 3, basePlinthY + 3, 1, 5, PAL.creamDark);
    rect(ctx, bwx + 6, basePlinthY + 3, 1, 5, PAL.creamDark);
  }

  // --- 8C. CREAM-FRAMED MULTI-PANE CRAFTSMAN WINDOWS (`detail_01.jpg` & `side_01.jpg`) ---
  // Left wing paired 6-over-6 cream-sashed windows (2nd & 3rd floor)
  drawCustomWindow(ctx, nctx, ox + 9, oy + 7, 22, 15, {
    frame: PAL.creamHi, mullionColor: PAL.creamMid, sill: PAL.creamDark, cols: 4, rows: 3,
  });
  drawCustomWindow(ctx, nctx, ox + 9, oy + 28, 22, 16, {
    frame: PAL.creamHi, mullionColor: PAL.creamMid, sill: PAL.creamDark, cols: 4, rows: 3,
  });
  // Center upper stair-landing tall multi-pane window directly above portico (`detail_01.jpg`!)
  drawCustomWindow(ctx, nctx, doorCx - 7, oy + 11, 14, 18, {
    frame: PAL.creamHi, mullionColor: PAL.creamMid, sill: PAL.creamDark, cols: 3, rows: 4,
  });
  // Right wing wide dining hall / bay Craftsman multi-pane windows (`side_01.jpg`)
  drawCustomWindow(ctx, nctx, ox + fw - 44, oy + 7, 22, 15, {
    frame: PAL.creamHi, mullionColor: PAL.creamMid, sill: PAL.creamDark, cols: 4, rows: 3,
  });
  drawCustomWindow(ctx, nctx, ox + fw - 44, oy + 28, 28, 18, {
    frame: PAL.creamHi, mullionColor: PAL.creamMid, sill: PAL.creamDark, cols: 5, rows: 3,
  });

  // --- 8D. ICONIC WHITE-COLUMNED BALUSTRADED PORTICO + GREEN 15-PANE DOOR (`detail_01.jpg`, `side_01.jpg`!) ---
  // Centered right at `doorCx = ox + 56` (`doorTile: (108, 64)`)!
  const pW = 30;
  const pX = doorCx - (pW >> 1);
  const pY = oy + 38;

  // White turned-baluster rooftop balcony railing atop portico (`side_01.jpg`!)
  box(ctx, pX - 1, pY - 7, pW + 2, 7, PAL.creamHi, PAL.outStone);
  rect(ctx, pX, pY - 6, pW, 1, '#ffffff');
  for (let bx = pX + 2; bx < pX + pW - 1; bx += 3) {
    rect(ctx, bx, pY - 5, 1, 4, PAL.graniteDark);
  }
  // Bold white portico entablature fascia
  box(ctx, pX - 2, pY, pW + 4, 6, '#ffffff', PAL.outStone);
  rect(ctx, pX - 1, pY + 4, pW + 2, 1, PAL.creamDark);
  // Shaded recessed cream interior alcove
  rect(ctx, pX + 3, pY + 6, pW - 6, 32, PAL.creamDark);
  rect(ctx, pX + 4, pY + 6, pW - 8, 28, PAL.creamMid);
  // Flanking crisp white cylindrical portico columns (`detail_01.jpg`!)
  drawColumn(ctx, pX + 1, pY + 6, 4, 32, {
    hi: '#ffffff', light: PAL.creamHi, mid: PAL.creamMid, dark: PAL.creamDark, outline: PAL.outStone, order: 'doric',
  });
  drawColumn(ctx, pX + pW - 5, pY + 6, 4, 32, {
    hi: '#ffffff', light: PAL.creamHi, mid: PAL.creamMid, dark: PAL.creamDark, outline: PAL.outStone, order: 'doric',
  });

  // SIGNATURE FOREST-GREEN 15-PANE FRENCH GLASS DOOR (`detail_01.jpg`, `side_01.jpg`!)
  const fdW = 14;
  const fdX = doorCx - (fdW >> 1);
  const fdY = pY + 13;
  box(ctx, fdX, fdY, fdW, 24, P.fcGreenMid, P.fcGreenDark);
  rect(ctx, fdX + 2, fdY + 2, fdW - 4, 16, PAL.winDayDark);
  // Warm interior glow through 15-pane French door
  rect(nctx, fdX + 2, fdY + 2, fdW - 4, 16, PAL.winNightHi);
  // Crisp green French door muntin grid
  for (let gx = fdX + 5; gx <= fdX + 8; gx += 3) {
    rect(ctx, gx, fdY + 2, 1, 16, P.fcGreenHi);
    rect(nctx, gx, fdY + 2, 1, 16, P.fcGreenDark);
  }
  for (let gy = fdY + 6; gy <= fdY + 14; gy += 4) {
    rect(ctx, fdX + 2, gy, fdW - 4, 1, P.fcGreenHi);
    rect(nctx, fdX + 2, gy, fdW - 4, 1, P.fcGreenDark);
  }
  // Hanging brass Craftsman pendant lantern inside portico (`detail_01.jpg`!)
  rect(ctx, doorCx, pY + 6, 1, 3, PAL.outDark);
  rect(ctx, doorCx - 1, pY + 9, 3, 3, PAL.calGoldHi);
  drawSoftGlow(nctx, doorCx, pY + 10, 12, 10, PAL.winNightCore, 0.85);

  // Warm RED-BRICK ENTRY STEPS + flanking miniature potted cypresses (`detail_01.jpg`!)
  for (let s = 0; s < 3; s++) {
    rect(ctx, pX + 4, oy + fh - 6 + s * 2, pW - 8, 1, PAL.brickHi);
    rect(ctx, pX + 4, oy + fh - 5 + s * 2, pW - 8, 1, PAL.brickDark);
  }
  for (const potX of [pX + 2, pX + pW - 3]) {
    rect(ctx, potX - 1, oy + fh - 3, 3, 3, PAL.creamDark);
    rect(ctx, potX - 1, oy + fh - 7, 3, 4, PAL.oakDark);
    px(ctx, potX, oy + fh - 8, PAL.oakHi);
  }

  // --- 8E. SHADED OLIVE-TIMBER OUTDOOR TERRACE DECK & COPPER CRAFTSMAN POST LANTERNS (`front_01.jpg`!) ---
  const dkX = ox + fw - 46;
  const dkY = oy + fh - 22;
  const dkW = 46;
  box(ctx, dkX, dkY, dkW, 18, P.fcOliveDeck, PAL.outWood);
  for (let bx = dkX + 3; bx < dkX + dkW - 2; bx += 4) {
    rect(ctx, bx, dkY + 3, 1, 14, P.fcOliveDark);
  }
  rect(ctx, dkX, dkY, dkW, 2, '#998f61');
  // Two iconic square Craftsman copper-capped amber post lanterns (`front_01.jpg`!)
  for (const lx of [dkX + 10, dkX + 34]) {
    box(ctx, lx - 2, dkY - 5, 5, 5, PAL.winNightMid, P.fcOliveDark);
    rect(ctx, lx - 3, dkY - 7, 7, 2, PAL.patinaDark);
    drawSoftGlow(nctx, lx, dkY - 3, 10, 8, PAL.winNightHi, 0.78);
  }

  // Organic lush redwood-glade foliage mounds framing left wall & portico corner (`detail_01.jpg`, `side_01.jpg`)
  for (const [fx, fy, rx, ry] of [
    [ox + 9, oy + 66, 9, 7], [ox + 22, oy + 62, 10, 9], [ox + 33, oy + 68, 8, 6],
    [ox + 18, oy + 52, 8, 6], [ox + 30, oy + 55, 7, 6],
  ]) {
    pixelEllipse(ctx, fx, fy, rx, ry, PAL.outLeaf, 0.22);
    pixelEllipse(ctx, fx, fy - 1, rx - 1.5, ry - 1.5, PAL.oakDark, 0.20);
    pixelEllipse(ctx, fx - 1, fy - 2, rx * 0.6, ry * 0.55, PAL.oakMid, 0.22);
    px(ctx, fx - 2, fy - 3, PAL.oakHi);
  }
  drawSoftGlow(nctx, doorCx, oy + fh - 6, 15, 9, PAL.winNightHi, 0.52);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 9. SODA / CORY / JACOBS HALL (`soda_cory_jacobs`)
 *    Footprint: (91, 9, 12, 6) -> 192x96 px | doorTile: (96, 15) South Center-Left
 * ========================================================================== */

function bakeSodaCoryJacobs(b) {
  const g = makeBuildingCanvases(b, 50, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = ox + ((b.doorTile?.x ?? (b.tx + 6)) - b.tx) * T + 8;

  drawGroundShadow(ctx, ox - 5, oy + fh - 12, fw + 10, 16, 0.28);

  // Split 192px wide EECS Northside Complex cleanly into Soda Hall (left) + Jacobs Hall (right)
  const sodaX = ox;
  const sodaW = Math.min(118, Math.max(108, doorCx - ox + 14));
  const sodaTopY = oy - 36;
  const sodaH = fh + 32;

  // Main variegated mottled blue-slate/teal ceramic tile tower (`side_01.jpg`!)
  box(ctx, sodaX, sodaTopY, sodaW, sodaH, P.sodaTileB, PAL.outSlate);
  drawMottledTileWall(ctx, sodaX + 1, sodaTopY + 1, sodaW - 2, sodaH - 36, [
    P.sodaTileA, P.sodaTileB, P.sodaTileC, P.sodaTileD, PAL.outSlate,
  ], 4, 901);

  // Pale stone parapet cap along Soda roofline
  rect(ctx, sodaX - 1, sodaTopY - 2, sodaW + 2, 3, PAL.graniteLight);
  rect(ctx, sodaX, sodaTopY + 1, sodaW, 1, PAL.outSlate);

  // ICONIC TOP-FLOOR OPEN SEMICIRCULAR LOGGIA ARCHES (`side_01.jpg` & `aerial_01.jpg`!)
  const loggiaY = sodaTopY + 5;
  for (let ai = 0; ai < 3; ai++) {
    const ax = sodaX + 19 + ai * 34;
    drawStoneArch(ctx, nctx, ax, loggiaY, 12, 10, {
      bg: '#496378',
      glassTop: '#7cb5d9', // Open Berkeley sky glimpsed through top oculus cutouts (`side_01.jpg`)!
      voussoir: P.sodaTileC,
      voussoirDark: P.sodaTileD,
      outline: PAL.outSlate,
      litNight: true,
      nightColor: '#9ed8ff',
      nightAlpha: 0.45,
    });
    // Circular bright skylight oculus glimpse under arch soffit (`side_01.jpg`!)
    pixelEllipse(ctx, ax, loggiaY + 7, 5, 3, '#cde8f7');
  }

  // Horizontal burgundy/maroon accent ceramic tile stripes (`front_01.jpg` & `side_01.jpg`!)
  const maroonYs = [sodaTopY + 30, sodaTopY + 56, oy + fh - 34];
  for (const my of maroonYs) {
    rect(ctx, sodaX + 1, my, sodaW - 2, 3, P.sodaMaroon);
    rect(ctx, sodaX + 1, my, sodaW - 2, 1, P.sodaMaroonHi);
  }

  // Wide horizontal CS 61A lab ribbon windows on floors 3 & 4 (`side_01.jpg`)
  for (const wy of [sodaTopY + 37, sodaTopY + 63]) {
    drawCustomWindow(ctx, nctx, sodaX + 6, wy, 42, 14, {
      frame: PAL.charcoalDark, mullionColor: P.sodaTileD, sill: P.sodaTileC,
      glassTop: '#264257', glassMid: '#4c7996', glassHi: '#85b6d4',
      cols: 4, rows: 1, warmColor: '#b8e4ff', nightAlpha: 0.88, // Cool late-night coding monitors!
    });
    drawCustomWindow(ctx, nctx, sodaX + 56, wy, 44, 14, {
      frame: PAL.charcoalDark, mullionColor: P.sodaTileD, sill: P.sodaTileC,
      glassTop: '#264257', glassMid: '#4c7996', glassHi: '#85b6d4',
      cols: 4, rows: 1, warmColor: PAL.winNightHi, nightAlpha: 0.85,
    });
  }

  // Projecting weathered wooden timber pergola beams (`side_01.jpg` & `front_01.jpg`!)
  const pergY = sodaTopY + 51;
  rect(ctx, sodaX - 4, pergY, 36, 3, '#8c8175');
  rect(ctx, sodaX - 4, pergY + 3, 36, 1, PAL.outStone);
  for (let bx = sodaX - 2; bx < sodaX + 30; bx += 8) {
    rect(ctx, bx, pergY - 2, 3, 6, '#a39789');
  }

  // LOWER SAGE-SLATE STONE TILE PLINTH + RAISED SILVER "SODA HALL" SIGN (`front_01.jpg`!)
  const plinthY = oy + fh - 31;
  box(ctx, sodaX, plinthY, sodaW, 29, P.sodaSageMid, PAL.outSlate);
  drawMottledTileWall(ctx, sodaX + 1, plinthY + 1, sodaW - 2, 27, [
    P.sodaSageHi, P.sodaSageMid, P.sodaSageDark, P.sodaTileD, PAL.outSlate,
  ], 5, 912);
  // Iconic silver-steel raised "SODA HALL" letters (`front_01.jpg`!)
  drawCenteredPixelText(ctx, 'SODA HALL', sodaX + 6, plinthY + 3, 56, '#dce3e8', 1, '#313d39');
  nctx.save();
  nctx.globalAlpha = 0.78;
  drawCenteredPixelText(nctx, 'SODA HALL', sodaX + 6, plinthY + 3, 56, '#d9f0ff', 1);
  nctx.restore();

  // Wide ground-floor Soda window w/ subtle venetian blinds (`front_01.jpg`)
  drawCustomWindow(ctx, nctx, sodaX + 10, plinthY + 11, 46, 14, {
    frame: PAL.charcoalDark, mullionColor: PAL.charcoalHi, sill: P.sodaSageHi,
    cols: 3, rows: 2, warmColor: '#cceaff',
  });
  for (let by = plinthY + 13; by < plinthY + 23; by += 2) {
    rect(ctx, sodaX + 12, by, 42, 1, 'rgba(210, 224, 215, 0.25)');
  }

  // MAIN SODA / EECS RECESSED DOUBLE GLASS ENTRANCE ALIGNED TO `doorTile: (96, 15)` (`doorCx = ox + 88`)!
  const entX = doorCx - 11;
  box(ctx, entX - 2, plinthY + 5, 26, 24, PAL.charcoalDark, PAL.outSlate);
  drawDoor(ctx, nctx, entX, plinthY + 7, 22, 21, {
    frame: PAL.charcoalHi, panel: '#2b475c', glass: true, doubleDoor: true, steps: true, warmColor: '#d9f0ff',
  });
  // Sleek steel entry canopy above Soda door
  rect(ctx, entX - 4, plinthY + 4, 30, 2, P.jacAlumHi);
  drawSoftGlow(nctx, doorCx, plinthY + 18, 18, 11, '#bfe6ff', 0.72);

  /* --- 9B. JACOBS HALL DESIGN INSTITUTE (RIGHT WING) (`jacobs_01.jpg`, `aerial_01.jpg`) --- */
  const jacX = ox + sodaW;
  const jacW = fw - sodaW;
  const jacTopY = oy - 22;
  const jacH = fh + 18;

  // Rooftop photovoltaic dark-blue SOLAR PANEL ARRAY (`aerial_01.jpg`!)
  box(ctx, jacX + 4, jacTopY - 12, jacW - 8, 13, P.jacSolarMid, PAL.outSlate);
  for (let sx = jacX + 8; sx < jacX + jacW - 8; sx += 8) {
    rect(ctx, sx, jacTopY - 11, 6, 11, P.jacSolarHi);
    rect(ctx, sx, jacTopY - 6, 6, 1, P.jacSolarMid);
  }

  // ICONIC CANTILEVERED WHITE STEEL SOLAR-LOUVER ROOF CANOPY WITH WARM CEDAR WOOD SOFFIT (`jacobs_01.jpg`!)
  rect(ctx, jacX - 4, jacTopY - 3, jacW + 8, 3, '#ffffff');
  rect(ctx, jacX - 4, jacTopY, jacW + 8, 1, P.jacAlumDark);
  // Warm golden cedar wood roof soffit peeking beneath white steel overhang (`jacobs_01.jpg`!)
  rect(ctx, jacX + 6, jacTopY + 1, jacW - 12, 4, P.jacCedarMid);
  rect(ctx, jacX + 6, jacTopY + 1, jacW - 12, 1, P.jacCedarHi);
  // Crisp cantilevered white steel roof outrigger struts
  for (let rx = jacX; rx <= jacX + jacW; rx += 12) {
    rect(ctx, rx, jacTopY - 4, 2, 7, '#f2f6fa');
    px(ctx, rx + 2, jacTopY + 2, P.jacAlumDark);
  }

  // Main Jacobs Hall modern silver-aluminum & glass studio facade (`jacobs_01.jpg`)
  box(ctx, jacX, jacTopY + 5, jacW, jacH - 5, P.jacAlumMid, PAL.outSlate);

  // Giant 2-story reflective blue-teal design-studio glass curtain wall (`jacobs_01.jpg`!)
  const glX = jacX + 12;
  const glW = Math.max(36, jacW - 36);
  const glY = jacTopY + 8;
  const glH = jacH - 22;
  box(ctx, glX, glY, glW, glH, P.jacGlassMid, PAL.outSlate);
  // Crisp silver aluminum curtain-wall grid
  for (let gx = glX + 10; gx < glX + glW - 4; gx += 10) {
    rect(ctx, gx, glY + 1, 1, glH - 2, P.jacAlumHi);
  }
  for (let gy = glY + 14; gy < glY + glH - 4; gy += 14) {
    rect(ctx, glX + 1, gy, glW - 2, 1, P.jacAlumHi);
  }
  // Diagonal sky reflection sheen across studio glass
  drawLine(ctx, glX + 4, glY + 22, glX + 20, glY + 6, P.jacGlassHi);
  drawLine(ctx, glX + 14, glY + 46, glX + glW - 4, glY + 22, P.jacGlassHi);

  // Projecting sleek WHITE HORIZONTAL STEEL WINDOW SUNSHADES (`jacobs_01.jpg`!)
  for (const sy of [glY + 22, glY + 52]) {
    rect(ctx, glX - 2, sy, glW + 4, 3, '#f2f6fa');
    rect(ctx, glX - 2, sy + 3, glW + 4, 1, P.jacAlumDark);
    drawEavesShadow(ctx, glX, sy + 4, glW, 4);
  }

  // Projecting SILVER ALUMINUM COMPOSITE PANEL VOLUMES flanking the glass (`jacobs_01.jpg`!)
  const rightPanelW = Math.min(24, Math.max(20, jacW - glW - 12));
  for (const [px0, pw] of [[jacX + 1, 12], [jacX + jacW - rightPanelW, rightPanelW]]) {
    box(ctx, px0, jacTopY + 5, pw, 54, P.jacAlumHi, PAL.outSlate);
    for (let sy = jacTopY + 17; sy < jacTopY + 55; sy += 13) {
      rect(ctx, px0 + 1, sy, pw - 2, 1, P.jacAlumDark);
    }
    rect(ctx, px0 + (pw >> 1), jacTopY + 6, 1, 52, P.jacAlumDark);
  }
  // Right lower maker-lab showcase window underneath silver cantilevered block (`jacobs_01.jpg`)
  drawCustomWindow(ctx, nctx, jacX + jacW - rightPanelW + 1, jacTopY + 61, rightPanelW - 3, 24, {
    frame: P.jacAlumHi, mullionColor: P.jacAlumMid, sill: P.jacAlumDark,
    glassTop: P.jacGlassDark, glassMid: P.jacGlassMid, glassHi: P.jacGlassHi,
    cols: 3, rows: 2, warmColor: PAL.winNightHi,
  });

  // Night maker-studio bright warm workshop glow pouring out of Jacobs glass!
  nctx.save();
  nctx.globalAlpha = 0.84;
  rect(nctx, glX + 2, glY + 2, glW - 4, glH - 4, PAL.winNightMid);
  rect(nctx, glX + 4, glY + 14, glW - 8, glH - 22, PAL.winNightHi);
  for (let gx = glX + 10; gx < glX + glW - 4; gx += 10) {
    rect(nctx, gx, glY + 1, 1, glH - 2, PAL.outSlate);
  }
  for (let gy = glY + 22; gy <= glY + 52; gy += 30) {
    rect(nctx, glX, gy, glW, 3, PAL.outSlate);
  }
  nctx.restore();
  drawSoftGlow(nctx, glX + (glW >> 1), jacTopY + 3, 24, 7, PAL.winNightHi, 0.55);

  // Low sage-green ceramic tile & pale stone planter curb wall + round dark grass bowls (`jacobs_01.jpg`!)
  const wallBotY = oy + fh - 11;
  box(ctx, jacX, wallBotY, jacW, 10, P.sodaSageMid, PAL.outSlate);
  rect(ctx, jacX, wallBotY, jacW, 3, PAL.graniteHi);
  rect(ctx, jacX + 1, wallBotY + 8, jacW - 2, 1, P.sodaMaroon);
  for (const bx of [jacX + 14, jacX + (jacW >> 1), jacX + jacW - 14]) {
    pixelEllipse(ctx, bx, wallBotY + 8, 5, 2.5, PAL.charcoalDark);
    drawIvyCluster(ctx, bx - 4, wallBotY + 3, 9, 5, 960 + bx, false);
  }
  // Crisp centered "JACOBS" metallic tag on silver aluminum panel
  box(ctx, jacX + jacW - 25, jacTopY + 20, 24, 9, P.jacAlumHi, P.jacAlumDark);
  drawCenteredPixelText(ctx, 'JACOBS', jacX + jacW - 25, jacTopY + 22, 24, P.sodaTileD, 1);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 10. RSF & HAAS PAVILION (`rsf_haas_pavilion`)
 *     Footprint: (37, 71, 11, 7) -> 176x112 px | doorTile: (42, 78) South Center
 * ========================================================================== */

function bakeRsfHaasPavilion(b) {
  const g = makeBuildingCanvases(b, 56, 10, 10);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1); // ox + 88 == exact doorTile (42, 78)!

  drawGroundShadow(ctx, ox - 5, oy + fh - 14, fw + 10, 18, 0.30);

  // --- 10A. CURVED PALE VAULTED ARENA ROOF DECK BEHIND TRUSS CANOPY (`aerial_01.jpg`) ---
  const canopyY = oy - 36;
  // Slightly domed silver-beige arena roof rising above the cantilevered front truss
  for (let row = 0; row < 14; row++) {
    const t = row / 13;
    const inset = Math.round((1 - Math.sin(t * Math.PI * 0.5)) * 12);
    rect(ctx, ox + inset, canopyY - 14 + row, fw - inset * 2, 1, row < 3 ? '#f2f4f6' : P.pavLight);
    px(ctx, ox + inset - 1, canopyY - 14 + row, PAL.outStone);
    px(ctx, ox + fw - inset, canopyY - 14 + row, PAL.outStone);
  }

  // --- 10B. DRAMATIC CANTILEVERED DARK-STEEL EXPOSED SPACE-FRAME TRUSS ROOF (`front_01.jpg`, `side_01.jpg`!) ---
  const trussW = fw + 8;
  const trussX = ox - 4;
  // Crisp bright silver-white top fascia cap
  box(ctx, trussX, canopyY - 2, trussW, 4, '#eef2f6', PAL.outSlate);
  // Deep recessed dark-charcoal corrugated steel soffit under overhang
  box(ctx, trussX + 2, canopyY + 2, trussW - 4, 15, P.pavTrussDark, PAL.outSlate);
  // Subtle warm-greenish/amber canopy downlight wash strip along rear soffit (`front_01.jpg`!)
  rect(ctx, trussX + 10, canopyY + 11, trussW - 20, 5, '#596b4e');
  // Bold exposed diagonal `V-V-V` steel space-frame truss web (`front_01.jpg` & `side_01.jpg`!)
  const zigStep = 14;
  for (let tx = trussX + 4; tx < trussX + trussW - zigStep; tx += zigStep) {
    drawLine(ctx, tx, canopyY + 4, tx + (zigStep >> 1), canopyY + 16, P.pavTrussHi);
    drawLine(ctx, tx + (zigStep >> 1), canopyY + 16, tx + zigStep, canopyY + 4, P.pavTrussHi);
  }
  // 4 Heavy cantilevered vertical steel canopy support brackets
  for (const bx of [ox + 22, ox + 64, ox + 110, ox + 152]) {
    rect(ctx, bx, canopyY + 2, 3, 15, P.pavTrussMid);
    px(ctx, bx + 1, canopyY + 4, P.pavTrussHi);
    // Tiny recessed soffit downlight bulbs
    rect(ctx, bx + 12, canopyY + 5, 2, 1, '#fff8c7');
  }
  rect(ctx, trussX + 2, canopyY + 16, trussW - 4, 2, P.pavTrussDark);
  drawEavesShadow(ctx, ox, canopyY + 18, fw, 4);

  // --- 10C. MONUMENTAL CREAM-LIMESTONE ARENA PORTICO & "HAAS PAVILION" FASCIA (`front_01.jpg`, `side_01.jpg`) ---
  const bodyY = canopyY + 18;
  const bodyH = oy + fh - bodyY - 2;
  box(ctx, ox, bodyY, fw, bodyH, P.pavLight, PAL.outStone);
  drawConcreteWall(ctx, ox + 1, bodyY + 1, fw - 2, bodyH - 2, {
    hi: P.pavHi, light: P.pavLight, mid: P.pavMid, dark: P.pavDark, panelH: 14, panelW: 18, seed: 1001,
  });

  // Grand upper limestone fascia proudly reading "HAAS PAVILION" (`front_01.jpg`, `side_01.jpg`!)
  rect(ctx, ox + 20, bodyY + 1, fw - 40, 20, P.pavHi);
  rect(ctx, ox + 20, bodyY + 21, fw - 40, 1, P.pavDark);
  drawCenteredPixelText(ctx, 'HAAS PAVILION', ox + 20, bodyY + 8, fw - 40, '#2c333b', 1, P.pavLight);

  // --- 10D. 4 HUGE MONUMENTAL SQUARE PIERS FRAMING 3 DEEP SHADOWED LOGGIA BAYS (`front_01.jpg`!) ---
  const logTopY = bodyY + 23;
  const logH = 92; // Extends seamlessly right down to the top of the entry stairs!
  box(ctx, ox + 22, logTopY, fw - 44, logH, '#3e3d3a', PAL.outStone);
  rect(ctx, ox + 23, logTopY + 1, fw - 46, 20, '#5c5952');
  // Continuous dark-blue multi-pane Harmon Gym clerestory ribbon window (`front_01.jpg` & `detail_01.jpg`)
  const clY = logTopY + 22;
  rect(ctx, ox + 23, clY, fw - 46, 8, '#23364a');
  for (let gx = ox + 25; gx < ox + fw - 24; gx += 4) {
    rect(ctx, gx, clY, 1, 8, PAL.winDayHi);
  }
  rect(ctx, ox + 23, clY + 4, fw - 46, 1, '#1a2736');
  nctx.save();
  nctx.globalAlpha = 0.80;
  rect(nctx, ox + 24, clY + 1, fw - 48, 6, PAL.winNightHi);
  nctx.restore();

  // --- 10E. EMBEDDED HISTORIC 1933 ART DECO HARMON GYMNASIUM FACADE INSIDE LOGGIA (`front_01.jpg`, `detail_01.jpg`!) ---
  const harmY = clY + 8;
  const harmH = logH - 30;
  box(ctx, ox + 24, harmY, fw - 48, harmH, P.pavHi, PAL.outStone);
  for (const fx of [ox + 25, ox + fw - 37]) {
    drawFlutedPilaster(ctx, fx, harmY + 2, 12, harmH - 4, P.pavHi, P.pavMid, P.pavDark, P.pavDark);
    pixelEllipse(ctx, fx + 6, harmY + 8, 3.5, 3.5, P.pavDark);
    pixelEllipse(ctx, fx + 6, harmY + 8, 2.2, 2.2, P.pavHi);
  }

  // FOUR TALL GLAZED HARMON PORTAL BAYS w/ CAL SLATE-BLUE SHIELD TRANSOMS & GOLDEN OAK DOORS (`detail_01.jpg`!)
  const portalXs = [ox + 41, cx - 16, cx + 3, ox + fw - 54];
  for (let pi = 0; pi < 4; pi++) {
    const px0 = portalXs[pi];
    const pw = 13;
    box(ctx, px0 + 2, harmY + 3, 9, 11, P.pavLight, P.pavDark);
    rect(ctx, px0 + 5, harmY + 5, 3, 4, P.pavHi);
    rect(ctx, px0 + 4, harmY + 6, 5, 1, P.pavHi);
    rect(ctx, px0 + 5, harmY + 9, 1, 4, P.pavHi);
    rect(ctx, px0 + 7, harmY + 9, 1, 4, P.pavHi);

    drawCustomWindow(ctx, nctx, px0, harmY + 17, pw, 22, {
      frame: P.pavTrussMid, mullionColor: P.pavTrussDark, sill: null,
      glassTop: '#2a3d4f', glassMid: '#5a4a38', glassHi: '#8a6b48',
      cols: 3, rows: 3, lit: true, warmColor: PAL.winNightMid,
    });
    // SIGNATURE CAL SLATE-BLUE DECORATIVE SHIELD TRANSOM BAND (`detail_01.jpg`!)
    rect(ctx, px0, harmY + 39, pw, 4, P.pavShieldMid);
    rect(ctx, px0, harmY + 39, pw, 1, P.pavShieldHi);
    for (let sx = px0 + 2; sx < px0 + pw - 1; sx += 4) {
      px(ctx, sx, harmY + 41, P.pavShieldDark);
    }
    // Warm golden-oak double entry doors meeting top of concrete stairs cleanly!
    drawDoor(ctx, nctx, px0, harmY + 43, pw, 17, {
      frame: PAL.outWood, panel: PAL.woodMid, glass: true, doubleDoor: true, steps: false,
    });
  }

  // FOUR HUGE TALL MONUMENTAL SQUARE LIMESTONE PIERS SOARING IN FRONT OF THE LOGGIA (`front_01.jpg`!)
  const pierXs = [ox + 18, ox + 57, ox + 110, ox + fw - 27];
  for (const px0 of pierXs) {
    box(ctx, px0, logTopY, 9, logH + 1, P.pavHi, PAL.outStone);
    rect(ctx, px0 + 1, logTopY + 1, 3, logH - 1, '#ffffff');
    rect(ctx, px0 + 7, logTopY + 1, 1, logH - 1, P.pavDark);
  }

  // --- 10F. WEST WING RSF ATHLETIC BANNER & EXTERIOR STAIR ACCENT (`rsf_01.jpg`!) ---
  box(ctx, ox + 2, bodyY + 26, 15, 22, PAL.calBlue, PAL.outSlate);
  rect(ctx, ox + 3, bodyY + 27, 13, 3, PAL.calGold);
  rect(ctx, ox + 3, bodyY + 44, 13, 3, PAL.calGold);
  drawCenteredPixelText(ctx, 'RSF', ox + 2, bodyY + 34, 15, '#ffffff', 1, PAL.calBlueDark);
  drawCustomWindow(ctx, nctx, ox + 3, bodyY + 56, 13, 24, {
    frame: P.pavTrussMid, mullionColor: P.pavTrussDark, sill: P.pavDark, cols: 2, rows: 3,
  });
  drawCustomWindow(ctx, nctx, ox + fw - 16, bodyY + 34, 13, 28, {
    frame: P.pavTrussMid, mullionColor: P.pavTrussDark, sill: P.pavDark, cols: 2, rows: 4,
  });
  box(ctx, ox + fw - 16, bodyY + 68, 13, 18, PAL.calBlue, PAL.outSlate);
  drawCenteredPixelText(ctx, 'CAL', ox + fw - 16, bodyY + 74, 13, PAL.calGoldHi, 1);

  // --- 10G. WIDE STEPPED CONCRETE ENTRY STAIRS + TWIN GLOWING GLOBE LAMP POSTS (`front_01.jpg`!) ---
  const stY = oy + fh - 14;
  const stW = 104;
  drawStairs(ctx, cx - (stW >> 1), stY, stW, 5, {
    stepDepth: 3, treadHi: P.pavHi, treadLight: P.pavMid, riser: P.pavDark, cheekWalls: true,
  });
  for (const rx of [cx - 32, cx - 17, cx + 17, cx + 32]) {
    rect(ctx, rx, stY - 2, 1, 15, P.pavTrussDark);
  }
  for (const lx of [ox + 58, ox + 117]) {
    rect(ctx, lx, stY - 14, 2, 16, P.pavTrussDark);
    box(ctx, lx - 3, stY - 2, 8, 4, P.pavTrussMid, PAL.outDark);
    pixelEllipse(ctx, lx + 1, stY - 16, 3.2, 3.2, PAL.outStone);
    pixelEllipse(ctx, lx + 1, stY - 16, 2.3, 2.3, '#fffdf0');
    drawSoftGlow(nctx, lx + 1, stY - 16, 12, 12, PAL.winNightCore, 0.85);
  }

  // --- 10H. GAME-NIGHT ARENA LIGHTING ON `nightCanvas` (`front_01.jpg` subtle dusk canopy wash!) ---
  // Subtle feathered canopy downlights gently illuminating the limestone fascia + crisp glowing letters!
  drawSoftGlow(nctx, cx - 28, bodyY + 4, 26, 9, '#d8eb9b', 0.30);
  drawSoftGlow(nctx, cx + 28, bodyY + 4, 26, 9, '#d8eb9b', 0.30);
  nctx.save();
  nctx.globalAlpha = 0.95;
  drawCenteredPixelText(nctx, 'HAAS PAVILION', ox + 20, bodyY + 8, fw - 40, PAL.winNightHi, 1, '#2a221b');
  nctx.restore();
  drawSoftGlow(nctx, cx, stY + 2, 38, 13, PAL.winNightHi, 0.56);

  return {
    baseCanvas: g.base.canvas,
    nightCanvas: g.night.canvas,
    worldX: g.worldX,
    worldY: g.worldY,
    sortY: g.sortY,
  };
}

/* ============================================================================
 * 11. PIEDMONT AVE FRAT ROW (`piedmont_frat_row`)
 *     Footprint: (150, 102, 14, 8) -> 224x128 px | doorTile: (149, 106) West Edge
 *     Grounded in `piedmont-frat-row/front_01.jpg`, `side_01.jpg` (Thorsen House /
 *     Sigma Phi Greene & Greene Craftsman) + `street_01.jpg` (Turret Greek Mansion)
 * ========================================================================== */

function bakePiedmontFratRow(b) {
  const g = makeBuildingCanvases(b, 48, 12, 10);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const westDoorY = oy + ((b.doorTile?.y ?? (b.ty + 4)) - b.ty) * T + 8;

  drawGroundShadow(ctx, ox - 5, oy + fh - 14, fw + 10, 18, 0.30);

  /* --- 11A. WEST MANSION: THORSEN HOUSE / SIGMA PHI CRAFTSMAN (`front_01.jpg`, `side_01.jpg`) --- */
  const h1X = ox + 4;
  const h1W = 108;
  const h1Y = oy + 4;
  const h1H = fh - 26;

  // Clinker-brick Arts & Crafts chimney rising behind left gable (`front_01.jpg`)
  box(ctx, h1X + 20, oy - 36, 12, 22, PAL.brickMid, PAL.outBrick);
  drawBrickWall(ctx, h1X + 21, oy - 35, 10, 20, 'red', 1101);
  box(ctx, h1X + 18, oy - 39, 16, 4, PAL.brickHi, PAL.outBrick);

  // Low-pitched Greene & Greene dark wood-shingle roof w/ PATINA-GREEN COPPER GUTTERS (`front_01.jpg`!)
  const thorsenRoof = {
    hi: P.thorsenHi, light: P.thorsenHi, mid: P.thorsenMid, dark: P.thorsenDark, outline: PAL.outWood,
  };
  drawCustomHipRoof(ctx, h1X - 4, oy - 22, h1W + 8, 24, thorsenRoof, 8);
  // Signature patina-green copper roof gutters & projecting dark cantilevered rafter beam tails!
  rect(ctx, h1X - 5, oy + 1, h1W + 10, 2, PAL.patinaHi);
  rect(ctx, h1X - 5, oy + 3, h1W + 10, 1, PAL.patinaDark);
  for (let bx = h1X; bx < h1X + h1W; bx += 10) {
    rect(ctx, bx, oy + 3, 3, 4, PAL.outWood);
  }
  // Steep Craftsman side gable on left wing (`front_01.jpg`)
  for (let row = 0; row < 18; row++) {
    const hw = Math.max(2, Math.round((row / 17) * 20));
    const py = oy - 30 + row;
    rect(ctx, h1X + 22 - hw - 2, py, 3, 1, PAL.outWood);
    rect(ctx, h1X + 22 + hw, py, 3, 1, PAL.outWood);
    rect(ctx, h1X + 22 - hw + 1, py, Math.max(1, hw * 2 - 1), 1, (row % 3 === 0) ? P.thorsenDark : P.thorsenMid);
  }
  rect(ctx, h1X + 6, oy - 14, 32, 2, PAL.patinaHi);

  // Dark weathered brown cedar-shingle facade (`front_01.jpg`)
  box(ctx, h1X, h1Y, h1W, h1H, P.thorsenMid, PAL.outWood);
  for (let row = 1; row < h1H - 1; row += 3) {
    const stag = ((row / 3) & 1) * 2;
    for (let col = 1; col < h1W - 1; col += 4) {
      const r = hash2D(h1X + col + stag, h1Y + row, 1105);
      const c = r < 0.24 ? P.thorsenHi : r > 0.72 ? P.thorsenDark : P.thorsenMid;
      rect(ctx, h1X + col, h1Y + row, Math.min(4, h1W - 1 - col), Math.min(2, h1H - 1 - row), c);
    }
    if (row + 2 < h1H - 1) rect(ctx, h1X + 1, h1Y + row + 2, h1W - 2, 1, P.thorsenDark);
  }
  drawEavesShadow(ctx, h1X + 1, h1Y + 1, h1W - 2, 4);

  // Projecting left Craftsman bay window + upstairs crimson-curtain casement windows (`front_01.jpg`!)
  box(ctx, h1X + 5, h1Y + 38, 28, 32, P.thorsenDark, PAL.outWood);
  rect(ctx, h1X + 3, h1Y + 35, 32, 3, PAL.patinaHi);
  drawCustomWindow(ctx, nctx, h1X + 8, h1Y + 42, 22, 18, {
    frame: P.thorsenHi, mullionColor: PAL.woodDeep, sill: P.thorsenHi, cols: 3, rows: 2,
  });
  // Upstairs bay w/ warm crimson curtains visible (`front_01.jpg`)
  drawCustomWindow(ctx, nctx, h1X + 40, h1Y + 10, 26, 14, {
    frame: P.thorsenHi, mullionColor: PAL.woodDeep, sill: P.thorsenHi,
    glassTop: '#6b2029', glassMid: '#a63844', glassHi: '#d45f6b', cols: 3, rows: 1,
  });
  drawCustomWindow(ctx, nctx, h1X + 74, h1Y + 10, 24, 15, {
    frame: P.thorsenHi, mullionColor: PAL.woodDeep, sill: P.thorsenHi, cols: 3, rows: 2,
  });
  drawCustomWindow(ctx, nctx, h1X + 74, h1Y + 38, 26, 22, {
    frame: P.thorsenHi, mullionColor: PAL.woodDeep, sill: P.thorsenHi, cols: 2, rows: 2,
  });

  // Cantilevered Craftsman entry canopy w/ patina roof + rainbow STAINED-GLASS "SIGMA PHI" door (`side_01.jpg`!)
  const d1X = h1X + 43;
  const d1Y = h1Y + 38;
  rect(ctx, d1X - 6, d1Y - 6, 32, 4, PAL.patinaMid);
  rect(ctx, d1X - 6, d1Y - 6, 32, 1, PAL.patinaHi);
  rect(ctx, d1X - 5, d1Y - 2, 30, 3, PAL.outWood);
  box(ctx, d1X, d1Y + 2, 20, 30, PAL.woodLight, PAL.outWood);
  // Stained-glass iridescent turquoise/gold/pink transom (`side_01.jpg`!)
  rect(ctx, d1X + 2, d1Y + 4, 16, 8, '#36b5b0');
  rect(ctx, d1X + 4, d1Y + 5, 4, 3, PAL.calGoldHi);
  rect(ctx, d1X + 10, d1Y + 7, 5, 3, PAL.flowerPink);
  rect(ctx, d1X + 6, d1Y + 9, 4, 2, '#62e088');
  rect(nctx, d1X + 2, d1Y + 4, 16, 8, PAL.winNightHi);
  // Brass "ΣΦ" plaque & warm doorway glow
  rect(ctx, d1X + 4, d1Y + 14, 12, 4, PAL.bronzeHi);
  drawSoftGlow(nctx, d1X + 10, d1Y + 18, 16, 12, PAL.winNightHi, 0.72);

  // Signature terraced CLINKER-BRICK retaining walls & lush autumn foliage (`front_01.jpg`!)
  box(ctx, h1X - 2, oy + fh - 32, h1W + 4, 26, PAL.brickMid, PAL.outBrick);
  drawBrickWall(ctx, h1X - 1, oy + fh - 31, h1W + 2, 24, 'red', 1118);
  rect(ctx, h1X - 2, oy + fh - 32, h1W + 4, 2, PAL.brickHi);
  drawIvyCluster(ctx, h1X + 6, oy + fh - 38, 30, 12, 1122, true);
  drawIvyCluster(ctx, h1X + 66, oy + fh - 38, 34, 12, 1123, false);

  // Integrated West Piedmont Brick Entry Gate & Steps aligned directly to `b.doorTile` (`(149, 106)`)!
  box(ctx, ox - 4, westDoorY - 11, 13, 22, PAL.brickMid, PAL.outBrick);
  drawStairs(ctx, ox - 4, westDoorY - 6, 13, 4, {
    orientation: 'vertical', stepDepth: 3, treadHi: PAL.brickHi, treadLight: PAL.graniteLight, riser: PAL.brickDark,
  });
  drawSignboard(ctx, nctx, ox - 5, westDoorY - 19, 24, 7, 'ROW', PAL.calBlue, PAL.calGoldHi, PAL.outSlate, true);
  drawSoftGlow(nctx, ox + 2, westDoorY, 10, 10, PAL.winNightHi, 0.68);

  /* --- 11B. EAST MANSION: NEOCLASSICAL TURRET GREEK MANSION (`street_01.jpg` + Piedmont Columns!) --- */
  const h2X = ox + 118;
  const h2W = fw - 120; // 104 px
  const h2Y = oy + 6;
  const h2H = fh - 16;

  // Main gabled roof behind turret
  drawCustomHipRoof(ctx, h2X + 18, oy - 18, h2W - 16, 24, {
    hi: P.fcRoofHi, light: P.fcRoofHi, mid: P.fcRoofMid, dark: P.fcRoofDark, outline: PAL.outWood,
  }, 10);
  // Classic conical brown-shingle round corner TURRET seated snugly onto stone facade (`street_01.jpg`!)
  const turCx = h2X + 20;
  for (let row = 0; row < 28; row++) {
    const t = row / 27;
    const hw = Math.max(1, Math.round(Math.pow(t, 0.72) * 19));
    const py = oy - 22 + row;
    rect(ctx, turCx - hw, py, hw * 2 + 1, 1, (row % 3 === 0) ? P.fcRoofDark : P.fcRoofMid);
    px(ctx, turCx - hw - 1, py, PAL.outWood);
    px(ctx, turCx + hw + 1, py, PAL.outWood);
    if (hw >= 3) px(ctx, turCx - Math.floor(hw * 0.5), py, P.fcRoofHi);
  }
  rect(ctx, turCx - 20, oy + 5, 41, 2, PAL.outWood);

  // Pale stone-block facade w/ rusticated basement (`street_01.jpg`)
  box(ctx, h2X, h2Y, h2W, h2H, PAL.graniteLight, PAL.outStone);
  drawGraniteWall(ctx, h2X + 1, h2Y + 1, h2W - 2, h2H - 2, 1140);
  drawEavesShadow(ctx, h2X + 1, h2Y + 1, h2W - 2, 3);

  // Curved turret bay windows (`street_01.jpg`)
  for (const twx of [h2X + 6, h2X + 17, h2X + 28]) {
    drawCustomWindow(ctx, nctx, twx, h2Y + 8, 8, 16, {
      frame: PAL.woodDark, mullionColor: PAL.creamHi, sill: PAL.graniteDark, cols: 1, rows: 2,
    });
  }
  // Grand White Neoclassical 4-Column Greek-Row Front Porch + Triangular Pediment
  const porX = h2X + 42;
  const porW = 54;
  const porY = h2Y + 30;
  drawPediment(ctx, porX + (porW >> 1), porY - 16, porW + 4, 15, {
    trim: '#ffffff', fill: PAL.creamMid, shadow: PAL.graniteDark, outline: PAL.outStone,
  });
  drawSignboard(ctx, nctx, porX + 11, porY - 6, 32, 8, 'GREEK', PAL.calBlue, PAL.calGoldHi, PAL.outSlate, true);
  // 4 White fluted neoclassical columns flanking grand entry down to ground plinth!
  for (const colX of [porX + 2, porX + 14, porX + porW - 19, porX + porW - 7]) {
    drawColumn(ctx, colX, porY + 2, 5, h2H - 36, {
      hi: '#ffffff', light: PAL.creamHi, mid: PAL.creamMid, dark: PAL.graniteDark, outline: PAL.outStone, order: 'ionic',
    });
  }
  // Upper porch transom window + grand ground-level front door meeting steps cleanly!
  drawCustomWindow(ctx, nctx, porX + 21, porY + 12, 14, 14, {
    frame: PAL.graniteHi, mullionColor: PAL.outWood, sill: PAL.graniteDark, cols: 2, rows: 2,
  });
  drawDoor(ctx, nctx, porX + 21, oy + fh - 38, 14, 24, {
    frame: PAL.outWood, panel: PAL.calBlue, glass: true, doubleDoor: true, steps: true,
  });
  // Lower arched turret window
  drawArchedWindow(ctx, nctx, h2X + 12, h2Y + 46, 16, 26, {
    frame: PAL.graniteHi, sill: PAL.graniteDark,
  });
  // Festive porch Edison string lights glowing warmly at night!
  drawStringLights(ctx, nctx, h1X + 48, oy + 52, h2X + 94, oy + 54, 7, 10, PAL.winNightCore);
  drawSoftGlow(nctx, porX + 28, oy + fh - 26, 20, 14, PAL.winNightHi, 0.70);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 12. DWINELLE HALL (`dwinelle_hall`)
 *     Footprint: (69, 74, 11, 7) -> 176x112 px | doorTile: (74, 81) South Center
 *     1952 Stripped Classical / Post-War Modernist staggered split-level maze!
 * ========================================================================== */

function bakeDwinelleHall(b) {
  const g = makeBuildingCanvases(b, 46, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = ox + ((b.doorTile?.x ?? (b.tx + 5)) - b.tx) * T + 8;

  drawGroundShadow(ctx, ox - 5, oy + fh - 12, fw + 10, 16, 0.28);

  // --- 12A. STAGGERED SPLIT-LEVEL WINGS (Left 5-story tall wing, Center Recessed Ishi Court Bridge, Right Half-Floor-Offset Wing!) ---
  const leftW = 62;
  const rightW = 60;
  const midX = ox + leftW;
  const midW = fw - leftW - rightW; // 54 px recessed center courtyard bridge

  // Recessed Center Bridge & Rooftop Mechanical Penthouse
  box(ctx, midX - 2, oy - 16, midW + 4, fh + 12, P.dwinMid, PAL.outStone);
  drawConcreteWall(ctx, midX - 1, oy - 15, midW + 2, fh + 10, {
    hi: P.dwinHi, light: P.dwinLight, mid: P.dwinMid, dark: P.dwinDark, panelH: 10, panelW: 14, seed: 1201,
  });
  // Thin terracotta-brown roof parapet trim on center bridge
  rect(ctx, midX - 3, oy - 18, midW + 6, 3, P.dwinDark);
  rect(ctx, midX - 2, oy - 17, midW + 4, 1, P.dwinHi);
  // Center bridge ribbon windows + "DWINELLE" carved frieze
  drawCustomWindow(ctx, nctx, midX + 5, oy - 8, midW - 10, 12, {
    frame: P.dwinDark, mullionColor: P.dwinHi, sill: P.dwinHi, cols: 5, rows: 1,
  });
  drawCustomWindow(ctx, nctx, midX + 5, oy + 12, midW - 10, 12, {
    frame: P.dwinDark, mullionColor: P.dwinHi, sill: P.dwinHi, cols: 5, rows: 1,
  });
  // Spandrel green-slate accent panels
  rect(ctx, midX + 5, oy + 4, midW - 10, 6, P.dwinSpandrel);
  rect(ctx, midX + 5, oy + 24, midW - 10, 6, P.dwinSpandrel);

  // LEFT TALL WING (5 stories — classic flat warm-beige concrete + long horizontal window ribbons!)
  const lTopY = oy - 32;
  const lH = fh + 28;
  box(ctx, ox, lTopY, leftW, lH, P.dwinLight, PAL.outStone);
  drawConcreteWall(ctx, ox + 1, lTopY + 1, leftW - 2, lH - 2, {
    hi: P.dwinHi, light: P.dwinLight, mid: P.dwinMid, dark: P.dwinDark, panelH: 12, panelW: 15, seed: 1210,
  });
  drawCornice(ctx, ox - 2, lTopY - 3, leftW + 4, 4, {
    hi: P.dwinHi, mid: P.dwinLight, dark: P.dwinDark, outline: PAL.outStone, dentils: false,
  });
  // 4 stacked horizontal ribbon window bands on Left Wing (aligned on standard floors!)
  for (let fl = 0; fl < 4; fl++) {
    const wy = lTopY + 10 + fl * 28;
    rect(ctx, ox + 5, wy + 13, leftW - 10, 5, P.dwinSpandrel);
    drawCustomWindow(ctx, nctx, ox + 5, wy, leftW - 10, 13, {
      frame: PAL.charcoalHi, mullionColor: P.dwinHi, sill: P.dwinHi, cols: 5, rows: 2,
      lit: (fl !== 1),
    });
  }

  // RIGHT STAGGERED HALF-LEVEL WING (Visibly shifted +12px down — capturing Dwinelle's infamous maze floors!)
  const rX = ox + fw - rightW;
  const rTopY = oy - 20;
  const rH = fh + 16;
  box(ctx, rX, rTopY, rightW, rH, P.dwinLight, PAL.outStone);
  drawConcreteWall(ctx, rX + 1, rTopY + 1, rightW - 2, rH - 2, {
    hi: P.dwinHi, light: P.dwinLight, mid: P.dwinMid, dark: P.dwinDark, panelH: 12, panelW: 15, seed: 1220,
  });
  drawCornice(ctx, rX - 2, rTopY - 3, rightW + 4, 4, {
    hi: P.dwinHi, mid: P.dwinLight, dark: P.dwinDark, outline: PAL.outStone, dentils: false,
  });
  // Split-level glass stairwell tower on inner edge of Right Wing showing staggered stairs!
  box(ctx, rX + 4, rTopY + 8, 12, rH - 18, PAL.winDayDark, PAL.outSlate);
  for (let sy = rTopY + 16; sy < rTopY + rH - 16; sy += 14) {
    drawLine(ctx, rX + 5, sy, rX + 14, sy + 9, P.dwinHi);
    rect(nctx, rX + 5, sy - 4, 10, 10, PAL.winNightMid);
  }
  // Mismatched right-wing horizontal ribbon windows
  for (let fl = 0; fl < 4; fl++) {
    const wy = rTopY + 12 + fl * 26;
    rect(ctx, rX + 20, wy + 12, rightW - 25, 4, P.dwinSpandrel);
    drawCustomWindow(ctx, nctx, rX + 20, wy, rightW - 25, 12, {
      frame: PAL.charcoalHi, mullionColor: P.dwinHi, sill: P.dwinHi, cols: 4, rows: 2,
      lit: (fl !== 2),
    });
  }

  // --- 12B. RECESSED PLAZA ENTRANCE, "DWINELLE" LINTEL & CONFUSING LEVEL PLAQUES (`doorTile: (74, 81)`) ---
  const entY = oy + fh - 44;
  // Projecting modern concrete entry canopy over triple glass doors
  box(ctx, doorCx - 25, entY, 50, 9, P.dwinHi, PAL.outStone);
  drawCenteredPixelText(ctx, 'DWINELLE', doorCx - 24, entY + 2, 48, '#4f4a40', 1);
  drawEavesShadow(ctx, doorCx - 24, entY + 9, 48, 3);
  // Recessed dark lobby & triple glass doors aligned directly to `doorCx = ox + 88`
  box(ctx, doorCx - 22, entY + 11, 44, 24, '#252c33', PAL.outSlate);
  drawDoor(ctx, nctx, doorCx - 10, entY + 14, 20, 20, {
    frame: PAL.charcoalHi, panel: '#324d63', glass: true, doubleDoor: true, steps: false,
  });
  // Flanking cheeky split-level plaques ("L1" left / "D2" right — classic Dwinelle level maze!)
  drawSignboard(ctx, nctx, ox + leftW - 14, entY + 14, 13, 7, 'L1', P.dwinSpandrel, PAL.creamHi, PAL.outSlate, false);
  drawSignboard(ctx, nctx, rX + 2, entY + 14, 13, 7, 'D2', P.dwinSpandrel, PAL.calGoldHi, PAL.outSlate, false);

  drawStairs(ctx, doorCx - 20, oy + fh - 10, 40, 4, {
    stepDepth: 3, treadHi: P.dwinHi, treadLight: P.dwinMid, riser: P.dwinDark, cheekWalls: true,
  });
  drawSoftGlow(nctx, doorCx, entY + 24, 22, 12, PAL.winNightHi, 0.72);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 13. BAUER WURSTER HALL (`wurster_hall`)
 *     Footprint: (113, 91, 9, 8) -> 144x128 px | doorTile: (117, 99) South Center
 *     1964 Raw Brutalist Concrete Tower w/ Iconic Cantilevered Sun-Hoods!
 * ========================================================================== */

function bakeWursterHall(b) {
  const g = makeBuildingCanvases(b, 64, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = ox + ((b.doorTile?.x ?? (b.tx + 4)) - b.tx) * T + 8;

  drawGroundShadow(ctx, ox - 5, oy + fh - 14, fw + 10, 18, 0.32);

  // --- 13A. SOARING 9-STORY ASYMMETRIC BRUTALIST STUDIO TOWER (Left/Center: ox+6..ox+98) ---
  const twX = ox + 6;
  const twW = 86;
  const twTopY = oy - 54;
  const twH = fh + 48;

  // Signature cantilevered raw-concrete rooftop eyebrow & stair tower penthouse!
  box(ctx, twX + 4, twTopY - 8, 22, 10, P.wurstMid, PAL.outStone);
  rect(ctx, twX + 6, twTopY - 6, 18, 4, P.wurstDeep);
  box(ctx, twX - 4, twTopY, twW + 8, 6, P.wurstHi, PAL.outStone);
  rect(ctx, twX - 3, twTopY + 1, twW + 6, 2, '#ded9cf');
  drawEavesShadow(ctx, twX - 2, twTopY + 6, twW + 4, 4);

  // Main tower rough board-formed raw concrete body
  box(ctx, twX, twTopY + 6, twW, twH - 6, P.wurstLight, PAL.outStone);
  drawConcreteWall(ctx, twX + 1, twTopY + 7, twW - 2, twH - 8, {
    hi: P.wurstHi, light: P.wurstLight, mid: P.wurstMid, dark: P.wurstDark, panelH: 10, panelW: 14, seed: 1301,
  });

  // 7 STAGGERED FLOORS OF ICONIC CANTILEVERED CONCRETE SUN-HOODS / PRECAST BOXES!
  for (let fl = 0; fl < 6; fl++) {
    const fy = twTopY + 14 + fl * 20;
    // Deep recessed dark-glass studio ribbon tucked inside concrete overhang
    rect(ctx, twX + 6, fy + 4, twW - 12, 10, '#222a33');
    // Late-night architecture studio glow under staggered floors!
    const litLeft = (fl % 2 === 0 || fl === 5);
    const litRight = (fl % 3 !== 1);
    if (litLeft) {
      rect(nctx, twX + 8, fy + 5, 34, 8, PAL.winNightMid);
      rect(nctx, twX + 10, fy + 7, 30, 5, PAL.winNightHi);
    }
    if (litRight) {
      rect(nctx, twX + 46, fy + 5, 32, 8, PAL.winNightHi);
      rect(nctx, twX + 48, fy + 7, 28, 4, PAL.winNightCore);
    }
    // Vertical concrete mullions & precast cantilevered sun-shelf eyebrow hoods!
    for (let mx = twX + 18; mx < twX + twW - 10; mx += 16) {
      rect(ctx, mx, fy + 4, 2, 10, P.wurstMid);
    }
    // Bold staggered projecting concrete sun-hood ledges jutting outward!
    const hoodOff = (fl & 1) === 0 ? -3 : 1;
    box(ctx, twX + 4 + hoodOff, fy, twW - 8, 5, P.wurstHi, PAL.outStone);
    rect(ctx, twX + 5 + hoodOff, fy + 1, twW - 10, 1, '#e3dfd5');
    drawEavesShadow(ctx, twX + 5 + hoodOff, fy + 5, twW - 10, 4);
    // Heavy raw concrete sill beam below glass
    rect(ctx, twX + 5, fy + 14, twW - 10, 2, P.wurstDark);
  }

  // --- 13B. STEPPED ASYMMETRIC RIGHT WING & CONCRETE STAIRCORE (`ox+90..ox+142`) ---
  const rX = ox + 90;
  const rW = fw - 92; // 52 px
  const rTopY = oy - 6;
  const rH = fh + 2;
  box(ctx, rX, rTopY, rW, rH, P.wurstMid, PAL.outStone);
  drawConcreteWall(ctx, rX + 1, rTopY + 1, rW - 2, rH - 2, {
    hi: P.wurstHi, light: P.wurstLight, mid: P.wurstMid, dark: P.wurstDark, panelH: 10, panelW: 12, seed: 1325,
  });
  // Cantilevered brutalist concrete sun-hoods on lower studio wing
  for (let fl = 0; fl < 4; fl++) {
    const fy = rTopY + 10 + fl * 24;
    rect(ctx, rX + 6, fy + 5, rW - 12, 11, '#222a33');
    if (fl !== 1) {
      rect(nctx, rX + 8, fy + 6, rW - 16, 9, PAL.winNightMid);
    }
    box(ctx, rX + 3, fy, rW - 6, 5, P.wurstHi, PAL.outStone);
    drawEavesShadow(ctx, rX + 4, fy + 5, rW - 8, 4);
  }

  // --- 13C. GROUND-LEVEL "ARK" COURTYARD CONCRETE ARCADE & ENTRANCE (`doorTile: (117, 99)`) ---
  const arcY = oy + fh - 36;
  // Heavy brutalist concrete pier arcade across ground level
  box(ctx, ox + 6, arcY, fw - 12, 32, '#2d3033', PAL.outStone);
  for (const px0 of [ox + 8, ox + 36, ox + 96, ox + fw - 18]) {
    box(ctx, px0, arcY, 8, 32, P.wurstLight, PAL.outStone);
    rect(ctx, px0 + 1, arcY + 1, 2, 30, P.wurstHi);
  }
  // Etched raw concrete "WURSTER" header beam above entrance
  box(ctx, doorCx - 24, arcY - 6, 48, 8, P.wurstHi, PAL.outStone);
  drawCenteredPixelText(ctx, 'WURSTER', doorCx - 23, arcY - 4, 46, P.wurstDeep, 1);
  drawDoor(ctx, nctx, doorCx - 11, arcY + 8, 22, 22, {
    frame: P.wurstDeep, panel: '#324454', glass: true, doubleDoor: true, steps: true,
  });
  drawSoftGlow(nctx, doorCx, arcY + 20, 20, 12, PAL.winNightHi, 0.72);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 14. EVANS HALL (`evans_hall`)
 *     Footprint: (105, 37, 10, 7) -> 160x112 px | doorTile: (110, 44) South Center-Right
 *     1971 Monolithic 10-Story Greenish-Beige Brutalist Math/Stats High-Rise!
 * ========================================================================== */

function bakeEvansHall(b) {
  const g = makeBuildingCanvases(b, 68, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = ox + ((b.doorTile?.x ?? (b.tx + 5)) - b.tx) * T + 8;

  drawGroundShadow(ctx, ox - 5, oy + fh - 12, fw + 10, 16, 0.32);

  // --- 14A. TOWERING MONOLITHIC PRECAST BEIGE-GREY HIGH-RISE SLAB (9 visible floors looming high!) ---
  const slabX = ox + 4;
  const slabW = fw - 8; // 152 px wide
  const topY = oy - 60;
  const slabH = fh + 56; // 168 px tall — unmistakable towering math fortress!

  // Rooftop mechanical block & utilitarian parapet lip
  box(ctx, slabX + 26, topY - 6, slabW - 52, 7, P.evansDark, PAL.outStone);
  box(ctx, slabX, topY, slabW, slabH, P.evansLight, PAL.outStone);
  drawConcreteWall(ctx, slabX + 1, topY + 1, slabW - 2, slabH - 2, {
    hi: P.evansHi, light: P.evansLight, mid: P.evansMid, dark: P.evansDark, panelH: 14, panelW: 16, seed: 1401,
  });
  // Characteristic subtle greenish-grey weathered concrete streaking along top & corners
  for (let col = slabX + 4; col < slabX + slabW - 4; col += 12) {
    rect(ctx, col, topY + 2, 3, 12, P.evansTint);
  }
  // Blank end stair/elevator shear walls flanking the stark window grid
  box(ctx, slabX, topY, 16, slabH, P.evansMid, PAL.outStone);
  box(ctx, slabX + slabW - 16, topY, 16, slabH, P.evansMid, PAL.outStone);
  rect(ctx, slabX + 2, topY + 2, 2, slabH - 4, P.evansHi);

  // STARK RELENTLESS 8-FLOOR × 9-COLUMN GRID OF DEEP-SET SMALL RECTANGULAR MATH OFFICE WINDOWS!
  const gridX = slabX + 20;
  const gridW = slabW - 40; // 112 px
  for (let fl = 0; fl < 8; fl++) {
    const wy = topY + 9 + fl * 15;
    // Heavy horizontal precast concrete floor beam
    rect(ctx, gridX - 3, wy - 2, gridW + 6, 2, P.evansHi);
    rect(ctx, gridX - 3, wy + 10, gridW + 6, 2, P.evansDark);
    for (let col = 0; col < 9; col++) {
      const wx = gridX + col * 12 + 1;
      // Deep-set narrow dark window recessed in vertical concrete fin ribs
      rect(ctx, wx - 1, wy, 10, 10, P.evansDark);
      rect(ctx, wx, wy + 1, 8, 8, '#232e38');
      px(ctx, wx + 1, wy + 7, '#4f6d82');
      // Subtle vertical concrete fin between every window
      rect(ctx, wx + 9, wy - 1, 2, 12, P.evansHi);
      // Night lighting: cool fluorescent math-office glow mixed w/ occasional warm study rooms!
      const h = hash2D(col, fl, 1414);
      if (h < 0.42) {
        const wCol = h < 0.26 ? '#cce6ff' : PAL.winNightMid;
        rect(nctx, wx, wy + 1, 8, 8, wCol);
        rect(nctx, wx + 1, wy + 2, 6, 5, h < 0.26 ? '#edf7ff' : PAL.winNightHi);
      }
    }
  }

  // --- 14B. RECESSED BRUTALIST GROUND BREEZEWAY, COLORFUL SUN-SAIL & "EVANS HALL" ENTRY (`doorTile: (110, 44)`) ---
  const baseY = oy + fh - 38;
  box(ctx, slabX + 16, baseY, slabW - 32, 34, '#363a3e', PAL.outStone);
  // Heavy concrete pilotis supporting the monolithic slab above
  for (const px0 of [slabX + 18, slabX + 46, slabX + 108, slabX + slabW - 24]) {
    box(ctx, px0, baseY, 7, 34, P.evansLight, PAL.outStone);
  }
  // Modern playful blue/gold campus sun-sail accent outside basement courtyard!
  drawLine(ctx, slabX + 25, baseY + 6, slabX + 46, baseY + 12, PAL.calGoldHi);
  rect(ctx, slabX + 26, baseY + 8, 18, 4, PAL.calBlueHi);
  // Crisp "EVANS HALL" concrete slab lintel & recessed glass doors aligned to `doorCx`
  box(ctx, doorCx - 24, baseY - 5, 48, 8, P.evansHi, PAL.outStone);
  drawCenteredPixelText(ctx, 'EVANS HALL', doorCx - 23, baseY - 3, 46, '#3e423d', 1);
  drawDoor(ctx, nctx, doorCx - 10, baseY + 10, 20, 22, {
    frame: PAL.charcoalHi, panel: '#2b3f52', glass: true, doubleDoor: true, steps: true, warmColor: '#d9eeff',
  });
  drawSoftGlow(nctx, doorCx, baseY + 22, 18, 11, '#cde6ff', 0.70);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 15. CALIFORNIA HALL (`california_hall`)
 *     Footprint: (63, 59, 9, 6) -> 144x96 px | doorTile: (67, 65) South Center
 *     John Galen Howard 1905 Beaux-Arts Sierra Granite + Terracotta Hip Roof!
 * ========================================================================== */

function bakeCaliforniaHall(b) {
  const g = makeBuildingCanvases(b, 44, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + ((b.doorTile?.x ?? (b.tx + 4)) - b.tx) * T + 8; // ox + 72 (exact center!)

  drawGroundShadow(ctx, ox - 4, oy + fh - 12, fw + 8, 16, 0.28);

  // --- 15A. STEEP TERRACOTTA MISSION BARREL-TILE HIP ROOF + COPPER RIDGE SKYLIGHT ---
  const roofY = oy - 28;
  drawTiledRoof(ctx, ox - 4, roofY, fw + 8, 28, 'terracotta', 14);
  // Pale weathered patina-green copper roof skylight ridge
  box(ctx, cx - 26, roofY + 4, 52, 6, PAL.patinaMid, PAL.outBronze);
  rect(ctx, cx - 24, roofY + 5, 48, 2, PAL.patinaHi);
  nctx.save();
  nctx.globalAlpha = 0.55;
  rect(nctx, cx - 24, roofY + 5, 48, 3, PAL.winNightHi);
  nctx.restore();

  // --- 15B. BEAUX-ARTS WHITE SIERRA GRANITE FACADE + CLASSICAL CORNICE ---
  const wallY = oy;
  const wallH = fh - 4;
  box(ctx, ox, wallY, fw, wallH, PAL.graniteLight, PAL.outStone);
  drawGraniteWall(ctx, ox + 1, wallY + 1, fw - 2, wallH - 2, 1505);
  drawCornice(ctx, ox - 3, wallY - 1, fw + 6, 6, {
    hi: '#ffffff', mid: PAL.graniteHi, dark: PAL.graniteDark, outline: PAL.outStone, dentils: true,
  });

  // --- 15C. 7 TALL SECOND-STORY ARCHED BEAUX-ARTS WINDOWS FRAMED BY IONIC PILASTERS ---
  const winY = wallY + 11;
  const winCount = 7;
  const stride = 18;
  const startX = cx - Math.floor(((winCount - 1) * stride + 10) * 0.5);
  for (let i = 0; i < winCount; i++) {
    const wx = startX + i * stride;
    drawArchedWindow(ctx, nctx, wx, winY, 11, 28, {
      frame: PAL.graniteHi, sill: PAL.graniteDark, keystone: '#ffffff',
      lit: true, warmColor: PAL.winNightMid,
    });
    // Classical stone balustrade rail beneath each tall arched window
    rect(ctx, wx, winY + 29, 11, 3, PAL.graniteLight);
    for (let bx = wx + 1; bx < wx + 10; bx += 2) {
      px(ctx, bx, winY + 30, PAL.graniteDark);
    }
    // Engaged Ionic pilasters separating arched bays
    if (i < winCount - 1) {
      drawColumn(ctx, wx + 12, winY - 1, 4, 34, {
        hi: '#ffffff', light: PAL.graniteHi, mid: PAL.graniteMid, dark: PAL.graniteDark, outline: PAL.outStone, order: 'ionic',
      });
    }
  }

  // --- 15D. RUSTICATED GROUND STORY, CHISELED "CALIFORNIA" BELT COURSE & ARCHED ENTRY (`doorTile: (67, 65)`) ---
  const beltY = wallY + 46;
  rect(ctx, ox, beltY, fw, 4, PAL.graniteHi);
  rect(ctx, ox, beltY + 4, fw, 1, PAL.graniteDark);
  // Subtle rusticated ground stone courses
  for (let ry = beltY + 9; ry < oy + fh - 6; ry += 6) {
    rect(ctx, ox + 1, ry, fw - 2, 1, PAL.graniteDark);
  }
  // Ground floor classical rectangular windows flanking entry
  for (const gx of [ox + 12, ox + 32, ox + fw - 44, ox + fw - 24]) {
    drawCustomWindow(ctx, nctx, gx, beltY + 10, 12, 20, {
      frame: PAL.graniteHi, mullionColor: PAL.outStone, sill: PAL.graniteDark, cols: 2, rows: 3,
    });
  }
  // Monumental arched Sierra granite portal & double bronze doors aligned to `cx` (`doorTile: (67, 65)`)
  drawStoneArch(ctx, nctx, cx, beltY + 7, 11, 22, {
    bg: '#23201d', voussoir: '#ffffff', voussoirDark: PAL.graniteDark, litNight: true, nightAlpha: 0.72,
  });
  drawDoor(ctx, nctx, cx - 8, beltY + 17, 16, 22, {
    frame: PAL.outWood, panel: PAL.woodDark, glass: true, doubleDoor: true, steps: false,
  });
  drawStairs(ctx, cx - 15, oy + fh - 10, 30, 4, {
    stepDepth: 3, treadHi: '#ffffff', treadLight: PAL.graniteLight, riser: PAL.graniteDark, cheekWalls: true,
  });
  drawSoftGlow(nctx, cx, oy + fh - 14, 18, 12, PAL.winNightHi, 0.74);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 16. ZELLERBACH HALL (`zellerbach_hall`)
 *     Footprint: (58, 92, 10, 7) -> 160x112 px | doorTile: (63, 99) South Center
 *     1968 Lower Sproul Performing Arts Auditorium: Pleated Concrete + Glass Lobby!
 * ========================================================================== */

function bakeZellerbachHall(b) {
  const g = makeBuildingCanvases(b, 48, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = ox + ((b.doorTile?.x ?? (b.tx + 5)) - b.tx) * T + 8;

  drawGroundShadow(ctx, ox - 5, oy + fh - 12, fw + 10, 16, 0.30);

  // --- 16A. FLY-TOWER STAGE HOUSE & UPPER PLEATED CONCRETE AUDITORIUM DRUM ---
  const topY = oy - 36;
  // Tall recessed stage fly-tower rising behind center auditorium
  box(ctx, ox + 26, topY - 8, fw - 52, 12, P.pavMid, PAL.outStone);
  rect(ctx, ox + 28, topY - 6, fw - 56, 2, P.pavHi);

  // Main upper pleated board-formed concrete auditorium block
  const drumH = 66;
  box(ctx, ox, topY, fw, drumH, P.pavLight, PAL.outStone);
  // Signature repeating vertical pleated precast concrete fins catching light & shadow!
  for (let fx = ox + 4; fx < ox + fw - 4; fx += 7) {
    rect(ctx, fx, topY + 3, 3, drumH - 6, P.pavHi);
    rect(ctx, fx + 3, topY + 3, 2, drumH - 6, P.pavMid);
    rect(ctx, fx + 5, topY + 3, 2, drumH - 6, P.pavDark);
  }
  // Clean projecting top roof fascia cap
  box(ctx, ox - 3, topY - 2, fw + 6, 5, '#f2eee4', PAL.outStone);
  drawEavesShadow(ctx, ox, topY + 3, fw, 3);

  // Night architectural uplighting glowing up the pleated auditorium fins!
  nctx.save();
  nctx.globalAlpha = 0.28;
  for (let fx = ox + 12; fx < ox + fw - 12; fx += 21) {
    pixelEllipse(nctx, fx, topY + drumH - 12, 7, 16, PAL.winNightMid, 0.30);
  }
  nctx.restore();

  // --- 16B. SWEEPING CANTILEVERED PLAZA CANOPY + BACKLIT "ZELLERBACH" MARQUEE ---
  const canY = topY + drumH - 2;
  box(ctx, ox - 5, canY, fw + 10, 11, P.pavTrussDark, PAL.outSlate);
  rect(ctx, ox - 5, canY, fw + 10, 2, '#eef0f2');
  // Illuminated Cal Performances gold-on-navy "ZELLERBACH" marquee strip!
  drawSignboard(ctx, nctx, ox + 30, canY + 2, fw - 60, 8, 'ZELLERBACH', PAL.calBlueDark, PAL.calGoldHi, PAL.calGold, true);
  drawEavesShadow(ctx, ox - 2, canY + 11, fw + 4, 4);

  // --- 16C. EXPANSIVE DOUBLE-HEIGHT GLAZED LOBBY REVEALING WARM CHANDELIERS (`doorTile: (63, 99)`) ---
  const lobY = canY + 11;
  const lobH = oy + fh - lobY - 8;
  box(ctx, ox + 2, lobY, fw - 4, lobH, P.pavLight, PAL.outStone);

  // Wide floor-to-ceiling bronze-mullioned performing arts lobby glass
  const glX = ox + 16;
  const glW = fw - 32;
  box(ctx, glX, lobY + 2, glW, lobH - 4, '#243647', PAL.outSlate);
  // Warm interior theater lobby ceiling & glowing chandeliers visible inside glass!
  rect(ctx, glX + 2, lobY + 3, glW - 4, 7, '#4f4234');
  for (let gx = glX + 16; gx < glX + glW - 6; gx += 16) {
    rect(ctx, gx, lobY + 2, 1, lobH - 4, P.pavTrussMid);
  }
  rect(ctx, glX + 1, lobY + 22, glW - 2, 1, P.pavTrussMid);
  // Glowing crystal lobby chandeliers + crisp dark mullions re-stamped over night showtime glow!
  nctx.save();
  nctx.globalAlpha = 0.80;
  rect(nctx, glX + 2, lobY + 3, glW - 4, lobH - 6, PAL.winNightMid);
  rect(nctx, glX + 4, lobY + 14, glW - 8, lobH - 20, PAL.winNightHi);
  for (let gx = glX + 16; gx < glX + glW - 6; gx += 16) {
    rect(nctx, gx, lobY + 2, 1, lobH - 4, PAL.outWarm);
  }
  rect(nctx, glX + 1, lobY + 22, glW - 2, 1, PAL.outWarm);
  nctx.restore();
  for (let cx0 = glX + 14; cx0 < glX + glW - 10; cx0 += 24) {
    rect(ctx, cx0, lobY + 6, 5, 4, PAL.calGoldHi);
    drawSoftGlow(nctx, cx0 + 2, lobY + 8, 10, 7, PAL.winNightCore, 0.78);
  }

  // Colorful Cal Performances show poster display cases flanking glass lobby!
  for (const [px0, pCol] of [[ox + 4, PAL.awningRedHi], [ox + fw - 13, PAL.calBlueHi]]) {
    box(ctx, px0, lobY + 12, 9, 18, pCol, PAL.outDark);
    rect(ctx, px0 + 2, lobY + 14, 5, 6, PAL.calGoldHi);
    rect(nctx, px0 + 1, lobY + 13, 7, 16, PAL.winNightHi);
  }

  // Main double lobby doors & sweeping theater stairs aligned directly to `doorCx = ox + 88`
  drawDoor(ctx, nctx, doorCx - 12, lobY + lobH - 22, 24, 20, {
    frame: P.pavTrussDark, panel: '#3b4e61', glass: true, doubleDoor: true, steps: false,
  });
  drawStairs(ctx, doorCx - 28, oy + fh - 10, 56, 4, {
    stepDepth: 3, treadHi: P.pavHi, treadLight: P.pavMid, riser: P.pavDark, cheekWalls: true,
  });
  drawSoftGlow(nctx, doorCx, oy + fh - 12, 26, 12, PAL.winNightHi, 0.65);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 17. PIMENTEL HALL & CHEMISTRY PLAZA (`chemistry_plaza`)
 *     Footprint: (120, 56, 9, 6) -> 144x96 px | doorTile: (124, 62) South Center
 *     1964 Iconic Circular Fluted Concrete Lecture Dome + 16-Element Periodic Table!
 * ========================================================================== */

function bakeChemistryPlaza(b) {
  const g = makeBuildingCanvases(b, 44, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + ((b.doorTile?.x ?? (b.tx + 4)) - b.tx) * T + 8; // ox + 72 (exact center!)

  drawGroundShadow(ctx, ox - 4, oy + fh - 14, fw + 8, 18, 0.30);

  // --- 17A. STEPPED GRANITE CHEMISTRY PLAZA PODIUM ---
  const podY = oy + fh - 30;
  box(ctx, ox, podY, fw, 26, PAL.graniteMid, PAL.outStone);
  drawGraniteWall(ctx, ox + 1, podY + 1, fw - 2, 24, 1701);
  rect(ctx, ox - 1, podY - 1, fw + 2, 3, PAL.graniteHi);

  // --- 17B. ICONIC CIRCULAR FLUTED CONCRETE LECTURE DRUM (PIMENTEL HALL!) ---
  const drumRx = 62;
  const drumRy = 22;
  const drumTopY = oy - 8;
  const drumH = 56;

  // Curved vertical fluted concrete cylinder drum
  fastEllipse(ctx, cx, drumTopY + drumH + 1, drumRx + 1, drumRy + 1, PAL.outStone);
  for (let row = drumH; row >= 0; row--) {
    const ry = drumTopY + row;
    rect(ctx, cx - drumRx - 1, ry, 1, 1, PAL.outStone);
    rect(ctx, cx + drumRx + 1, ry, 1, 1, PAL.outStone);
    const tone = row > drumH - 5 ? P.pavDark : row < 4 ? P.pavHi : P.pavLight;
    fastEllipse(ctx, cx, ry, drumRx, drumRy, tone);
  }
  // Bold vertical sculptural concrete ribs/flutes wrapping around the circular lecture drum!
  const ribCount = 17;
  for (let i = 0; i < ribCount; i++) {
    const ang = Math.PI * (0.06 + (i / (ribCount - 1)) * 0.88); // Front hemisphere!
    const rx = Math.round(cx + Math.cos(ang) * (drumRx - 2));
    const frontY = Math.round(drumTopY + Math.sin(ang) * drumRy);
    const isSunlit = Math.cos(ang) < 0.1;
    rect(ctx, rx - 1, frontY + 2, 2, drumH - 2, isSunlit ? '#f2eee4' : P.pavMid);
    rect(ctx, rx + 1, frontY + 2, 1, drumH - 2, P.pavDark);
  }

  // Clerestory recessed shadow ring + shallow domed circular concrete cap!
  fastEllipse(ctx, cx, drumTopY + 1, drumRx + 1, drumRy + 1, PAL.outStone);
  fastEllipse(ctx, cx, drumTopY, drumRx, drumRy, '#2b3b4a'); // Dark clerestory band!
  // Glowing laboratory cyan-white clerestory ring on nightCanvas!
  nctx.save();
  nctx.globalAlpha = 0.78;
  fastEllipse(nctx, cx, drumTopY, drumRx - 2, drumRy - 2, '#9ee6ff');
  nctx.restore();

  // Domed circular roof cap rising cleanly above clerestory
  for (let r = 0; r < 14; r++) {
    const frac = 1 - r * 0.055;
    const col = r < 2 ? P.pavDark : r < 8 ? P.pavLight : '#f5f2eb';
    fastEllipse(ctx, cx, drumTopY - 3 - Math.floor(r * 0.8), Math.round((drumRx + 2) * frac), Math.round((drumRy + 1) * frac), col);
  }
  // Central circular skylight oculus atop Pimentel dome
  fastEllipse(ctx, cx, drumTopY - 14, 16, 6, PAL.outBronze);
  fastEllipse(ctx, cx, drumTopY - 14, 14, 5, PAL.patinaHi);
  drawSoftGlow(nctx, cx, drumTopY - 14, 18, 8, '#a6e8ff', 0.65);

  // --- 17C. PERIODIC TABLE BANNER (16 BERKELEY ELEMENTS!) + RECESSED ENTRY AT `doorTile: (124, 62)` ---
  // Recessed glass vestibule & double doors centered at `cx = ox + 72`
  const entY = oy + fh - 38;
  box(ctx, cx - 18, entY - 4, 36, 6, P.pavHi, PAL.outStone);
  drawCenteredPixelText(ctx, 'PIMENTEL', cx - 18, entY - 3, 36, '#3e4246', 1);
  box(ctx, cx - 14, entY + 2, 28, 24, '#213140', PAL.outSlate);
  drawDoor(ctx, nctx, cx - 10, entY + 5, 20, 20, {
    frame: PAL.charcoalHi, panel: '#2b4d66', glass: true, doubleDoor: true, steps: false, warmColor: '#c2f0ff',
  });
  drawStairs(ctx, cx - 18, oy + fh - 12, 36, 4, {
    stepDepth: 3, treadHi: '#ffffff', treadLight: PAL.graniteLight, riser: PAL.graniteDark, cheekWalls: true,
  });

  // Colorful miniature PERIODIC TABLE display board on left plaza wing (Cal Gold highlights for Bk, Cf, Lr, Sg!)
  const ptX = ox + 6;
  const ptY = podY + 4;
  box(ctx, ptX, ptY, 34, 18, '#1b2b3d', PAL.outSlate);
  const elemCols = ['#5eb8ff', '#52d48f', '#ff9b52', PAL.calGoldHi];
  for (let er = 0; er < 4; er++) {
    for (let ec = 0; ec < 9; ec++) {
      if (er === 0 && ec > 0 && ec < 8) continue;
      if (er === 1 && ec > 1 && ec < 6) continue;
      const isBerkeley = (er === 3 && ec >= 3 && ec <= 6);
      rect(ctx, ptX + 3 + ec * 3, ptY + 3 + er * 3, 2, 2, isBerkeley ? PAL.calGoldHi : elemCols[(ec + er) % 3]);
    }
  }
  rect(nctx, ptX + 2, ptY + 2, 30, 14, '#70c8ff');
  drawSignboard(ctx, nctx, ox + fw - 38, podY + 7, 32, 10, '97 BK', PAL.calBlue, PAL.calGoldHi, PAL.outSlate, true);
  drawSoftGlow(nctx, cx, entY + 18, 22, 12, '#b8ecff', 0.72);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 18. BOWLES HALL (`bowles_hall`)
 *     Footprint: (164, 74, 11, 7) -> 176x112 px | doorTile: (169, 81) South Center
 *     1929 George W. Kelham Collegiate Gothic Medieval Stone Castle Dorm ("Hogwarts")!
 * ========================================================================== */

function bakeBowlesHall(b) {
  const g = makeBuildingCanvases(b, 60, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + ((b.doorTile?.x ?? (b.tx + 5)) - b.tx) * T + 8; // ox + 88 (exact center!)

  drawGroundShadow(ctx, ox - 5, oy + fh - 12, fw + 10, 16, 0.32);

  // Helper for pointed Collegiate Gothic stone lancet window
  const drawGothicWindow = (x, y, w, h, lit = true) => {
    const midX = x + (w >> 1);
    for (let row = 0; row < 4; row++) {
      const hw = Math.min(w >> 1, row + 1);
      rect(ctx, midX - hw - 1, y + row, hw * 2 + 3, 1, P.bowlesDeep);
      rect(ctx, midX - hw, y + row, hw * 2 + 1, 1, '#263240');
      if (lit) rect(nctx, midX - hw, y + row, hw * 2 + 1, 1, PAL.winNightMid);
    }
    box(ctx, x, y + 4, w, h - 4, '#2a3a4c', P.bowlesDeep);
    if (lit) {
      rect(nctx, x + 1, y + 4, w - 2, h - 5, PAL.winNightMid);
      if (w >= 6) rect(nctx, x + 2, y + 6, w - 4, Math.max(2, h - 9), PAL.winNightHi);
    }
    if (w >= 6) {
      rect(ctx, midX, y + 2, 1, h - 3, P.bowlesDark);
      rect(nctx, midX, y + 2, 1, h - 3, PAL.outWarm);
    }
    if (h >= 12) {
      rect(ctx, x + 1, y + Math.floor(h * 0.56), w - 2, 1, P.bowlesDark);
      rect(nctx, x + 1, y + Math.floor(h * 0.56), w - 2, 1, PAL.outWarm);
    }
    rect(ctx, x - 1, y + h, w + 2, 1, P.bowlesHi);
  };

  // --- 18A. FLANKING SYMMETRIC GOTHIC STONE CASTLE WINGS + MULTI-FLUE CHIMNEYS ---
  // Tall Gothic multi-flue stone chimneys behind pitched clay-tile roofs
  for (const chx of [ox + 18, ox + fw - 30]) {
    box(ctx, chx, oy - 40, 12, 24, P.bowlesMid, PAL.outStone);
    rect(ctx, chx + 2, oy - 43, 3, 4, P.bowlesDark);
    rect(ctx, chx + 7, oy - 43, 3, 4, P.bowlesDark);
  }
  // Warm reddish-brown clay-tile pitched castle roofs on left & right wings
  drawCustomHipRoof(ctx, ox - 3, oy - 24, fw + 6, 26, {
    hi: P.fcRoofHi, light: PAL.roofLight, mid: P.fcRoofMid, dark: P.fcRoofDark, outline: PAL.outBrick,
  }, 10);

  // Main Collegiate Gothic weathered grey-tan castle wall
  box(ctx, ox, oy, fw, fh - 4, P.bowlesLight, PAL.outStone);
  drawGraniteWall(ctx, ox + 1, oy + 1, fw - 2, fh - 6, 1801);
  // Subtle stone buttresses & stepped corner gables framing the wings
  for (const gx of [ox, ox + fw - 36]) {
    // Stepped Gothic stone gable parapet rising into roof
    for (let row = 0; row < 20; row++) {
      const hw = Math.max(3, Math.round((row / 19) * 18));
      const py = oy - 26 + row;
      rect(ctx, gx + 18 - hw - 1, py, hw * 2 + 2, 1, PAL.outStone);
      rect(ctx, gx + 18 - hw, py, hw * 2, 1, (row % 4 === 0) ? P.bowlesHi : P.bowlesLight);
    }
    // Corner turret buttress pilasters
    box(ctx, gx - 1, oy - 4, 6, fh, P.bowlesMid, PAL.outStone);
    box(ctx, gx + 31, oy - 4, 6, fh, P.bowlesMid, PAL.outStone);
  }

  // --- 18B. ICONIC CENTRAL CRENELATED SQUARE CASTLE TOWER / TURRET! ---
  const twW = 46;
  const twX = cx - (twW >> 1);
  const twTopY = oy - 48;
  const twH = fh + 44;

  // Miniature Cal Blue & Gold flag flying proudly atop the medieval turret!
  rect(ctx, cx, twTopY - 10, 1, 11, P.pressSilver);
  rect(ctx, cx + 1, twTopY - 10, 8, 4, PAL.calBlue);
  rect(ctx, cx + 2, twTopY - 9, 4, 2, PAL.calGoldHi);

  // Main square stone castle tower body
  box(ctx, twX, twTopY, twW, twH, P.bowlesLight, PAL.outStone);
  drawGraniteWall(ctx, twX + 1, twTopY + 1, twW - 2, twH - 2, 1829);
  // Raised corner stone quoins on turret edges
  for (let qy = twTopY + 6; qy < oy + fh - 16; qy += 8) {
    rect(ctx, twX + 1, qy, 3, 4, P.bowlesHi);
    rect(ctx, twX + twW - 4, qy, 3, 4, P.bowlesDark);
  }
  // CRISP STONE BATTLEMENTS (MERLONS & EMBRASURES) CROWNING THE TURRET!
  rect(ctx, twX - 2, twTopY, twW + 4, 4, P.bowlesHi);
  rect(ctx, twX - 2, twTopY + 4, twW + 4, 2, P.bowlesDark);
  for (let mx = twX - 2; mx <= twX + twW - 4; mx += 8) {
    box(ctx, mx, twTopY - 6, 6, 7, P.bowlesHi, PAL.outStone);
    rect(ctx, mx + 1, twTopY - 5, 4, 1, '#ffffff');
  }
  // Turret Gothic lancet windows & carved stone "BOWLES" shield crest!
  drawGothicWindow(twX + 9, twTopY + 12, 10, 22, true);
  drawGothicWindow(twX + twW - 19, twTopY + 12, 10, 22, true);
  drawGothicWindow(cx - 7, twTopY + 42, 14, 24, true);
  drawSignboard(ctx, nctx, cx - 18, twTopY + 70, 36, 8, 'BOWLES', P.bowlesDeep, PAL.calGoldHi, P.bowlesHi, true);

  // --- 18C. WING GOTHIC CASEMENT WINDOWS & KELHAM'S FIVE-ARCH POINTED ENTRY ARCADE (`doorTile: (169, 81)`) ---
  const wingWinXs = [ox + 9, ox + 22, ox + 42, ox + fw - 52, ox + fw - 31, ox + fw - 18];
  for (let wi = 0; wi < wingWinXs.length; wi++) {
    const wx = wingWinXs[wi];
    drawGothicWindow(wx, oy + 11, 9, 20, wi !== 2);
    drawGothicWindow(wx, oy + 40, 9, 20, wi !== 4);
  }

  // Kelham's famous 5-arch Gothic ground-level stone arcade wrapping across the base!
  const arcY = oy + fh - 38;
  for (let ai = 0; ai < 5; ai++) {
    const ax = cx + (ai - 2) * 24;
    const isCenter = (ai === 2);
    const rx = isCenter ? 10 : 7;
    drawStoneArch(ctx, nctx, ax, arcY + (isCenter ? 0 : 5), rx, isCenter ? 24 : 19, {
      bg: '#231e1b', voussoir: P.bowlesHi, voussoirDark: P.bowlesDark, litNight: true, nightAlpha: isCenter ? 0.85 : 0.55,
    });
    if (isCenter) {
      // Heavy iron-studded oak medieval castle double doors right at `doorTile: (169, 81)`!
      drawDoor(ctx, nctx, ax - 8, arcY + 11, 16, 22, {
        frame: PAL.outWood, panel: PAL.woodDark, glass: true, doubleDoor: true, arched: true, steps: false,
      });
    }
  }
  // Twin medieval wrought-iron wall torch sconces flanking castle gate!
  for (const tx of [cx - 14, cx + 13]) {
    rect(ctx, tx, arcY + 14, 2, 6, PAL.charcoalDark);
    rect(ctx, tx, arcY + 11, 2, 3, PAL.calGoldHi);
    drawSoftGlow(nctx, tx + 1, arcY + 12, 10, 10, PAL.winNightCore, 0.88);
  }
  drawStairs(ctx, cx - 16, oy + fh - 9, 32, 4, {
    stepDepth: 3, treadHi: P.bowlesHi, treadLight: P.bowlesMid, riser: P.bowlesDeep, cheekWalls: true,
  });
  // Lush Hogwarts-style climbing green ivy scaling the stone castle corners!
  drawIvyCluster(ctx, ox + 2, oy + 46, 20, 48, 1850, false);
  drawIvyCluster(ctx, ox + fw - 22, oy + 44, 20, 50, 1855, false);
  drawSoftGlow(nctx, cx, oy + fh - 14, 20, 12, PAL.winNightHi, 0.72);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 19. INTERNATIONAL HOUSE — I-HOUSE (`ihouse`)
 *     Footprint: (150, 88, 11, 8) -> 176x128 px | doorTile: (149, 92) West Edge
 *     Grounded in `piedmont-frat-row/street_02.jpg`, `aerial_01.jpg` &
 *     `memorial-stadium/front_01.jpg`: Spanish Colonial Revival + Iconic Tiled Dome!
 * ========================================================================== */

function bakeIhouse(b) {
  const g = makeBuildingCanvases(b, 64, 12, 10);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const cx = ox + (fw >> 1);
  const westDoorY = oy + ((b.doorTile?.y ?? (b.ty + 4)) - b.ty) * T + 8;

  drawGroundShadow(ctx, ox - 5, oy + fh - 14, fw + 10, 18, 0.30);

  // --- 19A. ICONIC SPANISH-MOORISH COLORFUL TILED DOME TOWER (`aerial_01.jpg`, `memorial-stadium/front_01.jpg`!) ---
  const domCx = cx;
  const drumTopY = oy - 34;
  // Pale cream stucco octagonal tower drum w/ arched belfry openings
  box(ctx, domCx - 20, drumTopY, 40, 28, P.ihouseHi, PAL.outStone);
  drawStuccoWall(ctx, domCx - 19, drumTopY + 1, 38, 26, P.ihouseMid, P.ihouseHi, P.ihouseDark, 1901);
  // Triple dark Moorish arched windows in dome drum (glowing golden at night!)
  for (const ax of [domCx - 11, domCx, domCx + 11]) {
    drawStoneArch(ctx, nctx, ax, drumTopY + 5, 3, 12, {
      bg: '#2c343d', voussoir: P.ihouseHi, voussoirDark: P.ihouseDark, litNight: true, nightColor: PAL.winNightCore, nightAlpha: 0.92,
    });
  }
  // Ornate molded cornice collar beneath dome
  box(ctx, domCx - 22, drumTopY - 3, 44, 4, P.ihouseHi, PAL.outStone);

  // WORLD-FAMOUS COLORFUL SPANISH GLAZED-TILE DOME (Cal Blue, Gold, Teal & Terracotta chevron bands!)
  const domeBaseY = drumTopY - 3;
  const domeRx = 19;
  const domeH = 20;
  for (let row = 0; row <= domeH; row++) {
    const t = row / domeH; // 0 = base, 1 = crown
    const hw = Math.max(1, Math.round(Math.cos(t * Math.PI * 0.48) * domeRx));
    const py = domeBaseY - row;
    px(ctx, domCx - hw - 1, py, PAL.outSlate);
    px(ctx, domCx + hw + 1, py, PAL.outSlate);
    for (let dx = -hw; dx <= hw; dx++) {
      // Decorative Spanish-Moorish chevron glazed tile pattern!
      const zig = Math.abs((dx + row) % 6) < 2;
      let col;
      if (row < 4) col = P.ihouseDomeGold;
      else if (row > domeH - 4) col = P.ihouseHi;
      else if (row % 5 === 0) col = P.ihouseDomeGold;
      else if (row % 5 === 2) col = P.ihouseDomeTerra;
      else col = zig ? P.ihouseDomeTeal : P.ihouseDomeBlue;
      px(ctx, domCx + dx, py, col);
    }
  }
  // Ornate bronze dome finial spire + Iconic Piedmont Ave Golden Night Beacon Glow!
  rect(ctx, domCx, domeBaseY - domeH - 5, 1, 6, PAL.bronzeHi);
  px(ctx, domCx, domeBaseY - domeH - 6, PAL.calGoldHi);
  drawSoftGlow(nctx, domCx, domeBaseY - 8, 28, 22, PAL.winNightHi, 0.72);

  // --- 19B. SPANISH COLONIAL TERRACOTTA HIPPED ROOFS + PROJECTING SIDE WINGS (`street_02.jpg`, `aerial_01.jpg`) ---
  drawTiledRoof(ctx, ox + 18, oy - 14, fw - 36, 18, 'terracotta', 4);
  // Left & Right slightly forward-projecting Spanish stucco side wings (`street_02.jpg`!)
  for (const wx of [ox, ox + fw - 30]) {
    drawTiledRoof(ctx, wx - 2, oy - 6, 32, 16, 'terracotta', 4);
  }

  // --- 19C. WARM CREAM STUCCO FACADE + PROJECTING 3RD-FLOOR DARK-TIMBER BALCONY (`street_02.jpg`!) ---
  const wallY = oy + 4;
  const wallH = fh - 10;
  box(ctx, ox + 22, wallY, fw - 44, wallH, P.ihouseMid, PAL.outStone);
  drawStuccoWall(ctx, ox + 23, wallY + 1, fw - 46, wallH - 2, P.ihouseMid, P.ihouseHi, P.ihouseDark, 1915);
  // Flanking forward stucco wings w/ decorative Spanish trefoil vents & wrought-iron grilles (`street_02.jpg`)
  for (const wx of [ox, ox + fw - 30]) {
    box(ctx, wx, wallY + 6, 30, wallH - 6, P.ihouseHi, PAL.outStone);
    drawStuccoWall(ctx, wx + 1, wallY + 7, 28, wallH - 8, P.ihouseMid, P.ihouseHi, P.ihouseDark, 1922 + wx);
    // Decorative tiny terracotta louver dots & ornate black wrought-iron window grille (`street_02.jpg`!)
    px(ctx, wx + 13, wallY + 15, P.ihouseDark);
    px(ctx, wx + 16, wallY + 15, P.ihouseDark);
    drawCustomWindow(ctx, nctx, wx + 8, wallY + 26, 14, 18, {
      frame: PAL.charcoalDark, mullionColor: PAL.charcoalHi, sill: P.ihouseDark, cols: 3, rows: 3,
    });
    drawCustomWindow(ctx, nctx, wx + 8, wallY + 56, 14, 22, {
      frame: PAL.charcoalDark, mullionColor: PAL.charcoalHi, sill: P.ihouseDark, cols: 3, rows: 3,
    });
  }

  // SIGNATURE 3RD-FLOOR PROJECTING DARK-TIMBER BALUSTRADED BALCONY ON CARVED CORBELS (`street_02.jpg`!)
  const balX = cx - 42;
  const balW = 84;
  const balY = wallY + 12;
  // Overhanging dark-timber balcony eaves w/ terracotta lip
  rect(ctx, balX - 3, balY - 5, balW + 6, 4, PAL.roofDark);
  rect(ctx, balX - 3, balY - 5, balW + 6, 1, PAL.roofHi);
  // Shaded balcony gallery windows behind turned wooden railing
  rect(ctx, balX, balY - 1, balW, 18, '#544a42');
  for (let i = 0; i < 4; i++) {
    drawCustomWindow(ctx, nctx, balX + 6 + i * 20, balY + 1, 13, 14, {
      frame: PAL.woodDark, mullionColor: PAL.woodMid, sill: null, cols: 2, rows: 2,
    });
  }
  // Turned timber balcony railing & carved wood corbel brackets underneath (`street_02.jpg`!)
  rect(ctx, balX - 1, balY + 11, balW + 2, 2, PAL.woodMid);
  for (let rx = balX + 1; rx < balX + balW; rx += 3) {
    rect(ctx, rx, balY + 13, 1, 5, PAL.woodDark);
  }
  box(ctx, balX - 2, balY + 17, balW + 4, 3, P.ihouseHi, PAL.outStone);
  for (let kx = balX + 2; kx < balX + balW; kx += 10) {
    rect(ctx, kx, balY + 20, 3, 4, P.ihouseDark);
  }

  // 2nd-floor rhythmic Spanish Colonial windows across main wing (`street_02.jpg`)
  for (let i = 0; i < 5; i++) {
    drawCustomWindow(ctx, nctx, ox + 37 + i * 22, wallY + 39, 12, 14, {
      frame: PAL.charcoalHi, mullionColor: PAL.charcoalDark, sill: P.ihouseDark, cols: 2, rows: 2,
    });
  }

  // --- 19D. "INTERNATIONAL HOUSE" TERRACOTTA PORTICO, GLASS DOORS & RED-BRICK STEPS (`street_02.jpg`!) ---
  const entY = wallY + 59;
  // Lower terracotta-rimmed entry roof awning spanning between the side wings!
  rect(ctx, ox + 30, entY - 3, fw - 60, 4, PAL.roofMid);
  rect(ctx, ox + 30, entY - 3, fw - 60, 1, PAL.roofHi);
  rect(ctx, ox + 30, entY + 1, fw - 60, 9, P.ihouseHi);
  drawCenteredPixelText(ctx, 'INTERNATIONAL HOUSE', ox + 30, entY + 3, fw - 60, '#5e564a', 1);
  // Dark bronze-framed glass doors (`2299`) flanked by tall lobby glass & black wall lanterns (`street_02.jpg`)
  drawCustomWindow(ctx, nctx, ox + 36, entY + 12, 22, 24, {
    frame: PAL.charcoalDark, mullionColor: PAL.charcoalHi, sill: P.ihouseDark, cols: 2, rows: 2,
  });
  drawCustomWindow(ctx, nctx, ox + fw - 58, entY + 12, 22, 24, {
    frame: PAL.charcoalDark, mullionColor: PAL.charcoalHi, sill: P.ihouseDark, cols: 2, rows: 2,
  });
  box(ctx, cx - 18, entY + 14, 36, 24, PAL.charcoalDark, PAL.outSlate);
  drawDoor(ctx, nctx, cx - 14, entY + 17, 28, 21, {
    frame: PAL.charcoalHi, panel: '#2b3e4f', glass: true, doubleDoor: true, steps: false,
  });
  // Twin hanging black colonial sconces (`street_02.jpg`)
  for (const sx of [cx - 23, cx + 21]) {
    rect(ctx, sx, entY + 14, 3, 5, PAL.calGoldHi);
    drawSoftGlow(nctx, sx + 1, entY + 16, 10, 10, PAL.winNightCore, 0.85);
  }
  // Broad RED-BRICK front stairs w/ black iron rails & spiky green agave planters (`street_02.jpg`!)
  for (let s = 0; s < 5; s++) {
    rect(ctx, ox + 36, oy + fh - 16 + s * 3, fw - 72, 2, (s & 1) ? PAL.brickMid : PAL.brickHi);
    rect(ctx, ox + 36, oy + fh - 14 + s * 3, fw - 72, 1, PAL.brickDark);
  }
  rect(ctx, cx - 20, oy + fh - 17, 1, 16, PAL.charcoalDark);
  rect(ctx, cx + 20, oy + fh - 17, 1, 16, PAL.charcoalDark);

  // Integrated WEST PIEDMONT AVE ARCHED ENTRY PORTAL & BRICK STEPS aligned right to `doorTile: (149, 92)`!
  box(ctx, ox - 5, westDoorY - 14, 16, 28, P.ihouseHi, PAL.outStone);
  rect(ctx, ox - 6, westDoorY - 16, 18, 4, PAL.roofMid);
  rect(ctx, ox - 4, westDoorY - 8, 9, 18, '#232830');
  drawStairs(ctx, ox - 6, westDoorY - 6, 14, 3, {
    orientation: 'vertical', stepDepth: 2, treadHi: PAL.brickHi, treadLight: PAL.brickMid, riser: PAL.brickDark,
  });
  drawSignboard(ctx, nctx, ox - 5, westDoorY - 24, 30, 8, 'I-HOUSE', PAL.ihouseDomeBlue, PAL.calGoldHi, PAL.outSlate, true);
  drawSoftGlow(nctx, ox + 3, westDoorY, 12, 12, PAL.winNightHi, 0.72);
  drawSoftGlow(nctx, cx, oy + fh - 14, 24, 12, PAL.winNightHi, 0.65);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 20. UC BERKELEY LAW — BOALT / SIMON HALL (`boalt_law`)
 *     Footprint: (126, 91, 11, 7) -> 176x112 px | doorTile: (131, 98) South Center
 *     Sunlit Cream Limestone Hall + Curved Glass Law Library Atrium + Rotunda Roof!
 * ========================================================================== */

function bakeBoaltLaw(b) {
  const g = makeBuildingCanvases(b, 48, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = ox + ((b.doorTile?.x ?? (b.tx + 5)) - b.tx) * T + 8; // ox + 88 (exact center!)

  drawGroundShadow(ctx, ox - 5, oy + fh - 12, fw + 10, 16, 0.28);

  // --- 20A. BACK TERRACOTTA CIRCULAR LAW PAVILION ROOF PEEK (`haas-business/aerial_01.jpg`!) ---
  fastEllipse(ctx, ox + fw - 40, oy - 22, 32, 14, PAL.outBrick);
  fastEllipse(ctx, ox + fw - 40, oy - 23, 30, 12, PAL.roofMid);
  fastEllipse(ctx, ox + fw - 40, oy - 25, 22, 8, PAL.roofHi);
  fastEllipse(ctx, ox + fw - 40, oy - 26, 12, 5, PAL.graniteHi); // Center courtyard oculus!

  // --- 20B. LEFT/CENTER SUNLIT LIMESTONE SIMON / BOALT LAW HALL (`ox..ox+112`) ---
  const mainW = 112;
  const mainTopY = oy - 28;
  const mainH = fh + 24;
  box(ctx, ox, mainTopY, mainW, mainH, P.pavLight, PAL.outStone);
  drawGraniteWall(ctx, ox + 1, mainTopY + 1, mainW - 2, mainH - 2, 2001);
  drawCornice(ctx, ox - 2, mainTopY - 3, mainW + 4, 5, {
    hi: '#ffffff', mid: P.pavHi, dark: P.pavDark, outline: PAL.outStone, dentils: false,
  });

  // Tall rhythmic 3-story vertical limestone fin piers framing sleek law-library windows
  for (let i = 0; i < 6; i++) {
    const wx = ox + 8 + i * 16;
    drawCustomWindow(ctx, nctx, wx, mainTopY + 11, 11, 24, {
      frame: PAL.charcoalHi, mullionColor: P.pavHi, sill: P.pavDark, cols: 2, rows: 3,
    });
    drawCustomWindow(ctx, nctx, wx, mainTopY + 42, 11, 24, {
      frame: PAL.charcoalHi, mullionColor: P.pavHi, sill: P.pavDark, cols: 2, rows: 3,
    });
    // Vertical stone fin pier between windows
    if (i < 5) {
      rect(ctx, wx + 12, mainTopY + 8, 3, 62, P.pavHi);
      rect(ctx, wx + 15, mainTopY + 8, 1, 62, P.pavDark);
    }
  }
  // Carved "BERKELEY LAW" stone fascia band above ground arcade
  rect(ctx, ox + 2, mainTopY + 72, mainW - 4, 11, P.pavHi);
  rect(ctx, ox + 2, mainTopY + 83, mainW - 4, 1, P.pavDark);
  drawCenteredPixelText(ctx, 'BERKELEY LAW', ox + 4, mainTopY + 75, mainW - 8, '#3a424d', 1);

  // Recessed ground arcade windows on left wing
  drawCustomWindow(ctx, nctx, ox + 10, oy + fh - 38, 22, 22, {
    frame: PAL.charcoalDark, mullionColor: P.pavHi, sill: P.pavDark, cols: 3, rows: 2,
  });
  drawCustomWindow(ctx, nctx, ox + 38, oy + fh - 38, 22, 22, {
    frame: PAL.charcoalDark, mullionColor: P.pavHi, sill: P.pavDark, cols: 3, rows: 2,
  });

  // --- 20C. RIGHT WING: SLEEK CURVED BLUE-GLASS LAW LIBRARY ATRIUM (`ox+110..ox+176`) ---
  const atrX = ox + 110;
  const atrW = fw - 110; // 66 px
  const atrTopY = oy - 16;
  const atrH = fh + 12;
  // Projecting modern cantilevered silver-white roof canopy over curved glass atrium!
  box(ctx, atrX - 3, atrTopY - 4, atrW + 6, 5, '#eef2f6', PAL.outSlate);
  drawEavesShadow(ctx, atrX, atrTopY + 1, atrW, 4);
  // Sweeping floor-to-ceiling blue-glass curtain wall showing warm law-book stacks inside!
  box(ctx, atrX, atrTopY + 1, atrW, atrH - 3, P.jacGlassMid, PAL.outSlate);
  // Subtle warm wooden bookshelves visible behind glass on 3 levels
  for (let sh = 0; sh < 3; sh++) {
    const sy = atrTopY + 20 + sh * 30;
    rect(ctx, atrX + 4, sy, atrW - 8, 8, '#6e4c32');
    rect(ctx, atrX + 6, sy + 1, atrW - 12, 5, '#9e6b43');
    rect(nctx, atrX + 3, sy - 10, atrW - 6, 22, PAL.winNightMid);
    rect(nctx, atrX + 5, sy - 6, atrW - 10, 14, PAL.winNightHi);
  }
  // Curved silver curtain-wall mullions & sky sheen
  for (let gx = atrX + 10; gx < atrX + atrW - 4; gx += 11) {
    rect(ctx, gx, atrTopY + 2, 1, atrH - 5, P.jacAlumHi);
    rect(nctx, gx, atrTopY + 2, 1, atrH - 5, PAL.outSlate);
  }
  for (let gy = atrTopY + 28; gy < atrTopY + atrH - 8; gy += 30) {
    rect(ctx, atrX + 1, gy, atrW - 2, 2, P.jacAlumHi);
  }
  drawLine(ctx, atrX + 6, atrTopY + 26, atrX + 26, atrTopY + 6, P.jacGlassHi);
  // Limestone lower plinth under glass atrium
  box(ctx, atrX, oy + fh - 14, atrW, 10, P.pavHi, PAL.outStone);

  // --- 20D. RECESSED TRAVERTINE GLASS PORTICO ENTRANCE AT `doorTile: (131, 98)` (`doorCx = ox + 88`) ---
  box(ctx, doorCx - 16, oy + fh - 40, 32, 34, '#243240', PAL.outSlate);
  rect(ctx, doorCx - 18, oy + fh - 42, 36, 4, '#ffffff'); // Sleek projecting glass/steel entry canopy
  drawDoor(ctx, nctx, doorCx - 11, oy + fh - 32, 22, 25, {
    frame: PAL.charcoalHi, panel: '#32526b', glass: true, doubleDoor: true, steps: false,
  });
  drawStairs(ctx, doorCx - 18, oy + fh - 9, 36, 4, {
    stepDepth: 3, treadHi: '#ffffff', treadLight: P.pavLight, riser: P.pavDark, cheekWalls: true,
  });
  drawSoftGlow(nctx, doorCx, oy + fh - 18, 22, 12, PAL.winNightHi, 0.74);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 21. MORRISON & HERTZ MUSIC HALL (`hertz_morrison`)
 *     Footprint: (110, 74, 8, 5) -> 128x80 px | doorTile: (114, 79) South Center
 *     1958 Gardner Dailey Mid-Century Concert Hall Beside Faculty Glade!
 * ========================================================================== */

function bakeHertzMorrison(b) {
  const g = makeBuildingCanvases(b, 42, 10, 8);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const doorCx = ox + ((b.doorTile?.x ?? (b.tx + 4)) - b.tx) * T + 8; // ox + 72

  drawGroundShadow(ctx, ox - 4, oy + fh - 12, fw + 8, 16, 0.28);

  // --- 21A. OVERHANGING MID-CENTURY FLAT ROOF + WARM REDWOOD TIMBER SOFFIT ---
  const topY = oy - 26;
  const bodyH = fh + 22;
  // Sweeping thin mid-century roof slab w/ warm cedar soffit underside
  box(ctx, ox - 5, topY - 4, fw + 10, 5, P.pavHi, PAL.outStone);
  rect(ctx, ox - 3, topY + 1, fw + 6, 4, PAL.woodMid);
  rect(ctx, ox - 3, topY + 1, fw + 6, 1, PAL.woodHi);
  drawEavesShadow(ctx, ox, topY + 5, fw, 4);

  // Main warm architectural concrete & acoustic brick concert hall shell
  box(ctx, ox, topY + 5, fw, bodyH - 5, P.pavLight, PAL.outStone);
  drawConcreteWall(ctx, ox + 1, topY + 6, fw - 2, bodyH - 7, {
    hi: P.pavHi, light: P.pavLight, mid: P.pavMid, dark: P.pavDark, panelH: 12, panelW: 16, seed: 2101,
  });

  // Left Acoustic Warm Brick/Redwood Wing (Hertz Auditorium Shell)
  box(ctx, ox + 2, topY + 8, 34, bodyH - 12, PAL.brickTanMid, PAL.outWood);
  drawBrickWall(ctx, ox + 3, topY + 9, 32, bodyH - 14, 'tan', 2109);
  // Subtle golden musical lyre / note emblem on brick concert wall!
  box(ctx, ox + 12, topY + 24, 14, 14, PAL.calBlueDark, PAL.bronzeHi);
  rect(ctx, ox + 16, topY + 27, 1, 7, PAL.calGoldHi);
  rect(ctx, ox + 21, topY + 26, 1, 7, PAL.calGoldHi);
  rect(ctx, ox + 16, topY + 26, 6, 2, PAL.calGoldHi);
  rect(ctx, ox + 14, topY + 33, 3, 2, PAL.calGoldHi);
  rect(ctx, ox + 19, topY + 32, 3, 2, PAL.calGoldHi);
  drawSoftGlow(nctx, ox + 19, topY + 31, 10, 10, PAL.calGold, 0.50);

  // --- 21B. DRAMATIC TWO-STORY VERTICAL CONCERT-HALL GLASS FACADE FACING FACULTY GLADE! ---
  const glX = ox + 40;
  const glW = 62;
  const glY = topY + 10;
  const glH = bodyH - 16;
  box(ctx, glX, glY, glW, glH, '#25394a', PAL.outSlate);
  // Warm golden wood acoustic concert-hall organ slats glowing inside behind the glass!
  rect(ctx, glX + 4, glY + 6, glW - 8, 22, '#6e4c2e');
  for (let ox0 = glX + 8; ox0 < glX + glW - 8; ox0 += 5) {
    rect(ctx, ox0, glY + 8, 2, 18, PAL.bronzeHi);
  }
  // Luminous golden recital-hall glow on nightCanvas!
  nctx.save();
  nctx.globalAlpha = 0.88;
  rect(nctx, glX + 2, glY + 2, glW - 4, glH - 4, PAL.winNightMid);
  rect(nctx, glX + 4, glY + 10, glW - 8, glH - 18, PAL.winNightHi);
  nctx.restore();
  // Tall vertical dark-bronze mullions creating iconic Hertz Hall window rhythm!
  for (let mx = glX + 10; mx < glX + glW - 4; mx += 10) {
    rect(ctx, mx, glY + 1, 2, glH - 2, P.pavTrussDark);
    rect(nctx, mx, glY + 1, 2, glH - 2, PAL.outWarm);
  }
  rect(ctx, glX + 1, glY + 34, glW - 2, 2, P.pavTrussMid);

  // Right Morrison Hall Covered Music Breezeway & Practice Studio Windows
  const morX = ox + 104;
  const morW = fw - 106;
  drawCustomWindow(ctx, nctx, morX + 3, topY + 16, morW - 6, 22, {
    frame: P.pavTrussMid, mullionColor: P.pavHi, sill: P.pavDark, cols: 2, rows: 3,
  });
  drawCustomWindow(ctx, nctx, morX + 3, topY + 46, morW - 6, 22, {
    frame: P.pavTrussMid, mullionColor: P.pavHi, sill: P.pavDark, cols: 2, rows: 2,
  });

  // --- 21C. CONCERT LOBBY DOORS, "HERTZ HALL" SIGN & FACULTY GLADE FERNS (`doorTile: (114, 79)`) ---
  drawSignboard(ctx, nctx, glX + 10, topY + 2, 42, 8, 'HERTZ HALL', PAL.woodDeep, PAL.calGoldHi, PAL.outWood, true);
  drawDoor(ctx, nctx, doorCx - 10, oy + fh - 26, 20, 21, {
    frame: P.pavTrussDark, panel: PAL.woodMid, glass: true, doubleDoor: true, steps: true,
  });
  drawIvyCluster(ctx, ox + 4, oy + fh - 12, 32, 10, 2140, false);
  drawIvyCluster(ctx, ox + fw - 26, oy + fh - 12, 22, 10, 2141, false);
  drawSoftGlow(nctx, doorCx, oy + fh - 14, 22, 12, PAL.winNightHi, 0.72);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 22. HELLMAN / CHANNING TENNIS COURTS (`hellman_tennis`)
 *     Footprint: (167, 102, 15, 11) -> 240x176 px | doorTile: (166, 107) West Edge
 *     Crisp UC Berkeley Dual Tournament Blue-on-Green Hardcourts + "CAL TENNIS"!
 * ========================================================================== */

function bakeHellmanTennis(b) {
  const g = makeBuildingCanvases(b, 34, 12, 10);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const westDoorY = oy + ((b.doorTile?.y ?? (b.ty + 5)) - b.ty) * T + 8;

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 14, 0.26);

  // --- 22A. CHAMPIONSHIP EMERALD-GREEN ACRYLIC COURT APRON & CONCRETE PERIMETER CURB ---
  const courtX = ox + 6;
  const courtY = oy + 6;
  const courtW = fw - 12; // 228 px
  const courtH = fh - 12; // 164 px
  box(ctx, courtX - 3, courtY - 3, courtW + 6, courtH + 6, PAL.concMid, PAL.outStone);
  box(ctx, courtX, courtY, courtW, courtH, P.tennisGreenMid, P.tennisGreenDark);
  // Subtle micro-grit acrylic texture on green court apron
  for (let py = courtY + 2; py < courtY + courtH - 2; py += 4) {
    for (let px0 = courtX + 2; px0 < courtX + courtW - 2; px0 += 6) {
      const r = hash2D(px0, py, 2201);
      if (r < 0.25) px(ctx, px0, py, P.tennisGreenHi);
      else if (r > 0.80) px(ctx, px0, py, P.tennisGreenDark);
    }
  }

  // --- 22B. TWO SIDE-BY-SIDE CHAMPIONSHIP CAL-BLUE TENNIS COURTS WITH RAZOR-SHARP 1PX WHITE LINES! ---
  const drawCourt = (cx0, cy0, cw, ch) => {
    // Blue acrylic playing surface
    rect(ctx, cx0, cy0, cw, ch, P.tennisBlueMid);
    for (let py = cy0 + 2; py < cy0 + ch - 2; py += 4) {
      for (let px0 = cx0 + 2; px0 < cx0 + cw - 2; px0 += 6) {
        if (hash2D(px0, py, 2210) < 0.22) px(ctx, px0, py, P.tennisBlueHi);
      }
    }
    // Crisp 1px white doubles outer box
    const white = '#f5f7fa';
    rect(ctx, cx0, cy0, cw, 1, white);
    rect(ctx, cx0, cy0 + ch - 1, cw, 1, white);
    rect(ctx, cx0, cy0, 1, ch, white);
    rect(ctx, cx0 + cw - 1, cy0, 1, ch, white);

    // Singles sidelines (inset 9px each side)
    const alley = 9;
    rect(ctx, cx0 + alley, cy0, 1, ch, white);
    rect(ctx, cx0 + cw - 1 - alley, cy0, 1, ch, white);

    // Service lines (top & bottom at 26% and 74% height) + Center Service Line!
    const srvTop = cy0 + Math.round(ch * 0.26);
    const srvBot = cy0 + Math.round(ch * 0.74);
    const midX = cx0 + (cw >> 1);
    const midY = cy0 + (ch >> 1);
    rect(ctx, cx0 + alley, srvTop, cw - alley * 2, 1, white);
    rect(ctx, cx0 + alley, srvBot, cw - alley * 2, 1, white);
    rect(ctx, midX, srvTop, 1, srvBot - srvTop, white);
    // Center baseline service ticks
    rect(ctx, midX, cy0 + 1, 1, 3, white);
    rect(ctx, midX, cy0 + ch - 4, 1, 3, white);

    // Taut woven pixel CENTER NET stretched between vertical dark-green net posts + net shadow!
    rect(ctx, cx0 - 3, midY + 1, cw + 6, 3, 'rgba(18, 28, 38, 0.30)');
    // Net mesh checkerboard
    for (let nx = cx0 - 2; nx < cx0 + cw + 2; nx += 2) {
      px(ctx, nx, midY - 2, '#b8c4cf');
      px(ctx, nx + 1, midY - 1, '#7e8d9c');
      px(ctx, nx, midY, '#b8c4cf');
    }
    // Crisp bright white top net tape
    rect(ctx, cx0 - 3, midY - 3, cw + 6, 1, '#ffffff');
    // Dark green steel net posts
    rect(ctx, cx0 - 4, midY - 5, 2, 7, P.tennisGreenDark);
    rect(ctx, cx0 + cw + 2, midY - 5, 2, 7, P.tennisGreenDark);
  };

  drawCourt(courtX + 18, courtY + 20, 84, 128);
  drawCourt(courtX + 124, courtY + 20, 84, 128);

  // Elevated Umpire Chair + Cal Blue Spectator Bench between the two courts!
  const midGapX = courtX + 109;
  const midCourtY = courtY + 84;
  box(ctx, midGapX, midCourtY - 12, 8, 12, P.pressWhite, PAL.outSlate);
  rect(ctx, midGapX + 1, midCourtY - 11, 6, 4, PAL.calBlue);
  box(ctx, midGapX - 1, midCourtY + 12, 10, 22, PAL.woodMid, PAL.outWood);
  rect(ctx, midGapX, midCourtY + 13, 8, 20, PAL.woodLight);

  // --- 22C. PERIMETER CHAIN-LINK FENCING & "CAL TENNIS" BLUE/GOLD WINDSCREEN BANNERS! ---
  // North tall dark-green fence + Cal Blue & Gold windscreen banners!
  const fenTopY = oy - 12;
  rect(ctx, courtX - 3, fenTopY, courtW + 6, 16, 'rgba(30, 56, 40, 0.45)');
  for (let fx = courtX - 3; fx <= courtX + courtW + 3; fx += 14) {
    rect(ctx, fx, fenTopY, 2, 18, P.tennisGreenDark);
    px(ctx, fx, fenTopY, P.pressSilver);
  }
  rect(ctx, courtX - 3, fenTopY, courtW + 6, 1, P.pressSilver);
  // Iconic Cal Blue & Gold "CAL TENNIS" Windscreen Banner along North fence!
  box(ctx, courtX + 16, fenTopY + 3, 88, 11, PAL.calBlue, PAL.calGold);
  drawCenteredPixelText(ctx, 'CAL TENNIS', courtX + 17, fenTopY + 6, 86, PAL.calGoldHi, 1, PAL.calBlueDark);
  box(ctx, courtX + 122, fenTopY + 3, 88, 11, PAL.calBlue, PAL.calGold);
  drawCenteredPixelText(ctx, 'HELLMAN CTS', courtX + 123, fenTopY + 6, 86, '#ffffff', 1, PAL.calBlueDark);

  // East & South low fence rails
  rect(ctx, courtX + courtW + 2, courtY - 4, 2, courtH + 8, P.tennisGreenDark);
  rect(ctx, courtX - 3, courtY + courtH + 2, courtW + 6, 2, P.tennisGreenDark);
  // West fence with open player entry gate aligned directly to `b.doorTile` (`(166, 107)`)!
  rect(ctx, courtX - 4, courtY - 4, 2, westDoorY - 12 - (courtY - 4), P.tennisGreenDark);
  rect(ctx, courtX - 4, westDoorY + 12, 2, (courtY + courtH + 4) - (westDoorY + 12), P.tennisGreenDark);
  // Open West Gate stone mat & golden tennis ball welcome marker!
  rect(ctx, ox - 4, westDoorY - 8, 10, 16, PAL.graniteHi);
  rect(ctx, ox - 4, westDoorY - 9, 10, 1, PAL.outStone);
  rect(ctx, ox - 4, westDoorY + 8, 10, 1, PAL.outStone);
  pixelEllipse(ctx, ox + 2, westDoorY, 2.2, 2.2, '#d8ff42'); // Crisp neon tennis ball icon!
  drawSoftGlow(nctx, ox + 2, westDoorY, 10, 10, PAL.winNightHi, 0.65);

  // --- 22D. 4 TOWERING NIGHT COURT FLOODLIGHT POLES + BRIGHT BLUE-COURT ILLUMINATION ---
  const poles = [
    [courtX + 6, courtY - 2],
    [courtX + courtW - 8, courtY - 2],
    [courtX + 6, courtY + courtH - 12],
    [courtX + courtW - 8, courtY + courtH - 12],
  ];
  for (const [lx, ly] of poles) {
    rect(ctx, lx, ly - 16, 2, 18, P.pressSteel);
    box(ctx, lx - 4, ly - 20, 10, 5, P.pressWhite, PAL.outSlate);
    rect(ctx, lx - 3, ly - 19, 8, 3, '#fffce0');
    drawSoftGlow(nctx, lx + 1, ly - 18, 22, 16, '#fff8d4', 0.88);
  }
  // Soft match-night ambient light wash over both blue tennis courts (no bright bullseye center!)
  drawAmbientWash(nctx, courtX + 60, courtY + 84, 52, 64, '#e8f5ff', 0.28);
  drawAmbientWash(nctx, courtX + 166, courtY + 84, 52, 64, '#e8f5ff', 0.28);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * 23. WITTER / MAXWELL SOCCER FIELD (`witter_soccer`)
 *     Footprint: (170, 38, 18, 12) -> 288x192 px | doorTile: (169, 44) West Edge
 *     Lush Mowed Emerald Pitch, 3D White-Mesh Goals, Corner Flags & Floodlights!
 * ========================================================================== */

function bakeWitterSoccer(b) {
  const g = makeBuildingCanvases(b, 38, 12, 10);
  const { ctx, nctx, ox, oy, fw, fh } = g;
  const westDoorY = oy + ((b.doorTile?.y ?? (b.ty + 6)) - b.ty) * T + 8;

  drawGroundShadow(ctx, ox - 4, oy + fh - 10, fw + 8, 14, 0.26);

  // --- 23A. STRAWBERRY CANYON STONE RETAINING WALL & SURROUNDING TURF APRON ---
  box(ctx, ox + 2, oy + 4, fw - 4, fh - 8, PAL.grassShade, PAL.outLeaf);
  // North hillside retaining terrace & Cal team dugout benches
  box(ctx, ox + 2, oy - 6, fw - 4, 12, PAL.concMid, PAL.outStone);
  rect(ctx, ox + 3, oy - 5, fw - 6, 3, PAL.concHi);

  // --- 23B. ALTERNATING MOWED EMERALD-GREEN SOCCER PITCH STRIPES ---
  const px0 = ox + 18;
  const py0 = oy + 18;
  const pw = fw - 36;  // 252 px wide!
  const ph = fh - 32;  // 160 px tall!
  const stripes = 12;
  const sw = Math.floor(pw / stripes);
  for (let s = 0; s < stripes; s++) {
    const sx = px0 + s * sw;
    const curW = s === stripes - 1 ? (px0 + pw - sx) : sw;
    rect(ctx, sx, py0, curW, ph, (s & 1) === 0 ? PAL.turfLight : PAL.turfDark);
  }

  // --- 23C. CRISP 1PX WHITE SOCCER TOUCHLINES, CENTER CIRCLE, PENALTY BOXES & ARCS! ---
  const white = '#f7f8f5';
  const midX = px0 + (pw >> 1);
  const midY = py0 + (ph >> 1);
  // Outer touchlines & goal lines
  rect(ctx, px0, py0, pw, 1, white);
  rect(ctx, px0, py0 + ph - 1, pw, 1, white);
  rect(ctx, px0, py0, 1, ph, white);
  rect(ctx, px0 + pw - 1, py0, 1, ph, white);
  // Halfway line
  rect(ctx, midX, py0, 1, ph, white);
  // Crisp 1px pixel Center Circle + Kickoff Spot!
  const cRad = 24;
  for (let a = 0; a < 180; a++) {
    const ang = (a / 180) * Math.PI * 2;
    px(ctx, Math.round(midX + Math.cos(ang) * cRad), Math.round(midY + Math.sin(ang) * cRad), white);
  }
  rect(ctx, midX - 1, midY - 1, 3, 3, white);
  // Subtle Cal midfield gold crest stamp inside center circle
  drawCenteredPixelText(ctx, 'CAL', midX - 8, midY - 9, 16, PAL.calGoldHi, 1);

  // Left & Right 18-yard Penalty Boxes, 6-yard Goal Areas, Penalty Spots & Penalty Arcs!
  const penW = 36;
  const penH = 82;
  const penTop = midY - (penH >> 1);
  const goalBoxW = 14;
  const goalBoxH = 40;
  const goalBoxTop = midY - (goalBoxH >> 1);
  // Left box
  rect(ctx, px0, penTop, penW, 1, white);
  rect(ctx, px0, penTop + penH - 1, penW, 1, white);
  rect(ctx, px0 + penW, penTop, 1, penH, white);
  rect(ctx, px0, goalBoxTop, goalBoxW, 1, white);
  rect(ctx, px0, goalBoxTop + goalBoxH - 1, goalBoxW, 1, white);
  rect(ctx, px0 + goalBoxW, goalBoxTop, 1, goalBoxH, white);
  rect(ctx, px0 + 25, midY - 1, 2, 2, white);
  // Right box
  rect(ctx, px0 + pw - penW, penTop, penW, 1, white);
  rect(ctx, px0 + pw - penW, penTop + penH - 1, penW, 1, white);
  rect(ctx, px0 + pw - penW, penTop, 1, penH, white);
  rect(ctx, px0 + pw - goalBoxW, goalBoxTop, goalBoxW, 1, white);
  rect(ctx, px0 + pw - goalBoxW, goalBoxTop + goalBoxH - 1, goalBoxW, 1, white);
  rect(ctx, px0 + pw - goalBoxW, goalBoxTop, 1, goalBoxH, white);
  rect(ctx, px0 + pw - 27, midY - 1, 2, 2, white);
  // Penalty arcs (D-curves outside 18-yard boxes)
  for (let dy = -14; dy <= 14; dy++) {
    const dx = Math.round(Math.sqrt(Math.max(0, 17 * 17 - dy * dy)) - 11);
    if (dx > 0) {
      px(ctx, px0 + penW + dx, midY + dy, white);
      px(ctx, px0 + pw - penW - dx, midY + dy, white);
    }
  }

  // --- 23D. 3D-ANGLED WHITE-MESH SOCCER GOALS AT BOTH ENDS + 4 RED/GOLD CORNER FLAGS! ---
  const drawSoccerGoal = (gx, isLeft) => {
    const gTop = midY - 14;
    const gH = 28;
    const depth = 9;
    const backX = isLeft ? gx - depth : gx + depth;
    const minX = Math.min(gx, backX);
    // Goal turf shadow & diamond pixel mesh netting
    rect(ctx, minX, gTop + 1, depth, gH - 1, 'rgba(26, 40, 28, 0.25)');
    for (let ny = gTop + 2; ny < gTop + gH - 1; ny += 3) {
      for (let nx = minX + 1; nx < minX + depth; nx += 3) {
        px(ctx, nx, ny, '#d8e0e6');
      }
    }
    // Crisp white 3D crossbar, posts & back stanchions
    rect(ctx, gx, gTop, 2, gH, '#ffffff');
    rect(ctx, backX, gTop + 2, 1, gH - 4, '#cfd8e0');
    drawLine(ctx, gx, gTop, backX, gTop + 2, '#ffffff');
    drawLine(ctx, gx, gTop + gH - 1, backX, gTop + gH - 3, '#ffffff');
  };
  drawSoccerGoal(px0 - 1, true);
  drawSoccerGoal(px0 + pw - 1, false);

  // 4 Fluttering Crimson & Gold Corner Flags
  for (const [fx, fy] of [[px0, py0], [px0 + pw - 1, py0], [px0, py0 + ph - 1], [px0 + pw - 1, py0 + ph - 1]]) {
    rect(ctx, fx, fy - 7, 1, 7, '#ffffff');
    rect(ctx, fx + 1, fy - 7, 4, 3, PAL.awningRedHi);
    px(ctx, fx + 2, fy - 6, PAL.calGoldHi);
  }

  // --- 23E. CAL BLUE TEAM DUGOUT BENCHES, "CAL SOCCER" SCOREBOARD & WEST ENTRY (`doorTile: (169, 44)`) ---
  // Twin covered sideline team benches along North retaining terrace
  for (const bx of [ox + 44, ox + fw - 88]) {
    box(ctx, bx, oy - 2, 44, 10, PAL.calBlue, PAL.outSlate);
    rect(ctx, bx + 1, oy - 1, 42, 2, PAL.calBlueHi);
    rect(ctx, bx + 4, oy + 4, 36, 3, PAL.woodLight);
  }
  // Center "WITTER FIELD" mini scoreboard atop North retaining wall
  const scW = 54;
  const scX = midX - (scW >> 1);
  const scY = oy - 22;
  box(ctx, scX, scY, scW, 17, '#161e2b', PAL.outSlate);
  rect(ctx, scX + 2, scY + 2, scW - 4, 5, PAL.calBlue);
  drawCenteredPixelText(ctx, 'CAL SOCCER', scX + 1, scY + 2, scW - 2, PAL.calGoldHi, 1);
  drawCenteredPixelText(ctx, '3 - 1', scX + 1, scY + 10, scW - 2, '#fff5b8', 1);
  nctx.save();
  nctx.globalAlpha = 0.90;
  rect(nctx, scX + 1, scY + 1, scW - 2, 15, '#1d4a8a');
  drawCenteredPixelText(nctx, 'CAL SOCCER', scX + 1, scY + 2, scW - 2, PAL.calGoldHi, 1);
  drawCenteredPixelText(nctx, '3 - 1', scX + 1, scY + 10, scW - 2, '#ffffff', 1);
  nctx.restore();

  // Open West Gate entrance stone mat aligned directly to `b.doorTile` (`(169, 44)`)
  box(ctx, ox - 4, westDoorY - 10, 12, 20, PAL.graniteHi, PAL.outStone);
  rect(ctx, ox - 2, westDoorY - 4, 4, 4, '#ffffff'); // Tiny soccer ball icon!
  px(ctx, ox - 1, westDoorY - 3, PAL.charcoalDark);
  px(ctx, ox + 1, westDoorY - 1, PAL.charcoalDark);
  drawSoftGlow(nctx, ox + 2, westDoorY, 10, 10, PAL.winNightHi, 0.65);

  // --- 23F. 4 STADIUM NIGHT FLOODLIGHT TOWERS WASHING THE PITCH IN MATCH-NIGHT GLOW! ---
  const towers = [
    [ox + 16, oy + 4],
    [ox + fw - 18, oy + 4],
    [ox + 16, oy + fh - 12],
    [ox + fw - 18, oy + fh - 12],
  ];
  for (const [lx, ly] of towers) {
    rect(ctx, lx, ly - 18, 2, 20, P.pressSteel);
    box(ctx, lx - 5, ly - 23, 12, 6, P.pressWhite, PAL.outSlate);
    rect(ctx, lx - 4, ly - 22, 10, 4, '#fffce0');
    drawSoftGlow(nctx, lx + 1, ly - 20, 24, 18, '#fff7cc', 0.88);
  }
  drawAmbientWash(nctx, midX, midY, 118, 72, '#fff9d6', 0.28);

  return { baseCanvas: g.base.canvas, nightCanvas: g.night.canvas, worldX: g.worldX, worldY: g.worldY, sortY: g.sortY };
}

/* ============================================================================
 * EXPORTED BUILDER MAP (All 23 Campus, Historic Halls, Frat Row & Sports Venues)
 * ========================================================================== */

export const CAMPUS_OUTER_BUILDERS = {
  memorial_stadium: bakeMemorialStadium,
  greek_theatre: bakeGreekTheatre,
  haas_business: bakeHaasBusiness,
  hearst_mining: bakeHearstMining,
  cv_starr: bakeCvStarr,
  vlsb: bakeVlsb,
  physics_hall: bakePhysicsHall,
  faculty_club: bakeFacultyClub,
  soda_cory_jacobs: bakeSodaCoryJacobs,
  rsf_haas_pavilion: bakeRsfHaasPavilion,
  piedmont_frat_row: bakePiedmontFratRow,
  dwinelle_hall: bakeDwinelleHall,
  wurster_hall: bakeWursterHall,
  evans_hall: bakeEvansHall,
  california_hall: bakeCaliforniaHall,
  zellerbach_hall: bakeZellerbachHall,
  chemistry_plaza: bakeChemistryPlaza,
  bowles_hall: bakeBowlesHall,
  ihouse: bakeIhouse,
  boalt_law: bakeBoaltLaw,
  hertz_morrison: bakeHertzMorrison,
  hellman_tennis: bakeHellmanTennis,
  witter_soccer: bakeWitterSoccer,
};
