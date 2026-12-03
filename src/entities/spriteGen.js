// ============================================================================
// Berkeley Valley — Stardew Valley Pixel Sprite & Portrait Engine
// Crisp 16×32 character sprites (4-dir × 4-frame walk, sit, table, scooter,
// held props), 48×48 expressive Stardew portraits, Oski the Bear sprites &
// portrait, and Berkeley wildlife (squirrels, wild turkeys, peregrine falcons).
// Everything is pre-baked onto offscreen pixel canvases and cached in Maps.
// ============================================================================

const spriteSheetCache = new Map();
const portraitCache = new Map();
let oskiSheetCache = null;
let wildlifeCache = null;

// Cal Blue & Gold iconic accents + Stardew warm ink palette
export const CAL_BLUE = '#003262';
export const CAL_GOLD = '#fdb515';
export const WARM_OUTLINE = '#321f18';

// 4 playable Golden Bear student avatar presets for Title Screen & Player
export const PLAYER_PRESETS = [
  {
    id: 'golden-bear-hoodie',
    label: 'Cal Hoodie',
    appearance: {
      skinTone: 0xf1c7a6,
      hairStyle: 'wavy',
      hairColor: 0x261b16,
      outfitType: 'hoodie',
      topColor: 0x003262,
      bottomColor: 0x293342,
      shoeColor: 0xf5f2ea,
      accessory: 'lanyard',
      prop: 'none',
    },
  },
  {
    id: 'sunny-varsity',
    label: 'Cal Varsity',
    appearance: {
      skinTone: 0x8a5436,
      hairStyle: 'afro',
      hairColor: 0x181412,
      outfitType: 'varsity_jacket',
      topColor: 0x0b3266,
      bottomColor: 0x2c303a,
      shoeColor: 0xfdb515,
      accessory: 'headphones',
      prop: 'none',
    },
  },
  {
    id: 'glade-sweater',
    label: 'Cozy Knit',
    appearance: {
      skinTone: 0xd59b73,
      hairStyle: 'ponytail',
      hairColor: 0x3b2316,
      outfitType: 'sweater',
      topColor: 0xd98e2b,
      bottomColor: 0x324054,
      shoeColor: 0xebe6db,
      accessory: 'scarf',
      prop: 'none',
    },
  },
  {
    id: 'southside-cap',
    label: 'Bear Cap',
    appearance: {
      skinTone: 0xf5d2b8,
      hairStyle: 'cap',
      hairColor: 0x6b4428,
      outfitType: 'jacket',
      topColor: 0x2e6b54,
      bottomColor: 0x383e4a,
      shoeColor: 0xf2eee6,
      accessory: 'backpack',
      prop: 'none',
    },
  },
];

export const OSKI_APPEARANCE = {
  isOski: true,
  furColor: 0xb37b47,
  snoutColor: 0xe8caa2,
  cardiganColor: 0xfdb515,
  trimColor: 0x003262,
};

export const CHADWICK_APPEARANCE = {
  isChadwick: true,
  skinTone: 0xf4cfb2,
  hairStyle: 'slick_back',
  hairColor: 0xb68a4c,
  outfitType: 'patagonia_vest',
  topColor: 0x162944,
  bottomColor: 0x9b896e,
  shoeColor: 0x453224,
  accessory: 'sunglasses',
  prop: 'pitch_tablet',
};

// ----------------------------------------------------------------------------
// Color & Pixel Drawing Helpers
// ----------------------------------------------------------------------------

