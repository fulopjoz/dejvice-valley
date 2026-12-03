// ============================================================================
// Berkeley Valley — Player Controller & 6-Mode Sandbox Mobility Engine
// Supports:
//   1. walk   — Smooth Stardew walk + Shift sprint (forgiving corner sliding)
//   2. scooter — Hill-aware Campus Scooter (faster downhill west!)
//   3. bike   — Berkeley Road Bike (smooth momentum, downhill coast, bell)
//   4. pogo   — Springy Pogo Stick (hops over bushes, benches & Strawberry Creek!)
//   5. glider — Campanile Delta Hang-Glider (flies smoothly right over buildings!)
//   6. spider — Spider-Bear Web-Swinging (shoots web-lines onto building roofs &
//               parkours freely across rooftops!)
// Seamless indoors safety for walkable 22×16 Studio Interior + UC Seal trigger.
// ============================================================================

import { drawCharacterSprite, PLAYER_PRESETS } from './spriteGen.js';

export const MOBILITY_MODES = ['walk', 'scooter', 'bike', 'pogo', 'glider', 'spider'];

const WALK_SPEED = 72; // px/s
const SPRINT_SPEED = 108; // px/s
const SCOOTER_SPEED = 152; // px/s
const BIKE_MAX_SPEED = 178; // px/s
const POGO_SPEED = 104; // px/s
const GLIDER_SPEED = 168; // px/s
const SPIDER_GROUND_SPEED = 96; // px/s
const SPIDER_ROOF_SPEED = 114; // px/s
const COLLISION_RADIUS = 4.2; // logical pixels (16px tile)

function readMoveInput(input) {
  if (!input) return { mx: 0, my: 0, sprinting: false };
  let mx = 0;
  let my = 0;

  if (typeof input.getMoveVector === 'function') {
    const v = input.getMoveVector();
    mx = v?.x ?? v?.dx ?? 0;
    my = v?.y ?? v?.dy ?? 0;
  } else if (typeof input.moveX === 'number' || typeof input.moveY === 'number') {
    mx = input.moveX || 0;
    my = input.moveY || 0;
  } else if (typeof input.dx === 'number' || typeof input.dy === 'number') {
    mx = input.dx || 0;
    my = input.dy || 0;
  } else if (typeof input.isDown === 'function') {
    if (input.isDown('KeyA') || input.isDown('ArrowLeft')) mx -= 1;
    if (input.isDown('KeyD') || input.isDown('ArrowRight')) mx += 1;
    if (input.isDown('KeyW') || input.isDown('ArrowUp')) my -= 1;
    if (input.isDown('KeyS') || input.isDown('ArrowDown')) my += 1;
  } else if (input.keys) {
    const k = input.keys;
    if (k.left || k.KeyA || k.ArrowLeft) mx -= 1;
    if (k.right || k.KeyD || k.ArrowRight) mx += 1;
    if (k.up || k.KeyW || k.ArrowUp) my -= 1;
    if (k.down || k.KeyS || k.ArrowDown) my += 1;
  }

  const sprinting = Boolean(
    (typeof input.isSprinting === 'function' && input.isSprinting()) ||
      (typeof input.isSprint === 'function' && input.isSprint()) ||
      input.sprint ||
      input.shift ||
      (typeof input.isDown === 'function' && (input.isDown('ShiftLeft') || input.isDown('ShiftRight')))
  );

  return { mx, my, sprinting };
}

function getFootstepSurface(worldMap, tx, ty) {
  if (!worldMap || typeof worldMap.getTileAt !== 'function') return 'stone';
  const t = worldMap.getTileAt(tx, ty);
  if (!t) return 'grass';
  const path = t.path ?? 0;
  if (path === 9) return 'wood';
  if (path === 1) return 'dirt';
  if (path >= 2) return 'stone';
  return 'grass';
}

function resolveHeldItem(gameState, explicitHeld) {
  if (explicitHeld) return explicitHeld;
  if (!gameState) return null;
  const inv = gameState.inventory || gameState.hotbar;
  const idx = gameState.selectedSlot ?? gameState.activeSlot ?? 0;
  const slot = Array.isArray(inv) ? inv[idx] : null;
  if (!slot) return null;
  const id = typeof slot === 'string' ? slot : slot.id || slot.itemId;
  if (!id || id === 'scooter_pass') return null;
  if (typeof slot === 'object' && slot.qty !== undefined && slot.qty <= 0) return null;
  return id;
}

function isBuildingAtPixel(map, px, py, tileSize = 16) {
  if (!map) return false;
  const tx = Math.floor(px / tileSize);
  const ty = Math.floor(py / tileSize);
  if (typeof map.isBuildingTile === 'function') {
    return map.isBuildingTile(tx, ty);
  }
  // Graceful fallback checking buildings array directly
  if (Array.isArray(map.buildings)) {
    for (const b of map.buildings) {
      if (b.passUnder) continue;
      if (tx >= b.tx && tx < b.tx + b.w && ty >= b.ty && ty < b.ty + b.h) return true;
    }
  }
  return false;
}

