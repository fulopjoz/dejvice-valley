/**
 * Berkeley Valley — Shared Architectural Pixel-Art Helpers (`src/art/buildings/helpers.js`)
 *
 * Used by all 4 building artist modules (`campusCore.js`, `campusOuter.js`,
 * `downtownShops.js`, `southsideAndDorms.js`) so all 36 buildings share cohesive
 * Stardew-grade pixel discipline, warm colored outlines, crisp depth shadows,
 * and glowing night overlays.
 */

import { TILE_SIZE } from '../../config.js';
import {
  PAL,
  createPixelCanvas,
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
  mixHex,
} from '../palette.js';

export const T = TILE_SIZE;

/**
 * Create a building sprite canvas bundle aligned to footprint `(b.tx, b.ty, b.w, b.h)`,
 * with `padTop` pixels above the footprint for 3/4 rooflines/towers and `padSide`/`padBot` margins.
 */
export function makeBuildingCanvases(b, padTop = 32, padSide = 10, padBot = 8) {
  const fw = b.w * T;
  const fh = b.h * T;
  const cw = fw + padSide * 2;
  const ch = fh + padTop + padBot;
  const base = createPixelCanvas(cw, ch);
  const night = createPixelCanvas(cw, ch);
  return {
    base,
    night,
    ctx: base.ctx,
    nctx: night.ctx,
    fw,
    fh,
    ox: padSide,
    oy: padTop,
    cw,
    ch,
    worldX: b.tx * T - padSide,
    worldY: b.ty * T - padTop,
    sortY: (b.ty + b.h) * T - 2,
  };
}

/** Draw a classic wooden, bronze, or glass entrance doorway with warm night threshold spill. */
export function drawDoor(ctx, nctx, x, y, w, h, opts = {}) {
  const {
    frame = PAL.woodDark,
    panel = PAL.woodMid,
    glass = true,
    doubleDoor = w >= 14,
    arched = false,
    steps = true,
    warmColor = PAL.winNightMid,
  } = opts;

  if (arched && w >= 8) {
    rect(ctx, x, y + 2, w, h - 2, frame);
    rect(ctx, x + 1, y + 1, w - 2, 1, frame);
    rect(ctx, x + 2, y, w - 4, 1, frame);
    rect(ctx, x + 1, y + 2, w - 2, h - 3, panel);
    rect(ctx, x + 2, y + 1, w - 4, 1, panel);
  } else {
    box(ctx, x, y, w, h, panel, frame);
  }

  if (glass && w >= 8 && h >= 10) {
    const gx = x + 2;
    const gy = y + (arched ? 3 : 2);
    const gw = w - 4;
    const gh = Math.max(4, Math.floor(h * 0.56));
    rect(ctx, gx, gy, gw, gh, PAL.winDayMid);
    rect(ctx, gx, gy, gw, 1, PAL.winDayDark);
    px(ctx, gx + 1, gy + Math.max(1, gh - 2), PAL.winDayHi);
    if (gw >= 5) px(ctx, gx + 2, gy + Math.max(1, gh - 3), PAL.winDayHi);

    if (nctx) {
      rect(nctx, gx, gy, gw, gh, warmColor);
      if (gw >= 4 && gh >= 4) {
        rect(nctx, gx + 1, gy + 1, gw - 2, gh - 2, PAL.winNightCore);
      }
      if (doubleDoor) {
        rect(nctx, x + (w >> 1), gy, 1, gh, frame);
      }
      nctx.save();
      nctx.globalAlpha = 0.45;
      rect(nctx, x - 1, y + h, w + 2, 3, PAL.winNightHi);
      nctx.restore();
    }
  }

  if (doubleDoor && w >= 12) {
    const midX = x + (w >> 1);
    rect(ctx, midX, y + 2, 1, h - 3, frame);
    px(ctx, midX - 2, y + Math.floor(h * 0.64), PAL.calGoldHi);
    px(ctx, midX + 2, y + Math.floor(h * 0.64), PAL.calGoldHi);
  } else {
    px(ctx, x + w - 3, y + Math.floor(h * 0.64), PAL.calGoldHi);
  }

  if (steps) {
    rect(ctx, x - 2, y + h, w + 4, 2, PAL.graniteLight);
    rect(ctx, x - 2, y + h + 2, w + 4, 1, PAL.graniteDark);
  }
}

