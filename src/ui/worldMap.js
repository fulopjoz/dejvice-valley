// Berkeley Valley — Interactive Illustrated Parchment World Map ([M]) — 200x140 Mega-Expansion
// Pre-bakes a gorgeous Stardew-style miniature cartography canvas directly from worldMap (73 buildings,
// 11 landmarks, true-to-life sweeping oval Memorial Glade, Gourmet Ghetto, Berkeley Bowl, Sports Courts),
// layered with live pulsing Player pin, Oski golden bear pin, active quest '!' beacons,
// Online Multiplayer Peer & CTF Flag pins, hover tooltips, and Bear Transit Fast Travel!

import { TILE_TYPES, TILE_SIZE, ZONES } from '../config.js';
import { getActiveQuests } from '../gameplay/quests.js';
import { zoneName, locName } from '../nameAdapters.js';

const { GROUND, PATH, WATER } = TILE_TYPES;
const SCALE = 4; // 200*4 = 800, 140*4 = 560 crisp illustrated cartography canvas

const CATEGORY_LABELS = {
  shop: 'Food & Boba',
  transit: 'BART Transit',
  academic: 'Lecture Hall',
  library: 'Library & Study',
  dorm: 'Residence Hall & Studio HQ',
  event: 'Cal Event Venue',
  athletics: 'Athletics & Sports',
  culture: 'Arts & Culture',
  startup: 'Founder Startup HQ',
  landmark: 'Campus Landmark',
};