function parseRgb(color, fallback = [180, 140, 110]) {
  if (color == null) return fallback;
  if (typeof color === 'number') {
    return [(color >> 16) & 255, (color >> 8) & 255, color & 255];
  }
  if (typeof color === 'string') {
    const s = color.trim();
    if (s.startsWith('#')) {
      const hex = s.slice(1);
      if (hex.length === 3) {
        return [
          parseInt(hex[0] + hex[0], 16),
          parseInt(hex[1] + hex[1], 16),
          parseInt(hex[2] + hex[2], 16),
        ];
      }
      if (hex.length >= 6) {
        return [
          parseInt(hex.slice(0, 2), 16),
          parseInt(hex.slice(2, 4), 16),
          parseInt(hex.slice(4, 6), 16),
        ];
      }
    }
  }
  return fallback;
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function rgbToCss([r, g, b], a = 1) {
  if (a < 1) return `rgba(${clampByte(r)},${clampByte(g)},${clampByte(b)},${a})`;
  return (
    '#' +
    clampByte(r).toString(16).padStart(2, '0') +
    clampByte(g).toString(16).padStart(2, '0') +
    clampByte(b).toString(16).padStart(2, '0')
  );
}

function shadeRgb([r, g, b], factor) {
  // Warm Stardew shading: darken slightly toward rich sepia/indigo, lighten toward warm sunlit cream
  if (factor < 0) {
    const t = Math.min(1, -factor);
    return [
      clampByte(r * (1 - t) + 34 * t * 0.45),
      clampByte(g * (1 - t) + 20 * t * 0.42),
      clampByte(b * (1 - t) + 30 * t * 0.52),
    ];
  }
  const t = Math.min(1, factor);
  return [
    clampByte(r + (255 - r) * t * 0.96),
    clampByte(g + (250 - g) * t * 0.92),
    clampByte(b + (235 - b) * t * 0.82),
  ];
}

function mixRgb(a, b, t) {
  return [
    clampByte(a[0] * (1 - t) + b[0] * t),
    clampByte(a[1] * (1 - t) + b[1] * t),
    clampByte(a[2] * (1 - t) + b[2] * t),
  ];
}

function makeRamp(color) {
  const base = parseRgb(color);
  return {
    base: rgbToCss(base),
    hi: rgbToCss(shadeRgb(base, 0.28)),
    hi2: rgbToCss(shadeRgb(base, 0.46)),
    sh: rgbToCss(shadeRgb(base, -0.22)),
    sh2: rgbToCss(shadeRgb(base, -0.40)),
    out: rgbToCss(mixRgb(shadeRgb(base, -0.58), [46, 28, 22], 0.45)),
    rgb: base,
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function px(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
}

function rect(ctx, x, y, w, h, color) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function appearanceKey(app = {}) {
  if (app.isOski) return 'OSKI_BEAR';
  return [
    app.isChadwick ? 'CHAD' : 'STD',
    app.skinTone ?? 0xf1c7a6,
    app.hairStyle ?? 'short',
    app.hairColor ?? 0x261b16,
    app.outfitType ?? 'hoodie',
    app.topColor ?? 0x003262,
    app.bottomColor ?? 0x2a3342,
    app.shoeColor ?? 0xebe8e0,
    app.accessory ?? 'none',
    app.prop ?? 'none',
  ].join('|');
}

function normalizeAppearance(app = {}) {
  return {
    isOski: Boolean(app.isOski),
    isChadwick: Boolean(app.isChadwick),
    skinTone: app.skinTone ?? 0xf1c7a6,
    hairStyle: app.hairStyle || 'short',
    hairColor: app.hairColor ?? 0x261b16,
    outfitType: app.outfitType || 'hoodie',
    topColor: app.topColor ?? 0x003262,
    bottomColor: app.bottomColor ?? 0x2a3342,
    shoeColor: app.shoeColor ?? 0xebe8e0,
    accessory: app.accessory || 'none',
    prop: app.prop || 'none',
  };
}

// ----------------------------------------------------------------------------
// 16×32 Stardew Valley Character Sprite Painter
// Anchor convention: feet rest on y = 30..31 inside 16×32 canvas
// ----------------------------------------------------------------------------

function drawCharacterFrame(rawApp, dir, frame, pose = 'walk') {
  const app = normalizeAppearance(rawApp);
  const canvas = makeCanvas(16, 32);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const skin = makeRamp(app.skinTone);
  const hair = makeRamp(app.hairColor);
  const top = makeRamp(app.topColor);
  const bot = makeRamp(app.bottomColor);
  const shoe = makeRamp(app.shoeColor);
  const blush = rgbToCss(mixRgb(skin.rgb, [235, 118, 110], 0.38));
  const eyeColor = '#231918';
  const eyeSpark = '#fffaf2';
  const cream = '#f7efe0';
  const gold = '#fdb515';
  const goldSh = '#c98810';
  const calBlue = '#003262';
  const calBlueHi = '#1b538c';

  const isSide = dir === 'left' || dir === 'right';
  const isUp = dir === 'up';
  const isDown = dir === 'down';
  const flipSide = dir === 'left';

  // Walk cycle offsets
  const bob = pose === 'walk' && (frame === 1 || frame === 3) ? -1 : 0;
  const sitShift = pose === 'sit' ? 4 : 0;
  const tableWave = pose === 'table' && frame % 2 === 1;
  const by = bob + sitShift; // vertical body shift

  // Helper that automatically mirrors X when facing left
  const drawOn = (fn) => {
    if (flipSide) {
      ctx.save();
      ctx.translate(16, 0);
      ctx.scale(-1, 1);
      fn();
      ctx.restore();
    } else {
      fn();
    }
  };

  drawOn(() => {
    // --- 0. BACK HAIR LAYER (behind shoulders for long/wavy/ponytail/braids) ---
    if (isDown || isSide) {
      if (app.hairStyle === 'long') {
        if (isDown) {
          rect(ctx, 2, 7 + by, 12, 12, hair.out);
          rect(ctx, 3, 8 + by, 10, 10, hair.sh);
        } else {
          rect(ctx, 3, 8 + by, 5, 11, hair.out);
          rect(ctx, 4, 9 + by, 3, 9, hair.sh);
        }
      } else if (app.hairStyle === 'wavy') {
        if (isDown) {
          rect(ctx, 2, 7 + by, 12, 10, hair.out);
          rect(ctx, 3, 8 + by, 10, 8, hair.sh);
        } else {
          rect(ctx, 3, 8 + by, 4, 9, hair.out);
          rect(ctx, 4, 9 + by, 3, 7, hair.sh);
        }
      } else if (app.hairStyle === 'ponytail' && isSide) {
        const wag = frame === 1 ? 1 : frame === 3 ? -1 : 0;
        rect(ctx, 1, 7 + by, 4, 7 + wag, hair.out);
        rect(ctx, 2, 8 + by, 2, 5 + wag, hair.base);
        px(ctx, 4, 8 + by, gold); // hair tie
      }
    }

    // --- 1. LEGS & SHOES ---
    if (pose === 'sit') {
      // Relaxed sitting legs tucked forward on Memorial Glade
      rect(ctx, 3, 24 + by - 2, 10, 4, bot.out);
      rect(ctx, 4, 24 + by - 1, 8, 2, bot.base);
      rect(ctx, 5, 24 + by - 1, 6, 1, bot.hi);
      // Shoes peeking to the side
      rect(ctx, 3, 26 + by - 1, 4, 2, shoe.out);
      rect(ctx, 4, 26 + by - 1, 2, 1, shoe.base);
      rect(ctx, 9, 26 + by - 1, 4, 2, shoe.out);
      rect(ctx, 10, 26 + by - 1, 2, 1, shoe.base);
    } else if (!isSide) {
      // Front / Back view 4-frame Stardew walk legs
      const leftLift = frame === 1 ? -2 : 0;
      const rightLift = frame === 3 ? -2 : 0;
      const isDress = app.outfitType === 'sundress' || app.outfitType === 'grad_gown';

      // Left leg (x = 4..7)
      rect(ctx, 4, 23 + by, 4, 6 + leftLift, bot.out);
      rect(ctx, 5, 23 + by, 2, 5 + leftLift, isDress ? skin.base : bot.base);
      if (!isDress) px(ctx, 5, 24 + by, bot.hi);
      // Left shoe
      rect(ctx, 4, 28 + leftLift, 4, 3, shoe.out);
      rect(ctx, 5, 29 + leftLift, 2, 1, shoe.base);
      px(ctx, 5, 29 + leftLift, shoe.hi);

      // Right leg (x = 8..11)
      rect(ctx, 8, 23 + by, 4, 6 + rightLift, bot.out);
      rect(ctx, 9, 23 + by, 2, 5 + rightLift, isDress ? skin.base : bot.base);
      if (!isDress) px(ctx, 9, 24 + by, bot.hi);
      // Right shoe
      rect(ctx, 8, 28 + rightLift, 4, 3, shoe.out);
      rect(ctx, 9, 29 + rightLift, 2, 1, shoe.base);
      px(ctx, 9, 29 + rightLift, shoe.hi);
    } else {
      // Side view (facing right; mirrored for left)
      const strideA = frame === 1 ? 2 : frame === 3 ? -2 : 0;
      const strideB = -strideA;
      const isDress = app.outfitType === 'sundress' || app.outfitType === 'grad_gown';

      // Back leg
      rect(ctx, 6 + strideB, 23 + by, 4, 6, bot.out);
      rect(ctx, 7 + strideB, 23 + by, 2, 5, isDress ? skin.sh : bot.sh);
      rect(ctx, 6 + strideB, 28, 5, 3, shoe.out);
      rect(ctx, 7 + strideB, 29, 3, 1, shoe.sh);

      // Front leg
      rect(ctx, 6 + strideA, 23 + by, 4, 6, bot.out);
      rect(ctx, 7 + strideA, 23 + by, 2, 5, isDress ? skin.base : bot.base);
      rect(ctx, 6 + strideA, 28, 5, 3, shoe.out);
      rect(ctx, 7 + strideA, 29, 3, 1, shoe.base);
      px(ctx, 9 + strideA, 29, shoe.hi);
    }

    // --- 2. BACKPACK (behind torso in side view) ---
    if (app.accessory === 'backpack' && isSide) {
      rect(ctx, 2, 16 + by, 4, 8, '#3b2c23');
      rect(ctx, 3, 17 + by, 2, 6, '#7a5a42');
      rect(ctx, 3, 17 + by, 2, 2, '#967154');
      px(ctx, 3, 20 + by, gold);
    }

    // --- 3. TORSO & OUTFIT ---
    const tY = 15 + by;
    const tx = isSide ? 5 : 3;
    const tw = isSide ? 6 : 10;

    // Torso outline + base fill
    rect(ctx, tx, tY, tw, 9, top.out);
    rect(ctx, tx + 1, tY + 1, tw - 2, 7, top.base);
    // Warm sunlit top-left shoulder highlight + bottom shadow
    rect(ctx, tx + 1, tY + 1, Math.max(2, tw - 4), 2, top.hi);
    rect(ctx, tx + 1, tY + 7, tw - 2, 1, top.sh);

    // Outfit-specific iconic details
    if (app.outfitType === 'hoodie') {
      if (!isSide) {
        // Hood collar bunched + drawstrings + kangaroo pocket
        rect(ctx, 5, tY + 1, 6, 1, top.sh);
        if (isDown) {
          px(ctx, 6, tY + 2, cream);
          px(ctx, 6, tY + 3, cream);
          px(ctx, 9, tY + 2, cream);
          px(ctx, 9, tY + 3, cream);
          rect(ctx, 5, tY + 5, 6, 2, top.sh);
          rect(ctx, 6, tY + 5, 4, 1, top.base);
        } else {
          // Hood draped on back
          rect(ctx, 5, tY + 1, 6, 3, top.sh);
          rect(ctx, 6, tY + 2, 4, 1, top.base);
        }
      } else {
        px(ctx, 9, tY + 2, cream);
        px(ctx, 9, tY + 3, cream);
        rect(ctx, 6, tY + 5, 4, 2, top.sh);
      }
    } else if (app.outfitType === 'varsity_jacket') {
      // Letterman gold/cream sleeves + snap placket + tiny C badge
      if (!isSide) {
        rect(ctx, 4, tY + 7, 8, 1, gold); // gold waist rib
        if (isDown) {
          rect(ctx, 7, tY + 1, 2, 7, top.sh);
          px(ctx, 7, tY + 2, cream);
          px(ctx, 7, tY + 4, cream);
          px(ctx, 7, tY + 6, cream);
          px(ctx, 10, tY + 3, gold); // Cal C patch
        }
      } else {
        rect(ctx, 6, tY + 7, 4, 1, gold);
        px(ctx, 9, tY + 3, gold);
      }
    } else if (app.outfitType === 'jacket' || app.outfitType === 'cardigan') {
      if (isDown) {
        rect(ctx, 6, tY + 1, 4, 7, cream);
        rect(ctx, 7, tY + 1, 2, 7, '#e8dfd0');
        px(ctx, 5, tY + 2, top.hi);
        px(ctx, 10, tY + 2, top.hi);
      } else if (isSide) {
        rect(ctx, 9, tY + 1, 1, 7, cream);
      }
    } else if (app.outfitType === 'blazer') {
      if (isDown) {
        rect(ctx, 6, tY + 1, 4, 5, '#f6f5f2');
        px(ctx, 7, tY + 2, calBlueHi);
        px(ctx, 8, tY + 2, calBlueHi);
        px(ctx, 7, tY + 3, gold);
        px(ctx, 8, tY + 4, top.sh);
      } else if (isSide) {
        rect(ctx, 9, tY + 1, 1, 4, '#f6f5f2');
      }
    } else if (app.outfitType === 'sweater') {
      if (isDown) {
        rect(ctx, 6, tY + 1, 4, 1, cream); // crisp collar peek
        // Subtle knit texture
        px(ctx, 5, tY + 4, top.hi);
        px(ctx, 8, tY + 4, top.hi);
        px(ctx, 10, tY + 4, top.hi);
        px(ctx, 6, tY + 6, top.sh);
        px(ctx, 9, tY + 6, top.sh);
      }
    } else if (app.outfitType === 'jersey') {
      const accent = top.rgb[0] > 180 ? calBlue : gold;
      if (!isSide) {
        rect(ctx, 4, tY + 3, 8, 2, accent);
        if (isDown) {
          px(ctx, 7, tY + 3, cream);
          px(ctx, 8, tY + 4, cream);
        }
      } else {
        rect(ctx, 6, tY + 3, 4, 2, accent);
      }
    } else if (app.outfitType === 'lab_coat' || app.outfitType === 'trench') {
      // Longer coat tail down to knees!
      rect(ctx, tx, tY + 6, tw, 5, top.out);
      rect(ctx, tx + 1, tY + 6, tw - 2, 4, top.base);
      if (isDown) {
        const inner = app.outfitType === 'lab_coat' ? '#365a80' : '#d6c6b0';
        rect(ctx, 7, tY + 1, 2, 9, inner);
        if (app.outfitType === 'lab_coat') px(ctx, 10, tY + 3, '#c84b31'); // pocket pen
      }
    } else if (app.outfitType === 'apron') {
      if (isDown) {
        rect(ctx, 5, tY + 1, 6, 8, '#3b2d26');
        rect(ctx, 6, tY + 2, 4, 6, top.base);
        rect(ctx, 6, tY + 5, 4, 2, top.sh);
        px(ctx, 6, tY + 1, cream);
        px(ctx, 9, tY + 1, cream);
      }
    } else if (app.outfitType === 'sundress' || app.outfitType === 'grad_gown') {
      const skirtW = isSide ? 8 : 12;
      const skirtX = isSide ? 4 : 2;
      rect(ctx, skirtX, tY + 5, skirtW, 6, top.out);
      rect(ctx, skirtX + 1, tY + 6, skirtW - 2, 4, top.base);
      rect(ctx, skirtX + 2, tY + 6, skirtW - 4, 1, app.outfitType === 'grad_gown' ? gold : top.hi);
      if (app.outfitType === 'grad_gown' && isDown) {
        // Golden Bear graduation stole!
        rect(ctx, 5, tY + 1, 2, 8, gold);
        rect(ctx, 9, tY + 1, 2, 8, gold);
      }
    } else if (app.outfitType === 'patagonia_vest') {
      // Iconic Sand Hill Road navy fleece vest over crisp pale-blue Oxford shirt!
      const shirtCol = '#cde2f5';
      if (!isSide) {
        rect(ctx, 5, tY, 6, 1, top.out); // standing fleece zip collar
        if (isDown) {
          // Pale-blue Oxford shirt collar peek + vertical silver vest zipper
          rect(ctx, 6, tY + 1, 4, 1, shirtCol);
          rect(ctx, 7, tY + 2, 2, 6, top.sh);
          px(ctx, 7, tY + 2, '#9db2cc');
          px(ctx, 7, tY + 4, '#9db2cc');
          px(ctx, 7, tY + 6, '#9db2cc');
          // Tiny Patagonia mountain sunset logo patch on left chest!
          px(ctx, 10, tY + 3, '#f58b2a');
          px(ctx, 11, tY + 3, '#4cb5e6');
        }
      } else {
        rect(ctx, 7, tY, 3, 1, top.out);
        px(ctx, 9, tY + 3, '#f58b2a');
      }
    } else if (app.outfitType === 'band_uniform') {
      // Cal Marching Band navy uniform with crisp gold diagonal sash & trim!
      rect(ctx, tx + 1, tY + 1, tw - 2, 7, calBlue);
      rect(ctx, tx + 1, tY + 1, tw - 2, 1, gold);
      rect(ctx, tx + 1, tY + 7, tw - 2, 1, gold);
      if (isDown) {
        px(ctx, 5, tY + 2, gold);
        px(ctx, 6, tY + 3, gold);
        px(ctx, 7, tY + 4, gold);
        px(ctx, 8, tY + 5, gold);
        px(ctx, 9, tY + 6, gold);
      }
    }

    // --- 4. ARMS ---
    const isShortSleeve = app.outfitType === 'tee' || app.outfitType === 'jersey' || app.outfitType === 'sundress';
    const sleeveColor =
      app.outfitType === 'varsity_jacket'
        ? cream
        : app.outfitType === 'patagonia_vest'
          ? '#cde2f5'
          : top.base;
    const sleeveOut =
      app.outfitType === 'varsity_jacket'
        ? '#9c927d'
        : app.outfitType === 'patagonia_vest'
          ? '#5e7a99'
          : top.out;

    if (!isSide) {
      const armSwingL = pose === 'walk' ? (frame === 1 ? -1 : frame === 3 ? 1 : 0) : 0;
      const armSwingR = -armSwingL;

      // Left arm (x = 1..3)
      rect(ctx, 1, tY + 1 + armSwingL, 3, 6, sleeveOut);
      rect(ctx, 2, tY + 2 + armSwingL, 1, isShortSleeve ? 2 : 4, sleeveColor);
      if (isShortSleeve) rect(ctx, 2, tY + 4 + armSwingL, 1, 2, skin.base);
      rect(ctx, 2, tY + 6 + armSwingL, 1, 2, skin.base);
      px(ctx, 1, tY + 7 + armSwingL, skin.out);

      // Right arm (x = 12..14) — raised if tabling & waving!
      if (tableWave) {
        rect(ctx, 12, tY - 4, 3, 6, sleeveOut);
        rect(ctx, 13, tY - 2, 1, 4, isShortSleeve ? skin.base : sleeveColor);
        rect(ctx, 13, tY - 4, 2, 2, skin.base);
      } else {
        rect(ctx, 12, tY + 1 + armSwingR, 3, 6, sleeveOut);
        rect(ctx, 13, tY + 2 + armSwingR, 1, isShortSleeve ? 2 : 4, sleeveColor);
        if (isShortSleeve) rect(ctx, 13, tY + 4 + armSwingR, 1, 2, skin.base);
        rect(ctx, 13, tY + 6 + armSwingR, 1, 2, skin.base);
        px(ctx, 14, tY + 7 + armSwingR, skin.out);
      }
    } else {
      // Side arm swinging across torso
      const armX = pose === 'walk' ? (frame === 1 ? 8 : frame === 3 ? 6 : 7) : 7;
      rect(ctx, armX, tY + 2, 3, 6, sleeveOut);
      rect(ctx, armX + 1, tY + 2, 1, isShortSleeve ? 2 : 4, sleeveColor);
      if (isShortSleeve) rect(ctx, armX + 1, tY + 4, 1, 2, skin.base);
      rect(ctx, armX + 1, tY + 6, 1, 2, skin.base);
    }

    // --- 5. TORSO ACCESSORIES (lanyard, scarf, backpack straps, tote, neck headphones) ---
    if (app.accessory === 'lanyard' && isDown) {
      px(ctx, 6, tY + 1, gold);
      px(ctx, 9, tY + 1, gold);
      px(ctx, 7, tY + 2, gold);
      px(ctx, 8, tY + 2, gold);
      rect(ctx, 7, tY + 3, 2, 2, '#ffffff');
      px(ctx, 7, tY + 3, calBlue);
    }
    if (app.accessory === 'scarf') {
      const scarfCol = top.rgb[0] > 160 ? calBlueHi : '#d4523b';
      const scarfHi = top.rgb[0] > 160 ? '#3a79b8' : '#eb7a5e';
      rect(ctx, tx + 1, tY, tw - 2, 2, scarfCol);
      rect(ctx, tx + 2, tY, Math.max(2, tw - 4), 1, scarfHi);
      if (isDown) {
        rect(ctx, 9, tY + 2, 2, 3, scarfCol);
        px(ctx, 10, tY + 4, scarfHi);
      } else if (isSide) {
        rect(ctx, 5, tY + 2, 2, 3, scarfCol);
      }
    }
    if (app.accessory === 'backpack') {
      if (isUp) {
        rect(ctx, 4, tY + 1, 8, 7, '#3b2c23');
        rect(ctx, 5, tY + 2, 6, 5, '#7a5a42');
        rect(ctx, 5, tY + 2, 6, 2, '#967154');
        rect(ctx, 6, tY + 5, 4, 1, gold);
      } else if (isDown) {
        // Backpack shoulder straps
        rect(ctx, 4, tY + 1, 1, 5, '#5e4331');
        rect(ctx, 11, tY + 1, 1, 5, '#5e4331');
      }
    }
    if (app.accessory === 'tote') {
      if (isDown || isUp) {
        rect(ctx, 1, tY + 5, 3, 5, '#6b533b');
        rect(ctx, 2, tY + 6, 2, 3, '#e8dcc4');
        px(ctx, 2, tY + 7, calBlue);
      } else {
        rect(ctx, 6, tY + 5, 4, 5, '#6b533b');
        rect(ctx, 7, tY + 6, 2, 3, '#e8dcc4');
      }
    }

    // --- 6. HEAD (Stardew expressive oval proportions) ---
    const hY = 3 + by;
    if (!isSide) {
      // Neck
      rect(ctx, 6, hY + 11, 4, 2, skin.sh);
      // Head outline
      rect(ctx, 3, hY + 2, 10, 9, skin.out);
      rect(ctx, 4, hY + 1, 8, 11, skin.out);
      // Face fill
      rect(ctx, 4, hY + 2, 8, 9, skin.base);
      rect(ctx, 5, hY + 11, 6, 1, skin.sh); // chin shading
      // Warm cheek & forehead highlight
      rect(ctx, 5, hY + 3, 5, 2, skin.hi);
      // Ears
      px(ctx, 3, hY + 7, skin.base);
      px(ctx, 12, hY + 7, skin.base);

      if (isDown) {
        // Expressive Stardew 2px tall eyes + sclera sparkle
        rect(ctx, 5, hY + 7, 1, 2, eyeColor);
        rect(ctx, 10, hY + 7, 1, 2, eyeColor);
        px(ctx, 6, hY + 7, eyeSpark);
        px(ctx, 9, hY + 7, eyeSpark);
        // Subtle rosy cheeks
        px(ctx, 4, hY + 9, blush);
        px(ctx, 11, hY + 9, blush);
        // Warm subtle mouth shadow
        rect(ctx, 7, hY + 10, 2, 1, skin.sh);
      }
    } else {
      // Side profile head (facing right)
      rect(ctx, 6, hY + 11, 3, 2, skin.sh);
      rect(ctx, 4, hY + 2, 8, 9, skin.out);
      rect(ctx, 5, hY + 1, 6, 11, skin.out);
      rect(ctx, 5, hY + 2, 6, 9, skin.base);
      rect(ctx, 6, hY + 3, 4, 2, skin.hi);
      px(ctx, 11, hY + 8, skin.base); // cute nose bump
      // Side eye + blush
      rect(ctx, 9, hY + 7, 1, 2, eyeColor);
      px(ctx, 10, hY + 7, eyeSpark);
      px(ctx, 8, hY + 9, blush);
    }

    // --- 7. HAIRSTYLES & HATS ---
    const style = app.accessory === 'cal_cap' ? 'cap' : app.hairStyle;

    if (style === 'afro') {
      rect(ctx, 2, hY - 1, 12, 7, hair.out);
      rect(ctx, 1, hY + 1, 14, 6, hair.out);
      rect(ctx, 2, hY, 12, 6, hair.base);
      rect(ctx, 3, hY, 9, 2, hair.hi);
      px(ctx, 5, hY + 2, hair.hi);
      px(ctx, 10, hY + 2, hair.sh);
      if (isUp) {
        rect(ctx, 2, hY + 1, 12, 10, hair.out);
        rect(ctx, 3, hY + 2, 10, 8, hair.base);
        rect(ctx, 4, hY + 2, 7, 2, hair.hi);
      }
    } else if (style === 'buzz') {
      rect(ctx, 4, hY + 1, 8, 4, hair.out);
      rect(ctx, 4, hY + 2, 8, 3, hair.base);
      rect(ctx, 5, hY + 2, 5, 1, hair.hi);
      if (isUp) {
        rect(ctx, 4, hY + 2, 8, 8, hair.base);
        rect(ctx, 4, hY + 8, 8, 2, hair.sh);
      } else if (isSide) {
        rect(ctx, 4, hY + 2, 7, 4, hair.base);
        rect(ctx, 4, hY + 5, 3, 4, hair.base);
      }
    } else if (style === 'beanie') {
      const bCol = makeRamp(app.topColor === 0x003262 ? 0xd46a38 : app.topColor);
      rect(ctx, 3, hY - 1, 10, 6, bCol.out);
      rect(ctx, 4, hY, 8, 4, bCol.base);
      rect(ctx, 5, hY, 5, 2, bCol.hi);
      // Folded ribbed cuff
      rect(ctx, 3, hY + 3, 10, 2, bCol.sh);
      px(ctx, 5, hY + 3, bCol.hi);
      px(ctx, 8, hY + 3, bCol.hi);
      px(ctx, 10, hY + 3, bCol.hi);
      // Hair peeking out
      if (isUp) {
        rect(ctx, 4, hY + 5, 8, 6, hair.base);
      } else if (isDown) {
        px(ctx, 4, hY + 5, hair.base);
        px(ctx, 11, hY + 5, hair.base);
      } else {
        rect(ctx, 4, hY + 5, 3, 4, hair.base);
      }
    } else if (style === 'slick_back') {
      // Swept-back Sand Hill Road executive coif with gleaming wave crest!
      rect(ctx, 3, hY - 1, 10, 5, hair.out);
      rect(ctx, 4, hY, 8, 4, hair.base);
      rect(ctx, 5, hY, 6, 2, hair.hi);
      px(ctx, 7, hY, hair.hi2);
      if (isUp) {
        rect(ctx, 3, hY, 10, 9, hair.out);
        rect(ctx, 4, hY + 1, 8, 7, hair.base);
        rect(ctx, 5, hY + 1, 6, 2, hair.hi);
        rect(ctx, 4, hY + 7, 8, 1, hair.sh);
      } else if (isDown) {
        rect(ctx, 3, hY + 2, 2, 4, hair.sh);
        rect(ctx, 11, hY + 2, 2, 4, hair.sh);
      } else {
        // Side slick sweep
        rect(ctx, 3, hY, 9, 4, hair.base);
        rect(ctx, 5, hY, 6, 1, hair.hi);
        rect(ctx, 3, hY + 2, 4, 5, hair.sh);
        px(ctx, 2, hY + 1, hair.out);
      }
    } else if (style === 'cap') {
      // Iconic Cal Blue & Gold baseball cap!
      rect(ctx, 3, hY, 10, 5, '#001a38');
      rect(ctx, 4, hY + 1, 8, 3, calBlue);
      rect(ctx, 5, hY + 1, 4, 1, calBlueHi);
      if (isDown) {
        rect(ctx, 3, hY + 4, 10, 2, '#001a38');
        rect(ctx, 4, hY + 4, 8, 1, calBlueHi);
        px(ctx, 7, hY + 2, gold);
        px(ctx, 8, hY + 2, gold);
      } else if (isSide) {
        rect(ctx, 7, hY + 4, 7, 2, '#001a38');
        rect(ctx, 8, hY + 4, 5, 1, calBlueHi);
        px(ctx, 10, hY + 2, gold);
        rect(ctx, 4, hY + 5, 3, 4, hair.base);
      } else {
        rect(ctx, 4, hY + 5, 8, 5, hair.base);
        px(ctx, 7, hY + 4, gold); // snapback strap
      }
    } else {
      // Crown base for short, wavy, long, bob, ponytail, braids, bun
      rect(ctx, 3, hY, 10, 5, hair.out);
      rect(ctx, 4, hY + 1, 8, 4, hair.base);
      rect(ctx, 5, hY + 1, 6, 2, hair.hi);

      if (isDown) {
        // Bangs & side framing
        px(ctx, 4, hY + 5, hair.base);
        px(ctx, 5, hY + 5, hair.base);
        px(ctx, 10, hY + 5, hair.base);
        px(ctx, 11, hY + 5, hair.base);
        if (style === 'bob') {
          rect(ctx, 2, hY + 3, 2, 9, hair.out);
          rect(ctx, 3, hY + 4, 1, 7, hair.base);
          rect(ctx, 12, hY + 3, 2, 9, hair.out);
          rect(ctx, 12, hY + 4, 1, 7, hair.base);
        } else if (style === 'long' || style === 'wavy') {
          rect(ctx, 2, hY + 3, 2, style === 'long' ? 13 : 10, hair.out);
          rect(ctx, 3, hY + 4, 1, style === 'long' ? 11 : 8, hair.base);
          rect(ctx, 12, hY + 3, 2, style === 'long' ? 13 : 10, hair.out);
          rect(ctx, 12, hY + 4, 1, style === 'long' ? 11 : 8, hair.base);
        } else if (style === 'braids') {
          rect(ctx, 2, hY + 4, 2, 12, hair.out);
          rect(ctx, 12, hY + 4, 2, 12, hair.out);
          for (let i = 0; i < 10; i += 2) {
            px(ctx, 3, hY + 5 + i, hair.base);
            px(ctx, 3, hY + 6 + i, hair.hi);
            px(ctx, 12, hY + 5 + i, hair.base);
            px(ctx, 12, hY + 6 + i, hair.hi);
          }
          px(ctx, 3, hY + 15, gold);
          px(ctx, 12, hY + 15, gold);
        } else if (style === 'bun') {
          rect(ctx, 5, hY - 3, 6, 4, hair.out);
          rect(ctx, 6, hY - 2, 4, 2, hair.base);
          rect(ctx, 7, hY - 2, 2, 1, hair.hi);
          rect(ctx, 6, hY, 4, 1, gold);
        } else if (style === 'ponytail') {
          rect(ctx, 11, hY + 2, 3, 5, hair.out);
          rect(ctx, 12, hY + 3, 1, 3, hair.base);
        }
      } else if (isUp) {
        // Full back-of-head hair
        const backH = style === 'long' ? 15 : style === 'wavy' ? 12 : style === 'bob' ? 10 : 9;
        rect(ctx, 3, hY + 1, 10, backH, hair.out);
        rect(ctx, 4, hY + 2, 8, backH - 2, hair.base);
        rect(ctx, 5, hY + 2, 6, 2, hair.hi);
        rect(ctx, 4, hY + backH - 2, 8, 1, hair.sh);
        if (style === 'ponytail') {
          rect(ctx, 6, hY + 4, 4, 1, gold);
          rect(ctx, 6, hY + 5, 4, 9, hair.out);
          rect(ctx, 7, hY + 5, 2, 8, hair.base);
          px(ctx, 7, hY + 6, hair.hi);
        } else if (style === 'bun') {
          rect(ctx, 5, hY - 3, 6, 4, hair.out);
          rect(ctx, 6, hY - 2, 4, 2, hair.base);
          rect(ctx, 6, hY, 4, 1, gold);
        } else if (style === 'braids') {
          rect(ctx, 4, hY + 9, 2, 7, hair.out);
          rect(ctx, 10, hY + 9, 2, 7, hair.out);
          px(ctx, 5, hY + 15, gold);
          px(ctx, 10, hY + 15, gold);
        }
      } else {
        // Side view hair
        rect(ctx, 4, hY + 2, 4, 7, hair.base);
        rect(ctx, 5, hY + 1, 6, 3, hair.base);
        rect(ctx, 6, hY + 1, 4, 1, hair.hi);
        px(ctx, 10, hY + 4, hair.base); // bang swoop
        if (style === 'bob') {
          rect(ctx, 3, hY + 3, 4, 9, hair.out);
          rect(ctx, 4, hY + 4, 2, 7, hair.base);
        } else if (style === 'bun') {
          rect(ctx, 3, hY - 2, 5, 4, hair.out);
          rect(ctx, 4, hY - 1, 3, 2, hair.base);
          px(ctx, 5, hY + 1, gold);
        } else if (style === 'braids') {
          rect(ctx, 3, hY + 5, 3, 11, hair.out);
          rect(ctx, 4, hY + 6, 1, 9, hair.base);
          px(ctx, 4, hY + 14, gold);
        }
      }
    }

    // --- 8. HEAD ACCESSORIES (glasses, sunglasses, headphones) ---
    if (app.accessory === 'glasses') {
      if (isDown) {
        rect(ctx, 4, hY + 6, 3, 3, '#2d323b');
        rect(ctx, 9, hY + 6, 3, 3, '#2d323b');
        px(ctx, 5, hY + 7, eyeColor);
        px(ctx, 6, hY + 7, '#cceaff');
        px(ctx, 10, hY + 7, eyeColor);
        px(ctx, 9, hY + 7, '#cceaff');
        rect(ctx, 7, hY + 7, 2, 1, '#2d323b');
      } else if (isSide) {
        rect(ctx, 8, hY + 6, 4, 3, '#2d323b');
        px(ctx, 9, hY + 7, eyeColor);
        px(ctx, 10, hY + 7, '#cceaff');
      }
    } else if (app.accessory === 'sunglasses') {
      if (isDown) {
        rect(ctx, 4, hY + 6, 3, 3, '#171920');
        rect(ctx, 9, hY + 6, 3, 3, '#171920');
        rect(ctx, 7, hY + 7, 2, 1, '#171920');
        px(ctx, 5, hY + 7, '#79a8d6');
        px(ctx, 10, hY + 7, '#79a8d6');
      } else if (isSide) {
        rect(ctx, 8, hY + 6, 4, 3, '#171920');
        px(ctx, 10, hY + 7, '#79a8d6');
      }
    } else if (app.accessory === 'headphones') {
      if (!isSide) {
        rect(ctx, 3, hY - 1, 10, 1, '#2b303a');
        rect(ctx, 2, hY + 5, 2, 4, '#2b303a');
        rect(ctx, 12, hY + 5, 2, 4, '#2b303a');
        px(ctx, 2, hY + 6, gold);
        px(ctx, 13, hY + 6, gold);
      } else {
        rect(ctx, 6, hY - 1, 3, 2, '#2b303a');
        rect(ctx, 6, hY + 5, 3, 4, '#2b303a');
        px(ctx, 7, hY + 6, gold);
      }
    }
  });

  return canvas;
}

// Scooter / Bike riding composite sprite (24×32 logical pixels)
function drawScooterFrame(rawApp, dir, frame) {
  const rider = drawCharacterFrame(rawApp, dir, 0, 'walk');
  const canvas = makeCanvas(24, 32);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const wheelSpin = frame % 2 === 1;
  const bounce = wheelSpin ? -1 : 0;

  // Draw scooter base behind/around feet
  if (dir === 'left' || dir === 'right') {
    ctx.save();
    if (dir === 'left') {
      ctx.translate(24, 0);
      ctx.scale(-1, 1);
    }
    // Rider positioned slightly elevated on scooter deck
    ctx.drawImage(rider, 3, -3 + bounce);

    // Back wheel (x=4..9, y=26..31)
    rect(ctx, 4, 26, 5, 5, '#1e242b');
    rect(ctx, 5, 27, 3, 3, '#4c5866');
    px(ctx, 6, 28, wheelSpin ? CAL_GOLD : '#d8e0e8');

    // Front wheel (x=15..20, y=26..31)
    rect(ctx, 15, 26, 5, 5, '#1e242b');
    rect(ctx, 16, 27, 3, 3, '#4c5866');
    px(ctx, 17, 28, wheelSpin ? CAL_GOLD : '#d8e0e8');

    // Cal Blue deck + Gold trim stripe
    rect(ctx, 6, 26 + bounce, 12, 3, '#001c3a');
    rect(ctx, 7, 27 + bounce, 10, 1, CAL_GOLD);

    // Steering stem & handlebars (angled slightly forward)
    rect(ctx, 16, 17 + bounce, 2, 10, '#001c3a');
    rect(ctx, 16, 18 + bounce, 1, 8, CAL_BLUE);
    rect(ctx, 14, 16 + bounce, 5, 2, '#2a333f');
    px(ctx, 18, 17 + bounce, '#fff4b8'); // tiny scooter headlight!
    ctx.restore();
  } else {
    // Down or Up scooter
    if (dir === 'up') {
      // Handlebars in front (behind rider)
      rect(ctx, 6, 16 + bounce, 12, 2, '#2a333f');
      rect(ctx, 11, 17 + bounce, 2, 10, CAL_BLUE);
    }
    ctx.drawImage(rider, 4, -3 + bounce);
    // Deck + centered wheel
    rect(ctx, 9, 25 + bounce, 6, 3, '#001c3a');
    rect(ctx, 10, 26 + bounce, 4, 1, CAL_GOLD);
    rect(ctx, 10, 27, 4, 4, '#1e242b');
    rect(ctx, 11, 28, 2, 2, wheelSpin ? CAL_GOLD : '#5f6c7a');
    if (dir === 'down') {
      rect(ctx, 6, 17 + bounce, 12, 2, '#2a333f');
      rect(ctx, 11, 18 + bounce, 2, 9, CAL_BLUE);
      rect(ctx, 11, 18 + bounce, 2, 2, '#fff4b8'); // headlight
    }
  }

  return canvas;
}

// Berkeley Road Bike composite sprite (26×32 logical pixels)
function drawBikeFrame(rawApp, dir, frame) {
  const rider = drawCharacterFrame(rawApp, dir, frame % 2 === 0 ? 1 : 3, 'walk');
  const canvas = makeCanvas(26, 32);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const spin = frame % 2 === 1;
  const bob = spin ? -1 : 0;
  const frameBlue = '#003262';
  const frameHi = '#2668ad';
  const tireDark = '#1a2028';
  const rimCol = '#9aa6b5';

  const drawSpokedWheel = (cx, cy) => {
    // 7×7 pixel bicycle tire + spinning spokes
    rect(ctx, cx - 2, cy - 3, 5, 7, tireDark);
    rect(ctx, cx - 3, cy - 2, 7, 5, tireDark);
    rect(ctx, cx - 2, cy - 2, 5, 5, '#3b4654');
    rect(ctx, cx - 1, cy - 1, 3, 3, '#c8d4e0');
    if (spin) {
      px(ctx, cx - 2, cy, rimCol);
      px(ctx, cx + 2, cy, rimCol);
      px(ctx, cx, cy - 2, rimCol);
      px(ctx, cx, cy + 2, rimCol);
    } else {
      px(ctx, cx - 1, cy - 1, rimCol);
      px(ctx, cx + 1, cy + 1, rimCol);
      px(ctx, cx + 1, cy - 1, rimCol);
      px(ctx, cx - 1, cy + 1, rimCol);
    }
    px(ctx, cx, cy, CAL_GOLD); // gold hub!
  };

  if (dir === 'left' || dir === 'right') {
    ctx.save();
    if (dir === 'left') {
      ctx.translate(26, 0);
      ctx.scale(-1, 1);
    }
    // Wheels behind frame
    drawSpokedWheel(5, 27);
    drawSpokedWheel(20, 27);

    // Rider leaning slightly forward in saddle
    ctx.drawImage(rider, 4, -5 + bob);

    // Cal Blue road bike diamond frame!
    rect(ctx, 5, 22 + bob, 14, 2, frameBlue); // top tube
    rect(ctx, 6, 22 + bob, 12, 1, frameHi);
    rect(ctx, 9, 22 + bob, 2, 6, frameBlue); // seat tube
    rect(ctx, 11, 25 + bob, 7, 2, frameBlue); // down tube
    rect(ctx, 5, 25 + bob, 7, 2, frameBlue); // chainstay
    rect(ctx, 18, 19 + bob, 2, 9, frameBlue); // front fork
    px(ctx, 19, 20 + bob, frameHi);
    // Saddle & chainring
    rect(ctx, 7, 21 + bob, 4, 1, '#362318');
    rect(ctx, 10, 26 + bob, 3, 3, CAL_GOLD);
    px(ctx, 11, 27 + bob, '#3b2c1a');
    // Curved drop handlebars + headlamp
    rect(ctx, 17, 17 + bob, 5, 2, '#222a34');
    rect(ctx, 21, 18 + bob, 2, 3, '#222a34');
    px(ctx, 22, 18 + bob, '#fff4b8');
    ctx.restore();
  } else {
    if (dir === 'up') {
      rect(ctx, 6, 16 + bob, 14, 2, '#222a34');
      rect(ctx, 12, 17 + bob, 2, 9, frameBlue);
    }
    // Thin vertical road tire
    rect(ctx, 11, 24, 4, 8, tireDark);
    rect(ctx, 12, 25, 2, 6, spin ? rimCol : '#5b6778');
    ctx.drawImage(rider, 5, -5 + bob);
    if (dir === 'down') {
      rect(ctx, 6, 16 + bob, 14, 2, '#222a34');
      rect(ctx, 6, 17 + bob, 2, 3, '#222a34');
      rect(ctx, 18, 17 + bob, 2, 3, '#222a34');
      rect(ctx, 12, 17 + bob, 2, 8, frameBlue);
      rect(ctx, 12, 17 + bob, 2, 2, '#fff4b8');
    } else {
      px(ctx, 12, 24 + bob, '#ff4d4d'); // crimson rear taillight!
      px(ctx, 13, 24 + bob, '#ff4d4d');
    }
  }

  return canvas;
}

// Springy Cal Pogo Stick composite sprite (18×36 logical pixels)
function drawPogoFrame(rawApp, dir, frame) {
  const rider = drawCharacterFrame(rawApp, dir, 0, 'walk');
  const canvas = makeCanvas(18, 36);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const stretched = frame % 2 === 1;
  const riderY = stretched ? -1 : 2;
  const springTop = stretched ? 25 : 27;

  // Rider perched on pogo stick
  ctx.drawImage(rider, 1, riderY);

  // Cal Blue pole + Gold T-handlebar
  rect(ctx, 5, 16 + riderY, 8, 2, '#1f2833');
  rect(ctx, 6, 16 + riderY, 6, 1, CAL_GOLD);
  rect(ctx, 8, 17 + riderY, 2, 10, '#001c3a');
  rect(ctx, 8, 18 + riderY, 1, 8, CAL_BLUE);

  // Footrest pegs
  rect(ctx, 5, 25 + riderY, 8, 2, '#3b4654');
  rect(ctx, 6, 25 + riderY, 6, 1, CAL_GOLD);

  // Coiled spring & rubber bounce tip!
  rect(ctx, 8, springTop, 2, 34 - springTop, '#5e6b7a');
  for (let sy = springTop; sy < 33; sy += 2) {
    rect(ctx, 7, sy, 4, 1, sy % 4 === 0 ? CAL_GOLD : '#d8e2ed');
  }
  rect(ctx, 7, 33, 4, 3, '#1e242b');
  px(ctx, 8, 34, '#4e5966');

  return canvas;
}

// Campanile Delta Hang-Glider composite sprite (36×34 logical pixels)
function drawGliderFrame(rawApp, dir, frame) {
  const rider = drawCharacterFrame(rawApp, dir, 0, 'walk');
  const canvas = makeCanvas(36, 34);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const flutter = frame % 2 === 1 ? 1 : 0;
  const wingBlue = '#003262';
  const wingHi = '#2161a3';
  const wingOut = '#001a36';

  // Draw rider suspended aerodynamically beneath the wing
  ctx.drawImage(rider, 10, 4);

  // Trapeze control bar harness cables
  rect(ctx, 13, 12, 1, 8, '#7a8796');
  rect(ctx, 22, 12, 1, 8, '#7a8796');
  rect(ctx, 13, 19, 10, 2, '#343e4a');

  // Sweeping Cal Blue & Gold Delta Hang-Glider Wing Overhead!
  // Tapered triangular sail spanning x = 1..34, y = 2..14
  for (let row = 0; row < 11; row++) {
    const halfW = Math.min(17, 2 + Math.floor(row * 1.65));
    const y = 2 + row + (row > 7 ? flutter : 0);
    const x0 = 18 - halfW;
    const w = halfW * 2;
    rect(ctx, x0, y, w, 1, wingOut);
    if (w > 4) {
      rect(ctx, x0 + 1, y, w - 2, 1, row < 4 ? wingHi : wingBlue);
    }
    // Bold California Gold chevron stripes across wings!
    if (row >= 3 && row <= 8 && halfW >= 6) {
      rect(ctx, x0 + 3, y, 3, 1, CAL_GOLD);
      rect(ctx, x0 + w - 6, y, 3, 1, CAL_GOLD);
      if (row === 4 || row === 5) {
        px(ctx, x0 + 4, y, '#fff0a6');
        px(ctx, x0 + w - 5, y, '#fff0a6');
      }
    }
  }
  // Center nose cone & carbon keel spine
  rect(ctx, 17, 1, 2, 12, '#2a3340');
  px(ctx, 17, 2, CAL_GOLD);
  px(ctx, 18, 2, CAL_GOLD);

  return canvas;
}

// Spider-Bear Hero stance sprite (16×32 logical pixels) — preserves chosen face/hair + adds crimson/gold web-shooters & hero vest accent!
function drawSpiderFrame(rawApp, dir, frame) {
  const base = drawCharacterFrame(rawApp, dir, frame % 4, 'walk');
  const canvas = makeCanvas(16, 32);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  ctx.drawImage(base, 0, 0);
  const bob = frame === 1 || frame === 3 ? -1 : 0;
  const tY = 15 + bob;

  // Crimson & Gold Spider-Bear chest crest + web-shooter wrist gauntlets!
  if (dir === 'down') {
    rect(ctx, 6, tY + 2, 4, 4, '#b8252a');
    px(ctx, 7, tY + 3, CAL_GOLD);
    px(ctx, 8, tY + 4, CAL_GOLD);
    // Web-shooter wrist cuffs
    rect(ctx, 1, tY + 5, 3, 2, '#d63238');
    px(ctx, 2, tY + 6, '#eef8ff');
    rect(ctx, 12, tY + 5, 3, 2, '#d63238');
    px(ctx, 13, tY + 6, '#eef8ff');
  } else if (dir === 'up') {
    rect(ctx, 6, tY + 2, 4, 4, '#b8252a');
    px(ctx, 7, tY + 3, CAL_GOLD);
    px(ctx, 8, tY + 3, CAL_GOLD);
  } else if (dir === 'right') {
    rect(ctx, 8, tY + 6, 3, 2, '#d63238');
    px(ctx, 10, tY + 6, '#eef8ff');
    rect(ctx, 6, tY + 2, 3, 3, '#b8252a');
    px(ctx, 7, tY + 3, CAL_GOLD);
  } else {
    rect(ctx, 5, tY + 6, 3, 2, '#d63238');
    px(ctx, 5, tY + 6, '#eef8ff');
    rect(ctx, 7, tY + 2, 3, 3, '#b8252a');
    px(ctx, 8, tY + 3, CAL_GOLD);
  }

  return canvas;
}

export function getCharacterSpriteSheet(appearance) {
  const key = appearanceKey(appearance);
  if (spriteSheetCache.has(key)) return spriteSheetCache.get(key);

  const dirs = ['down', 'up', 'left', 'right'];
  const walk = {};
  const scooter = {};
  for (const d of dirs) {
    walk[d] = [0, 1, 2, 3].map((f) => drawCharacterFrame(appearance, d, f, 'walk'));
    scooter[d] = [0, 1].map((f) => drawScooterFrame(appearance, d, f));
  }
  const sit = {
    down: drawCharacterFrame(appearance, 'down', 0, 'sit'),
    left: drawCharacterFrame(appearance, 'left', 0, 'sit'),
    right: drawCharacterFrame(appearance, 'right', 0, 'sit'),
    up: drawCharacterFrame(appearance, 'up', 0, 'sit'),
  };
  const table = [
    drawCharacterFrame(appearance, 'down', 0, 'table'),
    drawCharacterFrame(appearance, 'down', 1, 'table'),
  ];

  const sheet = {
    walk,
    sit,
    table,
    scooter,
    bike: null,
    pogo: null,
    glider: null,
    spider: null,
    w: 16,
    h: 32,
  };

  sheet.ensureMobility = (mode) => {
    if (mode === 'bike' && !sheet.bike) {
      sheet.bike = {};
      for (const d of dirs) sheet.bike[d] = [0, 1].map((f) => drawBikeFrame(appearance, d, f));
    } else if (mode === 'pogo' && !sheet.pogo) {
      sheet.pogo = {};
      for (const d of dirs) sheet.pogo[d] = [0, 1].map((f) => drawPogoFrame(appearance, d, f));
    } else if (mode === 'glider' && !sheet.glider) {
      sheet.glider = {};
      for (const d of dirs) sheet.glider[d] = [0, 1].map((f) => drawGliderFrame(appearance, d, f));
    } else if (mode === 'spider' && !sheet.spider) {
      sheet.spider = {};
      for (const d of dirs) sheet.spider[d] = [0, 1, 2, 3].map((f) => drawSpiderFrame(appearance, d, f));
    }
  };

  spriteSheetCache.set(key, sheet);
  return sheet;
}

// ----------------------------------------------------------------------------
// Crisp Held Prop / Item Sprite Painter (in-world beside character's hand)
// ----------------------------------------------------------------------------

export function drawHeldProp(ctx, propId, x, y, dir = 'down', frame = 0, time = 0) {
  if (!propId || propId === 'none') return;
  const bob = Math.round(Math.sin(time * 5 + frame) * 0.6);
  const px0 = Math.round(x);
  const py0 = Math.round(y + bob);

  ctx.save();
  switch (propId) {
    case 'boba':
    case 'asha_matcha':
    case 'chicha_boba':
    case 'heytea_grape': {
      const liquid =
        propId === 'asha_matcha'
          ? '#7ab356'
          : propId === 'heytea_grape'
            ? '#9c5fb8'
            : '#d9b07c';
      const liquidHi =
        propId === 'asha_matcha'
          ? '#a6d67c'
          : propId === 'heytea_grape'
            ? '#c78ce0'
            : '#f0d2a8';
      // Wide boba straw
      rect(ctx, px0 + 2, py0 - 4, 1, 3, '#2d2420');
      // Dome lid
      rect(ctx, px0, py0 - 1, 5, 1, '#fffaf2');
      // Cup body
      rect(ctx, px0, py0, 5, 6, '#4a3528');
      rect(ctx, px0 + 1, py0 + 1, 3, 4, liquid);
      px(ctx, px0 + 1, py0 + 1, liquidHi);
      // Dark tapioca pearls at bottom!
      px(ctx, px0 + 1, py0 + 4, '#241814');
      px(ctx, px0 + 3, py0 + 4, '#241814');
      break;
    }
    case 'hotdog':
    case 'top_dog_frank': {
      // Golden toasted bun + plump sausage + mustard zig-zag
      rect(ctx, px0 - 1, py0 + 1, 7, 4, '#593319');
      rect(ctx, px0, py0 + 2, 5, 2, '#e8b668');
      rect(ctx, px0 - 1, py0 + 2, 7, 1, '#a83c2a'); // frankfurter sticking out
      px(ctx, px0 + 1, py0 + 2, '#ffd43b');
      px(ctx, px0 + 3, py0 + 2, '#ffd43b');
      break;
    }
    case 'coffee':
    case 'strada_latte': {
      rect(ctx, px0, py0, 5, 5, '#422c1e');
      rect(ctx, px0, py0 - 1, 5, 1, '#faf7f0');
      rect(ctx, px0 + 1, py0 + 1, 3, 3, '#ebe3d5');
      rect(ctx, px0 + 1, py0 + 2, 3, 1, '#9c663b'); // coffee sleeve
      // Rising steam wisp
      if (Math.floor(time * 3) % 2 === 0) {
        px(ctx, px0 + 2, py0 - 3, 'rgba(255,255,255,0.75)');
      } else {
        px(ctx, px0 + 3, py0 - 3, 'rgba(255,255,255,0.65)');
      }
      break;
    }
    case 'sliver_slice':
    case 'jupiter_pizza':
    case 'lavals_pizza':
    case 'cheese_board_slice': {
      // Triangular pizza slice with crust & green sauce / pepperoni
      rect(ctx, px0, py0, 6, 2, '#c9863c'); // crust
      rect(ctx, px0 + 1, py0 + 2, 4, 2, '#f5cc53'); // cheese
      rect(ctx, px0 + 2, py0 + 4, 2, 1, '#f5cc53');
      px(ctx, px0 + 2, py0 + 2, propId === 'sliver_slice' || propId === 'cheese_board_slice' ? '#4fa847' : '#c93a2b');
      px(ctx, px0 + 3, py0 + 3, '#c93a2b');
      break;
    }
    case 'mezzo_salad':
    case 'marugame_udon':
    case 'gypsys_pasta':
    case 'northside_burrito': {
      const fill =
        propId === 'mezzo_salad'
          ? '#64b54a'
          : propId === 'marugame_udon'
            ? '#f0dec0'
            : propId === 'gypsys_pasta'
              ? '#e3773d'
              : '#ebd8b2';
      rect(ctx, px0 - 1, py0 + 1, 7, 4, '#473024');
      rect(ctx, px0, py0 + 2, 5, 2, '#d4c8b4');
      rect(ctx, px0, py0 + 1, 5, 2, fill);
      px(ctx, px0 + 2, py0 + 1, '#fff3d6');
      break;
    }
    case 'berkeley_bowl_fruit': {
      // Ruby heirloom strawberries with leafy green top
      rect(ctx, px0 + 1, py0, 3, 1, '#4ca33e');
      rect(ctx, px0, py0 + 1, 5, 4, '#8c1c28');
      rect(ctx, px0 + 1, py0 + 1, 3, 3, '#e03647');
      px(ctx, px0 + 1, py0 + 2, '#ffcf87');
      px(ctx, px0 + 3, py0 + 3, '#ffcf87');
      break;
    }
    case 'flyer': {
      const wag = Math.round(Math.sin(time * 9) * 1);
      rect(ctx, px0, py0 - 2 + wag, 5, 6, '#362c22');
      rect(ctx, px0 + 1, py0 - 1 + wag, 3, 4, '#fff8dc');
      rect(ctx, px0 + 1, py0 + wag, 3, 1, CAL_GOLD);
      px(ctx, px0 + 2, py0 + 2 + wag, CAL_BLUE);
      break;
    }
    case 'clipboard': {
      rect(ctx, px0, py0 - 1, 5, 6, '#5c3c22');
      rect(ctx, px0 + 1, py0, 3, 4, '#f7f4ec');
      rect(ctx, px0 + 2, py0 - 1, 1, 1, '#b8c0c8');
      break;
    }
    case 'book':
    case 'cal_notebook': {
      rect(ctx, px0, py0, 5, 6, '#1f2e42');
      rect(ctx, px0 + 1, py0 + 1, 3, 4, CAL_BLUE);
      rect(ctx, px0 + 4, py0 + 1, 1, 4, '#f7efe0');
      px(ctx, px0 + 2, py0 + 2, CAL_GOLD);
      break;
    }
    case 'laptop': {
      rect(ctx, px0, py0, 6, 5, '#3b424d');
      rect(ctx, px0 + 1, py0 + 1, 4, 3, '#c8d2de');
      px(ctx, px0 + 2, py0 + 2, '#ffffff');
      break;
    }
    case 'pitch_tablet': {
      // Glowing Silicon Valley pitch-deck tablet with animated hockey-stick growth chart!
      const glowPulse = Math.floor(time * 4) % 2 === 0;
      rect(ctx, px0, py0 - 1, 6, 7, '#1c2430');
      rect(ctx, px0 + 1, py0, 4, 5, '#193a59');
      // Rising hockey-stick growth bar / curve
      px(ctx, px0 + 1, py0 + 3, '#4ae0a6');
      px(ctx, px0 + 2, py0 + 3, '#4ae0a6');
      px(ctx, px0 + 3, py0 + 2, '#4ae0a6');
      px(ctx, px0 + 4, py0 + 1, glowPulse ? '#ffe570' : '#7bffcc');
      px(ctx, px0 + 4, py0, glowPulse ? '#ffffff' : '#ffe570');
      break;
    }
    case 'guitar': {
      rect(ctx, px0 - 1, py0 + 1, 5, 5, '#663a1e');
      rect(ctx, px0, py0 + 2, 3, 3, '#cf8844');
      px(ctx, px0 + 1, py0 + 3, '#3b2214');
      rect(ctx, px0 + 3, py0 - 3, 2, 5, '#54321a');
      break;
    }
    case 'frisbee': {
      rect(ctx, px0 - 1, py0 + 1, 6, 3, '#9c321e');
      rect(ctx, px0, py0 + 1, 4, 2, '#ff6a3d');
      px(ctx, px0 + 1, py0 + 1, '#ffd485');
      break;
    }
    case 'pennant': {
      const wave = Math.floor(time * 6) % 2;
      rect(ctx, px0 + 1, py0 - 6, 1, 11, '#5e4226');
      rect(ctx, px0 + 2, py0 - 6 + wave, 5, 3, CAL_BLUE);
      rect(ctx, px0 + 3, py0 - 5 + wave, 2, 1, CAL_GOLD);
      px(ctx, px0 + 7, py0 - 5 + wave, CAL_BLUE);
      break;
    }
    case 'pompom': {
      const bounce = Math.floor(time * 8) % 2;
      rect(ctx, px0 - 1, py0 - 1 - bounce, 6, 5, '#9e6b08');
      rect(ctx, px0, py0 - bounce, 4, 3, CAL_GOLD);
      px(ctx, px0, py0 - 1 - bounce, '#ffe57f');
      px(ctx, px0 + 3, py0 + 2 - bounce, CAL_BLUE);
      break;
    }
    case 'foamfinger': {
      const bounce = Math.floor(time * 7) % 2;
      rect(ctx, px0, py0 - 5 - bounce, 4, 7, '#8c5d08');
      rect(ctx, px0 + 1, py0 - 4 - bounce, 2, 5, CAL_GOLD);
      px(ctx, px0 + 1, py0 - 5 - bounce, CAL_GOLD); // pointing finger
      px(ctx, px0 + 1, py0 - 2 - bounce, CAL_BLUE);
      break;
    }
    default: {
      // Smart visual fallback for all 37 new Berkeley restaurants & specialty items!
      const id = String(propId).toLowerCase();
      if (id.includes('boba') || id.includes('tea') || id.includes('matcha') || id.includes('yifang') || id.includes('teaspoon')) {
        rect(ctx, px0 + 2, py0 - 4, 1, 3, '#2d2420');
        rect(ctx, px0, py0 - 1, 5, 1, '#fffaf2');
        rect(ctx, px0, py0, 5, 6, '#4a3528');
        rect(ctx, px0 + 1, py0 + 1, 3, 4, id.includes('thai') ? '#e38436' : '#c99b68');
        px(ctx, px0 + 1, py0 + 4, '#241814');
        px(ctx, px0 + 3, py0 + 4, '#241814');
      } else if (id.includes('coffee') || id.includes('latte') || id.includes('espresso') || id.includes('1951') || id.includes('float')) {
        rect(ctx, px0, py0, 5, 5, '#422c1e');
        rect(ctx, px0, py0 - 1, 5, 1, '#faf7f0');
        rect(ctx, px0 + 1, py0 + 1, 3, 3, '#ebe3d5');
        rect(ctx, px0 + 1, py0 + 2, 3, 1, '#8c5730');
      } else if (id.includes('pizza') || id.includes('slice') || id.includes('blondie') || id.includes('artichoke')) {
        rect(ctx, px0, py0, 6, 2, '#c9863c');
        rect(ctx, px0 + 1, py0 + 2, 4, 2, '#f5cc53');
        rect(ctx, px0 + 2, py0 + 4, 2, 1, '#f5cc53');
        px(ctx, px0 + 2, py0 + 2, '#c93a2b');
      } else if (id.includes('ramen') || id.includes('udon') || id.includes('noodle') || id.includes('thai') || id.includes('curry') || id.includes('pasta')) {
        rect(ctx, px0 - 1, py0 + 1, 7, 4, '#3b241c');
        rect(ctx, px0, py0 + 2, 5, 2, '#a8362a');
        rect(ctx, px0, py0 + 1, 5, 2, '#f0d8a8');
        px(ctx, px0 + 2, py0 + 1, '#ffffff');
      } else if (id.includes('pretzel') || id.includes('freehouse')) {
        rect(ctx, px0, py0, 6, 5, '#5e3418');
        rect(ctx, px0 + 1, py0 + 1, 4, 3, '#c47b35');
        px(ctx, px0 + 2, py0 + 2, '#5e3418');
        px(ctx, px0 + 1, py0 + 1, '#fff8e6'); // flaky salt!
        px(ctx, px0 + 4, py0 + 2, '#fff8e6');
      } else if (id.includes('cheesesteak') || id.includes('gyro') || id.includes('sub') || id.includes('sandwich') || id.includes('burrito')) {
        rect(ctx, px0 - 1, py0 + 1, 7, 4, '#593319');
        rect(ctx, px0, py0 + 2, 5, 2, '#e8c47c');
        rect(ctx, px0 + 1, py0 + 2, 3, 1, '#8c4428');
      } else {
        // Cozy kraft takeout bag / snack
        rect(ctx, px0, py0, 5, 5, '#5c3c22');
        rect(ctx, px0 + 1, py0 + 1, 3, 3, '#d6a86e');
        px(ctx, px0 + 2, py0 + 2, CAL_GOLD);
      }
      break;
    }
  }
  ctx.restore();
}

export function drawCharacterSprite(ctx, appearance, opts = {}) {
  const {
    x = 0,
    y = 0,
    dir = 'down',
    frame = 0,
    pose = 'walk',
    heldItem = null,
    ridingBike = false,
    mobility = null,
    scale = 1,
    time = 0,
    bobOffset = 0,
  } = opts;

  const sheet = getCharacterSpriteSheet(appearance);
  const activeMode = mobility || (ridingBike ? 'scooter' : 'walk');
  let img;
  let drawW = 16;
  let drawH = 32;

  if (activeMode === 'scooter') {
    const fIdx = Math.abs(Math.floor(frame)) % 2;
    img = sheet.scooter[dir]?.[fIdx] || sheet.scooter.down[0];
    drawW = 24;
  } else if (activeMode === 'bike') {
    sheet.ensureMobility('bike');
    const fIdx = Math.abs(Math.floor(frame)) % 2;
    img = sheet.bike[dir]?.[fIdx] || sheet.bike.down[0];
    drawW = 26;
  } else if (activeMode === 'pogo') {
    sheet.ensureMobility('pogo');
    const fIdx = Math.abs(Math.floor(frame)) % 2;
    img = sheet.pogo[dir]?.[fIdx] || sheet.pogo.down[0];
    drawW = 18;
    drawH = 36;
  } else if (activeMode === 'glider') {
    sheet.ensureMobility('glider');
    const fIdx = Math.abs(Math.floor(frame)) % 2;
    img = sheet.glider[dir]?.[fIdx] || sheet.glider.down[0];
    drawW = 36;
    drawH = 34;
  } else if (activeMode === 'spider') {
    sheet.ensureMobility('spider');
    const fIdx = Math.abs(Math.floor(frame)) % 4;
    img = sheet.spider[dir]?.[fIdx] || sheet.spider.down[0];
    drawW = 16;
    drawH = 32;
  } else if (pose === 'sit') {
    img = sheet.sit[dir] || sheet.sit.down;
  } else if (pose === 'table') {
    img = sheet.table[Math.abs(Math.floor(frame)) % 2];
  } else {
    const fIdx = Math.abs(Math.floor(frame)) % 4;
    img = sheet.walk[dir]?.[fIdx] || sheet.walk.down[0];
  }

  const dx = Math.round(x - (drawW * scale) / 2);
  const dy = Math.round(y - drawH * scale + bobOffset);
  const busyHands = activeMode === 'scooter' || activeMode === 'bike' || activeMode === 'pogo' || activeMode === 'glider';

  // Draw prop behind character if facing UP
  const activeProp = heldItem || (appearance && appearance.prop !== 'none' ? appearance.prop : null);
  if (activeProp && !busyHands && dir === 'up') {
    drawHeldProp(ctx, activeProp, x + 5, y - 14, dir, frame, time);
  }

  ctx.imageSmoothingEnabled = false;
  if (scale !== 1) {
    ctx.drawImage(img, dx, dy, Math.round(drawW * scale), Math.round(drawH * scale));
  } else {
    ctx.drawImage(img, dx, dy);
  }

  // Draw held item beside hand in front/side views
  if (activeProp && !busyHands && dir !== 'up') {
    const handX =
      dir === 'left'
        ? x - 9
        : dir === 'right'
          ? x + 4
          : pose === 'table' && frame % 2 === 1
            ? x + 6
            : x + 5;
    const handY =
      pose === 'sit'
        ? y - 10
        : pose === 'table' && frame % 2 === 1
          ? y - 20
          : y - 13;
    drawHeldProp(ctx, activeProp, handX, handY, dir, frame, time);
  }
}

// ----------------------------------------------------------------------------
// Online Multiplayer Peer Renderer (for onlineArena.js Tag & Capture the Flag!)
// Draws Stardew peers with Blue/Gold team jerseys, IT! rings/crowns, carried
// flags, mobility toys, altitude shadows, and crisp pixel nameplates!
// ----------------------------------------------------------------------------

export function drawRemotePlayer(ctx, x, y, appearance, dir = 'down', frame = 0, opts = {}) {
  const {
    name = 'Bear',
    team = null, // 'blue' | 'gold' | null
    isIt = false,
    carryingFlag = null, // 'blue' | 'gold' | null
    mobility = 'walk',
    altitude = 0,
    time = 0,
    bobOffset = 0,
  } = opts;

  ctx.save();

  // Apply team jersey tint cleanly without mutating caller appearance
  let drawApp = appearance || PLAYER_PRESETS[0].appearance;
  if (team === 'blue' || team === 'gold') {
    drawApp = {
      ...drawApp,
      outfitType: 'jersey',
      topColor: team === 'blue' ? 0x003262 : 0xfdb515,
      bottomColor: team === 'blue' ? 0x1d2638 : 0x003262,
    };
  }

  // Team or IT! ground ring at street level
  if (isIt) {
    const pulse = 1 + Math.sin(time * 9) * 0.16;
    ctx.strokeStyle = '#ff4444';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y - 1), 10 * pulse, 4.6 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (team === 'blue' || team === 'gold') {
    ctx.strokeStyle = team === 'blue' ? 'rgba(46, 138, 230, 0.78)' : 'rgba(253, 181, 21, 0.85)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y - 1), 8.5, 3.8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Contact shadow scaled gently by altitude
  const shadowScale = Math.max(0.45, 1 - altitude / 64);
  ctx.fillStyle = `rgba(28, 18, 14, ${0.28 * shadowScale})`;
  ctx.beginPath();
  ctx.ellipse(
    Math.round(x),
    Math.round(y - 1),
    (mobility === 'glider' ? 11 : 6) * shadowScale,
    2.8 * shadowScale,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Draw character sprite at elevated y - altitude
  const drawY = y - altitude;
  drawCharacterSprite(ctx, drawApp, {
    x,
    y: drawY,
    dir,
    frame,
    mobility,
    time,
    bobOffset,
  });

  // Carried Capture-the-Flag pixel banner waving beside runner!
  if (carryingFlag === 'blue' || carryingFlag === 'gold') {
    const wave = Math.floor(time * 8) % 2;
    const fx = Math.round(x + 7);
    const fy = Math.round(drawY - 29);
    const flagMain = carryingFlag === 'blue' ? '#1b64c9' : CAL_GOLD;
    const flagTrim = carryingFlag === 'blue' ? CAL_GOLD : CAL_BLUE;
    rect(ctx, fx, fy, 1, 16, '#5c3c22');
    rect(ctx, fx + 1, fy + wave, 8, 5, '#2b1b12');
    rect(ctx, fx + 1, fy + 1 + wave, 7, 3, flagMain);
    rect(ctx, fx + 3, fy + 2 + wave, 2, 1, flagTrim);
  }

  // Pulsing IT! badge or crisp Stardew nameplate pill
  const labelY = Math.round(drawY - (mobility === 'pogo' ? 40 : 37));
  if (isIt) {
    const itBob = Math.round(Math.sin(time * 9) * 1.5);
    ctx.font = 'bold 5.5px monospace';
    const bw = 20;
    const bx = Math.round(x - bw / 2);
    const by = labelY - 12 + itBob;
    ctx.fillStyle = '#4a1212';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 10);
    ctx.fillStyle = '#ff3b3b';
    ctx.fillRect(bx, by, bw, 8);
    ctx.fillStyle = '#fff9d6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('IT!', Math.round(x), by + 4.5);
  }

  if (name) {
    const cleanName = String(name).slice(0, 14);
    ctx.font = 'bold 5px monospace';
    const tw = Math.ceil(ctx.measureText(cleanName).width) + 6;
    const bx = Math.round(x - tw / 2);
    const by = labelY - 3;
    const borderCol =
      team === 'blue' ? '#104a8c' : team === 'gold' ? '#a66d08' : '#4a2511';
    ctx.fillStyle = borderCol;
    ctx.fillRect(bx - 1, by - 1, tw + 2, 10);
    ctx.fillStyle = 'rgba(255, 248, 230, 0.94)';
    ctx.fillRect(bx, by, tw, 8);
    ctx.fillStyle = '#2d170b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cleanName, Math.round(x), by + 4.5);
  }

  ctx.restore();
}

// ----------------------------------------------------------------------------
// 48×48 High-Charm Stardew Valley Pixel Portraits (Students + Oski the Bear)
// ----------------------------------------------------------------------------

function drawOskiPortraitBuffer(mood = 'happy') {
  const c = makeCanvas(48, 48);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Sunny Cal Blue-to-warm-gold dithered Stardew portrait backdrop
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const t = y / 47;
      let col = t < 0.45 ? '#6baed6' : t < 0.78 ? '#9ecae1' : '#f2dfba';
      if ((x + y) % 2 === 0 && Math.abs(t - 0.45) < 0.08) col = '#9ecae1';
      if ((x + y) % 2 === 0 && Math.abs(t - 0.78) < 0.08) col = '#f2dfba';
      px(ctx, x, y, col);
    }
  }
  // Subtle golden sparkle stars in background
  const drawStar = (sx, sy) => {
    px(ctx, sx, sy, '#fff8cc');
    px(ctx, sx - 1, sy, CAL_GOLD);
    px(ctx, sx + 1, sy, CAL_GOLD);
    px(ctx, sx, sy - 1, CAL_GOLD);
    px(ctx, sx, sy + 1, CAL_GOLD);
  };
  drawStar(7, 9);
  drawStar(40, 12);
  px(ctx, 11, 18, '#fff7c4');
  px(ctx, 37, 22, '#fff7c4');

  const fur = makeRamp(0xb37b47);
  const innerEar = makeRamp(0xdcb88e);
  const snout = makeRamp(0xedd0aa);
  const card = makeRamp(0xfdb515);
  const navy = makeRamp(0x003262);

  // Iconic Gold Cal Cardigan shoulders (y = 33..47)
  rect(ctx, 7, 34, 34, 14, card.out);
  rect(ctx, 8, 35, 32, 13, card.base);
  rect(ctx, 10, 35, 28, 3, card.hi);
  // Navy shawl collar + button placket
  rect(ctx, 15, 33, 18, 5, navy.out);
  rect(ctx, 16, 34, 16, 4, navy.base);
  rect(ctx, 22, 37, 4, 11, navy.base);
  rect(ctx, 23, 39, 2, 2, fur.base);
  rect(ctx, 23, 43, 2, 2, fur.base);
  // Crisp Navy 'C' patch on chest!
  rect(ctx, 11, 39, 5, 6, navy.base);
  rect(ctx, 13, 41, 3, 2, card.base);

  // Round fuzzy bear ears
  for (const ex of [9, 31]) {
    rect(ctx, ex, 6, 8, 8, fur.out);
    rect(ctx, ex + 1, 7, 6, 6, fur.base);
    rect(ctx, ex + 2, 7, 4, 2, fur.hi);
    rect(ctx, ex + 2, 9, 4, 3, innerEar.base);
  }

  // Big lovable fuzzy bear head
  rect(ctx, 10, 10, 28, 24, fur.out);
  rect(ctx, 9, 13, 30, 18, fur.out);
  rect(ctx, 11, 11, 26, 22, fur.base);
  rect(ctx, 10, 14, 28, 16, fur.base);
  // Warm crown fur highlight & soft cheek tufts
  rect(ctx, 14, 12, 18, 4, fur.hi);
  rect(ctx, 16, 11, 12, 2, fur.hi2);
  rect(ctx, 10, 25, 28, 5, fur.sh);

  // Cream bear muzzle
  rect(ctx, 16, 21, 16, 11, snout.out);
  rect(ctx, 17, 22, 14, 9, snout.base);
  rect(ctx, 18, 22, 12, 3, snout.hi);

  // Shiny dark nose
  rect(ctx, 21, 22, 6, 4, '#1b1514');
  rect(ctx, 22, 23, 2, 1, '#7a6c68');

  // Joyful Oski smile
  rect(ctx, 23, 26, 2, 2, '#3d2417');
  rect(ctx, 20, 28, 8, 1, '#3d2417');
  px(ctx, 19, 27, '#3d2417');
  px(ctx, 28, 27, '#3d2417');
  if (mood === 'excited' || mood === 'happy') {
    rect(ctx, 21, 29, 6, 2, '#d96b6b');
  }

  // Rosy cheeks
  rect(ctx, 12, 23, 3, 2, '#e08972');
  rect(ctx, 33, 23, 3, 2, '#e08972');

  // Expressive sparkling bear eyes
  for (const ix of [16, 28]) {
    rect(ctx, ix, 17, 4, 4, '#1c1514');
    px(ctx, ix + 1, 18, '#ffffff');
    px(ctx, ix + 2, 19, '#d6b892');
  }

  // Subtle warm inner border frame
  ctx.strokeStyle = 'rgba(74, 37, 17, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 46, 46);

  return c;
}

function drawStudentPortraitBuffer(rawApp, mood = 'happy') {
  const app = normalizeAppearance(rawApp);
  if (app.isOski) return drawOskiPortraitBuffer(mood);

  const c = makeCanvas(48, 48);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const skin = makeRamp(app.skinTone);
  const hair = makeRamp(app.hairColor);
  const top = makeRamp(app.topColor);
  const blush = rgbToCss(mixRgb(skin.rgb, [238, 118, 112], 0.42));
  const lipCol = rgbToCss(mixRgb(skin.rgb, [175, 76, 72], 0.55));
  const irisCol = rgbToCss(mixRgb(hair.rgb, [64, 44, 34], 0.55));
  const cream = '#f7f0e2';
  const gold = CAL_GOLD;
  const calBlue = CAL_BLUE;

  // Warm sunlit Stardew cream-sky dithered backdrop
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      let col = y < 18 ? '#d5e6ed' : y < 34 ? '#e8ebd8' : '#f2dfc0';
      if (app.isChadwick && mood === 'smug') {
        col = y < 18 ? '#c7dced' : y < 34 ? '#dde6ee' : '#f2e0c4';
      } else if (app.isChadwick && mood === 'shocked') {
        col = y < 18 ? '#d6d4ea' : y < 34 ? '#ebd9d4' : '#f4e0c6';
      }
      if ((x + y) % 2 === 0 && Math.abs(y - 18) <= 2) col = '#e8ebd8';
      if ((x + y) % 2 === 0 && Math.abs(y - 34) <= 2) col = '#f2dfc0';
      px(ctx, x, y, col);
    }
  }
  if (app.isChadwick && mood === 'smug') {
    // Cocky Sand Hill sparkle glint in upper right!
    px(ctx, 40, 8, '#ffffff');
    px(ctx, 39, 8, CAL_GOLD);
    px(ctx, 41, 8, CAL_GOLD);
    px(ctx, 40, 7, CAL_GOLD);
    px(ctx, 40, 9, CAL_GOLD);
  }

  const style = app.accessory === 'cal_cap' ? 'cap' : app.hairStyle;

  // --- 1. BACK HAIR MASS ---
  if (style === 'long') {
    rect(ctx, 8, 10, 32, 34, hair.out);
    rect(ctx, 10, 12, 28, 32, hair.sh);
    rect(ctx, 11, 14, 26, 26, hair.base);
  } else if (style === 'wavy') {
    rect(ctx, 8, 10, 32, 28, hair.out);
    rect(ctx, 10, 12, 28, 25, hair.base);
    rect(ctx, 9, 24, 30, 10, hair.sh);
  } else if (style === 'bob') {
    rect(ctx, 9, 10, 30, 23, hair.out);
    rect(ctx, 11, 12, 26, 20, hair.base);
  } else if (style === 'afro') {
    rect(ctx, 6, 3, 36, 23, hair.out);
    rect(ctx, 4, 8, 40, 17, hair.out);
    rect(ctx, 7, 5, 34, 20, hair.base);
    rect(ctx, 5, 9, 38, 14, hair.base);
    rect(ctx, 10, 6, 24, 5, hair.hi);
    px(ctx, 14, 12, hair.hi);
    px(ctx, 32, 11, hair.hi);
    px(ctx, 9, 16, hair.sh);
    px(ctx, 36, 16, hair.sh);
  } else if (style === 'ponytail') {
    rect(ctx, 31, 10, 10, 22, hair.out);
    rect(ctx, 32, 11, 8, 19, hair.base);
    rect(ctx, 33, 12, 4, 6, hair.hi);
    rect(ctx, 31, 13, 3, 3, gold);
  } else if (style === 'bun') {
    rect(ctx, 17, 1, 14, 9, hair.out);
    rect(ctx, 18, 2, 12, 7, hair.base);
    rect(ctx, 20, 3, 7, 3, hair.hi);
    rect(ctx, 18, 8, 12, 2, gold);
  }

  // --- 2. SHOULDERS & OUTFIT COLLAR (y = 35..47) ---
  rect(ctx, 8, 36, 32, 12, top.out);
  rect(ctx, 9, 37, 30, 11, top.base);
  rect(ctx, 11, 37, 26, 3, top.hi);
  rect(ctx, 9, 44, 30, 4, top.sh);

  if (app.outfitType === 'hoodie') {
    rect(ctx, 15, 35, 18, 5, top.sh);
    rect(ctx, 18, 39, 2, 7, cream);
    rect(ctx, 28, 39, 2, 7, cream);
  } else if (app.outfitType === 'varsity_jacket') {
    rect(ctx, 9, 38, 6, 10, cream);
    rect(ctx, 33, 38, 6, 10, cream);
    rect(ctx, 23, 37, 2, 11, top.sh);
    rect(ctx, 16, 40, 4, 5, gold);
    rect(ctx, 18, 41, 2, 3, top.base);
  } else if (app.outfitType === 'blazer' || app.outfitType === 'jacket' || app.outfitType === 'cardigan') {
    rect(ctx, 19, 36, 10, 12, cream);
    rect(ctx, 20, 38, 8, 10, '#ebe3d5');
    // Crisp lapels
    rect(ctx, 16, 37, 3, 8, top.hi);
    rect(ctx, 29, 37, 3, 8, top.hi);
  } else if (app.outfitType === 'sweater') {
    rect(ctx, 18, 36, 12, 3, cream);
  } else if (app.outfitType === 'lab_coat') {
    rect(ctx, 19, 36, 10, 12, '#3a628a');
    rect(ctx, 15, 37, 4, 11, '#ffffff');
    rect(ctx, 29, 37, 4, 11, '#ffffff');
  } else if (app.outfitType === 'patagonia_vest') {
    // Pale-blue button-down Oxford sleeves + dark navy fleece Patagonia zip vest!
    rect(ctx, 8, 37, 6, 11, '#5d7c9c');
    rect(ctx, 9, 38, 5, 10, '#cde2f5');
    rect(ctx, 10, 38, 3, 3, '#e5f2fc');
    rect(ctx, 34, 37, 6, 11, '#5d7c9c');
    rect(ctx, 34, 38, 5, 10, '#cde2f5');
    rect(ctx, 35, 38, 3, 3, '#e5f2fc');
    // Standing fleece vest collar + crisp pale-blue Oxford shirt collar
    rect(ctx, 14, 34, 20, 4, top.out);
    rect(ctx, 15, 35, 18, 3, top.base);
    rect(ctx, 18, 35, 12, 4, '#cde2f5');
    rect(ctx, 20, 36, 8, 3, '#e5f2fc');
    // Silver center zipper placket
    rect(ctx, 23, 38, 2, 10, top.sh);
    px(ctx, 23, 39, '#b6c6d9');
    px(ctx, 23, 42, '#b6c6d9');
    px(ctx, 23, 45, '#b6c6d9');
    // Unmistakable tiny mountain-sunset Patagonia chest patch!
    rect(ctx, 27, 41, 5, 3, '#263859');
    rect(ctx, 28, 41, 3, 1, '#f58b2a');
    px(ctx, 28, 42, '#7c4ba8');
    px(ctx, 29, 42, '#4cb5e6');
    px(ctx, 30, 42, '#f58b2a');
  } else if (app.outfitType === 'grad_gown') {
    rect(ctx, 16, 36, 4, 12, gold);
    rect(ctx, 28, 36, 4, 12, gold);
  }

  // Neck
  rect(ctx, 19, 31, 10, 7, skin.out);
  rect(ctx, 20, 31, 8, 6, skin.base);
  rect(ctx, 20, 31, 8, 3, skin.sh); // chin shadow on neck

  // Collar / Chest accessories
  if (app.accessory === 'lanyard') {
    rect(ctx, 18, 36, 2, 6, gold);
    rect(ctx, 28, 36, 2, 6, gold);
    rect(ctx, 20, 41, 8, 2, gold);
    rect(ctx, 21, 43, 6, 5, '#ffffff');
    rect(ctx, 22, 44, 4, 2, calBlue);
  } else if (app.accessory === 'scarf') {
    const sc = top.rgb[0] > 160 ? '#1c4d85' : '#cf543c';
    const scHi = top.rgb[0] > 160 ? '#3978bd' : '#ed7b61';
    rect(ctx, 15, 34, 18, 6, '#3a1f18');
    rect(ctx, 16, 35, 16, 4, sc);
    rect(ctx, 18, 35, 12, 2, scHi);
    rect(ctx, 26, 39, 5, 8, sc);
    rect(ctx, 27, 40, 2, 6, scHi);
  } else if (app.accessory === 'backpack') {
    rect(ctx, 12, 37, 3, 11, '#664834');
    rect(ctx, 33, 37, 3, 11, '#664834');
  }

  // --- 3. FACE & EARS ---
  // Ears
  rect(ctx, 11, 21, 3, 6, skin.out);
  rect(ctx, 12, 22, 2, 4, skin.base);
  rect(ctx, 34, 21, 3, 6, skin.out);
  rect(ctx, 34, 22, 2, 4, skin.base);

  // Sculpted Stardew face oval
  rect(ctx, 13, 11, 22, 21, skin.out);
  rect(ctx, 15, 10, 18, 23, skin.out);
  rect(ctx, 14, 12, 20, 19, skin.base);
  rect(ctx, 16, 11, 16, 21, skin.base);
  // Warm cheek & forehead lighting + soft jawline shadow
  rect(ctx, 16, 13, 14, 4, skin.hi);
  rect(ctx, 16, 30, 16, 2, skin.sh);
  rect(ctx, 14, 26, 2, 4, skin.sh);
  rect(ctx, 32, 26, 2, 4, skin.sh);

  // Rosy Stardew cheeks
  rect(ctx, 15, 24, 3, 2, blush);
  rect(ctx, 30, 24, 3, 2, blush);

  // Cute subtle nose
  px(ctx, 23, 24, skin.sh);
  px(ctx, 24, 24, skin.sh);
  px(ctx, 23, 23, skin.hi);

  // --- 4. EXPRESSIVE STARDEW EYES & BROWS ---
  const browColor = hair.out;
  if (mood === 'tired') {
    // Cozy sleepy study eyes
    rect(ctx, 17, 20, 4, 2, '#211715');
    rect(ctx, 27, 20, 4, 2, '#211715');
    rect(ctx, 17, 18, 4, 1, browColor);
    rect(ctx, 27, 18, 4, 1, browColor);
  } else if (mood === 'shocked') {
    // Wide startled eyes + sky-high arched eyebrows + Stardew sweatdrop!
    for (const ex of [17, 27]) {
      rect(ctx, ex, 18, 4, 5, '#ffffff');
      rect(ctx, ex + 1, 19, 2, 3, irisCol);
      rect(ctx, ex + 1, 20, 2, 1, '#1d1413');
      px(ctx, ex + 1, 19, '#ffffff');
      rect(ctx, ex, 14, 4, 1, browColor);
      px(ctx, ex + 1, 13, browColor);
      px(ctx, ex + 2, 13, browColor);
    }
    // Crisp cyan Stardew sweatdrop on right temple
    rect(ctx, 35, 13, 3, 5, '#2b5f8c');
    rect(ctx, 36, 14, 1, 3, '#7cd4ff');
    px(ctx, 36, 14, '#ffffff');
  } else {
    // Rich 4×5 pixel eyes with white sclera, colored iris, dark pupil & twin specular highlights!
    for (const ex of [17, 27]) {
      rect(ctx, ex, 19, 4, 4, '#ffffff');
      rect(ctx, ex + 1, 19, 3, 4, irisCol);
      rect(ctx, ex + 1, 20, 2, 2, '#1d1413');
      // Upper lash line
      rect(ctx, ex - 1, 18, 5, 1, '#291c18');
      // Sparkling twin catchlights!
      px(ctx, ex + 1, 19, '#ffffff');
      px(ctx, ex + 3, 22, '#f5e8d8');
      // Expressive eyebrow (asymmetric cocked brow for 'smug'!)
      const browY =
        mood === 'smug'
          ? ex === 17
            ? 15
            : 16
          : mood === 'excited' || mood === 'surprised'
            ? 15
            : 16;
      rect(ctx, ex, browY, 4, 1, browColor);
      if (mood === 'smug' && ex === 17) px(ctx, ex + 3, 14, browColor);
    }
  }

  // --- 5. MOUTH BY MOOD ---
  if (mood === 'excited' || mood === 'cheer' || (app.isChadwick && mood === 'happy')) {
    rect(ctx, 21, 27, 6, 3, '#6e2824');
    rect(ctx, 22, 27, 4, 1, '#ffffff');
    rect(ctx, 22, 29, 4, 1, '#e87872');
  } else if (mood === 'smug') {
    // Confident Sand Hill Road asymmetric smirk + gleaming tooth pixel!
    rect(ctx, 21, 28, 6, 1, lipCol);
    px(ctx, 27, 27, lipCol);
    px(ctx, 28, 26, lipCol);
    px(ctx, 26, 28, '#ffffff');
  } else if (mood === 'surprised' || mood === 'shocked') {
    rect(ctx, 22, 26, 4, 4, '#6e2824');
    rect(ctx, 23, 28, 2, 2, '#d9726c');
    rect(ctx, 23, 26, 2, 1, '#ffffff');
  } else if (mood === 'neutral') {
    rect(ctx, 21, 28, 6, 1, lipCol);
  } else {
    // Warm happy Stardew smile!
    rect(ctx, 21, 28, 6, 1, lipCol);
    px(ctx, 20, 27, lipCol);
    px(ctx, 27, 27, lipCol);
    rect(ctx, 22, 29, 4, 1, skin.sh);
  }

  // --- 6. FRONT HAIR, BANGS, BRAIDS & HATS ---
  if (style === 'beanie') {
    const bCol = makeRamp(app.topColor === 0x003262 ? 0xd46a38 : app.topColor);
    rect(ctx, 10, 4, 28, 12, bCol.out);
    rect(ctx, 11, 5, 26, 10, bCol.base);
    rect(ctx, 14, 6, 18, 4, bCol.hi);
    // Ribbed cuff
    rect(ctx, 10, 12, 28, 4, bCol.sh);
    for (let rx = 12; rx < 37; rx += 3) rect(ctx, rx, 12, 1, 4, bCol.hi);
    // Hair tufts below cuff
    rect(ctx, 13, 16, 4, 4, hair.base);
    rect(ctx, 31, 16, 4, 4, hair.base);
  } else if (style === 'cap') {
    rect(ctx, 10, 5, 28, 10, '#001a38');
    rect(ctx, 11, 6, 26, 8, calBlue);
    rect(ctx, 14, 6, 14, 3, '#1d5694');
    // Gold C emblem on cap front
    rect(ctx, 22, 8, 4, 4, gold);
    rect(ctx, 24, 9, 2, 2, calBlue);
    // Curved brim
    rect(ctx, 8, 13, 32, 3, '#001a38');
    rect(ctx, 10, 14, 28, 2, '#1d5694');
    // Side hair tufts
    rect(ctx, 12, 16, 3, 5, hair.base);
    rect(ctx, 33, 16, 3, 5, hair.base);
  } else if (style === 'slick_back') {
    // Slicked-back executive hair with high dramatic wave & shine!
    rect(ctx, 11, 4, 26, 9, hair.out);
    rect(ctx, 12, 5, 24, 8, hair.base);
    rect(ctx, 14, 6, 18, 3, hair.hi);
    rect(ctx, 17, 6, 10, 1, hair.hi2);
    // Clean tapered temples
    rect(ctx, 12, 12, 3, 7, hair.sh);
    rect(ctx, 33, 12, 3, 7, hair.sh);
    // Swept hairline peak
    rect(ctx, 15, 11, 6, 2, hair.base);
    rect(ctx, 24, 11, 8, 2, hair.base);
  } else if (style === 'buzz') {
    rect(ctx, 13, 9, 22, 6, hair.out);
    rect(ctx, 14, 10, 20, 5, hair.base);
    rect(ctx, 16, 10, 14, 2, hair.hi);
  } else if (style !== 'afro') {
    // Rich Stardew crown + swept bangs + highlight crescent
    rect(ctx, 11, 6, 26, 9, hair.out);
    rect(ctx, 12, 7, 24, 8, hair.base);
    rect(ctx, 15, 8, 16, 3, hair.hi);
    rect(ctx, 17, 9, 8, 1, hair.hi2);
    // Side framing bangs
    rect(ctx, 12, 12, 4, 9, hair.base);
    rect(ctx, 32, 12, 4, 9, hair.base);
    // Organic bangs across forehead
    rect(ctx, 14, 13, 6, 3, hair.base);
    rect(ctx, 22, 13, 7, 2, hair.base);
    rect(ctx, 30, 13, 4, 3, hair.base);
    px(ctx, 17, 16, hair.sh);
    px(ctx, 26, 15, hair.sh);

    if (style === 'braids') {
      // Twin front braids draping over shoulders!
      for (const bx of [10, 34]) {
        rect(ctx, bx, 18, 4, 24, hair.out);
        for (let y = 19; y < 40; y += 3) {
          rect(ctx, bx + 1, y, 2, 2, hair.base);
          px(ctx, bx + 1, y, hair.hi);
        }
        rect(ctx, bx + 1, 39, 2, 2, gold);
      }
    }
  } else {
    // Afro hairline contour
    rect(ctx, 14, 10, 20, 4, hair.base);
    rect(ctx, 13, 12, 3, 4, hair.base);
    rect(ctx, 32, 12, 3, 4, hair.base);
  }

  // --- 7. PORTRAIT EYEWEAR & HEADPHONES ---
  if (app.accessory === 'glasses') {
    rect(ctx, 15, 18, 7, 6, '#2a2f38');
    rect(ctx, 16, 19, 5, 4, 'rgba(205, 238, 255, 0.25)');
    rect(ctx, 26, 18, 7, 6, '#2a2f38');
    rect(ctx, 27, 19, 5, 4, 'rgba(205, 238, 255, 0.25)');
    rect(ctx, 22, 20, 4, 1, '#2a2f38');
    // Re-draw pupils crisply behind lenses
    for (const ex of [17, 27]) {
      rect(ctx, ex + 1, 20, 2, 2, '#1d1413');
      px(ctx, ex + 1, 19, '#ffffff');
    }
  } else if (app.accessory === 'sunglasses') {
    if (app.isChadwick && mood === 'happy') {
      // Act III friendly Chadwick: shades pushed casually UP on his hair!
      rect(ctx, 14, 7, 8, 4, '#151820');
      rect(ctx, 26, 7, 8, 4, '#151820');
      rect(ctx, 22, 8, 4, 1, '#151820');
      rect(ctx, 16, 8, 2, 1, '#79a8d6');
      rect(ctx, 28, 8, 2, 1, '#79a8d6');
    } else if (mood === 'shocked') {
      // Act II rattled Chadwick: shades slipped down his nose revealing shocked eyes above!
      rect(ctx, 15, 21, 8, 4, '#151820');
      rect(ctx, 25, 21, 8, 4, '#151820');
      rect(ctx, 23, 22, 2, 1, '#151820');
      rect(ctx, 17, 22, 2, 1, '#79a8d6');
      rect(ctx, 27, 22, 2, 1, '#79a8d6');
    } else {
      rect(ctx, 15, 18, 8, 6, '#151820');
      rect(ctx, 25, 18, 8, 6, '#151820');
      rect(ctx, 23, 19, 2, 2, '#151820');
      rect(ctx, 17, 19, 2, 1, '#79a8d6');
      rect(ctx, 27, 19, 2, 1, '#79a8d6');
    }
  } else if (app.accessory === 'headphones') {
    rect(ctx, 9, 17, 4, 9, '#232830');
    rect(ctx, 10, 18, 2, 7, '#434d5c');
    px(ctx, 10, 21, gold);
    rect(ctx, 35, 17, 4, 9, '#232830');
    rect(ctx, 36, 18, 2, 7, '#434d5c');
    px(ctx, 37, 21, gold);
    rect(ctx, 11, 5, 26, 2, '#232830');
  }

  // Act III redeemed Chadwick: smiling with a Top Dog garlic frank in the corner!
  if (app.isChadwick && mood === 'happy') {
    // Toasted golden bun + plump reddish sausage + zig-zag Dijon mustard!
    rect(ctx, 32, 37, 13, 7, '#593319');
    rect(ctx, 33, 38, 11, 5, '#e8b668');
    rect(ctx, 34, 38, 9, 2, '#f5d28e');
    rect(ctx, 31, 39, 14, 3, '#a83c2a');
    rect(ctx, 33, 40, 2, 1, '#ffd43b');
    rect(ctx, 36, 39, 2, 1, '#ffd43b');
    rect(ctx, 39, 40, 2, 1, '#ffd43b');
    rect(ctx, 42, 39, 1, 1, '#ffd43b');
  }

  // Soft warm inner Stardew frame edge
  ctx.strokeStyle = 'rgba(74, 37, 17, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 46, 46);

  return c;
}

