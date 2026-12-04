/**
 * Berkeley Valley — Handcrafted Stardew-Style Flora, Trees, Micro-Landmarks & Campus Props
 *
 * Pre-bakes multi-layered crisp pixel sprites onto offscreen canvases:
 * - Coast Live Oaks, Blue-Gum Eucalyptus, Coast Redwoods, Pollarded London Planes, Blossom trees
 *   (split into trunk + swaying canopy so player walks naturally behind canopies with smooth fade)
 * - Cal Micro-Landmarks: Bronze UC Seal, 4.0 Ball, Founders' Rock, Ludwig's Fountain (4-frame anim),
 *   Physics Hall "NL" Nobel Laureate Parking, Charter Hill Big "C"
 * - Living Campus Props: Sproul Club Canopies, Vintage Lampposts (with night glow), Benches,
 *   Picnic Blankets, California Golden Poppies, Bike Racks, Fire Pits, Umbrella Bistro Tables, Signposts
 */

import {
  PAL,
  createPixelCanvas,
  px,
  rect,
  box,
  roundBox,
  pixelEllipse,
  drawGroundShadow,
  drawPixelText,
  drawCenteredPixelText,
  hash2D,
  createRng,
} from './palette.js';

/**
 * Helper to draw a rich Stardew-style scalloped foliage puff cluster:
 * dark outline -> deep underside -> mid base -> sunlit upper-left clusters -> pixel leaf highlights.
 */
function paintFoliageCluster(ctx, blobs, colors, seed = 101) {
  const { out, deep, dark, mid, hi } = colors;
  const rng = createRng(seed);

  // 1. Colored dark foliage outline (+1px around every puff)
  for (const b of blobs) {
    pixelEllipse(ctx, b.cx, b.cy, b.rx + 1.1, b.ry + 1.1, out, 0);
  }
  // 2. Deep shadow fill
  for (const b of blobs) {
    pixelEllipse(ctx, b.cx, b.cy + 0.5, b.rx, b.ry, deep, 0);
  }
  // 3. Dark foliage volume
  for (const b of blobs) {
    pixelEllipse(ctx, b.cx - 0.5, b.cy - 0.6, b.rx * 0.94, b.ry * 0.9, dark, 0);
  }
  // 4. Mid vibrant leaf puffs shifted toward top-left sunlight
  for (const b of blobs) {
    pixelEllipse(ctx, b.cx - 1.2, b.cy - 1.8, b.rx * 0.82, b.ry * 0.76, mid, 0.14);
  }
  // 5. Warm sunlit highlight crowns + Stardew leaf-tuft dither clusters
  for (const b of blobs) {
    if (b.sun !== false) {
      pixelEllipse(ctx, b.cx - 2.0, b.cy - 2.8, b.rx * 0.54, b.ry * 0.46, hi, 0.25);
    }
    // Hand-placed tiny 2x1 / 1x1 leaf sparkles
    const tufts = Math.max(3, Math.floor((b.rx * b.ry) / 14));
    for (let i = 0; i < tufts; i++) {
      const a = rng() * Math.PI * 2;
      const dist = Math.sqrt(rng()) * 0.78;
      const lx = Math.round(b.cx + Math.cos(a) * b.rx * dist);
      const ly = Math.round(b.cy + Math.sin(a) * b.ry * dist);
      const isUpperLeft = (lx < b.cx + 2 && ly < b.cy + 1);
      const col = isUpperLeft ? (rng() < 0.55 ? hi : mid) : (rng() < 0.5 ? dark : deep);
      px(ctx, lx, ly, col);
      if (rng() < 0.55) px(ctx, lx + 1, ly, col);
    }
  }
}

/* ============================================================================
 * TREES (Split into Trunk + Swaying Canopy for Stardew Depth & Canopy Fade)
 * ========================================================================== */

function bakeOakTree(variant = 0) {
  const w = 52;
  const h = 58;
  const anchorX = 26;
  const anchorY = 53;

  const trunk = createPixelCanvas(w, h);
  const canopy = createPixelCanvas(w, h);
  const tctx = trunk.ctx;
  const cctx = canopy.ctx;

  // Soft wide dappled oak shadow
  drawGroundShadow(tctx, 8, 46, 36, 10, 0.28);

  // Gnarled Coast Live Oak trunk + flared roots
  const tx = anchorX - 4;
  const ty = 32;
  // Roots flaring into grass
  rect(tctx, tx - 3, anchorY - 3, 14, 3, PAL.outWood);
  rect(tctx, tx - 2, anchorY - 2, 12, 2, PAL.woodDark);
  px(tctx, tx - 2, anchorY - 2, PAL.woodMid);
  px(tctx, tx + 9, anchorY - 1, PAL.woodDeep);
  // Main trunk
  rect(tctx, tx - 1, ty, 10, anchorY - ty - 1, PAL.outWood);
  rect(tctx, tx, ty, 8, anchorY - ty - 1, PAL.woodDark);
  rect(tctx, tx, ty + 1, 3, anchorY - ty - 3, PAL.woodMid);
  rect(tctx, tx + 1, ty + 2, 1, anchorY - ty - 6, PAL.woodLight);
  // Subtle mossy knot & bark texture
  px(tctx, tx + 4, ty + 6, PAL.woodDeep);
  px(tctx, tx + 5, ty + 11, PAL.woodDeep);
  px(tctx, tx + 2, ty + 14, PAL.oakDark);
  px(tctx, tx + 1, ty + 15, PAL.oakMid);
  // Forking branches disappearing into canopy
  rect(tctx, tx - 3, ty - 2, 4, 4, PAL.woodDark);
  rect(tctx, tx + 6, ty - 2, 4, 4, PAL.woodDeep);

  // Lush asymmetrical Stardew oak crown
  const shift = (variant - 1) * 2;
  const blobs = [
    { cx: 14 + shift * 0.5, cy: 29, rx: 10, ry: 8 },
    { cx: 38 + shift * 0.5, cy: 29, rx: 10, ry: 8, sun: false },
    { cx: 26, cy: 31, rx: 13, ry: 9, sun: false },
    { cx: 17 + shift * 0.3, cy: 20, rx: 11, ry: 9 },
    { cx: 34 + shift * 0.3, cy: 21, rx: 11, ry: 9 },
    { cx: 25 + shift * 0.2, cy: 14, rx: 12, ry: 9 },
    { cx: 21, cy: 23, rx: 9, ry: 7 },
  ];
  const palette = variant === 2
    ? { out: PAL.outLeaf, deep: PAL.oakDeep, dark: PAL.oakDark, mid: PAL.gladeMid, hi: PAL.gladeHi }
    : { out: PAL.outLeaf, deep: PAL.oakDeep, dark: PAL.oakDark, mid: PAL.oakMid, hi: PAL.oakHi };
  paintFoliageCluster(cctx, blobs, palette, 200 + variant * 17);

  return {
    trunkCanvas: trunk.canvas,
    canopyCanvas: canopy.canvas,
    w, h, anchorX, anchorY,
    canopyTop: 4, canopyBottom: 38,
    swayAmp: 0.9,
    kind: 'oak',
  };
}

function bakeEucalyptusTree(variant = 0) {
  // Tall majestic Blue-Gum Eucalyptus with pale peeling bark & silvery sage tufted crown
  const w = 44;
  const h = 76;
  const anchorX = 22;
  const anchorY = 71;

  const trunk = createPixelCanvas(w, h);
  const canopy = createPixelCanvas(w, h);
  const tctx = trunk.ctx;
  const cctx = canopy.ctx;

  drawGroundShadow(tctx, 9, 65, 26, 8, 0.26);

  // Tall slightly curving creamy-pale eucalyptus trunk
  const curve = variant === 0 ? -1 : 1;
  for (let y = 26; y < anchorY; y++) {
    const t = (y - 26) / (anchorY - 26);
    const cx = Math.round(anchorX + Math.sin(t * Math.PI) * curve);
    const half = t > 0.85 ? 3 : 2;
    rect(tctx, cx - half - 1, y, half * 2 + 2, 1, PAL.outStone);
    rect(tctx, cx - half, y, half * 2, 1, PAL.eucBarkMid);
    rect(tctx, cx - half, y, Math.max(1, half), 1, PAL.eucBarkHi);
    // Peeling vertical bark strips (iconic Berkeley Eucalyptus Grove detail!)
    if ((y + variant * 3) % 7 === 0) {
      px(tctx, cx + half - 1, y, PAL.woodMid);
      px(tctx, cx + half - 1, y + 1, PAL.eucBarkDark);
    }
    if ((y + variant * 5) % 11 === 0) {
      px(tctx, cx - half + 1, y, PAL.eucBarkDark);
    }
  }
  // Upper branches
  rect(tctx, anchorX - 6, 26, 4, 2, PAL.eucBarkDark);
  rect(tctx, anchorX + 3, 24, 5, 2, PAL.eucBarkDark);

  // Airy multi-tufted blue-green Eucalyptus crown
  const blobs = [
    { cx: 12, cy: 29, rx: 8, ry: 7 },
    { cx: 32, cy: 27, rx: 8, ry: 7, sun: false },
    { cx: 22, cy: 24, rx: 10, ry: 8 },
    { cx: 15, cy: 17, rx: 9, ry: 7 },
    { cx: 29, cy: 16, rx: 9, ry: 7 },
    { cx: 22, cy: 11, rx: 10, ry: 7 },
    { cx: 20 + curve * 2, cy: 32, rx: 7, ry: 5, sun: false },
  ];
  paintFoliageCluster(cctx, blobs, {
    out: '#223836',
    deep: PAL.eucDeep,
    dark: PAL.eucDark,
    mid: PAL.eucMid,
    hi: PAL.eucHi,
  }, 310 + variant * 29);

  return {
    trunkCanvas: trunk.canvas,
    canopyCanvas: canopy.canvas,
    w, h, anchorX, anchorY,
    canopyTop: 3, canopyBottom: 38,
    swayAmp: 1.4,
    kind: 'eucalyptus',
  };
}