/** Draw a crisp wooden, brass, or modern framed pixel signboard with optional night illumination. */
export function drawSignboard(ctx, nctx, x, y, w, h, label, bg, fg, border = PAL.outWarm, glowNight = true) {
  box(ctx, x, y, w, h, bg, border);
  if (h >= 7) {
    rect(ctx, x + 1, y + 1, Math.max(1, w - 2), 1, 'rgba(255,255,255,0.22)');
  }
  const ty = y + Math.floor((h - 5) * 0.5);
  drawCenteredPixelText(ctx, label, x + 1, ty, Math.max(1, w - 2), fg, 1, PAL.outDark);
  if (nctx && glowNight) {
    nctx.save();
    nctx.globalAlpha = 0.90;
    drawCenteredPixelText(nctx, label, x + 1, ty, Math.max(1, w - 2), fg, 1);
    nctx.restore();
  }
}

/** Enhanced pixel storefront sign (supports neon rim, wood plaque, backlit box, and night aura). */
export function drawPixelSign(ctx, nctx, x, y, w, h, label, opts = {}) {
  const {
    bg = PAL.charcoalDark,
    fg = PAL.creamHi,
    border = PAL.outWarm,
    neonBorder = null,
    backlit = false,
    glowNight = true,
    scale = 1,
  } = opts;

  box(ctx, x, y, w, h, bg, border);
  if (neonBorder) {
    rect(ctx, x + 1, y + 1, w - 2, 1, neonBorder);
    rect(ctx, x + 1, y + h - 2, w - 2, 1, neonBorder);
  }
  const ty = y + Math.floor((h - 5 * scale) * 0.5);
  drawCenteredPixelText(ctx, label, x + 1, ty, w - 2, fg, scale, PAL.outDark);

  if (nctx && glowNight) {
    nctx.save();
    if (backlit) {
      nctx.globalAlpha = 0.45;
      rect(nctx, x + 1, y + 1, w - 2, h - 2, bg);
    }
    if (neonBorder) {
      nctx.globalAlpha = 0.85;
      rect(nctx, x + 1, y + 1, w - 2, 1, neonBorder);
      rect(nctx, x + 1, y + h - 2, w - 2, 1, neonBorder);
    }
    nctx.globalAlpha = 0.95;
    drawCenteredPixelText(nctx, label, x + 1, ty, w - 2, fg, scale);
    nctx.restore();
  }
}

/** Draw a classical fluted stone column (Doric, Ionic, or Corinthian) with base, flutes & capital. */
export function drawColumn(ctx, x, y, w, h, opts = {}) {
  const {
    hi = PAL.graniteHi,
    light = PAL.graniteLight,
    mid = PAL.graniteMid,
    dark = PAL.graniteDark,
    outline = PAL.outStone,
    order = 'ionic', // 'doric' | 'ionic' | 'corinthian'
  } = opts;

  // Capital
  const capH = order === 'corinthian' ? 4 : 3;
  box(ctx, x - 1, y, w + 2, capH, hi, outline);
  if (order === 'ionic') {
    px(ctx, x - 1, y + 2, dark);
    px(ctx, x + w, y + 2, dark);
  } else if (order === 'corinthian') {
    rect(ctx, x, y + 2, w, 1, mid);
    px(ctx, x + 1, y + 2, hi);
    px(ctx, x + w - 2, y + 2, hi);
  }

  // Fluted shaft
  const shaftY = y + capH;
  const shaftH = Math.max(4, h - capH - 3);
  box(ctx, x, shaftY, w, shaftH, light, outline);
  if (w >= 4) {
    rect(ctx, x + 1, shaftY, Math.max(1, Math.floor((w - 2) * 0.45)), shaftH, hi);
    rect(ctx, x + w - 2, shaftY, 1, shaftH, dark);
  }
  if (w >= 6) {
    // Subtle vertical flute groove down center
    rect(ctx, x + (w >> 1), shaftY + 1, 1, Math.max(1, shaftH - 2), mid);
  }

  // Base plinth
  box(ctx, x - 1, y + h - 3, w + 2, 3, light, outline);
  rect(ctx, x, y + h - 2, w, 1, hi);
}

