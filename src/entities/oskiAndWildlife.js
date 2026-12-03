// ============================================================================
// Berkeley Valley — Oski the Bear & Authentic Berkeley Wildlife
// - Oski the Bear: Roaming campus icon in his Gold Cal Cardigan leaving
//   golden sparkle footprints; high-fiving grants Golden Bear Spirit Boost!
// - Bold Berkeley Squirrels (9): Darting around Eucalyptus Grove, Memorial
//   Glade & Faculty Glade, freezing upright with an acorn when you walk close!
// - East Bay Wild Turkeys (5): Proudly strutting near Foothill, Founders'
//   Rock, Greek Theatre & Charter Hill Big "C"!
// - Annie & Lou (2): Campanile Peregrine Falcons soaring high above Sather Tower!
// ============================================================================

import {
  drawOskiSprite,
  getWildlifeSprites,
  OSKI_APPEARANCE,
  CAL_GOLD,
} from './spriteGen.js';

const OSKI_ROUTE_TILES = [
  { x: 90, y: 87, label: 'Sather Gate', pause: 5.5 },
  { x: 88, y: 75, label: 'Sather Road', pause: 0.2 },
  { x: 81, y: 60, label: 'Doe Library', pause: 0.2 },
  { x: 88, y: 54, label: 'Memorial Glade', pause: 5.5 },
  { x: 106, y: 62, label: 'Campanile Esplanade', pause: 0.2 },
  { x: 110, y: 64, label: 'The Campanile', pause: 5.5 },
  { x: 126, y: 64, label: 'Chemistry Plaza', pause: 0.2 },
  { x: 146, y: 64, label: 'Berkeley Haas', pause: 3.5 },
  { x: 160, y: 62, label: 'Memorial Stadium', pause: 5.5 },
  { x: 163, y: 82, label: 'Bowles Hall', pause: 3.0 },
  { x: 146, y: 84, label: 'Piedmont Ave', pause: 0.2 },
  { x: 146, y: 104, label: 'I-House & Frat Row', pause: 0.2 },
  { x: 134, y: 114, label: 'The Freehouse', pause: 3.5 },
  { x: 108, y: 114, label: 'Top Dog (Durant)', pause: 5.0 },
  { x: 88, y: 114, label: 'Telegraph Ave', pause: 0.2 },
  { x: 88, y: 133, label: "Moe's Books", pause: 3.5 },
  { x: 88, y: 104, label: 'Bancroft Way', pause: 0.2 },
  { x: 52, y: 104, label: 'RSF & Zellerbach', pause: 0.2 },
  { x: 39, y: 94, label: 'Oxford St', pause: 0.2 },
  { x: 39, y: 113, label: 'South Shattuck', pause: 0.2 },
  { x: 19, y: 113, label: 'Berkeley Bowl', pause: 4.0 },
  { x: 19, y: 85, label: 'Shattuck Ave', pause: 0.2 },
  { x: 19, y: 65, label: 'Downtown Berkeley', pause: 0.2 },
  { x: 13, y: 64, label: 'Downtown BART', pause: 5.0 },
  { x: 33, y: 64, label: 'BAMPFA', pause: 3.5 },
  { x: 19, y: 45, label: 'Asha Tea House', pause: 0.2 },
  { x: 19, y: 14, label: 'Gourmet Ghetto', pause: 4.0 },
  { x: 39, y: 23, label: 'Northside Gateway', pause: 0.2 },
  { x: 50, y: 45, label: 'VLSB', pause: 0.2 },
  { x: 49, y: 67, label: 'West Crescent', pause: 3.0 },
  { x: 62, y: 78, label: 'Eucalyptus Grove', pause: 0.2 },
  { x: 85, y: 93, label: 'Sproul Plaza', pause: 4.5 },
];

const OSKI_QUOTES = [
  '*Cheerful bear hug & vigorous Cal high-five!* GO BEARS!!',
  '*Oski gives you a double-paw thumbs up and does a happy Golden Bear shuffle!*',
  '*Oski flashes his iconic grin and pumps his cardigan sleeves!* Roll on you Bears!',
  '*Oski high-fives you with legendary 1941 spirit! You feel energized for finals!*',
];