function bakeRedwoodTree(variant = 0) {
  // Towering Coast Redwood (Faculty Glade, Strawberry Creek, VLSB)
  const w = 44;
  const h = 76;
  const anchorX = 22;
  const anchorY = 71;

  const trunk = createPixelCanvas(w, h);
  const canopy = createPixelCanvas(w, h);
  const tctx = trunk.ctx;
  const cctx = canopy.ctx;

  drawGroundShadow(tctx, 8, 65, 28, 9, 0.30);

  // Stout cinnamon-red fibrous trunk
  rect(tctx, anchorX - 5, 42, 10, anchorY - 42, PAL.outBrick);
  rect(tctx, anchorX - 4, 42, 8, anchorY - 42, PAL.redwoodMid);
  rect(tctx, anchorX - 4, 42, 3, anchorY - 43, PAL.redwoodHi);
  rect(tctx, anchorX + 2, 42, 2, anchorY - 42, PAL.redwoodDark);
  // Flared root buttresses
  rect(tctx, anchorX - 6, anchorY - 4, 12, 4, PAL.outBrick);
  rect(tctx, anchorX - 5, anchorY - 3, 10, 3, PAL.redwoodMid);
  rect(tctx, anchorX - 5, anchorY - 3, 3, 2, PAL.redwoodHi);
  // Vertical fibrous bark grooves
  for (let y = 44; y < anchorY - 3; y += 3) {
    px(tctx, anchorX - 1, y, PAL.redwoodDark);
    px(tctx, anchorX + 1, y + 1, PAL.outBrick);
  }

  // Tiered conical emerald boughs from bottom to spire tip
  const tiers = [
    { y: 46, rx: 16, ry: 7 },
    { y: 37, rx: 14, ry: 7 },
    { y: 28, rx: 12, ry: 6 },
    { y: 20, rx: 9, ry: 6 },
    { y: 12, rx: 6, ry: 5 },
    { y: 6, rx: 3.5, ry: 4 },
  ];
  const blobs = [];
  for (let i = 0; i < tiers.length; i++) {
    const tr = tiers[i];
    const jitter = ((i + variant) & 1) ? -1 : 1;
    blobs.push({ cx: anchorX - tr.rx * 0.45 + jitter, cy: tr.y + 1, rx: tr.rx * 0.58, ry: tr.ry * 0.72 });
    blobs.push({ cx: anchorX + tr.rx * 0.45 + jitter, cy: tr.y + 1, rx: tr.rx * 0.58, ry: tr.ry * 0.72, sun: false });
    blobs.push({ cx: anchorX, cy: tr.y - 1, rx: tr.rx * 0.68, ry: tr.ry * 0.85 });
  }
  paintFoliageCluster(cctx, blobs, {
    out: '#14301e',
    deep: PAL.redwoodLeafDeep,
    dark: PAL.redwoodLeafDark,
    mid: PAL.redwoodLeafMid,
    hi: PAL.redwoodLeafHi,
  }, 420 + variant * 19);

  return {
    trunkCanvas: trunk.canvas,
    canopyCanvas: canopy.canvas,
    w, h, anchorX, anchorY,
    canopyTop: 2, canopyBottom: 53,
    swayAmp: 0.7,
    kind: 'redwood',
  };
}

function bakeLondonPlaneTree(variant = 0) {
  // Pollarded London Plane trees lining Campanile Esplanade
  const w = 38;
  const h = 48;
  const anchorX = 19;
  const anchorY = 44;

  const trunk = createPixelCanvas(w, h);
  const canopy = createPixelCanvas(w, h);
  const tctx = trunk.ctx;
  const cctx = canopy.ctx;

  drawGroundShadow(tctx, 7, 38, 24, 7, 0.25);

  // Sculptural pale-mottled pollarded trunk + knuckles
  rect(tctx, anchorX - 3, 25, 6, 18, PAL.outStone);
  rect(tctx, anchorX - 2, 25, 4, 18, PAL.eucBarkMid);
  rect(tctx, anchorX - 2, 25, 2, 18, PAL.eucBarkHi);
  px(tctx, anchorX, 31, PAL.eucBarkDark);
  px(tctx, anchorX - 1, 37, PAL.woodMid);
  // Knobby pollarded candelabra arms
  rect(tctx, anchorX - 7, 23, 14, 3, PAL.outStone);
  rect(tctx, anchorX - 6, 24, 12, 2, PAL.eucBarkMid);

  // Neat sculpted golden-lime crown
  const blobs = [
    { cx: 12, cy: 19, rx: 8, ry: 7 },
    { cx: 26, cy: 19, rx: 8, ry: 7, sun: false },
    { cx: 19, cy: 16, rx: 11, ry: 8 },
    { cx: 19, cy: 11, rx: 8, ry: 6 },
  ];
  paintFoliageCluster(cctx, blobs, {
    out: PAL.outLeaf,
    deep: PAL.planeDeep,
    dark: PAL.planeDark,
    mid: PAL.planeMid,
    hi: PAL.planeHi,
  }, 530 + variant * 13);

  return {
    trunkCanvas: trunk.canvas,
    canopyCanvas: canopy.canvas,
    w, h, anchorX, anchorY,
    canopyTop: 4, canopyBottom: 27,
    swayAmp: 0.75,
    kind: 'plane',
  };
}

function bakeBlossomTree(variant = 0) {
  // Flowering campus cherry/magnolia accent tree (cozy Stardew spring pink!)
  const w = 44;
  const h = 50;
  const anchorX = 22;
  const anchorY = 46;

  const trunk = createPixelCanvas(w, h);
  const canopy = createPixelCanvas(w, h);
  const tctx = trunk.ctx;
  const cctx = canopy.ctx;

  drawGroundShadow(tctx, 8, 40, 28, 8, 0.25);

  rect(tctx, anchorX - 3, 27, 6, 18, PAL.outWood);
  rect(tctx, anchorX - 2, 27, 4, 18, PAL.woodDark);
  rect(tctx, anchorX - 2, 28, 2, 16, PAL.woodMid);

  const blobs = [
    { cx: 13, cy: 23, rx: 9, ry: 7 },
    { cx: 31, cy: 23, rx: 9, ry: 7, sun: false },
    { cx: 22, cy: 22, rx: 11, ry: 8 },
    { cx: 17, cy: 14, rx: 9, ry: 7 },
    { cx: 27, cy: 14, rx: 9, ry: 7 },
    { cx: 22, cy: 10, rx: 8, ry: 6 },
  ];
  paintFoliageCluster(cctx, blobs, {
    out: '#5c2d42',
    deep: '#9e4c6f',
    dark: PAL.blossomDark,
    mid: PAL.blossomMid,
    hi: PAL.blossomHi,
  }, 640 + variant * 23);

  return {
    trunkCanvas: trunk.canvas,
    canopyCanvas: canopy.canvas,
    w, h, anchorX, anchorY,
    canopyTop: 3, canopyBottom: 31,
    swayAmp: 1.0,
    kind: 'blossom',
  };
}

/* ============================================================================
 * MICRO-LANDMARKS — Photo-Accurate UC Berkeley Lore Spots!
 * (UC Seal, 4.0 Ball, Founders' Rock, Ludwig's Fountain, NL Parking, Big "C")
 * ========================================================================== */

function bakeUcSeal() {
  // Real photo (`campus-lore/uc-seal/closeup_01.jpg`):
  // Flush circular weathered antiqued bronze medallion set inside light-gray diagonal Sierra granite pavers!
  const w = 36;
  const h = 32;
  const { canvas, ctx } = createPixelCanvas(w, h);
  const cx = 18;
  const cy = 16;

  // Light-gray granite paver surround with diagonal mortar seams
  pixelEllipse(ctx, cx, cy, 16, 13, '#b5b4b0');
  pixelEllipse(ctx, cx, cy, 15, 12, '#d6d5d0');
  for (let d = -12; d <= 12; d++) {
    px(ctx, cx + d, cy + Math.round(d * 0.78), '#a6a5a1');
    px(ctx, cx + d, cy - Math.round(d * 0.78), '#a6a5a1');
  }
  // Antiqued bronze medallion rim & outer inscription ring ("MEMORIAL GLADE · 1997")
  pixelEllipse(ctx, cx, cy, 12.5, 10, '#3a2c1e');
  pixelEllipse(ctx, cx, cy, 11.6, 9.2, '#7d6245');
  pixelEllipse(ctx, cx, cy, 10.6, 8.3, '#a6865f');
  pixelEllipse(ctx, cx, cy, 9.4, 7.3, '#826748');

  // Subtle beaded inner pearl ring
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    px(ctx, Math.round(cx + Math.cos(ang) * 7.8), Math.round(cy + Math.sin(ang) * 6.0), '#caa97c');
  }
  // Inner seal face: radiant 5-pointed star + sunburst + large open book ("LET THERE BE LIGHT")
  pixelEllipse(ctx, cx, cy, 7.0, 5.3, '#6b5339');
  pixelEllipse(ctx, cx, cy, 6.2, 4.6, '#997a54');
  // Starburst rays & bright 5-pointed star at top center
  px(ctx, cx, cy - 3, '#f2d99b');
  px(ctx, cx - 1, cy - 2, '#dfb976');
  px(ctx, cx, cy - 2, '#fff0be');
  px(ctx, cx + 1, cy - 2, '#dfb976');
  px(ctx, cx - 2, cy - 1, '#c9a365');
  px(ctx, cx + 2, cy - 1, '#c9a365');
  // Large open book filling center of seal!
  rect(ctx, cx - 4, cy, 8, 4, '#54402b');
  rect(ctx, cx - 3, cy, 3, 3, '#d4b483');
  rect(ctx, cx + 1, cy, 3, 3, '#d4b483');
  px(ctx, cx - 2, cy + 1, '#7d6245');
  px(ctx, cx + 2, cy + 1, '#7d6245');
  // "1868" ribbon glint below book
  rect(ctx, cx - 2, cy + 4, 4, 1, '#e0c082');

  return { canvas, w, h, anchorX: 18, anchorY: 16, groundLayer: true };
}

function bakeFourOhBall() {
  // Real photo (`campus-lore/4-0-ball/front_01.jpg`, `wide_01.jpg`):
  // Classic tall tapered pale Sierra granite drinking fountain pedestal with a small dark-bronze
  // drinking basin jutting out in front, crowned by the smooth spherical granite 4.0 Ball!
  const w = 28;
  const h = 38;
  const { canvas, ctx } = createPixelCanvas(w, h);
  const night = createPixelCanvas(w, h);
  const cx = 14;

  drawGroundShadow(ctx, 5, 29, 18, 7, 0.30);

  // Flared granite foot plinth resting on Campanile Esplanade brick
  box(ctx, cx - 7, 29, 14, 5, '#d5d2ca', PAL.outStone);
  rect(ctx, cx - 6, 30, 12, 1, '#f2efe8');

  // Tall gently tapering pale Sierra granite pedestal shaft
  for (let y = 14; y <= 29; y++) {
    const t = (y - 14) / 15;
    const hw = Math.round(4 + t * 2);
    px(ctx, cx - hw - 1, y, PAL.outStone);
    px(ctx, cx + hw, y, PAL.outStone);
    rect(ctx, cx - hw, y, hw, 1, '#e6e3db');
    rect(ctx, cx, y, hw, 1, '#c8c4bc');
  }
  // Signature small dark-bronze drinking fountain basin jutting out from upper front face!
  pixelEllipse(ctx, cx, 18, 5.2, 2.6, '#292c2e');
  pixelEllipse(ctx, cx, 17.5, 4.2, 1.8, '#4e5457');
  rect(ctx, cx - 2, 17, 4, 1, '#7a8285');
  // Tiny silver water bubbler spout
  px(ctx, cx, 16, '#dbe8ed');

  // Iconic Smooth Polished Pale Sierra Granite Sphere ("The 4.0 Ball") perched cleanly on top!
  pixelEllipse(ctx, cx, 9, 6.2, 6.2, PAL.outStone);
  pixelEllipse(ctx, cx, 9, 5.2, 5.2, '#b0aca3');
  pixelEllipse(ctx, cx - 0.6, 8.4, 4.4, 4.4, '#d8d4cc');
  pixelEllipse(ctx, cx - 1.2, 7.6, 3.2, 3.1, '#ebe8e0');
  pixelEllipse(ctx, cx - 1.8, 6.8, 1.8, 1.6, '#ffffff');
  // Subtle lucky golden shimmer at dusk/night
  pixelEllipse(night.ctx, cx - 1, 7, 2.8, 2.5, PAL.calGoldHi);
  px(night.ctx, cx, 16, PAL.waterSparkle);

  return {
    canvas,
    nightCanvas: night.canvas,
    w, h, anchorX: cx, anchorY: 33,
    lights: [{ rx: cx, ry: 10, radius: 36, color: '#ffe182' }],
  };
}