/** Draw an arched Beaux-Arts / Victorian window with stone keystone, mullions & warm night glow. */
export function drawArchedWindow(ctx, nctx, x, y, w, h, opts = {}) {
  const {
    frame = PAL.graniteHi,
    sill = PAL.graniteDark,
    keystone = PAL.graniteHi,
    mullions = true,
    lit = true,
    warmColor = PAL.winNightMid,
    nightAlpha = 1.0,
    recessShadow = true,
  } = opts;

  drawWindow(ctx, nctx, x, y, w, h, {
    arched: true,
    frame,
    sill,
    mullions,
    lit,
    warmColor,
    nightAlpha,
  });

  // Top keystone accent + subtle arch recess shadow
  if (w >= 7) {
    const cx = x + (w >> 1);
    rect(ctx, cx - 1, y - 1, 3, 2, keystone);
    px(ctx, cx, y - 1, PAL.creamHi);
  }
  if (recessShadow && w >= 6 && h >= 8) {
    rect(ctx, x + 1, y + 2, w - 2, 1, 'rgba(30, 36, 48, 0.28)');
  }
}

/** Draw a classical Beaux-Arts triangular stone pediment with raking cornice and recessed tympanum. */
export function drawPediment(ctx, cx, y, width, height, opts = {}) {
  const {
    trim = PAL.graniteHi,
    fill = PAL.graniteMid,
    shadow = PAL.graniteDark,
    outline = PAL.outStone,
    emblemColor = null,
  } = opts;

  const h = Math.max(6, height | 0);
  const halfBase = Math.max(6, Math.floor(width * 0.5));

  for (let row = 0; row < h; row++) {
    const t = h > 1 ? row / (h - 1) : 1;
    const hw = Math.max(1, Math.round(halfBase * t));
    const py = y + row;
    px(ctx, cx - hw - 1, py, outline);
    px(ctx, cx + hw, py, outline);
    rect(ctx, cx - hw, py, hw * 2, 1, row <= 1 || row === h - 1 ? trim : fill);
    if (row >= 2 && row <= h - 2 && hw > 3) {
      rect(ctx, cx - hw + 1, py, 2, 1, trim);
      rect(ctx, cx + hw - 3, py, 2, 1, shadow);
      if (row === 2) rect(ctx, cx - hw + 3, py, Math.max(1, (hw - 3) * 2), 1, shadow);
    }
  }
  rect(ctx, cx - halfBase - 1, y + h, halfBase * 2 + 2, 1, outline);
  if (emblemColor && h >= 10) {
    pixelEllipse(ctx, cx, y + Math.floor(h * 0.62), Math.max(3, Math.floor(halfBase * 0.16)), Math.max(2, Math.floor(h * 0.2)), emblemColor);
  }
}

/** Draw a projecting horizontal architectural cornice with dentil blocks and shadow lip. */
export function drawCornice(ctx, x, y, w, h = 5, opts = {}) {
  const {
    hi = PAL.graniteHi,
    mid = PAL.graniteLight,
    dark = PAL.graniteDark,
    outline = PAL.outStone,
    dentils = true,
  } = opts;

  box(ctx, x, y, w, h, mid, outline);
  rect(ctx, x + 1, y + 1, Math.max(1, w - 2), 1, hi);
  if (dentils && h >= 4) {
    for (let dx = x + 2; dx < x + w - 2; dx += 4) {
      rect(ctx, dx, y + h - 2, 2, 1, dark);
    }
  }
  drawEavesShadow(ctx, x + 1, y + h, Math.max(1, w - 2), 2);
}