const SQUIRREL_HOMES = [
  // Eucalyptus Grove & West Crescent
  { tx: 50, ty: 62 },
  { tx: 54, ty: 64 },
  { tx: 56, ty: 57 },
  // True-to-life sweeping Memorial Glade
  { tx: 84, ty: 46 },
  { tx: 92, ty: 49 },
  { tx: 86, ty: 51 },
  // Faculty Glade
  { tx: 115, ty: 81 },
  { tx: 122, ty: 82 },
  { tx: 127, ty: 80 },
];

const TURKEY_HOMES = [
  // Foothill & Founders' Rock
  { tx: 142, ty: 23 },
  { tx: 154, ty: 21 },
  // Charter Hill / Big "C" Trail
  { tx: 176, ty: 24 },
  { tx: 182, ty: 27 },
  // Greek Theatre / Witter Soccer hillside
  { tx: 153, ty: 38 },
];

function dirFromVec(dx, dy, fallback = 'down') {
  if (Math.hypot(dx, dy) < 0.01) return fallback;
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

export function createWildlifeSystem(worldMap) {
  const tileSize = worldMap?.tileSize || 16;
  const mapW = worldMap?.width || 200;
  const mapH = worldMap?.height || 140;
  const worldW = mapW * tileSize;
  const worldH = mapH * tileSize;

  const resolveTile = (tx, ty) => {
    if (typeof worldMap?.findNearestWalkableTile === 'function') {
      return worldMap.findNearestWalkableTile(tx, ty);
    }
    return { x: tx, y: ty };
  };

  // --- 1. OSKI THE BEAR ---
  const route = OSKI_ROUTE_TILES.map((stop) => {
    const safe = resolveTile(stop.x, stop.y);
    return {
      ...stop,
      x: (safe.x + 0.5) * tileSize,
      y: (safe.y + 0.5) * tileSize,
    };
  });

  const sparkles = [];
  let sparkleStepCooldown = 0;

  const oski = {
    id: 'oski',
    isOski: true,
    name: 'Oski the Bear',
    year: 'Class of 1941',
    major: 'Official UC Berkeley Mascot',
    zone: 'central_campus',
    appearance: OSKI_APPEARANCE,
    x: route[0].x,
    y: route[0].y,
    tx: Math.floor(route[0].x / tileSize),
    ty: Math.floor(route[0].y / tileSize),
    dir: 'down',
    frame: 0,
    state: 'wave', // 'walk' | 'wave' | 'cheer'
    stopIdx: 0,
    nextStopIdx: 1,
    pauseTimer: 4.0,
    cheerTimer: 0,
    highFiveCount: 0,
    locationLabel: route[0].label,
    animTimer: 0,
    stuckTimer: 0,
    bannerText: null,
    bannerTimer: 0,
  };

  function spawnSparkles(cx, cy, count = 10, burst = true) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = burst ? 14 + Math.random() * 20 : 3 + Math.random() * 5;
      sparkles.push({
        x: cx + (Math.random() - 0.5) * 8,
        y: cy - (burst ? 14 : 2) + (Math.random() - 0.5) * 6,
        vx: burst ? Math.cos(ang) * spd : (Math.random() - 0.5) * 4,
        vy: burst ? Math.sin(ang) * spd - 12 : -4 - Math.random() * 5,
        life: burst ? 0.7 + Math.random() * 0.35 : 0.65,
        maxLife: 1.0,
        size: burst ? 2.6 : 1.8,
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? CAL_GOLD : '#ffe794',
      });
    }
  }

  // --- 2. BOLD BERKELEY SQUIRRELS (9) ---
  const squirrels = SQUIRREL_HOMES.map((h, i) => {
    const safe = resolveTile(h.tx, h.ty);
    const hx = (safe.x + 0.5) * tileSize;
    const hy = (safe.y + 0.5) * tileSize;
    return {
      id: `squirrel-${i}`,
      homeX: hx,
      homeY: hy,
      x: hx,
      y: hy,
      targetX: hx,
      targetY: hy,
      facingLeft: i % 2 === 1,
      state: 'idle', // 'idle' | 'dart' | 'alert'
      timer: 1.0 + (i * 0.6) % 3,
      animTimer: i * 0.5,
    };
  });

  // --- 3. EAST BAY WILD TURKEYS (5) ---
  const turkeys = TURKEY_HOMES.map((h, i) => {
    const safe = resolveTile(h.tx, h.ty);
    const hx = (safe.x + 0.5) * tileSize;
    const hy = (safe.y + 0.5) * tileSize;
    return {
      id: `turkey-${i}`,
      homeX: hx,
      homeY: hy,
      x: hx,
      y: hy,
      targetX: hx,
      targetY: hy,
      facingLeft: i % 2 === 0,
      state: 'strut', // 'strut' | 'peck'
      timer: 1.5 + i * 0.7,
      animTimer: i * 0.4,
      gobbleTimer: 0,
    };
  });

  // --- 4. CAMPANILE PEREGRINE FALCONS (Annie & Lou) ---
  const campanileDef = (worldMap?.buildings || []).find((b) => b.id === 'campanile');
  const campCenterX = campanileDef
    ? (campanileDef.tx + campanileDef.w * 0.5) * tileSize
    : 97.5 * tileSize;
  const campCenterY = campanileDef
    ? (campanileDef.ty + campanileDef.h * 0.5) * tileSize
    : 48 * tileSize;

  const falcons = [
    {
      name: 'Annie',
      cx: campCenterX,
      cy: campCenterY,
      rx: 84,
      ry: 52,
      angle: 0.4,
      speed: 0.52,
      altitude: 68,
      x: campCenterX + 84,
      y: campCenterY,
      heading: 0,
      flapPhase: 0,
    },
    {
      name: 'Lou',
      cx: campCenterX + 10,
      cy: campCenterY - 8,
      rx: 108,
      ry: 64,
      angle: 3.5,
      speed: -0.44,
      altitude: 80,
      x: campCenterX - 98,
      y: campCenterY,
      heading: Math.PI,
      flapPhase: 1.7,
    },
  ];

  // --- UPDATE LOOP ---
  function update(dt, activeMap, player) {
    const clampedDt = Math.min(dt, 0.05);
    const map = activeMap || worldMap;
    const blocked = (px, py, r = 4) =>
      typeof map?.isBlocked === 'function' ? map.isBlocked(px, py, r) : false;

    // Update Oski sparkles
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.life -= clampedDt;
      if (s.life <= 0) {
        sparkles.splice(i, 1);
        continue;
      }
      s.x += s.vx * clampedDt;
      s.y += s.vy * clampedDt;
      s.vx *= 0.94;
      s.vy *= 0.94;
    }

    // 1. OSKI THE BEAR AI
    if (oski.bannerTimer > 0) {
      oski.bannerTimer = Math.max(0, oski.bannerTimer - clampedDt);
      if (oski.bannerTimer <= 0) oski.bannerText = null;
    }

    const distToPlayer = player ? Math.hypot(oski.x - player.x, oski.y - player.y) : 9999;

    if (oski.cheerTimer > 0) {
      oski.cheerTimer = Math.max(0, oski.cheerTimer - clampedDt);
      oski.state = 'cheer';
      oski.dir = 'down';
      oski.animTimer += clampedDt * 8;
      oski.frame = Math.floor(oski.animTimer) % 2;
      if (Math.random() < 0.25) spawnSparkles(oski.x, oski.y, 1, true);
    } else if (distToPlayer < 48 && player) {
      // Stop and cheerfully wave at the player!
      oski.state = 'wave';
      oski.dir = 'down';
      oski.animTimer += clampedDt * 4.5;
      oski.frame = Math.floor(oski.animTimer) % 2;
    } else if (oski.pauseTimer > 0) {
      oski.pauseTimer -= clampedDt;
      oski.state = 'wave';
      oski.dir = 'down';
      oski.animTimer += clampedDt * 2.5;
      oski.frame = Math.floor(oski.animTimer) % 2;
    } else {
      const target = route[oski.nextStopIdx];
      const dx = target.x - oski.x;
      const dy = target.y - oski.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 8) {
        oski.stopIdx = oski.nextStopIdx;
        oski.locationLabel = target.label;
        oski.nextStopIdx = (oski.nextStopIdx + 1) % route.length;
        oski.pauseTimer = target.pause || 0.3;
        oski.stuckTimer = 0;
      } else {
        const speed = 34; // cheerful unhurried Golden Bear stroll
        const vx = (dx / dist) * speed;
        const vy = (dy / dist) * speed;
        const prevX = oski.x;
        const prevY = oski.y;

        const nx = Math.max(24, Math.min(worldW - 24, oski.x + vx * clampedDt));
        const ny = Math.max(24, Math.min(worldH - 24, oski.y + vy * clampedDt));
        if (!blocked(nx, oski.y, 4.2)) oski.x = nx;
        if (!blocked(oski.x, ny, 4.2)) oski.y = ny;

        const moved = Math.hypot(oski.x - prevX, oski.y - prevY);
        oski.state = 'walk';
        oski.dir = dirFromVec(vx, vy, oski.dir);
        oski.animTimer += clampedDt * 6.5;
        oski.frame = Math.floor(oski.animTimer) % 4;

        // Subtle golden sparkle steps!
        sparkleStepCooldown -= clampedDt;
        if (moved > 0.03 && sparkleStepCooldown <= 0) {
          sparkleStepCooldown = 0.28;
          spawnSparkles(oski.x, oski.y, 1, false);
        }

        if (moved < 0.02) {
          oski.stuckTimer += clampedDt;
          if (oski.stuckTimer > 1.5) {
            // Smoothly step to next waypoint so Oski never stalls
            oski.nextStopIdx = (oski.nextStopIdx + 1) % route.length;
            oski.stuckTimer = 0;
          }
        } else {
          oski.stuckTimer = 0;
        }
      }
    }

    oski.tx = Math.floor(oski.x / tileSize);
    oski.ty = Math.floor(oski.y / tileSize);

    // 2. BOLD BERKELEY SQUIRRELS
    for (const sq of squirrels) {
      const pd = player ? Math.hypot(sq.x - player.x, sq.y - player.y) : 9999;

      if (pd < 18 && player) {
        // Scamper a few paces away if player steps right onto them
        const ang = Math.atan2(sq.y - player.y, sq.x - player.x);
        const tx = sq.x + Math.cos(ang) * 44;
        const ty = sq.y + Math.sin(ang) * 44;
        if (!blocked(tx, ty, 3)) {
          sq.targetX = tx;
          sq.targetY = ty;
          sq.state = 'dart';
        }
      } else if (pd < 50 && sq.state !== 'dart') {
        // Freeze upright holding acorn staring boldly at student!
        sq.state = 'alert';
        if (player) sq.facingLeft = player.x < sq.x;
        continue;
      }

      if (sq.state === 'dart') {
        const dx = sq.targetX - sq.x;
        const dy = sq.targetY - sq.y;
        const d = Math.hypot(dx, dy);
        if (d < 4) {
          sq.state = 'idle';
          sq.timer = 1.4 + Math.random() * 2.4;
        } else {
          const spd = 54;
          const nx = sq.x + (dx / d) * spd * clampedDt;
          const ny = sq.y + (dy / d) * spd * clampedDt;
          sq.facingLeft = dx < 0;
          if (!blocked(nx, ny, 3)) {
            sq.x = nx;
            sq.y = ny;
          } else {
            sq.state = 'idle';
            sq.timer = 1.0;
          }
          sq.animTimer += clampedDt * 12;
        }
      } else {
        sq.timer -= clampedDt;
        if (sq.timer <= 0) {
          // Pick a fresh darting spot within ~56px of home grove
          const ang = Math.random() * Math.PI * 2;
          const rad = 16 + Math.random() * 44;
          const candX = sq.homeX + Math.cos(ang) * rad;
          const candY = sq.homeY + Math.sin(ang) * rad;
          if (!blocked(candX, candY, 3)) {
            sq.targetX = candX;
            sq.targetY = candY;
            sq.state = 'dart';
          } else {
            sq.timer = 1.2;
          }
        }
      }
    }

    // 3. EAST BAY WILD TURKEYS
    for (const tk of turkeys) {
      if (tk.gobbleTimer > 0) tk.gobbleTimer = Math.max(0, tk.gobbleTimer - clampedDt);
      const pd = player ? Math.hypot(tk.x - player.x, tk.y - player.y) : 9999;
      if (pd < 28 && tk.gobbleTimer <= 0) {
        tk.gobbleTimer = 3.2; // Indignant East Bay turkey gobble!
      }

      if (tk.state === 'peck') {
        tk.timer -= clampedDt;
        if (tk.timer <= 0) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 18 + Math.random() * 42;
          const cx = tk.homeX + Math.cos(ang) * rad;
          const cy = tk.homeY + Math.sin(ang) * rad;
          if (!blocked(cx, cy, 4)) {
            tk.targetX = cx;
            tk.targetY = cy;
            tk.state = 'strut';
          } else {
            tk.timer = 1.5;
          }
        }
      } else {
        const dx = tk.targetX - tk.x;
        const dy = tk.targetY - tk.y;
        const d = Math.hypot(dx, dy);
        if (d < 5) {
          tk.state = 'peck';
          tk.timer = 2.0 + Math.random() * 2.5;
        } else {
          const spd = 20; // unbothered regal turkey strut
          const nx = tk.x + (dx / d) * spd * clampedDt;
          const ny = tk.y + (dy / d) * spd * clampedDt;
          tk.facingLeft = dx < 0;
          if (!blocked(nx, ny, 4)) {
            tk.x = nx;
            tk.y = ny;
          } else {
            tk.state = 'peck';
            tk.timer = 1.8;
          }
          tk.animTimer += clampedDt * 5.2;
        }
      }
    }

    // 4. CAMPANILE PEREGRINE FALCONS (Annie & Lou)
    for (const f of falcons) {
      const prevX = f.x;
      const prevY = f.y;
      f.angle += f.speed * clampedDt;
      f.x = f.cx + Math.cos(f.angle) * f.rx;
      f.y = f.cy + Math.sin(f.angle) * f.ry;
      f.heading = Math.atan2(f.y - prevY, f.x - prevX);
      f.flapPhase += clampedDt * 4.2;
    }
  }

  function getOskiDistance(px, py) {
    return Math.hypot(oski.x - px, oski.y - py);
  }

  function getNearestOski(px, py, maxDist = 36) {
    return getOskiDistance(px, py) <= maxDist ? oski : null;
  }

  function getRadarInfo(px, py) {
    const dx = oski.x - px;
    const dy = oski.y - py;
    const dist = Math.hypot(dx, dy);
    return {
      dist,
      nearby: dist < 240,
      canHighFive: dist <= 36,
      locationLabel: oski.locationLabel,
      x: oski.x,
      y: oski.y,
      dx,
      dy,
    };
  }

  function interactOski(gameState, audio) {
    oski.cheerTimer = 3.4;
    oski.pauseTimer = Math.max(oski.pauseTimer, 4.5);
    oski.highFiveCount += 1;
    oski.bannerText = 'GO BEARS!!';
    oski.bannerTimer = 3.0;
    spawnSparkles(oski.x, oski.y, 16, true);

    if (gameState) {
      gameState.spirit = (gameState.spirit || 0) + 25;
      gameState.spiritBoostTimer = 45;
    }

    audio?.playOskiFanfare?.();

    const quote = OSKI_QUOTES[(oski.highFiveCount - 1) % OSKI_QUOTES.length];
    return {
      id: 'oski',
      isOski: true,
      name: 'Oski the Bear',
      year: 'Class of 1941',
      major: 'Official UC Berkeley Mascot',
      appearance: OSKI_APPEARANCE,
      greeting: quote,
      highFiveCount: oski.highFiveCount,
      rewards: { energy: 25, vibe: 30, friendship: 80, spiritBoost: true },
      message: `${quote} (Golden Bear Spirit Boost: +25 Energy, +30 Vibe & Golden Sparkle Speed!)`,
    };
  }

  function getRenderables() {
    const sprites = getWildlifeSprites();
    const list = [];

    // Oski the Bear renderable
    list.push({
      y: oski.y,
      draw(ctx, time = 0) {
        ctx.save();

        // Subtle pulsing golden spirit ring around Oski's feet!
        const pulse = 1 + Math.sin(time * 3.6) * 0.1;
        ctx.strokeStyle = 'rgba(253, 181, 21, 0.52)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(Math.round(oski.x), Math.round(oski.y - 1), 9 * pulse, 4.2 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Contact shadow
        ctx.fillStyle = 'rgba(32, 22, 18, 0.30)';
        ctx.beginPath();
        ctx.ellipse(Math.round(oski.x), Math.round(oski.y - 1), 7.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Golden sparkle footprints & cheer stars
        for (const s of sparkles) {
          const a = Math.max(0, s.life / s.maxLife);
          ctx.globalAlpha = a;
          ctx.fillStyle = s.color;
          const sz = Math.max(1, Math.round(s.size));
          ctx.fillRect(Math.round(s.x - sz / 2), Math.round(s.y - sz / 2), sz, sz);
        }
        ctx.globalAlpha = 1;

        drawOskiSprite(ctx, oski.x, oski.y, oski.dir, oski.frame, oski.state);

        // Cheer speech banner when high-fived!
        if (oski.bannerText) {
          ctx.font = 'bold 6px monospace';
          const tw = Math.ceil(ctx.measureText(oski.bannerText).width) + 8;
          const bx = Math.round(oski.x - tw / 2);
          const by = Math.round(oski.y - 47);
          ctx.fillStyle = '#003262';
          ctx.fillRect(bx - 1, by - 1, tw + 2, 12);
          ctx.fillStyle = '#fdb515';
          ctx.fillRect(bx, by, tw, 10);
          ctx.fillStyle = '#003262';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(oski.bannerText, Math.round(oski.x), by + 5.5);
        }

        ctx.restore();
      },
    });

    // Bold Berkeley Squirrels
    for (const sq of squirrels) {
      list.push({
        y: sq.y,
        draw(ctx) {
          ctx.save();
          ctx.fillStyle = 'rgba(30, 20, 14, 0.24)';
          ctx.beginPath();
          ctx.ellipse(Math.round(sq.x), Math.round(sq.y - 1), 4.2, 1.8, 0, 0, Math.PI * 2);
          ctx.fill();

          let img;
          if (sq.state === 'alert' || sq.state === 'idle') {
            img = sq.facingLeft ? sprites.squirrel.alertLeft : sprites.squirrel.alertRight;
          } else {
            const f = Math.floor(sq.animTimer) % 2;
            img = sq.facingLeft ? sprites.squirrel.left[f] : sprites.squirrel.right[f];
          }
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, Math.round(sq.x - 7), Math.round(sq.y - 12));
          ctx.restore();
        },
      });
    }

    // East Bay Wild Turkeys
    for (const tk of turkeys) {
      list.push({
        y: tk.y,
        draw(ctx) {
          ctx.save();
          ctx.fillStyle = 'rgba(30, 20, 14, 0.26)';
          ctx.beginPath();
          ctx.ellipse(Math.round(tk.x), Math.round(tk.y - 1), 6, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();

          const frame = tk.state === 'peck' ? 2 : Math.floor(tk.animTimer) % 2;
          const img = tk.facingLeft ? sprites.turkey.left[frame] : sprites.turkey.right[frame];
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, Math.round(tk.x - 9), Math.round(tk.y - 18));

          if (tk.gobbleTimer > 1.8) {
            ctx.font = 'bold 5px monospace';
            ctx.fillStyle = '#fff8e6';
            ctx.fillRect(Math.round(tk.x - 16), Math.round(tk.y - 28), 32, 9);
            ctx.strokeStyle = '#4a2511';
            ctx.lineWidth = 1;
            ctx.strokeRect(Math.round(tk.x - 16), Math.round(tk.y - 28), 32, 9);
            ctx.fillStyle = '#4a2511';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('Gobble!', Math.round(tk.x), Math.round(tk.y - 23.5));
          }
          ctx.restore();
        },
      });
    }

    return list;
  }

  // Sky layer renderables (drawn ABOVE buildings, trees, and Campanile spire!)
  function getSkyRenderables() {
    const sprites = getWildlifeSprites();
    return falcons.map((f) => ({
      y: f.y + 1000,
      draw(ctx) {
        ctx.save();
        // Soft ground shadow gliding gracefully across Memorial Glade & Esplanade below
        ctx.fillStyle = 'rgba(24, 30, 38, 0.14)';
        ctx.beginPath();
        ctx.ellipse(Math.round(f.x + 10), Math.round(f.y + 18), 8, 3.5, f.heading, 0, Math.PI * 2);
        ctx.fill();

        // Soaring Peregrine Falcon high above the Campanile spire!
        const flap = Math.sin(f.flapPhase) > 0.55 ? 1 : 0;
        const img = sprites.falcon[flap];
        ctx.translate(Math.round(f.x), Math.round(f.y - f.altitude));
        ctx.rotate(f.heading);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, -11, -7);
        ctx.restore();
      },
    }));
  }

  return {
    oski,
    squirrels,
    turkeys,
    falcons,
    update,
    getOskiDistance,
    getNearestOski,
    getRadarInfo,
    interactOski,
    getRenderables,
    getSkyRenderables,
  };
}