function bakeFoundersRock() {
  // Real photo (`campus-lore/founders-rock/front_01.jpg`):
  // Rugged steeply-peaked dark-gray volcanic/granite crag draped with lush climbing woodland ferns
  // & moss, inset with the real weathered pale cream-white marble tablet ("FOUNDERS ROCK 1860")!
  const w = 48;
  const h = 38;
  const { canvas, ctx } = createPixelCanvas(w, h);

  drawGroundShadow(ctx, 4, 27, 40, 9, 0.32);

  // Steep asymmetric craggy dark-gray rock silhouette (peaking upper-right like real photo!)
  pixelEllipse(ctx, 25, 21, 19, 12, '#2d2d2c');
  pixelEllipse(ctx, 29, 13, 11, 10, '#2d2d2c');
  pixelEllipse(ctx, 14, 24, 10, 7, '#2d2d2c');

  pixelEllipse(ctx, 25, 21, 18, 11, '#545452');
  pixelEllipse(ctx, 29, 13, 10, 9, '#5e5e5b');
  pixelEllipse(ctx, 14, 24, 9, 6, '#5c5955');
  // Weathered lighter stone ridges & sunlit upper crag highlights
  pixelEllipse(ctx, 28, 10, 7, 5, '#7a7a75');
  pixelEllipse(ctx, 27, 8, 4, 2.8, '#969690');
  pixelEllipse(ctx, 14, 22, 6, 4, '#7d7569');
  // Earthy russet mineral patch on left rock flank (exact detail from `front_01.jpg`!)
  pixelEllipse(ctx, 17, 22, 5, 3.5, '#7d533c');

  // Lush climbing green woodland ferns & deep olive moss draping left shoulder!
  const fernPts = [[11, 18], [15, 15], [19, 13], [13, 21], [21, 22], [24, 25], [35, 24], [8, 25]];
  for (const [fx, fy] of fernPts) {
    pixelEllipse(ctx, fx, fy, 4, 2.8, '#284723');
    pixelEllipse(ctx, fx, fy - 0.5, 3, 2, '#447835');
    px(ctx, fx - 1, fy - 1, '#68a349');
  }

  // AUTHENTIC Pale Weathered Cream-White Marble Tablet inset on right rock face!
  box(ctx, 23, 15, 13, 10, '#dedad2', '#3d3c39');
  rect(ctx, 24, 16, 11, 2, '#f0ece4');
  // Subtle engraved lettering lines ("FOUNDERS ROCK / 1860")
  rect(ctx, 25, 18, 9, 1, '#9c968c');
  rect(ctx, 26, 20, 7, 1, '#aba59b');
  rect(ctx, 26, 22, 6, 1, '#9c968c');
  // Lichen speckles on lower foreground stone
  px(ctx, 20, 29, '#c8d1ba');
  px(ctx, 22, 28, '#d4dcc7');
  px(ctx, 29, 29, '#68a349');

  return { canvas, w, h, anchorX: 24, anchorY: 31 };
}

function bakeLudwigsFountain() {
  // Real photo (`campus-tier1/sproul-plaza/front_02.jpg`):
  // Wide, low, circular warm-tan concrete rim basin embedded in Upper Sproul brick plaza
  // (students sit right on its flat broad concrete ledge!), with vertical sparkling central jets!
  const w = 52;
  const h = 38;
  const frames = [];
  const night = createPixelCanvas(w, h);
  const cx = 26;
  const cy = 23;

  for (let f = 0; f < 4; f++) {
    const { canvas, ctx } = createPixelCanvas(w, h);

    drawGroundShadow(ctx, 2, 16, 48, 19, 0.28);

    // Low broad circular warm-tan concrete wall & flat wide seating rim (`front_02.jpg`!)
    pixelEllipse(ctx, cx, cy + 3, 24, 12, PAL.outStone);
    pixelEllipse(ctx, cx, cy + 3, 23, 11, '#998f80');
    pixelEllipse(ctx, cx, cy, 23.5, 11.5, PAL.outStone);
    pixelEllipse(ctx, cx, cy, 22.5, 10.6, '#c7bfb0');
    pixelEllipse(ctx, cx - 1, cy - 0.6, 21.5, 9.8, '#dfd8cb');

    // Recessed circular blue water pool inside broad rim
    pixelEllipse(ctx, cx, cy + 0.5, 17.5, 7.6, PAL.outWater);
    pixelEllipse(ctx, cx, cy + 0.8, 16.6, 6.8, PAL.waterDark);
    pixelEllipse(ctx, cx, cy + 0.4, 15.6, 6.0, PAL.waterMid);
    pixelEllipse(ctx, cx - 2, cy - 0.4, 11, 4.0, PAL.waterHi);

    // Animated expanding ripples across pool
    const rShift = (f * 3) % 10;
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2 + f * 0.4;
      px(ctx, Math.round(cx + Math.cos(ang) * (5 + (rShift % 8))), Math.round(cy + Math.sin(ang) * (2 + (rShift % 4) * 0.5)), PAL.waterFoam);
    }

    // Authentic Vertical Bubbling Sparkling White Water Jets rising directly from pool (NO tall statue!)
    const mainH = 9 + (f & 1) * 2;
    rect(ctx, cx - 1, cy - mainH, 3, mainH + 1, PAL.waterFoam);
    rect(ctx, cx, cy - mainH - 1, 1, mainH + 1, '#ffffff');
    px(ctx, cx - 2, cy - mainH + 2 + (f % 2), PAL.waterSparkle);
    px(ctx, cx + 2, cy - mainH + 3 - (f % 2), PAL.waterSparkle);
    // Two smaller flanking bubbling jets
    const sideH = 5 + ((f + 1) & 1);
    for (const sx of [cx - 8, cx + 8]) {
      rect(ctx, sx, cy - sideH, 2, sideH + 1, PAL.waterFoam);
      px(ctx, sx, cy - sideH - 1, '#ffffff');
      px(ctx, sx + ((f & 1) ? 1 : -1), cy - 1, PAL.waterSparkle);
    }
    // White bubbling splash foam at jet bases
    pixelEllipse(ctx, cx, cy + 1, 4, 1.8, PAL.waterSparkle);

    frames.push(canvas);
  }

  // Soft sparkling underwater night pool glow
  pixelEllipse(night.ctx, cx, cy + 1, 14, 5.5, 'rgba(130, 224, 255, 0.50)');
  pixelEllipse(night.ctx, cx, cy - 3, 4, 5, 'rgba(220, 248, 255, 0.55)');

  return {
    frames,
    canvas: frames[0],
    nightCanvas: night.canvas,
    w, h, anchorX: cx, anchorY: 29,
    lights: [{ rx: cx, ry: cy, radius: 56, color: '#9ee8ff' }],
  };
}

function bakeNlParking() {
  // Real photo (`campus-lore/physics-nl-parking/nl_sign_01.jpg`):
  // Asphalt bays marked in crisp white "NL" & T-bars, fronted by UC Berkeley's unmistakable
  // Deep Berkeley Blue sign with California Gold diagonal header bar ("Reserved for Nobel Laureate")!
  const w = 80;
  const h = 44;
  const { canvas, ctx } = createPixelCanvas(w, h);
  const night = createPixelCanvas(w, h);

  // Crisp painted white parking bay lines & T-bars on asphalt (3 bays side-by-side)
  const bayW = 24;
  for (let i = 0; i <= 3; i++) {
    const lx = 4 + i * bayW;
    rect(ctx, lx, 18, 2, 24, PAL.crosswalk);
  }
  rect(ctx, 4, 18, 74, 2, PAL.crosswalk);

  // White stenciled "NL" pavement markings inside each bay (authentic `nl_sign_01.jpg`!)
  for (let i = 0; i < 3; i++) {
    const bx = 4 + i * bayW;
    drawCenteredPixelText(ctx, 'NL', bx + 2, 26, bayW - 2, PAL.crosswalk, 1, PAL.asphaltDeep);
    rect(ctx, bx + 6, 33, 12, 1, 'rgba(236, 231, 218, 0.72)');
    drawCenteredPixelText(night.ctx, 'NL', bx + 2, 26, bayW - 2, PAL.calGoldHi, 1);
  }

  // Two Authentic Tall UC Berkeley "Reserved for Nobel Laureate" Metal Signs on Silver Posts!
  for (const sx of [16, 64]) {
    // Galvanized metal post
    rect(ctx, sx - 1, 14, 2, 7, PAL.outSlate);
    rect(ctx, sx - 1, 14, 1, 6, PAL.concHi);
    // Tall dark Berkeley Blue sign plate (#0a2540)
    box(ctx, sx - 8, 1, 16, 15, '#0a2540', PAL.outSlate);
    // Iconic California Gold diagonal-cut top header bar!
    rect(ctx, sx - 7, 2, 14, 2, PAL.calGold);
    rect(ctx, sx - 7, 4, 9, 1, PAL.calGold);
    // Crisp white "NL" & tiny white rule lines + light-gray footer bar
    drawCenteredPixelText(ctx, 'NL', sx - 7, 6, 14, '#ffffff', 1);
    rect(ctx, sx - 6, 12, 12, 1, '#9bb2c9');
    rect(ctx, sx - 7, 14, 14, 1, '#cfd4d9');

    // Reflective gleam at night
    rect(night.ctx, sx - 7, 2, 14, 2, PAL.calGoldHi);
    drawCenteredPixelText(night.ctx, 'NL', sx - 7, 6, 14, '#ffffff', 1);
  }

  return { canvas, nightCanvas: night.canvas, w, h, anchorX: 40, anchorY: 26, groundLayer: true };
}