/** Draw a steep Second Empire dark-slate Mansard roof with standing seams & cresting (South Hall). */
export function drawMansardRoof(ctx, x, y, w, h, opts = {}) {
  const {
    hi = PAL.slateHi,
    mid = PAL.slateMid,
    dark = PAL.slateDark,
    deep = PAL.slateDeep,
    outline = PAL.outSlate,
    inset = 7,
    cresting = true,
  } = opts;

  for (let row = 0; row < h; row++) {
    const t = h > 1 ? row / (h - 1) : 1;
    // Slight concave Second Empire flare at bottom eaves
    const curInset = Math.round(inset * Math.pow(1 - t, 0.85));
    const rx = x + curInset;
    const rw = Math.max(4, w - curInset * 2);
    px(ctx, rx - 1, y + row, outline);
    px(ctx, rx + rw, y + row, outline);
    const band = (row % 3 === 0) ? mid : (row % 3 === 2) ? deep : dark;
    rect(ctx, rx, y + row, rw, 1, row === 0 ? hi : band);
    // Standing seams / slate shingle ticks
    for (let sx = rx + 4; sx < rx + rw - 3; sx += 7) {
      px(ctx, sx, y + row, sx < x + w * 0.48 ? hi : deep);
    }
  }
  // Top ridge deck + cast-iron cresting
  const topX = x + inset;
  const topW = Math.max(4, w - inset * 2);
  rect(ctx, topX - 1, y - 1, topW + 2, 1, outline);
  if (cresting) {
    rect(ctx, topX + 2, y - 3, Math.max(2, topW - 4), 1, outline);
    for (let cx = topX + 3; cx < topX + topW - 3; cx += 4) {
      rect(ctx, cx, y - 4, 1, 3, hi);
    }
  }
  // Flared overhanging cornice lip
  rect(ctx, x - 1, y + h, w + 2, 1, outline);
  rect(ctx, x, y + h - 1, w, 1, hi);
  drawEavesShadow(ctx, x, y + h + 1, w, 3);
}

/** Draw a Craftsman / California wood-shingle or terracotta pitched gable/hip roof with rafter tails. */
export function drawShingleRoof(ctx, x, y, w, h, opts = {}) {
  const {
    style = 'wood', // 'wood' | 'terracotta' | 'slate' | 'copper'
    hipInset = 6,
    rafterTails = true,
    rafterColor = PAL.woodDeep,
  } = opts;

  drawTiledRoof(ctx, x, y, w, h, style, hipInset);
  drawEavesShadow(ctx, x + 1, y + h + 1, Math.max(1, w - 2), 3);
  if (rafterTails) {
    for (let rx = x + 3; rx < x + w - 3; rx += 7) {
      rect(ctx, rx, y + h + 1, 2, 3, rafterColor);
    }
  }
}

/** Draw an arched glass-and-steel canopy roof (BART Plaza, Jacobs solar canopy, Haas Pavilion). */
export function drawCurvedGlassRoof(ctx, x, y, w, h, opts = {}) {
  const {
    glassHi = PAL.winDayHi,
    glassMid = PAL.winDayMid,
    glassDark = PAL.winDayDark,
    ribColor = PAL.charcoalHi,
    outline = PAL.outSlate,
    ribSpacing = 18,
  } = opts;

  for (let row = 0; row < h; row++) {
    const t = h > 1 ? row / (h - 1) : 1;
    const inset = Math.round((1 - Math.sin(t * Math.PI * 0.5)) * Math.min(12, Math.floor(w * 0.12)));
    const rx = x + inset;
    const rw = Math.max(4, w - inset * 2);
    const col = row % 4 === 0 ? glassHi : row < h * 0.45 ? glassHi : row < h * 0.8 ? glassMid : glassDark;
    rect(ctx, rx, y + row, rw, 1, col);
    px(ctx, rx, y + row, outline);
    px(ctx, rx + rw - 1, y + row, outline);
  }
  // Curved structural ribs + sky glint
  for (let rx = x + ribSpacing; rx < x + w - ribSpacing * 0.5; rx += ribSpacing) {
    rect(ctx, rx, y + 2, 2, Math.max(2, h - 2), ribColor);
  }
  rect(ctx, x, y + h - 1, w, 2, outline);
  drawEavesShadow(ctx, x + 1, y + h + 1, Math.max(1, w - 2), 2);
}

