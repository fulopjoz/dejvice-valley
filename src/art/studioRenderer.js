/**
 * Berkeley Valley — Walkable Cozy Stardew Interior Startup HQ Renderer (`src/art/studioRenderer.js`)
 *
 * Exports `createStudioRenderer(canvas)` returning `{ resize(), render(dt, renderState, playerRenderable, camera) }`.
 *
 * Renders the 22×16 tile (352×256 logical px) walkable pixel-art Startup HQ across 3 rich upgrade tiers:
 *   - Tier 1: Cozy Dorm Room Desk (cedar planks, braided Cal rug, stitched bed, Campanile window,
 *             milestone corkboard, mini-fridge & textbooks, Cal pennant, 3 workbenches, starter 3D printer & packaging)
 *   - Tier 2: Jacobs Makerspace Studio (wood + workshop concrete, twin windows, pegboard tool wall,
 *             prototype trophy shelf, animated Jacobs 3D Printer, Haas Packaging Desk, 6 workbenches,
 *             Maya's hovering Solar Auto-Builder Bot)
 *   - Tier 3: Downtown SkyDeck Penthouse HQ (walnut parquet, huge panoramic Campanile + San Francisco Bay +
 *             Golden Gate Bridge skyline window, illuminated Local Partner Wall, glowing "SKYDECK HQ" neon,
 *             Demo Day trophy podium, overhead Edison string lights, 9 workbenches!)
 */

import { TILE_SIZE } from '../config.js';
import { locShortName } from '../nameAdapters.js';
import { t } from '../i18n.js';
import {
  PAL,
  createPixelCanvas,
  px,
  rect,
  box,
  roundBox,
  pixelEllipse,
  drawGroundShadow,
  drawWoodWall,
  drawBrickWall,
  drawPixelText,
  drawCenteredPixelText,
  hash2D,
} from './palette.js';

const T = TILE_SIZE; // 16
const ROOM_W = 22 * T; // 352
const ROOM_H = 16 * T; // 256

const PARTNER_BADGES = [
  { id: 'top_dog', label: 'TD', bg: PAL.awningRedMid, fg: PAL.calGoldHi },
  { id: 'asha_tea', label: 'AS', bg: PAL.matchaDark, fg: PAL.creamHi },
  { id: 'chicha_san_chen', label: 'CC', bg: PAL.woodDark, fg: PAL.calGoldHi },
  { id: 'jupiter', label: 'JP', bg: PAL.brickDark, fg: '#66d9ff' },
  { id: 'caffe_strada', label: 'CS', bg: PAL.calBlue, fg: PAL.creamHi },
  { id: 'berkeley_bowl', label: 'BB', bg: PAL.oakDeep, fg: PAL.poppyHi },
];

const MILESTONE_IDS = ['m1_proof', 'm2_partners', 'm3_lab_stacks', 'm4_berkeley_soul', 'm5_demo_day'];

/* ============================================================================
 * BESPOKE 14×14 PIXEL ART SPRITES FOR ALL 8 STARTUP BLUEPRINT CREATIONS
 * ========================================================================== */

function bakeProductSprites() {
  const map = {};
  const make = (id, fn) => {
    const { canvas, ctx } = createPixelCanvas(14, 14);
    fn(ctx);
    map[id] = canvas;
  };

  // 1. riso_zine — Risograph Berkeley Zine
  make('riso_zine', (ctx) => {
    box(ctx, 2, 2, 10, 11, PAL.creamHi, PAL.outWarm);
    rect(ctx, 3, 3, 8, 3, PAL.awningRedHi);
    rect(ctx, 4, 7, 6, 1, PAL.calBlue);
    rect(ctx, 4, 9, 5, 1, PAL.calGold);
    rect(ctx, 4, 11, 6, 1, PAL.calBlueHi);
  });

  // 2. boba_coaster — Laser-Cut Boba Coaster Set
  make('boba_coaster', (ctx) => {
    pixelEllipse(ctx, 7, 8, 5.5, 4.5, PAL.outWood);
    pixelEllipse(ctx, 7, 7.5, 4.5, 3.6, PAL.woodLight);
    pixelEllipse(ctx, 7, 7.2, 3.3, 2.5, PAL.woodHi);
    // Tiny cute boba cup etched in center
    rect(ctx, 6, 5, 2, 4, PAL.matchaMid);
    px(ctx, 7, 4, PAL.outWood);
  });

  // 3. solar_lamp — Campanile Solar Desk Lamp
  make('solar_lamp', (ctx) => {
    box(ctx, 4, 10, 6, 3, PAL.calBlueDark, PAL.outSlate);
    rect(ctx, 6, 6, 2, 4, PAL.concHi);
    pixelEllipse(ctx, 7, 4, 4.2, 3.2, PAL.outWarm);
    pixelEllipse(ctx, 7, 4, 3.2, 2.2, PAL.calGoldHi);
    px(ctx, 6, 3, '#ffffff');
  });

  // 4. bearmap_app — BearMap Campus Nav Device
  make('bearmap_app', (ctx) => {
    box(ctx, 2, 2, 10, 10, PAL.charcoalDark, PAL.outSlate);
    rect(ctx, 3, 3, 8, 7, '#225978');
    rect(ctx, 4, 5, 6, 1, PAL.grassSun);
    rect(ctx, 6, 4, 1, 5, PAL.calGoldHi);
    px(ctx, 6, 6, PAL.awningRedHi); // map pin!
    px(ctx, 7, 11, PAL.concHi);
  });

  // 5. matcha_kit — Artisanal Whisk & Matcha Tin Kit
  make('matcha_kit', (ctx) => {
    box(ctx, 2, 4, 6, 8, PAL.matchaMid, PAL.outLeaf);
    rect(ctx, 3, 5, 4, 2, PAL.matchaHi);
    rect(ctx, 3, 8, 4, 2, PAL.creamHi);
    // Bamboo chasen whisk beside tin
    box(ctx, 9, 5, 3, 7, PAL.woodHi, PAL.outWood);
    rect(ctx, 9, 5, 3, 2, PAL.woodDark);
  });

  // 6. squirrel_box — Smart Squirrel-Proof Snack Box
  make('squirrel_box', (ctx) => {
    box(ctx, 2, 4, 10, 8, PAL.calBlue, PAL.outSlate);
    rect(ctx, 2, 4, 10, 2, PAL.calGold);
    box(ctx, 5, 7, 4, 3, PAL.concHi, PAL.outSlate); // combo lock!
    px(ctx, 7, 8, PAL.matchaHi);
  });

  // 7. lofi_synth — Pocket Lo-Fi Berkeley Synth
  make('lofi_synth', (ctx) => {
    box(ctx, 1, 3, 12, 9, PAL.charcoalMid, PAL.outSlate);
    rect(ctx, 2, 4, 10, 3, '#17364d');
    px(ctx, 4, 5, '#66e0ff');
    px(ctx, 6, 5, PAL.calGoldHi);
    px(ctx, 9, 5, PAL.awningRedHi);
    // Crisp white & black mini piano keys
    for (let kx = 2; kx <= 10; kx += 2) {
      rect(ctx, kx, 8, 2, 3, PAL.creamHi);
      if (kx < 10) px(ctx, kx + 1, 8, PAL.outSlate);
    }
  });

  // 8. golden_carillon — Miniature Golden Carillon Music Box
  make('golden_carillon', (ctx) => {
    box(ctx, 3, 9, 8, 4, PAL.redwoodMid, PAL.outWood);
    box(ctx, 5, 3, 4, 6, PAL.calGold, PAL.outWarm);
    rect(ctx, 6, 2, 2, 1, PAL.calGoldHi);
    rect(ctx, 6, 4, 2, 3, PAL.winNightCore);
    px(ctx, 7, 1, '#ffffff');
  });

  // Generic prototype fallback
  make('default', (ctx) => {
    box(ctx, 3, 4, 8, 8, PAL.calBlueHi, PAL.outSlate);
    rect(ctx, 4, 5, 6, 2, PAL.calGoldHi);
    px(ctx, 7, 8, '#72f0ff');
  });

  return map;
}

/* ============================================================================
 * BAKED ROOM SHELLS FOR TIERS 1, 2, 3 (Walls, Flooring, Rugs, Trim & Furniture)
 * ========================================================================== */