export function getPortraitCanvas(appearance, mood = 'happy') {
  const key = `${appearanceKey(appearance)}::${mood}`;
  if (portraitCache.has(key)) return portraitCache.get(key);
  const c = drawStudentPortraitBuffer(appearance, mood);
  portraitCache.set(key, c);
  return c;
}

export function renderPortraitToCanvas(targetCanvas, appearance, mood = 'happy') {
  if (!targetCanvas) return;
  const src = getPortraitCanvas(appearance, mood);
  const ctx = targetCanvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  ctx.drawImage(src, 0, 0, targetCanvas.width, targetCanvas.height);
}

export function renderOskiPortrait(targetCanvas, mood = 'happy') {
  renderPortraitToCanvas(targetCanvas, OSKI_APPEARANCE, mood);
}

export function renderChadwickPortrait(targetCanvas, mood = 'smug') {
  renderPortraitToCanvas(targetCanvas, CHADWICK_APPEARANCE, mood);
}

export function renderAvatarPreviewToCanvas(targetCanvas, appearance, dir = 'down', frame = 0) {
  if (!targetCanvas) return;
  const sheet = getCharacterSpriteSheet(appearance);
  const img = sheet.walk[dir]?.[frame % 4] || sheet.walk.down[0];
  const ctx = targetCanvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  const scale = Math.max(1, Math.floor(Math.min(targetCanvas.width / 16, targetCanvas.height / 32)));
  const w = 16 * scale;
  const h = 32 * scale;
  const ox = Math.floor((targetCanvas.width - w) / 2);
  const oy = Math.floor((targetCanvas.height - h) / 2);
  ctx.drawImage(img, ox, oy, w, h);
}