/** Draw crisp architectural stone entrance stairs (horizontal N/S or vertical E/W facing). */
export function drawStairs(ctx, x, y, w, steps = 4, opts = {}) {
  const {
    orientation = 'horizontal', // 'horizontal' (steps run L-R, descend down) | 'vertical' (descend left/right)
    stepDepth = 3,
    treadHi = PAL.graniteHi,
    treadLight = PAL.graniteLight,
    riser = PAL.graniteDark,
    outline = PAL.outStone,
    cheekWalls = false,
    flared = false,
  } = opts;

  if (orientation === 'horizontal') {
    for (let s = 0; s < steps; s++) {
      const flare = flared ? s * 2 : 0;
      const sx = x - flare;
      const sw = w + flare * 2;
      const sy = y + s * stepDepth;
      rect(ctx, sx, sy, sw, Math.max(1, stepDepth - 1), (s & 1) === 0 ? treadHi : treadLight);
      rect(ctx, sx, sy + stepDepth - 1, sw, 1, riser);
      px(ctx, sx - 1, sy, outline);
      px(ctx, sx + sw, sy, outline);
    }
    if (cheekWalls) {
      const totalH = steps * stepDepth;
      box(ctx, x - 4, y - 1, 4, totalH + 1, treadLight, outline);
      box(ctx, x + w, y - 1, 4, totalH + 1, treadLight, outline);
    }
  } else {
    // Vertical stairs (e.g., Sproul Hall west-facing steps descending left!)
    const h = w; // use w param as vertical span
    for (let s = 0; s < steps; s++) {
      const sx = x + s * stepDepth;
      rect(ctx, sx, y, Math.max(1, stepDepth - 1), h, (s & 1) === 0 ? treadHi : treadLight);
      rect(ctx, sx + stepDepth - 1, y, 1, h, riser);
    }
    rect(ctx, x, y - 1, steps * stepDepth, 1, outline);
    rect(ctx, x, y + h, steps * stepDepth, 1, outline);
  }
}

/** Soft pixel cast shadow beneath overhanging roof eaves, cornices, awnings, or balconies. */
export function drawEavesShadow(ctx, x, y, w, depth = 3) {
  if (w <= 0 || depth <= 0) return;
  ctx.save();
  for (let row = 0; row < depth; row++) {
    ctx.fillStyle = `rgba(28, 20, 22, ${(0.34 * (1 - row / (depth + 0.5))).toFixed(2)})`;
    ctx.fillRect(x | 0, (y + row) | 0, w | 0, 1);
  }
  ctx.restore();
}

/** Layered warm pixel light halo on `nightCanvas` for glowing lanterns, neon signs & open doors. */
export function drawWarmGlow(nctx, cx, cy, rx, ry = rx, color = PAL.winNightHi, alpha = 0.45) {
  if (!nctx) return;
  nctx.save();
  nctx.globalAlpha = alpha * 0.55;
  pixelEllipse(nctx, cx, cy, rx, ry, color);
  nctx.globalAlpha = alpha;
  pixelEllipse(nctx, cx, cy, rx * 0.58, ry * 0.58, PAL.winNightCore);
  nctx.restore();
}

