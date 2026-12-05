// Dejvická Valley — Contract-driven World Map (T3)
// The T2 contract (docs/contract/world-contract.json, frozen at 29f0bd1) is the single
// source of truth for every placement. Never hand-edit coordinates here.
import { TILE_SIZE, MAP_W, MAP_H, TILE_TYPES, ZONES } from '../config.js';
import { contract, sliceSpawn } from './sliceData.js';

const { GROUND, PATH, WATER, DECOR } = TILE_TYPES;

function hash2(ix, iy) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function createWorldMap() {
  const size = MAP_W * MAP_H;
  const ground = new Uint8Array(size);
  const paths = new Uint8Array(size);
  const water = new Uint8Array(size);
  const decor = new Uint8Array(size);
  const collision = new Uint8Array(size);
  const buildingMask = new Uint8Array(size); // 1 = solid building footprint (Web-Swing rooftops!)
  const elevation = new Uint8Array(size);

  const idx = (x, y) => y * MAP_W + x;
  const inBounds = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;

  const setGround = (x, y, v) => { if (inBounds(x, y)) ground[idx(x, y)] = v; };
  const setPath = (x, y, v) => { if (inBounds(x, y)) paths[idx(x, y)] = v; };
  const setWater = (x, y, v) => { if (inBounds(x, y)) water[idx(x, y)] = v; };
  const setDecor = (x, y, v) => { if (inBounds(x, y)) decor[idx(x, y)] = v; };
  const setColl = (x, y, v) => { if (inBounds(x, y)) collision[idx(x, y)] = v; };
  const setElev = (x, y, v) => { if (inBounds(x, y)) elevation[idx(x, y)] = v; };
  const setBuildingMask = (x, y, v) => { if (inBounds(x, y)) buildingMask[idx(x, y)] = v; };

  function fillRect(layerFn, x1, y1, x2, y2, val) {
    const minX = Math.max(0, Math.floor(Math.min(x1, x2)));
    const maxX = Math.min(MAP_W - 1, Math.floor(Math.max(x1, x2)));
    const minY = Math.max(0, Math.floor(Math.min(y1, y2)));
    const maxY = Math.min(MAP_H - 1, Math.floor(Math.max(y1, y2)));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) layerFn(x, y, val);
    }
  }

  // ---------------------------------------------------------------------------
  // 0. FOUNDATION: flat grass with deterministic subtle variation (no hills in v1)
  // ---------------------------------------------------------------------------
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const n = hash2(x, y);
      let g = GROUND.GRASS;
      if (n > 0.62) g = GROUND.GRASS_LUSH;
      else if (n > 0.80) g = GROUND.GRASS_CLOVER;
      setGround(x, y, g);
    }
  }

  // ---------------------------------------------------------------------------
  // 1. CONTRACT: buildings, landmarks (never hand-edit these!)
  // ---------------------------------------------------------------------------
  const buildings = contract.buildings.map((b) => ({
    id: b.id,
    name_cs: b.name_cs,
    name_en: b.name_en,
    shortName_cs: b.name_cs,
    shortName_en: b.name_en,
    zone: b.zone,
    category: b.category,
    tx: b.tile[0],
    ty: b.tile[1],
    w: b.w,
    h: b.h,
    doorSide: b.doorSide,
    doorTile: { x: b.doorTile[0], y: b.doorTile[1] },
    description: b.art_notes,
    descKey: `map.desc.${b.id}`,
    walkable: false,
  }));

  const landmarks = contract.landmarks.map((l) => ({
    id: l.id,
    kind: l.kind,
    name_cs: l.name_cs,
    name_en: l.name_en,
    shortName_cs: l.name_cs,
    shortName_en: l.name_en,
    zone: l.zone,
    category: l.kind,
    tx: l.tile[0],
    ty: l.tile[1],
    w: l.w,
    h: l.h,
    doorTile: l.doorTile ? { x: l.doorTile[0], y: l.doorTile[1] } : null,
    walkable: Boolean(l.walkable),
    solid: Boolean(l.solid),
    interaction: l.interaction ?? null,
    description: l.notes,
    descKey: `map.desc.${l.id}`,
  }));

  // ---------------------------------------------------------------------------
  // 2. CONTRACT: corridors — canonical raster policy (roads 2-wide, tram/path 1-wide)
  // ---------------------------------------------------------------------------
  const pathKind = { road: PATH.ASPHALT, tram: PATH.COBBLE, path: PATH.DIRT_PATH };
  const walkable = new Set();
  for (const c of contract.corridors) {
    const pts = c.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const [px, py] = pts[i];
      const [qx, qy] = pts[i + 1];
      const steps = Math.max(Math.abs(qx - px), Math.abs(qy - py));
      for (let s = 0; s <= steps; s++) {
        const t = steps === 0 ? [px, py] : [px + ((qx - px) * s) / steps, py + ((qy - py) * s) / steps];
        const x = Math.round(t[0]);
        const y = Math.round(t[1]);
        walkable.add(`${x},${y}`);
        setPath(x, y, pathKind[c.kind] ?? PATH.DIRT_PATH);
        if (c.kind === 'road') {
          // one adjacent cell (row below / column right), same width policy as the generator
          if (py === qy && px !== qx) {
            const y1 = y + 1;
            if (y1 < MAP_H) { walkable.add(`${x},${y1}`); setPath(x, y1, PATH.ASPHALT); }
          } else if (px === qx && py !== qy) {
            const x1 = x + 1;
            if (x1 < MAP_W) { walkable.add(`${x1},${y}`); setPath(x1, y, PATH.ASPHALT); }
          }
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 3. PLAZA + BOOTH (landmarks, footprint-subtracted walkable set)
  // ---------------------------------------------------------------------------
  const plaza = contract.landmarks.find((l) => l.id === 'kulatak_plaza');
  for (let y = plaza.tile[1]; y <= plaza.tile[1] + plaza.h - 1; y++) {
    for (let x = plaza.tile[0]; x <= plaza.tile[0] + plaza.w - 1; x++) {
      walkable.add(`${x},${y}`);
      setPath(x, y, PATH.BRICK_PLAZA);
    }
  }
  const booth = contract.landmarks.find((l) => l.id === 'kulatak_booth');
  for (let y = booth.tile[1]; y <= booth.tile[1] + booth.h - 1; y++) {
    for (let x = booth.tile[0]; x <= booth.tile[0] + booth.w - 1; x++) {
      walkable.delete(`${x},${y}`);
      setColl(x, y, 1);
    }
  }

  // ---------------------------------------------------------------------------
  // 4. BUILDING FOOTPRINTS (solid) + removal from raster (invariant-15)
  // ---------------------------------------------------------------------------
  for (const b of buildings) {
    for (let y = b.ty; y <= b.ty + b.h - 1; y++) {
      for (let x = b.tx; x <= b.tx + b.w - 1; x++) {
        walkable.delete(`${x},${y}`);
        setColl(x, y, 1);
        setBuildingMask(x, y, 1);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 5. SPAWN + door-side tile safety pass (keeps the [52,70] door + exit unblocked)
  // ---------------------------------------------------------------------------
  const spawnTile = sliceSpawn();
  setColl(spawnTile.x, spawnTile.y, 0);
  walkable.add(`${spawnTile.x},${spawnTile.y}`);
  setColl(spawnTile.x + 1, spawnTile.y, 0);

  // ---------------------------------------------------------------------------
  // 6. SPORTS FIELD (sportoviste): stadium turf footprint, walkable
  // ---------------------------------------------------------------------------
  const sportoviste = contract.landmarks.find((l) => l.id === 'sportoviste_sinkuleho');
  fillRect(setGround, sportoviste.tile[0], sportoviste.tile[1], sportoviste.tile[0] + sportoviste.w - 1, sportoviste.tile[1] + sportoviste.h - 1, GROUND.STADIUM_TURF);

  // ---------------------------------------------------------------------------
  // 7. PROPS: light plaza ring + no Berkeley clutter (props are cosmetic only)
  // ---------------------------------------------------------------------------
  const props = [];
  // light plaza lamppost ring: one lamppost per plaza corner, just off the footprint
  const plazaCorners = [
    [plaza.tile[0] - 1, plaza.tile[1] - 1],
    [plaza.tile[0] + plaza.w, plaza.tile[1] - 1],
    [plaza.tile[0] - 1, plaza.tile[1] + plaza.h],
    [plaza.tile[0] + plaza.w, plaza.tile[1] + plaza.h],
  ];
  for (const [lx, ly] of plazaCorners) {
    if (!inBounds(lx, ly)) continue;
    if (collision[idx(lx, ly)] === 1) continue; // never overwrite a solid footprint cell
    props.push({
      type: 'lamppost',
      tx: lx,
      ty: ly,
      solid: true,
      lightRadius: 64,
      lightColor: '#ffd87a',
      variant: Math.floor(hash2(lx * 7, ly * 13) * 3),
      label: null,
    });
    setColl(lx, ly, 1);
  }

  const creekPoints = []; // v1: no water
  const gladeOval = null; // v1: no emerald-oval lawn; plaza is flat brick ground

  // ---------------------------------------------------------------------------
  // 8. ROOF ANCHORS (Web-Swing), pre-computed
  // ---------------------------------------------------------------------------
  const roofAnchors = buildings.map((b) => ({
    x: (b.tx + b.w * 0.5) * TILE_SIZE,
    y: (b.ty + Math.min(2, b.h * 0.45)) * TILE_SIZE,
    centerX: (b.tx + b.w * 0.5) * TILE_SIZE,
    centerY: (b.ty + b.h * 0.5) * TILE_SIZE,
    buildingId: b.id,
    name_cs: b.shortName_cs || b.name_cs,
    name_en: b.shortName_en || b.name_en,
  }));

  const locationMap = new Map();
  for (const b of buildings) locationMap.set(b.id, b);
  for (const l of landmarks) locationMap.set(l.id, l);

  // ---------------------------------------------------------------------------
  // 9. QUERY HELPERS
  // ---------------------------------------------------------------------------
  function getZoneAt(tx, ty) {
    const x = Math.floor(tx);
    const y = Math.floor(ty);
    for (const z of contract.zones) {
      if (x >= z.bounds.x0 && x <= z.bounds.x1 && y >= z.bounds.y0 && y <= z.bounds.y1) {
        return ZONES[z.id];
      }
    }
    // documentation fallback: nearest center Euclidean (per zone_policy)
    let best = null;
    let bestDist = Infinity;
    for (const z of contract.zones) {
      const cx = (z.bounds.x0 + z.bounds.x1) / 2;
      const cy = (z.bounds.y0 + z.bounds.y1) / 2;
      const d = Math.hypot(x - cx, y - cy);
      if (d < bestDist) { bestDist = d; best = z; }
    }
    return ZONES[best ? best.id : contract.zones[0].id];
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

  function isLowObstacle(px, py) {
    const tx = Math.floor(px / TILE_SIZE);
    const ty = Math.floor(py / TILE_SIZE);
    if (!inBounds(tx, ty)) return false;
    if (buildingMask[idx(tx, ty)] === 1) return false;
    return water[idx(tx, ty)] !== WATER.NONE; // v1: no water → always false
  }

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
      return { tx: x, ty: y, ground: GROUND.GRASS, path: PATH.NONE, water: WATER.NONE, decor: DECOR.NONE, blocked: true, elevation: 0, zone: ZONES[contract.zones[0].id] };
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
      const doorTile = item.doorTile ?? { x: item.tx + Math.floor(item.w / 2), y: item.ty + item.h - 1 };
      const doorPx = (doorTile.x + 0.5) * TILE_SIZE;
      const doorPy = (doorTile.y + 0.5) * TILE_SIZE;
      const dDoor = Math.hypot(probeX - doorPx, probeY - doorPy);
      const dPlayerDoor = Math.hypot(px - doorPx, py - doorPy);

      const bx1 = item.tx * TILE_SIZE;
      const by1 = item.ty * TILE_SIZE;
      const bx2 = (item.tx + item.w) * TILE_SIZE;
      const by2 = (item.ty + item.h) * TILE_SIZE;
      const clampedX = Math.max(bx1, Math.min(bx2, probeX));
      const clampedY = Math.max(by1, Math.min(by2, probeY));
      const dBox = Math.hypot(probeX - clampedX, probeY - clampedY);

      // On an exact tie (shared doorTile, e.g. the dorm + its annex club) the
      // building wins: the dorm is the primary door interaction.
      const effectiveDist = Math.min(dDoor, dPlayerDoor, dBox + 10);
      const win =
        effectiveDist <= maxDist &&
        (effectiveDist < bestScore ||
          (effectiveDist === bestScore && kind === 'building' && best?.kind !== 'building'));
      if (win) {
        bestScore = effectiveDist;
        best = { kind, id: item.id, data: item, dist: effectiveDist, x: doorPx, y: doorPy };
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