function bakeBigC() {
  // Real photo (`campus-lore/big-c/front_01.jpg`, `aerial_01.jpg`):
  // Bold flat bright California-Gold concrete "C" embedded right into the steep emerald Charter Hill
  // meadow slope, with subtle 3D concrete thickness along its inner lower rim + tiny overlook bench!
  const w = 72;
  const h = 54;
  const { canvas, ctx } = createPixelCanvas(w, h);
  const night = createPixelCanvas(w, h);

  // Sunlit emerald Charter Hill grassy meadow clearing (`front_01.jpg`!)
  pixelEllipse(ctx, 36, 31, 34, 20, PAL.grassShade);
  pixelEllipse(ctx, 36, 29, 32, 18, PAL.grassMid);
  pixelEllipse(ctx, 35, 27, 27, 15, PAL.grassSun);

  // Giant Gleaming California Gold Concrete "C" tilted slightly onto the hillside!
  const ox = 17;
  const oy = 11;
  // Subtle dark grass/earth trench border & 3D concrete thickness shadow
  rect(ctx, ox + 4, oy + 2, 26, 6, PAL.outWarm);
  rect(ctx, ox + 1, oy + 4, 10, 19, PAL.outWarm);
  rect(ctx, ox + 4, oy + 21, 26, 6, PAL.outWarm);
  rect(ctx, ox + 24, oy + 4, 6, 5, PAL.outWarm);
  rect(ctx, ox + 24, oy + 18, 6, 5, PAL.outWarm);

  // Thick warm golden concrete body (#fdb515 / #ffca28)
  rect(ctx, ox + 4, oy + 1, 25, 5, '#fdb515');
  rect(ctx, ox + 2, oy + 3, 8, 18, '#fdb515');
  rect(ctx, ox + 4, oy + 19, 25, 5, '#fdb515');
  rect(ctx, ox + 23, oy + 3, 6, 4, '#fdb515');
  rect(ctx, ox + 23, oy + 17, 6, 4, '#fdb515');

  // Crisp sunlit top edge highlight & stepped concrete bevel ribs inside bottom bar (`front_01.jpg`!)
  rect(ctx, ox + 4, oy + 1, 24, 2, '#ffe066');
  rect(ctx, ox + 2, oy + 3, 3, 17, '#ffe066');
  rect(ctx, ox + 4, oy + 19, 24, 2, '#ffe066');
  for (let rx = ox + 8; rx <= ox + 24; rx += 4) {
    rect(ctx, rx, oy + 21, 1, 3, '#c98408');
  }
  rect(ctx, ox + 9, oy + 6, 14, 1, '#c98408');

  // Authentic Tiny Wooden Charter Hill Overlook Bench sitting right beside the C's opening (`front_01.jpg`!)
  box(ctx, ox + 35, oy + 12, 11, 5, PAL.woodMid, PAL.outWood);
  rect(ctx, ox + 36, oy + 13, 9, 1, PAL.woodHi);

  // Subtle California golden poppies & grass tufts framing the slope
  const poppyCoords = [[10, 34], [14, 39], [57, 32], [60, 37], [46, 42], [20, 42]];
  for (const [px0, py0] of poppyCoords) {
    px(ctx, px0, py0 + 1, PAL.oakDark);
    rect(ctx, px0 - 1, py0 - 1, 2, 2, PAL.poppyMid);
    px(ctx, px0, py0 - 1, PAL.poppyHi);
  }

  // Nighttime golden illumination on the Big "C" visible across Berkeley & the Bay!
  rect(night.ctx, ox + 4, oy + 1, 25, 5, PAL.calGoldHi);
  rect(night.ctx, ox + 2, oy + 3, 8, 18, PAL.calGoldHi);
  rect(night.ctx, ox + 4, oy + 19, 25, 5, PAL.calGoldHi);
  rect(night.ctx, ox + 23, oy + 3, 6, 4, PAL.calGoldHi);
  rect(night.ctx, ox + 23, oy + 17, 6, 4, PAL.calGoldHi);

  return {
    canvas,
    nightCanvas: night.canvas,
    w, h, anchorX: 36, anchorY: 44,
    lights: [{ rx: 32, ry: 22, radius: 86, color: '#ffda6b' }],
  };
}

/* ============================================================================
 * LIVING CAMPUS & TOWN PROPS
 * ========================================================================== */

function bakeSproulCanopy(variant = 0) {
  // Vibrant UC Berkeley Sproul Plaza club tabling pop-up canopy + folding table!
  const w = 38;
  const h = 36;
  const { canvas, ctx } = createPixelCanvas(w, h);
  const night = createPixelCanvas(w, h);

  const schemes = [
    { top: PAL.calBlueHi, mid: PAL.calBlue, dark: PAL.calBlueDark, trim: PAL.calGold, cloth: PAL.calBlue, label: 'CAL' },
    { top: PAL.calGoldHi, mid: PAL.calGold, dark: PAL.calGoldDark, trim: PAL.calBlue, cloth: PAL.calBlue, label: 'CLUB' },
    { top: PAL.awningRedHi, mid: PAL.awningRedMid, dark: PAL.awningRedDark, trim: PAL.creamHi, cloth: PAL.awningRedDark, label: 'BOBA' },
    { top: PAL.patinaLight, mid: PAL.awningTeal, dark: PAL.awningTealDark, trim: PAL.calGoldHi, cloth: PAL.awningTealDark, label: 'ASUC' },
  ];
  const sc = schemes[variant % schemes.length];

  drawGroundShadow(ctx, 4, 26, 30, 8, 0.25);

  // Back & front tent steel poles
  rect(ctx, 5, 13, 2, 18, PAL.outSlate);
  rect(ctx, 6, 13, 1, 17, PAL.concHi);
  rect(ctx, 31, 13, 2, 18, PAL.outSlate);
  rect(ctx, 31, 13, 1, 17, PAL.concMid);

  // Club table draped with tablecloth + stacked flyers & tiny boba fundraiser cups!
  box(ctx, 8, 22, 22, 9, sc.cloth, PAL.outWarm);
  rect(ctx, 9, 23, 20, 2, sc.trim);
  // Flyers & tiny poster on table
  rect(ctx, 11, 21, 5, 2, PAL.creamHi);
  rect(ctx, 17, 21, 4, 2, PAL.calGoldHi);
  rect(ctx, 23, 20, 3, 3, PAL.matchaHi); // boba jar

  // Peaked pyramid pop-up canopy top
  for (let row = 0; row < 12; row++) {
    const inset = Math.max(0, Math.round((11 - row) * 1.15));
    const rx = 3 + inset;
    const rw = w - 6 - inset * 2;
    px(ctx, rx - 1, 2 + row, PAL.outWarm);
    px(ctx, rx + rw, 2 + row, PAL.outWarm);
    const c = row < 4 ? sc.top : row < 9 ? sc.mid : sc.dark;
    rect(ctx, rx, 2 + row, rw, 1, c);
    // Crisp white/sunlit ridge ribs
    if (row > 0 && row < 11) {
      px(ctx, 19, 2 + row, sc.top);
    }
  }
  // Valance banner across canopy front
  box(ctx, 3, 13, 32, 6, sc.mid, PAL.outWarm);
  rect(ctx, 4, 14, 30, 1, sc.trim);
  drawCenteredPixelText(ctx, sc.label, 4, 14, 30, PAL.creamHi, 1, sc.dark);

  // Cozy string light dots under canopy valance at night
  for (let lx = 7; lx <= 31; lx += 6) {
    px(night.ctx, lx, 19, PAL.winNightCore);
  }

  return {
    canvas,
    nightCanvas: night.canvas,
    w, h, anchorX: 19, anchorY: 31,
    lights: [{ rx: 19, ry: 20, radius: 44, color: '#ffd985' }],
  };
}

function bakeLamppost() {
  // Vintage UC Berkeley cast-iron campus globe lamppost
  const w = 16;
  const h = 38;
  const { canvas, ctx } = createPixelCanvas(w, h);
  const night = createPixelCanvas(w, h);

  drawGroundShadow(ctx, 4, 31, 8, 4, 0.30);

  // Fluted bronze/iron pedestal base
  box(ctx, 5, 29, 6, 5, PAL.patinaDark, PAL.outBronze);
  rect(ctx, 6, 30, 2, 3, PAL.patinaMid);

  // Slender iron post
  rect(ctx, 7, 11, 2, 19, PAL.outBronze);
  rect(ctx, 7, 11, 1, 18, PAL.patinaMid);

  // Decorative crossbar
  rect(ctx, 5, 13, 6, 1, PAL.outBronze);

  // Glass globe lantern head
  pixelEllipse(ctx, 8, 7, 4.2, 4.2, PAL.outBronze);
  pixelEllipse(ctx, 8, 7, 3.2, 3.2, PAL.creamMid);
  pixelEllipse(ctx, 7.2, 6.2, 2.0, 2.0, PAL.creamHi);
  // Bronze cap finial
  rect(ctx, 6, 2, 4, 2, PAL.outBronze);
  px(ctx, 8, 1, PAL.patinaMid);

  // Warm glowing golden lantern at dusk/night!
  pixelEllipse(night.ctx, 8, 7, 4.5, 4.5, 'rgba(255, 200, 90, 0.55)');
  pixelEllipse(night.ctx, 8, 7, 3.2, 3.2, PAL.winNightHi);
  pixelEllipse(night.ctx, 8, 7, 1.8, 1.8, '#ffffff');

  return {
    canvas,
    nightCanvas: night.canvas,
    w, h, anchorX: 8, anchorY: 33,
    lights: [{ rx: 8, ry: 8, radius: 78, color: '#ffca6e' }],
  };
}

function bakeBench(vertical = false) {
  const w = vertical ? 16 : 32;
  const h = vertical ? 28 : 20;
  const { canvas, ctx } = createPixelCanvas(w, h);

  if (!vertical) {
    drawGroundShadow(ctx, 2, 13, 28, 6, 0.26);
    // Cast-iron legs
    rect(ctx, 4, 12, 2, 5, PAL.outSlate);
    rect(ctx, 26, 12, 2, 5, PAL.outSlate);
    // Wooden backrest slats
    box(ctx, 3, 4, 26, 7, PAL.woodMid, PAL.outWood);
    rect(ctx, 4, 5, 24, 2, PAL.woodLight);
    rect(ctx, 4, 7, 24, 1, PAL.woodDark);
    rect(ctx, 4, 8, 24, 2, PAL.woodMid);
    // Seat planks
    box(ctx, 2, 10, 28, 5, PAL.woodLight, PAL.outWood);
    rect(ctx, 3, 11, 26, 1, PAL.woodHi);
    rect(ctx, 3, 13, 26, 1, PAL.woodDark);
    // Cast-iron armrests
    rect(ctx, 2, 7, 2, 6, PAL.outSlate);
    rect(ctx, 28, 7, 2, 6, PAL.outSlate);
  } else {
    drawGroundShadow(ctx, 2, 5, 12, 22, 0.25);
    box(ctx, 3, 3, 10, 22, PAL.woodMid, PAL.outWood);
    rect(ctx, 4, 4, 3, 20, PAL.woodLight);
    rect(ctx, 5, 4, 1, 20, PAL.woodHi);
    rect(ctx, 8, 4, 4, 20, PAL.woodDark);
    rect(ctx, 2, 3, 12, 2, PAL.outSlate);
    rect(ctx, 2, 23, 12, 2, PAL.outSlate);
  }

  return { canvas, w, h, anchorX: w >> 1, anchorY: h - 3 };
}