function buildingRoofColor(b) {
  switch (b.id) {
    case 'sather_gate':
      return { roof: '#5a9a82', trim: '#386352', accent: '#fdb515' };
    case 'campanile':
      return { roof: '#f0eadc', trim: '#7c7365', accent: '#fdb515' };
    case 'doe_library':
    case 'wheeler_hall':
    case 'california_hall':
    case 'cv_starr':
      return { roof: '#d46d46', trim: '#8c3e22', accent: '#ebe4d5' };
    case 'south_hall':
      return { roof: '#a84734', trim: '#4b5563', accent: '#d69978' };
    case 'hearst_mining':
      return { roof: '#c45633', trim: '#75311c', accent: '#e6dfd0' };
    case 'memorial_stadium':
      return { roof: '#b5afa2', trim: '#6e6a62', accent: '#44a846' };
    case 'greek_theatre':
      return { roof: '#d6cfc2', trim: '#827b6e', accent: '#b89f6b' };
    case 'bart_plaza':
      return { roof: '#1d65a8', trim: '#003262', accent: '#fdb515' };
    case 'skydeck_tower':
      return { roof: '#1c5b99', trim: '#003262', accent: '#fdb515' };
    case 'bampfa':
      return { roof: '#cfd6de', trim: '#6d7885', accent: '#f2f6fa' };
    case 'freehouse':
      return { roof: '#7c4828', trim: '#472512', accent: '#f2e4c4' };
    case 'bowles_hall':
      return { roof: '#8f949c', trim: '#4e545c', accent: '#c7ccd4' };
    case 'ihouse':
      return { roof: '#e6d8be', trim: '#9c7852', accent: '#d97a3a' };
    case 'wurster_hall':
    case 'evans_hall':
    case 'dwinelle_hall':
      return { roof: '#b8b0a2', trim: '#736c61', accent: '#dfd7c8' };
    case 'amoeba_music':
      return { roof: '#d43f35', trim: '#781d18', accent: '#ffd652' };
    case 'moes_books':
      return { roof: '#346e4c', trim: '#1d422c', accent: '#f0d89c' };
    case 'berkeley_bowl_market':
      return { roof: '#4c9e47', trim: '#285e25', accent: '#ff9d2e' };
    case 'chez_panisse':
    case 'faculty_club':
    case 'foothill_dorm':
      return { roof: '#8c5533', trim: '#54301a', accent: '#c98a52' };
    case 'cheese_board_bakery':
      return { roof: '#d99126', trim: '#7d4d0e', accent: '#fff0b3' };
    case 'hellman_tennis':
      return { roof: '#2466a8', trim: '#1a4978', accent: '#4db55c' };
    case 'witter_soccer':
      return { roof: '#3ca342', trim: '#256b29', accent: '#ffffff' };
    default:
      break;
  }
  switch (b.category) {
    case 'shop':
      return { roof: '#d97a3a', trim: '#7c3c18', accent: '#ffe18c' };
    case 'dorm':
      return { roof: '#8e735b', trim: '#543d2d', accent: '#f7d694' };
    case 'academic':
    case 'library':
      return { roof: '#c76846', trim: '#783823', accent: '#e8e0d0' };
    case 'athletics':
      return { roof: '#1d568c', trim: '#003262', accent: '#fdb515' };
    case 'culture':
      return { roof: '#7c5aa8', trim: '#473066', accent: '#f7de9c' };
    default:
      return { roof: '#b88c5c', trim: '#6e4c2a', accent: '#f0dec0' };
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildStaticIllustratedMap(worldMap) {
  const W = worldMap.width * SCALE;
  const H = worldMap.height * SCALE;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // 1. Base meadow wash
  ctx.fillStyle = '#7bb84d';
  ctx.fillRect(0, 0, W, H);

  // 2. Tile-by-tile cartography terrain, paths, elevation & water
  for (let ty = 0; ty < worldMap.height; ty++) {
    for (let tx = 0; tx < worldMap.width; tx++) {
      const i = ty * worldMap.width + tx;
      const g = worldMap.ground[i];
      const p = worldMap.paths[i];
      const w = worldMap.water[i];
      const elev = worldMap.elevation[i];

      let color = '#76b547';
      if (g === GROUND.GRASS_LUSH) color = '#68a840';
      else if (g === GROUND.GRASS_CLOVER) color = '#84c253';
      else if (g === GROUND.HILL_GRASS) color = elev >= 2 ? '#98bf52' : '#85b34c';
      else if (g === GROUND.STADIUM_TURF) color = tx % 2 === 0 ? '#3fa142' : '#4cb34e';
      else if (g === GROUND.SOIL) color = '#b88f5a';

      if (elev >= 1 && g !== GROUND.STADIUM_TURF && p === PATH.NONE && w === WATER.NONE) {
        if (tx > 0 && worldMap.elevation[i - 1] < elev) {
          color = '#658f38';
        }
      }

      if (p !== PATH.NONE) {
        if (p === PATH.DIRT_PATH) color = '#d6b078';
        else if (p === PATH.COBBLE) color = '#c7bcab';
        else if (p === PATH.BRICK_PLAZA) color = '#c78366';
        else if (p === PATH.GRANITE_PLAZA) color = '#dfd7c8';
        else if (p === PATH.ASPHALT) color = '#585d69';
        else if (p === PATH.SIDEWALK) color = '#cfc6b6';
        else if (p === PATH.CROSSWALK_H || p === PATH.CROSSWALK_V) color = '#dcd6ca';
        else if (p === PATH.BRIDGE) color = '#a86b3a';
        else if (p === PATH.STAIRS) color = '#c9b99d';
      }

      if (w !== WATER.NONE) {
        color = w === WATER.FOUNTAIN ? '#74cef0' : '#4a9ec9';
      }

      ctx.fillStyle = color;
      ctx.fillRect(tx * SCALE, ty * SCALE, SCALE, SCALE);

      if (w === WATER.CREEK && (tx + ty) % 5 === 0) {
        ctx.fillStyle = '#8ad7f5';
        ctx.fillRect(tx * SCALE + 1, ty * SCALE + 1, 2, 1);
      }
    }
  }

  // 2b. True-to-Life Sweeping Oval Memorial Glade Accent
  if (worldMap.gladeOval) {
    const { cx, cy, rx, ry } = worldMap.gladeOval;
    const gx = cx * SCALE;
    const gy = cy * SCALE;
    const grx = rx * SCALE;
    const gry = ry * SCALE;

    // Warm granite perimeter ring
    ctx.strokeStyle = '#dfd7c8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(gx, gy, grx + 2, gry + 2, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Unbroken sunlit emerald lawn bowl
    const gladeGrad = ctx.createRadialGradient(gx, gy - gry * 0.25, 4, gx, gy, grx);
    gladeGrad.addColorStop(0, '#78c94d');
    gladeGrad.addColorStop(0.7, '#5fae3f');
    gladeGrad.addColorStop(1, '#4c9433');
    ctx.fillStyle = gladeGrad;
    ctx.beginPath();
    ctx.ellipse(gx, gy, grx, gry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Soft miniature tree canopy clusters
  if (Array.isArray(worldMap.props)) {
    for (const prop of worldMap.props) {
      if (!prop || !prop.type) continue;
      const cx = (prop.tx + 0.5) * SCALE;
      const cy = (prop.ty + 0.5) * SCALE;
      if (prop.type === 'tree_oak') {
        ctx.fillStyle = 'rgba(42, 78, 38, 0.85)';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5c9c4a';
        ctx.beginPath();
        ctx.arc(cx - 0.8, cy - 0.8, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.type === 'tree_eucalyptus') {
        ctx.fillStyle = 'rgba(62, 108, 92, 0.88)';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7bb09a';
        ctx.beginPath();
        ctx.arc(cx - 0.8, cy - 0.8, 2.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.type === 'tree_redwood') {
        ctx.fillStyle = 'rgba(34, 72, 46, 0.9)';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#478f56';
        ctx.beginPath();
        ctx.arc(cx - 0.6, cy - 0.8, 2.0, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.type === 'tree_plane') {
        ctx.fillStyle = '#538c46';
        ctx.fillRect(cx - 2, cy - 2, 4, 4);
      } else if (prop.type === 'poppies') {
        ctx.fillStyle = '#ff9d24';
        ctx.fillRect(cx - 1, cy - 1, 2, 2);
      }
    }
  }

  // 4. Miniature Illustrated Buildings (All 73 architectural rooftops!)
  for (const b of worldMap.buildings || []) {
    const bx = b.tx * SCALE;
    const by = b.ty * SCALE;
    const bw = b.w * SCALE;
    const bh = b.h * SCALE;
    const pal = buildingRoofColor(b);

    ctx.fillStyle = 'rgba(42, 22, 10, 0.35)';
    ctx.fillRect(bx + 2, by + 2.5, bw, bh);

    if (b.id === 'memorial_stadium') {
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.ellipse(bx + bw / 2, by + bh / 2, bw / 2, bh / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.roof;
      ctx.beginPath();
      ctx.ellipse(bx + bw / 2, by + bh / 2, bw / 2 - 2.5, bh / 2 - 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      const fw = bw * 0.62;
      const fh = bh * 0.56;
      const fx = bx + (bw - fw) / 2;
      const fy = by + (bh - fh) / 2;
      ctx.fillStyle = '#3da342';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.fillStyle = '#fdb515';
      ctx.fillRect(fx, fy, 5, fh);
      ctx.fillRect(fx + fw - 5, fy, 5, fh);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      for (let x = fx + 10; x < fx + fw - 6; x += 8) {
        ctx.beginPath();
        ctx.moveTo(x, fy + 1);
        ctx.lineTo(x, fy + fh - 1);
        ctx.stroke();
      }
    } else if (b.id === 'witter_soccer') {
      ctx.fillStyle = '#256b29';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#40ad47';
      ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx + 4, by + 4, bw - 8, bh - 8);
      ctx.beginPath();
      ctx.moveTo(bx + bw / 2, by + 4);
      ctx.lineTo(bx + bw / 2, by + bh - 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bx + bw / 2, by + bh / 2, 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (b.id === 'hellman_tennis') {
      ctx.fillStyle = '#2c7d3c';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#4a2511';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx, by, bw, bh);
      // 3 crisp Cal-Blue tennis courts side by side
      const cw = (bw - 10) / 3;
      for (let k = 0; k < 3; k++) {
        const cx0 = bx + 3 + k * (cw + 2);
        ctx.fillStyle = '#1f64a8';
        ctx.fillRect(cx0, by + 5, cw, bh - 10);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(cx0 + 1, by + 6, cw - 2, bh - 12);
        ctx.beginPath();
        ctx.moveTo(cx0, by + bh / 2);
        ctx.lineTo(cx0 + cw, by + bh / 2);
        ctx.stroke();
      }
    } else if (b.id === 'greek_theatre') {
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.arc(bx + bw * 0.45, by + bh * 0.5, bh * 0.48, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.roof;
      ctx.beginPath();
      ctx.arc(bx + bw * 0.45, by + bh * 0.5, bh * 0.4, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2eadc';
      ctx.fillRect(bx + 3, by + 5, 7, bh - 10);
    } else if (b.id === 'campanile') {
      ctx.fillStyle = '#4a2511';
      ctx.fillRect(bx + 2, by - 12, bw - 4, bh + 12);
      ctx.fillStyle = '#f0eadc';
      ctx.fillRect(bx + 4, by - 10, bw - 8, bh + 8);
      ctx.fillStyle = '#fdb515';
      ctx.beginPath();
      ctx.moveTo(bx + bw / 2, by - 19);
      ctx.lineTo(bx + bw - 3, by - 9);
      ctx.lineTo(bx + 3, by - 9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#4a2511';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#003262';
      ctx.fillRect(bx + bw / 2 - 1.5, by - 5, 3, 3);
    } else if (b.id === 'sather_gate') {
      ctx.fillStyle = '#386352';
      ctx.fillRect(bx, by + 1, bw, bh - 1);
      ctx.fillStyle = '#6db399';
      ctx.fillRect(bx + 2, by + 2, bw - 4, 3);
      ctx.fillStyle = '#fdb515';
      ctx.fillRect(bx + 4, by + 2.5, bw - 8, 1.5);
    } else if (b.id === 'ihouse') {
      // Spanish Colonial stucco + colorful iconic tiled dome
      ctx.fillStyle = '#4a2511';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = pal.roof;
      ctx.fillRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
      ctx.fillStyle = '#d96b38';
      ctx.beginPath();
      ctx.arc(bx + bw / 2, by + bh * 0.45, Math.min(bw, bh) * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fdb515';
      ctx.beginPath();
      ctx.arc(bx + bw / 2, by + bh * 0.45, Math.min(bw, bh) * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.id === 'chemistry_plaza') {
      // Circular Pimentel Hall Dome
      ctx.fillStyle = '#4a2511';
      ctx.beginPath();
      ctx.arc(bx + bw / 2, by + bh / 2, Math.min(bw, bh) * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dfd7c8';
      ctx.beginPath();
      ctx.arc(bx + bw / 2, by + bh / 2, Math.min(bw, bh) * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b7ea1';
      ctx.beginPath();
      ctx.arc(bx + bw / 2, by + bh / 2, Math.min(bw, bh) * 0.16, 0, Math.PI * 2);
      ctx.fill();
    } else if (b.id === 'bampfa') {
      // Sleek curved brushed silver overhang
      ctx.fillStyle = '#4a2511';
      ctx.fillRect(bx, by + 2, bw, bh - 2);
      ctx.fillStyle = '#dce3eb';
      ctx.beginPath();
      ctx.roundRect?.(bx + 1, by + 1, bw - 2, bh - 3, 6) || ctx.rect(bx + 1, by + 1, bw - 2, bh - 3);
      ctx.fill();
      ctx.fillStyle = '#798899';
      ctx.fillRect(bx + 3, by + bh - 6, bw - 6, 3);
    } else if (b.id === 'skydeck_tower') {
      // Gleaming Downtown SkyDeck Penthouse Tower rising slightly taller
      ctx.fillStyle = '#002347';
      ctx.fillRect(bx, by - 6, bw, bh + 6);
      ctx.fillStyle = '#1c5c99';
      ctx.fillRect(bx + 1.5, by - 4.5, bw - 3, bh + 3);
      ctx.fillStyle = '#fdb515';
      ctx.fillRect(bx + 3, by - 3, bw - 6, 3);
    } else {
      ctx.fillStyle = '#4a2511';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = pal.roof;
      ctx.fillRect(bx + 1.2, by + 1.2, bw - 2.4, bh - 2.4);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(bx + 2.5, by + 2.5, bw - 5, Math.max(2, Math.floor(bh * 0.2)));
      ctx.fillStyle = pal.trim;
      ctx.fillRect(bx + 1.2, by + bh - Math.max(3, Math.floor(bh * 0.25)), bw - 2.4, Math.max(2.5, Math.floor(bh * 0.22)));
    }
  }

  // 5. Micro-Landmark Special Drawings (Big C, 4.0 Ball, UC Seal, Sproul Booth, SkyDeck HQ)
  for (const lm of worldMap.landmarks || []) {
    const cx = (lm.tx + (lm.w || 2) / 2) * SCALE;
    const cy = (lm.ty + (lm.h || 2) / 2) * SCALE;
    if (lm.id === 'big_c_hill') {
      ctx.fillStyle = '#4a2511';
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fdb515';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#003262';
      ctx.font = 'bold 11px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('C', cx, cy + 1);
    } else if (lm.id === 'four_oh_ball') {
      ctx.fillStyle = '#4a2511';
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2ede2';
      ctx.beginPath();
      ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (lm.id === 'uc_seal') {
      ctx.fillStyle = '#b8832c';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4a2511';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (lm.id === 'sproul_booth' || lm.id === 'kulatak_booth') {
      ctx.fillStyle = '#003262';
      ctx.fillRect(cx - 5, cy - 3.5, 10, 7);
      ctx.fillStyle = '#fdb515';
      ctx.fillRect(cx - 4, cy - 2.5, 8, 3.5);
      ctx.strokeStyle = '#4a2511';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - 5, cy - 3.5, 10, 7);
    } else if (lm.id === 'skydeck_hq') {
      ctx.fillStyle = '#003262';
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fdb515';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fdb515';
      ctx.font = 'bold 7.5px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', cx, cy + 0.5);
    }
  }

  // 6. Warm Parchment Vignette & Updated 200x140 Region Cartography Banners
  const edgeGrad = ctx.createRadialGradient(W / 2, H / 2, W * 0.34, W / 2, H / 2, W * 0.62);
  edgeGrad.addColorStop(0, 'rgba(248, 231, 196, 0)');
  edgeGrad.addColorStop(1, 'rgba(130, 76, 32, 0.28)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, W, H);

  const regionLabels = [
    { text: 'GOURMET GHETTO', tx: 22, ty: 3 },
    { text: 'DOWNTOWN BERKELEY', tx: 20, ty: 32 },
    { text: 'BERKELEY BOWL', tx: 16, ty: 98 },
    { text: 'WEST CRESCENT', tx: 54, ty: 67 },
    { text: 'MEMORIAL GLADE', tx: 88, ty: 39 },
    { text: 'SPROUL & SATHER GATE', tx: 88, ty: 88 },
    { text: 'FACULTY GLADE', tx: 124, ty: 83 },
    { text: 'NORTHSIDE', tx: 112, ty: 7 },
    { text: 'EAST HILLS · STADIUM · SPORTS', tx: 170, ty: 33 },
    { text: 'SOUTHSIDE · TELEGRAPH · DURANT · FREEHOUSE', tx: 100, ty: 137 },
  ];

  const labelBoxes = [];
  ctx.font = 'bold 9px "Silkscreen", "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const lbl of regionLabels) {
    const lx = lbl.tx * SCALE;
    const ly = lbl.ty * SCALE;
    const tw = ctx.measureText(lbl.text).width + 10;
    const bx = lx - tw / 2;
    const by = ly - 7;
    labelBoxes.push({ x1: bx - 4, y1: by - 4, x2: bx + tw + 4, y2: by + 18 });
    ctx.fillStyle = 'rgba(250, 236, 202, 0.9)';
    ctx.strokeStyle = '#4a2511';
    ctx.lineWidth = 1.4;
    ctx.fillRect(bx, by, tw, 14);
    ctx.strokeRect(bx, by, tw, 14);
    ctx.fillStyle = '#3b1e0e';
    ctx.fillText(lbl.text, lx, ly);
  }
  canvas._labelBoxes = labelBoxes;

  // Compass Rose in bottom-left corner
  const rx = 34;
  const ry = H - 32;
  ctx.fillStyle = 'rgba(250, 236, 202, 0.9)';
  ctx.beginPath();
  ctx.arc(rx, ry, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4a2511';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#003262';
  ctx.beginPath();
  ctx.moveTo(rx, ry - 14);
  ctx.lineTo(rx + 4, ry);
  ctx.lineTo(rx - 4, ry);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fdb515';
  ctx.beginPath();
  ctx.moveTo(rx, ry + 14);
  ctx.lineTo(rx + 4, ry);
  ctx.lineTo(rx - 4, ry);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3b1e0e';
  ctx.font = 'bold 8.5px "Silkscreen", monospace';
  ctx.fillText('N', rx, ry - 16.5);

  return canvas;
}

export function createWorldMapUI(container, worldMap, callbacks = {}) {
  const mount = container || document.body;

  const allLocations = [];
  for (const b of worldMap?.buildings || []) {
    allLocations.push({
      ...b,
      kind: 'building',
      cx: b.tx + b.w / 2,
      cy: b.ty + b.h / 2,
    });
  }
  for (const lm of worldMap?.landmarks || []) {
    allLocations.push({
      ...lm,
      kind: 'landmark',
      category: lm.category || 'landmark',
      cx: lm.tx + (lm.w || 2) / 2,
      cy: lm.ty + (lm.h || 2) / 2,
    });
  }

  let staticBaseCanvas = null;
  let openState = false;
  let rafId = null;
  let curState = null;
  let curPlayer = null;
  let curWildlife = null;
  let curArena = null;
  let hoveredLoc = null;

  const backdrop = document.createElement('div');
  backdrop.className = 'sv-modal-backdrop hidden';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-label', 'Illustrated Berkeley Valley Map');

  const modal = document.createElement('div');
  modal.className = 'sv-panel sv-map-modal';

  const header = document.createElement('div');
  header.className = 'sv-modal-header';
  header.innerHTML = `
    <div>
      <h2 class="sv-modal-title">🗺 Berkeley Valley Illustrated Map (${worldMap?.buildings?.length || 73} Locations!)</h2>
      <div class="sv-modal-sub">Hover any building or court to inspect · Click any spot for Bear Transit Fast Travel!</div>
    </div>
  `;

  const headerRight = document.createElement('div');
  headerRight.className = 'sv-map-header-meta';
  const counterEl = document.createElement('div');
  counterEl.className = 'sv-map-counter';
  counterEl.textContent = `Discovered: 0 / ${allLocations.length}`;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'sv-close-btn';
  closeBtn.setAttribute('aria-label', 'Close map');
  closeBtn.textContent = '✕';
  closeBtn.addEventListener('click', () => close());

  headerRight.appendChild(counterEl);
  headerRight.appendChild(closeBtn);
  header.appendChild(headerRight);

  const stage = document.createElement('div');
  stage.className = 'sv-map-stage';

  const canvas = document.createElement('canvas');
  canvas.className = 'sv-map-canvas';
  canvas.width = (worldMap?.width || 200) * SCALE;
  canvas.height = (worldMap?.height || 140) * SCALE;

  const tooltip = document.createElement('div');
  tooltip.className = 'sv-map-tooltip hidden';

  stage.appendChild(canvas);
  stage.appendChild(tooltip);

  const footer = document.createElement('div');
  footer.className = 'sv-map-footer';
  footer.innerHTML = `
    <div class="sv-map-legend">
      <span class="sv-legend-item"><span class="sv-legend-dot" style="background:#1c75ff;"></span>You</span>
      <span class="sv-legend-item"><span class="sv-legend-dot" style="background:#fdb515;"></span>Oski</span>
      <span class="sv-legend-item"><span class="sv-legend-dot" style="background:#ff5c38;"></span>Quest (!)</span>
      <span class="sv-legend-item"><span class="sv-legend-dot" style="background:#56c449;"></span>Visited</span>
      <span class="sv-legend-item"><span class="sv-legend-dot" style="background:#a35cff;"></span>Online Peers / Flags</span>
    </div>
    <div>Press <strong>[M]</strong> or <strong>[Esc]</strong> to close</div>
  `;

  modal.appendChild(header);
  modal.appendChild(stage);
  modal.appendChild(footer);
  backdrop.appendChild(modal);
  mount.appendChild(backdrop);

  backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
  backdrop.addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target === backdrop) close();
  });

  function findLocationAtCanvasCoords(mx, my) {
    const tx = mx / SCALE;
    const ty = my / SCALE;
    for (const loc of allLocations) {
      const w = loc.w || 2;
      const h = loc.h || 2;
      if (tx >= loc.tx - 0.8 && tx <= loc.tx + w + 0.8 && ty >= loc.ty - 0.8 && ty <= loc.ty + h + 0.8) {
        return loc;
      }
    }
    let best = null;
    let bestD = 5.0;
    for (const loc of allLocations) {
      const d = Math.hypot(tx - loc.cx, ty - loc.cy);
      if (d < bestD) {
        bestD = d;
        best = loc;
      }
    }
    return best;
  }

  canvas.addEventListener('mousemove', (e) => {
    if (!openState) return;
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const my = ((e.clientY - rect.top) / rect.height) * canvas.height;
    hoveredLoc = findLocationAtCanvasCoords(mx, my);

    if (hoveredLoc) {
      stage.style.cursor = 'pointer';
      const discovered = isDiscovered(curState, hoveredLoc.id);
      const cat = CATEGORY_LABELS[hoveredLoc.category] || 'Landmark';
      const zoneTxt = zoneName(ZONES[hoveredLoc.zone]) || hoveredLoc.zone || '';
      tooltip.innerHTML = `
        <strong>${escapeHtml(locName(hoveredLoc) || '???')}</strong>
        <div style="color:#ffd873;font-size:10.5px;margin-bottom:3px;">${escapeHtml(cat)} · ${escapeHtml(zoneTxt)} ${discovered ? '✓' : ''}</div>
        <div>${escapeHtml(hoveredLoc.description || '')}</div>
        <div style="margin-top:4px;color:#9ce69c;font-size:10.5px;">🚌 Click to Bear Transit here!</div>
      `;
      tooltip.classList.remove('hidden');

      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;
      const tipX = relX > rect.width * 0.62 ? relX - 248 : relX + 14;
      const tipY = relY > rect.height * 0.68 ? relY - 108 : relY + 12;
      tooltip.style.left = `${Math.max(8, tipX)}px`;
      tooltip.style.top = `${Math.max(8, tipY)}px`;
    } else {
      stage.style.cursor = 'crosshair';
      tooltip.classList.add('hidden');
    }
  });

  canvas.addEventListener('mouseleave', () => {
    hoveredLoc = null;
    tooltip.classList.add('hidden');
  });

  canvas.addEventListener('click', (e) => {
    e.stopPropagation();
    const rect = canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const my = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const hit = findLocationAtCanvasCoords(mx, my);
    if (hit) {
      close();
      callbacks.onFastTravel?.(hit.id);
    }
  });

  function isDiscovered(gameState, id) {
    if (!gameState || !gameState.discoveredLandmarks) return false;
    if (gameState.discoveredLandmarks instanceof Set) return gameState.discoveredLandmarks.has(id);
    if (Array.isArray(gameState.discoveredLandmarks)) return gameState.discoveredLandmarks.includes(id);
    return false;
  }

  function drawMiniFlag(ctx, fx, fy, color) {
    ctx.strokeStyle = '#3b1e0e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 6);
    ctx.lineTo(fx, fy - 8);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(fx, fy - 8);
    ctx.lineTo(fx + 10, fy - 4.5);
    ctx.lineTo(fx, fy - 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff9df';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function renderFrame(now) {
    if (!openState) return;
    if (!staticBaseCanvas && worldMap) {
      staticBaseCanvas = buildStaticIllustratedMap(worldMap);
    }

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (staticBaseCanvas) {
      ctx.drawImage(staticBaseCanvas, 0, 0);
    }

    const t = now * 0.004;
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.8);

    // 1. Discovered stamp markers & hover highlight
    for (const loc of allLocations) {
      const cx = loc.cx * SCALE;
      const cy = loc.cy * SCALE;
      const discovered = isDiscovered(curState, loc.id);

      if (hoveredLoc && hoveredLoc.id === loc.id) {
        const w = (loc.w || 2) * SCALE;
        const h = (loc.h || 2) * SCALE;
        ctx.strokeStyle = '#ffdf5c';
        ctx.lineWidth = 3;
        ctx.strokeRect(loc.tx * SCALE - 2, loc.ty * SCALE - 2, w + 4, h + 4);
      }

      if (discovered) {
        ctx.fillStyle = '#4ec445';
        ctx.beginPath();
        ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#244d20';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // 2. Active Quest '!' Beacons
    const activeQuests = curState ? getActiveQuests(curState) : [];
    const seenQuestTargets = new Set();
    for (const q of activeQuests) {
      const targetId = q.targetLocationId;
      if (!targetId || seenQuestTargets.has(targetId)) continue;
      seenQuestTargets.add(targetId);
      const loc = allLocations.find((l) => l.id === targetId);
      if (!loc) continue;
      const qx = loc.cx * SCALE;
      const qy = loc.cy * SCALE - 7 - pulse * 2.5;

      ctx.fillStyle = '#e84a2a';
      ctx.beginPath();
      ctx.arc(qx, qy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff5d1';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#fff9df';
      ctx.font = 'bold 9px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', qx, qy + 0.5);
    }

    // 3. Live Online Multiplayer Peers & CTF Flags!
    if (curArena) {
      const peers = typeof curArena.getPeers === 'function' ? curArena.getPeers() : [];
      for (const peer of peers || []) {
        if (!peer || !Number.isFinite(peer.x) || !Number.isFinite(peer.y)) continue;
        const rx = (peer.x / TILE_SIZE) * SCALE;
        const ry = (peer.y / TILE_SIZE) * SCALE;
        const color = peer.isIt
          ? '#ff4747'
          : peer.team === 'blue'
            ? '#248bff'
            : peer.team === 'gold'
              ? '#fdb515'
              : '#a35cff';
        if (peer.isIt) {
          ctx.strokeStyle = `rgba(255, 71, 71, ${0.45 + pulse * 0.5})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rx, ry, 6 + pulse * 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(rx, ry, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff8e6';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      const matchState = typeof curArena.getMatchState === 'function' ? curArena.getMatchState() : null;
      if (matchState?.active && matchState.mode === 'ctf') {
        const bf = matchState.blueFlag || { x: 88 * TILE_SIZE, y: 93 * TILE_SIZE };
        const gf = matchState.goldFlag || { x: 88 * TILE_SIZE, y: 48 * TILE_SIZE };
        drawMiniFlag(ctx, (bf.x / TILE_SIZE) * SCALE, (bf.y / TILE_SIZE) * SCALE, '#248bff');
        drawMiniFlag(ctx, (gf.x / TILE_SIZE) * SCALE, (gf.y / TILE_SIZE) * SCALE, '#fdb515');
      }
    }

    // 4. Oski Golden Bear Pin
    if (curWildlife?.oski) {
      const ox = (curWildlife.oski.x / TILE_SIZE) * SCALE;
      const oy = (curWildlife.oski.y / TILE_SIZE) * SCALE;
      ctx.strokeStyle = `rgba(253, 181, 21, ${0.45 + pulse * 0.45})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(ox, oy, 8 + pulse * 3.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#4a2511';
      ctx.beginPath();
      ctx.arc(ox - 4.5, oy - 5.5, 3, 0, Math.PI * 2);
      ctx.arc(ox + 4.5, oy - 5.5, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fdb515';
      ctx.beginPath();
      ctx.arc(ox, oy, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#003262';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = '#3b1e0e';
      ctx.fillRect(ox - 2, oy - 1.5, 1.5, 1.5);
      ctx.fillRect(ox + 0.8, oy - 1.5, 1.5, 1.5);
      ctx.fillRect(ox - 1.2, oy + 1, 2.5, 1.2);
    }

    // 5. Pulsing Player Pin ("YOU") with automatic label-box avoidance
    if (curPlayer) {
      const px = (curPlayer.x / TILE_SIZE) * SCALE;
      const py = (curPlayer.y / TILE_SIZE) * SCALE;

      ctx.strokeStyle = `rgba(45, 145, 255, ${0.5 + pulse * 0.45})`;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(px, py, 7.5 + pulse * 4.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#003262';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fdb515';
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();

      const tagW = 30;
      const tagH = 12;
      const aboveTop = py - 20 - pulse * 2;
      const labelBoxes = staticBaseCanvas?._labelBoxes || [];
      const hitsLabelAbove =
        aboveTop < 6 ||
        labelBoxes.some(
          (b) =>
            px + tagW / 2 > b.x1 &&
            px - tagW / 2 < b.x2 &&
            aboveTop + tagH > b.y1 &&
            aboveTop < b.y2
        );
      const tagY = hitsLabelAbove ? py + 10 + pulse * 2 : aboveTop;

      ctx.fillStyle = '#003262';
      ctx.fillRect(px - tagW / 2, tagY, tagW, tagH);
      ctx.strokeStyle = '#fdb515';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px - tagW / 2, tagY, tagW, tagH);
      ctx.fillStyle = '#fff9df';
      ctx.font = 'bold 8px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('YOU', px, tagY + tagH / 2 + 0.5);
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  function updateDiscoveryCounter() {
    const discoveredList = curState?.discoveredLandmarks;
    const count =
      discoveredList instanceof Set
        ? discoveredList.size
        : Array.isArray(discoveredList)
          ? discoveredList.length
          : 0;
    counterEl.textContent = `Discovered: ${count} / ${allLocations.length}`;
  }

  function open(gameState, player, wildlife, arena = null) {
    curState = gameState || {};
    curPlayer = player || null;
    curWildlife = wildlife || null;
    curArena = arena || null;
    openState = true;
    hoveredLoc = null;
    tooltip.classList.add('hidden');
    updateDiscoveryCounter();
    backdrop.classList.remove('hidden');
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(renderFrame);
  }

  function close(silent = false) {
    if (!openState) return;
    openState = false;
    hoveredLoc = null;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    backdrop.classList.add('hidden');
    if (!silent) callbacks.onClose?.();
  }

  function toggle(gameState, player, wildlife, arena = null) {
    if (openState) close();
    else open(gameState, player, wildlife, arena);
  }

  function isOpen() {
    return openState;
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', (e) => {
      if (!openState) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    });
  }

  return {
    open,
    close,
    toggle,
    isOpen,
    element: backdrop,
  };
}