// ----------------------------------------------------------------------------
// Oski the Bear 20×32 Animated Pixel Sprite Sheet
// ----------------------------------------------------------------------------

function drawOskiFrame(dir, frame, state = 'walk') {
  const c = makeCanvas(20, 32);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const fur = makeRamp(0xb37b47);
  const earIn = makeRamp(0xdcb88e);
  const snout = makeRamp(0xedd0aa);
  const card = makeRamp(0xfdb515);
  const navy = makeRamp(0x003262);
  const shoe = makeRamp(0x472e1e);

  const isSide = dir === 'left' || dir === 'right';
  const isUp = dir === 'up';
  const isDown = dir === 'down';
  const flip = dir === 'left';

  const bob = state === 'cheer' ? (frame % 2 === 1 ? -3 : 0) : frame === 1 || frame === 3 ? -1 : 0;
  const by = bob;

  const drawOn = (fn) => {
    if (flip) {
      ctx.save();
      ctx.translate(20, 0);
      ctx.scale(-1, 1);
      fn();
      ctx.restore();
    } else {
      fn();
    }
  };

  drawOn(() => {
    // 1. Navy trousers & leather shoes
    if (!isSide) {
      const lOff = state === 'walk' && frame === 1 ? -2 : 0;
      const rOff = state === 'walk' && frame === 3 ? -2 : 0;
      rect(ctx, 5, 23 + by, 4, 6 + lOff, navy.out);
      rect(ctx, 6, 23 + by, 2, 5 + lOff, navy.base);
      rect(ctx, 5, 28 + lOff, 4, 3, shoe.out);
      rect(ctx, 6, 29 + lOff, 2, 1, shoe.base);

      rect(ctx, 11, 23 + by, 4, 6 + rOff, navy.out);
      rect(ctx, 12, 23 + by, 2, 5 + rOff, navy.base);
      rect(ctx, 11, 28 + rOff, 4, 3, shoe.out);
      rect(ctx, 12, 29 + rOff, 2, 1, shoe.base);
    } else {
      const sA = state === 'walk' ? (frame === 1 ? 2 : frame === 3 ? -2 : 0) : 0;
      const sB = -sA;
      rect(ctx, 8 + sB, 23 + by, 4, 6, navy.out);
      rect(ctx, 9 + sB, 23 + by, 2, 5, navy.sh);
      rect(ctx, 8 + sB, 28, 5, 3, shoe.out);
      rect(ctx, 9 + sB, 29, 3, 1, shoe.sh);

      rect(ctx, 8 + sA, 23 + by, 4, 6, navy.out);
      rect(ctx, 9 + sA, 23 + by, 2, 5, navy.base);
      rect(ctx, 8 + sA, 28, 5, 3, shoe.out);
      rect(ctx, 9 + sA, 29, 3, 1, shoe.base);
    }

    // 2. Iconic Gold Cal Cardigan torso (plump cuddly bear silhouette!)
    const tx = isSide ? 5 : 4;
    const tw = isSide ? 10 : 12;
    const tY = 14 + by;
    rect(ctx, tx, tY, tw, 10, card.out);
    rect(ctx, tx + 1, tY + 1, tw - 2, 8, card.base);
    rect(ctx, tx + 2, tY + 1, tw - 4, 2, card.hi);
    // Navy bottom hem & collar
    rect(ctx, tx + 1, tY + 8, tw - 2, 1, navy.base);
    rect(ctx, tx + 2, tY, tw - 4, 2, navy.base);
    if (isDown) {
      // Button placket + iconic Navy 'C' emblem on left chest!
      rect(ctx, 9, tY + 2, 2, 7, navy.base);
      px(ctx, 9, tY + 3, fur.base);
      px(ctx, 9, tY + 5, fur.base);
      px(ctx, 9, tY + 7, fur.base);
      // Tiny 'C'
      rect(ctx, 12, tY + 3, 3, 3, navy.base);
      px(ctx, 14, tY + 4, card.base);
    } else if (isSide) {
      rect(ctx, 12, tY + 3, 2, 3, navy.base);
    }

    // 3. Cardigan sleeves & bear paws
    if (!isSide) {
      const waveR = state === 'wave' || state === 'cheer';
      const waveL = state === 'cheer';
      const wOff = frame % 2 === 1 ? -1 : 0;

      // Left arm
      if (waveL) {
        rect(ctx, 1, tY - 4 + wOff, 4, 7, card.out);
        rect(ctx, 2, tY - 1 + wOff, 2, 4, card.base);
        rect(ctx, 2, tY - 4 + wOff, 2, 3, fur.base);
      } else {
        const sw = state === 'walk' ? (frame === 1 ? -1 : frame === 3 ? 1 : 0) : 0;
        rect(ctx, 1, tY + 1 + sw, 4, 7, card.out);
        rect(ctx, 2, tY + 2 + sw, 2, 4, card.base);
        rect(ctx, 2, tY + 6 + sw, 2, 2, fur.base);
      }

      // Right arm (cheerfully waving!)
      if (waveR) {
        rect(ctx, 15, tY - 4 - wOff, 4, 7, card.out);
        rect(ctx, 16, tY - 1 - wOff, 2, 4, card.base);
        rect(ctx, 16, tY - 4 - wOff, 2, 3, fur.base);
      } else {
        const sw = state === 'walk' ? (frame === 1 ? 1 : frame === 3 ? -1 : 0) : 0;
        rect(ctx, 15, tY + 1 + sw, 4, 7, card.out);
        rect(ctx, 16, tY + 2 + sw, 2, 4, card.base);
        rect(ctx, 16, tY + 6 + sw, 2, 2, fur.base);
      }
    } else {
      const sw = state === 'walk' ? (frame === 1 ? 2 : frame === 3 ? -2 : 0) : 0;
      rect(ctx, 8 + sw, tY + 2, 4, 7, card.out);
      rect(ctx, 9 + sw, tY + 3, 2, 4, card.base);
      rect(ctx, 9 + sw, tY + 7, 2, 2, fur.base);
    }

    // 4. Big cuddly Oski Bear Head + Round Ears
    const hY = 2 + by;
    if (!isSide) {
      // Ears
      rect(ctx, 3, hY, 4, 4, fur.out);
      rect(ctx, 4, hY + 1, 2, 2, earIn.base);
      rect(ctx, 13, hY, 4, 4, fur.out);
      rect(ctx, 14, hY + 1, 2, 2, earIn.base);

      // Head
      rect(ctx, 4, hY + 2, 12, 10, fur.out);
      rect(ctx, 5, hY + 1, 10, 12, fur.out);
      rect(ctx, 5, hY + 2, 10, 10, fur.base);
      rect(ctx, 6, hY + 2, 8, 3, fur.hi);

      if (isDown) {
        // Cream snout + shiny black nose + smile
        rect(ctx, 7, hY + 7, 6, 4, snout.base);
        rect(ctx, 9, hY + 7, 2, 2, '#1b1514');
        rect(ctx, 8, hY + 10, 4, 1, '#3d2417');
        // Sparkling eyes
        rect(ctx, 6, hY + 5, 2, 2, '#1c1514');
        rect(ctx, 12, hY + 5, 2, 2, '#1c1514');
        px(ctx, 6, hY + 5, '#ffffff');
        px(ctx, 12, hY + 5, '#ffffff');
      }
    } else {
      // Side profile Oski head (facing right)
      rect(ctx, 6, hY, 4, 4, fur.out);
      rect(ctx, 7, hY + 1, 2, 2, earIn.base);
      rect(ctx, 5, hY + 2, 10, 10, fur.out);
      rect(ctx, 6, hY + 2, 8, 10, fur.base);
      rect(ctx, 7, hY + 2, 6, 3, fur.hi);
      // Projecting cream bear muzzle + nose
      rect(ctx, 13, hY + 7, 4, 4, snout.out);
      rect(ctx, 13, hY + 8, 3, 2, snout.base);
      rect(ctx, 15, hY + 7, 2, 2, '#1b1514');
      // Eye
      rect(ctx, 11, hY + 5, 2, 2, '#1c1514');
      px(ctx, 12, hY + 5, '#ffffff');
    }
  });

  return c;
}