function bakePicnicBlanket(variant = 0) {
  // Cozy Memorial Glade gingham picnic blanket with open textbook & snack!
  const w = 34;
  const h = 24;
  const { canvas, ctx } = createPixelCanvas(w, h);

  const schemes = [
    [PAL.awningRedHi, PAL.creamHi, PAL.awningRedMid],
    [PAL.calBlueHi, PAL.creamHi, PAL.calGold],
    [PAL.poppyMid, PAL.creamHi, PAL.poppyDark],
  ];
  const [c1, c2, c3] = schemes[variant % schemes.length];

  // Subtle folded grass edge
  rect(ctx, 2, 3, 30, 19, PAL.shadowSoft);
  box(ctx, 2, 2, 30, 19, c2, PAL.outWarm);

  // Gingham checker pattern
  for (let y = 3; y < 20; y += 3) {
    for (let x = 3; x < 31; x += 3) {
      const gx = ((x - 3) / 3) | 0;
      const gy = ((y - 3) / 3) | 0;
      const col = (gx & 1) && (gy & 1) ? c3 : ((gx + gy) & 1) ? c1 : c2;
      rect(ctx, x, y, Math.min(3, 31 - x), Math.min(3, 20 - y), col);
    }
  }
  // Open Cal textbook & tiny picnic basket on corner
  box(ctx, 6, 6, 8, 6, PAL.creamHi, PAL.calBlueDark);
  rect(ctx, 10, 7, 1, 4, PAL.concDark);
  box(ctx, 21, 11, 7, 6, PAL.woodLight, PAL.outWood);
  rect(ctx, 22, 12, 5, 1, PAL.woodHi);

  return { canvas, w, h, anchorX: 17, anchorY: 12, groundLayer: true };
}

function bakePoppyPatch(variant = 0) {
  // Animated 2-frame swaying California Golden Poppies & Berkeley Lavender!
  const w = 22;
  const h = 16;
  const frames = [];

  for (let f = 0; f < 2; f++) {
    const { canvas, ctx } = createPixelCanvas(w, h);
    const rng = createRng(800 + variant * 31);
    const sway = f === 0 ? 0 : 1;
    const count = 5 + (variant % 3);

    for (let i = 0; i < count; i++) {
      const fx = 3 + Math.floor(rng() * 15);
      const fy = 4 + Math.floor(rng() * 9);
      // Leaf stem
      px(ctx, fx, fy + 2, PAL.oakDark);
      px(ctx, fx - 1, fy + 1, PAL.oakMid);
      px(ctx, fx + 1, fy + 2, PAL.oakMid);

      if (variant === 2 && (i & 1)) {
        // Berkeley lavender spike
        px(ctx, fx + sway, fy, PAL.lavenderDark);
        px(ctx, fx + sway, fy - 1, PAL.lavenderMid);
        px(ctx, fx + sway, fy - 2, PAL.lavenderHi);
      } else {
        // California Golden Poppy cup!
        const bx = fx + sway;
        px(ctx, bx - 1, fy, PAL.poppyDark);
        px(ctx, bx + 1, fy, PAL.poppyDark);
        px(ctx, bx, fy, PAL.poppyMid);
        px(ctx, bx, fy - 1, PAL.poppyHi);
        if (i % 2 === 0) px(ctx, bx - 1, fy - 1, PAL.poppyMid);
      }
    }
    frames.push(canvas);
  }

  return { frames, canvas: frames[0], w, h, anchorX: 11, anchorY: 12, groundLayer: true };
}

function bakeBikeRack() {
  const w = 34;
  const h = 20;
  const { canvas, ctx } = createPixelCanvas(w, h);

  drawGroundShadow(ctx, 2, 13, 30, 5, 0.24);

  // Metal wave rack loops
  for (let x = 4; x <= 28; x += 6) {
    rect(ctx, x, 9, 4, 7, PAL.outSlate);
    rect(ctx, x + 1, 10, 2, 6, PAL.concHi);
    rect(ctx, x + 1, 12, 2, 4, 'rgba(0,0,0,0)');
  }
  rect(ctx, 3, 15, 28, 2, PAL.concDark);

  // Two cute parked campus pixel bikes (Cal Blue & Coral)
  const bikes = [{ x: 6, col: PAL.calBlueHi }, { x: 19, col: PAL.awningRedHi }];
  for (const bk of bikes) {
    // Wheels
    pixelEllipse(ctx, bk.x + 2, 14, 2.5, 2.5, PAL.outSlate);
    px(ctx, bk.x + 2, 14, PAL.concHi);
    pixelEllipse(ctx, bk.x + 10, 14, 2.5, 2.5, PAL.outSlate);
    px(ctx, bk.x + 10, 14, PAL.concHi);
    // Frame
    rect(ctx, bk.x + 2, 10, 8, 2, bk.col);
    rect(ctx, bk.x + 4, 8, 2, 5, bk.col);
    rect(ctx, bk.x + 9, 7, 2, 6, bk.col);
    // Handlebars & seat
    rect(ctx, bk.x + 8, 6, 3, 1, PAL.outWarm);
    rect(ctx, bk.x + 3, 7, 3, 1, PAL.woodDark);
  }

  return { canvas, w, h, anchorX: 17, anchorY: 16 };
}

function bakeSignpost() {
  const w = 22;
  const h = 28;
  const { canvas, ctx } = createPixelCanvas(w, h);

  drawGroundShadow(ctx, 6, 22, 10, 4, 0.25);

  // Warm cedar post
  box(ctx, 9, 4, 4, 21, PAL.woodMid, PAL.outWood);
  rect(ctx, 10, 5, 1, 19, PAL.woodHi);

  // Two directional wooden sign boards
  box(ctx, 3, 6, 15, 5, PAL.woodLight, PAL.outWood);
  rect(ctx, 4, 7, 13, 1, PAL.woodHi);
  px(ctx, 18, 8, PAL.outWood);
  px(ctx, 17, 8, PAL.woodLight);

  box(ctx, 4, 12, 15, 5, PAL.woodLight, PAL.outWood);
  rect(ctx, 5, 13, 13, 1, PAL.woodHi);
  px(ctx, 3, 14, PAL.outWood);
  px(ctx, 4, 14, PAL.woodLight);

  return { canvas, w, h, anchorX: 11, anchorY: 24 };
}

function bakeFirePit() {
  // Animated 4-frame flickering stone beer-garden fire pit (Jupiter!)
  const w = 24;
  const h = 22;
  const frames = [];
  const nightFrames = [];

  for (let f = 0; f < 4; f++) {
    const { canvas, ctx } = createPixelCanvas(w, h);
    const n = createPixelCanvas(w, h);
    const cx = 12;
    const cy = 14;

    drawGroundShadow(ctx, 2, 12, 20, 8, 0.30);

    // Cobblestone fire ring
    pixelEllipse(ctx, cx, cy, 9.5, 6, PAL.outStone);
    pixelEllipse(ctx, cx, cy, 8.5, 5, PAL.graniteDark);
    pixelEllipse(ctx, cx, cy - 0.5, 7.5, 4.2, PAL.graniteMid);
    pixelEllipse(ctx, cx, cy, 5.5, 3, PAL.outWarm);

    // Logs & glowing embers
    rect(ctx, cx - 4, cy - 1, 8, 2, PAL.woodDeep);
    rect(ctx, cx - 3, cy, 6, 2, PAL.fireDark);

    // Flickering flames
    const sway = (f === 1) ? -1 : (f === 3) ? 1 : 0;
    const fh = 6 + (f & 1) * 2;
    for (const target of [ctx, n.ctx]) {
      pixelEllipse(target, cx, cy - 2, 4.2, 3, PAL.fireDark);
      pixelEllipse(target, cx + sway * 0.5, cy - 3.5, 3.2, fh * 0.45, PAL.fireMid);
      pixelEllipse(target, cx + sway, cy - 4, 1.8, fh * 0.3, PAL.fireHi);
      // Floating ember sparks
      px(target, cx - 2 + f, cy - 7 - (f % 2), PAL.fireHi);
      px(target, cx + 2 - (f % 3), cy - 8 - ((f + 1) % 2), PAL.fireMid);
    }

    frames.push(canvas);
    nightFrames.push(n.canvas);
  }

  return {
    frames,
    nightFrames,
    canvas: frames[0],
    nightCanvas: nightFrames[0],
    w, h, anchorX: 12, anchorY: 16,
    lights: [{ rx: 12, ry: 12, radius: 66, color: '#ff9e42', flicker: true }],
  };
}

function bakeUmbrellaTable(variant = 0) {
  // Sunny café patio bistro table with striped umbrella (FSM, Caffe Strada, Mezzo, Jupiter)
  const w = 30;
  const h = 32;
  const { canvas, ctx } = createPixelCanvas(w, h);
  const colors = [
    [PAL.calBlueHi, PAL.creamHi],
    [PAL.awningRedHi, PAL.creamHi],
    [PAL.matchaMid, PAL.creamHi],
    [PAL.poppyMid, PAL.creamHi],
  ];
  const [c1, c2] = colors[variant % colors.length];

  drawGroundShadow(ctx, 4, 22, 22, 7, 0.25);

  // Two cute wooden bistro chairs left & right
  box(ctx, 3, 18, 6, 8, PAL.woodMid, PAL.outWood);
  rect(ctx, 4, 19, 4, 2, PAL.woodHi);
  box(ctx, 21, 18, 6, 8, PAL.woodMid, PAL.outWood);
  rect(ctx, 22, 19, 4, 2, PAL.woodHi);

  // Center table & pole
  rect(ctx, 14, 14, 2, 13, PAL.outWood);
  pixelEllipse(ctx, 15, 21, 7.5, 4, PAL.outWood);
  pixelEllipse(ctx, 15, 20.5, 6.5, 3.3, PAL.woodLight);
  pixelEllipse(ctx, 15, 20, 5, 2.3, PAL.woodHi);
  // Two tiny espresso/boba cups on table
  px(ctx, 12, 19, PAL.creamHi);
  px(ctx, 17, 20, PAL.matchaHi);

  // Striped café umbrella canopy
  pixelEllipse(ctx, 15, 9, 12.5, 7.5, PAL.outWarm);
  for (let y = 2; y <= 15; y++) {
    for (let x = 3; x <= 27; x++) {
      const dx = (x - 15) / 11.5;
      const dy = (y - 9) / 6.5;
      if (dx * dx + dy * dy <= 1.0) {
        const wedge = Math.floor((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4));
        px(ctx, x, y, (wedge & 1) ? c1 : c2);
      }
    }
  }
  px(ctx, 15, 2, PAL.calGoldHi);

  return { canvas, w, h, anchorX: 15, anchorY: 26 };
}