/** Textured architectural poured concrete wall (Moffitt, MLK, Stadium, Greek, Southside dorms). */
export function drawConcreteWall(ctx, x, y, w, h, opts = {}) {
  const {
    hi = PAL.concHi,
    light = PAL.concLight,
    mid = PAL.concMid,
    dark = PAL.concDark,
    panelH = 8,
    panelW = 14,
    seed = 51,
  } = opts;

  rect(ctx, x, y, w, h, mid);
  for (let row = 0; row < h; row += panelH) {
    const shade = ((row / panelH) & 1) === 0 ? light : mid;
    rect(ctx, x, y + row, w, Math.min(panelH - 1, h - row), shade);
    if (row + panelH - 1 < h) {
      rect(ctx, x, y + row + panelH - 1, w, 1, dark);
    }
    for (let col = 0; col < w; col += panelW) {
      const r = hash2D(x + col, y + row, seed);
      if (col > 0) rect(ctx, x + col, y + row, 1, Math.min(panelH, h - row), dark);
      // Tiny concrete form-tie dot
      if (col + 4 < w && row + 3 < h && r < 0.6) {
        px(ctx, x + col + 4, y + row + 3, dark);
      }
    }
  }
  rect(ctx, x, y, w, 1, hi);
  if (h >= 4) rect(ctx, x, y + h - 2, w, 2, dark);
}

/** Warm painted California stucco wall with organic texture (Downtown & Southside storefronts). */
export function drawStuccoWall(ctx, x, y, w, h, baseCol = PAL.creamMid, hiCol = PAL.creamHi, shadeCol = PAL.creamDark, seed = 79) {
  rect(ctx, x, y, w, h, baseCol);
  for (let py = 0; py < h; py += 2) {
    for (let px0 = 0; px0 < w; px0 += 3) {
      const r = hash2D(x + px0, y + py, seed);
      if (r < 0.16) rect(ctx, x + px0, y + py, Math.min(2, w - px0), 1, hiCol);
      else if (r > 0.84) rect(ctx, x + px0, y + py, Math.min(2, w - px0), 1, shadeCol);
    }
  }
  rect(ctx, x, y, w, 2, hiCol);
  if (h >= 5) rect(ctx, x, y + h - 2, w, 2, shadeCol);
}

/** Cozy draped Edison string lights across patios & beer gardens. */
export function drawStringLights(ctx, nctx, x1, y1, x2, y2, sag = 5, count = 8, color = PAL.winNightCore) {
  const steps = Math.max(12, Math.abs(x2 - x1));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lx = Math.round(x1 + (x2 - x1) * t);
    const ly = Math.round(y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag);
    px(ctx, lx, ly, PAL.outWarm);
  }
  for (let b = 1; b < count; b++) {
    const t = b / count;
    const lx = Math.round(x1 + (x2 - x1) * t);
    const ly = Math.round(y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag);
    px(ctx, lx, ly + 1, PAL.calGoldHi);
    if (nctx) {
      drawWarmGlow(nctx, lx, ly + 1, 2.5, 2.5, color, 0.75);
    }
  }
}

/** Organic cascading pixel ivy cluster (Caffe Strada pergola, Jupiter walls, historic brick). */
export function drawIvyCluster(ctx, x, y, w, h, seed = 97, flowers = false) {
  for (let py = 0; py < h; py += 3) {
    for (let px0 = 0; px0 < w; px0 += 4) {
      const r = hash2D(x + px0, y + py, seed);
      if (r < 0.72) {
        const cx = x + px0 + 1;
        const cy = y + py + 1;
        pixelEllipse(ctx, cx, cy, 2.6, 2.1, PAL.outLeaf);
        pixelEllipse(ctx, cx, cy, 2.0, 1.6, r < 0.35 ? PAL.oakDark : PAL.oakMid);
        px(ctx, cx - 1, cy - 1, PAL.oakHi);
        if (flowers && r > 0.56) {
          px(ctx, cx, cy, r > 0.64 ? PAL.flowerPink : PAL.poppyHi);
        }
      }
    }
  }
}

export {
  PAL,
  createPixelCanvas,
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
  mixHex,
};