export function getOskiSpriteSheet() {
  if (oskiSheetCache) return oskiSheetCache;
  const dirs = ['down', 'up', 'left', 'right'];
  const walk = {};
  for (const d of dirs) {
    walk[d] = [0, 1, 2, 3].map((f) => drawOskiFrame(d, f, 'walk'));
  }
  const wave = [drawOskiFrame('down', 0, 'wave'), drawOskiFrame('down', 1, 'wave')];
  const cheer = [drawOskiFrame('down', 0, 'cheer'), drawOskiFrame('down', 1, 'cheer')];
  oskiSheetCache = { walk, wave, cheer, w: 20, h: 32 };
  return oskiSheetCache;
}

export function drawOskiSprite(ctx, x, y, dir = 'down', frame = 0, state = 'walk') {
  const sheet = getOskiSpriteSheet();
  let img;
  if (state === 'cheer') {
    img = sheet.cheer[Math.abs(Math.floor(frame)) % 2];
  } else if (state === 'wave') {
    img = sheet.wave[Math.abs(Math.floor(frame)) % 2];
  } else {
    img = sheet.walk[dir]?.[Math.abs(Math.floor(frame)) % 4] || sheet.walk.down[0];
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, Math.round(x - 10), Math.round(y - 32));
}

// ----------------------------------------------------------------------------
// Berkeley Wildlife Pixel Sprites (Squirrels, East Bay Wild Turkeys, Falcons)
// ----------------------------------------------------------------------------