function bakeBannerPole() {
  // Fluttering Cal Blue & Gold vertical street banner pole (2 frames)
  const w = 16;
  const h = 42;
  const frames = [];

  for (let f = 0; f < 2; f++) {
    const { canvas, ctx } = createPixelCanvas(w, h);
    drawGroundShadow(ctx, 4, 36, 8, 4, 0.25);

    // Pole & finial
    rect(ctx, 7, 3, 2, 35, PAL.outSlate);
    rect(ctx, 7, 3, 1, 34, PAL.concHi);
    px(ctx, 7, 2, PAL.calGoldHi);
    // Horizontal bracket
    rect(ctx, 8, 7, 6, 1, PAL.outSlate);
    rect(ctx, 8, 22, 5, 1, PAL.outSlate);

    // Vertical Cal banner slightly fluttering
    const fl = f === 0 ? 0 : 1;
    box(ctx, 9, 8, 5, 14, PAL.calBlue, PAL.outSlate);
    rect(ctx, 10, 9, 3, 12, PAL.calBlueHi);
    rect(ctx, 10 + fl, 11, 2, 2, PAL.calGoldHi);
    rect(ctx, 10, 15, 3, 2, PAL.calGold);
    rect(ctx, 9 + fl, 21, 5, 1, PAL.calGoldHi);
    frames.push(canvas);
  }

  return { frames, canvas: frames[0], w, h, anchorX: 8, anchorY: 38 };
}

function bakeBush(variant = 0) {
  const w = 24;
  const h = 20;
  const { canvas, ctx } = createPixelCanvas(w, h);

  drawGroundShadow(ctx, 3, 13, 18, 5, 0.22);

  const blobs = [
    { cx: 8, cy: 11, rx: 6, ry: 5 },
    { cx: 16, cy: 11, rx: 6, ry: 5, sun: false },
    { cx: 12, cy: 8, rx: 7, ry: 5 },
  ];
  paintFoliageCluster(ctx, blobs, {
    out: PAL.outLeaf,
    deep: PAL.oakDeep,
    dark: PAL.oakDark,
    mid: PAL.oakMid,
    hi: PAL.oakHi,
  }, 900 + variant * 17);

  // Optional blossoms/poppies/berries on bush
  if (variant === 1) {
    px(ctx, 8, 8, PAL.poppyHi);
    px(ctx, 14, 10, PAL.poppyMid);
    px(ctx, 11, 6, PAL.poppyHi);
  } else if (variant === 2) {
    px(ctx, 9, 9, PAL.lavenderHi);
    px(ctx, 15, 8, PAL.lavenderMid);
    px(ctx, 12, 11, PAL.lavenderHi);
  }

  return { canvas, w, h, anchorX: 12, anchorY: 16 };
}

function bakeFern() {
  const w = 18;
  const h = 14;
  const { canvas, ctx } = createPixelCanvas(w, h);
  // Lush redwood woodland fern fronds
  const fronds = [[-5, -2], [-3, -4], [0, -5], [3, -4], [5, -2], [-4, 1], [4, 1]];
  for (const [dx, dy] of fronds) {
    const cx = 9;
    const cy = 9;
    for (let s = 1; s <= 4; s++) {
      const fx = Math.round(cx + (dx * s) / 4);
      const fy = Math.round(cy + (dy * s) / 4);
      px(ctx, fx, fy, s < 2 ? PAL.redwoodLeafDeep : s < 4 ? PAL.redwoodLeafMid : PAL.redwoodLeafHi);
    }
  }
  return { canvas, w, h, anchorX: 9, anchorY: 11, groundLayer: true };
}

function bakeCreekRock(variant = 0) {
  const w = 20;
  const h = 16;
  const { canvas, ctx } = createPixelCanvas(w, h);
  drawGroundShadow(ctx, 2, 10, 16, 4, 0.24);
  pixelEllipse(ctx, 10, 9, 7 + (variant & 1), 5, PAL.outStone);
  pixelEllipse(ctx, 10, 9, 6 + (variant & 1), 4, PAL.graniteDark);
  pixelEllipse(ctx, 9, 8, 4.5, 3, PAL.graniteMid);
  pixelEllipse(ctx, 8, 7, 2.5, 1.5, PAL.graniteHi);
  if (variant > 0) {
    px(ctx, 12, 6, PAL.oakDark);
    px(ctx, 13, 7, PAL.oakMid);
  }
  return { canvas, w, h, anchorX: 10, anchorY: 12 };
}

function bakePlanter() {
  const w = 24;
  const h = 22;
  const { canvas, ctx } = createPixelCanvas(w, h);
  drawGroundShadow(ctx, 2, 15, 20, 5, 0.25);
  box(ctx, 3, 10, 18, 9, PAL.graniteMid, PAL.outStone);
  rect(ctx, 4, 11, 16, 2, PAL.graniteHi);
  rect(ctx, 4, 16, 16, 2, PAL.graniteDark);
  // Greenery & golden poppies spilling over granite rim
  pixelEllipse(ctx, 12, 8, 8, 4.5, PAL.outLeaf);
  pixelEllipse(ctx, 12, 8, 7, 3.6, PAL.oakMid);
  pixelEllipse(ctx, 10, 7, 4.5, 2.3, PAL.oakHi);
  px(ctx, 8, 6, PAL.poppyHi);
  px(ctx, 12, 5, PAL.poppyMid);
  px(ctx, 15, 7, PAL.poppyHi);
  px(ctx, 14, 8, PAL.lavenderHi);
  return { canvas, w, h, anchorX: 12, anchorY: 18 };
}

function bakeTrashBin() {
  const w = 16;
  const h = 18;
  const { canvas, ctx } = createPixelCanvas(w, h);
  drawGroundShadow(ctx, 3, 13, 10, 4, 0.24);
  // Dual Berkeley Compost (green) + Recycle (blue) bin
  box(ctx, 3, 6, 5, 9, PAL.matchaMid, PAL.outLeaf);
  rect(ctx, 4, 5, 3, 2, PAL.matchaHi);
  box(ctx, 8, 6, 5, 9, PAL.calBlueHi, PAL.outSlate);
  rect(ctx, 9, 5, 3, 2, PAL.bartGlow);
  return { canvas, w, h, anchorX: 8, anchorY: 15 };
}

function bakeLavenderPatch(variant = 0) {
  const w = 22;
  const h = 16;
  const frames = [];
  for (let f = 0; f < 2; f++) {
    const { canvas, ctx } = createPixelCanvas(w, h);
    const rng = createRng(860 + variant * 19);
    const sway = f === 0 ? 0 : 1;
    for (let i = 0; i < 6; i++) {
      const fx = 3 + Math.floor(rng() * 15);
      const fy = 5 + Math.floor(rng() * 8);
      px(ctx, fx, fy + 2, PAL.eucDark);
      px(ctx, fx - 1, fy + 1, PAL.eucMid);
      px(ctx, fx + sway, fy, PAL.lavenderDark);
      px(ctx, fx + sway, fy - 1, PAL.lavenderMid);
      px(ctx, fx + sway, fy - 2, PAL.lavenderHi);
    }
    frames.push(canvas);
  }
  return { frames, canvas: frames[0], w, h, anchorX: 11, anchorY: 12, groundLayer: true };
}

function bakeFlowerBed() {
  const w = 32;
  const h = 18;
  const { canvas, ctx } = createPixelCanvas(w, h);
  // Warm stone garden edging with golden poppies & lavender
  box(ctx, 2, 5, 28, 11, PAL.woodDark, PAL.outStone);
  rect(ctx, 3, 6, 26, 2, PAL.graniteMid);
  rect(ctx, 4, 7, 24, 7, PAL.oakDark);
  for (let x = 5; x < 27; x += 4) {
    rect(ctx, x, 7, 3, 4, PAL.oakMid);
    const c = (x % 8 === 1) ? PAL.poppyMid : (x % 8 === 5) ? PAL.lavenderMid : PAL.poppyHi;
    px(ctx, x + 1, 6, c);
    px(ctx, x + 1, 8, PAL.poppyHi);
    px(ctx, x, 9, PAL.oakHi);
  }
  return { canvas, w, h, anchorX: 16, anchorY: 14, groundLayer: true };
}

function bakeScenicPlaque(label = 'CAL', style = 'wood') {
  // Cozy trail / glade landmark plaque (Memorial Glade, Eucalyptus Grove, Faculty Glade)
  const w = 26;
  const h = 28;
  const { canvas, ctx } = createPixelCanvas(w, h);
  const night = createPixelCanvas(w, h);

  drawGroundShadow(ctx, 4, 21, 18, 5, 0.25);
  // Twin wooden/granite posts
  const postCol = style === 'glade' ? PAL.graniteMid : PAL.woodMid;
  const postOut = style === 'glade' ? PAL.outStone : PAL.outWood;
  box(ctx, 5, 13, 3, 12, postCol, postOut);
  box(ctx, 18, 13, 3, 12, postCol, postOut);

  // Carved plaque board
  const fill = style === 'glade' ? PAL.calBlue : PAL.woodLight;
  const trim = style === 'glade' ? PAL.calGold : PAL.woodHi;
  box(ctx, 3, 4, 20, 12, fill, postOut);
  rect(ctx, 4, 5, 18, 1, trim);
  rect(ctx, 4, 14, 18, 1, style === 'glade' ? PAL.calGoldDark : PAL.woodDark);
  drawCenteredPixelText(ctx, label, 4, 7, 18, style === 'glade' ? PAL.calGoldHi : PAL.creamHi, 1, PAL.outWarm);

  // Tiny wildflower beside base
  px(ctx, 3, 23, PAL.oakDark);
  px(ctx, 3, 22, PAL.poppyMid);
  px(ctx, 22, 23, PAL.oakDark);
  px(ctx, 22, 22, PAL.poppyHi);

  if (style === 'glade') {
    drawCenteredPixelText(night.ctx, label, 4, 7, 18, PAL.calGoldHi, 1);
  }

  return {
    canvas,
    nightCanvas: style === 'glade' ? night.canvas : null,
    w, h, anchorX: 13, anchorY: 24,
    lights: style === 'glade' ? [{ rx: 13, ry: 10, radius: 42, color: '#ffe182' }] : undefined,
  };
}