function findFallbackRoofAnchor(map, fromX, fromY, probeX, probeY, dirVec = null, maxDist = 280, tileSize = 16) {
  if (!map) return null;

  // Prefer official mapData.getNearestRoofAnchor(px, py, maxDist, dirVec) from CONTRACT.md §7.1!
  if (typeof map.getNearestRoofAnchor === 'function') {
    const first = map.getNearestRoofAnchor(fromX, fromY, maxDist, dirVec);
    if (first && Math.hypot((first.landX ?? first.x) - fromX, (first.landY ?? first.y) - fromY) > 22) {
      return {
        x: first.landX ?? first.x,
        y: first.landY ?? first.y,
        anchorX: first.x,
        anchorY: first.y,
        buildingId: first.buildingId,
        isBuilding: true,
      };
    }
  }

  // Smart fallback: pick best building rooftop anchor in facing direction
  let best = null;
  let bestScore = Infinity;
  for (const b of map.buildings || []) {
    if (b.passUnder) continue;
    const rx = (b.tx + b.w * 0.5) * tileSize;
    const ry = (b.ty + b.h * 0.5) * tileSize;
    const distFromPlayer = Math.hypot(rx - fromX, ry - fromY);
    if (distFromPlayer < 24 || distFromPlayer > maxDist) continue;
    const score = Math.hypot(rx - probeX, ry - probeY) + distFromPlayer * 0.22;
    if (score < bestScore) {
      bestScore = score;
      best = { x: rx, y: ry, anchorX: rx, anchorY: ry, buildingId: b.id, isBuilding: true };
    }
  }
  return best;
}