function drawSquirrelSprite(pose = 'run0', facingLeft = false) {
  const c = makeCanvas(14, 12);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (facingLeft) {
    ctx.translate(14, 0);
    ctx.scale(-1, 1);
  }

  const out = '#3d2518';
  const fur = '#9c663b';
  const furHi = '#c28b5b';
  const belly = '#e6cfb2';

  if (pose === 'alert') {
    // Sitting upright holding an acorn, looking bold like a true Berkeley squirrel!
    // Big fluffy S-curved tail
    rect(ctx, 2, 2, 4, 8, out);
    rect(ctx, 3, 3, 2, 6, fur);
    rect(ctx, 2, 3, 2, 3, furHi);
    // Upright body
    rect(ctx, 6, 5, 4, 6, out);
    rect(ctx, 7, 6, 2, 4, fur);
    px(ctx, 9, 7, belly);
    px(ctx, 9, 8, belly);
    // Head + ear + bright dark eye
    rect(ctx, 7, 2, 4, 4, out);
    rect(ctx, 8, 3, 2, 2, furHi);
    px(ctx, 7, 1, out); // pointy ear
    px(ctx, 10, 3, '#171210'); // eye
    // Little acorn in paws!
    px(ctx, 10, 7, '#6b4226');
    px(ctx, 11, 7, '#a87143');
  } else {
    const hop = pose === 'run1' ? -1 : 0;
    // Fluffy arched tail
    rect(ctx, 1, 3 + hop, 5, 5, out);
    rect(ctx, 2, 4 + hop, 3, 3, furHi);
    px(ctx, 3, 6 + hop, fur);
    // Darting body
    rect(ctx, 5, 6 + hop, 5, 4, out);
    rect(ctx, 6, 7 + hop, 3, 2, fur);
    px(ctx, 7, 8 + hop, belly);
    // Head
    rect(ctx, 9, 4 + hop, 4, 4, out);
    rect(ctx, 10, 5 + hop, 2, 2, furHi);
    px(ctx, 9, 3 + hop, out);
    px(ctx, 11, 5 + hop, '#171210');
    // Legs
    if (pose === 'run1') {
      px(ctx, 5, 10, out);
      px(ctx, 10, 10, out);
    } else {
      px(ctx, 6, 10, out);
      px(ctx, 9, 10, out);
    }
  }
  return c;
}