function bakeRoomShell(tier) {
  const { canvas, ctx } = createPixelCanvas(ROOM_W, ROOM_H);

  // 1. FLOORING (x = 1..20, y = 3..14 -> 16..336 px, 48..240 px)
  const fx0 = T;
  const fy0 = 3 * T;
  const fw = 20 * T;
  const fh = 12 * T;

  if (tier === 1) {
    // Tier 1: Warm Honey-Cedar Plank Floorboards!
    rect(ctx, fx0, fy0, fw, fh, '#c78c52');
    for (let y = fy0; y < fy0 + fh; y += 6) {
      const stagger = (((y - fy0) / 6) & 1) * 18;
      rect(ctx, fx0, y, fw, 5, ((y / 6) & 1) ? '#cf9559' : '#c2864c');
      rect(ctx, fx0, y + 5, fw, 1, '#9c6635');
      for (let x = fx0 + stagger; x < fx0 + fw; x += 36) {
        rect(ctx, x, y, 1, 6, '#9c6635');
        if (x + 2 < fx0 + fw) rect(ctx, x + 2, y + 1, 10, 1, '#dba369');
      }
    }
    // Cozy Braided Cal Blue & California Gold Oval Dorm Rug!
    const rcx = 10.5 * T;
    const rcy = 9.5 * T;
    pixelEllipse(ctx, rcx, rcy, 58, 30, PAL.outWood);
    pixelEllipse(ctx, rcx, rcy, 56, 28, PAL.calBlue);
    pixelEllipse(ctx, rcx, rcy, 50, 24, PAL.calGold);
    pixelEllipse(ctx, rcx, rcy, 45, 20, PAL.calBlueHi);
    pixelEllipse(ctx, rcx, rcy, 36, 15, '#e8d7b5');
    pixelEllipse(ctx, rcx, rcy, 24, 9, PAL.calBlue);
    pixelEllipse(ctx, rcx, rcy, 15, 5, PAL.calGoldHi);
  } else if (tier === 2) {
    // Tier 2: Jacobs Makerspace — Warm Studio Oak + Polished Workshop Concrete Right Wing!
    const splitX = 14 * T;
    // Left warm oak planks
    for (let y = fy0; y < fy0 + fh; y += 6) {
      rect(ctx, fx0, y, splitX - fx0, 5, ((y / 6) & 1) ? '#c99763' : '#bd8a57');
      rect(ctx, fx0, y + 5, splitX - fx0, 1, '#946539');
    }
    // Right polished makerspace concrete bay (under 3D Printer & Packaging Desk!)
    rect(ctx, splitX, fy0, fx0 + fw - splitX, fh, '#b8b4aa');
    for (let gy = fy0; gy < fy0 + fh; gy += 16) {
      rect(ctx, splitX, gy, fx0 + fw - splitX, 1, '#9e9a90');
    }
    for (let gx = splitX; gx < fx0 + fw; gx += 16) {
      rect(ctx, gx, fy0, 1, fh, '#9e9a90');
    }
    // Hazard-chic Cal Gold & Blue makerspace transition strip!
    rect(ctx, splitX - 2, fy0, 3, fh, PAL.calBlue);
    for (let sy = fy0; sy < fy0 + fh; sy += 8) {
      rect(ctx, splitX - 2, sy, 3, 4, PAL.calGold);
    }
    // Cozy woven studio runner rug under workbenches
    box(ctx, 5.5 * T, 7.2 * T, 8 * T, 1.5 * T, PAL.calBlue, PAL.outSlate);
    rect(ctx, 5.5 * T + 2, 7.2 * T + 2, 8 * T - 4, 2, PAL.calGold);
    rect(ctx, 5.5 * T + 2, 8.7 * T - 4, 8 * T - 4, 2, PAL.calGold);
  } else {
    // Tier 3: Downtown SkyDeck Penthouse HQ — Rich Walnut Herringbone Parquet + Plush Carpet!
    rect(ctx, fx0, fy0, fw, fh, '#7c4c2a');
    for (let y = fy0; y < fy0 + fh; y += 8) {
      for (let x = fx0; x < fx0 + fw; x += 16) {
        const alt = (((x + y) / 8) & 1) === 0;
        rect(ctx, x, y, 15, 7, alt ? '#8c5732' : '#744626');
        rect(ctx, x, y, 15, 1, alt ? '#a36b42' : '#85522f');
        rect(ctx, x, y + 7, 16, 1, '#573118');
        rect(ctx, x + 15, y, 1, 8, '#573118');
      }
    }
    // Plush SkyDeck Cal Blue & Gold Geometric Penthouse Rug
    box(ctx, 5 * T, 5.2 * T, 12.5 * T, 6.2 * T, '#143963', '#091f38');
    rect(ctx, 5 * T + 3, 5.2 * T + 3, 12.5 * T - 6, 2, PAL.calGold);
    rect(ctx, 5 * T + 3, 11.4 * T - 5, 12.5 * T - 6, 2, PAL.calGold);
    rect(ctx, 5 * T + 3, 5.2 * T + 3, 2, 6.2 * T - 6, PAL.calGold);
    rect(ctx, 17.5 * T - 5, 5.2 * T + 3, 2, 6.2 * T - 6, PAL.calGold);
    // Subtle diamond weave inside carpet
    for (let dy = 6 * T; dy < 11 * T; dy += 12) {
      for (let dx = 6 * T; dx < 17 * T; dx += 16) {
        px(ctx, dx, dy, '#1f5087');
        px(ctx, dx + 1, dy + 1, '#1f5087');
      }
    }
  }

  // Soft interior floor ambient occlusion along back & side baseboards
  rect(ctx, fx0, fy0, fw, 3, 'rgba(28, 18, 14, 0.24)');
  rect(ctx, fx0, fy0, 3, fh, 'rgba(28, 18, 14, 0.16)');
  rect(ctx, fx0 + fw - 3, fy0, 3, fh, 'rgba(28, 18, 14, 0.16)');

  // 2. BACK WALL (y = 0..2 -> 0..48 px) & SIDE/FRONT PERIMETER WALLS
  const wallBg = tier === 1 ? '#ebd9b9' : tier === 2 ? '#e3dfd6' : '#2e3847';
  const wallTop = tier === 1 ? '#5c341a' : tier === 2 ? '#454b54' : '#1b222e';
  const wainscot = tier === 1 ? '#8c552b' : tier === 2 ? '#6e7580' : '#5e361c';

  // Outer perimeter dark Stardew wooden/architectural frame
  rect(ctx, 0, 0, ROOM_W, T * 3, wallTop);
  rect(ctx, 0, 0, T, ROOM_H, wallTop);
  rect(ctx, ROOM_W - T, 0, T, ROOM_H, wallTop);
  rect(ctx, 0, ROOM_H - T, ROOM_W, T, wallTop);

  // Back interior wall plaster/woodwork (x=16..336, y=6..48)
  rect(ctx, fx0, 6, fw, 42, wallBg);
  if (tier === 1) {
    // Warm cream dorm plaster + cedar wainscoting & baseboard
    for (let x = fx0; x < fx0 + fw; x += 12) {
      rect(ctx, x, 6, 1, 28, 'rgba(176, 148, 110, 0.25)');
    }
    rect(ctx, fx0, 34, fw, 14, wainscot);
    for (let x = fx0; x < fx0 + fw; x += 6) {
      rect(ctx, x, 35, 1, 12, '#693d1c');
    }
    rect(ctx, fx0, 33, fw, 2, '#b87a44');
    rect(ctx, fx0, 46, fw, 2, PAL.outWood);
  } else if (tier === 2) {
    // Jacobs Makerspace — clean studio loft brick accent + exposed steel beam header
    drawBrickWall(ctx, fx0, 6, 4 * T, 28, 'tan', 712);
    rect(ctx, fx0, 6, fw, 4, PAL.charcoalMid);
    rect(ctx, fx0, 36, fw, 12, wainscot);
    rect(ctx, fx0, 35, fw, 2, PAL.concHi);
    rect(ctx, fx0, 46, fw, 2, PAL.outSlate);
  } else {
    // SkyDeck Penthouse — refined deep slate architectural wall + warm walnut crown & wainscoting
    rect(ctx, fx0, 6, fw, 3, PAL.calGoldDark);
    rect(ctx, fx0, 36, fw, 12, wainscot);
    rect(ctx, fx0, 35, fw, 2, '#9c6338');
    rect(ctx, fx0, 46, fw, 2, PAL.outWood);
  }

  // Crisp 3/4 wall top trim highlight along perimeter
  rect(ctx, 2, 2, ROOM_W - 4, 2, tier === 3 ? PAL.woodMid : PAL.woodLight);
  rect(ctx, 2, 2, 2, ROOM_H - 4, tier === 3 ? PAL.woodMid : PAL.woodLight);
  rect(ctx, ROOM_W - 4, 2, 2, ROOM_H - 4, tier === 3 ? PAL.woodDark : PAL.woodMid);

  // 3. OPEN BOTTOM DOORWAY & WELCOME MAT (`studio_exit`: x = 10..12, y = 14..15)
  const doorX = 10 * T;
  const doorW = 3 * T;
  // Clear bottom wall gap for doorway & add threshold planks
  rect(ctx, doorX - 2, ROOM_H - T, doorW + 4, T, PAL.outWood);
  rect(ctx, doorX, ROOM_H - T, doorW, T, tier === 3 ? '#8c5732' : '#c99155');
  rect(ctx, doorX, ROOM_H - 3, doorW, 3, 'rgba(255, 232, 168, 0.35)');
  // Cozy woven "CAL" / Welcome Mat right inside exit (`y = 14`)!
  box(ctx, doorX + 5, 14 * T + 2, doorW - 10, 12, PAL.calBlue, PAL.outWood);
  rect(ctx, doorX + 7, 14 * T + 4, doorW - 14, 8, PAL.calGold);
  rect(ctx, doorX + 9, 14 * T + 5, doorW - 18, 6, PAL.calBlueDark);
  drawCenteredPixelText(ctx, 'EXIT', doorX + 9, 14 * T + 5, doorW - 18, PAL.calGoldHi, 1);

  // 4. TIER-SPECIFIC WALL DECOR & LEFT-WALL FURNITURE (`x = 1, y = 7..8` collision matches!)
  if (tier === 1) {
    // Cal Blue & Gold Triangular Campus Pennant on right back wall (`x: 14..16`)
    for (let i = 0; i < 24; i++) {
      const h = Math.max(1, Math.round(10 * (1 - i / 24)));
      rect(ctx, 14 * T + 4 + i, 18 - (h >> 1), 1, h, i < 4 ? PAL.calGold : PAL.calBlue);
    }
    rect(ctx, 14 * T + 3, 12, 2, 12, PAL.calGoldHi);

    // Left wall: Cute Dorm Mini-Fridge w/ stickers + Stacked Textbooks (`x=1, y=7..8`)!
    drawGroundShadow(ctx, 16, 132, 18, 8, 0.25);
    box(ctx, 17, 108, 16, 26, '#e8e4dc', PAL.outSlate);
    rect(ctx, 18, 109, 14, 7, '#f7f5f0');
    rect(ctx, 18, 117, 14, 1, PAL.concDark); // freezer seam
    rect(ctx, 29, 112, 2, 3, PAL.concDark); // handle
    rect(ctx, 29, 120, 2, 5, PAL.concDark);
    // Cute mini bumper stickers on dorm fridge ("CAL", tiny heart!)
    rect(ctx, 20, 120, 6, 3, PAL.calBlue);
    px(ctx, 22, 121, PAL.calGoldHi);
    px(ctx, 22, 127, PAL.awningRedHi);
    // Stacked CS 61A / Econ 1 textbooks on top of mini-fridge!
    box(ctx, 19, 102, 11, 4, PAL.calBlueHi, PAL.outSlate);
    box(ctx, 20, 99, 9, 3, PAL.awningRedMid, PAL.outBrick);
    box(ctx, 21, 96, 7, 3, PAL.calGold, PAL.outWarm);
  } else if (tier === 2) {
    // Jacobs Makerspace Pegboard Tool Wall (`x: 14..16, y: 12..34`)!
    box(ctx, 14 * T + 2, 12, 34, 22, PAL.woodLight, PAL.outWood);
    for (let py = 15; py < 32; py += 4) {
      for (let px0 = 14 * T + 5; px0 < 14 * T + 34; px0 += 4) {
        px(ctx, px0, py, PAL.woodDark);
      }
    }
    // Tiny hanging pixel wrench, screwdriver, gears & soldering iron!
    rect(ctx, 14 * T + 7, 16, 2, 11, PAL.concHi);
    rect(ctx, 14 * T + 6, 15, 4, 2, PAL.concHi);
    rect(ctx, 14 * T + 14, 17, 2, 8, PAL.awningRedHi);
    rect(ctx, 14 * T + 14, 25, 1, 5, PAL.concHi);
    pixelEllipse(ctx, 14 * T + 25, 22, 4, 4, PAL.calGold);
    px(ctx, 14 * T + 25, 22, PAL.woodDark);

    // Left wall: Prototype Trophy Shelf (`x=1, y=7..8`)!
    drawGroundShadow(ctx, 16, 134, 18, 8, 0.26);
    box(ctx, 16, 102, 18, 34, PAL.woodDark, PAL.outWood);
    rect(ctx, 18, 104, 14, 8, '#3b2419');
    rect(ctx, 18, 114, 14, 8, '#3b2419');
    rect(ctx, 18, 124, 14, 8, '#3b2419');
    // Glowing shipped prototypes resting on shelves!
    rect(ctx, 20, 107, 4, 4, PAL.calGoldHi);
    rect(ctx, 26, 106, 4, 5, '#66e0ff');
    rect(ctx, 20, 117, 5, 4, PAL.matchaHi);
    rect(ctx, 27, 117, 4, 4, PAL.awningRedHi);
    rect(ctx, 21, 126, 8, 5, PAL.calBlueHi);
  } else {
    // Tier 3 SkyDeck Penthouse: Glowing "SKYDECK HQ" Neon Header + Demo Day Trophy Podium (`x=1, y=7..8`)!
    box(ctx, 9 * T + 6, 7, 52, 9, '#122238', PAL.calGold);
    drawCenteredPixelText(ctx, 'SKYDECK HQ', 9 * T + 7, 9, 50, '#8ceeff', 1);

    // Left wall: Illuminated Demo Day Golden Bear Trophy Podium (`x=1, y=7..8`)!
    drawGroundShadow(ctx, 16, 134, 18, 8, 0.30);
    box(ctx, 17, 112, 16, 24, PAL.calBlueDark, PAL.outSlate);
    rect(ctx, 18, 113, 14, 2, PAL.calGold);
    rect(ctx, 19, 118, 12, 12, PAL.calBlue);
    // Gleaming Golden Demo Day Cup on top of podium!
    rect(ctx, 22, 108, 6, 4, PAL.calGoldDark);
    box(ctx, 20, 100, 10, 8, PAL.calGold, PAL.outWarm);
    rect(ctx, 22, 101, 4, 5, PAL.calGoldHi);
    px(ctx, 23, 102, '#ffffff');
  }

  // 5. COZY FOUNDER BED (`studio_bed`: tx: 2, ty: 3, w: 2, h: 3 -> 32..64 px, 48..96 px)
  const bx = 2 * T;
  const by = 3 * T - 2;
  drawGroundShadow(ctx, bx - 1, by + 40, 34, 10, 0.28);
  // Headboard & wood frame
  const woodMain = tier === 3 ? '#5e361c' : PAL.woodMid;
  const woodTrim = tier === 3 ? '#8c5732' : PAL.woodHi;
  box(ctx, bx, by, 32, 46, woodMain, PAL.outWood);
  rect(ctx, bx + 1, by + 1, 30, 6, woodTrim);
  // Crisp white pillow & warm folded sheet
  box(ctx, bx + 4, by + 8, 24, 9, PAL.creamHi, PAL.graniteDark);
  rect(ctx, bx + 6, by + 10, 20, 4, '#ffffff');
  // Stitched Cal Blue & California Gold Quilt Blanket!
  const quiltA = tier === 3 ? '#133a69' : PAL.calBlueHi;
  const quiltB = tier === 2 ? PAL.patinaMid : PAL.calGold;
  box(ctx, bx + 2, by + 18, 28, 25, quiltA, PAL.outSlate);
  rect(ctx, bx + 3, by + 19, 26, 4, PAL.creamHi); // turned-down sheet cuff
  // Patchwork quilt pattern
  for (let qy = by + 24; qy < by + 40; qy += 6) {
    for (let qx = bx + 4; qx < bx + 26; qx += 6) {
      if ((((qx + qy) / 6) & 1) === 0) {
        rect(ctx, qx, qy, 5, 5, quiltB);
        px(ctx, qx + 1, qy + 1, PAL.calGoldHi);
      }
    }
  }
  // Cute wooden nightstand & warm glowing desk lamp right beside headboard (`x=4, y=3`)!
  box(ctx, bx + 34, by + 2, 12, 13, woodMain, PAL.outWood);
  rect(ctx, bx + 35, by + 3, 10, 3, woodTrim);
  px(ctx, bx + 39, by + 9, PAL.calGoldHi); // drawer knob
  // Brass bedside lamp
  rect(ctx, bx + 39, by - 3, 2, 6, PAL.bronzeMid);
  box(ctx, bx + 36, by - 9, 8, 6, PAL.creamHi, PAL.outWarm);
  rect(ctx, bx + 37, by - 8, 6, 4, PAL.winNightHi);

  return canvas;
}

