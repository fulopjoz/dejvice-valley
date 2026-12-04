/**
 * Berkeley Valley — Master 2D Pixel-Art Renderer, Seamless Y-Sorting,
 * Dynamic Time-of-Day Lightmap, Weather Atmosphere & Interaction Indicators
 *
 * Exports `createRenderer(canvas, worldMap)` returning `{ resize(), render(dt, renderState, renderables, camera) }`.
 */

import { TILE_SIZE } from '../config.js';
import { PAL, hash2D, createRng } from './palette.js';
import { createTileset } from './tileset.js';
import { createBuildingSprites } from './buildings.js';
import { createPropsAndFloraBank } from './propsAndFlora.js';

const T = TILE_SIZE;

/** Build cozy ambient particle pools (falling oak leaves, fireflies, raindrops, steam wisps, fog ribbons). */
function createAtmospherePools(worldMap) {
  const rng = createRng(1868);
  const worldW = worldMap.width * T;
  const worldH = worldMap.height * T;

  // Drifting golden oak leaves & spring petals across expanded 200x140 campus
  const leaves = Array.from({ length: 64 }, () => ({
    x: rng() * worldW,
    y: rng() * worldH,
    vx: 6 + rng() * 10,
    vy: 5 + rng() * 8,
    phase: rng() * Math.PI * 2,
    color: rng() < 0.45 ? PAL.poppyMid : rng() < 0.78 ? PAL.calGoldHi : PAL.blossomMid,
    size: rng() < 0.5 ? 2 : 1,
  }));

  // Golden nighttime fireflies dynamically anchored to real worldMap glades & creek (works on ANY map size!)
  const locCenter = (id, fbX, fbY) => {
    const loc = typeof worldMap.getLocationById === 'function' ? worldMap.getLocationById(id) : null;
    if (loc && Number.isFinite(loc.tx) && Number.isFinite(loc.ty)) {
      return { x: (loc.tx + (loc.w || 2) * 0.5) * T, y: (loc.ty + (loc.h || 2) * 0.5) * T };
    }
    return { x: fbX * T, y: fbY * T };
  };
  const gladeCenter = worldMap.gladeOval
    ? { x: (worldMap.gladeOval.cx + 0.5) * T, y: (worldMap.gladeOval.cy + 0.5) * T }
    : locCenter('memorial_glade', 96, 48);
  const fgC = locCenter('faculty_glade', 118, 78);
  const eucC = locCenter('eucalyptus_grove', 56, 62);
  const sgC = locCenter('sather_gate', 94, 88);
  const bigC = locCenter('big_c_hill', 180, 28);

  const fireflyAnchors = [
    { x: fgC.x, y: fgC.y, rx: 14 * T, ry: 8 * T },
    { x: gladeCenter.x, y: gladeCenter.y, rx: 16 * T, ry: 9 * T },
    { x: eucC.x, y: eucC.y, rx: 10 * T, ry: 8 * T },
    { x: sgC.x, y: sgC.y - 2 * T, rx: 8 * T, ry: 4 * T },
    { x: bigC.x, y: bigC.y, rx: 9 * T, ry: 6 * T },
  ];
  const fireflies = Array.from({ length: 64 }, (_, i) => {
    const a = fireflyAnchors[i % fireflyAnchors.length];
    return {
      ax: a.x + (rng() * 2 - 1) * a.rx,
      ay: a.y + (rng() * 2 - 1) * a.ry,
      phase: rng() * Math.PI * 2,
      speed: 0.9 + rng() * 1.3,
      rad: 8 + rng() * 14,
    };
  });

  // Big Game fluttering Cal Blue & California Gold confetti pool (normalized viewport space)
  const confettiColors = [PAL.calGoldHi, PAL.calGold, PAL.calBlueHi, PAL.calBlue, '#ffffff', '#72e8ff'];
  const confetti = Array.from({ length: 84 }, () => ({
    u: rng(),
    v: rng(),
    vy: 0.14 + rng() * 0.22,
    swayAmp: 0.015 + rng() * 0.025,
    phase: rng() * Math.PI * 2,
    speed: 2.2 + rng() * 3.0,
    color: confettiColors[Math.floor(rng() * confettiColors.length)],
    w: rng() < 0.5 ? 4 : 3,
    h: rng() < 0.5 ? 2 : 3,
  }));

  // Pixel drizzle raindrops & splash rings (in normalized viewport space)
  const raindrops = Array.from({ length: 130 }, () => ({
    u: rng(),
    v: rng(),
    speed: 0.75 + rng() * 0.55,
    len: 7 + Math.floor(rng() * 6),
  }));

  // Karl the Fog layered coastal mist ribbons
  const fogWisps = Array.from({ length: 16 }, (_, i) => ({
    u: rng(),
    v: (i + rng() * 0.6) / 16,
    w: 0.24 + rng() * 0.28,
    h: 0.08 + rng() * 0.09,
    speed: 0.012 + rng() * 0.018,
    alpha: 0.08 + rng() * 0.09,
  }));

  // Rising warm steam/smoke emitters (Top Dog, Marugame, Sliver, Jupiter, Freehouse, Bears/Bansho Ramen, Ippudo!)
  const steamIds = new Set(['top_dog', 'marugame_udon', 'jupiter', 'sliver_downtown', 'freehouse', 'bears_ramen', 'bansho_ramen', 'ippudo', 'ibs_cheesesteaks']);
  const steamAnchors = [];
  for (const b of worldMap.buildings || []) {
    if (steamIds.has(b.id)) {
      steamAnchors.push({ x: (b.tx + b.w * 0.5) * T, y: (b.ty + 1.4) * T });
    }
  }
  for (const p of worldMap.props || []) {
    if (p.type === 'firepit' || p.type === 'fire_pit') {
      steamAnchors.push({ x: (p.tx + 0.5) * T, y: (p.ty + 0.3) * T });
    }
  }

  return { leaves, fireflies, confetti, raindrops, fogWisps, steamAnchors };
}