function bakeSproulBooth(tier = 1) {
  // Upgradable Player Startup Launch Booth on Upper Sproul Plaza (Tier 1 -> Tier 2 -> Tier 3)!
  const t = Math.max(1, Math.min(3, tier | 0));
  const w = 48;
  const h = 46;
  const { canvas, ctx } = createPixelCanvas(w, h);
  const night = createPixelCanvas(w, h);
  const cx = 24;

  if (t === 1) {
    // TIER 1: Charming scrappy wooden folding table + hand-painted cardboard sign + sample gadget!
    drawGroundShadow(ctx, 7, 34, 34, 8, 0.28);

    // Metal/wood folding table legs
    rect(ctx, 11, 29, 2, 10, PAL.outWood);
    rect(ctx, 35, 29, 2, 10, PAL.outWood);
    rect(ctx, 13, 33, 22, 1, PAL.woodDark);

    // Warm wooden folding tabletop + taped craft-paper runner
    box(ctx, 8, 23, 32, 8, PAL.woodLight, PAL.outWood);
    rect(ctx, 9, 24, 30, 2, PAL.woodHi);
    rect(ctx, 14, 24, 20, 6, PAL.creamHi);
    rect(ctx, 14, 29, 20, 1, PAL.calBlue);

    // Hand-painted cardboard easel sign propped behind left side ("DEMO!")
    box(ctx, 9, 10, 18, 13, PAL.dirtLight, PAL.outWood);
    rect(ctx, 10, 11, 16, 11, PAL.creamHi);
    rect(ctx, 10, 11, 16, 2, PAL.calBlue);
    drawCenteredPixelText(ctx, 'DEMO', 10, 15, 16, PAL.outWarm, 1);

    // Sample prototype gadget (tiny glowing LED circuit board!) + flyer stack + tip jar
    box(ctx, 29, 18, 7, 6, PAL.patinaMid, PAL.outSlate);
    px(ctx, 31, 20, PAL.calGoldHi);
    px(ctx, 33, 20, '#66e0ff');
    rect(ctx, 16, 22, 5, 3, PAL.creamMid); // flyers
    box(ctx, 23, 20, 4, 5, PAL.winDayHi, PAL.outSlate); // tip jar
    px(ctx, 24, 23, PAL.calGoldHi);

    // Tiny battery LED glint at night
    px(night.ctx, 31, 20, PAL.winNightCore);
    px(night.ctx, 33, 20, '#66e0ff');

    return {
      canvas,
      nightCanvas: night.canvas,
      w, h, anchorX: cx, anchorY: 39,
      lights: [{ rx: 32, ry: 20, radius: 34, color: '#ffe182' }],
    };
  }

  if (t === 2) {
    // TIER 2: Custom Cal Blue & Gold Pop-Up Canopy + Banner + Glowing Display + Chalkboard!
    drawGroundShadow(ctx, 4, 34, 40, 9, 0.30);

    // Aluminum canopy poles
    rect(ctx, 7, 17, 2, 22, PAL.outSlate);
    rect(ctx, 8, 17, 1, 21, PAL.concHi);
    rect(ctx, 39, 17, 2, 22, PAL.outSlate);
    rect(ctx, 39, 17, 1, 21, PAL.concMid);

    // Draped Berkeley Blue branded tablecloth + gold emblem front skirt
    box(ctx, 10, 26, 28, 12, PAL.calBlue, PAL.outSlate);
    rect(ctx, 11, 27, 26, 2, PAL.calGold);
    drawCenteredPixelText(ctx, 'CAL', 11, 31, 26, PAL.calGoldHi, 1, PAL.calBlueDark);

    // Glowing Acrylic Prototype Display Case + Boxed Merch on table!
    box(ctx, 14, 19, 12, 8, PAL.winDayHi, PAL.outSlate);
    rect(ctx, 16, 22, 8, 4, PAL.calGoldHi); // gleaming prototype inside
    box(ctx, 28, 22, 8, 5, PAL.woodHi, PAL.outWood); // packaged launch box
    rect(ctx, 31, 22, 2, 5, PAL.calBlueHi);

    // Cute wooden A-frame price chalkboard beside right leg
    box(ctx, 39, 28, 8, 11, PAL.charcoalDark, PAL.outWood);
    rect(ctx, 41, 30, 4, 1, PAL.calGoldHi);
    rect(ctx, 41, 33, 5, 1, PAL.creamHi);
    rect(ctx, 41, 35, 3, 1, PAL.matchaHi);

    // Striped Cal Blue & California Gold Peaked Canopy Roof!
    for (let row = 0; row < 12; row++) {
      const inset = Math.max(0, Math.round((11 - row) * 1.35));
      const rx = 5 + inset;
      const rw = w - 10 - inset * 2;
      px(ctx, rx - 1, 4 + row, PAL.outSlate);
      px(ctx, rx + rw, 4 + row, PAL.outSlate);
      for (let x = rx; x < rx + rw; x++) {
        const stripe = (((x - 5) / 6) | 0) & 1;
        px(ctx, x, 4 + row, stripe ? (row < 4 ? PAL.calGoldHi : PAL.calGold) : (row < 4 ? PAL.calBlueHi : PAL.calBlue));
      }
    }
    // Valance banner reading "LAUNCH"
    box(ctx, 5, 15, 38, 7, PAL.calBlueDark, PAL.outSlate);
    rect(ctx, 6, 16, 36, 1, PAL.calGold);
    drawCenteredPixelText(ctx, 'LAUNCH', 6, 16, 36, PAL.calGoldHi, 1);

    // Warm string lights + glowing acrylic display at night!
    for (let lx = 9; lx <= 39; lx += 6) {
      rect(night.ctx, lx, 22, 2, 2, PAL.winNightCore);
    }
    rect(night.ctx, 15, 20, 10, 6, PAL.winNightHi);
    drawCenteredPixelText(night.ctx, 'LAUNCH', 6, 16, 36, PAL.calGoldHi, 1);

    return {
      canvas,
      nightCanvas: night.canvas,
      w, h, anchorX: cx, anchorY: 39,
      lights: [{ rx: cx, ry: 22, radius: 62, color: '#ffd985' }],
    };
  }

  // TIER 3: Sleek Solar-Powered Berkeley Founder Cart (SkyDeck Edition) w/ String Lights & Hologram Sign!
  drawGroundShadow(ctx, 3, 35, 42, 9, 0.32);

  // Rolling Cart Wheels + Brushed Steel & Warm Redwood Counter Cabinet
  pixelEllipse(ctx, 12, 39, 3.2, 3.2, PAL.outSlate);
  px(ctx, 12, 39, PAL.concHi);
  pixelEllipse(ctx, 36, 39, 3.2, 3.2, PAL.outSlate);
  px(ctx, 36, 39, PAL.concHi);

  box(ctx, 7, 25, 34, 14, PAL.redwoodMid, PAL.outWood);
  for (let x = 9; x < 39; x += 4) {
    rect(ctx, x, 26, 2, 11, PAL.woodLight);
  }
  // Sleek illuminated gold trim strip + "SKYDECK" counter plaque
  box(ctx, 11, 28, 26, 8, PAL.calBlueDark, PAL.calGold);
  drawCenteredPixelText(ctx, 'SKYDECK', 11, 30, 26, PAL.calGoldHi, 1);
  // Polished granite countertop + 3 gleaming boxed launch products!
  box(ctx, 5, 23, 38, 3, PAL.graniteHi, PAL.outSlate);
  for (const [bx, col] of [[10, PAL.calGoldHi], [21, '#72f0ff'], [32, PAL.matchaHi]]) {
    box(ctx, bx, 18, 6, 5, col, PAL.outSlate);
    px(ctx, bx + 2, 19, '#ffffff');
  }

  // Brushed Steel Uprights supporting Tilted Photovoltaic Solar Canopy!
  rect(ctx, 8, 10, 2, 14, PAL.outSlate);
  rect(ctx, 38, 10, 2, 14, PAL.outSlate);

  // Gleaming Cal-Blue Tilted Solar Panel Roof Array!
  box(ctx, 3, 2, 42, 9, PAL.calBlueDark, PAL.outSlate);
  for (let px0 = 5; px0 < 42; px0 += 7) {
    rect(ctx, px0, 3, 5, 7, PAL.calBlueHi);
    rect(ctx, px0 + 1, 4, 3, 2, PAL.bartGlow);
  }
  rect(ctx, 4, 10, 40, 2, PAL.calGold);

  // Floating Cyan-Gold Holographic Demo Badge hovering beneath solar roof!
  box(ctx, 13, 12, 22, 6, '#133d5c', '#66e0ff');
  drawCenteredPixelText(ctx, '4.0 HQ', 13, 13, 22, '#bdf7ff', 1);

  // Warm Draped Edison String Lights across cart canopy
  for (let lx = 8; lx <= 40; lx += 5) {
    px(ctx, lx, 12, PAL.calGoldHi);
    rect(night.ctx, lx - 1, 11, 2, 2, PAL.winNightCore);
  }
  // Radiant holographic + marquee glow at night!
  rect(night.ctx, 13, 12, 22, 6, '#5ee6ff');
  drawCenteredPixelText(night.ctx, '4.0 HQ', 13, 13, 22, '#ffffff', 1);
  drawCenteredPixelText(night.ctx, 'SKYDECK', 11, 30, 26, PAL.calGoldHi, 1);

  return {
    canvas,
    nightCanvas: night.canvas,
    w, h, anchorX: cx, anchorY: 41,
    lights: [{ rx: cx, ry: 18, radius: 84, color: '#8ae8ff' }],
  };
}

function bakeSkydeckSign() {
  // Sleek Downtown Berkeley SkyDeck Penthouse Entry Monument Sign (near BART Plaza!)
  const w = 34;
  const h = 36;
  const { canvas, ctx } = createPixelCanvas(w, h);
  const night = createPixelCanvas(w, h);
  const cx = 17;

  drawGroundShadow(ctx, 4, 28, 26, 6, 0.28);
  // Brushed concrete & Berkeley Blue architectural pylon
  box(ctx, 6, 26, 22, 7, PAL.graniteMid, PAL.outStone);
  rect(ctx, 7, 27, 20, 2, PAL.graniteHi);
  box(ctx, 4, 4, 26, 23, PAL.calBlueDark, PAL.outSlate);
  rect(ctx, 5, 5, 24, 2, PAL.calGold);
  rect(ctx, 5, 25, 24, 1, PAL.calGoldDark);
  drawCenteredPixelText(ctx, 'SKYDECK', 5, 9, 24, PAL.calGoldHi, 1);
  drawCenteredPixelText(ctx, 'HQ', 5, 17, 24, '#8ce8ff', 1);

  // Glowing neon SkyDeck sign at night
  drawCenteredPixelText(night.ctx, 'SKYDECK', 5, 9, 24, PAL.calGoldHi, 1);
  drawCenteredPixelText(night.ctx, 'HQ', 5, 17, 24, '#aef2ff', 1);

  return {
    canvas,
    nightCanvas: night.canvas,
    w, h, anchorX: cx, anchorY: 32,
    lights: [{ rx: cx, ry: 14, radius: 64, color: '#8ce8ff' }],
  };
}

/* ============================================================================
 * PUBLIC REGISTRY & FACTORY
 * ========================================================================== */

/**
 * Create and cache the complete sprite bank of trees, micro-landmarks, and props.
 */