/* ============================================================================
 * LIVE DYNAMIC BERKELEY WINDOWS (Campanile + Bay + Golden Gate + Live Sky!)
 * ========================================================================== */

function drawBerkeleyWindow(ctx, x, y, w, h, style, time, nightFactor, goldenFactor) {
  // Compute rich live California sky gradient behind window panes!
  let skyTop, skyMid, skyHorizon;
  if (nightFactor > 0.55) {
    skyTop = '#0f1c3d';
    skyMid = '#1b2e5e';
    skyHorizon = '#2f4578';
  } else if (goldenFactor > 0.25) {
    skyTop = '#5768a8';
    skyMid = '#e88b5a';
    skyHorizon = '#ffd573';
  } else {
    skyTop = '#4fa6e8';
    skyMid = '#7ec8f5';
    skyHorizon = '#d9f2ff';
  }

  // Outer window casing
  const frameCol = style === 'skydeck' ? PAL.charcoalMid : style === 'jacobs' ? PAL.concDark : PAL.woodDark;
  const frameHi = style === 'skydeck' ? PAL.concHi : PAL.woodHi;
  box(ctx, x, y, w, h, skyMid, PAL.outSlate);
  const ix = x + 2;
  const iy = y + 2;
  const iw = w - 4;
  const ih = h - 4;

  // Sky bands
  const band1 = Math.floor(ih * 0.36);
  const band2 = Math.floor(ih * 0.36);
  rect(ctx, ix, iy, iw, band1, skyTop);
  rect(ctx, ix, iy + band1, iw, band2, skyMid);
  rect(ctx, ix, iy + band1 + band2, iw, ih - band1 - band2, skyHorizon);

  // Twinkling stars & crescent moon at night, or drifting sunlit clouds during day!
  if (nightFactor > 0.45) {
    for (let s = 0; s < Math.max(4, Math.floor(iw / 12)); s++) {
      const sx = ix + ((s * 17 + 5) % Math.max(4, iw - 2));
      const sy = iy + 2 + ((s * 7) % Math.max(3, Math.floor(ih * 0.45)));
      const tw = (Math.sin(time * 3.2 + s * 1.7) > 0) ? '#ffffff' : '#9ec4ff';
      px(ctx, sx, sy, tw);
    }
    // Glowing crescent moon
    if (iw >= 28) {
      rect(ctx, ix + iw - 9, iy + 3, 3, 3, '#fff6c4');
      px(ctx, ix + iw - 7, iy + 3, skyTop);
    }
  } else {
    const cloudX = ix + Math.floor((time * 3 + x) % Math.max(12, iw));
    rect(ctx, cloudX % (ix + iw - 8), iy + 3, 7, 2, 'rgba(255,255,255,0.75)');
    rect(ctx, (cloudX + 18) % Math.max(1, ix + iw - 6), iy + 6, 5, 2, 'rgba(255,255,255,0.6)');
  }

  // Horizon landmarks seen through window!
  const horY = iy + ih - 6;
  if (style === 'skydeck') {
    // Panoramic San Francisco Bay + Golden Gate Bridge + Campanile silhouette!
    // Sparkling Bay water strip
    rect(ctx, ix, horY + 1, iw, 5, nightFactor > 0.5 ? '#15294d' : goldenFactor > 0.3 ? '#d9885b' : '#3d8bc2');
    // Shimmering water reflection line
    const glintX = ix + Math.floor((time * 4) % Math.max(6, iw - 6));
    rect(ctx, glintX, horY + 3, 4, 1, nightFactor > 0.5 ? PAL.calGoldHi : '#fff5c4');
    // Distant Marin Headlands & SF silhouette
    rect(ctx, ix, horY - 1, Math.floor(iw * 0.35), 2, '#3a4a63');
    // Iconic International-Orange Golden Gate Bridge twin towers + suspension cable!
    const ggX = ix + Math.floor(iw * 0.30);
    const ggCol = nightFactor > 0.5 ? '#d95b43' : '#e05334';
    rect(ctx, ggX, horY - 8, 2, 10, ggCol);
    rect(ctx, ggX + 14, horY - 8, 2, 10, ggCol);
    rect(ctx, ggX - 5, horY - 2, 26, 1, ggCol);
    // Suspension catenary pixels
    px(ctx, ggX + 3, horY - 6, ggCol);
    px(ctx, ggX + 7, horY - 4, ggCol);
    px(ctx, ggX + 11, horY - 6, ggCol);
    if (nightFactor > 0.5) {
      px(ctx, ggX, horY - 8, PAL.winNightCore);
      px(ctx, ggX + 14, horY - 8, PAL.winNightCore);
    }
    // Campanile silhouette rising on east side of panorama!
    const cX = ix + iw - 14;
    rect(ctx, cX, horY - 11, 4, 12, nightFactor > 0.5 ? '#6d7891' : '#f0ece1');
    rect(ctx, cX + 1, horY - 14, 2, 3, nightFactor > 0.5 ? '#90a3b0' : '#d6e0d5');
    if (nightFactor > 0.4) px(ctx, cX + 1, horY - 10, PAL.winNightCore);
  } else {
    // Classic Dorm / Jacobs view: Berkeley Hills, Eucalyptus trees & Sather Tower Campanile!
    rect(ctx, ix, horY, iw, 6, nightFactor > 0.5 ? '#1b332c' : '#4e8a3b');
    rect(ctx, ix, horY + 2, iw, 4, nightFactor > 0.5 ? '#122422' : '#35662b');
    // Slender Campanile spire rising proudly in the center of the view!
    const cX = ix + (iw >> 1) - 2;
    rect(ctx, cX, horY - 10, 4, 12, nightFactor > 0.5 ? '#7c8596' : '#f2efe6');
    rect(ctx, cX + 1, horY - 13, 2, 3, '#c8d6c7');
    if (nightFactor > 0.35) {
      rect(ctx, cX + 1, horY - 9, 2, 2, PAL.winNightCore);
    }
    // Flanking eucalyptus silhouettes
    pixelEllipse(ctx, ix + 6, horY - 1, 5, 4, nightFactor > 0.5 ? '#162925' : PAL.eucDark);
    pixelEllipse(ctx, ix + iw - 6, horY, 5, 4, nightFactor > 0.5 ? '#162925' : PAL.oakDark);
  }

  // Crisp window frame, mullions & windowsill
  rect(ctx, x + 1, y + 1, w - 2, 1, frameCol);
  rect(ctx, x + 1, y + h - 2, w - 2, 1, frameCol);
  rect(ctx, x + 1, y + 1, 1, h - 2, frameCol);
  rect(ctx, x + w - 2, y + 1, 1, h - 2, frameCol);
  if (style === 'skydeck') {
    for (let mx = ix + 24; mx < ix + iw - 8; mx += 24) {
      rect(ctx, mx, iy, 1, ih, PAL.charcoalDark);
    }
  } else {
    rect(ctx, x + (w >> 1), iy, 1, ih, frameCol);
    rect(ctx, ix, y + (h >> 1), iw, 1, frameCol);
  }
  // Sill underneath
  rect(ctx, x - 1, y + h, w + 2, 2, frameHi);
  rect(ctx, x - 1, y + h + 2, w + 2, 1, PAL.outWarm);
}