/**
 * Create the Berkeley Valley pixel-art renderer.
 * @param {HTMLCanvasElement} canvas
 * @param {object} worldMap
 */
export function createRenderer(canvas, worldMap) {
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;

  // Offscreen lighting canvas (half viewport resolution for velvety radial halos at 60 FPS)
  const lightCanvas = document.createElement('canvas');
  const lightCtx = lightCanvas.getContext('2d');

  // Pre-bake all pixel-art assets once at initialization!
  const tileset = createTileset();
  const terrainBake = tileset.bakeWorldTerrainCanvas(worldMap);
  const buildingBank = createBuildingSprites(worldMap);
  const floraBank = createPropsAndFloraBank();
  const atmo = createAtmospherePools(worldMap);

  // Pre-index world props & landmarks into ground-flush vs Y-sorted arrays for fast culling
  const groundItems = [];
  const sortedStaticProps = [];
  const staticLightSources = [];

  // Collect all building lights directly from mapData
  for (const b of worldMap.buildings || []) {
    if (Array.isArray(b.lightPoints)) {
      for (const lp of b.lightPoints) {
        staticLightSources.push({
          x: lp.x * T,
          y: lp.y * T,
          radius: lp.r || 68,
          color: lp.color || '#ffd480',
          flicker: b.id === 'jupiter',
        });
      }
    }
  }

  // Index slice landmarks (plaza, booths, tram stops, parks)
  for (const lm of worldMap.landmarks || []) {
    // Turf/plaza landmarks are walkable surface — no sprite, no light points.
    if (lm.kind === 'plaza' || lm.kind === 'props') continue;
    const resolved = floraBank.getProp(lm.id, 0);
    const sprite = resolved.sprite;
    const cx = (lm.tx + (lm.w || 1) * 0.5) * T;
    const cy = (lm.ty + (lm.h || 1) * 0.5) * T;
    const item = {
      kind: 'landmark',
      id: lm.id,
      sprite,
      x: cx,
      y: (lm.ty + (lm.h || 1)) * T - 2,
      drawX: Math.round(cx - sprite.anchorX),
      drawY: Math.round((lm.ty + (lm.h || 1)) * T - sprite.anchorY),
      centerY: cy,
      phase: hash2D(lm.tx, lm.ty, 91) * 6.28,
    };

    // For ground-flush landmarks like UC Seal & NL Parking, center them cleanly on footprint
    if (sprite.groundLayer) {
      item.drawX = Math.round(cx - sprite.anchorX);
      item.drawY = Math.round(cy - sprite.anchorY);
      groundItems.push(item);
    } else {
      sortedStaticProps.push(item);
    }

    if (Array.isArray(lm.lightPoints)) {
      for (const lp of lm.lightPoints) {
        staticLightSources.push({
          x: lp.x * T,
          y: lp.y * T,
          radius: lp.r || 50,
          color: lp.color || '#ffe182',
          flicker: false,
        });
      }
    }
  }

  // Index all ~1,074 props (trees, poppies, benches, lampposts, canopies, firepits, picnic blankets!)
  for (let i = 0; i < (worldMap.props || []).length; i++) {
    const p = worldMap.props[i];
    const variant = p.variant !== undefined ? p.variant : Math.floor(hash2D(p.tx, p.ty, 555 + i) * 12);
    const resolved = floraBank.getProp(p.type, variant);
    const sprite = resolved.sprite;
    const wx = (p.tx + 0.5) * T;
    const wy = (p.ty + 0.85) * T;

    if (resolved.isTree) {
      sortedStaticProps.push({
        kind: 'tree',
        sprite,
        x: wx,
        y: wy,
        drawX: Math.round(wx - sprite.anchorX),
        drawY: Math.round(wy - sprite.anchorY),
        phase: hash2D(p.tx, p.ty, 333) * Math.PI * 2,
      });
    } else {
      const item = {
        kind: 'prop',
        type: p.type,
        sprite,
        x: wx,
        y: wy,
        drawX: Math.round(wx - sprite.anchorX),
        drawY: Math.round(wy - sprite.anchorY),
        phase: hash2D(p.tx, p.ty, 444) * Math.PI * 2,
      };
      if (sprite.groundLayer) {
        groundItems.push(item);
      } else {
        sortedStaticProps.push(item);
      }

      // Register dynamic light sources from lampposts & firepits!
      if (p.lightRadius || sprite.lights) {
        if (p.lightRadius) {
          staticLightSources.push({
            x: wx,
            y: p.type === 'lamppost' ? wy - 24 : wy - 6,
            radius: p.lightRadius,
            color: p.lightColor || (p.type === 'firepit' ? '#ff9d42' : '#ffcf74'),
            flicker: p.type === 'firepit' || p.type === 'fire_pit',
          });
        } else {
          for (const sl of sprite.lights) {
            staticLightSources.push({
              x: item.drawX + sl.rx,
              y: item.drawY + sl.ry,
              radius: sl.radius,
              color: sl.color,
              flicker: Boolean(sl.flicker),
            });
          }
        }
      }
    }
  }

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

    // Lightmap runs cleanly at half CSS resolution for soft radial falloff & zero GPU stall
    lightCanvas.width = Math.max(1, Math.round(viewW * 0.5));
    lightCanvas.height = Math.max(1, Math.round(viewH * 0.5));
  }

  resize();

  // Reusable Y-sort buffer to keep GC near zero at 60 FPS
  const drawQueue = [];

  /** Draw crisp floating Stardew wooden `[E]` interactable prompt pill above target. */
  function drawInteractPrompt(target, time, camera) {
    if (!target) return;
    const bob = Math.sin(time * 5.2) * 3.5;
    const pos = camera.worldToScreen(target.x, target.y, viewW, viewH);
    const sx = Math.round(pos.x);
    const sy = Math.round(pos.y - 12 + bob);

    const label = String(target.label || 'Interact');
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = 'bold 12px "Fredoka", "Nunito", system-ui, sans-serif';
    const textW = Math.ceil(ctx.measureText(label).width);
    const badgeW = 24 + textW + 14;
    const badgeH = 24;
    const bx = Math.round(sx - badgeW * 0.5);
    const by = Math.round(sy - badgeH);

    // Subtle drop shadow
    ctx.fillStyle = 'rgba(26, 16, 12, 0.38)';
    ctx.fillRect(bx + 2, by + 3, badgeW, badgeH);

    // Stardew walnut outer border + warm cedar rim + cream parchment center
    ctx.fillStyle = '#4a2511';
    ctx.fillRect(bx, by, badgeW, badgeH);
    ctx.fillStyle = '#a86434';
    ctx.fillRect(bx + 2, by + 2, badgeW - 4, badgeH - 4);
    ctx.fillStyle = '#f8e7c4';
    ctx.fillRect(bx + 4, by + 4, badgeW - 8, badgeH - 8);

    // Little pointer triangle below badge
    ctx.fillStyle = '#4a2511';
    ctx.fillRect(sx - 4, by + badgeH, 8, 3);
    ctx.fillRect(sx - 2, by + badgeH + 3, 4, 2);
    ctx.fillStyle = '#f8e7c4';
    ctx.fillRect(sx - 2, by + badgeH - 1, 4, 3);

    // Cal Gold [E] keycap
    ctx.fillStyle = '#0c3c73';
    ctx.fillRect(bx + 6, by + 5, 16, 14);
    ctx.fillStyle = '#fdb515';
    ctx.fillRect(bx + 7, by + 6, 14, 12);
    ctx.fillStyle = '#07274d';
    ctx.font = 'bold 11px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', bx + 14, by + 12.5);

    // Target label
    ctx.fillStyle = '#3b1e0e';
    ctx.font = 'bold 12px "Fredoka", "Nunito", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, bx + 26, by + 12.5);
    ctx.restore();
  }

  /**
   * Master per-frame render call.
   */
  function render(dt, renderState = {}, renderables = [], camera) {
    const stepDt = Math.min(Math.max(dt || 0.016, 0), 0.1);
    const time = Number.isFinite(renderState.time) ? renderState.time : performance.now() * 0.001;
    const tod = renderState.timeOfDayInfo || { nightFactor: 0, goldenFactor: 0, phase: 'day' };
    const weather = renderState.weather || renderState.gameState?.weather || 'sunny';
    const player = renderState.player || null;

    const nightFactor = Math.max(0, Math.min(1, Number(tod.nightFactor) || 0));
    const goldenFactor = Math.max(0, Math.min(1, Number(tod.goldenFactor) || (weather === 'golden' ? 0.65 : 0)));
    // Buildings & lanterns start glowing warmly right as Golden Hour deepens!
    const glowFactor = Math.min(1, nightFactor * 1.15 + goldenFactor * 0.48);

    const zoom = camera?.zoom || 3;
    const camX = (camera?.x ?? (worldMap.width * T * 0.5)) - (camera?.shakeOffsetX || 0);
    const camY = (camera?.y ?? (worldMap.height * T * 0.5)) - (camera?.shakeOffsetY || 0);

    // Visible world rectangle
    const halfViewW = viewW / (2 * zoom);
    const halfViewH = viewH / (2 * zoom);
    const viewLeft = camX - halfViewW;
    const viewTop = camY - halfViewH;
    const viewRight = camX + halfViewW;
    const viewBottom = camY + halfViewH;

    // 1. Clear & establish crisp camera transform (pixel-snapped origin!)
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = PAL.grassShade;
    ctx.fillRect(0, 0, viewW, viewH);

    // World-space transform aligned cleanly with camera.worldToScreen()
    const txOrigin = Math.round(viewW * 0.5 - camX * zoom);
    const tyOrigin = Math.round(viewH * 0.5 - camY * zoom);
    ctx.translate(txOrigin, tyOrigin);
    ctx.scale(zoom, zoom);

    // 2. Blit Pre-Baked World Terrain Canvas (Single GPU draw call for all static ground & paths!)
    const sx = Math.max(0, Math.floor(viewLeft) - 2);
    const sy = Math.max(0, Math.floor(viewTop) - 2);
    const sx2 = Math.min(terrainBake.canvas.width, Math.ceil(viewRight) + 2);
    const sy2 = Math.min(terrainBake.canvas.height, Math.ceil(viewBottom) + 2);
    if (sx2 > sx && sy2 > sy) {
      ctx.drawImage(terrainBake.canvas, sx, sy, sx2 - sx, sy2 - sy, sx, sy, sx2 - sx, sy2 - sy);
    }

    // 3. Draw Animated Strawberry Creek Water, Bridges & Swaying California Poppies in viewport!
    const startTx = Math.max(0, Math.floor(viewLeft / T) - 1);
    const startTy = Math.max(0, Math.floor(viewTop / T) - 1);
    const endTx = Math.min(worldMap.width - 1, Math.ceil(viewRight / T) + 1);
    const endTy = Math.min(worldMap.height - 1, Math.ceil(viewBottom / T) + 1);
    tileset.drawAnimatedTerrainInView(ctx, terrainBake, startTx, startTy, endTx, endTy, time);

    // 4. Draw Ground-Flush Props & Landmarks (Bronze UC Seal, NL Parking Bays, Picnic Blankets, Poppies!)
    const animFlowerF = Math.floor(time * 2.1);
    for (let i = 0; i < groundItems.length; i++) {
      const gi = groundItems[i];
      const sp = gi.sprite;
      if (gi.drawX + sp.w < viewLeft - 16 || gi.drawX > viewRight + 16 ||
          gi.drawY + sp.h < viewTop - 16 || gi.drawY > viewBottom + 16) continue;
      const img = sp.frames ? sp.frames[(animFlowerF + i) % sp.frames.length] : sp.canvas;
      ctx.drawImage(img, gi.drawX, gi.drawY);
      if (glowFactor > 0.05 && sp.nightCanvas) {
        ctx.save();
        ctx.globalAlpha = glowFactor;
        ctx.drawImage(sp.nightCanvas, gi.drawX, gi.drawY);
        ctx.restore();
      }
    }

    // 5. Build Master Y-Sorted Queue (Buildings, Split Sather Gate Arch, Trees, Props, Player, NPCs, Wildlife!)
    drawQueue.length = 0;

    // 5a. Visible Buildings (+ Overhead Pass-Under Layer for Sather Gate + Smooth Roof Overhang Fade!)
    const bList = buildingBank.list;
    const pxPlayer = player ? player.x : -9999;
    const pyPlayer = player ? player.y : -9999;
    const playerAlt = Math.max(0, Number(player?.altitude) || 0);
    const playerOnRoof = Boolean(player?.onRoof);
    const playerElevated = playerAlt > 8 || playerOnRoof;

    for (let i = 0; i < bList.length; i++) {
      const b = bList[i];
      const bw = b.baseCanvas.width;
      const bh = b.baseCanvas.height;
      // Generous vertical cull margin so tall towers (Campanile 158px, Dorms 64px) never pop in/out!
      if (b.worldX + bw < viewLeft - 48 || b.worldX > viewRight + 48 ||
          b.worldY + bh < viewTop - 48 || b.worldY > viewBottom + 180) continue;

      // Gentle Stardew roof-overhang fade ONLY when player is deeply hidden behind a tall spire/roof
      // (never ghost buildings when airborne/onRoof OR when standing at a north-facing doorTile!)
      const bFootTop = (b.def?.ty ?? 0) * T;
      const isNorthDoor = b.def?.doorTile && b.def.doorTile.y < b.def.ty;
      const overhangH = bFootTop - b.worldY;
      const behindTallRoof = !b.passUnder
        && !playerElevated
        && !isNorthDoor
        && overhangH >= 38
        && (pyPlayer < bFootTop - 4)
        && (pyPlayer > b.worldY + 18)
        && (pxPlayer > b.worldX + 10)
        && (pxPlayer < b.worldX + bw - 10);

      drawQueue.push({
        y: b.sortY,
        draw: () => {
          if (behindTallRoof) {
            ctx.save();
            ctx.globalAlpha = 0.68;
            ctx.drawImage(b.baseCanvas, b.worldX, b.worldY);
            if (glowFactor > 0.05 && b.nightCanvas) {
              ctx.globalAlpha = glowFactor * 0.68;
              ctx.drawImage(b.nightCanvas, b.worldX, b.worldY);
            }
            ctx.restore();
          } else {
            ctx.drawImage(b.baseCanvas, b.worldX, b.worldY);
            if (glowFactor > 0.05 && b.nightCanvas) {
              ctx.save();
              ctx.globalAlpha = glowFactor;
              ctx.drawImage(b.nightCanvas, b.worldX, b.worldY);
              ctx.restore();
            }
          }
        },
      });

      // Overhead arch layer (e.g. Sather Gate bronze arch so player walks cleanly UNDER!)
      if (b.overCanvas) {
        drawQueue.push({
          y: b.overSortY,
          draw: () => {
            ctx.drawImage(b.overCanvas, b.worldX, b.worldY);
            if (glowFactor > 0.05 && b.overNightCanvas) {
              ctx.save();
              ctx.globalAlpha = glowFactor;
              ctx.drawImage(b.overNightCanvas, b.worldX, b.worldY);
              ctx.restore();
            }
          },
        });
      }
    }

    // 5b. Visible Trees, Micro-Landmarks & Props
    const animF4 = Math.floor(time * 5.2);
    const boothTierIdx = Math.max(0, Math.min(2, ((renderState.gameState?.startup?.boothTier) || 1) - 1));

    for (let i = 0; i < sortedStaticProps.length; i++) {
      const item = sortedStaticProps[i];
      // Dynamically reflect Sproul Launch Booth upgrade Tier 1 -> Tier 2 -> Tier 3 in real time!
      const isBooth = item.id === 'sproul_booth' || item.id === 'kulatak_booth';
      const sp = isBooth ? floraBank.getProp('kulatak_booth', boothTierIdx).sprite : item.sprite;
      const drawX = isBooth ? Math.round(item.x - sp.anchorX) : item.drawX;
      const drawY = isBooth ? Math.round(item.y + 2 - sp.anchorY) : item.drawY;

      if (drawX + sp.w < viewLeft - 24 || drawX > viewRight + 24 ||
          drawY + sp.h < viewTop - 24 || drawY > viewBottom + 64) continue;

      if (item.kind === 'tree') {
        drawQueue.push({
          y: item.y,
          draw: () => {
            // Draw crisp tree trunk & shadow first
            ctx.drawImage(sp.trunkCanvas, drawX, drawY);

            // Smooth Stardew Canopy Alpha Fade when player walks directly behind tree crown!
            const dxP = Math.abs(pxPlayer - item.x);
            const behindCanopy = (pyPlayer < item.y - 2) && (pyPlayer > item.y - (sp.anchorY - sp.canopyTop) - 4) && (dxP < sp.w * 0.42);
            const sway = Math.round(Math.sin(time * 1.45 + item.phase) * sp.swayAmp);

            if (behindCanopy) {
              ctx.save();
              ctx.globalAlpha = 0.46;
              ctx.drawImage(sp.canopyCanvas, drawX + sway, drawY);
              ctx.restore();
            } else {
              ctx.drawImage(sp.canopyCanvas, drawX + sway, drawY);
            }
          },
        });
      } else {
        drawQueue.push({
          y: item.y,
          draw: () => {
            const img = sp.frames ? sp.frames[(animF4 + i) % sp.frames.length] : sp.canvas;
            ctx.drawImage(img, drawX, drawY);
            if (glowFactor > 0.05 && (sp.nightFrames || sp.nightCanvas)) {
              const nImg = sp.nightFrames ? sp.nightFrames[(animF4 + i) % sp.nightFrames.length] : sp.nightCanvas;
              ctx.save();
              ctx.globalAlpha = glowFactor;
              ctx.drawImage(nImg, drawX, drawY);
              ctx.restore();
            }
          },
        });
      }
    }

    // 5c. Dynamic Renderables (Player, 51 NPCs, Oski, Wildlife & Online Arena peers/flags!)
    const worldH = worldMap.height * T;
    const worldW = worldMap.width * T;
    const elevatedDrawList = [];

    const onlineRenderables = renderState.onlineRenderables || [];
    const allDynamic = onlineRenderables.length > 0 ? [...renderables, ...onlineRenderables] : renderables;

    for (let i = 0; i < allDynamic.length; i++) {
      const r = allDynamic[i];
      if (!r || typeof r.draw !== 'function') continue;
      if (r.ground) {
        // Ground-flush arena overlays (e.g. CTF Blue/Gold base circles) draw first!
        drawQueue.push({
          y: -10000,
          draw: () => r.draw(ctx, time, nightFactor),
        });
      } else if (r.elevated || (playerElevated && (r.isPlayer || r.altitude > 8 || r.onRoof))) {
        // Airborne / Rooftop entities (Glider, Spider-Bear on roofs, high Pogo leaps) ALWAYS draw above buildings!
        elevatedDrawList.push(r);
      } else {
        drawQueue.push({
          y: (r.y || 0) + (r.sortOffset || 0),
          draw: () => r.draw(ctx, time, nightFactor),
        });
      }
    }

    // Execute seamless Y-sorted depth pass!
    drawQueue.sort((a, b) => a.y - b.y);
    for (let i = 0; i < drawQueue.length; i++) {
      drawQueue[i].draw();
    }

    // 5d. Spider-Bear Silk Web-Line & Rooftop Anchor Web-Splat Star + Elevated Airborne/Rooftop Entities!
    const wl = player?.webLine;
    if (wl && (wl.timer === undefined || wl.timer > 0)) {
      const x1 = Math.round(wl.fromX ?? wl.x1 ?? player.x);
      const y1 = Math.round((wl.fromY ?? wl.y1 ?? (player.y - 10 - playerAlt)));
      const x2 = Math.round(wl.toX ?? wl.x2 ?? player.x);
      const y2 = Math.round(wl.toY ?? wl.y2 ?? player.y);
      const alpha = (wl.maxTimer && wl.timer !== undefined)
        ? Math.min(1, Math.max(0.25, wl.timer / wl.maxTimer))
        : 0.95;

      ctx.save();
      ctx.globalAlpha = alpha;
      // Crisp pixel-stepped taut silk web strand (dark outline shadow + bright white-silver silk core!)
      const dx = x2 - x1;
      const dy = y2 - y1;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
      for (let s = 0; s <= steps; s++) {
        const px0 = Math.round(x1 + (dx * s) / steps);
        const py0 = Math.round(y1 + (dy * s) / steps);
        ctx.fillStyle = 'rgba(28, 42, 66, 0.55)';
        ctx.fillRect(px0, py0 + 1, 1, 1);
        ctx.fillStyle = (s & 3) === 0 ? '#bce8ff' : '#ffffff';
        ctx.fillRect(px0, py0, 1, 1);
      }
      // Radiating 8-point pixel web-splat star pinned to rooftop anchor!
      const rays = [[-4, 0], [4, 0], [0, -4], [0, 4], [-3, -3], [3, -3], [-3, 3], [3, 3]];
      ctx.fillStyle = '#cceeff';
      for (const [rx, ry] of rays) {
        ctx.fillRect(x2 + rx, y2 + ry, 1, 1);
        ctx.fillRect(x2 + Math.round(rx * 0.5), y2 + Math.round(ry * 0.5), 1, 1);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x2 - 1, y2 - 1, 3, 3);
      ctx.restore();
    }

    // Draw elevated airborne/rooftop entities cleanly ABOVE all building roofs & trees!
    if (elevatedDrawList.length > 0) {
      elevatedDrawList.sort((a, b) => ((a.y || 0) + (a.sortOffset || 0)) - ((b.y || 0) + (b.sortOffset || 0)));
      for (let i = 0; i < elevatedDrawList.length; i++) {
        elevatedDrawList[i].draw(ctx, time, nightFactor);
      }
    }

    // 6. Rising Warm Grill/Udon/Firepit Steam Wisps & World Ambient Particles
    // 6a. Subtle steam wisps rising from Top Dog, Marugame Udon, Sliver, Freehouse & Jupiter fire pits!
    for (let i = 0; i < atmo.steamAnchors.length; i++) {
      const sa = atmo.steamAnchors[i];
      if (sa.x < viewLeft - 24 || sa.x > viewRight + 24 || sa.y < viewTop - 24 || sa.y > viewBottom + 24) continue;
      for (let p = 0; p < 3; p++) {
        const life = (time * 0.55 + i * 0.37 + p * 0.33) % 1;
        const sx0 = Math.round(sa.x + Math.sin(life * 5 + i + p) * 3);
        const sy0 = Math.round(sa.y - life * 16);
        ctx.fillStyle = `rgba(255, 248, 232, ${(1 - life) * 0.38})`;
        ctx.fillRect(sx0, sy0, 2 + (life > 0.5 ? 1 : 0), 2);
      }
    }

    // 6b. Gently drifting golden California oak leaves & blossoms
    for (let i = 0; i < atmo.leaves.length; i++) {
      const lf = atmo.leaves[i];
      lf.x = (lf.x + lf.vx * stepDt) % worldW;
      lf.y = (lf.y + (lf.vy + Math.sin(time * 2 + lf.phase) * 3) * stepDt) % worldH;
      if (lf.x < viewLeft - 6 || lf.x > viewRight + 6 || lf.y < viewTop - 6 || lf.y > viewBottom + 6) continue;
      ctx.fillStyle = lf.color;
      ctx.fillRect(Math.round(lf.x), Math.round(lf.y), lf.size + 1, lf.size);
    }

    // 6c. Magical Golden Fireflies around Faculty Glade, Memorial Glade & Strawberry Creek at Dusk/Night!
    if (glowFactor > 0.25) {
      const ffAlpha = (glowFactor - 0.25) / 0.75;
      for (let i = 0; i < atmo.fireflies.length; i++) {
        const ff = atmo.fireflies[i];
        const fx = ff.ax + Math.cos(time * ff.speed + ff.phase) * ff.rad;
        const fy = ff.ay + Math.sin(time * ff.speed * 1.3 + ff.phase) * (ff.rad * 0.65);
        if (fx < viewLeft - 8 || fx > viewRight + 8 || fy < viewTop - 8 || fy > viewBottom + 8) continue;
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 3.8 + ff.phase * 2));
        ctx.fillStyle = `rgba(255, 234, 128, ${ffAlpha * pulse * 0.35})`;
        ctx.fillRect(Math.round(fx) - 1, Math.round(fy) - 1, 4, 4);
        ctx.fillStyle = `rgba(255, 250, 196, ${ffAlpha * pulse})`;
        ctx.fillRect(Math.round(fx), Math.round(fy), 2, 2);
      }
    }

    // 7. High-Altitude Sky Renderables (Campanile Peregrine Falcons circling above Sather Tower!)
    const skyRenderables = renderState.skyRenderables || [];
    for (let i = 0; i < skyRenderables.length; i++) {
      const sr = skyRenderables[i];
      if (sr && typeof sr.draw === 'function') {
        sr.draw(ctx, time, nightFactor);
      }
    }

    // 8. Soft Drifting Daytime Cloud Shadows (Sunlit Bay Area Breeze!)
    if (nightFactor < 0.5 && weather !== 'drizzle') {
      const cloudAlpha = (1 - nightFactor * 2) * (weather === 'fog' ? 0.04 : 0.065);
      ctx.fillStyle = `rgba(26, 48, 66, ${cloudAlpha})`;
      for (let c = 0; c < 6; c++) {
        const cx0 = ((time * (10 + c * 2) + c * 470) % (worldW + 300)) - 150;
        const cy0 = 160 + c * 280;
        if (cx0 + 180 < viewLeft || cx0 - 180 > viewRight || cy0 + 90 < viewTop || cy0 - 90 > viewBottom) continue;
        ctx.beginPath();
        ctx.ellipse(cx0, cy0, 130 + (c & 1) * 40, 52 + (c % 3) * 14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore(); // Back to screen coordinates!

    // 9. Dynamic Time-of-Day Grading & Cozy Offscreen Radial Lightmap (Golden Hour -> Coastal Twilight Blue!)
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 9a. Warm California Golden Hour Wash + Western Bay Sunbeams!
    if (goldenFactor > 0.02) {
      const warmGrad = ctx.createLinearGradient(0, 0, viewW, viewH);
      warmGrad.addColorStop(0, `rgba(255, 178, 88, ${goldenFactor * 0.24})`);
      warmGrad.addColorStop(0.55, `rgba(255, 136, 72, ${goldenFactor * 0.14})`);
      warmGrad.addColorStop(1, `rgba(116, 72, 138, ${goldenFactor * 0.16})`);
      ctx.fillStyle = warmGrad;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // 9b. Deep Coastal Twilight Blue Darkness Blanket with Punched-Out Warm Radial Halos!
    if (nightFactor > 0.03) {
      const lw = lightCanvas.width;
      const lh = lightCanvas.height;
      const scaleL = lw / Math.max(1, viewW);

      lightCtx.globalCompositeOperation = 'source-over';
      lightCtx.clearRect(0, 0, lw, lh);
      // Rich Stardew coastal indigo-blue (never harsh muddy black — buildings stay lovingly readable!)
      const darkAlpha = Math.min(0.60, nightFactor * 0.60);
      lightCtx.fillStyle = `rgba(18, 30, 68, ${darkAlpha})`;
      lightCtx.fillRect(0, 0, lw, lh);

      // Punch warm light pools out of the twilight blanket!
      lightCtx.globalCompositeOperation = 'destination-out';
      const punchLight = (wx, wy, radWorld, flicker = false) => {
        if (wx + radWorld < viewLeft - 40 || wx - radWorld > viewRight + 40 ||
            wy + radWorld < viewTop - 40 || wy - radWorld > viewBottom + 40) return null;
        const sxL = (wx - camX) * zoom + viewW * 0.5;
        const syL = (wy - camY) * zoom + viewH * 0.5;
        const flick = flicker ? (0.90 + 0.12 * Math.sin(time * 13.5 + wx)) : 1.0;
        const radScreen = radWorld * zoom * flick;
        const lx = sxL * scaleL;
        const ly = syL * scaleL;
        const lr = Math.max(8, radScreen * scaleL);

        const grad = lightCtx.createRadialGradient(lx, ly, lr * 0.12, lx, ly, lr);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0.96)');
        grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.52)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        lightCtx.fillStyle = grad;
        lightCtx.beginPath();
        lightCtx.arc(lx, ly, lr, 0, Math.PI * 2);
        lightCtx.fill();

        return { sx: sxL, sy: syL, rad: radScreen };
      };

      const visibleBlooms = [];
      for (let i = 0; i < staticLightSources.length; i++) {
        const ls = staticLightSources[i];
        const hit = punchLight(ls.x, ls.y, ls.radius, ls.flicker);
        if (hit) visibleBlooms.push({ ...hit, color: ls.color, flicker: ls.flicker });
      }
      // Cozy personal twilight glow around the player!
      if (player) {
        punchLight(player.x, player.y - 8, 56, false);
      }

      // Composite twilight blanket smoothly over viewport
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(lightCanvas, 0, 0, viewW, viewH);

      // Add subtle warm golden-amber additive blooms on top for cozy Stardew lantern magic!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < visibleBlooms.length; i++) {
        const b = visibleBlooms[i];
        const bGrad = ctx.createRadialGradient(b.sx, b.sy, 2, b.sx, b.sy, b.rad * 0.85);
        bGrad.addColorStop(0, b.color);
        bGrad.addColorStop(1, 'rgba(255, 180, 70, 0)');
        ctx.globalAlpha = nightFactor * (b.flicker ? 0.24 : 0.17);
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(b.sx, b.sy, b.rad * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.imageSmoothingEnabled = false;
    }

    // 10. Dynamic Bay Area Weather Overlays (Karl the Fog & Coastal Drizzle!)
    if (weather === 'fog') {
      // Soft Karl the Fog coastal mist wisps gliding east from the Bay
      ctx.fillStyle = 'rgba(220, 232, 240, 0.14)';
      ctx.fillRect(0, 0, viewW, viewH);
      for (let i = 0; i < atmo.fogWisps.length; i++) {
        const fw = atmo.fogWisps[i];
        fw.u = (fw.u + fw.speed * stepDt) % 1.4;
        const fx = (fw.u - 0.2) * viewW;
        const fy = fw.v * viewH;
        const rx = fw.w * viewW * 0.5;
        const ry = fw.h * viewH * 0.5;
        const grad = ctx.createRadialGradient(fx, fy, rx * 0.15, fx, fy, rx);
        grad.addColorStop(0, `rgba(235, 244, 248, ${fw.alpha * 1.4})`);
        grad.addColorStop(1, 'rgba(235, 244, 248, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (weather === 'drizzle') {
      // Gentle cool coastal drizzle mist + crisp angled pixel raindrops & splashes!
      ctx.fillStyle = 'rgba(34, 58, 92, 0.13)';
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.strokeStyle = 'rgba(186, 224, 250, 0.55)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let i = 0; i < atmo.raindrops.length; i++) {
        const rd = atmo.raindrops[i];
        rd.u = (rd.u + 0.16 * rd.speed * stepDt) % 1;
        rd.v = (rd.v + 0.92 * rd.speed * stepDt) % 1;
        const rx = Math.round(rd.u * viewW);
        const ry = Math.round(rd.v * viewH);
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 3, ry + rd.len);
        // Tiny water splash ring near ground impact!
        if (rd.v > 0.93) {
          ctx.fillStyle = 'rgba(204, 236, 255, 0.45)';
          ctx.fillRect(rx - 4, ry + rd.len, 5, 1);
        }
      }
      ctx.stroke();
    }

    // 10b. Campus Event Atmospheric Overlays (Finals Week Golden Dusk & Big Game Cal Blue/Gold Confetti!)
    const activeEvent = renderState.activeEvent || renderState.gameState?.activeEvent || renderState.gameState?.startup?.activeEvent || null;
    if (activeEvent === 'finals_week') {
      // Cozy late-night cramming amber-dusk tint + subtle golden floating study motes
      ctx.fillStyle = 'rgba(255, 186, 84, 0.12)';
      ctx.fillRect(0, 0, viewW, viewH);
      for (let i = 0; i < 24; i++) {
        const mx = Math.round(((i * 97 + time * 14) % (viewW + 40)) - 20);
        const my = Math.round(((i * 53 + Math.sin(time * 1.6 + i) * 18) % viewH + viewH) % viewH);
        const pAlpha = 0.28 + 0.32 * Math.sin(time * 3 + i);
        ctx.fillStyle = `rgba(255, 232, 148, ${pAlpha.toFixed(2)})`;
        ctx.fillRect(mx, my, 2, 2);
      }
    } else if (activeEvent === 'big_game') {
      // Joyful fluttering Cal Blue & California Gold stadium confetti across campus!
      for (let i = 0; i < atmo.confetti.length; i++) {
        const cf = atmo.confetti[i];
        cf.v = (cf.v + cf.vy * stepDt) % 1;
        const cx = Math.round(((cf.u + Math.sin(time * cf.speed + cf.phase) * cf.swayAmp + 1) % 1) * viewW);
        const cy = Math.round(cf.v * viewH);
        const flutter = (Math.sin(time * cf.speed * 2 + cf.phase) > 0);
        ctx.fillStyle = cf.color;
        ctx.fillRect(cx, cy, flutter ? cf.w : cf.h, flutter ? cf.h : cf.w);
      }
    }

    ctx.restore();

    // 11. Floating Bobbing Pixel `[E]` Interaction Prompt above nearby NPC / Shop / Landmark!
    if (renderState.showHints !== false && renderState.nearbyInteractable) {
      drawInteractPrompt(renderState.nearbyInteractable, time, camera);
    }

    // 12. Cozy Stardew Door Entry/Exit Black Fade Curtain (`transitionAlpha: 0..1`)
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
    getStats() {
      return {
        buildings: buildingBank.list.length,
        groundProps: groundItems.length,
        sortedProps: sortedStaticProps.length,
        lights: staticLightSources.length,
      };
    },
  };
}