function drawTurkeySprite(frame = 0, facingLeft = false) {
  const c = makeCanvas(18, 18);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  if (facingLeft) {
    ctx.translate(18, 0);
    ctx.scale(-1, 1);
  }

  const out = '#2b1c17';
  const body = '#4c382c';
  const bronze = '#7a5233';
  const tailTip = '#d4b88c';
  const red = '#cf3636';
  const blueHead = '#7ea3c4';
  const beak = '#e8b648';

  const bob = frame === 1 ? -1 : 0;

  // Fanned East Bay wild turkey tail feathers!
  rect(ctx, 1, 3 + bob, 6, 10, out);
  rect(ctx, 2, 4 + bob, 4, 8, bronze);
  rect(ctx, 1, 4 + bob, 2, 8, tailTip);
  px(ctx, 3, 6 + bob, body);
  px(ctx, 3, 9 + bob, body);

  // Plump feathered torso
  rect(ctx, 5, 7 + bob, 8, 7, out);
  rect(ctx, 6, 8 + bob, 6, 5, body);
  rect(ctx, 7, 8 + bob, 4, 2, bronze);

  // Strutting neck & head + iconic red wattle!
  const peck = frame === 2 ? 3 : 0;
  rect(ctx, 11, 4 + bob + peck, 4, 6, out);
  rect(ctx, 12, 5 + bob + peck, 2, 4, blueHead);
  rect(ctx, 14, 6 + bob + peck, 2, 2, beak);
  rect(ctx, 13, 7 + bob + peck, 2, 3, red); // red snood & wattle

  // Legs
  const step = frame === 1 ? 1 : 0;
  rect(ctx, 7 - step, 14, 1, 3, '#c48a47');
  rect(ctx, 10 + step, 14, 1, 3, '#c48a47');
  rect(ctx, 7 - step, 16, 2, 1, '#c48a47');
  rect(ctx, 10 + step, 16, 2, 1, '#c48a47');

  return c;
}