/* ============================================================================
 * DYNAMIC INTERIOR STATIONS (Milestone Board, Workbenches, 3D Printer, Packaging, Bell, Bot!)
 * ========================================================================== */

function drawMilestoneCorkboard(ctx, nctx, tx, ty, milestonesCompleted, time) {
  const x = tx * T + 2;
  const y = 16;
  const w = 44;
  const h = 26;

  // Walnut-framed Stardew Corkboard on back wall
  box(ctx, x, y, w, h, '#c9935b', PAL.outWood);
  rect(ctx, x + 1, y + 1, w - 2, 1, PAL.woodHi);
  rect(ctx, x + 2, y + 2, w - 4, h - 4, '#b87f49');

  // Red yarn connecting the 5 milestone index cards!
  const pts = [
    [x + 7, y + 8], [x + 17, y + 15], [x + 25, y + 8], [x + 33, y + 16], [x + 38, y + 8],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const steps = 8;
    for (let s = 0; s <= steps; s++) {
      const lx = Math.round(x1 + ((x2 - x1) * s) / steps);
      const ly = Math.round(y1 + ((y2 - y1) * s) / steps);
      px(ctx, lx, ly, PAL.awningRedMid);
    }
  }

  // 5 Milestone Sticky Cards (lighting up gold/emerald check as each milestone completes!)
  const doneSet = new Set(Array.isArray(milestonesCompleted) ? milestonesCompleted : []);
  for (let i = 0; i < 5; i++) {
    const [cx, cy] = pts[i];
    const done = doneSet.has(MILESTONE_IDS[i]);
    box(ctx, cx - 3, cy - 2, 7, 7, done ? PAL.calGoldHi : PAL.creamHi, PAL.outWarm);
    px(ctx, cx, cy - 2, done ? PAL.matchaMid : PAL.awningRedHi); // pushpin
    if (done) {
      px(ctx, cx - 1, cy + 2, PAL.oakDark);
      px(ctx, cx, cy + 3, PAL.oakDark);
      px(ctx, cx + 1, cy + 1, PAL.oakDark);
      if (nctx && Math.sin(time * 3 + i) > -0.4) {
        rect(nctx, cx - 2, cy - 1, 5, 5, PAL.winNightHi);
      }
    } else {
      rect(ctx, cx - 2, cy + 1, 4, 1, PAL.graniteDark);
    }
  }
}

function drawPartnerWall(ctx, nctx, partners, time) {
  // Tier 3 Illuminated Local Berkeley Partner Wall along upper-left wall (`x: 4..9, y: 34..45`)
  const unlocked = new Set(Array.isArray(partners) ? partners : []);
  const startX = 4 * T + 2;
  const y = 34;
  box(ctx, startX - 2, y - 1, 86, 12, '#1c2636', PAL.calGoldDark);
  for (let i = 0; i < PARTNER_BADGES.length; i++) {
    const p = PARTNER_BADGES[i];
    const bx = startX + i * 14;
    const isOn = unlocked.has(p.id);
    box(ctx, bx, y + 1, 12, 8, isOn ? p.bg : '#2a3342', isOn ? PAL.calGold : '#141a24');
    drawCenteredPixelText(ctx, p.label, bx + 1, y + 2, 10, isOn ? p.fg : '#556070', 1);
    if (isOn && nctx) {
      nctx.save();
      nctx.globalAlpha = 0.72 + 0.18 * Math.sin(time * 2.5 + i);
      rect(nctx, bx + 1, y + 2, 10, 6, p.bg);
      drawCenteredPixelText(nctx, p.label, bx + 1, y + 2, 10, p.fg, 1);
      nctx.restore();
    }
  }
}