export function createPlayer(worldMap, gameState) {
  const tileSize = worldMap?.tileSize || 16;
  let currentMap = worldMap;

  const spawn = worldMap?.spawnTile || { x: 98, y: 92, dir: 'up' };
  const safeSpawn =
    typeof worldMap?.findNearestWalkableTile === 'function'
      ? worldMap.findNearestWalkableTile(spawn.x, spawn.y)
      : { x: spawn.x, y: spawn.y };

  const dustPuffs = [];
  let animTimer = 0;
  let stepAudioToggle = -1;
  let dustCooldown = 0;
  let wasOnUcSeal = false;
  let ucSealCooldown = 0;
  let onUcSealStepCallback = null;
  let explicitHeldItem = null;

  // Dynamic sandbox mobility physics state
  let bikeVelX = 0;
  let bikeVelY = 0;
  let pogoVz = 0;
  let pogoGroundedCooldown = 0;
  let gliderVelX = 0;
  let gliderVelY = 0;
  let gliderBobTime = 0;
  let webZip = null; // { startX, startY, targetX, targetY, startAlt, targetAlt, progress, duration, toRoof }
  let dropFalling = false;

  function spawnBurst(cx, cy, count = 6, colorA = '#f7ecd6', colorB = '#fdb515', spread = 16) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      dustPuffs.push({
        x: cx + (Math.random() - 0.5) * 6,
        y: cy - 1 + (Math.random() - 0.5) * 3,
        vx: Math.cos(ang) * spread * (0.5 + Math.random() * 0.7),
        vy: Math.sin(ang) * spread * 0.45 - 6 - Math.random() * 8,
        life: 0.34 + Math.random() * 0.22,
        maxLife: 0.56,
        size: 2.4,
        color: i % 2 === 0 ? colorA : colorB,
      });
    }
  }

  function snapToNearestSafeGround(map) {
    const m = map || currentMap || worldMap;
    const tSize = m?.tileSize || tileSize;
    if (typeof m?.isBlocked === 'function' && m.isBlocked(player.x, player.y, COLLISION_RADIUS)) {
      if (typeof m.findNearestWalkableTile === 'function') {
        const safe = m.findNearestWalkableTile(Math.floor(player.x / tSize), Math.floor(player.y / tSize));
        if (safe) {
          player.x = (safe.x + 0.5) * tSize;
          player.y = (safe.y + 0.5) * tSize;
        }
      }
    }
    player.tx = Math.floor(player.x / tSize);
    player.ty = Math.floor(player.y / tSize);
  }

  const player = {
    x: (safeSpawn.x + 0.5) * tileSize,
    y: (safeSpawn.y + 0.5) * tileSize,
    tx: safeSpawn.x,
    ty: safeSpawn.y,
    dir: spawn.dir || 'up',
    frame: 0,
    moving: false,
    sprinting: false,
    ridingBike: false, // true when scooter or bike for backward compatibility
    mobility: 'walk', // 'walk' | 'scooter' | 'bike' | 'pogo' | 'glider' | 'spider'
    altitude: 0,
    onRoof: false,
    webLine: null, // null | { fromX, fromY, toX, toY, timer, maxTimer }
    heldItem: null,
    appearance: gameState?.playerAppearance || { ...PLAYER_PRESETS[0].appearance },
    justSteppedOnUcSeal: false,

    setAppearance(app) {
      if (app) this.appearance = { ...app };
    },

    setOnUcSealStep(cb) {
      onUcSealStepCallback = typeof cb === 'function' ? cb : null;
    },

    setHeldItem(itemId) {
      explicitHeldItem = itemId || null;
      this.heldItem = explicitHeldItem;
    },

    setMobility(mode, audio, map) {
      const target = MOBILITY_MODES.includes(mode) ? mode : 'walk';
      const activeMap = map || currentMap || worldMap;
      const isInterior = Boolean(activeMap?.isInterior || (activeMap?.width || 200) <= 32);

      // Keep Studio HQ cozy on foot!
      const finalMode = isInterior ? 'walk' : target;
      const prevMode = this.mobility;
      if (finalMode === prevMode && finalMode !== 'glider') return this.mobility;

      this.mobility = finalMode;
      this.ridingBike = finalMode === 'scooter' || finalMode === 'bike';
      webZip = null;
      this.webLine = null;
      bikeVelX = 0;
      bikeVelY = 0;
      gliderVelX = 0;
      gliderVelY = 0;
      pogoVz = 0;

      if (finalMode === 'glider') {
        this.onRoof = false;
        this.altitude = Math.max(this.altitude, 28);
        dropFalling = false;
        audio?.playGliderWhoosh?.();
        spawnBurst(this.x, this.y, 8, '#ffffff', '#8cd6ff', 22);
      } else if (finalMode === 'pogo') {
        if (this.onRoof || prevMode === 'glider') {
          this.onRoof = false;
          snapToNearestSafeGround(activeMap);
        }
        this.altitude = 10;
        pogoVz = 88;
        dropFalling = false;
        audio?.playPogoBoing?.();
        spawnBurst(this.x, this.y, 6, '#fdb515', '#fff2c2', 16);
      } else if (finalMode === 'bike') {
        if (this.onRoof || prevMode === 'glider') {
          this.onRoof = false;
          snapToNearestSafeGround(activeMap);
        }
        this.altitude = 0;
        dropFalling = false;
        audio?.playBikeBell?.() || audio?.playScooterBell?.();
        spawnBurst(this.x, this.y, 6, '#f7ecd6', '#3d85cc', 18);
      } else if (finalMode === 'scooter') {
        if (this.onRoof || prevMode === 'glider') {
          this.onRoof = false;
          snapToNearestSafeGround(activeMap);
        }
        this.altitude = 0;
        dropFalling = false;
        audio?.playScooterBell?.();
        spawnBurst(this.x, this.y, 6, '#f7ecd6', '#fdb515', 18);
      } else if (finalMode === 'spider') {
        if (prevMode === 'glider') {
          if (isBuildingAtPixel(activeMap, this.x, this.y, activeMap?.tileSize || tileSize)) {
            this.onRoof = true;
            this.altitude = 26;
          } else {
            this.onRoof = false;
            dropFalling = true;
          }
        }
        audio?.playWebThwip?.() || audio?.playClick?.();
        spawnBurst(this.x, this.y - this.altitude, 7, '#ffffff', '#e63946', 18);
      } else {
        // Returning to 'walk'
        if (this.onRoof || prevMode === 'glider' || this.altitude > 4) {
          this.onRoof = false;
          this.altitude = 0;
          dropFalling = false;
          snapToNearestSafeGround(activeMap);
          spawnBurst(this.x, this.y, 6, '#ede2cc', '#fdb515', 14);
        } else {
          this.altitude = 0;
        }
      }

      return this.mobility;
    },

    cycleMobility(audio, map) {
      const idx = MOBILITY_MODES.indexOf(this.mobility);
      const next = MOBILITY_MODES[(idx + 1) % MOBILITY_MODES.length];
      return this.setMobility(next, audio, map);
    },

    toggleBike(audio, map) {
      const next = this.mobility === 'scooter' ? 'walk' : 'scooter';
      this.setMobility(next, audio, map);
      return this.ridingBike;
    },

    triggerMobilityAction(map, audio, targetWorldPos = null) {
      const activeMap = map || currentMap || worldMap;
      const isInterior = Boolean(activeMap?.isInterior || (activeMap?.width || 200) <= 32);
      if (isInterior) return false;
      const tSize = activeMap?.tileSize || tileSize;

      if (this.mobility === 'pogo') {
        // Big Spring Super-Hop! Clears bushes, benches & Strawberry Creek!
        pogoVz = 138;
        this.altitude = Math.max(this.altitude, 4);
        audio?.playPogoBoing?.();
        spawnBurst(this.x, this.y, 8, '#fdb515', '#ffffff', 20);
        return true;
      }

      if (this.mobility === 'glider') {
        // Thermal updraft boost + tailwind surge!
        this.altitude = Math.min(44, this.altitude + 10);
        const dx = this.dir === 'right' ? 1 : this.dir === 'left' ? -1 : 0;
        const dy = this.dir === 'down' ? 1 : this.dir === 'up' ? -1 : 0;
        gliderVelX += dx * 55;
        gliderVelY += dy * 55;
        audio?.playGliderWhoosh?.();
        spawnBurst(this.x, this.y - this.altitude + 10, 7, '#ffffff', '#b8e8ff', 24);
        return true;
      }

      if (this.mobility === 'spider') {
        // Shoot taut pixel web-line to nearest building roof or target & zip onto rooftops!
        const dx = this.dir === 'right' ? 1 : this.dir === 'left' ? -1 : 0;
        const dy = this.dir === 'down' ? 1 : this.dir === 'up' ? -1 : 0;
        const probeX = targetWorldPos ? targetWorldPos.x : this.x + dx * 96;
        const probeY = targetWorldPos ? targetWorldPos.y : this.y + dy * 96;

        let anchor = null;
        if (targetWorldPos && Math.hypot(targetWorldPos.x - this.x, targetWorldPos.y - this.y) <= 260) {
          if (isBuildingAtPixel(activeMap, targetWorldPos.x, targetWorldPos.y, tSize)) {
            anchor = { x: targetWorldPos.x, y: targetWorldPos.y, isBuilding: true };
          }
        }
        if (!anchor) {
          anchor = findFallbackRoofAnchor(activeMap, this.x, this.y, probeX, probeY, { x: dx, y: dy }, 280, tSize);
        }
        if (!anchor) {
          // Even in open parks, swing forward dynamically onto a tree canopy or forward arc!
          const mW = (activeMap?.width || 200) * tSize;
          const mH = (activeMap?.height || 140) * tSize;
          anchor = {
            x: Math.max(24, Math.min(mW - 24, this.x + (dx || 0.7) * 86)),
            y: Math.max(24, Math.min(mH - 24, this.y + (dy || -0.3) * 86)),
            isBuilding: false,
          };
        }

        const toRoof = Boolean(anchor.isBuilding || isBuildingAtPixel(activeMap, anchor.x, anchor.y, tSize));
        const dist = Math.hypot(anchor.x - this.x, anchor.y - this.y);
        const duration = Math.max(0.22, Math.min(0.52, dist / 290));

        webZip = {
          startX: this.x,
          startY: this.y,
          targetX: anchor.x,
          targetY: anchor.y,
          startAlt: this.altitude,
          targetAlt: toRoof ? 26 : 0,
          progress: 0,
          duration,
          toRoof,
        };

        this.webLine = {
          fromX: this.x,
          fromY: this.y - this.altitude - 14,
          toX: anchor.anchorX ?? anchor.x,
          toY: (anchor.anchorY ?? anchor.y) - (toRoof ? 26 : 16),
          timer: duration + 0.12,
          maxTimer: duration + 0.12,
        };

        this.dir =
          Math.abs(anchor.x - this.x) > Math.abs(anchor.y - this.y)
            ? anchor.x < this.x
              ? 'left'
              : 'right'
            : anchor.y < this.y
              ? 'up'
              : 'down';

        dropFalling = false;
        audio?.playWebThwip?.();
        spawnBurst(this.x, this.y - this.altitude - 8, 6, '#ffffff', '#d8f0ff', 16);
        return true;
      }

      if (this.mobility === 'bike') {
        audio?.playBikeBell?.();
        return true;
      }
      if (this.mobility === 'scooter') {
        audio?.playScooterBell?.();
        return true;
      }

      return false;
    },

    setPosition(tx, ty, dir, overrideMap) {
      const m = overrideMap || currentMap || worldMap;
      if (overrideMap) currentMap = overrideMap;
      const mW = m?.width || 200;
      const mH = m?.height || 140;
      const tSize = m?.tileSize || tileSize;
      let targetX = Math.max(1, Math.min(mW - 2, tx));
      let targetY = Math.max(1, Math.min(mH - 2, ty));
      if (
        !this.onRoof &&
        this.mobility !== 'glider' &&
        typeof m?.findNearestWalkableTile === 'function' &&
        m.isTileBlocked?.(Math.floor(targetX), Math.floor(targetY))
      ) {
        const safe = m.findNearestWalkableTile(Math.floor(targetX), Math.floor(targetY));
        if (safe) {
          targetX = safe.x;
          targetY = safe.y;
        }
      }
      this.x = (targetX + 0.5) * tSize;
      this.y = (targetY + 0.5) * tSize;
      this.tx = Math.floor(this.x / tSize);
      this.ty = Math.floor(this.y / tSize);
      if (dir) this.dir = dir;
      this.moving = false;
      this.frame = 0;
      webZip = null;
      this.webLine = null;
      if (mW <= 32 || m?.isInterior) {
        this.mobility = 'walk';
        this.ridingBike = false;
        this.altitude = 0;
        this.onRoof = false;
      }
    },

    setActiveMap(map) {
      if (map) currentMap = map;
      if (currentMap && (currentMap.isInterior || currentMap.width <= 32)) {
        this.mobility = 'walk';
        this.ridingBike = false;
        this.altitude = 0;
        this.onRoof = false;
        webZip = null;
        this.webLine = null;
      }
    },

    getFacingTile() {
      const tSize = currentMap?.tileSize || tileSize;
      const dx = this.dir === 'right' ? 1 : this.dir === 'left' ? -1 : 0;
      const dy = this.dir === 'down' ? 1 : this.dir === 'up' ? -1 : 0;
      return {
        tx: this.tx + dx,
        ty: this.ty + dy,
        x: (this.tx + dx + 0.5) * tSize,
        y: (this.ty + dy + 0.5) * tSize,
      };
    },

    update(dt, input, map, state, audio) {
      const clampedDt = Math.min(dt, 0.05);
      const activeMap = map || currentMap || worldMap;
      currentMap = activeMap;
      const activeState = state || gameState;
      const activeTileSize = activeMap?.tileSize || tileSize;
      const mapW = activeMap?.width || 200;
      const mapH = activeMap?.height || 140;
      const worldW = mapW * activeTileSize;
      const worldH = mapH * activeTileSize;
      const isInterior = Boolean(activeMap?.isInterior || mapW <= 32);

      if (isInterior && this.mobility !== 'walk') {
        this.mobility = 'walk';
        this.ridingBike = false;
        this.altitude = 0;
        this.onRoof = false;
        webZip = null;
        this.webLine = null;
      }

      this.justSteppedOnUcSeal = false;
      if (ucSealCooldown > 0) ucSealCooldown = Math.max(0, ucSealCooldown - clampedDt);
      if (pogoGroundedCooldown > 0) pogoGroundedCooldown = Math.max(0, pogoGroundedCooldown - clampedDt);

      // Keep held item & appearance synced with gameState
      if (activeState?.playerAppearance && activeState.playerAppearance !== this.appearance) {
        this.appearance = activeState.playerAppearance;
      }
      this.heldItem = resolveHeldItem(activeState, explicitHeldItem);

      // Update dust puffs, wind streaks & sparkles
      for (let i = dustPuffs.length - 1; i >= 0; i--) {
        const p = dustPuffs[i];
        p.life -= clampedDt;
        if (p.life <= 0) {
          dustPuffs.splice(i, 1);
          continue;
        }
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vx *= 0.92;
        p.vy *= 0.92;
      }

      // Decay active webLine timer
      if (this.webLine) {
        this.webLine.timer -= clampedDt;
        this.webLine.fromX = this.x;
        this.webLine.fromY = this.y - this.altitude - 14;
        if (this.webLine.timer <= 0) {
          this.webLine = null;
        }
      }

      // --- SPIDER-BEAR ACTIVE WEB-ZIP MOTION ---
      if (webZip) {
        webZip.progress = Math.min(1, webZip.progress + clampedDt / webZip.duration);
        const t = webZip.progress;
        // Snappy smoothstep zip + soaring parabolic spider arc!
        const ease = t * t * (3 - 2 * t);
        this.x = webZip.startX + (webZip.targetX - webZip.startX) * ease;
        this.y = webZip.startY + (webZip.targetY - webZip.startY) * ease;
        const arcBoost = Math.sin(t * Math.PI) * 18;
        this.altitude = webZip.startAlt + (webZip.targetAlt - webZip.startAlt) * ease + arcBoost;
        this.moving = true;
        this.frame = 1;

        if (webZip.progress >= 1) {
          this.onRoof = webZip.toRoof;
          this.altitude = webZip.toRoof ? 26 : 0;
          if (!webZip.toRoof) snapToNearestSafeGround(activeMap);
          spawnBurst(this.x, this.y - this.altitude, 7, '#ffffff', '#fdb515', 16);
          webZip = null;
        }

        this.tx = Math.floor(this.x / activeTileSize);
        this.ty = Math.floor(this.y / activeTileSize);
        return;
      }

      const { mx, my, sprinting } = readMoveInput(input);
      const mag = Math.hypot(mx, my);
      const hasInput = mag > 0.05;
      const nx = hasInput ? mx / Math.max(1, mag) : 0;
      const ny = hasInput ? my / Math.max(1, mag) : 0;

      if (hasInput) {
        if (Math.abs(nx) > Math.abs(ny) * 1.05) {
          this.dir = nx < 0 ? 'left' : 'right';
        } else {
          this.dir = ny < 0 ? 'up' : 'down';
        }
      }

      // Check Caffeine Mastery skill (-30% energy drain) + low-energy fatigue for Tag/CTF!
      const skills = activeState?.startup?.skills || activeState?.startup?.unlockedSkills || [];
      const drainScale = Array.isArray(skills) && skills.includes('caffeine_mastery') ? 0.7 : 1.0;
      const energyVal = activeState?.energy ?? 100;
      const isFatigued = energyVal < 20 && this.mobility === 'walk';

      // Global food/spirit speed buffs
      let buffMult = 1.0;
      if ((activeState?.buffs?.speedTimer || activeState?.speedBoostTimer || 0) > 0) buffMult *= 1.18;
      if ((activeState?.spiritBoostTimer || 0) > 0) buffMult *= 1.12;
      if (activeState?.founderBuff?.speedBonus) buffMult *= 1 + activeState.founderBuff.speedBonus;

      const blockedGround = (px, py) =>
        typeof activeMap?.isBlocked === 'function' ? activeMap.isBlocked(px, py, COLLISION_RADIUS) : false;

      const prevX = this.x;
      const prevY = this.y;

      // =====================================================================
      // MODE A: CAMPANILE DELTA HANG-GLIDER (soars right over buildings!)
      // =====================================================================
      if (this.mobility === 'glider') {
        gliderBobTime += clampedDt;
        const targetAlt = 34 + Math.sin(gliderBobTime * 2.5) * 3.2;
        this.altitude += (targetAlt - this.altitude) * Math.min(1, clampedDt * 5);

        const targetVx = hasInput ? nx * GLIDER_SPEED * buffMult : gliderVelX * 0.88;
        const targetVy = hasInput ? ny * GLIDER_SPEED * buffMult : gliderVelY * 0.88;
        gliderVelX += (targetVx - gliderVelX) * Math.min(1, clampedDt * 5.2);
        gliderVelY += (targetVy - gliderVelY) * Math.min(1, clampedDt * 5.2);

        this.x = Math.max(20, Math.min(worldW - 20, this.x + gliderVelX * clampedDt));
        this.y = Math.max(26, Math.min(worldH - 20, this.y + gliderVelY * clampedDt));
        this.moving = Math.hypot(gliderVelX, gliderVelY) > 12;
        this.sprinting = false;

        animTimer += clampedDt * 5.5;
        this.frame = Math.floor(animTimer) % 2;

        // Wingtip white wind streak particles!
        dustCooldown -= clampedDt;
        if (dustCooldown <= 0) {
          dustCooldown = 0.08;
          for (const side of [-14, 14]) {
            dustPuffs.push({
              x: this.x + side,
              y: this.y - this.altitude - 18,
              vx: -gliderVelX * 0.25,
              vy: -gliderVelY * 0.25,
              life: 0.28,
              maxLife: 0.28,
              size: 2.0,
              color: 'rgba(255,255,255,0.88)',
            });
          }
        }
      }
      // =====================================================================
      // MODE B: SPIDER-BEAR ROOFTOP PARKOUR (runs on top of buildings!)
      // =====================================================================
      else if (this.mobility === 'spider' && (this.onRoof || dropFalling)) {
        // Pressing Shift on a roof drops smoothly down to street level!
        if (sprinting && this.onRoof) {
          this.onRoof = false;
          dropFalling = true;
        }

        if (dropFalling) {
          this.altitude = Math.max(0, this.altitude - 135 * clampedDt);
          if (hasInput) {
            this.x = Math.max(12, Math.min(worldW - 12, this.x + nx * SPIDER_GROUND_SPEED * clampedDt));
            this.y = Math.max(14, Math.min(worldH - 12, this.y + ny * SPIDER_GROUND_SPEED * clampedDt));
          }
          if (this.altitude <= 0) {
            dropFalling = false;
            snapToNearestSafeGround(activeMap);
            spawnBurst(this.x, this.y, 6, '#ede2cc', '#ffffff', 14);
          }
        } else {
          // Running freely across building rooftops!
          this.altitude = 26;
          if (hasInput) {
            const spd = SPIDER_ROOF_SPEED * buffMult;
            const candX = Math.max(12, Math.min(worldW - 12, this.x + nx * spd * clampedDt));
            const candY = Math.max(14, Math.min(worldH - 12, this.y + ny * spd * clampedDt));
            this.x = candX;
            this.y = candY;

            // If we stepped completely off a rooftop into open street, leap down gracefully!
            if (!isBuildingAtPixel(activeMap, this.x, this.y, activeTileSize)) {
              // Check small 12px bridge tolerance so nearby roof wings feel effortless
              const nearRoof =
                isBuildingAtPixel(activeMap, this.x + 12, this.y, activeTileSize) ||
                isBuildingAtPixel(activeMap, this.x - 12, this.y, activeTileSize) ||
                isBuildingAtPixel(activeMap, this.x, this.y + 12, activeTileSize) ||
                isBuildingAtPixel(activeMap, this.x, this.y - 12, activeTileSize);
              if (!nearRoof) {
                this.onRoof = false;
                dropFalling = true;
              }
            }

            animTimer += clampedDt * 10;
            this.frame = Math.floor(animTimer) % 4;
            this.moving = true;
          } else {
            this.moving = false;
            this.frame = 0;
          }
        }
      }
      // =====================================================================
      // MODE C: SPRINGY POGO STICK (hops over bushes, benches & creeks!)
      // =====================================================================
      else if (this.mobility === 'pogo') {
        const GRAVITY = 420;
        pogoVz -= GRAVITY * clampedDt;
        this.altitude += pogoVz * clampedDt;

        if (this.altitude <= 0) {
          this.altitude = 0;
          // Continuous rhythmic bounce while moving or standing on water/obstacle
          const overBlocked = blockedGround(this.x, this.y);
          if (hasInput || overBlocked) {
            pogoVz = overBlocked ? 128 : 96;
            if (pogoGroundedCooldown <= 0) {
              pogoGroundedCooldown = 0.24;
              audio?.playPogoBoing?.();
              spawnBurst(this.x, this.y, 4, '#ede2cc', '#fdb515', 12);
            }
          } else {
            // Gentle idle pogo hop!
            pogoVz = 62;
          }
        }

        if (hasInput) {
          const spd = POGO_SPEED * buffMult;
          const stepX = nx * spd * clampedDt;
          const stepY = ny * spd * clampedDt;
          // While airborne (altitude > 5), pogo hops OVER bushes, benches, & Strawberry Creek (only solid buildings block)!
          const isPogoBlocked = (px, py) => {
            if (px < 12 || px > worldW - 12 || py < 14 || py > worldH - 12) return true;
            if (this.altitude > 5) {
              return isBuildingAtPixel(activeMap, px, py, activeTileSize);
            }
            return blockedGround(px, py);
          };
          if (!isPogoBlocked(this.x + stepX, this.y)) this.x += stepX;
          if (!isPogoBlocked(this.x, this.y + stepY)) this.y += stepY;
          this.moving = true;
        } else {
          this.moving = false;
        }
        this.frame = this.altitude > 5 ? 1 : 0;
        this.sprinting = false;
      }
      // =====================================================================
      // MODE D: BERKELEY ROAD BIKE (smooth momentum + fast downhill coast!)
      // =====================================================================
      else if (this.mobility === 'bike') {
        this.altitude = 0;
        let maxSpd = BIKE_MAX_SPEED * buffMult;
        // Berkeley slope physics: glide fast downhill west toward Downtown!
        if (nx > 0.25 && this.tx > mapW * 0.55) maxSpd *= 0.89;
        else if (nx < -0.25 && this.tx < mapW * 0.75) maxSpd *= 1.15;

        const targetVx = hasInput ? nx * maxSpd : 0;
        const targetVy = hasInput ? ny * maxSpd : 0;
        const accel = hasInput ? 6.5 : 5.2;
        bikeVelX += (targetVx - bikeVelX) * Math.min(1, clampedDt * accel);
        bikeVelY += (targetVy - bikeVelY) * Math.min(1, clampedDt * accel);

        const stepX = bikeVelX * clampedDt;
        const stepY = bikeVelY * clampedDt;
        if (Math.abs(stepX) > 0.01) {
          const candX = Math.max(8, Math.min(worldW - 8, this.x + stepX));
          if (!blockedGround(candX, this.y)) {
            this.x = candX;
          } else {
            bikeVelX *= 0.2;
            for (const nudge of [2, -2, 4, -4, 6, -6]) {
              const tryY = Math.max(12, Math.min(worldH - 8, this.y + nudge));
              if (!blockedGround(candX, tryY)) {
                this.y += Math.sign(nudge) * Math.min(Math.abs(nudge), Math.abs(stepX) * 0.8);
                break;
              }
            }
          }
        }
        if (Math.abs(stepY) > 0.01) {
          const candY = Math.max(12, Math.min(worldH - 8, this.y + stepY));
          if (!blockedGround(this.x, candY)) {
            this.y = candY;
          } else {
            bikeVelY *= 0.2;
            for (const nudge of [2, -2, 4, -4, 6, -6]) {
              const tryX = Math.max(8, Math.min(worldW - 8, this.x + nudge));
              if (!blockedGround(tryX, candY)) {
                this.x += Math.sign(nudge) * Math.min(Math.abs(nudge), Math.abs(stepY) * 0.8);
                break;
              }
            }
          }
        }

        const movedDist = Math.hypot(this.x - prevX, this.y - prevY);
        this.moving = movedDist > 0.06;
        if (this.moving) {
          animTimer += clampedDt * 12;
          this.frame = Math.floor(animTimer) % 2;
          dustCooldown -= clampedDt;
          if (dustCooldown <= 0) {
            dustCooldown = 0.085;
            dustPuffs.push({
              x: this.x - (bikeVelX / Math.max(1, Math.hypot(bikeVelX, bikeVelY))) * 7,
              y: this.y - 1,
              vx: -bikeVelX * 0.08 + (Math.random() - 0.5) * 6,
              vy: -5 - Math.random() * 5,
              life: 0.30,
              maxLife: 0.30,
              size: 2.3,
              color: '#ede2cc',
            });
          }
        } else {
          this.frame = 0;
        }
        this.sprinting = false;
      }
      // =====================================================================
      // MODE E: WALK, CAMPUS SCOOTER & SPIDER-BEAR GROUND PARKOUR
      // =====================================================================
      else {
        this.altitude = 0;
        if (hasInput) {
          const isScooter = this.mobility === 'scooter';
          const isSpiderGround = this.mobility === 'spider';
          const hasEnergyForSprint = !activeState || energyVal > 8;
          const canSprint = sprinting && !isScooter && hasEnergyForSprint;
          this.sprinting = canSprint;

          let speed = isScooter
            ? SCOOTER_SPEED
            : isSpiderGround
              ? canSprint
                ? 128
                : SPIDER_GROUND_SPEED
              : canSprint
                ? SPRINT_SPEED
                : WALK_SPEED;

          if (isFatigued) speed *= 0.72;

          // Berkeley hill slope physics on Campus Scooter
          if (isScooter) {
            const curElev =
              activeMap?.elevation && this.ty >= 0 && this.ty < mapH && this.tx >= 0 && this.tx < mapW
                ? activeMap.elevation[this.ty * mapW + this.tx]
                : 0;
            const nextTx = Math.max(0, Math.min(mapW - 1, Math.floor((this.x + nx * 16) / activeTileSize)));
            const nextTy = Math.max(0, Math.min(mapH - 1, Math.floor((this.y + ny * 16) / activeTileSize)));
            const nextElev = activeMap?.elevation ? activeMap.elevation[nextTy * mapW + nextTx] : 0;

            if (nextElev > curElev || (nx > 0.25 && this.tx > mapW * 0.54)) {
              speed *= 0.87;
            } else if (nextElev < curElev || (nx < -0.25 && this.tx < mapW * 0.72)) {
              speed *= 1.13;
            }
          }

          speed *= buffMult;

          // Energy drain when sprinting (or higher drain during Tag/CTF so eating boba/food matters!)
          if (canSprint && activeState && typeof activeState.energy === 'number') {
            const arenaActive = Boolean(activeState.activeArenaMode || activeState.onlineArenaActive);
            const drainRate = (arenaActive ? 4.4 : 2.2) * drainScale;
            activeState.energy = Math.max(5, activeState.energy - drainRate * clampedDt);
          }

          const stepX = nx * speed * clampedDt;
          const stepY = ny * speed * clampedDt;

          // Axis-separated movement with forgiving Stardew corner-sliding!
          if (stepX !== 0) {
            const candX = Math.max(8, Math.min(worldW - 8, this.x + stepX));
            if (!blockedGround(candX, this.y)) {
              this.x = candX;
            } else if (Math.abs(ny) < 0.25) {
              for (const nudge of [2, -2, 4, -4, 6, -6]) {
                const tryY = Math.max(12, Math.min(worldH - 8, this.y + nudge));
                if (!blockedGround(candX, tryY)) {
                  this.y += Math.sign(nudge) * Math.min(Math.abs(nudge), speed * clampedDt * 0.75);
                  break;
                }
              }
            }
          }

          if (stepY !== 0) {
            const candY = Math.max(12, Math.min(worldH - 8, this.y + stepY));
            if (!blockedGround(this.x, candY)) {
              this.y = candY;
            } else if (Math.abs(nx) < 0.25) {
              for (const nudge of [2, -2, 4, -4, 6, -6]) {
                const tryX = Math.max(8, Math.min(worldW - 8, this.x + nudge));
                if (!blockedGround(tryX, candY)) {
                  this.x += Math.sign(nudge) * Math.min(Math.abs(nudge), speed * clampedDt * 0.75);
                  break;
                }
              }
            }
          }

          const movedDist = Math.hypot(this.x - prevX, this.y - prevY);
          this.moving = movedDist > 0.05;

          if (this.moving) {
            const animRate = isScooter ? 11 : canSprint ? 10.5 : isSpiderGround ? 9.0 : 7.5;
            animTimer += clampedDt * animRate;
            this.frame = Math.floor(animTimer) % 4;

            if (!isScooter && (this.frame === 1 || this.frame === 3) && stepAudioToggle !== this.frame) {
              stepAudioToggle = this.frame;
              const surface = getFootstepSurface(activeMap, this.tx, this.ty);
              audio?.playFootstep?.(surface);
            }

            dustCooldown -= clampedDt;
            if ((canSprint || isScooter || activeState?.spiritBoostTimer > 0) && dustCooldown <= 0) {
              dustCooldown = isScooter ? 0.075 : 0.14;
              const golden = activeState?.spiritBoostTimer > 0 || activeState?.fourOhBlessed;
              dustPuffs.push({
                x: this.x - nx * 4 + (Math.random() - 0.5) * 4,
                y: this.y - 1 + (Math.random() - 0.5) * 2,
                vx: -nx * 10 + (Math.random() - 0.5) * 8,
                vy: -5 - Math.random() * 6,
                life: 0.34,
                maxLife: 0.34,
                size: isScooter ? 2.6 : 2.0,
                color: golden && Math.random() < 0.45 ? '#ffe07d' : '#ede2cc',
              });
            }
          } else {
            this.frame = 0;
          }
        } else {
          this.moving = false;
          this.sprinting = false;
          this.frame = 0;
          animTimer = 0;
          stepAudioToggle = -1;
        }
      }

      this.tx = Math.floor(this.x / activeTileSize);
      this.ty = Math.floor(this.y / activeTileSize);

      // Bronze UC Seal step check (only on overworld ground — flying/rooftop clears it!)
      const ucSealDef =
        !isInterior && this.altitude < 4 && !this.onRoof
          ? (activeMap?.landmarks || []).find((lm) => lm.id === 'uc_seal' || lm.triggerOnStep)
          : null;
      const onSeal = Boolean(
        ucSealDef &&
          this.tx >= ucSealDef.tx &&
          this.tx < ucSealDef.tx + (ucSealDef.w ?? 2) &&
          this.ty >= ucSealDef.ty &&
          this.ty < ucSealDef.ty + (ucSealDef.h ?? 2)
      );

      if (onSeal && !wasOnUcSeal && ucSealCooldown <= 0) {
        this.justSteppedOnUcSeal = true;
        ucSealCooldown = 4.0;
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          dustPuffs.push({
            x: this.x + Math.cos(ang) * 4,
            y: this.y - 2 + Math.sin(ang) * 3,
            vx: Math.cos(ang) * 18,
            vy: -12 + Math.sin(ang) * 10,
            life: 0.55,
            maxLife: 0.55,
            size: 2.4,
            color: i % 2 === 0 ? '#b77be8' : '#fdb515',
          });
        }
        if (onUcSealStepCallback) {
          onUcSealStepCallback(ucSealDef || { id: 'uc_seal', name: 'The Bronze UC Seal' });
        }
      }
      wasOnUcSeal = onSeal;
    },

    getRenderable() {
      const elevated = this.altitude > 10 || this.onRoof || Boolean(webZip);
      return {
        y: elevated ? this.y + 650 : this.y,
        sortOffset: elevated ? 650 : 0,
        altitude: this.altitude,
        onRoof: this.onRoof,
        draw: (ctx, time = 0, nightFactor = 0) => {
          ctx.save();

          // Ground shadow always anchored at (x, y), shrinking softly with altitude!
          const altScale = Math.max(0.42, 1 - this.altitude / 72);
          const shadowRx =
            this.mobility === 'glider'
              ? 13
              : this.mobility === 'bike' || this.mobility === 'scooter'
                ? 9.5
                : 6;
          ctx.fillStyle = `rgba(32, 22, 18, ${0.30 * altScale})`;
          ctx.beginPath();
          ctx.ellipse(
            Math.round(this.x),
            Math.round(this.y - 1),
            shadowRx * altScale,
            (this.mobility === 'glider' ? 4.5 : 3.0) * altScale,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();

          // Headlamp glow at night for Scooter & Road Bike!
          if ((this.mobility === 'scooter' || this.mobility === 'bike') && nightFactor > 0.2) {
            const dx = this.dir === 'right' ? 1 : this.dir === 'left' ? -1 : 0;
            const dy = this.dir === 'down' ? 1 : this.dir === 'up' ? -1 : 0;
            const grad = ctx.createRadialGradient(
              this.x + dx * 20,
              this.y - 6 + dy * 14,
              2,
              this.x + dx * 20,
              this.y - 6 + dy * 14,
              26
            );
            grad.addColorStop(0, `rgba(255, 240, 175, ${0.46 * nightFactor})`);
            grad.addColorStop(1, 'rgba(255, 240, 175, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(this.x + dx * 20, this.y - 6 + dy * 14, 26, 0, Math.PI * 2);
            ctx.fill();
          }

          // Dust puffs, wind streaks & golden sparkles
          for (const p of dustPuffs) {
            const a = Math.max(0, p.life / p.maxLife);
            ctx.globalAlpha = a * 0.85;
            ctx.fillStyle = p.color;
            const s = Math.max(1, Math.round(p.size * (0.6 + 0.5 * a)));
            ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
          }
          ctx.globalAlpha = 1;

          const idleBob =
            !this.moving && this.mobility === 'walk'
              ? Math.sin(time * 3.2) > 0.7
                ? -0.5
                : 0
              : 0;

          drawCharacterSprite(ctx, this.appearance, {
            x: this.x,
            y: this.y - this.altitude,
            dir: this.dir,
            frame: this.frame,
            pose: 'walk',
            heldItem: this.heldItem,
            ridingBike: this.ridingBike,
            mobility: this.mobility,
            time,
            bobOffset: idleBob,
          });

          ctx.restore();
        },
      };
    },
  };

  return player;
}