function drawFalconSprite(flap = 0) {
  const c = makeCanvas(22, 14);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const out = '#1f252e';
  const slate = '#4b5769';
  const light = '#7e8da3';
  const cream = '#f0e8d8';
  const beak = '#f0b83c';

  // Peregrine falcon silhouette (facing right in sprite space; rotated dynamically in flight!)
  // Pointed swept wings
  if (flap === 0) {
    // High majestic glide
    rect(ctx, 6, 1, 6, 4, out);
    rect(ctx, 7, 2, 4, 2, slate);
    px(ctx, 8, 2, light);

    rect(ctx, 6, 9, 6, 4, out);
    rect(ctx, 7, 10, 4, 2, slate);
    px(ctx, 8, 11, light);
  } else {
    // Swept mid-beat wings
    rect(ctx, 5, 3, 7, 3, out);
    rect(ctx, 6, 4, 5, 1, light);
    rect(ctx, 5, 8, 7, 3, out);
    rect(ctx, 6, 9, 5, 1, light);
  }

  // Tail feathers
  rect(ctx, 1, 6, 6, 2, out);
  rect(ctx, 2, 6, 4, 2, slate);

  // Streamlined falcon body & speckled white breast
  rect(ctx, 6, 5, 11, 4, out);
  rect(ctx, 7, 6, 9, 2, slate);
  rect(ctx, 10, 7, 5, 1, cream);

  // Hooded peregrine head + golden beak
  rect(ctx, 16, 5, 3, 4, out);
  px(ctx, 17, 6, cream); // white cheek patch
  rect(ctx, 19, 6, 2, 2, beak);

  return c;
}

export function getWildlifeSprites() {
  if (wildlifeCache) return wildlifeCache;
  wildlifeCache = {
    squirrel: {
      right: [drawSquirrelSprite('run0', false), drawSquirrelSprite('run1', false)],
      left: [drawSquirrelSprite('run0', true), drawSquirrelSprite('run1', true)],
      alertRight: drawSquirrelSprite('alert', false),
      alertLeft: drawSquirrelSprite('alert', true),
    },
    turkey: {
      right: [drawTurkeySprite(0, false), drawTurkeySprite(1, false), drawTurkeySprite(2, false)],
      left: [drawTurkeySprite(0, true), drawTurkeySprite(1, true), drawTurkeySprite(2, true)],
    },
    falcon: [drawFalconSprite(0), drawFalconSprite(1)],
  };
  return wildlifeCache;
}