function drawWorkbench(ctx, nctx, st, slotData, tier, productSprites, time) {
  const x = st.tx * T;
  const y = st.ty * T;
  const w = st.w * T; // 32
  const h = st.h * T; // 16

  drawGroundShadow(ctx, x - 1, y + 6, w + 2, 12, 0.28);

  // Table legs & lower shelf
  const legCol = tier === 1 ? PAL.woodDark : tier === 2 ? PAL.charcoalMid : '#4a2915';
  const topCol = tier === 1 ? PAL.woodLight : tier === 2 ? '#507d73' : '#9c6236';
  const hiCol = tier === 1 ? PAL.woodHi : tier === 2 ? '#78a89d' : '#bf814e';
  const outCol = tier === 2 ? PAL.outSlate : PAL.outWood;

  rect(ctx, x + 2, y + 6, 3, 10, outCol);
  rect(ctx, x + 3, y + 7, 1, 8, legCol);
  rect(ctx, x + w - 5, y + 6, 3, 10, outCol);
  rect(ctx, x + w - 4, y + 7, 1, 8, legCol);
  // Front apron panel
  box(ctx, x + 3, y + 5, w - 6, 7, legCol, outCol);

  // Crisp 3/4 oblique tabletop surface!
  box(ctx, x, y - 5, w, 12, topCol, outCol);
  rect(ctx, x + 1, y - 4, w - 2, 2, hiCol);
  if (tier === 2) {
    // ESD cutting-mat grid lines on Jacobs Makerspace bench!
    for (let gx = x + 6; gx < x + w - 4; gx += 6) {
      rect(ctx, gx, y - 3, 1, 8, 'rgba(255,255,255,0.22)');
    }
  } else if (tier === 3) {
    // Brass corner inlays on SkyDeck walnut bench!
    px(ctx, x + 2, y - 3, PAL.calGoldHi);
    px(ctx, x + w - 3, y - 3, PAL.calGoldHi);
  }

  // LIVE PROJECT STAGE VISUALIZATION!
  if (!slotData) {
    // Empty bench: waiting drafting sheet & pencil
    rect(ctx, x + 9, y - 2, 14, 6, 'rgba(248, 238, 214, 0.45)');
    rect(ctx, x + 25, y - 1, 3, 1, PAL.calGold);
    return;
  }

  const daysReq = Math.max(1, slotData.daysRequired || 1);
  const daysDone = Math.max(0, slotData.daysDone || 0);
  const isReady = Boolean(slotData.ready) || daysDone >= daysReq;
  const cx = x + (w >> 1);

  if (isReady) {
    // STAGE 3: SPARKLING FINISHED CREATION + Floating Star Quality Badge!
    const prodImg = productSprites[slotData.blueprintId] || productSprites.default;
    ctx.drawImage(prodImg, cx - 7, y - 13);

    // Animated golden sparkles orbiting finished product!
    const spPhase = Math.floor(time * 5 + st.slotIndex) & 3;
    const spPts = [[-8, -11], [7, -12], [-7, -2], [8, -4]];
    const [sdx, sdy] = spPts[spPhase];
    px(ctx, cx + sdx, y + sdy, '#ffffff');
    px(ctx, cx + sdx, y + sdy - 1, PAL.calGoldHi);

    // Floating Stardew Star Quality Badge (Silver / Gold / 4.0 Iridium!)
    const q = slotData.quality || 1;
    const bob = Math.round(Math.sin(time * 4.5 + st.slotIndex) * 1.5);
    const badgeY = y - 24 + bob;
    const starCol = q >= 4 ? '#df7bff' : q === 3 ? PAL.calGoldHi : q === 2 ? '#dce8f5' : PAL.creamHi;
    const rimCol = q >= 4 ? PAL.calGoldHi : PAL.outWarm;
    box(ctx, cx - 5, badgeY, 10, 9, PAL.calBlueDark, rimCol);
    // Crisp tiny star inside bubble
    px(ctx, cx, badgeY + 2, starCol);
    rect(ctx, cx - 2, badgeY + 4, 5, 1, starCol);
    px(ctx, cx - 1, badgeY + 5, starCol);
    px(ctx, cx + 1, badgeY + 5, starCol);
    px(ctx, cx, badgeY + 3, '#ffffff');

    if (nctx) {
      rect(nctx, cx - 4, y - 11, 8, 8, 'rgba(255, 224, 128, 0.55)');
      rect(nctx, cx - 4, badgeY + 1, 8, 7, starCol);
    }
  } else if (daysDone > 0) {
    // STAGE 2: HALF-BUILT PROTOTYPE (glowing mini circuit/casing + solder LED!)
    box(ctx, cx - 7, y - 9, 14, 9, PAL.concMid, PAL.outSlate);
    rect(ctx, cx - 5, y - 7, 10, 5, PAL.calBlue);
    // Blinking prototype status LED
    const blink = Math.sin(time * 6 + st.slotIndex) > 0;
    rect(ctx, cx - 2, y - 6, 2, 2, blink ? '#66f0ff' : PAL.calGoldHi);
    rect(ctx, cx + 2, y - 5, 3, 2, PAL.woodHi);
    if (nctx && blink) {
      rect(nctx, cx - 3, y - 7, 4, 4, '#66f0ff');
    }
  } else {
    // STAGE 1: BLUEPRINT SKETCH pinned cleanly on workbench!
    box(ctx, cx - 9, y - 4, 18, 9, '#1f5b99', PAL.outSlate);
    rect(ctx, cx - 7, y - 2, 14, 1, '#a6ddff');
    rect(ctx, cx - 7, y, 9, 1, '#a6ddff');
    rect(ctx, cx - 7, y + 2, 12, 1, '#78c2f5');
    // Tiny brass corner tacks
    px(ctx, cx - 8, y - 3, PAL.calGoldHi);
    px(ctx, cx + 7, y - 3, PAL.calGoldHi);
  }

  // Progress pips bar along front bench apron
  if (!isReady) {
    const barW = Math.min(22, daysReq * 5);
    const bx0 = cx - (barW >> 1);
    rect(ctx, bx0 - 1, y + 7, barW + 2, 4, PAL.outDark);
    const fillW = Math.round((daysDone / daysReq) * barW);
    rect(ctx, bx0, y + 8, barW, 2, '#3a4654');
    if (fillW > 0) rect(ctx, bx0, y + 8, fillW, 2, PAL.calGoldHi);

    // Bobbing pixel Wrench bubble if player hasn't tinkered this bench today!
    if (!slotData.tinkeredToday) {
      const bob = Math.round(Math.sin(time * 4.2 + st.slotIndex * 1.3) * 1.5);
      const wy = y - 21 + bob;
      box(ctx, cx - 4, wy, 9, 9, PAL.creamHi, PAL.outWarm);
      // Tiny wrench icon
      rect(ctx, cx - 1, wy + 2, 3, 2, PAL.outSlate);
      rect(ctx, cx, wy + 4, 2, 3, PAL.concDark);
    }
  }
}

function drawPrinterStation(ctx, nctx, st, refinerData, tier, productSprites, time) {
  const x = st.tx * T;
  const y = st.ty * T;
  const w = st.w * T; // 32
  const cx = x + (w >> 1);

  drawGroundShadow(ctx, x - 2, y + 4, w + 4, 12, 0.30);

  // Heavy studio pedestal cabinet
  box(ctx, x, y - 4, w, 19, tier >= 2 ? PAL.charcoalMid : PAL.woodDark, PAL.outSlate);
  rect(ctx, x + 2, y + 4, w - 4, 8, tier >= 2 ? PAL.charcoalDark : PAL.woodMid);

  // 3D Printer Enclosure Frame (Upgrades from Starter Mini-Printer -> Jacobs Enclosed Laser/3D Printer!)
  const pH = tier >= 2 ? 22 : 17;
  const pY = y - 4 - pH;
  box(ctx, x + 2, pY, w - 4, pH, tier >= 2 ? '#232c3b' : '#3a424d', PAL.outSlate);
  rect(ctx, x + 3, pY + 1, w - 6, 2, tier >= 2 ? PAL.calBlueHi : PAL.concHi);
  // Filament spool perched on top!
  box(ctx, cx - 5, pY - 4, 10, 4, PAL.calBlueHi, PAL.outSlate);
  rect(ctx, cx - 3, pY - 3, 6, 2, PAL.calGold);

  // Glass print chamber + heated glowing bed!
  const chX = x + 5;
  const chY = pY + 4;
  const chW = w - 10;
  const chH = pH - 7;
  rect(ctx, chX, chY, chW, chH, '#162333');
  // Heated build plate
  rect(ctx, chX + 2, chY + chH - 3, chW - 4, 2, refinerData ? PAL.fireMid : PAL.concDark);

  const isActive = Boolean(refinerData);
  const isReady = Boolean(refinerData?.ready);

  if (isActive && !isReady) {
    // Animated Moving Printhead sweeping smoothly across glowing build plate!
    const headX = chX + 3 + Math.round((0.5 + 0.5 * Math.sin(time * 4.5)) * (chW - 9));
    rect(ctx, chX + 1, chY + 4, chW - 2, 1, PAL.concHi); // gantry rail
    rect(ctx, headX, chY + 3, 4, 4, PAL.calGoldHi);      // extruder nozzle
    rect(ctx, headX + 1, chY + 7, 2, 3, '#66f0ff');      // laser/nozzle beam!
    rect(ctx, cx - 4, chY + chH - 6, 8, 3, PAL.calGold); // part taking shape
    if (nctx) {
      rect(nctx, chX + 1, chY + 1, chW - 2, chH - 2, 'rgba(102, 232, 255, 0.45)');
      rect(nctx, headX, chY + 5, 4, 5, PAL.winNightCore);
    }
  } else if (isReady) {
    // Gleaming Polished Hardware ready to collect!
    rect(ctx, cx - 4, chY + chH - 7, 8, 4, PAL.calGoldHi);
    const bob = Math.round(Math.sin(time * 5) * 1.5);
    const prodImg = productSprites[refinerData.blueprintId] || productSprites.default;
    box(ctx, cx - 8, pY - 19 + bob, 16, 15, PAL.calBlueDark, PAL.calGoldHi);
    ctx.drawImage(prodImg, cx - 7, pY - 18 + bob);
    if (nctx) {
      rect(nctx, chX + 1, chY + 1, chW - 2, chH - 2, 'rgba(255, 218, 102, 0.65)');
      rect(nctx, cx - 7, pY - 18 + bob, 14, 13, 'rgba(255, 238, 145, 0.55)');
    }
  } else {
    // Idle standby cyan indicator LED
    px(ctx, chX + chW - 3, chY + 2, '#5ee6ff');
    if (nctx) rect(nctx, chX + 2, chY + 2, chW - 4, chH - 4, 'rgba(80, 175, 255, 0.22)');
  }
}

function drawPackagingStation(ctx, nctx, st, refinerData, tier, productSprites, time) {
  const x = st.tx * T;
  const y = st.ty * T;
  const w = st.w * T; // 32
  const cx = x + (w >> 1);

  drawGroundShadow(ctx, x - 2, y + 6, w + 4, 12, 0.28);

  // Warm Haas Design & Packaging Desk!
  box(ctx, x + 2, y + 4, w - 4, 11, PAL.woodDark, PAL.outWood);
  box(ctx, x - 1, y - 6, w + 2, 13, PAL.woodLight, PAL.outWood);
  rect(ctx, x, y - 5, w, 2, PAL.woodHi);

  // Stack of Kraft Packaging Boxes + Cal Blue & Gold Ribbon Spools!
  box(ctx, x + 2, y - 12, 10, 8, PAL.dirtLight, PAL.outWood);
  rect(ctx, x + 6, y - 12, 2, 8, PAL.calBlueHi); // blue ribbon stripe
  // Ribbon spools on right corner
  box(ctx, x + w - 10, y - 11, 5, 6, PAL.calBlue, PAL.outSlate);
  box(ctx, x + w - 5, y - 10, 4, 5, PAL.calGold, PAL.outWarm);
  // Poppy-print tissue paper sheet in center
  rect(ctx, x + 13, y - 3, 9, 5, PAL.creamHi);
  px(ctx, x + 15, y - 2, PAL.poppyMid);
  px(ctx, x + 19, y - 1, PAL.poppyHi);

  const isActive = Boolean(refinerData);
  const isReady = Boolean(refinerData?.ready);
  if (isActive && !isReady) {
    // Active gift-wrapping glow
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    box(ctx, cx - 5, y - 10, 10, 8, PAL.calGold, PAL.outWood);
    rect(ctx, cx - 1, y - 10, 2, 8, PAL.calBlueHi);
    if (nctx) {
      nctx.save();
      nctx.globalAlpha = 0.35 + pulse * 0.4;
      rect(nctx, cx - 6, y - 11, 12, 10, PAL.winNightHi);
      nctx.restore();
    }
  } else if (isReady) {
    // Boxed Launch Edition ready to collect!
    const bob = Math.round(Math.sin(time * 5.2 + 1) * 1.5);
    const prodImg = productSprites[refinerData.blueprintId] || productSprites.default;
    box(ctx, cx - 8, y - 28 + bob, 16, 15, PAL.woodDeep, PAL.calGoldHi);
    ctx.drawImage(prodImg, cx - 7, y - 27 + bob);
    if (nctx) {
      rect(nctx, cx - 7, y - 27 + bob, 14, 13, 'rgba(255, 224, 120, 0.55)');
    }
  }
}

