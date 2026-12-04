import { TILE_SIZE, MAP_W, MAP_H, TILE_TYPES, ZONES } from '../config.js';
import { sliceSpawn } from './sliceData.js';

const { GROUND, PATH, WATER, DECOR } = TILE_TYPES;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix, iy) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function smoothNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function createWorldMap() {
  const size = MAP_W * MAP_H;
  const ground = new Uint8Array(size);
  const paths = new Uint8Array(size);
  const water = new Uint8Array(size);
  const decor = new Uint8Array(size);
  const collision = new Uint8Array(size);
  const buildingMask = new Uint8Array(size); // 1 = solid building footprint (Spider-Bear rooftops!)
  const elevation = new Uint8Array(size);
  const rand = mulberry32(18680323); // UC Berkeley Charter Day: March 23, 1868!

  const idx = (x, y) => y * MAP_W + x;
  const inBounds = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;

  const setGround = (x, y, v) => { if (inBounds(x, y)) ground[idx(x, y)] = v; };
  const setPath = (x, y, v) => { if (inBounds(x, y)) paths[idx(x, y)] = v; };
  const setWater = (x, y, v) => { if (inBounds(x, y)) water[idx(x, y)] = v; };
  const setDecor = (x, y, v) => { if (inBounds(x, y)) decor[idx(x, y)] = v; };
  const setColl = (x, y, v) => { if (inBounds(x, y)) collision[idx(x, y)] = v; };
  const setElev = (x, y, v) => { if (inBounds(x, y)) elevation[idx(x, y)] = v; };

  function fillRect(layerFn, x1, y1, x2, y2, val) {
    const minX = Math.max(0, Math.floor(Math.min(x1, x2)));
    const maxX = Math.min(MAP_W - 1, Math.floor(Math.max(x1, x2)));
    const minY = Math.max(0, Math.floor(Math.min(y1, y2)));
    const maxY = Math.min(MAP_H - 1, Math.floor(Math.max(y1, y2)));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        layerFn(x, y, val);
      }
    }
  }

  function fillEllipse(layerFn, cx, cy, rx, ry, val) {
    const x1 = Math.max(0, Math.floor(cx - rx - 1));
    const x2 = Math.min(MAP_W - 1, Math.ceil(cx + rx + 1));
    const y1 = Math.max(0, Math.floor(cy - ry - 1));
    const y2 = Math.min(MAP_H - 1, Math.ceil(cy + ry + 1));
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) layerFn(x, y, val);
      }
    }
  }

  // Sweeping True-to-Life Memorial Glade Oval Bowl (UNBROKEN emerald lawn right north of Doe Library!)
  const gladeOval = { cx: 88, cy: 48, rx: 14, ry: 8 };

  function inGladeBowl(tx, ty, margin = 0) {
    const dx = (tx - gladeOval.cx) / (gladeOval.rx + margin);
    const dy = (ty - gladeOval.cy) / (gladeOval.ry + margin);
    return dx * dx + dy * dy <= 1.0;
  }

  function paintPathLine(x0, y0, x1, y1, radius, pathType, respectGlade = true) {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist * 2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x0 + (x1 - x0) * t;
      const py = y0 + (y1 - y0) * t;
      const rCeil = Math.ceil(radius);
      for (let dy = -rCeil; dy <= rCeil; dy++) {
        for (let dx = -rCeil; dx <= rCeil; dx++) {
          if (dx * dx + dy * dy <= radius * radius + 0.15) {
            const tx = Math.round(px + dx);
            const ty = Math.round(py + dy);
            if (!inBounds(tx, ty)) continue;
            if (respectGlade && inGladeBowl(tx, ty, -0.35)) continue;
            const cur = paths[idx(tx, ty)];
            if (cur !== PATH.BRIDGE && cur !== PATH.ASPHALT && cur !== PATH.CROSSWALK_H && cur !== PATH.CROSSWALK_V) {
              paths[idx(tx, ty)] = pathType;
            }
          }
        }
      }
    }
  }

  function paintPolyline(points, radius, pathType, respectGlade = true) {
    for (let i = 0; i < points.length - 1; i++) {
      paintPathLine(points[i].x, points[i].y, points[i + 1].x, points[i + 1].y, radius, pathType, respectGlade);
    }
  }

  // ---------------------------------------------------------------------------
  // 1. BASE TERRAIN: Lush Stardew California meadow + gentle Berkeley Hills
  // ---------------------------------------------------------------------------
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const n1 = smoothNoise(x * 0.10, y * 0.10);
      const n2 = smoothNoise(x * 0.25 + 41, y * 0.25 + 19);
      let g = GROUND.GRASS;
      if (n1 > 0.56) g = GROUND.GRASS_LUSH;
      else if (n2 > 0.66) g = GROUND.GRASS_CLOVER;

      // Eastern Berkeley Hills terraced grass & elevation
      const hillCurve = 158 + Math.sin(y * 0.07) * 3.5;
      if (x >= hillCurve && y >= 4 && y <= 116) {
        g = GROUND.HILL_GRASS;
        setElev(x, y, 1);
      }
      // Charter Hill / Big C upper ridge
      const distBigC = Math.hypot((x - 183) / 13, (y - 22) / 10);
      if (distBigC <= 1.05 || (x >= 175 && y <= 32 && y >= 10)) {
        g = GROUND.HILL_GRASS;
        setElev(x, y, 2);
      }

      setGround(x, y, g);
    }
  }

  // Vibrant emerald lawns for iconic UC Berkeley glades & ovals
  fillEllipse(setGround, gladeOval.cx, gladeOval.cy, gladeOval.rx + 0.5, gladeOval.ry + 0.5, GROUND.GRASS_LUSH); // Memorial Glade!
  fillEllipse(setGround, 52, 62, 9, 6.5, GROUND.GRASS_LUSH);   // West Crescent
  fillEllipse(setGround, 121, 82, 14, 6.5, GROUND.GRASS_LUSH); // Faculty Glade
  fillEllipse(setGround, 26, 95, 9, 7, GROUND.GRASS_LUSH);     // Civic Center Park

  // Memorial Stadium & Witter Soccer Field emerald turf footprints
  fillRect(setGround, 165, 57, 178, 66, GROUND.STADIUM_TURF);
  fillRect(setGround, 171, 39, 186, 48, GROUND.STADIUM_TURF);

  // ---------------------------------------------------------------------------
  // 2. MAJOR CITY STREETS, PLAZAS, CAMPUS PATHS & CURVED MEMORIAL GLADE RIM
  // ---------------------------------------------------------------------------
  // --- Downtown Berkeley & North Shattuck Gourmet Ghetto ---
  // Shattuck Ave (vertical spine x=18..20, y=6..126)
  fillRect(setPath, 17, 6, 21, 126, PATH.SIDEWALK);
  fillRect(setPath, 18, 6, 20, 126, PATH.ASPHALT);
  // Oxford St (vertical Campus/Downtown border x=38..40, y=6..128)
  fillRect(setPath, 37, 6, 41, 128, PATH.SIDEWALK);
  fillRect(setPath, 38, 6, 40, 128, PATH.ASPHALT);
  // Vine St (Gourmet Ghetto y=13..15)
  fillRect(setPath, 5, 12, 39, 16, PATH.SIDEWALK);
  fillRect(setPath, 5, 13, 39, 15, PATH.ASPHALT);
  // University Ave (y=44..46)
  fillRect(setPath, 4, 43, 41, 47, PATH.SIDEWALK);
  fillRect(setPath, 4, 44, 41, 46, PATH.ASPHALT);
  // Center St / Allston Way Promenade (y=64..66 — brick promenade BART -> BAMPFA -> West Crescent!)
  fillRect(setPath, 4, 63, 47, 67, PATH.BRICK_PLAZA);
  // Kittredge / Addison (y=84..86)
  fillRect(setPath, 4, 83, 41, 87, PATH.SIDEWALK);
  fillRect(setPath, 4, 84, 41, 86, PATH.ASPHALT);
  // Oregon St / Ashby (y=113..115 — Berkeley Bowl!)
  fillRect(setPath, 4, 112, 41, 116, PATH.SIDEWALK);
  fillRect(setPath, 4, 113, 41, 115, PATH.ASPHALT);

  // Downtown plazas & storefront aprons
  fillRect(setPath, 6, 55, 17, 64, PATH.BRICK_PLAZA);    // BART Transit Plaza
  fillRect(setPath, 21, 54, 37, 55, PATH.SIDEWALK);      // SkyDeck Tower apron
  fillRect(setPath, 21, 61, 37, 63, PATH.GRANITE_PLAZA); // HEYTEA + BAMPFA museum plaza!
  fillRect(setPath, 4, 42, 17, 43, PATH.SIDEWALK);       // Imm Thai + Asha apron
  fillRect(setPath, 21, 42, 37, 43, PATH.SIDEWALK);      // Marugame + Teaspoon apron
  fillRect(setPath, 4, 73, 17, 83, PATH.SIDEWALK);       // Ippudo + Sliver apron
  fillRect(setPath, 21, 75, 30, 82, PATH.BRICK_PLAZA);   // Jupiter Beer Garden Patio!
  fillRect(setPath, 30, 79, 37, 83, PATH.SIDEWALK);      // Toss Noodle apron
  fillRect(setPath, 6, 109, 17, 112, PATH.BRICK_PLAZA);  // Berkeley Bowl produce apron!
  // Connect Oregon St / Downtown south directly into Southside (Ellsworth/Durant/Haste)
  fillRect(setPath, 38, 103, 54, 106, PATH.SIDEWALK);
  fillRect(setPath, 38, 104, 54, 105, PATH.ASPHALT);
  fillRect(setPath, 38, 113, 54, 115, PATH.ASPHALT);
  fillRect(setPath, 38, 132, 54, 134, PATH.ASPHALT);

  // --- Northside Roads (Hearst Ave & Euclid Ave) ---
  fillRect(setPath, 39, 21, 162, 25, PATH.SIDEWALK);
  fillRect(setPath, 39, 22, 161, 24, PATH.ASPHALT);      // Hearst Ave
  fillRect(setPath, 84, 4, 88, 22, PATH.SIDEWALK);
  fillRect(setPath, 85, 4, 87, 22, PATH.ASPHALT);        // Euclid Ave
  fillRect(setPath, 66, 18, 105, 21, PATH.SIDEWALK);     // Stuffed Inn, La Val's, Northside Cafe, Abe's apron
  fillRect(setPath, 107, 19, 121, 21, PATH.GRANITE_PLAZA); // Soda / Cory / Jacobs plaza
  fillRect(setPath, 145, 19, 158, 21, PATH.COBBLE);      // Foothill walk

  // --- East Campus Gayley Rd / Piedmont Ave (x=145..147, y=22..135) ---
  fillRect(setPath, 144, 22, 148, 135, PATH.SIDEWALK);
  fillRect(setPath, 145, 22, 147, 135, PATH.ASPHALT);

  // --- Southside Roads (Bancroft, Durant, Channing, Haste, Telegraph, Dana, Bowditch, College) ---
  fillRect(setPath, 41, 102, 146, 106, PATH.SIDEWALK);
  fillRect(setPath, 41, 103, 146, 105, PATH.ASPHALT);    // Bancroft Way
  fillRect(setPath, 48, 113, 146, 116, PATH.SIDEWALK);
  fillRect(setPath, 48, 114, 146, 115, PATH.ASPHALT);    // Durant Ave
  fillRect(setPath, 48, 122, 146, 125, PATH.SIDEWALK);
  fillRect(setPath, 48, 123, 146, 124, PATH.ASPHALT);    // Channing Way
  fillRect(setPath, 48, 132, 146, 135, PATH.SIDEWALK);
  fillRect(setPath, 48, 133, 146, 134, PATH.ASPHALT);    // Haste St

  // Telegraph Ave bustling pedestrian brick promenade (x=86..90, aligned with Sather Gate!)
  fillRect(setPath, 86, 103, 90, 137, PATH.BRICK_PLAZA);

  // Vertical Southside connectors
  fillRect(setPath, 50, 103, 51, 135, PATH.COBBLE);      // Ellsworth St
  fillRect(setPath, 63, 104, 64, 135, PATH.COBBLE);      // Dana St
  fillRect(setPath, 111, 104, 112, 135, PATH.COBBLE);    // Bowditch St
  fillRect(setPath, 127, 104, 129, 135, PATH.ASPHALT);   // College Ave (Caffe Strada & The Freehouse!)

  // Southside shopfronts, patios & Telegraph Pocket Park
  fillRect(setPath, 65, 112, 85, 113, PATH.SIDEWALK);    // Chicha, Yifang, Blondie's apron
  fillRect(setPath, 91, 112, 110, 113, PATH.SIDEWALK);   // IB's, Gypsy's, Top Dog apron
  fillRect(setPath, 113, 112, 126, 113, PATH.BRICK_PLAZA); // Artichoke + Caffe Strada patio!
  fillRect(setPath, 130, 112, 142, 113, PATH.BRICK_PLAZA); // The Freehouse string-lit beer patio!
  fillRect(setPath, 65, 121, 85, 122, PATH.SIDEWALK);    // D'Yar, 1951 Coffee, Mezzo patio
  fillRect(setPath, 91, 121, 110, 122, PATH.SIDEWALK);   // Amoeba, Cal Gyro, Bear's Ramen
  fillRect(setPath, 113, 121, 126, 122, PATH.BRICK_PLAZA); // BanSho + Southside corner plaza
  fillRect(setPath, 77, 131, 85, 132, PATH.BRICK_PLAZA); // Moe's Books apron
  // Telegraph Pocket Park (x=92..109, y=125..131)
  fillRect(setPath, 92, 125, 109, 131, PATH.BRICK_PLAZA);
  fillRect(setGround, 95, 126, 106, 130, GROUND.GRASS_LUSH);
  fillRect(setPath, 95, 126, 106, 130, PATH.NONE);

  // Crisp Crosswalks across Downtown & Campus edges
  for (const cy of [14, 36, 54, 65, 76, 94, 114]) {
    fillRect(setPath, 18, cy, 20, cy, PATH.CROSSWALK_H);
  }
  for (const cy of [23, 45, 65, 85, 104]) {
    fillRect(setPath, 38, cy, 40, cy, PATH.CROSSWALK_H);
  }
  for (const cx of [15, 22, 35]) {
    fillRect(setPath, cx, 44, cx, 46, PATH.CROSSWALK_V);
  }
  for (const cx of [87, 88, 89]) {
    fillRect(setPath, cx, 103, cx, 105, PATH.CROSSWALK_H);
    fillRect(setPath, cx, 114, cx, 115, PATH.CROSSWALK_H);
    fillRect(setPath, cx, 123, cx, 124, PATH.CROSSWALK_H);
  }
  for (const cx of [127, 128, 129]) {
    fillRect(setPath, cx, 103, cx, 105, PATH.CROSSWALK_H);
    fillRect(setPath, cx, 114, cx, 115, PATH.CROSSWALK_H);
  }
  for (const cx of [85, 86, 87, 114, 145]) {
    fillRect(setPath, cx, 22, cx, 24, PATH.CROSSWALK_H);
  }

  // --- Central Campus Plazas & TRUE-TO-LIFE MEMORIAL GLADE PERIMETER RING ---
  // Upper & Lower Sproul Plaza (sunlit brick!)
  fillRect(setPath, 80, 91, 95, 102, PATH.BRICK_PLAZA);
  fillRect(setPath, 67, 99, 82, 102, PATH.BRICK_PLAZA);   // Lower Sproul Zellerbach / MLK terrace
  fillRect(setPath, 85, 70, 91, 91, PATH.GRANITE_PLAZA);  // Sather Road north of Sather Gate!

  // Doe Library North Landing Plaza (UC Seal sits right here along Memorial Glade's southern edge!)
  fillRect(setPath, 80, 58, 95, 62, PATH.GRANITE_PLAZA);
  fillRect(setPath, 80, 69, 96, 72, PATH.GRANITE_PLAZA);  // South walkway behind Doe

  // Smooth CURVED PERIMETER WALKWAY hugging the OUTSIDE of Memorial Glade (ZERO sidewalks inside the bowl!)
  for (let deg = 0; deg < 360; deg += 4) {
    const rad = (deg * Math.PI) / 180;
    const rx = gladeOval.rx + 1.6;
    const ry = gladeOval.ry + 1.6;
    const px = gladeOval.cx + Math.cos(rad) * rx;
    const py = gladeOval.cy + Math.sin(rad) * ry;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = Math.round(px + dx);
        const ty = Math.round(py + dy);
        if (inBounds(tx, ty) && !inGladeBowl(tx, ty, 0.25)) {
          if (paths[idx(tx, ty)] === PATH.NONE) {
            setPath(tx, ty, PATH.GRANITE_PLAZA);
          }
        }
      }
    }
  }
  // Guarantee the entire Memorial Glade oval interior stays 100% PURE UNBROKEN EMERALD GRASS!
  for (let y = Math.floor(gladeOval.cy - gladeOval.ry - 1); y <= Math.ceil(gladeOval.cy + gladeOval.ry + 1); y++) {
    for (let x = Math.floor(gladeOval.cx - gladeOval.rx - 1); x <= Math.ceil(gladeOval.cx + gladeOval.rx + 1); x++) {
      if (inBounds(x, y) && inGladeBowl(x, y, 0.15)) {
        setPath(x, y, PATH.NONE);
        setGround(x, y, GROUND.GRASS_LUSH);
      }
    }
  }

  // Campanile Esplanade (iconic white granite plaza around Sather Tower & 4.0 Ball!)
  fillRect(setPath, 105, 61, 116, 70, PATH.GRANITE_PLAZA);
  fillRect(setPath, 94, 69, 107, 71, PATH.GRANITE_PLAZA); // Connects Doe / South Hall / Campanile

  // C.V. Starr terrace (north overlooking Glade)
  fillRect(setPath, 81, 36, 94, 38, PATH.GRANITE_PLAZA);

  // Moffitt & FSM Café sunny patio (west rim of Glade)
  fillRect(setPath, 70, 44, 73, 52, PATH.BRICK_PLAZA);

  // California Hall, Dwinelle & Wheeler aprons
  fillRect(setPath, 63, 65, 73, 67, PATH.GRANITE_PLAZA);
  fillRect(setPath, 69, 81, 82, 83, PATH.GRANITE_PLAZA);
  fillRect(setPath, 91, 82, 104, 84, PATH.GRANITE_PLAZA);

  // Evans Hall, Chemistry Plaza, Physics Hall & Mining Circle
  fillRect(setPath, 104, 44, 116, 46, PATH.GRANITE_PLAZA);
  fillRect(setPath, 119, 62, 130, 64, PATH.GRANITE_PLAZA);
  fillEllipse(setPath, 124, 38, 5.2, 3.6, PATH.GRANITE_PLAZA); // Hearst Mining Circle!
  fillEllipse(setPath, 124, 38, 2.0, 1.2, PATH.NONE);
  fillEllipse(setWater, 124, 38, 1.5, 0.9, WATER.POOL);
  fillRect(setPath, 128, 50, 139, 54, PATH.ASPHALT);       // Physics & NL Parking bays!
  fillRect(setPath, 128, 50, 139, 51, PATH.SIDEWALK);

  // Wurster, Boalt Law, Hertz/Morrison, Haas, Stadium, Greek Theatre, Bowles, I-House, Frat Row, Tennis, Soccer plazas
  fillRect(setPath, 112, 99, 123, 102, PATH.GRANITE_PLAZA);  // Wurster apron
  fillRect(setPath, 125, 98, 138, 102, PATH.GRANITE_PLAZA);  // Boalt Law plaza
  fillRect(setPath, 148, 62, 161, 64, PATH.BRICK_PLAZA);     // Haas courtyard & Stadium walk
  fillRect(setPath, 159, 56, 161, 68, PATH.GRANITE_PLAZA);   // Goldman Plaza at Memorial Stadium!
  fillRect(setPath, 148, 30, 152, 36, PATH.GRANITE_PLAZA);   // Greek Theatre entrance
  fillRect(setPath, 162, 81, 176, 83, PATH.COBBLE);          // Bowles Hall Castle courtyard!
  fillRect(setPath, 148, 90, 150, 96, PATH.GRANITE_PLAZA);   // I-House plaza
  fillRect(setPath, 148, 104, 150, 110, PATH.BRICK_PLAZA);   // Piedmont Frat Row walk
  fillRect(setPath, 164, 104, 166, 112, PATH.GRANITE_PLAZA); // Hellman Tennis plaza
  fillRect(setPath, 166, 41, 169, 48, PATH.COBBLE);          // Witter Soccer sideline apron

  // Organic Campus Connectors (respecting the unbroken Memorial Glade bowl!)
  // Campanile Way (Downtown Center St -> West Crescent -> California Hall -> Doe -> Campanile -> Chem -> Haas!)
  paintPolyline([
    { x: 41, y: 65 }, { x: 50, y: 65 }, { x: 58, y: 62 }, { x: 67, y: 66 }, { x: 80, y: 69 }
  ], 1.4, PATH.COBBLE);
  paintPolyline([
    { x: 114, y: 64 }, { x: 124, y: 64 }, { x: 135, y: 64 }, { x: 146, y: 63 }
  ], 1.4, PATH.COBBLE);

  // West Campus & Eucalyptus Grove loops (VLSB, Moffitt, RSF, Zellerbach)
  paintPolyline([
    { x: 41, y: 45 }, { x: 51, y: 44 }, { x: 58, y: 47 }, { x: 61, y: 55 }, { x: 54, y: 62 }
  ], 1.3, PATH.DIRT_PATH);
  paintPolyline([
    { x: 51, y: 44 }, { x: 51, y: 34 }, { x: 51, y: 24 }
  ], 1.2, PATH.DIRT_PATH);
  paintPolyline([
    { x: 52, y: 66 }, { x: 62, y: 78 }, { x: 54, y: 86 }, { x: 48, y: 94 }, { x: 48, y: 103 }
  ], 1.3, PATH.DIRT_PATH);
  paintPolyline([
    { x: 62, y: 78 }, { x: 74, y: 82 }, { x: 85, y: 83 }
  ], 1.2, PATH.COBBLE);
  paintPolyline([
    { x: 53, y: 95 }, { x: 63, y: 100 }, { x: 72, y: 101 }
  ], 1.3, PATH.COBBLE);
  paintPolyline([
    { x: 71, y: 49 }, { x: 73, y: 58 }, { x: 80, y: 60 }
  ], 1.2, PATH.COBBLE);

  // North Central Connectors (CV Starr, Evans, Mining Circle, Physics <-> Hearst Ave)
  paintPolyline([{ x: 87, y: 29 }, { x: 87, y: 23 }], 1.4, PATH.COBBLE);
  paintPolyline([{ x: 110, y: 36 }, { x: 114, y: 24 }], 1.3, PATH.COBBLE);
  paintPolyline([{ x: 110, y: 45 }, { x: 110, y: 55 }], 1.3, PATH.COBBLE);
  paintPolyline([{ x: 115, y: 45 }, { x: 124, y: 42 }, { x: 132, y: 51 }], 1.2, PATH.COBBLE);
  paintPolyline([{ x: 130, y: 36 }, { x: 146, y: 33 }], 1.2, PATH.COBBLE);
  paintPolyline([{ x: 124, y: 28 }, { x: 124, y: 24 }], 1.2, PATH.COBBLE);

  // Faculty Glade, Hertz/Morrison, Wurster & Boalt Law scenic footpaths
  paintPolyline([
    { x: 102, y: 82 }, { x: 114, y: 80 }, { x: 125, y: 80 }, { x: 142, y: 82 }
  ], 1.3, PATH.DIRT_PATH);
  paintPolyline([
    { x: 112, y: 70 }, { x: 122, y: 80 }, { x: 122, y: 90 }, { x: 124, y: 102 }
  ], 1.3, PATH.DIRT_PATH);
  paintPolyline([
    { x: 105, y: 95 }, { x: 111, y: 96 }, { x: 117, y: 100 }
  ], 1.2, PATH.COBBLE);
  paintPolyline([
    { x: 142, y: 82 }, { x: 142, y: 98 }, { x: 145, y: 98 }
  ], 1.2, PATH.DIRT_PATH);

  // East Hillside — Greek Theatre, Witter Soccer, Memorial Stadium, Bowles Castle, Hellman Tennis & Charter Hill Big "C"!
  paintPolyline([
    { x: 151, y: 21 }, { x: 168, y: 20 }, { x: 177, y: 24 }, { x: 183, y: 25 }
  ], 1.2, PATH.DIRT_PATH);
  paintPolyline([
    { x: 151, y: 32 }, { x: 166, y: 36 }, { x: 168, y: 44 }, { x: 162, y: 52 }
  ], 1.3, PATH.COBBLE);
  paintPolyline([
    { x: 166, y: 36 }, { x: 175, y: 31 }, { x: 183, y: 25 }
  ], 1.2, PATH.DIRT_PATH);
  // Big "C" overlook plateau + hillside stone stairs
  fillEllipse(setPath, 183, 25, 4.5, 2.3, PATH.DIRT_PATH);
  fillRect(setPath, 157, 20, 159, 22, PATH.STAIRS);
  fillRect(setPath, 174, 22, 176, 25, PATH.STAIRS);
  fillRect(setPath, 174, 29, 176, 32, PATH.STAIRS);

  // Bowles Hall, I-House, Piedmont Frat Row & Hellman Tennis loop!
  paintPolyline([
    { x: 147, y: 82 }, { x: 169, y: 82 }, { x: 178, y: 82 }, { x: 185, y: 74 }, { x: 185, y: 54 }, { x: 168, y: 50 }
  ], 1.2, PATH.DIRT_PATH);
  paintPolyline([
    { x: 147, y: 107 }, { x: 165, y: 107 }, { x: 165, y: 120 }, { x: 147, y: 123 }
  ], 1.3, PATH.COBBLE);
  paintPolyline([
    { x: 165, y: 120 }, { x: 184, y: 118 }, { x: 186, y: 98 }, { x: 176, y: 83 }
  ], 1.2, PATH.DIRT_PATH);

  // Outer Park Cozy Trails (ZERO empty dead space in any corner!)
  // NW Ohlone Greenway (connecting Gourmet Ghetto to University Ave!)
  paintPolyline([
    { x: 10, y: 16 }, { x: 10, y: 26 }, { x: 26, y: 26 }, { x: 35, y: 16 }
  ], 1.2, PATH.DIRT_PATH);
  paintPolyline([{ x: 26, y: 26 }, { x: 26, y: 36 }], 1.2, PATH.DIRT_PATH);
  // SW Civic Center Park (connecting Kittredge -> Fountain -> Berkeley Bowl!)
  paintPolyline([
    { x: 26, y: 87 }, { x: 26, y: 95 }, { x: 26, y: 112 }
  ], 1.2, PATH.DIRT_PATH);
  fillEllipse(setPath, 26, 95, 3.8, 2.8, PATH.COBBLE);
  fillEllipse(setWater, 26, 95, 1.4, 1.1, WATER.FOUNTAIN);
  // SE Elmwood / Claremont scenic park path
  paintPolyline([
    { x: 147, y: 133 }, { x: 166, y: 132 }, { x: 184, y: 128 }, { x: 184, y: 118 }
  ], 1.2, PATH.DIRT_PATH);

  // ---------------------------------------------------------------------------
  // 3. STRAWBERRY CREEK (Animated East -> West Flowing Stream) + 5 STONE BRIDGES
  // ---------------------------------------------------------------------------
  const creekControlPoints = [
    { x: 144, y: 83.0 },
    { x: 136, y: 84.0 },
    { x: 128, y: 85.0 },
    { x: 121, y: 85.5 },
    { x: 113, y: 86.5 },
    { x: 104, y: 88.0 },
    { x: 95,  y: 89.2 },
    { x: 88,  y: 89.5 }, // Right under Sather Gate Bridge!
    { x: 81,  y: 89.0 },
    { x: 73,  y: 86.5 },
    { x: 65,  y: 81.0 },
    { x: 58,  y: 74.5 },
    { x: 51,  y: 69.0 },
    { x: 45,  y: 66.8 },
    { x: 41,  y: 65.5 },
  ];

  const creekPoints = [];
  for (let i = 0; i < creekControlPoints.length - 1; i++) {
    const a = creekControlPoints[i];
    const b = creekControlPoints[i + 1];
    const steps = Math.max(4, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const cx = a.x + (b.x - a.x) * t;
      const cy = a.y + (b.y - a.y) * t;
      creekPoints.push({ x: cx, y: cy });
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx * dx + dy * dy <= 1.25) {
            const tx = Math.round(cx + dx);
            const ty = Math.round(cy + dy);
            if (inBounds(tx, ty)) {
              setWater(tx, ty, WATER.CREEK);
              setColl(tx, ty, 1);
            }
          }
        }
      }
    }
  }
  creekPoints.push(creekControlPoints[creekControlPoints.length - 1]);

  // 5 Wide, 100% Walkable Stone Footbridges spanning Strawberry Creek
  const bridges = [
    { x1: 47, y1: 66, x2: 51, y2: 70 },   // 1. West Crescent Stone Bridge
    { x1: 60, y1: 76, x2: 64, y2: 80 },   // 2. Eucalyptus Grove Footbridge
    { x1: 85, y1: 88, x2: 91, y2: 91 },   // 3. Sather Gate Bridge (wide iconic centerpiece!)
    { x1: 120, y1: 83, x2: 124, y2: 87 }, // 4. Faculty Glade Stone Bridge
    { x1: 140, y1: 81, x2: 144, y2: 85 }, // 5. Haas / Gayley Creek Bridge
  ];
  for (const br of bridges) {
    for (let y = br.y1; y <= br.y2; y++) {
      for (let x = br.x1; x <= br.x2; x++) {
        if (water[idx(x, y)] === WATER.CREEK || (y >= br.y1 + 1 && y <= br.y2 - 1)) {
          setPath(x, y, PATH.BRIDGE);
        } else if (paths[idx(x, y)] === PATH.NONE) {
          setPath(x, y, PATH.COBBLE);
        }
        setColl(x, y, 0);
      }
    }
  }

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (water[idx(x, y)] === WATER.POOL || water[idx(x, y)] === WATER.FOUNTAIN) {
        setColl(x, y, 1);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 4. ALL 73 CANONICAL BUILDINGS (36 ORIGINAL + 37 NEW!) & 11 MICRO-LANDMARKS
  // ---------------------------------------------------------------------------
  const buildings = [
    // ================= DOWNTOWN & NORTH SHATTUCK GOURMET GHETTO (16) =================
    {
      id: 'chez_panisse', name: 'Chez Panisse', shortName: 'Chez Panisse', zone: 'gourmet_ghetto', category: 'shop',
      tx: 8, ty: 6, w: 8, h: 6, doorTile: { x: 12, y: 12 },
      lightPoints: [{ x: 12, y: 11.5, r: 72, color: '#ffcf7d' }],
      description: 'Birthplace of California Cuisine on North Shattuck — warm redwood craftsman dining & lantern-lit garden.',
    },
    {
      id: 'cheese_board_bakery', name: 'Cheese Board Collective', shortName: 'Cheese Board', zone: 'gourmet_ghetto', category: 'shop',
      tx: 22, ty: 6, w: 7, h: 6, doorTile: { x: 25, y: 12 },
      lightPoints: [{ x: 25.5, y: 11.5, r: 68, color: '#ffd97a' }],
      description: 'Worker-owned North Shattuck legend serving one glorious daily sourdough pie alongside live sidewalk jazz!',
    },
    {
      id: 'cha_thai_tea', name: 'Cha Thai Tea', shortName: 'Cha Thai Tea', zone: 'gourmet_ghetto', category: 'shop',
      tx: 30, ty: 6, w: 6, h: 6, doorTile: { x: 33, y: 12 },
      lightPoints: [{ x: 33, y: 11.5, r: 58, color: '#ffcb77' }],
      description: 'Cult-favorite North Shattuck tea counter pouring rich, aromatic Thai iced tea & pandan lattes.',
    },
    {
      id: 'imm_thai', name: 'Imm Thai Street Food', shortName: 'Imm Thai', zone: 'downtown', category: 'shop',
      tx: 4, ty: 37, w: 6, h: 5, doorTile: { x: 7, y: 42 },
      lightPoints: [{ x: 7, y: 41.5, r: 58, color: '#ffcb6b' }],
      description: 'Bustling University Ave Thai street food right next door to Asha — pad see ew & crispy basil chicken!',
    },
    {
      id: 'asha_tea', name: 'Asha Tea House', shortName: 'Asha Tea', zone: 'downtown', category: 'shop',
      tx: 11, ty: 37, w: 6, h: 5, doorTile: { x: 14, y: 42 },
      lightPoints: [{ x: 14, y: 41.5, r: 58, color: '#ffd98a' }],
      description: 'Artisanal University Ave tea house famous for hand-whisked matcha & scratch-made honey boba.',
    },
    {
      id: 'marugame_udon', name: 'Marugame Udon', shortName: 'Marugame', zone: 'downtown', category: 'shop',
      tx: 22, ty: 37, w: 7, h: 5, doorTile: { x: 25, y: 42 },
      lightPoints: [{ x: 25.5, y: 41.5, r: 62, color: '#ffcf70' }],
      description: 'Steaming bowls of freshly pulled Sanuki udon & crispy tempura on Shattuck Ave.',
    },
    {
      id: 'teaspoon', name: 'Teaspoon', shortName: 'Teaspoon', zone: 'downtown', category: 'shop',
      tx: 30, ty: 37, w: 6, h: 5, doorTile: { x: 33, y: 42 },
      lightPoints: [{ x: 33, y: 41.5, r: 58, color: '#ffe5a3' }],
      description: 'Bright University Ave handcrafted boba & fruit tea shop beloved by afternoon campus commuters.',
    },
    {
      id: 'bart_plaza', name: 'Downtown Berkeley BART', shortName: 'BART Plaza', zone: 'downtown', category: 'transit',
      tx: 7, ty: 56, w: 8, h: 5, doorTile: { x: 11, y: 61 },
      lightPoints: [{ x: 11, y: 60, r: 78, color: '#8ad4ff' }],
      description: 'Downtown transit gateway — hop BART or AC Transit straight to Berkeley Bowl or Cheese Board Collective!',
    },
    {
      id: 'skydeck_tower', name: 'Berkeley SkyDeck Penthouse Tower', shortName: 'SkyDeck Tower', zone: 'downtown', category: 'startup',
      tx: 22, ty: 48, w: 7, h: 6, doorTile: { x: 25, y: 54 },
      lightPoints: [{ x: 25.5, y: 51, r: 84, color: '#9ee0ff' }],
      description: 'UC Berkeley’s flagship Downtown Shattuck startup accelerator penthouse — step inside your Studio HQ or pitch investors!',
    },
    {
      id: 'heytea', name: 'HEYTEA', shortName: 'HEYTEA', zone: 'downtown', category: 'shop',
      tx: 22, ty: 56, w: 6, h: 5, doorTile: { x: 25, y: 61 },
      lightPoints: [{ x: 25, y: 60.5, r: 58, color: '#fff0c8' }],
      description: 'Sleek Shattuck Ave fruit tea & cheese-foam hotspot always buzzing with Berkeley students.',
    },
    {
      id: 'bampfa', name: 'BAMPFA (Art Museum & Film Archive)', shortName: 'BAMPFA', zone: 'downtown', category: 'landmark',
      tx: 29, ty: 55, w: 8, h: 6, doorTile: { x: 33, y: 61 },
      lightPoints: [{ x: 33, y: 59.5, r: 78, color: '#ccecff' }],
      description: 'Sweeping stainless-steel Berkeley Art Museum & Pacific Film Archive right across Oxford St from campus!',
    },
    {
      id: 'ippudo', name: 'Ippudo Berkeley', shortName: 'Ippudo', zone: 'downtown', category: 'shop',
      tx: 4, ty: 68, w: 6, h: 5, doorTile: { x: 7, y: 73 },
      lightPoints: [{ x: 7, y: 72.5, r: 58, color: '#ffca72' }],
      description: 'Rich Hakata-style tonkotsu ramen and pork buns tucked right off Shattuck on Kala Bagai Way.',
    },
    {
      id: 'sliver_downtown', name: 'Sliver Pizzeria', shortName: 'Sliver', zone: 'downtown', category: 'shop',
      tx: 11, ty: 74, w: 6, h: 5, doorTile: { x: 14, y: 79 },
      lightPoints: [{ x: 14, y: 78.5, r: 58, color: '#ffd166' }],
      description: 'Daily vegetarian sourdough pizza served with legendary green sauce & live evening tunes.',
    },
    {
      id: 'jupiter', name: 'Jupiter', shortName: 'Jupiter', zone: 'downtown', category: 'shop',
      tx: 22, ty: 69, w: 8, h: 6, doorTile: { x: 25, y: 75 },
      lightPoints: [{ x: 24, y: 74.5, r: 74, color: '#ffb85c' }, { x: 28, y: 74.5, r: 74, color: '#ffb85c' }],
      description: 'Beloved Shattuck beer garden & wood-fired pizza patio with glowing fire pits and string lights.',
    },
    {
      id: 'toss_noodle', name: 'Toss Noodle Bar', shortName: 'Toss Noodle', zone: 'downtown', category: 'shop',
      tx: 31, ty: 74, w: 6, h: 5, doorTile: { x: 34, y: 79 },
      lightPoints: [{ x: 34, y: 78.5, r: 58, color: '#ffd480' }],
      description: 'Build-your-own wok-tossed Asian noodle & rice bowls right on South Shattuck Ave.',
    },
    {
      id: 'berkeley_bowl_market', name: 'Berkeley Bowl Original', shortName: 'Berkeley Bowl', zone: 'downtown', category: 'shop',
      tx: 7, ty: 102, w: 10, h: 7, doorTile: { x: 12, y: 109 },
      lightPoints: [{ x: 12, y: 108, r: 80, color: '#ffe099' }],
      description: 'World-famous Oregon St independent supermarket bursting with heirloom strawberries & legendary produce!',
    },

    // ================= WEST CAMPUS GATEWAY (3) =================
    {
      id: 'vlsb', name: 'Valley Life Sciences Building', shortName: 'VLSB', zone: 'west_campus', category: 'academic',
      tx: 46, ty: 36, w: 11, h: 7, doorTile: { x: 51, y: 43 },
      lightPoints: [{ x: 51.5, y: 41.5, r: 72, color: '#ffe09e' }],
      description: 'Art Deco biology landmark home to a full-size T. rex skeleton inside its glass atrium.',
    },
    {
      id: 'rsf_haas_pavilion', name: 'RSF & Haas Pavilion', shortName: 'RSF / Haas Pav.', zone: 'west_campus', category: 'athletics',
      tx: 43, ty: 86, w: 11, h: 7, doorTile: { x: 48, y: 93 },
      lightPoints: [{ x: 48.5, y: 92, r: 72, color: '#ffda85' }],
      description: 'Campus recreational gym and Golden Bears basketball arena anchoring southwest Berkeley.',
    },
    {
      id: 'zellerbach_hall', name: 'Zellerbach Hall', shortName: 'Zellerbach', zone: 'west_campus', category: 'event',
      tx: 58, ty: 92, w: 10, h: 7, doorTile: { x: 63, y: 99 },
      lightPoints: [{ x: 63, y: 98, r: 74, color: '#ffe29c' }],
      description: 'Lower Sproul performing arts auditorium hosting Cal Performances symphonies, dance & speaker series!',
    },

    // ================= CENTRAL CAMPUS & TRUE-TO-LIFE MEMORIAL GLADE (16) =================
    {
      id: 'cv_starr', name: 'C.V. Starr East Asian Library', shortName: 'C.V. Starr', zone: 'central_campus', category: 'library',
      tx: 82, ty: 30, w: 11, h: 6, doorTile: { x: 87, y: 36 },
      lightPoints: [{ x: 87.5, y: 35.5, r: 70, color: '#ffda8c' }],
      description: 'Warm limestone & bronze latticework library overlooking the northern slope of Memorial Glade.',
    },
    {
      id: 'moffitt_fsm', name: 'Moffitt Library & FSM Café', shortName: 'Moffitt & FSM', zone: 'central_campus', category: 'library',
      tx: 61, ty: 44, w: 9, h: 7, doorTile: { x: 70, y: 48 },
      lightPoints: [{ x: 69.5, y: 48, r: 70, color: '#ffd27d' }],
      description: 'Late-night undergrad study HQ paired with the sunny outdoor patio of Free Speech Movement Café.',
    },
    {
      id: 'california_hall', name: 'California Hall', shortName: 'California Hall', zone: 'central_campus', category: 'academic',
      tx: 63, ty: 59, w: 9, h: 6, doorTile: { x: 67, y: 65 },
      lightPoints: [{ x: 67.5, y: 64, r: 66, color: '#ffd888' }],
      description: 'John Galen Howard’s 1905 Beaux-Arts Sierra granite & terracotta landmark on the southwest edge of Memorial Glade.',
    },
    {
      id: 'doe_library', name: 'Doe Memorial Library', shortName: 'Doe Library', zone: 'central_campus', category: 'library',
      tx: 82, ty: 62, w: 12, h: 7, doorTile: { x: 88, y: 61 },
      lightPoints: [
        { x: 85, y: 65, r: 80, color: '#ffcb6b' },
        { x: 88, y: 64, r: 88, color: '#ffd47e' },
        { x: 91, y: 65, r: 80, color: '#ffcb6b' },
      ],
      description: 'Grand Beaux-Arts Sierra granite library overlooking the sweeping Memorial Glade lawn, glowing amber at night.',
    },
    {
      id: 'south_hall', name: 'South Hall', shortName: 'South Hall', zone: 'central_campus', category: 'landmark',
      tx: 97, ty: 63, w: 7, h: 6, doorTile: { x: 100, y: 69 },
      lightPoints: [{ x: 100.5, y: 68, r: 62, color: '#ffcf78' }],
      description: 'Oldest surviving UC Berkeley building (1873) — warm Victorian red brick & slate mansard roof.',
    },
    {
      id: 'campanile', name: 'Sather Tower (The Campanile)', shortName: 'Campanile', zone: 'central_campus', category: 'landmark',
      tx: 108, ty: 56, w: 5, h: 6, doorTile: { x: 110, y: 62 },
      lightPoints: [
        { x: 110.5, y: 54, r: 98, color: '#ffe08a' },
        { x: 110.5, y: 61.5, r: 70, color: '#ffcf70' },
      ],
      description: 'Iconic 307-ft Sierra granite bell tower with hourly carillon chimes & nesting Peregrine Falcons.',
    },
    {
      id: 'evans_hall', name: 'Evans Hall', shortName: 'Evans Hall', zone: 'central_campus', category: 'academic',
      tx: 105, ty: 37, w: 10, h: 7, doorTile: { x: 110, y: 44 },
      lightPoints: [{ x: 110, y: 43, r: 70, color: '#dce6f5' }],
      description: 'Monolithic brutalist math & stats tower — home of the legendary 8:00 AM Boring Lecture (and CAD daydreams!).',
    },
    {
      id: 'hearst_mining', name: 'Hearst Memorial Mining Building', shortName: 'Hearst Mining', zone: 'central_campus', category: 'landmark',
      tx: 119, ty: 29, w: 11, h: 6, doorTile: { x: 124, y: 35 },
      lightPoints: [{ x: 124.5, y: 34.5, r: 74, color: '#ffd27a' }],
      description: 'Photogenic Beaux-Arts triple arches & terracotta eaves facing the tranquil Mining Circle.',
    },
    {
      id: 'physics_hall', name: 'Physics Hall', shortName: 'Physics Hall', zone: 'central_campus', category: 'academic',
      tx: 129, ty: 44, w: 9, h: 6, doorTile: { x: 133, y: 50 },
      lightPoints: [{ x: 133.5, y: 49.5, r: 66, color: '#ffe099' }],
      description: 'Historic home of Berkeley physics, Oppenheimer’s lectures, and Nobel Laureate parking.',
    },
    {
      id: 'chemistry_plaza', name: 'Pimentel Hall & Chemistry Plaza', shortName: 'Chem Plaza', zone: 'central_campus', category: 'academic',
      tx: 120, ty: 56, w: 9, h: 6, doorTile: { x: 124, y: 62 },
      lightPoints: [{ x: 124.5, y: 61, r: 68, color: '#b8e8ff' }],
      description: 'Circular fluted concrete lecture dome celebrating the 16 periodic table elements discovered at Berkeley!',
    },
    {
      id: 'dwinelle_hall', name: 'Dwinelle Hall', shortName: 'Dwinelle Hall', zone: 'central_campus', category: 'academic',
      tx: 69, ty: 74, w: 11, h: 7, doorTile: { x: 74, y: 81 },
      lightPoints: [{ x: 74.5, y: 80, r: 70, color: '#ffd88a' }],
      description: 'Beloved humanities & language maze with split-level staircases that confuse even graduating seniors!',
    },
    {
      id: 'wheeler_hall', name: 'Wheeler Hall', shortName: 'Wheeler Hall', zone: 'central_campus', category: 'academic',
      tx: 93, ty: 76, w: 10, h: 6, doorTile: { x: 97, y: 82 },
      lightPoints: [{ x: 98, y: 81.5, r: 70, color: '#ffd480' }],
      description: 'Grand classical granite lecture hall immediately north of Sather Gate.',
    },
    {
      id: 'hertz_morrison', name: 'Morrison & Hertz Music Hall', shortName: 'Hertz Hall', zone: 'faculty_glade', category: 'landmark',
      tx: 110, ty: 74, w: 8, h: 5, doorTile: { x: 114, y: 79 },
      lightPoints: [{ x: 114, y: 78.5, r: 64, color: '#ffd994' }],
      description: 'Warm brick & timber concert hall tucked beside Faculty Glade where noon recitals drift through the redwoods.',
    },
    {
      id: 'faculty_club', name: 'The Faculty Club', shortName: 'Faculty Club', zone: 'faculty_glade', category: 'landmark',
      tx: 122, ty: 74, w: 8, h: 5, doorTile: { x: 125, y: 79 },
      lightPoints: [{ x: 126, y: 78.5, r: 64, color: '#ffc86e' }],
      description: 'Historic brown-shingle Bernard Maybeck redwood lodge tucked along serene Faculty Glade.',
    },
    {
      id: 'wurster_hall', name: 'Bauer Wurster Hall', shortName: 'Wurster Hall', zone: 'central_campus', category: 'academic',
      tx: 113, ty: 91, w: 9, h: 8, doorTile: { x: 117, y: 99 },
      lightPoints: [{ x: 117.5, y: 97, r: 72, color: '#ffd280' }],
      description: 'Iconic cantilevered brutalist College of Environmental Design tower glowing late with studio architecture models!',
    },
    {
      id: 'boalt_law', name: 'UC Berkeley Law (Boalt / Simon)', shortName: 'Berkeley Law', zone: 'central_campus', category: 'academic',
      tx: 126, ty: 91, w: 11, h: 7, doorTile: { x: 131, y: 98 },
      lightPoints: [{ x: 131.5, y: 97, r: 72, color: '#ffe0a3' }],
      description: 'Sunlit limestone & curved-glass law library complex anchoring the southeast corner of campus.',
    },

    // ================= SATHER GATE & SPROUL PLAZA (3) =================
    {
      id: 'sather_gate', name: 'Sather Gate', shortName: 'Sather Gate', zone: 'sproul', category: 'landmark',
      tx: 85, ty: 91, w: 7, h: 2, doorTile: { x: 88, y: 92 },
      passUnder: true,
      solidTiles: [{ x: 85, y: 91 }, { x: 91, y: 91 }],
      lightPoints: [
        { x: 85.5, y: 91.5, r: 74, color: '#ffe08a' },
        { x: 91.5, y: 91.5, r: 74, color: '#ffe08a' },
      ],
      description: 'Iconic patina-green bronze gateway spanning Strawberry Creek at the entrance to UC Berkeley.',
    },
    {
      id: 'mlk_union', name: 'MLK Jr. Student Union', shortName: 'MLK Union', zone: 'sproul', category: 'landmark',
      tx: 71, ty: 94, w: 9, h: 6, doorTile: { x: 80, y: 97 },
      lightPoints: [{ x: 79.5, y: 97, r: 68, color: '#ffd98a' }],
      description: 'Terraced student union bordering Sproul Plaza with study lounges and sunlit balconies.',
    },
    {
      id: 'sproul_hall', name: 'Sproul Hall', shortName: 'Sproul Hall', zone: 'sproul', category: 'landmark',
      tx: 96, ty: 94, w: 9, h: 7, doorTile: { x: 95, y: 97 },
      lightPoints: [{ x: 96.5, y: 97.5, r: 70, color: '#ffdb8a' }],
      description: 'Marble steps overlooking Upper Sproul Plaza — birthplace of the 1964 Free Speech Movement.',
    },

    // ================= NORTHSIDE & ENGINEERING (6) =================
    {
      id: 'stuffed_inn', name: 'Stuffed Inn', shortName: 'Stuffed Inn', zone: 'northside', category: 'shop',
      tx: 67, ty: 13, w: 6, h: 5, doorTile: { x: 70, y: 18 },
      lightPoints: [{ x: 70, y: 17.5, r: 58, color: '#ffd480' }],
      description: 'Classic Euclid Ave neighborhood deli piling up warm dutch-crunch sandwiches between engineering lectures.',
    },
    {
      id: 'lavals_pizza', name: "La Val's Pizza", shortName: "La Val's", zone: 'northside', category: 'shop',
      tx: 75, ty: 13, w: 7, h: 5, doorTile: { x: 78, y: 18 },
      lightPoints: [{ x: 78.5, y: 17.5, r: 60, color: '#ffbe6b' }],
      description: 'Berkeley’s longest-running restaurant (since 1951) serving classic Northside pies.',
    },
    {
      id: 'northside_cafe', name: 'Northside Café', shortName: 'Northside Café', zone: 'northside', category: 'shop',
      tx: 89, ty: 13, w: 7, h: 5, doorTile: { x: 92, y: 18 },
      lightPoints: [{ x: 92.5, y: 17.5, r: 58, color: '#ffd888' }],
      description: 'Cozy Euclid Ave fuel stop for breakfast burritos, pancakes, and pre-lecture coffee.',
    },
    {
      id: 'abes_cafe', name: "Abe's Cafe", shortName: "Abe's Cafe", zone: 'northside', category: 'shop',
      tx: 98, ty: 13, w: 6, h: 5, doorTile: { x: 101, y: 18 },
      lightPoints: [{ x: 101, y: 17.5, r: 58, color: '#ffd684' }],
      description: 'Sunny Northside breakfast & espresso nook beloved by Soda Hall night-owls.',
    },
    {
      id: 'soda_cory_jacobs', name: 'Soda / Cory / Jacobs Hall', shortName: 'Soda & Cory', zone: 'northside', category: 'academic',
      tx: 108, ty: 13, w: 12, h: 6, doorTile: { x: 114, y: 19 },
      lightPoints: [{ x: 114, y: 18, r: 74, color: '#cce8ff' }],
      description: 'Engineering & EECS Northside hub for CS 61A, robotics labs, and Jacobs Hall 3D-printing studios.',
    },
    {
      id: 'foothill_dorm', name: 'Foothill Student Housing', shortName: 'Foothill Dorm', zone: 'northside', category: 'dorm',
      tx: 146, ty: 13, w: 11, h: 6, doorTile: { x: 151, y: 19 },
      lightPoints: [{ x: 151.5, y: 18, r: 68, color: '#ffd07d' }],
      description: 'Wood-shingle hillside student residence halls nestled right beneath Charter Hill.',
    },

    // ================= EAST HILLSIDE, ATHLETICS, CASTLE, I-HOUSE & FRAT ROW (8) =================
    {
      id: 'greek_theatre', name: 'Hearst Greek Theatre', shortName: 'Greek Theatre', zone: 'east_hills', category: 'event',
      tx: 152, ty: 27, w: 13, h: 10, doorTile: { x: 151, y: 32 },
      lightPoints: [
        { x: 157, y: 31, r: 86, color: '#ffb8f0' },
        { x: 161, y: 32, r: 86, color: '#9ed6ff' },
      ],
      description: 'Classical semi-circular concrete amphitheater ringed by fragrant eucalyptus trees — Demo Day venue!',
    },
    {
      id: 'witter_soccer', name: 'Witter / Maxwell Soccer Field', shortName: 'Soccer Field', zone: 'east_hills', category: 'minigame',
      tx: 170, ty: 38, w: 18, h: 12, doorTile: { x: 169, y: 44 },
      lightPoints: [
        { x: 173, y: 40, r: 92, color: '#fff4c8' },
        { x: 185, y: 40, r: 92, color: '#fff4c8' },
      ],
      description: 'Lush striped emerald soccer pitch overlooking Strawberry Canyon — step up for Berkeley Soccer Showdown!',
    },
    {
      id: 'haas_business', name: 'Haas School of Business', shortName: 'Berkeley Haas', zone: 'east_hills', category: 'academic',
      tx: 149, ty: 54, w: 10, h: 8, doorTile: { x: 154, y: 62 },
      lightPoints: [{ x: 154, y: 61, r: 74, color: '#ffd684' }],
      description: 'Warm California timber, glass balconies, and lively courtyard across from Memorial Stadium.',
    },
    {
      id: 'memorial_stadium', name: 'California Memorial Stadium', shortName: 'Memorial Stadium', zone: 'east_hills', category: 'event',
      tx: 162, ty: 54, w: 20, h: 16, doorTile: { x: 161, y: 62 },
      lightPoints: [
        { x: 166, y: 57, r: 106, color: '#fff3c4' },
        { x: 178, y: 57, r: 106, color: '#fff3c4' },
        { x: 166, y: 67, r: 106, color: '#fff3c4' },
        { x: 178, y: 67, r: 106, color: '#fff3c4' },
      ],
      description: 'Beaux-Arts football bowl carved into the Berkeley Hills — watch a game or play Big Game vs. Stanford!',
    },
    {
      id: 'bowles_hall', name: 'Bowles Hall', shortName: 'Bowles Castle', zone: 'east_hills', category: 'dorm',
      tx: 164, ty: 74, w: 11, h: 7, doorTile: { x: 169, y: 81 },
      lightPoints: [{ x: 169.5, y: 79.5, r: 72, color: '#ffd680' }],
      description: 'Iconic 1928 Collegiate Gothic medieval stone castle residence hall right beside Memorial Stadium!',
    },
    {
      id: 'ihouse', name: 'International House (I-House)', shortName: 'I-House', zone: 'east_hills', category: 'dorm',
      tx: 150, ty: 88, w: 11, h: 8, doorTile: { x: 149, y: 92 },
      lightPoints: [{ x: 155.5, y: 92, r: 78, color: '#ffcf78' }],
      description: '1930 Spanish Colonial Revival landmark on Piedmont Ave crowned by its iconic colorful tiled dome.',
    },
    {
      id: 'piedmont_frat_row', name: 'Piedmont Ave Frat Row', shortName: 'Frat Row', zone: 'east_hills', category: 'landmark',
      tx: 150, ty: 102, w: 14, h: 8, doorTile: { x: 149, y: 106 },
      lightPoints: [{ x: 157, y: 108, r: 76, color: '#ffd98a' }],
      description: 'Historic Piedmont Ave Greek Row lined with Craftsman porches, neoclassical columns & game-day spirit!',
    },
    {
      id: 'hellman_tennis', name: 'Hellman / Channing Tennis Courts', shortName: 'Tennis Courts', zone: 'east_hills', category: 'minigame',
      tx: 167, ty: 102, w: 15, h: 11, doorTile: { x: 166, y: 107 },
      lightPoints: [
        { x: 170, y: 104, r: 88, color: '#fff3c4' },
        { x: 179, y: 104, r: 88, color: '#fff3c4' },
      ],
      description: 'Crisp Cal blue-and-green hardcourts — step onto the baseline for a playable Cal Tennis Match!',
    },

    // ================= SOUTHSIDE — BANCROFT, TELEGRAPH, DURANT, CHANNING, COLLEGE & DORMS (21) =================
    // Row 1 (Bancroft/Durant)
    {
      id: 'chicha_san_chen', name: 'Chicha San Chen (吃茶三千)', shortName: 'Chicha San Chen', zone: 'southside', category: 'shop',
      tx: 66, ty: 107, w: 6, h: 5, doorTile: { x: 69, y: 112 },
      lightPoints: [{ x: 69, y: 111.5, r: 60, color: '#ffd88a' }],
      description: 'Taiwanese teapresso boba house right off Sproul Plaza with freshly brewed mountain oolong.',
    },
    {
      id: 'yifang_tea', name: 'Yifang Taiwan Fruit Tea', shortName: 'Yifang Tea', zone: 'southside', category: 'shop',
      tx: 73, ty: 107, w: 6, h: 5, doorTile: { x: 76, y: 112 },
      lightPoints: [{ x: 76, y: 111.5, r: 58, color: '#ffd480' }],
      description: 'Bancroft & Durant favorite pouring signature fresh fruit tea & brown sugar pearl lattes.',
    },
    {
      id: 'blondies_pizza', name: "Blondie's Pizza", shortName: "Blondie's", zone: 'southside', category: 'shop',
      tx: 80, ty: 107, w: 6, h: 5, doorTile: { x: 83, y: 112 },
      lightPoints: [{ x: 83, y: 111.5, r: 58, color: '#ffcb6b' }],
      description: 'Generations-old walk-up Telegraph Ave slice window feeding hungry Bears right off campus!',
    },
    {
      id: 'ibs_cheesesteaks', name: "IB's Cheesesteaks", shortName: "IB's", zone: 'southside', category: 'shop',
      tx: 91, ty: 107, w: 6, h: 5, doorTile: { x: 94, y: 112 },
      lightPoints: [{ x: 94, y: 111.5, r: 60, color: '#ffc86e' }],
      description: 'Late-night Durant Ave legend for sizzling Philly cheesesteaks, Tiger Sauce & dirty fries!',
    },
    {
      id: 'gypsys', name: "Gypsy's Trattoria Italiana", shortName: "Gypsy's", zone: 'southside', category: 'shop',
      tx: 98, ty: 107, w: 6, h: 5, doorTile: { x: 101, y: 112 },
      lightPoints: [{ x: 101, y: 111.5, r: 58, color: '#ffca72' }],
      description: 'Legendary Durant Ave student staple for towering bowls of Godfather pasta & calzones.',
    },
    {
      id: 'top_dog', name: 'Top Dog', shortName: 'Top Dog', zone: 'southside', category: 'shop',
      tx: 105, ty: 107, w: 6, h: 5, doorTile: { x: 108, y: 112 },
      lightPoints: [{ x: 108, y: 111.5, r: 68, color: '#ffbb5c' }],
      description: 'Iconic 1966 Durant Ave wooden walk-up stand sizzling garlic franks & hot links late into the night!',
    },
    {
      id: 'artichoke_pizza', name: "Artichoke Basille's Pizza", shortName: 'Artichoke Pizza', zone: 'southside', category: 'shop',
      tx: 114, ty: 107, w: 6, h: 5, doorTile: { x: 117, y: 112 },
      lightPoints: [{ x: 117, y: 111.5, r: 60, color: '#ffd170' }],
      description: 'Massive late-night NY slices on Durant Ave famous for creamy artichoke-spinach pie!',
    },
    {
      id: 'caffe_strada', name: 'Caffe Strada', shortName: 'Caffe Strada', zone: 'southside', category: 'shop',
      tx: 121, ty: 107, w: 6, h: 5, doorTile: { x: 124, y: 112 },
      lightPoints: [{ x: 124, y: 111.5, r: 66, color: '#ffd684' }],
      description: 'Historic open-air corner coffeehouse wrapped in a flowering ivy-covered pergola patio.',
    },
    {
      id: 'freehouse', name: 'The Freehouse', shortName: 'The Freehouse', zone: 'southside', category: 'shop',
      tx: 131, ty: 107, w: 9, h: 6, doorTile: { x: 135, y: 113 },
      lightPoints: [{ x: 135.5, y: 112, r: 78, color: '#ffcf70' }],
      description: 'Historic Julia Morgan-era Tudor wood-shingle pub & string-lit garden patio right on Bancroft & College!',
    },

    // Row 2 (Durant/Channing/Telegraph)
    {
      id: 'dyar_med', name: "D'Yar Mediterranean", shortName: "D'Yar", zone: 'southside', category: 'shop',
      tx: 66, ty: 116, w: 6, h: 5, doorTile: { x: 69, y: 121 },
      lightPoints: [{ x: 69, y: 120.5, r: 58, color: '#ffd078' }],
      description: 'Quick Durant Ave shawarma wraps, warm pita & crispy falafel combo plates.',
    },
    {
      id: 'coffee_1951', name: '1951 Coffee Company', shortName: '1951 Coffee', zone: 'southside', category: 'shop',
      tx: 73, ty: 116, w: 6, h: 5, doorTile: { x: 76, y: 121 },
      lightPoints: [{ x: 76, y: 120.5, r: 58, color: '#ffe09c' }],
      description: 'Beloved Channing Way specialty coffee & matcha house with an inspiring refugee-training mission.',
    },
    {
      id: 'mezzo', name: 'Mezzo', shortName: 'Mezzo', zone: 'southside', category: 'shop',
      tx: 80, ty: 116, w: 6, h: 5, doorTile: { x: 83, y: 121 },
      lightPoints: [{ x: 83, y: 120.5, r: 58, color: '#ffd680' }],
      description: 'Beloved Telegraph Ave institution serving massive salads with poppyseed dressing & honey-wheat sandwiches.',
    },
    {
      id: 'amoeba_music', name: 'Amoeba Music', shortName: 'Amoeba Music', zone: 'southside', category: 'landmark',
      tx: 91, ty: 116, w: 7, h: 5, doorTile: { x: 94, y: 121 },
      lightPoints: [{ x: 94.5, y: 120.5, r: 72, color: '#ff8e72' }],
      description: 'Vibrant Telegraph Ave independent record store packed with vinyl crates, posters & Berkeley music history!',
    },
    {
      id: 'cal_gyro', name: 'Cal Gyro Mediterranean', shortName: 'Cal Gyro', zone: 'southside', category: 'shop',
      tx: 99, ty: 116, w: 6, h: 5, doorTile: { x: 102, y: 121 },
      lightPoints: [{ x: 102, y: 120.5, r: 58, color: '#ffd480' }],
      description: 'Classic late-night Durant chicken-and-rice platters drenched in famous white & red sauce.',
    },
    {
      id: 'bears_ramen', name: "Bear's Ramen House", shortName: "Bear's Ramen", zone: 'southside', category: 'shop',
      tx: 105, ty: 116, w: 6, h: 5, doorTile: { x: 108, y: 121 },
      lightPoints: [{ x: 108, y: 120.5, r: 58, color: '#ffca72' }],
      description: 'Cozy Durant Ave student ramen & sizzling kimchi fried rice staple.',
    },
    {
      id: 'bansho_ramen', name: 'BanSho Ramen', shortName: 'BanSho Ramen', zone: 'southside', category: 'shop',
      tx: 114, ty: 116, w: 6, h: 5, doorTile: { x: 117, y: 121 },
      lightPoints: [{ x: 117, y: 120.5, r: 58, color: '#ffd078' }],
      description: 'Warm lantern-lit Southside ramen & crispy karaage late-evening hangout.',
    },

    // Row 3 (Moe's Books + Southside Residence Halls along Channing/Haste)
    {
      id: 'unit3_dorm', name: 'Unit 3 Residence Hall', shortName: 'Unit 3 Dorm', zone: 'southside', category: 'dorm',
      tx: 53, ty: 125, w: 8, h: 6, doorTile: { x: 57, y: 131 },
      lightPoints: [{ x: 57, y: 129.5, r: 64, color: '#ffd382' }],
      description: 'Closest residence hall to Telegraph Ave, Sproul Plaza, and late-night Durant eats. Step inside Studio HQ or sleep!',
    },
    {
      id: 'blackwell_dorm', name: 'Blackwell Hall', shortName: 'Blackwell Hall', zone: 'southside', category: 'dorm',
      tx: 66, ty: 125, w: 8, h: 6, doorTile: { x: 70, y: 131 },
      lightPoints: [{ x: 70, y: 129.5, r: 66, color: '#ffe09c' }],
      description: 'Sleek contemporary Southside residence hall right off Durant & Dana.',
    },
    {
      id: 'moes_books', name: "Moe's Books", shortName: "Moe's Books", zone: 'southside', category: 'landmark',
      tx: 78, ty: 125, w: 7, h: 6, doorTile: { x: 81, y: 131 },
      lightPoints: [{ x: 81.5, y: 130, r: 68, color: '#ffd888' }],
      description: 'Iconic 4-story Telegraph Ave independent bookstore brimming with vintage paperbacks & Berkeley lore!',
    },
    {
      id: 'unit1_dorm', name: 'Unit 1 Residence Hall', shortName: 'Unit 1 Dorm', zone: 'southside', category: 'dorm',
      tx: 114, ty: 125, w: 10, h: 6, doorTile: { x: 118, y: 131 },
      lightPoints: [{ x: 119, y: 129.5, r: 68, color: '#ffd382' }],
      description: 'Classic Southside courtyard dorms along Haste & Bowditch.',
    },
    {
      id: 'unit2_dorm', name: 'Unit 2 Residence Hall', shortName: 'Unit 2 Dorm', zone: 'southside', category: 'dorm',
      tx: 132, ty: 125, w: 10, h: 6, doorTile: { x: 137, y: 131 },
      lightPoints: [{ x: 137, y: 129.5, r: 68, color: '#ffd382' }],
      description: 'Iconic Southside high-rise residence towers along College & Haste.',
    },
  ];

  // Stamp building collision footprints & rooftop buildingMask (for Spider-Bear!)
  for (const b of buildings) {
    if (b.passUnder) {
      if (Array.isArray(b.solidTiles)) {
        for (const st of b.solidTiles) {
          setColl(st.x, st.y, 1);
          buildingMask[idx(st.x, st.y)] = 1;
        }
      }
    } else {
      for (let y = b.ty; y < b.ty + b.h; y++) {
        for (let x = b.tx; x < b.tx + b.w; x++) {
          if (!inBounds(x, y)) continue;
          buildingMask[idx(x, y)] = 1;
          if (y > b.ty || paths[idx(x, y)] === PATH.NONE) {
            setColl(x, y, 1);
          }
        }
      }
    }
    setColl(b.doorTile.x, b.doorTile.y, 0);
  }

  // Micro-landmarks (11 special campus lore, startup & scenic landmarks)
  const landmarks = [
    {
      id: 'uc_seal', name: 'The Bronze UC Seal', shortName: 'UC Seal', zone: 'central_campus', category: 'lore',
      tx: 87, ty: 59, w: 2, h: 2, doorTile: { x: 88, y: 60 },
      walkable: true, triggerOnStep: true,
      description: 'Embedded bronze University Seal right in front of Doe Library on Memorial Glade’s stone edge — don’t step on it!',
    },
    {
      id: 'four_oh_ball', name: 'The 4.0 Ball', shortName: '4.0 Ball', zone: 'central_campus', category: 'lore',
      tx: 111, ty: 67, w: 2, h: 2, doorTile: { x: 111, y: 69 },
      walkable: false,
      lightPoints: [{ x: 112, y: 68, r: 46, color: '#ffe599' }],
      description: 'Polished granite sphere on the Campanile Esplanade — rub it for exam luck & to lift any UC Seal curse!',
    },
    {
      id: 'ludwigs_fountain', name: "Ludwig's Fountain", shortName: "Ludwig's Fountain", zone: 'sproul', category: 'landmark',
      tx: 81, ty: 98, w: 3, h: 3, doorTile: { x: 84, y: 99 },
      walkable: false,
      lightPoints: [{ x: 82.5, y: 99.5, r: 56, color: '#b4ecff' }],
      description: 'Sparkling tiered plaza fountain named for a beloved campus dog who loved splashing here.',
    },
    {
      id: 'founders_rock', name: "Founders' Rock", shortName: "Founders' Rock", zone: 'northside', category: 'lore',
      tx: 138, ty: 21, w: 4, h: 3, doorTile: { x: 139, y: 24 },
      walkable: false,
      description: 'Historic 1860 boulder where the founders looked out toward the Golden Gate and dedicated UC Berkeley.',
    },
    {
      id: 'nl_parking', name: 'Nobel Laureate ("NL") Parking', shortName: 'NL Parking', zone: 'central_campus', category: 'lore',
      tx: 129, ty: 51, w: 5, h: 2, doorTile: { x: 131, y: 52 },
      walkable: true,
      description: 'Reserved parking spots exclusively for UC Berkeley’s Nobel Prize winners — the ultimate campus flex!',
    },
    {
      id: 'big_c_hill', name: 'The Big "C" (Charter Hill)', shortName: 'The Big "C"', zone: 'east_hills', category: 'landmark',
      tx: 181, ty: 20, w: 5, h: 4, doorTile: { x: 183, y: 24 },
      walkable: false,
      lightPoints: [{ x: 183.5, y: 22, r: 84, color: '#ffd966' }],
      description: 'Giant golden concrete “C” overlooking all of Berkeley, the Bay, and the Golden Gate Bridge.',
    },
    {
      id: 'memorial_glade', name: 'Memorial Glade', shortName: 'Memorial Glade', zone: 'central_campus', category: 'landmark',
      tx: 87, ty: 47, w: 2, h: 2, doorTile: { x: 88, y: 48 },
      walkable: true,
      description: 'UC Berkeley’s sweeping unbroken emerald living room overlooking Doe Library & C.V. Starr.',
    },
    {
      id: 'eucalyptus_grove', name: 'Eucalyptus Grove & West Crescent', shortName: 'Eucalyptus Grove', zone: 'west_campus', category: 'landmark',
      tx: 52, ty: 61, w: 2, h: 2, doorTile: { x: 52, y: 63 },
      walkable: true,
      description: 'Tallest stand of hardwood trees in North America welcoming commuters from Downtown BART.',
    },
    {
      id: 'faculty_glade', name: 'Faculty Glade', shortName: 'Faculty Glade', zone: 'faculty_glade', category: 'landmark',
      tx: 118, ty: 80, w: 2, h: 2, doorTile: { x: 119, y: 82 },
      walkable: true,
      description: 'Peaceful redwood-and-oak meadow bisected by Strawberry Creek and mossy stone bridges.',
    },
    {
      id: 'sproul_booth', name: 'Your Sproul Launch Booth', shortName: 'Sproul Booth', zone: 'sproul', category: 'startup',
      tx: 86, ty: 95, w: 2, h: 1, doorTile: { x: 87, y: 96 },
      walkable: false,
      lightPoints: [{ x: 87, y: 95.5, r: 58, color: '#ffe182' }],
      description: 'Your very own Upper Sproul Plaza pop-up launch booth — pitch & sell handcrafted Berkeley creations directly to students!',
    },
    {
      id: 'skydeck_hq', name: 'Berkeley SkyDeck HQ Sign', shortName: 'SkyDeck HQ', zone: 'downtown', category: 'startup',
      tx: 15, ty: 57, w: 1, h: 1, doorTile: { x: 15, y: 58 },
      walkable: false,
      lightPoints: [{ x: 15.5, y: 57.5, r: 64, color: '#9ee0ff' }],
      description: 'Downtown Berkeley SkyDeck entrance right off BART Plaza — step inside your walkable Founder Studio HQ!',
    },
  ];

  for (const lm of landmarks) {
    if (!lm.walkable) {
      for (let y = lm.ty; y < lm.ty + lm.h; y++) {
        for (let x = lm.tx; x < lm.tx + lm.w; x++) {
          setColl(x, y, 1);
        }
      }
      if (lm.id === 'ludwigs_fountain') {
        setWater(lm.tx + 1, lm.ty + 1, WATER.FOUNTAIN);
      }
    }
    setColl(lm.doorTile.x, lm.doorTile.y, 0);
  }

  // ---------------------------------------------------------------------------
  // 5. PROPS, TREES, CANOPIES, LAMPPOSTS, BENCHES, POPPIES & SIGNPOSTS
  // ---------------------------------------------------------------------------
  const props = [];
  const occupiedPropTiles = new Set();
  const lowObstacleSet = new Set();

  const protectedTiles = new Set();
  const markProtected = (x, y, pad = 0) => {
    for (let dy = -pad; dy <= pad; dy++) {
      for (let dx = -pad; dx <= pad; dx++) {
        protectedTiles.add(`${x + dx},${y + dy}`);
      }
    }
  };

  const spawnTile = sliceSpawn();
  markProtected(spawnTile.x, spawnTile.y, 2);
  markProtected(89, 97, 1); // Chadwick Vance open spot on Upper Sproul!
  for (const b of buildings) {
    for (let y = b.ty - 1; y <= b.ty + b.h; y++) {
      for (let x = b.tx - 1; x <= b.tx + b.w; x++) {
        protectedTiles.add(`${x},${y}`);
      }
    }
    markProtected(b.doorTile.x, b.doorTile.y, 2);
  }
  for (const lm of landmarks) {
    for (let y = lm.ty - 1; y <= lm.ty + lm.h; y++) {
      for (let x = lm.tx - 1; x <= lm.tx + lm.w; x++) {
        protectedTiles.add(`${x},${y}`);
      }
    }
    markProtected(lm.doorTile.x, lm.doorTile.y, 1);
  }
  for (const br of bridges) {
    for (let y = br.y1 - 1; y <= br.y2 + 1; y++) {
      for (let x = br.x1 - 1; x <= br.x2 + 1; x++) {
        protectedTiles.add(`${x},${y}`);
      }
    }
  }

  function addProp(type, tx, ty, opts = {}) {
    if (!inBounds(tx, ty)) return false;
    const key = `${tx},${ty}`;
    if (occupiedPropTiles.has(key)) return false;
    const solid = opts.solid !== undefined ? opts.solid : (
      type.startsWith('tree_') || type === 'lamppost' || type === 'firepit' ||
      type === 'canopy_blue' || type === 'canopy_gold' || type === 'bench' ||
      type === 'bike_rack' || type === 'signpost' || type === 'cafe_table' || type === 'bush'
    );
    if (!opts.force) {
      if (water[idx(tx, ty)] !== WATER.NONE) return false;
      if (solid && collision[idx(tx, ty)] === 1) return false;
      if (solid && protectedTiles.has(key)) return false;
      if (solid && paths[idx(tx, ty)] !== PATH.NONE && !opts.allowOnPath) return false;
    }
    occupiedPropTiles.add(key);
    props.push({
      type,
      tx,
      ty,
      solid,
      lightRadius: opts.lightRadius || (type === 'lamppost' ? 76 : type === 'firepit' ? 88 : 0),
      lightColor: opts.lightColor || (type === 'firepit' ? '#ff9d42' : '#ffd87a'),
      variant: opts.variant !== undefined ? opts.variant : Math.floor(rand() * 3),
      label: opts.label || null,
    });
    if (solid) {
      setColl(tx, ty, 1);
      if (type === 'bush' || type === 'bench' || type === 'bike_rack' || type === 'signpost') {
        lowObstacleSet.add(key);
      }
    }
    return true;
  }

  // 1. Sproul Plaza Student Club Tabling Canopies (flanking Upper Sproul!)
  addProp('canopy_blue', 83, 94, { force: true, allowOnPath: true, label: 'CalSol Solar Car' });
  addProp('canopy_gold', 83, 96, { force: true, allowOnPath: true, label: 'ASUC Free Speech' });
  addProp('canopy_gold', 93, 94, { force: true, allowOnPath: true, label: 'Berkeley Boba Club' });
  addProp('canopy_blue', 93, 96, { force: true, allowOnPath: true, label: 'Cal Band & Spirit' });
  addProp('canopy_blue', 92, 99, { force: true, allowOnPath: true, label: 'CS 61A Study Group' });

  // 2. Pollarded London Plane Trees flanking Campanile Esplanade & Sather Road
  const planeTrees = [
    [106, 58], [106, 61], [106, 64], [114, 58], [114, 61], [114, 64],
    [84, 74], [84, 79], [84, 85], [91, 74], [91, 85],
  ];
  for (const [x, y] of planeTrees) addProp('tree_plane', x, y, { allowOnPath: true });

  // 3. Jupiter Beer Garden & The Freehouse string-lit patio fire pits & bistro tables!
  addProp('firepit', 23, 77, { force: true, allowOnPath: true });
  addProp('firepit', 28, 77, { force: true, allowOnPath: true });
  addProp('cafe_table', 22, 76, { force: true, allowOnPath: true });
  addProp('cafe_table', 29, 76, { force: true, allowOnPath: true });
  addProp('firepit', 139, 113, { force: true, allowOnPath: true }); // Freehouse cozy patio fire pit!

  // 4. Sunny Café Patio Tables
  const cafeTables = [
    [71, 45], [71, 50],       // Moffitt FSM Café patio
    [122, 112], [126, 112],   // Caffe Strada ivy pergola
    [132, 113], [138, 113],   // The Freehouse pub patio
    [81, 121], [85, 121],     // Mezzo Telegraph patio
    [16, 42], [29, 42],       // Asha & Marugame
    [24, 12], [28, 12],       // Cheese Board jazz sidewalk!
    [95, 18], [76, 18],       // Northside Café & La Val's
    [94, 128], [107, 128],    // Telegraph pocket park
  ];
  for (const [x, y] of cafeTables) addProp('cafe_table', x, y, { allowOnPath: true });

  // 5. Relaxed Picnic Blankets around the sweeping unbroken Memorial Glade & West Crescent (walkable!)
  const blankets = [
    [80, 44], [95, 44], [83, 52], [93, 52], [78, 49], [97, 49], // Memorial Glade sunny slope!
    [50, 59], [55, 63],                                         // West Crescent
    [120, 79],                                                  // Faculty Glade
  ];
  for (const [x, y] of blankets) addProp('picnic_blanket', x, y, { solid: false, force: true });

  // 6. Iconic Globe Lampposts (warm golden night glow across ALL 200x140 corridors!)
  const lampposts = [
    // Downtown Shattuck, Gourmet Ghetto, BART, BAMPFA & Berkeley Bowl
    [17, 11], [21, 11], [17, 25], [21, 25], [17, 40], [21, 40], [17, 54], [21, 54],
    [17, 63], [21, 63], [17, 74], [21, 74], [17, 88], [21, 88], [17, 108], [21, 108],
    [9, 63], [31, 63], [37, 43], [37, 63], [37, 83], [37, 103],
    // West Crescent, Eucalyptus Grove & Zellerbach
    [45, 64], [52, 66], [59, 73], [60, 54], [55, 43], [54, 94], [69, 99],
    // Sather Gate, Sproul Plaza & Sather Road
    [83, 92], [93, 92], [85, 100], [91, 100], [84, 83], [91, 83], [84, 71], [91, 71],
    // Memorial Glade rim, Doe, Campanile, Evans, Chem & Mining Circle
    [77, 59], [96, 59], [77, 37], [98, 37], [105, 67], [115, 67],
    [118, 39], [130, 39], [118, 63], [131, 63], [104, 46], [138, 51],
    // Faculty Glade, Hertz, Wurster & Boalt Law
    [108, 82], [122, 82], [134, 82], [112, 100], [125, 100], [138, 100],
    // Northside & Foothill
    [66, 21], [76, 21], [88, 21], [105, 21], [122, 21], [136, 21], [148, 21], [159, 21],
    // Gayley, Piedmont, Greek Theatre, Soccer, Haas, Stadium, Bowles, I-House, Frat Row, Tennis & Big C
    [144, 34], [144, 52], [144, 70], [144, 92], [144, 108], [144, 124],
    [160, 58], [160, 66], [165, 82], [166, 106], [168, 44], [179, 25], [187, 25],
    // Southside (Bancroft, Durant, Channing, Telegraph, College, Haste)
    [60, 102], [74, 102], [98, 102], [118, 102], [134, 102],
    [62, 113], [85, 113], [97, 113], [113, 113], [130, 113], [141, 113],
    [62, 122], [85, 122], [98, 122], [113, 122], [129, 122],
    [62, 132], [85, 132], [91, 132], [113, 132], [130, 132],
    // Civic Center Park
    [22, 93], [30, 93],
  ];
  for (const [x, y] of lampposts) addProp('lamppost', x, y, { allowOnPath: true });

  // 7. Cozy Wooden Benches, Bike Racks & Directional Signposts
  const benches = [
    [82, 59], [93, 59], [83, 37], [93, 37], [107, 68], [114, 68], // Glade rim & Campanile
    [49, 63], [55, 65], [114, 81], [126, 81],                     // Crescent & Faculty Glade
    [13, 63], [22, 97], [30, 97],                                 // BART & Civic Park
    [97, 125], [103, 125], [180, 26], [186, 26],                  // Telegraph park & Big C lookout
    [165, 46], [165, 110],                                        // Soccer & Tennis spectator benches!
  ];
  for (const [x, y] of benches) addProp('bench', x, y, { allowOnPath: true });

  const bikeRacks = [
    [16, 61], [48, 43], [70, 51], [81, 69], [107, 20], [54, 93], [150, 62], [65, 131], [34, 62],
  ];
  for (const [x, y] of bikeRacks) addProp('bike_rack', x, y, { allowOnPath: true });

  const signposts = [
    [42, 64, '← Downtown BART & BAMPFA · Campus →'],
    [84, 90, '↑ Sather Gate · Memorial Glade'],
    [104, 69, '↑ Campanile · 4.0 Ball →'],
    [143, 25, '↑ Foothill · Big "C" & Greek Theatre →'],
    [90, 106, '↓ Telegraph Ave · Top Dog · Freehouse →'],
    [148, 63, '→ Memorial Stadium · Tennis · Soccer'],
    [21, 17, '↑ Gourmet Ghetto · Cheese Board · Chez Panisse'],
  ];
  for (const [x, y, label] of signposts) addProp('signpost', x, y, { allowOnPath: true, label });

  // 8. Signature Tree Groves (Blue-Gum Eucalyptus, Coast Redwoods, Coast Live Oaks)
  // World Perimeter Lush Woodland Frame
  for (let x = 0; x < MAP_W; x++) {
    setColl(x, 0, 1); setColl(x, 1, 1);
    setColl(x, MAP_H - 1, 1); setColl(x, MAP_H - 2, 1);
    if (x % 3 === 0) {
      addProp(x > 135 ? 'tree_eucalyptus' : 'tree_oak', x, 1, { force: true });
      addProp(x < 48 ? 'tree_redwood' : 'tree_oak', x, MAP_H - 2, { force: true });
    }
  }
  for (let y = 2; y < MAP_H - 2; y++) {
    setColl(0, y, 1); setColl(1, y, 1);
    setColl(MAP_W - 1, y, 1); setColl(MAP_W - 2, y, 1);
    if (y % 3 === 0) {
      addProp('tree_oak', 1, y, { force: true });
      addProp(y < 70 ? 'tree_eucalyptus' : 'tree_oak', MAP_W - 2, y, { force: true });
    }
  }

  function scatterGrove(x1, y1, x2, y2, treeType, count, minSpacing = 3) {
    let placed = 0;
    let attempts = 0;
    while (placed < count && attempts < count * 12) {
      attempts++;
      const tx = Math.floor(x1 + rand() * (x2 - x1 + 1));
      const ty = Math.floor(y1 + rand() * (y2 - y1 + 1));
      if (!inBounds(tx, ty)) continue;
      if (inGladeBowl(tx, ty, 1.5)) continue; // Keep sweeping Memorial Glade bowl 100% open & sun-drenched!
      if (paths[idx(tx, ty)] !== PATH.NONE || water[idx(tx, ty)] !== WATER.NONE) continue;
      if (ground[idx(tx, ty)] === GROUND.STADIUM_TURF) continue;
      if (protectedTiles.has(`${tx},${ty}`)) continue;
      let tooClose = false;
      for (let dy = -minSpacing + 1; dy < minSpacing && !tooClose; dy++) {
        for (let dx = -minSpacing + 1; dx < minSpacing; dx++) {
          if (occupiedPropTiles.has(`${tx + dx},${ty + dy}`)) {
            tooClose = true;
            break;
          }
        }
      }
      if (tooClose) continue;
      if (addProp(treeType, tx, ty)) placed++;
    }
  }

  // Iconic Eucalyptus Grove & West Crescent
  scatterGrove(42, 48, 63, 83, 'tree_eucalyptus', 32, 3);
  // Greek Theatre, Charter Hill & East Berkeley Hills Eucalyptus + Oaks
  scatterGrove(150, 18, 196, 52, 'tree_eucalyptus', 44, 3);
  scatterGrove(150, 72, 196, 136, 'tree_oak', 54, 3);
  // Faculty Glade & Strawberry Creek Coast Redwoods!
  scatterGrove(106, 72, 143, 90, 'tree_redwood', 24, 3);
  scatterGrove(60, 70, 82, 89, 'tree_redwood', 14, 3);
  scatterGrove(42, 26, 79, 41, 'tree_redwood', 20, 3);
  // Campus perimeter oaks (never inside Memorial Glade bowl!)
  scatterGrove(96, 26, 142, 68, 'tree_oak', 26, 3);
  // Northside & Foothill wooded hillside
  scatterGrove(42, 3, 66, 20, 'tree_oak', 22, 3);
  scatterGrove(122, 3, 196, 20, 'tree_redwood', 38, 3);
  // NW Ohlone Greenway & Gourmet Ghetto greenery + SW Civic Center Park & Berkeley Bowl rim
  scatterGrove(3, 17, 36, 35, 'tree_oak', 26, 3);
  scatterGrove(3, 88, 36, 136, 'tree_redwood', 22, 3);
  scatterGrove(3, 88, 49, 136, 'tree_oak', 28, 3);
  // Southside cozy greenery
  scatterGrove(42, 106, 52, 136, 'tree_oak', 12, 3);
  scatterGrove(92, 125, 110, 131, 'tree_oak', 4, 3);

  // 9. California Golden Poppies, Lavender, Garden Shrubs & Ground Decor!
  for (let y = 2; y < MAP_H - 2; y++) {
    for (let x = 2; x < MAP_W - 2; x++) {
      if (paths[idx(x, y)] !== PATH.NONE || water[idx(x, y)] !== WATER.NONE || collision[idx(x, y)] === 1) continue;
      if (ground[idx(x, y)] === GROUND.STADIUM_TURF) continue;
      if (protectedTiles.has(`${x},${y}`)) continue;

      const r = rand();
      const nearHill = elevation[idx(x, y)] >= 1;
      const inGlade = inGladeBowl(x, y, 0.4);

      if (inGlade) {
        // Keep Memorial Glade clean, velvety, sun-dappled emerald lawn (soft clover only, zero clutter!)
        if (r < 0.05) setDecor(x, y, DECOR.CLOVER);
        continue;
      }

      if (nearHill && r < 0.085) {
        addProp('poppies', x, y, { solid: false });
        setDecor(x, y, DECOR.POPPY_PATCH);
      } else if (r < 0.025) {
        addProp('poppies', x, y, { solid: false });
      } else if (r < 0.04) {
        addProp('lavender', x, y, { solid: false });
      } else if (r < 0.052) {
        addProp('bush', x, y, { solid: true });
      } else if (r < 0.11) {
        setDecor(x, y, DECOR.CLOVER);
      } else if (r < 0.145) {
        setDecor(x, y, DECOR.WILDFLOWER);
      } else if (r < 0.18 && (x >= 106 && x <= 143 && y >= 72 && y <= 90)) {
        setDecor(x, y, DECOR.SHADE_FERN);
      } else if (r < 0.20) {
        setDecor(x, y, DECOR.PEBBLES);
      }
    }
  }

  // Dedicated vibrant California Poppy accents at iconic viewpoints
  const poppySpots = [
    [179, 22], [180, 23], [186, 22], [187, 23], [182, 26], [184, 26], // Big C Charter Hill!
    [84, 93], [92, 93], [79, 90], [94, 90],                           // Sather Gate banks
    [49, 58], [55, 59], [52, 65],                                     // West Crescent
    [74, 41], [102, 41], [75, 55], [101, 55],                         // Memorial Glade outer corners
    [116, 82], [128, 84],                                             // Faculty Glade
    [22, 91], [30, 97], [10, 12], [29, 12],                           // Civic Park & Gourmet Ghetto!
  ];
  for (const [x, y] of poppySpots) {
    if (inBounds(x, y) && paths[idx(x, y)] === PATH.NONE && water[idx(x, y)] === WATER.NONE) {
      addProp('poppies', x, y, { solid: false });
    }
  }

  // Final safety pass: guarantee spawnTile, Sather Gate walkway, and ALL doorTiles are 100% unblocked!
  for (let y = 88; y <= 94; y++) {
    for (let x = 86; x <= 90; x++) {
      setColl(x, y, 0);
    }
  }
  // T3: guarantee the contract spawn tile (and its door-side tile) is 100% unblocked
  setColl(spawnTile.x, spawnTile.y, 0);
  setColl(spawnTile.x + 1, spawnTile.y, 0);
  for (const b of buildings) setColl(b.doorTile.x, b.doorTile.y, 0);
  for (const lm of landmarks) setColl(lm.doorTile.x, lm.doorTile.y, 0);

  // Build unified fast lookup map of all 84 locations (73 buildings + 11 landmarks)
  const locationMap = new Map();
  for (const b of buildings) locationMap.set(b.id, { kind: 'building', ...b });
  for (const lm of landmarks) locationMap.set(lm.id, { kind: 'landmark', ...lm });

  // Precompute rooftop web-swing anchors for Spider-Bear parkour!
  const roofAnchors = buildings.map((b) => ({
    x: (b.tx + b.w * 0.5) * TILE_SIZE,
    y: (b.ty + Math.min(2, b.h * 0.45)) * TILE_SIZE,
    centerX: (b.tx + b.w * 0.5) * TILE_SIZE,
    centerY: (b.ty + b.h * 0.5) * TILE_SIZE,
    buildingId: b.id,
    name: b.shortName || b.name,
  }));

  // ---------------------------------------------------------------------------
  // 6. QUERY HELPERS
  // ---------------------------------------------------------------------------
  function getZoneAt(tx, ty) {
    const x = Math.floor(tx);
    const y = Math.floor(ty);
    if (x >= 68 && x <= 108 && y >= 89 && y <= 103) return ZONES.sproul;
    if (x >= 107 && x <= 144 && y >= 72 && y <= 89) return ZONES.faculty_glade;
    if (x <= 38 && y <= 24) return ZONES.gourmet_ghetto;
    if (x <= 40) return ZONES.downtown;
    if (y <= 24 && x <= 165) return ZONES.northside;
    if (x >= 145) return ZONES.east_hills;
    if (y >= 104) return ZONES.southside;
    if (x <= 67) return ZONES.west_campus;
    return ZONES.central_campus;
  }

  function isTileBlocked(tx, ty) {
    const x = Math.floor(tx);
    const y = Math.floor(ty);
    if (!inBounds(x, y)) return true;
    return collision[idx(x, y)] === 1;
  }

  function isBuildingTile(tx, ty) {
    const x = Math.floor(tx);
    const y = Math.floor(ty);
    if (!inBounds(x, y)) return false;
    return buildingMask[idx(x, y)] === 1;
  }

  // Returns true if pixel position is blocked ONLY by a low jumpable obstacle (bush/bench/creek, NOT building/world wall)
  function isLowObstacle(px, py, radius = 4) {
    const tx = Math.floor(px / TILE_SIZE);
    const ty = Math.floor(py / TILE_SIZE);
    if (tx <= 1 || ty <= 1 || tx >= MAP_W - 2 || ty >= MAP_H - 2) return false;
    if (buildingMask[idx(tx, ty)] === 1) return false;
    if (water[idx(tx, ty)] !== WATER.NONE) return true;
    if (lowObstacleSet.has(`${tx},${ty}`)) return true;
    return false;
  }

  // Spider-Bear rooftop web-sling anchor finder
  function getNearestRoofAnchor(px, py, maxDist = 280, dirVec = null) {
    let best = null;
    let bestScore = Infinity;

    for (let i = 0; i < roofAnchors.length; i++) {
      const a = roofAnchors[i];
      const dx = a.centerX - px;
      const dy = a.centerY - py;
      const dist = Math.hypot(dx, dy);
      if (dist < 18 || dist > maxDist) continue;

      let score = dist;
      if (dirVec && (Math.abs(dirVec.dx) > 0.1 || Math.abs(dirVec.dy) > 0.1)) {
        const dot = (dx * dirVec.dx + dy * dirVec.dy) / Math.max(1, dist);
        // Strongly favor buildings in front of the player when web-swinging!
        score -= dot * 95;
      }
      if (score < bestScore) {
        bestScore = score;
        best = { x: a.centerX, y: a.y, landX: a.centerX, landY: a.centerY, buildingId: a.buildingId, name: a.name, dist };
      }
    }
    return best;
  }

  function isBlocked(px, py, radius = 5) {
    const points = [
      [px - radius, py - radius],
      [px + radius, py - radius],
      [px - radius, py + radius],
      [px + radius, py + radius],
      [px, py],
    ];
    for (const [cx, cy] of points) {
      const tx = Math.floor(cx / TILE_SIZE);
      const ty = Math.floor(cy / TILE_SIZE);
      if (isTileBlocked(tx, ty)) return true;
    }
    return false;
  }

  function getTileAt(tx, ty) {
    const x = Math.floor(tx);
    const y = Math.floor(ty);
    if (!inBounds(x, y)) {
      return { tx: x, ty: y, ground: GROUND.GRASS, path: PATH.NONE, water: WATER.NONE, decor: DECOR.NONE, blocked: true, elevation: 0, zone: ZONES.central_campus };
    }
    const i = idx(x, y);
    return {
      tx: x,
      ty: y,
      ground: ground[i],
      path: paths[i],
      water: water[i],
      decor: decor[i],
      blocked: collision[i] === 1,
      elevation: elevation[i],
      zone: getZoneAt(x, y),
    };
  }

  function getLocationById(id) {
    return locationMap.get(id) || null;
  }

  function findNearestWalkableTile(tx, ty) {
    const sx = Math.max(2, Math.min(MAP_W - 3, Math.round(tx)));
    const sy = Math.max(2, Math.min(MAP_H - 3, Math.round(ty)));
    if (!isTileBlocked(sx, sy)) return { x: sx, y: sy };
    for (let r = 1; r <= 14; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const nx = sx + dx;
          const ny = sy + dy;
          if (nx >= 2 && ny >= 2 && nx < MAP_W - 2 && ny < MAP_H - 2 && !isTileBlocked(nx, ny)) {
            return { x: nx, y: ny };
          }
        }
      }
    }
    return { x: spawnTile.x, y: spawnTile.y };
  }

  function getInteractableNear(px, py, dir = 'down', maxDist = 34) {
    const dirOffsets = {
      up: { x: 0, y: -10 },
      down: { x: 0, y: 10 },
      left: { x: -10, y: 0 },
      right: { x: 10, y: 0 },
    };
    const off = dirOffsets[dir] || { x: 0, y: 0 };
    const probeX = px + off.x;
    const probeY = py + off.y;

    let best = null;
    let bestScore = Infinity;

    const consider = (kind, item) => {
      const doorPx = (item.doorTile.x + 0.5) * TILE_SIZE;
      const doorPy = (item.doorTile.y + 0.5) * TILE_SIZE;
      const dDoor = Math.hypot(probeX - doorPx, probeY - doorPy);
      const dPlayerDoor = Math.hypot(px - doorPx, py - doorPy);

      const bx1 = item.tx * TILE_SIZE;
      const by1 = item.ty * TILE_SIZE;
      const bx2 = (item.tx + item.w) * TILE_SIZE;
      const by2 = (item.ty + item.h) * TILE_SIZE;
      const clampedX = Math.max(bx1, Math.min(bx2, probeX));
      const clampedY = Math.max(by1, Math.min(by2, probeY));
      const dBox = Math.hypot(probeX - clampedX, probeY - clampedY);

      const effectiveDist = Math.min(dDoor, dPlayerDoor, dBox + 10);
      if (effectiveDist <= maxDist && effectiveDist < bestScore) {
        bestScore = effectiveDist;
        best = {
          kind,
          id: item.id,
          data: item,
          dist: effectiveDist,
          x: doorPx,
          y: doorPy,
        };
      }
    };

    for (const lm of landmarks) consider('landmark', lm);
    for (const b of buildings) consider('building', b);

    return best;
  }

  return {
    width: MAP_W,
    height: MAP_H,
    tileSize: TILE_SIZE,
    ground,
    paths,
    water,
    decor,
    collision,
    elevation,
    buildings,
    landmarks,
    props,
    zones: ZONES,
    spawnTile,
    creekPoints,
    gladeOval,
    roofAnchors,
    getZoneAt,
    isBlocked,
    isTileBlocked,
    isBuildingTile,
    isLowObstacle,
    getNearestRoofAnchor,
    getInteractableNear,
    getLocationById,
    getTileAt,
    findNearestWalkableTile,
  };
}