export function createPropsAndFloraBank() {
  const trees = {
    oak: [bakeOakTree(0), bakeOakTree(1), bakeOakTree(2)],
    eucalyptus: [bakeEucalyptusTree(0), bakeEucalyptusTree(1)],
    redwood: [bakeRedwoodTree(0), bakeRedwoodTree(1)],
    plane: [bakeLondonPlaneTree(0), bakeLondonPlaneTree(1)],
    london_plane: [bakeLondonPlaneTree(0), bakeLondonPlaneTree(1)],
    blossom: [bakeBlossomTree(0), bakeBlossomTree(1)],
    cherry: [bakeBlossomTree(0), bakeBlossomTree(1)],
  };

  const canopyBlue = bakeSproulCanopy(0);
  const canopyGold = bakeSproulCanopy(1);
  const canopyRed = bakeSproulCanopy(2);
  const canopyTeal = bakeSproulCanopy(3);
  const firePitSprite = bakeFirePit();
  const umbTables = [bakeUmbrellaTable(0), bakeUmbrellaTable(1), bakeUmbrellaTable(2), bakeUmbrellaTable(3)];
  const lavenderSprites = [bakeLavenderPatch(0), bakeLavenderPatch(1)];
  const flowerBedSprite = bakeFlowerBed();
  const sproulBoothTiers = [bakeSproulBooth(1), bakeSproulBooth(2), bakeSproulBooth(3)];
  const skydeckSignSprite = bakeSkydeckSign();
  function bakeBoothStall() {
    // Kulaťák Launch Booth (2x1 stall) — red/cream striped canopy over a wood counter
    const w = 34;
    const h = 22;
    const { canvas, ctx } = createPixelCanvas(w, h);
    drawGroundShadow(ctx, 2, 17, 30, 4, 0.30);
    // Striped canopy
    for (let x = 0; x < w; x += 4) {
      rect(ctx, x + 2, 3, 4, 6, (x / 4) % 2 === 0 ? PAL.awningRedMid : PAL.creamHi);
    }
    rect(ctx, 1, 2, w - 2, 1, PAL.outWarm);
    // Canopy pole + counter
    rect(ctx, 4, 9, 2, 10, PAL.outWood);
    rect(ctx, w - 6, 9, 2, 10, PAL.outWood);
    box(ctx, 2, 12, w - 4, 6, PAL.woodMid, PAL.outWood);
    rect(ctx, 3, 13, w - 6, 2, PAL.woodLight);
    return { canvas, w, h, anchorX: w >> 1, anchorY: h - 3 };
  }

  function bakeTramStop() {
    // 1x1 transit stop post with roof + sign
    const w = 16;
    const h = 28;
    const { canvas, ctx } = createPixelCanvas(w, h);
    drawGroundShadow(ctx, 5, 24, 6, 3, 0.30);
    rect(ctx, 7, 8, 2, 16, PAL.graniteDark);
    rect(ctx, 6, 8, 4, 2, PAL.outStone);
    // Flat roof + sign
    box(ctx, 3, 2, 10, 5, PAL.slateMid, PAL.outSlate);
    rect(ctx, 4, 3, 8, 1, PAL.slateHi);
    rect(ctx, 6, 12, 4, 4, '#ffe182');
    return { canvas, w, h, anchorX: 8, anchorY: h - 3 };
  }

  function bakeClubBunting() {
    // 1x1 club bunting: pole + hanging pennant row (Sincoolka)
    const w = 22;
    const h = 20;
    const { canvas, ctx } = createPixelCanvas(w, h);
    drawGroundShadow(ctx, 9, 17, 4, 2, 0.28);
    rect(ctx, 10, 3, 2, 15, PAL.outWood);
    rect(ctx, 2, 3, 18, 1, PAL.outWarm);
    const colors = [PAL.awningRedHi, PAL.creamHi, '#4a78a8', PAL.poppyMid];
    for (let i = 0; i < 4; i++) {
      const px0 = 3 + i * 4;
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.moveTo(px0, 4);
      ctx.lineTo(px0 + 3, 4);
      ctx.lineTo(px0 + 1.5, 10);
      ctx.closePath();
      ctx.fill();
    }
    return { canvas, w, h, anchorX: 11, anchorY: h - 2 };
  }

  function bakeParkMarker() {
    // 1x1 park marker: small blossom/oak tree
    const w = 18;
    const h = 24;
    const { canvas, ctx } = createPixelCanvas(w, h);
    drawGroundShadow(ctx, 6, 20, 6, 3, 0.28);
    rect(ctx, 8, 13, 2, 8, PAL.woodDark);
    pixelEllipse(ctx, 9, 7, 6, 5, PAL.outLeaf);
    pixelEllipse(ctx, 9, 7, 5, 4, PAL.grassMid);
    pixelEllipse(ctx, 8, 6, 2.6, 2, PAL.grassLight);
    return { canvas, w, h, anchorX: 9, anchorY: h - 4 };
  }

  const boothSprite = bakeBoothStall();
  const tramStopSprite = bakeTramStop();
  const clubBuntingSprite = bakeClubBunting();
  const parkMarkerSprite = bakeParkMarker();


  const props = {
    uc_seal: [bakeUcSeal()],
    four_oh_ball: [bakeFourOhBall()],
    founders_rock: [bakeFoundersRock()],
    ludwigs_fountain: [bakeLudwigsFountain()],
    nl_parking: [bakeNlParking()],
    big_c: [bakeBigC()],
    big_c_hill: [bakeBigC()],
    memorial_glade: [bakeScenicPlaque('GLADE', 'glade')],
    eucalyptus_grove: [bakeScenicPlaque('GROVE', 'wood')],
    faculty_glade: [bakeScenicPlaque('CREEK', 'wood')],
    sproul_booth: sproulBoothTiers,
    skydeck_hq: [skydeckSignSprite],

    sproul_canopy: [canopyBlue, canopyGold, canopyRed, canopyTeal],
    canopy_blue: [canopyBlue],
    canopy_gold: [canopyGold],
    club_table: [canopyBlue, canopyGold, canopyRed, canopyTeal],
    canopy: [canopyBlue, canopyGold, canopyRed, canopyTeal],
    lamppost: [bakeLamppost()],
    lamp: [bakeLamppost()],
    bench: [bakeBench(false)],
    bench_v: [bakeBench(true)],
    picnic_blanket: [bakePicnicBlanket(0), bakePicnicBlanket(1), bakePicnicBlanket(2)],
    blanket: [bakePicnicBlanket(0), bakePicnicBlanket(1), bakePicnicBlanket(2)],
    poppies: [bakePoppyPatch(0), bakePoppyPatch(1), bakePoppyPatch(2)],
    lavender: lavenderSprites,
    flower_bed: [flowerBedSprite],
    flower_patch: [bakePoppyPatch(0), bakePoppyPatch(1), bakePoppyPatch(2)],
    flowers: [bakePoppyPatch(0), bakePoppyPatch(1), bakePoppyPatch(2)],
    bike_rack: [bakeBikeRack()],
    signpost: [bakeSignpost()],
    kulatak_booth: [boothSprite],
    tram_stop: [tramStopSprite],
    tram_stop_dejvicka: [tramStopSprite],
    tram_stop_thakurova: [tramStopSprite],
    sincoolka_club: [clubBuntingSprite],
    park_marker: [parkMarkerSprite],
    park_letna: [parkMarkerSprite],
    park_stromovka: [parkMarkerSprite],
    sign: [bakeSignpost()],
    fire_pit: [firePitSprite],
    firepit: [firePitSprite],
    bistro_table: umbTables,
    cafe_table: umbTables,
    umbrella_table: umbTables,
    banner_pole: [bakeBannerPole()],
    banner: [bakeBannerPole()],
    bush: [bakeBush(0), bakeBush(1), bakeBush(2)],
    hedge: [bakeBush(0), bakeBush(1)],
    shrub: [bakeBush(1), bakeBush(2)],
    fern: [bakeFern()],
    rock: [bakeCreekRock(0), bakeCreekRock(1)],
    boulder: [bakeCreekRock(1), bakeCreekRock(0)],
    planter: [bakePlanter()],
    trash_bin: [bakeTrashBin()],
  };

  function getTree(kind, variant = 0) {
    const key = String(kind || 'oak').toLowerCase().replace(/^tree_/, '');
    const list = trees[key] || trees.oak;
    return list[Math.abs(variant | 0) % list.length];
  }

  function getProp(kind, variant = 0) {
    const key = String(kind || 'bush').toLowerCase();
    if (key.startsWith('tree_') || trees[key]) {
      return { isTree: true, sprite: getTree(key, variant) };
    }
    const list = props[key];
    if (list) {
      return { isTree: false, sprite: list[Math.abs(variant | 0) % list.length] };
    }
    // Graceful smart fallback matching substrings
    if (key.includes('oak')) return { isTree: true, sprite: getTree('oak', variant) };
    if (key.includes('euc')) return { isTree: true, sprite: getTree('eucalyptus', variant) };
    if (key.includes('redwood') || key.includes('pine')) return { isTree: true, sprite: getTree('redwood', variant) };
    if (key.includes('plane')) return { isTree: true, sprite: getTree('plane', variant) };
    if (key.includes('blossom') || key.includes('cherry')) return { isTree: true, sprite: getTree('blossom', variant) };
    if (key.includes('lamp') || key.includes('light')) return { isTree: false, sprite: props.lamppost[0] };
    if (key.includes('canopy') || key.includes('table') || key.includes('tent')) return { isTree: false, sprite: props.sproul_canopy[Math.abs(variant | 0) % 4] };
    if (key.includes('bench')) return { isTree: false, sprite: props.bench[0] };
    if (key.includes('blanket') || key.includes('picnic')) return { isTree: false, sprite: props.picnic_blanket[Math.abs(variant | 0) % 3] };
    if (key.includes('poppy') || key.includes('flower')) return { isTree: false, sprite: props.poppies[Math.abs(variant | 0) % 3] };
    if (key.includes('fire')) return { isTree: false, sprite: props.fire_pit[0] };
    if (key.includes('umbrella') || key.includes('bistro') || key.includes('patio')) return { isTree: false, sprite: props.bistro_table[Math.abs(variant | 0) % 4] };
    if (key.includes('fountain')) return { isTree: false, sprite: props.ludwigs_fountain[0] };
    if (key.includes('seal')) return { isTree: false, sprite: props.uc_seal[0] };
    if (key.includes('ball') || key.includes('4.0')) return { isTree: false, sprite: props.four_oh_ball[0] };
    if (key.includes('founder')) return { isTree: false, sprite: props.founders_rock[0] };
    if (key.includes('big_c') || key.includes('bigc')) return { isTree: false, sprite: props.big_c[0] };
    if (key.includes('nl')) return { isTree: false, sprite: props.nl_parking[0] };
    if (key.includes('bike')) return { isTree: false, sprite: props.bike_rack[0] };
    if (key.includes('sign')) return { isTree: false, sprite: props.signpost[0] };
    if (key.includes('banner')) return { isTree: false, sprite: props.banner_pole[0] };
    if (key.includes('planter')) return { isTree: false, sprite: props.planter[0] };
    if (key.includes('fern')) return { isTree: false, sprite: props.fern[0] };
    if (key.includes('rock') || key.includes('stone')) return { isTree: false, sprite: props.rock[Math.abs(variant | 0) % 2] };
    return { isTree: false, sprite: props.bush[Math.abs(variant | 0) % 3] };
  }

  return { trees, props, getTree, getProp };
}