function drawSweepBell(ctx, nctx, st, unlocked, time) {
  const x = st.tx * T;
  const y = st.ty * T;
  const cx = x + 8;

  drawGroundShadow(ctx, x + 1, y + 7, 14, 8, 0.26);
  // Cedar bell stand pedestal
  box(ctx, x + 3, y - 1, 10, 14, PAL.woodMid, PAL.outWood);
  rect(ctx, x + 4, y, 8, 2, PAL.woodHi);

  // Brass One-Tap Morning Harvest Bell!
  const colMain = unlocked ? PAL.calGold : PAL.graniteMid;
  const colHi = unlocked ? PAL.calGoldHi : PAL.graniteHi;
  const colDark = unlocked ? PAL.calGoldDark : PAL.graniteDark;
  rect(ctx, cx - 4, y - 3, 8, 2, PAL.outWarm);
  pixelEllipse(ctx, cx, y - 5, 4.2, 3.2, PAL.outWarm);
  pixelEllipse(ctx, cx, y - 5, 3.2, 2.4, colMain);
  px(ctx, cx - 1, y - 6, colHi);
  px(ctx, cx, y - 8, colDark);
  px(ctx, cx, y - 9, colHi); // bell button!

  if (unlocked) {
    // Subtle musical shimmer glint when Milestone 4 unlocked!
    if (Math.sin(time * 4.5) > 0.25) {
      px(ctx, cx + 5, y - 10, PAL.calGoldHi);
      px(ctx, cx - 5, y - 9, '#ffffff');
    }
    if (nctx) {
      pixelEllipse(nctx, cx, y - 6, 5, 4, 'rgba(255, 224, 112, 0.55)');
    }
  }
}

function drawMultiPrinterRack(ctx, nctx, active, time) {
  // Unlocked via 'multi_printer' skill in the 3D Printer Skill Tree!
  // Twin glowing multi-filament 3D printers neatly mounted on a steel rack beside station_3d_printer (`x=19, y=3..5`)!
  const x = 19 * T + 2;
  const y = 3 * T + 10;
  const w = 26;
  const h = 34;

  drawGroundShadow(ctx, x - 1, y + h - 4, w + 2, 8, 0.28);

  // Brushed steel multi-tier printer rack cabinet
  box(ctx, x, y, w, h, '#283140', PAL.outSlate);
  rect(ctx, x + 1, y + 1, w - 2, 2, PAL.calGold);

  // Rainbow Multi-Filament Spools lined up along the top rail! (Cal Gold, Matcha, Poppy, Cyan!)
  const spools = [PAL.calGoldHi, PAL.matchaHi, PAL.poppyMid, '#66e8ff'];
  for (let i = 0; i < spools.length; i++) {
    const sx = x + 2 + i * 6;
    box(ctx, sx, y - 5, 5, 5, spools[i], PAL.outSlate);
    px(ctx, sx + 2, y - 3, '#ffffff');
  }

  // Twin Stacked Glowing Print Chambers (Upper + Lower) with synchronized animated printheads!
  for (let bay = 0; bay < 2; bay++) {
    const by = y + 4 + bay * 14;
    rect(ctx, x + 3, by, w - 6, 11, '#122033');
    rect(ctx, x + 4, by + 9, w - 8, 1, active ? PAL.fireMid : PAL.concDark); // heated bed
    const headOff = Math.round((0.5 + 0.5 * Math.sin(time * (4.2 + bay * 1.4) + bay * 2)) * (w - 14));
    rect(ctx, x + 4, by + 3, w - 8, 1, PAL.concMid); // gantry bar
    rect(ctx, x + 5 + headOff, by + 2, 3, 3, bay === 0 ? PAL.calGoldHi : PAL.matchaHi);
    rect(ctx, x + 6 + headOff, by + 5, 1, 3, bay === 0 ? '#66f0ff' : PAL.poppyHi);
    if (nctx) {
      rect(nctx, x + 3, by, w - 6, 11, bay === 0 ? 'rgba(102, 236, 255, 0.45)' : 'rgba(255, 196, 92, 0.45)');
      rect(nctx, x + 5 + headOff, by + 3, 3, 5, PAL.winNightCore);
    }
  }
}

function drawTrophyShowcase(ctx, nctx, trophies, tier, time) {
  // Proudly displays unlocked campus event & minigame trophies right inside your walkable Studio HQ!
  const list = Array.isArray(trophies) ? trophies.map((t) => String(t).toLowerCase()) : [];
  if (list.length === 0) return;

  const hasAxe = list.some((t) => t.includes('axe') || t.includes('big_game') || t.includes('stanford'));
  const hasTennis = list.some((t) => t.includes('tennis'));
  const hasSoccer = list.some((t) => t.includes('soccer') || t.includes('boot') || t.includes('witter'));
  const hasFinals = list.some((t) => t.includes('finals') || t.includes('seat') || t.includes('survivor'));

  const shimmer = Math.sin(time * 4.5) > 0.35;

  // 1. FINALS WEEK SURVIVOR PLAQUE mounted proudly on the upper-left wall (`x=2..4, y=14..30`)!
  if (hasFinals) {
    const px0 = 2 * T + 2;
    const py0 = 15;
    box(ctx, px0, py0, 24, 15, PAL.calBlueDark, PAL.calGold);
    rect(ctx, px0 + 1, py0 + 1, 22, 1, PAL.calGoldHi);
    drawCenteredPixelText(ctx, '4.0', px0 + 1, py0 + 3, 14, PAL.calGoldHi, 1);
    // Tiny steaming espresso mug icon beside 4.0 badge!
    box(ctx, px0 + 16, py0 + 5, 5, 6, PAL.creamHi, PAL.outWarm);
    px(ctx, px0 + 18, py0 + 3, '#ffffff');
    rect(ctx, px0 + 2, py0 + 11, 20, 2, PAL.matchaHi);
    if (nctx) {
      drawCenteredPixelText(nctx, '4.0', px0 + 1, py0 + 3, 14, PAL.calGoldHi, 1);
    }
  }

  // 2. TROPHY DISPLAY PEDESTAL/SHELF ON LEFT WALL (`x=1, y=7..9` -> 16..34px, 98..146px)
  // Renders cleanly right above the existing left-wall shelf/podium without affecting walkability!
  const baseX = 16;
  const shelfY = tier === 1 ? 136 : 94;

  // Compact wooden showcase shelf mounted on left side wall for unlocked trophies
  if (hasAxe || hasTennis || hasSoccer) {
    box(ctx, baseX, shelfY, 20, 4, PAL.woodMid, PAL.outWood);
    rect(ctx, baseX + 1, shelfY + 1, 18, 1, PAL.woodHi);
  }

  // 2a. GOLDEN STANFORD AXE TROPHY (Big Game Champion!)
  if (hasAxe) {
    const ax = baseX + 2;
    const ay = shelfY - 15;
    // Cal Blue oak mounting shield plaque + gleaming Golden Axe blade!
    box(ctx, ax, ay, 14, 14, PAL.calBlueDark, PAL.calGoldDark);
    rect(ctx, ax + 1, ay + 1, 12, 1, PAL.calGold);
    // Axe handle & gleaming broad gold axe blade!
    rect(ctx, ax + 6, ay + 2, 2, 10, PAL.woodHi);
    rect(ctx, ax + 3, ay + 3, 8, 5, PAL.calGold);
    rect(ctx, ax + 4, ay + 3, 6, 2, PAL.calGoldHi);
    if (shimmer) px(ctx, ax + 5, ay + 3, '#ffffff');
    if (nctx) {
      rect(nctx, ax + 3, ay + 3, 8, 5, PAL.winNightHi);
    }
  }

  // 2b. CAL TENNIS CHAMPIONSHIP CUP + NEON TENNIS BALL (mounted cleanly below/beside shelf at y=144..158)
  if (hasTennis) {
    const tx = baseX + 1;
    const ty = 144;
    box(ctx, tx, ty + 11, 16, 3, PAL.woodDark, PAL.outWood);
    // Gleaming Silver-Gold Tennis Cup
    rect(ctx, tx + 5, ty + 8, 4, 3, PAL.calGoldDark);
    box(ctx, tx + 3, ty + 2, 8, 7, PAL.calGoldHi, PAL.outWarm);
    px(ctx, tx + 2, ty + 4, PAL.calGold); // cup handles
    px(ctx, tx + 11, ty + 4, PAL.calGold);
    if (shimmer) px(ctx, tx + 5, ty + 3, '#ffffff');
    // Tiny bright neon-yellow tennis ball beside cup!
    pixelEllipse(ctx, tx + 13, ty + 9, 2.2, 2.2, '#d9ff3b');
    px(ctx, tx + 13, ty + 8, '#ffffff');
    if (nctx) rect(nctx, tx + 4, ty + 3, 6, 5, PAL.winNightHi);
  }

  // 2c. GOLDEN BOOT SOCCER TROPHY + SOCCER BALL (mounted cleanly at y=162..176)
  if (hasSoccer) {
    const sx = baseX + 1;
    const sy = 162;
    box(ctx, sx, sy + 11, 16, 3, PAL.woodDark, PAL.outWood);
    // Gleaming California Gold Soccer Cleat ("Golden Boot")!
    rect(ctx, sx + 2, sy + 7, 9, 4, PAL.calGold);
    rect(ctx, sx + 2, sy + 4, 5, 4, PAL.calGoldHi);
    rect(ctx, sx + 2, sy + 10, 9, 1, PAL.outWarm); // cleats
    if (shimmer) px(ctx, sx + 4, sy + 5, '#ffffff');
    // Tiny black-and-white pixel soccer ball!
    pixelEllipse(ctx, sx + 13, sy + 9, 2.3, 2.3, '#ffffff');
    px(ctx, sx + 13, sy + 9, PAL.outSlate);
    if (nctx) rect(nctx, sx + 2, sy + 5, 8, 5, PAL.winNightHi);
  }
}

function drawSolarAutoBot(ctx, nctx, time, workbenches) {
  // Maya's adorable hovering pixel Solar Auto-Builder Bot!
  // Gently patrols between active workbenches (or circles cozy studio center)
  const bx = 10.5 * T + Math.cos(time * 0.85) * 44;
  const by = 7.8 * T + Math.sin(time * 1.15) * 20;
  const hover = Math.sin(time * 5.0) * 2.2;
  const x = Math.round(bx);
  const y = Math.round(by + hover);

  // Soft hover shadow on floor below
  pixelEllipse(ctx, x, Math.round(by + 11), 6, 3, 'rgba(24, 18, 20, 0.28)');

  // Tiny photovoltaic solar wing ears!
  box(ctx, x - 11, y - 5, 5, 4, PAL.calBlueHi, PAL.outSlate);
  px(ctx, x - 9, y - 4, PAL.bartGlow);
  box(ctx, x + 6, y - 5, 5, 4, PAL.calBlueHi, PAL.outSlate);
  px(ctx, x + 8, y - 4, PAL.bartGlow);

  // Cute round Cal Gold & White bot chassis!
  pixelEllipse(ctx, x, y - 2, 6.2, 5.5, PAL.outSlate);
  pixelEllipse(ctx, x, y - 2, 5.2, 4.5, PAL.calGold);
  pixelEllipse(ctx, x - 1, y - 3, 3.5, 2.5, PAL.calGoldHi);

  // Happy dark visor with blinking glowing cyan eyes!
  rect(ctx, x - 4, y - 3, 8, 3, '#111e2e');
  const blink = (Math.floor(time * 1.6) % 7) !== 0;
  if (blink) {
    px(ctx, x - 2, y - 2, '#72f0ff');
    px(ctx, x + 2, y - 2, '#72f0ff');
  } else {
    rect(ctx, x - 2, y - 2, 2, 1, '#72f0ff');
    rect(ctx, x + 1, y - 2, 2, 1, '#72f0ff');
  }
  // Tiny antenna with glowing golden star tip
  rect(ctx, x, y - 9, 1, 3, PAL.outSlate);
  px(ctx, x, y - 10, '#ffffff');

  // Tiny thruster glow underneath
  px(ctx, x, y + 3, '#72f0ff');
  if (nctx) {
    pixelEllipse(nctx, x, y - 2, 7, 6, 'rgba(114, 240, 255, 0.42)');
    px(nctx, x - 2, y - 2, '#ffffff');
    px(nctx, x + 2, y - 2, '#ffffff');
  }
}

/* ============================================================================
 * PUBLIC FACTORY: createStudioRenderer(canvas)
 * ========================================================================== */

export function createStudioRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;

  const lightCanvas = document.createElement('canvas');
  const lightCtx = lightCanvas.getContext('2d');

  // Pre-bake room shells for all 3 upgrade tiers + all 8 product sprites once!
  const roomShells = {
    1: bakeRoomShell(1),
    2: bakeRoomShell(2),
    3: bakeRoomShell(3),
  };
  const productSprites = bakeProductSprites();

  // Offscreen night-overlay buffer matching logical room size (352×256)
  const nightLayer = createPixelCanvas(ROOM_W, ROOM_H);

  let viewW = window.innerWidth || 1280;
  let viewH = window.innerHeight || 720;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    viewW = window.innerWidth || canvas.clientWidth || 1280;
    viewH = window.innerHeight || canvas.clientHeight || 720;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(viewW * dpr));
    canvas.height = Math.max(1, Math.round(viewH * dpr));
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
    lightCanvas.width = Math.max(1, Math.round(viewW * 0.5));
    lightCanvas.height = Math.max(1, Math.round(viewH * 0.5));
  }

  resize();

  /** Draw crisp floating Stardew wooden `[E]` prompt badge above interior stations. */
  function drawInteractPrompt(target, time, camX, camY, zoom) {
    if (!target) return;
    const bob = Math.sin(time * 5.2) * 3.5;
    const sx = Math.round((target.x - camX) * zoom + viewW * 0.5);
    const sy = Math.round((target.y - camY) * zoom + viewH * 0.5 - 12 + bob);

    const label = String(target.label || (target.data ? locShortName(target.data) : '') || t('studio.interact'));
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = 'bold 12px "Fredoka", "Nunito", system-ui, sans-serif';
    const textW = Math.ceil(ctx.measureText(label).width);
    const badgeW = 24 + textW + 14;
    const badgeH = 24;
    const bx = Math.round(sx - badgeW * 0.5);
    const by = Math.round(sy - badgeH);

    ctx.fillStyle = 'rgba(26, 16, 12, 0.42)';
    ctx.fillRect(bx + 2, by + 3, badgeW, badgeH);
    ctx.fillStyle = '#4a2511';
    ctx.fillRect(bx, by, badgeW, badgeH);
    ctx.fillStyle = '#a86434';
    ctx.fillRect(bx + 2, by + 2, badgeW - 4, badgeH - 4);
    ctx.fillStyle = '#f8e7c4';
    ctx.fillRect(bx + 4, by + 4, badgeW - 8, badgeH - 8);

    ctx.fillStyle = '#4a2511';
    ctx.fillRect(sx - 4, by + badgeH, 8, 3);
    ctx.fillStyle = '#f8e7c4';
    ctx.fillRect(sx - 2, by + badgeH - 1, 4, 3);

    ctx.fillStyle = '#0c3c73';
    ctx.fillRect(bx + 6, by + 5, 16, 14);
    ctx.fillStyle = '#fdb515';
    ctx.fillRect(bx + 7, by + 6, 14, 12);
    ctx.fillStyle = '#07274d';
    ctx.font = 'bold 11px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', bx + 14, by + 12.5);

    ctx.fillStyle = '#3b1e0e';
    ctx.font = 'bold 12px "Fredoka", "Nunito", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, bx + 26, by + 12.5);
    ctx.restore();
  }

  function render(dt, renderState = {}, playerRenderable = null, camera = null) {
    // Keep viewport & lightmap dimensions synced automatically even if resize() is called on overworld renderer only!
    const curW = window.innerWidth || canvas.clientWidth || 1280;
    const curH = window.innerHeight || canvas.clientHeight || 720;
    const curDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (curW !== viewW || curH !== viewH || curDpr !== dpr) {
      resize();
    }

    const time = Number.isFinite(renderState.time) ? renderState.time : performance.now() * 0.001;
    const gameState = renderState.gameState || {};
    const startup = gameState.startup || {};
    const studioInterior = renderState.studioInterior || null;
    const tier = Math.max(1, Math.min(3, Math.floor(Number(studioInterior?.tier || startup.hqTier || 1))));
    const tod = renderState.timeOfDayInfo || { nightFactor: 0, goldenFactor: 0, phase: 'day' };

    const nightFactor = Math.max(0, Math.min(1, Number(tod.nightFactor) || 0));
    const goldenFactor = Math.max(0, Math.min(1, Number(tod.goldenFactor) || 0));
    const glowFactor = Math.min(1, nightFactor * 1.15 + goldenFactor * 0.48);

    // Respect camera position & zoom cleanly (matching camera.worldToScreen for pixel-perfect UI alignment!)
    const autoZoom = Math.max(1.5, Math.min(3.0, Math.min((viewW - 40) / ROOM_W, (viewH - 40) / ROOM_H)));
    const zoom = camera?.zoom || autoZoom;
    const camX = (camera ? camera.x : ROOM_W * 0.5) - (camera?.shakeOffsetX || 0);
    const camY = (camera ? camera.y : ROOM_H * 0.5) - (camera?.shakeOffsetY || 0);

    // Clear night emissive layer
    const nctx = nightLayer.ctx;
    nctx.clearRect(0, 0, ROOM_W, ROOM_H);

    // 1. Cozy Stardew Interior Deep Dark-Walnut Surround Void
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#171119';
    ctx.fillRect(0, 0, viewW, viewH);

    const txOrigin = Math.round(viewW * 0.5 - camX * zoom);
    const tyOrigin = Math.round(viewH * 0.5 - camY * zoom);
    ctx.translate(txOrigin, tyOrigin);
    ctx.scale(zoom, zoom);

    // 2. Draw Pre-Baked Room Shell (Flooring, Rugs, Walls, Bed, Left-Wall Furniture, Welcome Mat)
    ctx.drawImage(roomShells[tier] || roomShells[1], 0, 0);

    // 3. Draw Live Dynamic Berkeley Windows on Back Wall!
    if (tier === 1) {
      drawBerkeleyWindow(ctx, 5 * T + 2, 12, 44, 22, 'dorm', time, nightFactor, goldenFactor);
    } else if (tier === 2) {
      drawBerkeleyWindow(ctx, 5 * T + 2, 12, 44, 22, 'jacobs', time, nightFactor, goldenFactor);
      drawBerkeleyWindow(ctx, 17 * T, 12, 42, 22, 'jacobs', time, nightFactor, goldenFactor);
    } else {
      // Tier 3 Panoramic San Francisco Bay + Golden Gate + Campanile Skyline Windows!
      drawBerkeleyWindow(ctx, 4 * T, 9, 84, 24, 'skydeck', time, nightFactor, goldenFactor);
      drawBerkeleyWindow(ctx, 13 * T + 12, 9, 98, 24, 'skydeck', time, nightFactor, goldenFactor);
      drawPartnerWall(ctx, nctx, startup.partners, time);
      // Glowing "SKYDECK HQ" neon night layer!
      drawCenteredPixelText(nctx, 'SKYDECK HQ', 9 * T + 7, 9, 50, '#8ceeff', 1);
    }

    // 4. Sunlit / Golden-Hour Floor Sunbeams streaming warmly through Berkeley window(s)!
    if (nightFactor < 0.7) {
      const sunAlpha = (1 - nightFactor / 0.7) * (goldenFactor > 0.25 ? 0.20 : 0.12);
      ctx.fillStyle = goldenFactor > 0.25 ? `rgba(255, 190, 96, ${sunAlpha})` : `rgba(255, 250, 214, ${sunAlpha})`;
      const beams = tier === 1 ? [[5 * T + 4, 40]] : tier === 2 ? [[5 * T + 4, 40], [17 * T + 2, 38]] : [[4 * T + 4, 76], [14 * T, 88]];
      for (const [bx0, bw0] of beams) {
        ctx.beginPath();
        ctx.moveTo(bx0, 48);
        ctx.lineTo(bx0 + bw0, 48);
        ctx.lineTo(bx0 + bw0 + 18, 92);
        ctx.lineTo(bx0 + 18, 92);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 5. Milestone Corkboard on Back Wall (`station_milestone_board`: x=10..12, y=2)
    drawMilestoneCorkboard(ctx, nctx, 10, 2, startup.milestonesCompleted, time);

    // 5b. Studio Trophy Showcase (Stanford Axe, Cal Tennis Cup, Golden Boot Soccer, Finals Week Plaque!)
    const unlockedTrophies = [
      ...(Array.isArray(startup.trophies) ? startup.trophies : []),
      ...(Array.isArray(gameState.trophies) ? gameState.trophies : []),
    ];
    if (unlockedTrophies.length > 0) {
      drawTrophyShowcase(ctx, nctx, unlockedTrophies, tier, time);
    }

    // 6. Y-Sorted Pass: Workbenches, 3D Printer, Multi-Printer Rack, Packaging Desk, Harvest Bell, Player & Maya's Solar Bot!
    const drawQueue = [];
    const stations = studioInterior?.stations || [];
    const workbenches = Array.isArray(startup.workbenches) ? startup.workbenches : [];
    const refiners = startup.refiners || {};
    const skills = Array.isArray(startup.skills) ? startup.skills : [];
    const hasMultiPrinter = skills.includes('multi_printer') || skills.includes('multi_printer_rack');

    if (hasMultiPrinter) {
      drawQueue.push({
        y: 5 * T + 12,
        draw: () => drawMultiPrinterRack(ctx, nctx, Boolean(refiners.printer), time),
      });
    }

    for (let i = 0; i < stations.length; i++) {
      const st = stations[i];
      if (!st.unlocked) continue;
      if (st.kind === 'workbench') {
        const slotData = workbenches[st.slotIndex] || null;
        drawQueue.push({
          y: (st.ty + st.h) * T - 1,
          draw: () => drawWorkbench(ctx, nctx, st, slotData, tier, productSprites, time),
        });
      } else if (st.id === 'station_3d_printer') {
        drawQueue.push({
          y: (st.ty + st.h) * T - 1,
          draw: () => drawPrinterStation(ctx, nctx, st, refiners.printer || null, tier, productSprites, time),
        });
      } else if (st.id === 'station_packaging') {
        drawQueue.push({
          y: (st.ty + st.h) * T - 1,
          draw: () => drawPackagingStation(ctx, nctx, st, refiners.packaging || null, tier, productSprites, time),
        });
      } else if (st.id === 'station_sweep_bell') {
        drawQueue.push({
          y: (st.ty + st.h) * T - 1,
          draw: () => drawSweepBell(ctx, nctx, st, Boolean(startup.sweepUnlocked), time),
        });
      }
    }

    // Player seamlessly Y-sorted between workbenches, bed & machines!
    if (playerRenderable && typeof playerRenderable.draw === 'function') {
      drawQueue.push({
        y: (playerRenderable.y || 0) + (playerRenderable.sortOffset || 0),
        draw: () => playerRenderable.draw(ctx, time, nightFactor),
      });
    }

    // Maya's Adorable Hovering Solar Auto-Builder Bot (once unlocked via Milestone 3!)
    if (startup.autoBotUnlocked) {
      const botY = 7.8 * T + Math.sin(time * 1.15) * 20;
      drawQueue.push({
        y: botY + 12,
        draw: () => drawSolarAutoBot(ctx, nctx, time, workbenches),
      });
    }

    drawQueue.sort((a, b) => a.y - b.y);
    for (let i = 0; i < drawQueue.length; i++) {
      drawQueue[i].draw();
    }

    // 7. Tier 3 Cozy Overhead Edison String Lights draped across SkyDeck Penthouse!
    if (tier === 3) {
      for (const sy of [50, 120]) {
        for (let lx = 24; lx <= ROOM_W - 24; lx += 22) {
          const dip = Math.round(Math.sin(((lx - 24) / (ROOM_W - 48)) * Math.PI) * 5);
          px(ctx, lx, sy + dip, PAL.calGoldHi);
          rect(nctx, lx - 1, sy + dip - 1, 3, 3, PAL.winNightCore);
        }
      }
    }

    // Bedside lamp warm glow on night layer
    pixelEllipse(nctx, 2 * T + 40, 3 * T - 8, 5, 4, PAL.winNightCore);

    // Composite warm interior emissive glows!
    if (glowFactor > 0.05) {
      ctx.save();
      ctx.globalAlpha = glowFactor;
      ctx.drawImage(nightLayer.canvas, 0, 0);
      ctx.restore();
    }

    ctx.restore(); // Back to screen space!

    // 8. Cozy Interior Golden-Hour & Warm Lamp-Lit Night Lightmap!
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (goldenFactor > 0.02) {
      ctx.fillStyle = `rgba(255, 168, 86, ${goldenFactor * 0.16})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    if (nightFactor > 0.03) {
      const lw = lightCanvas.width;
      const lh = lightCanvas.height;
      const scaleL = lw / Math.max(1, viewW);

      lightCtx.globalCompositeOperation = 'source-over';
      lightCtx.clearRect(0, 0, lw, lh);
      lightCtx.fillStyle = `rgba(16, 22, 52, ${Math.min(0.50, nightFactor * 0.50)})`;
      lightCtx.fillRect(0, 0, lw, lh);

      lightCtx.globalCompositeOperation = 'destination-out';
      const interiorLights = [
        { x: 2 * T + 40, y: 3 * T - 6, r: 78, col: '#ffcf74' },   // Bedside lamp
        { x: 11.5 * T, y: 2.2 * T, r: 74, col: '#ffe182' },       // Milestone Board / SkyDeck Neon
        { x: 18 * T, y: 4.2 * T, r: 70, col: '#8ce8ff' },         // 3D Printer glow
        { x: 18 * T, y: 10.2 * T, r: 68, col: '#ffd480' },        // Haas Packaging desk lamp
        { x: 9.5 * T, y: 7.5 * T, r: 90, col: '#ffd98a' },        // Center workbenches ceiling lamp
      ];
      if (tier === 3) {
        interiorLights.push({ x: 15 * T, y: 7.5 * T, r: 84, col: '#ffe299' });
      }
      if (renderState.player) {
        interiorLights.push({ x: renderState.player.x, y: renderState.player.y - 6, r: 52, col: '#ffe099' });
      }

      const blooms = [];
      for (const ls of interiorLights) {
        const sxL = (ls.x - camX) * zoom + viewW * 0.5;
        const syL = (ls.y - camY) * zoom + viewH * 0.5;
        const radScreen = ls.r * zoom;
        const lx = sxL * scaleL;
        const ly = syL * scaleL;
        const lr = Math.max(8, radScreen * scaleL);
        const grad = lightCtx.createRadialGradient(lx, ly, lr * 0.14, lx, ly, lr);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0.96)');
        grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.48)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lightCtx.fillStyle = grad;
        lightCtx.beginPath();
        lightCtx.arc(lx, ly, lr, 0, Math.PI * 2);
        lightCtx.fill();
        blooms.push({ sx: sxL, sy: syL, rad: radScreen, col: ls.col });
      }

      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(lightCanvas, 0, 0, viewW, viewH);

      // Subtle warm golden lamp radiance on top!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const b of blooms) {
        const bGrad = ctx.createRadialGradient(b.sx, b.sy, 2, b.sx, b.sy, b.rad * 0.72);
        bGrad.addColorStop(0, b.col);
        bGrad.addColorStop(1, 'rgba(255, 190, 90, 0)');
        ctx.globalAlpha = nightFactor * 0.15;
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(b.sx, b.sy, b.rad * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.imageSmoothingEnabled = false;
    }

    ctx.restore();

    // 9. Floating Bobbing `[E]` Interaction Prompt Badge
    if (renderState.showHints !== false && renderState.nearbyInteractable) {
      drawInteractPrompt(renderState.nearbyInteractable, time, camX, camY, zoom);
    }

    // 10. Smooth Stardew Door Fade Curtain (`transitionAlpha: 0..1`)
    const fade = Number(renderState.transitionAlpha) || 0;
    if (fade > 0.005) {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = `rgba(14, 12, 18, ${Math.min(1, Math.max(0, fade))})`;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }
  }

  return {
    resize,
    render,
  };
}
