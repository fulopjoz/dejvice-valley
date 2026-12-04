// ============================================================================
// Berkeley Valley — Living Campus NPC AI & Interactive Campus Tag
// Manages all 50 UC Berkeley & Downtown characters with authentic campus
// behaviors: Sproul tablers, Memorial/Faculty Glade loungers, boba/Top Dog
// hangouts, synchronized Memorial Stadium fans/Cal Band, Berkeley Time fast
// walkers, Downtown roamers, emotes, speech bubbles, and 25s Campus Tag!
// ============================================================================

import { DEJVICE_ROSTER, RIVAL_DEF, RIVAL_ID, npcName } from './roster.js';
import { t } from '../i18n.js';
import { drawCharacterSprite, CAL_BLUE, CAL_GOLD } from './spriteGen.js';
import { addFriendship, addVibe, getTimeOfDayInfo } from '../gameplay/state.js';
import { RIVAL_TILE } from '../world/sliceData.js';

const TAG_DURATION = 25; // seconds
const TAG_CATCH_DIST = 18; // pixels
const NPC_RADIUS = 4.0;

const TAG_BANTER = [
  'npc.tag.0',
  'npc.tag.1',
  'npc.tag.2',
  'npc.tag.3',
  'npc.tag.4',
  'npc.tag.5',
];

const SPROUL_BUZZ_LINES = [
  'npc.booth.0',
  'npc.booth.1',
  'npc.booth.2',
  'npc.booth.3',
  'npc.booth.4',
];

const FINALS_WEEK_LINES = [
  'npc.finals.0',
  'npc.finals.1',
  'npc.finals.2',
  'npc.finals.3',
  'npc.finals.4',
  'npc.finals.5',
];

const BIG_GAME_LINES = [
  'npc.big_game.0',
  'npc.big_game.1',
  'npc.big_game.2',
  'npc.big_game.3',
  'npc.big_game.4',
  'npc.big_game.5',
];

function createPixelCanvasSafe(w, h) {
  try {
    const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (!canvas) return { canvas: null, ctx: null };
    canvas.width = w;
    canvas.height = h;
    return { canvas, ctx: canvas.getContext('2d') };
  } catch {
    return { canvas: null, ctx: null };
  }
}

function dirFromVec(dx, dy, fallback = 'down') {
  if (Math.hypot(dx, dy) < 0.01) return fallback;
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

function drawPixelHeart(ctx, x, y) {
  const px0 = Math.round(x - 3);
  const py0 = Math.round(y - 3);
  ctx.fillStyle = '#4a1820';
  ctx.fillRect(px0 + 1, py0, 2, 1);
  ctx.fillRect(px0 + 4, py0, 2, 1);
  ctx.fillRect(px0, py0 + 1, 7, 2);
  ctx.fillRect(px0 + 1, py0 + 3, 5, 1);
  ctx.fillRect(px0 + 2, py0 + 4, 3, 1);
  ctx.fillRect(px0 + 3, py0 + 5, 1, 1);

  ctx.fillStyle = '#e84359';
  ctx.fillRect(px0 + 1, py0 + 1, 2, 2);
  ctx.fillRect(px0 + 4, py0 + 1, 2, 2);
  ctx.fillRect(px0 + 2, py0 + 2, 3, 2);
  ctx.fillRect(px0 + 3, py0 + 4, 1, 1);
  ctx.fillStyle = '#ffa8b5';
  ctx.fillRect(px0 + 1, py0 + 1, 1, 1);
}

function drawPixelNote(ctx, x, y, color = CAL_GOLD) {
  const px0 = Math.round(x - 2);
  const py0 = Math.round(y - 3);
  ctx.fillStyle = '#332011';
  ctx.fillRect(px0, py0 + 3, 3, 3);
  ctx.fillRect(px0 + 2, py0, 2, 5);
  ctx.fillRect(px0 + 2, py0, 4, 2);
  ctx.fillStyle = color;
  ctx.fillRect(px0 + 1, py0 + 4, 1, 1);
  ctx.fillRect(px0 + 2, py0 + 1, 1, 3);
  ctx.fillRect(px0 + 3, py0, 2, 1);
}

function drawPixelExclaim(ctx, x, y) {
  const px0 = Math.round(x - 2);
  const py0 = Math.round(y - 5);
  ctx.fillStyle = '#4a2511';
  ctx.fillRect(px0, py0, 4, 6);
  ctx.fillRect(px0, py0 + 7, 4, 3);
  ctx.fillStyle = CAL_GOLD;
  ctx.fillRect(px0 + 1, py0 + 1, 2, 4);
  ctx.fillRect(px0 + 1, py0 + 8, 2, 1);
}

function drawPixelCoin(ctx, x, y, time = 0) {
  // Shimmering Stardew gold Bear Buck coin emote!
  const px0 = Math.round(x - 3);
  const py0 = Math.round(y - 3);
  const glint = Math.floor(time * 8) % 2 === 0;
  ctx.fillStyle = '#5c360c';
  ctx.fillRect(px0 + 1, py0, 4, 6);
  ctx.fillRect(px0, py0 + 1, 6, 4);
  ctx.fillStyle = CAL_GOLD;
  ctx.fillRect(px0 + 1, py0 + 1, 4, 4);
  ctx.fillStyle = glint ? '#fff7c4' : '#ffe078';
  ctx.fillRect(px0 + 1, py0 + 1, 2, 2);
  ctx.fillStyle = '#c27f0e';
  ctx.fillRect(px0 + 3, py0 + 3, 2, 2);
}

function drawSpeechBubble(ctx, x, y, text, accentBorder = '#4a2511') {
  if (!text) return;
  ctx.save();
  ctx.font = 'bold 5px monospace';
  const metrics = ctx.measureText(text);
  const textW = Math.ceil(metrics.width);
  const padX = 3;
  const maxBoxW = 74;
  const boxW = Math.min(maxBoxW, textW + padX * 2);
  const boxH = 10;
  let bx = Math.round(x - boxW / 2);
  const by = Math.round(y - boxH - 3);

  // Clamp bubble cleanly inside visible viewport (prevents clipping on narrow 390px mobile screens!)
  const transform = typeof ctx.getTransform === 'function' ? ctx.getTransform() : null;
  if (transform && transform.a > 0 && ctx.canvas && ctx.canvas.width > 0) {
    const edgePad = 5;
    const viewLeft = -transform.e / transform.a + edgePad;
    const viewRight = (ctx.canvas.width - transform.e) / transform.a - edgePad;
    if (viewRight - viewLeft > boxW + 2) {
      bx = Math.round(Math.max(viewLeft, Math.min(viewRight - boxW, bx)));
    }
  }
  const ptrX = Math.round(Math.max(bx + 3, Math.min(bx + boxW - 5, x)));

  // Drop shadow
  ctx.fillStyle = 'rgba(30, 18, 12, 0.24)';
  ctx.fillRect(bx + 1, by + 1, boxW, boxH);

  // Stardew warm parchment box + walnut border
  ctx.fillStyle = accentBorder;
  ctx.fillRect(bx - 1, by, boxW + 2, boxH);
  ctx.fillRect(bx, by - 1, boxW, boxH + 2);
  ctx.fillStyle = '#fff8e6';
  ctx.fillRect(bx, by, boxW, boxH);

  // Little downward speech pointer clamped to bubble bounds
  ctx.fillStyle = accentBorder;
  ctx.fillRect(ptrX - 2, by + boxH, 4, 2);
  ctx.fillRect(ptrX - 1, by + boxH + 2, 2, 1);
  ctx.fillStyle = '#fff8e6';
  ctx.fillRect(ptrX - 1, by + boxH, 2, 2);

  // Crisp espresso text centered inside the clamped bubble
  ctx.fillStyle = '#3b1e0e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, Math.round(bx + boxW / 2), by + Math.floor(boxH / 2) + 0.5, boxW - 4);
  ctx.restore();
}

export function createNpcSystem(worldMap, gameState) {
  const tileSize = worldMap?.tileSize || 16;
  const mapW = worldMap?.width || 160;
  const mapH = worldMap?.height || 112;
  const worldW = mapW * tileSize;
  const worldH = mapH * tileSize;

  const resolveTile = (tx, ty) => {
    if (typeof worldMap?.findNearestWalkableTile === 'function') {
      return worldMap.findNearestWalkableTile(tx, ty);
    }
    return { x: tx, y: ty };
  };

  // Dejvice slice: every NPC has a daily schedule (anchors: 'campus' — day —
  // and 'dorm' — night). Anchors are walkable neighborhoods near homeTile.
  const dormBuilding =
    typeof worldMap?.getLocationById === 'function'
      ? worldMap.getLocationById('dejvicka_kolej')
      : null;

  const scheduleAnchorFor = (schedule, hour24) => {
    if (!Array.isArray(schedule) || schedule.length === 0) return null;
    let best = null;
    for (const e of schedule) {
      if (hour24 >= e.fromHour && (best === null || e.fromHour > best.fromHour)) best = e; // latest fromHour <= hour wins
    }
    if (!best) {
      // Morning before the first entry: the nightly anchor.
      best = [...schedule].sort((a, b) => b.fromHour - a.fromHour)[0];
    }
    return best?.anchor || null;
  };

  const buildAnchorWaypoints = (def, anchorName) => {
    const anchorTile =
      anchorName === 'dorm'
        ? (dormBuilding?.doorTile ?? def.homeTile)
        : def.homeTile;
    const seen = new Set();
    const out = [];
    const offsets = [
      [0, 0],
      [2, 1],
      [-2, 2],
      [3, -1],
    ];
    for (const [dx, dy] of offsets) {
      const safe = resolveTile(anchorTile.x + dx, anchorTile.y + dy);
      const key = `${safe.x},${safe.y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ x: (safe.x + 0.5) * tileSize, y: (safe.y + 0.5) * tileSize, tile: { x: safe.x, y: safe.y } });
      if (out.length >= 3) break;
    }
    return out;
  };

  const initialHour = gameState ? getTimeOfDayInfo(gameState).hour24 : 9;

  // Build live runtime instances for all 20 slice NPCs.
  const npcs = DEJVICE_ROSTER.map((def, idx) => {
    const safeHome = resolveTile(def.homeTile.x, def.homeTile.y);
    const homeX = (safeHome.x + 0.5) * tileSize;
    const homeY = (safeHome.y + 0.5) * tileSize;

    const activeAnchor = scheduleAnchorFor(def.schedule, initialHour);
    const waypoints = activeAnchor ? buildAnchorWaypoints(def, activeAnchor) : null;

    return {
      ...def,
      index: idx,
      homeX,
      homeY,
      x: homeX,
      y: homeY,
      tx: safeHome.x,
      ty: safeHome.y,
      dir: def.facing || 'down',
      frame: 0,
      pose: def.behavior === 'park_lounge' ? 'sit' : def.behavior === 'tabling' ? 'table' : 'walk',
      moving: false,
      waypoints,
      wpIndex: 0,
      activeAnchor,
      animTimer: (idx * 0.37) % 4,
      pauseTimer: 0.6 + (idx % 5) * 0.5,
      chatterCooldown: 5 + (idx * 2.3) % 14,
      speechText: null,
      speechTimer: 0,
      emote: null, // 'heart' | 'note' | 'zzz' | 'exclaim' | 'coin'
      emoteTimer: 0,
      emoteCooldown: 3 + (idx * 1.7) % 8,
      stuckTimer: 0,
      returningHome: false,
      isTaggedTarget: false,
      boothBuzz: null,
    };
  });

  // Rival — Vojtěch Král of Shipnul.to (bible §1). Deliberately NOT a
  // schedule-bearing student: he stands at his own stall next to the launch
  // booth. Lives OUTSIDE the schedule-verified npcs array (the schedule gate
  // only gates slice NPCs) but is fully visible/interactable through the
  // system's combined views below. Home comes from the contract rival slot.
  let rival = null;
  if (RIVAL_TILE) {
    const rivalHome = resolveTile(RIVAL_TILE.x, RIVAL_TILE.y);
    const rivalHomeX = (rivalHome.x + 0.5) * tileSize;
    const rivalHomeY = (rivalHome.y + 0.5) * tileSize;
    rival = {
      ...RIVAL_DEF,
      index: npcs.length,
      homeX: rivalHomeX,
      homeY: rivalHomeY,
      x: rivalHomeX,
      y: rivalHomeY,
      tx: rivalHome.x,
      ty: rivalHome.y,
      dir: RIVAL_DEF.facing || 'left',
      frame: 0,
      pose: 'walk',
      moving: false,
      waypoints: null,
      wpIndex: 0,
      activeAnchor: null,
      animTimer: 0,
      pauseTimer: 0,
      chatterCooldown: 9999,
      speechText: null,
      speechTimer: 0,
      emote: null,
      emoteTimer: 0,
      emoteCooldown: 9999,
      stuckTimer: 0,
      returningHome: false,
      isTaggedTarget: false,
      boothBuzz: null,
      isRival: true,
    };
  }

  const npcById = new Map(npcs.map((n) => [n.id, n]));
  if (rival) npcById.set(rival.id, rival);

  let activeTag = null;
  let onTagCompleteCallback = null;
  let globalTime = 0;

  // Move NPC smoothly toward (tx, ty) with collision fallback & corner nudging
  function moveNpcStep(npc, vx, vy, dt, activeMap) {
    const blocked = (px, py) =>
      typeof activeMap?.isBlocked === 'function' ? activeMap.isBlocked(px, py, NPC_RADIUS) : false;

    const prevX = npc.x;
    const prevY = npc.y;
    const nx = Math.max(20, Math.min(worldW - 20, npc.x + vx * dt));
    const ny = Math.max(20, Math.min(worldH - 20, npc.y + vy * dt));

    if (!blocked(nx, npc.y)) {
      npc.x = nx;
    } else if (Math.abs(vy) < 5) {
      for (const nudge of [2, -2, 4, -4]) {
        if (!blocked(nx, npc.y + nudge)) {
          npc.y += nudge * 0.5;
          break;
        }
      }
    }

    if (!blocked(npc.x, ny)) {
      npc.y = ny;
    } else if (Math.abs(vx) < 5) {
      for (const nudge of [2, -2, 4, -4]) {
        if (!blocked(npc.x + nudge, ny)) {
          npc.x += nudge * 0.5;
          break;
        }
      }
    }

    const moved = Math.hypot(npc.x - prevX, npc.y - prevY);
    npc.tx = Math.floor(npc.x / tileSize);
    npc.ty = Math.floor(npc.y / tileSize);
    return moved;
  }

  // Clever 8-direction open escape steering for Campus Tag!
  function updateTagChase(dt, activeMap, player, activeState, audio) {
    if (!activeTag) return;

    if (activeTag.status !== 'active') {
      activeTag.resultTimer -= dt;
      if (activeTag.resultTimer <= 0) {
        activeTag = null;
      }
      return;
    }

    const npc = activeTag.npc;
    activeTag.timeLeft = Math.max(0, activeTag.timeLeft - dt);
    activeTag.banterTimer -= dt;

    // Periodic playful Tag banter!
    if (activeTag.banterTimer <= 0) {
      activeTag.banterTimer = 4.2;
      npc.speechText = t(TAG_BANTER[Math.floor(Math.random() * TAG_BANTER.length)]);
      npc.speechTimer = 2.2;
      audio?.playTagBeep?.();
    }

    const dxFromPlayer = npc.x - player.x;
    const dyFromPlayer = npc.y - player.y;
    const dist = Math.hypot(dxFromPlayer, dyFromPlayer);

    // Caught the NPC!
    if (dist <= TAG_CATCH_DIST) {
      activeTag.active = false;
      activeTag.won = true;
      activeTag.lost = false;
      activeTag.status = 'won';
      activeTag.resultTimer = 3.5;
      npc.isTaggedTarget = false;
      npc.returningHome = true;
      npc.moving = false;
      npc.dir = dirFromVec(player.x - npc.x, player.y - npc.y, 'down');
      npc.speechText = t('npc.tag.you-got-me').replace('{amount}', 15);
      npc.speechTimer = 3.2;
      npc.emote = 'heart';
      npc.emoteTimer = 3.0;

      if (onTagCompleteCallback) {
        onTagCompleteCallback({
          won: true,
          npc,
          rewardBucks: 15,
          friendshipDelta: 60,
          message: t('npc.tag.won-message')
            .replace('{name}', npcName(npc) || '')
            .replace('{reaction}', t('npc.tag.caught'))
            .replace('{amount}', 15),
        });
      }
      return;
    }

    // Time ran out!
    if (activeTag.timeLeft <= 0) {
      activeTag.active = false;
      activeTag.won = false;
      activeTag.lost = true;
      activeTag.status = 'lost';
      activeTag.resultTimer = 3.2;
      npc.isTaggedTarget = false;
      npc.returningHome = true;
      npc.moving = false;
      npc.dir = dirFromVec(player.x - npc.x, player.y - npc.y, 'down');
      npc.speechText = t('npc.tag.timeUp');
      npc.speechTimer = 3.0;
      npc.emote = 'heart';
      npc.emoteTimer = 2.4;

      if (activeState) {
        addFriendship(activeState, npc.id, 25);
        addVibe(activeState, 8);
      }
      audio?.playBlip?.(440);

      if (onTagCompleteCallback) {
        onTagCompleteCallback({
          won: false,
          npc,
          rewardBucks: 0,
          friendshipDelta: 25,
          message: t('npc.tag.lost-message')
            .replace('{name}', npcName(npc) || '')
            .replace('{reaction}', t('npc.tag.escaped')),
        });
      }
      return;
    }

    // Flee playfully from player while keeping near home neighborhood (within ~260px)
    const baseAngle = Math.atan2(dyFromPlayer, dxFromPlayer);
    const homePullX = npc.homeX - npc.x;
    const homePullY = npc.homeY - npc.y;
    const distFromHome = Math.hypot(homePullX, homePullY);

    let bestAngle = baseAngle;
    let bestScore = -Infinity;
    const blocked = (px, py) =>
      typeof activeMap?.isBlocked === 'function' ? activeMap.isBlocked(px, py, NPC_RADIUS + 1) : false;

    for (let i = 0; i < 12; i++) {
      const ang = baseAngle + (i * Math.PI * 2) / 12;
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      // Probe 14px & 28px ahead
      const p1x = npc.x + cos * 14;
      const p1y = npc.y + sin * 14;
      const p2x = npc.x + cos * 28;
      const p2y = npc.y + sin * 28;
      if (blocked(p1x, p1y)) continue;

      let score = cos * (dxFromPlayer / Math.max(1, dist)) + sin * (dyFromPlayer / Math.max(1, dist));
      if (!blocked(p2x, p2y)) score += 0.65;
      // Gently steer back toward campus center if fleeing too far from home
      if (distFromHome > 210) {
        score += (cos * homePullX + sin * homePullY) / Math.max(1, distFromHome) * 0.9;
      }
      // Subtle sinusoidal weave so the chase feels playful!
      score += Math.sin(globalTime * 2.4 + i) * 0.12;
      if (score > bestScore) {
        bestScore = score;
        bestAngle = ang;
      }
    }

    // Playable, thrilling Tag speed (beats walking, catchable with Sprint or Scooter!)
    const tagSpeedPx = Math.min(98, Math.max(76, (npc.tagSpeed || 6.0) * 14.5));
    const vx = Math.cos(bestAngle) * tagSpeedPx;
    const vy = Math.sin(bestAngle) * tagSpeedPx;
    const moved = moveNpcStep(npc, vx, vy, dt, activeMap);

    npc.pose = 'walk';
    npc.moving = moved > 0.05;
    npc.dir = dirFromVec(vx, vy, npc.dir);
    npc.animTimer += dt * 11.5;
    npc.frame = Math.floor(npc.animTimer) % 4;
  }

  function startTagGame(npcOrId, audio) {
    const npc = typeof npcOrId === 'string' ? npcById.get(npcOrId) : npcOrId;
    if (!npc) return null;
    // The rival is never a Campus Tag target — he stands laughing at his stall.
    if (npc.isRival) return null;

    // Reset any prior tag target
    if (activeTag?.npc) activeTag.npc.isTaggedTarget = false;

    npc.isTaggedTarget = true;
    npc.returningHome = false;
    npc.pose = 'walk';
    npc.speechText = t('npc.tag.catch-me');
    npc.speechTimer = 2.6;
    npc.emote = 'exclaim';
    npc.emoteTimer = 1.6;

    activeTag = {
      active: true,
      won: false,
      lost: false,
      npc,
      timeLeft: TAG_DURATION,
      duration: TAG_DURATION,
      status: 'active',
      banterTimer: 3.5,
      resultTimer: 0,
    };

    audio?.playTagBeep?.();
    return activeTag;
  }

  function update(dt, activeMap, player, activeState, audio) {
    const clampedDt = Math.min(dt, 0.05);
    globalTime += clampedDt;
    const map = activeMap || worldMap;
    const liveState = activeState || gameState;

    // Update active Campus Tag chase first
    if (activeTag) {
      updateTagChase(clampedDt, map, player, liveState, audio);
    }

    // Count currently visible ambient bubbles near player so screen stays crisp & uncluttered!
    let activeBubblesNearPlayer = 0;
    for (const n of npcs) {
      if (n.speechTimer > 0 && player && Math.hypot(n.x - player.x, n.y - player.y) < 220) {
        activeBubblesNearPlayer++;
      }
    }

    // Shared Cal Marching Band beat for synchronized Stadium game-day rhythm!
    const bandBeat = Math.floor(globalTime * 4.2) % 4;

    for (const npc of npcs) {
      if (npc.speechTimer > 0) {
        npc.speechTimer = Math.max(0, npc.speechTimer - clampedDt);
        if (npc.speechTimer <= 0) npc.speechText = null;
      }
      if (npc.emoteTimer > 0) {
        npc.emoteTimer = Math.max(0, npc.emoteTimer - clampedDt);
        if (npc.emoteTimer <= 0) npc.emote = null;
      }

      // Skip standard AI for the NPC actively being chased in Campus Tag
      if (activeTag && activeTag.status === 'active' && activeTag.npc === npc) {
        continue;
      }

      const distToPlayer = player ? Math.hypot(npc.x - player.x, npc.y - player.y) : 9999;

      // Enthusiastic Sproul Launch Booth customer buzz reaction!
      if (npc.boothBuzz) {
        npc.boothBuzz.timer -= clampedDt;
        if (npc.boothBuzz.timer <= 0) {
          npc.boothBuzz = null;
          npc.returningHome = true;
          continue;
        }
        const bx = npc.boothBuzz.targetX - npc.x;
        const by = npc.boothBuzz.targetY - npc.y;
        const bDist = Math.hypot(bx, by);
        if (bDist > 7 && !npc.boothBuzz.arrived) {
          const spd = 48;
          const vx = (bx / bDist) * spd;
          const vy = (by / bDist) * spd;
          const moved = moveNpcStep(npc, vx, vy, clampedDt, map);
          npc.pose = 'walk';
          npc.moving = moved > 0.03;
          npc.dir = dirFromVec(vx, vy, npc.dir);
          npc.animTimer += clampedDt * 8.5;
          npc.frame = Math.floor(npc.animTimer) % 4;
          if (moved < 0.02) npc.boothBuzz.arrived = true;
        } else {
          npc.boothBuzz.arrived = true;
          npc.moving = false;
          npc.dir = dirFromVec(npc.boothBuzz.boothX - npc.x, npc.boothBuzz.boothY - npc.y, 'up');
          npc.pose = npc.isRival ? 'walk' : 'table';
          npc.frame = npc.isRival ? 0 : Math.floor(globalTime * 4.5 + npc.index) % 2;
        }
        continue;
      }

      // Returning home after Campus Tag or Sproul Booth Buzz finishes
      if (npc.returningHome) {
        const hx = npc.homeX - npc.x;
        const hy = npc.homeY - npc.y;
        const hDist = Math.hypot(hx, hy);
        if (hDist < 8) {
          npc.returningHome = false;
          npc.moving = false;
          npc.frame = 0;
          npc.dir = npc.facing || 'down';
          npc.pose = npc.behavior === 'park_lounge' ? 'sit' : npc.behavior === 'tabling' ? 'table' : 'walk';
        } else {
          const spd = 46;
          const vx = (hx / hDist) * spd;
          const vy = (hy / hDist) * spd;
          const moved = moveNpcStep(npc, vx, vy, clampedDt, map);
          npc.pose = 'walk';
          npc.moving = moved > 0.04;
          npc.dir = dirFromVec(vx, vy, npc.dir);
          npc.animTimer += clampedDt * 7.5;
          npc.frame = Math.floor(npc.animTimer) % 4;
          if (moved < 0.02) {
            npc.stuckTimer += clampedDt;
            if (npc.stuckTimer > 2.0) {
              npc.x = npc.homeX;
              npc.y = npc.homeY;
              npc.returningHome = false;
              npc.stuckTimer = 0;
            }
          } else {
            npc.stuckTimer = 0;
          }
        }
        continue;
      }

      // Periodic ambient pixel speech bubbles (when player is strolling nearby!)
      npc.chatterCooldown -= clampedDt;
      const activeEvent = liveState?.activeEvent || liveState?.startup?.activeEvent || null;
      if (
        npc.chatterCooldown <= 0 &&
        distToPlayer < 155 &&
        activeBubblesNearPlayer < 2
      ) {
        let pool = (Array.isArray(npc.ambientChatter) ? npc.ambientChatter : []).map((k) => t(k));
        if (activeEvent === 'finals_week' && Math.random() < 0.72) {
          pool = FINALS_WEEK_LINES.map((k) => t(k));
          npc.emote = Math.random() < 0.5 ? 'exclaim' : 'zzz';
          npc.emoteTimer = 2.4;
        } else if (activeEvent === 'big_game' && Math.random() < 0.78) {
          pool = BIG_GAME_LINES.map((k) => t(k));
          npc.emote = Math.random() < 0.5 ? 'note' : 'heart';
          npc.emoteTimer = 2.4;
        }
        if (Array.isArray(pool) && pool.length > 0) {
          npc.speechText = pool[Math.floor(Math.random() * pool.length)];
          npc.speechTimer = 3.4;
          npc.chatterCooldown = activeEvent ? 7 + Math.random() * 8 : 11 + Math.random() * 11;
          activeBubblesNearPlayer++;
        }
      }

      // Periodic joyful Stardew emotes (music notes, hearts, zzz)
      npc.emoteCooldown -= clampedDt;
      if (npc.emoteCooldown <= 0 && !npc.emote && distToPlayer < 210) {
        if (npc.behavior === 'stadium_march' || npc.appearance?.prop === 'guitar') {
          npc.emote = 'note';
          npc.emoteTimer = 2.0;
          npc.emoteCooldown = 4.5 + Math.random() * 4;
        } else if (npc.id === 'lily-nguyen') {
          npc.emote = 'zzz';
          npc.emoteTimer = 2.4;
          npc.emoteCooldown = 5.5 + Math.random() * 4;
        } else if (npc.behavior === 'boba_sip' || npc.behavior === 'hotdog_eat') {
          npc.emote = 'heart';
          npc.emoteTimer = 1.8;
          npc.emoteCooldown = 8.0 + Math.random() * 7;
        } else {
          npc.emoteCooldown = 8.0;
        }
      }

      // Behavior-specific movement & animation
      if (npc.behavior === 'tabling') {
        npc.moving = false;
        if (distToPlayer < 52 && player) {
          npc.dir = dirFromVec(player.x - npc.x, player.y - npc.y, npc.facing || 'down');
          npc.pose = 'table';
          npc.animTimer += clampedDt * 3.6;
          npc.frame = Math.floor(npc.animTimer) % 2;
        } else {
          npc.dir = npc.facing || 'down';
          // Wave flyer enthusiastically in periodic bursts
          npc.pose = Math.sin(globalTime * 1.4 + npc.index) > 0.35 ? 'table' : 'walk';
          npc.frame = npc.pose === 'table' ? (Math.floor(globalTime * 3.2 + npc.index) % 2) : 0;
        }
      } else if (npc.behavior === 'rival_pitch') {
        // Rival pitch stance (legacy behavior)
        npc.moving = false;
        if (distToPlayer < 56 && player) {
          npc.dir = dirFromVec(player.x - npc.x, player.y - npc.y, 'left');
          npc.pose = Math.sin(globalTime * 2.2) > 0.45 ? 'table' : 'walk';
          npc.frame = npc.pose === 'table' ? (Math.floor(globalTime * 2.8) % 2) : 0;
        } else {
          npc.dir = npc.facing || 'left';
          npc.pose = 'walk';
          npc.frame = 0;
        }
      } else if (npc.behavior === 'park_lounge') {
        npc.moving = false;
        npc.pose = 'sit';
        npc.dir = distToPlayer < 42 && player ? dirFromVec(player.x - npc.x, player.y - npc.y, 'down') : npc.facing || 'down';
        npc.frame = 0;
      } else if (npc.behavior === 'boba_sip' || npc.behavior === 'hotdog_eat') {
        npc.moving = false;
        npc.pose = 'walk';
        npc.frame = 0;
        if (distToPlayer < 44 && player) {
          npc.dir = dirFromVec(player.x - npc.x, player.y - npc.y, npc.facing || 'down');
        } else {
          npc.dir = npc.facing || 'down';
        }
      } else if (npc.waypoints && npc.waypoints.length > 1) {
        // I1: hour → anchor schedule — re-target waypoints near the active anchor.
        if (liveState && Array.isArray(npc.schedule) && npc.schedule.length > 0) {
          const hour24 = getTimeOfDayInfo(liveState).hour24;
          const anchor = scheduleAnchorFor(npc.schedule, hour24);
          if (anchor && anchor !== npc.activeAnchor) {
            npc.activeAnchor = anchor;
            npc.waypoints = buildAnchorWaypoints(npc, anchor);
            npc.wpIndex = 0;
            npc.stuckTimer = 0;
          }
        }
        // Patrol walkers: stadium_march, fast_walk, park_stroll, downtown_roam
        // Pause politely if player steps right up to talk!
        if (distToPlayer < 26 && player) {
          npc.moving = false;
          npc.frame = 0;
          npc.dir = dirFromVec(player.x - npc.x, player.y - npc.y, npc.dir);
          continue;
        }

        if (npc.pauseTimer > 0 && npc.behavior !== 'fast_walk') {
          npc.pauseTimer -= clampedDt;
          npc.moving = false;
          npc.pose = 'walk';
          // Stadium fans keep rhythmic step even when cheering in place!
          npc.frame = npc.behavior === 'stadium_march' ? bandBeat : 0;
          continue;
        }

        const target = npc.waypoints[npc.wpIndex % npc.waypoints.length];
        const dx = target.x - npc.x;
        const dy = target.y - npc.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 6) {
          npc.wpIndex = (npc.wpIndex + 1) % npc.waypoints.length;
          npc.stuckTimer = 0;
          if (npc.behavior === 'fast_walk') {
            npc.pauseTimer = 0.15;
          } else if (npc.behavior === 'stadium_march') {
            npc.pauseTimer = 1.4 + (npc.index % 3) * 0.5;
          } else {
            npc.pauseTimer = 2.2 + Math.random() * 2.4;
          }
          continue;
        }

        const baseSpeed =
          npc.behavior === 'fast_walk'
            ? 34 * (npc.speedMultiplier || 1.75)
            : npc.behavior === 'stadium_march'
              ? 36
              : 27;

        const vx = (dx / dist) * baseSpeed;
        const vy = (dy / dist) * baseSpeed;
        const moved = moveNpcStep(npc, vx, vy, clampedDt, map);

        npc.pose = 'walk';
        npc.moving = moved > 0.03;
        npc.dir = dirFromVec(vx, vy, npc.dir);

        if (npc.behavior === 'stadium_march') {
          npc.frame = bandBeat;
        } else {
          npc.animTimer += clampedDt * (npc.behavior === 'fast_walk' ? 9.5 : 6.0);
          npc.frame = Math.floor(npc.animTimer) % 4;
        }

        // If blocked by an obstacle along straight line, smoothly advance to next waypoint
        if (moved < 0.02) {
          npc.stuckTimer += clampedDt;
          if (npc.stuckTimer > 1.2) {
            npc.wpIndex = (npc.wpIndex + 1) % npc.waypoints.length;
            npc.stuckTimer = 0;
          }
        } else {
          npc.stuckTimer = 0;
        }
      }
    }
  }

  function getNearestNpc(px, py, maxDist = 32) {
    let best = null;
    let bestDist = maxDist;
    for (const npc of [...npcs, ...(rival ? [rival] : [])]) {
      const d = Math.hypot(npc.x - px, npc.y - py);
      if (d < bestDist) {
        bestDist = d;
        best = npc;
      }
    }
    return best;
  }

  function triggerEmote(npcId, kind = 'heart', duration = 2.2) {
    const npc = npcById.get(npcId);
    if (!npc) return;
    npc.emote = kind;
    npc.emoteTimer = duration;
  }

  function triggerSproulBoothBuzz(boothWorldX, boothWorldY, productName = '') {
    // Pick 3–5 enthusiastic Sproul students nearest the launch booth!
    const candidates = npcs
      .filter(
        (n) =>
          !n.isRival &&
          !n.isTaggedTarget &&
          Math.hypot(n.x - boothWorldX, n.y - boothWorldY) < 280
      )
      .sort(
        (a, b) =>
          Math.hypot(a.x - boothWorldX, a.y - boothWorldY) -
          Math.hypot(b.x - boothWorldX, b.y - boothWorldY)
      )
      .slice(0, 4);

    // Semicircular customer spots right in front of the Sproul Launch Booth
    const arcOffsets = [
      { dx: -26, dy: 16 },
      { dx: 26, dy: 14 },
      { dx: -14, dy: 28 },
      { dx: 18, dy: 28 },
    ];

    const cleanProd = typeof productName === 'string' && productName.trim()
      ? productName.trim().split(' ').slice(-2).join(' ')
      : '';

    candidates.forEach((npc, idx) => {
      const off = arcOffsets[idx % arcOffsets.length];
      let tx = boothWorldX + off.dx;
      let ty = boothWorldY + off.dy;
      if (typeof worldMap?.findNearestWalkableTile === 'function') {
        const safe = worldMap.findNearestWalkableTile(Math.floor(tx / tileSize), Math.floor(ty / tileSize));
        if (safe) {
          tx = (safe.x + 0.5) * tileSize;
          ty = (safe.y + 0.5) * tileSize;
        }
      }
      npc.returningHome = false;
      npc.boothBuzz = {
        targetX: tx,
        targetY: ty,
        boothX: boothWorldX,
        boothY: boothWorldY,
        timer: 6.0 + idx * 0.4,
        arrived: false,
      };
      npc.emote = idx % 2 === 0 ? 'coin' : 'heart';
      npc.emoteTimer = 5.5;
      // Show 2 crisp, light customer feedback bubbles (keep screen clean & legible!)
      if (idx === 0) {
        npc.speechText = t(SPROUL_BUZZ_LINES[Math.floor(Math.random() * 2)]);
        npc.speechTimer = 4.6;
      } else if (idx === 1) {
        npc.speechText = cleanProd && Math.random() < 0.5
          ? t('npc.booth.love').replace('{product}', cleanProd)
          : t(SPROUL_BUZZ_LINES[2 + (Math.floor(Math.random() * 2))]);
        npc.speechTimer = 4.6;
      } else if (idx === 2) {
        npc.speechText = t('npc.booth.fresh');
        npc.speechTimer = 3.8;
      }
    });

    return candidates;
  }

  // White pop-up gazebo with a violet Shipnul.to banner strip and a 2px QR
  // poster — the loud cousin of the player's Kulaťák booth. Never changes
  // tier (bible §1.2). Built lazily on first render so idle-boot costs are zero.
  let rivalBoothCanvas = null;
  function getRivalBoothCanvas() {
    if (rivalBoothCanvas) return rivalBoothCanvas;
    const w = 30;
    const h = 12;
    const { canvas, ctx } = createPixelCanvasSafe(w, h);
    if (!ctx) return null;
    // Ground shadow
    ctx.fillStyle = 'rgba(32, 22, 18, 0.30)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 2, w / 2 - 1, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Canopy — white pop-up panels
    for (let x = 0; x < w; x += 5) {
      ctx.fillStyle = x % 10 === 0 ? '#f7f3ea' : '#efe9dd';
      ctx.fillRect(x + 1, 1, 4, 4);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, 1);
    // Violet banner strip along the front edge
    ctx.fillStyle = '#7c3aed';
    ctx.fillRect(1, 5, w - 2, 2);
    // Counter
    ctx.fillStyle = '#d9c9a8';
    ctx.fillRect(3, 7, w - 6, 3);
    ctx.fillStyle = '#b8a582';
    ctx.fillRect(3, 9, w - 6, 1);
    // 2px QR poster on the counter
    ctx.fillStyle = '#141210';
    ctx.fillRect(w / 2 - 1, 8, 3, 3);
    ctx.fillStyle = '#f2f0eb';
    ctx.fillRect(w / 2 - 1, 8, 1, 1);
    ctx.fillRect(w / 2 + 1, 9, 1, 1);
    rivalBoothCanvas = canvas;
    return canvas;
  }

  function getRenderables() {
    const items = npcs.map((npc) => ({
      y: npc.y,
      draw(ctx, time = 0) {
        ctx.save();

        // Active Campus Tag golden ground halo!
        if (npc.isTaggedTarget) {
          const pulse = 1 + Math.sin(time * 8) * 0.15;
          ctx.strokeStyle = CAL_GOLD;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(Math.round(npc.x), Math.round(npc.y - 1), 9 * pulse, 4.5 * pulse, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Soft Stardew contact shadow
        ctx.fillStyle = 'rgba(32, 22, 18, 0.28)';
        ctx.beginPath();
        ctx.ellipse(
          Math.round(npc.x),
          Math.round(npc.y - 1),
          npc.pose === 'sit' ? 7 : 5.5,
          2.6,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();

        // Subtle rhythmic lounge / sip / march bob
        let bobOffset = 0;
        if (npc.behavior === 'stadium_march') {
          bobOffset = npc.frame % 2 === 1 ? -1 : 0;
        } else if ((npc.behavior === 'boba_sip' || npc.behavior === 'hotdog_eat') && Math.sin(time * 2.5 + npc.index) > 0.8) {
          bobOffset = -0.5;
        }

        drawCharacterSprite(ctx, npc.appearance, {
          x: npc.x,
          y: npc.y,
          dir: npc.dir,
          frame: npc.frame,
          pose: npc.pose,
          heldItem: npc.appearance?.prop !== 'none' ? npc.appearance.prop : null,
          time: time + npc.index * 0.3,
          bobOffset,
        });

        // Floating Stardew emotes above head!
        const headY = npc.pose === 'sit' ? npc.y - 30 : npc.y - 35;
        if (npc.emote) {
          const floatY = headY - Math.sin(time * 5 + npc.index) * 2;
          if (npc.emote === 'heart') {
            drawPixelHeart(ctx, npc.x, floatY);
          } else if (npc.emote === 'coin') {
            drawPixelCoin(ctx, npc.x, floatY, time);
          } else if (npc.emote === 'note') {
            drawPixelNote(ctx, npc.x + Math.sin(time * 3 + npc.index) * 2, floatY, CAL_GOLD);
          } else if (npc.emote === 'exclaim') {
            drawPixelExclaim(ctx, npc.x, floatY);
          } else if (npc.emote === 'zzz') {
            ctx.font = 'bold 6px monospace';
            ctx.fillStyle = '#2a3c59';
            ctx.textAlign = 'center';
            ctx.fillText('zZz', Math.round(npc.x + 2), Math.round(floatY));
          }
        }

        // Active Campus Tag countdown badge!
        if (npc.isTaggedTarget && activeTag && activeTag.status === 'active') {
          const secs = Math.ceil(activeTag.timeLeft);
          drawSpeechBubble(ctx, npc.x, headY - 2, `TAG! ${secs}s`, CAL_BLUE);
        } else if (npc.speechText) {
          drawSpeechBubble(ctx, npc.x, headY - 1, npc.speechText);
        }

        ctx.restore();
      },
    }));

    if (rival) {
      items.push({
        y: rival.y,
        draw(ctx) {
          ctx.save();
          // Stall decor behind the rival — white gazebo, violet banner, QR poster
          const booth = getRivalBoothCanvas();
          if (booth) {
            ctx.drawImage(booth, Math.round(rival.x - 15), Math.round(rival.y - 22));
          }
          drawCharacterSprite(ctx, rival.appearance, {
            x: rival.x,
            y: rival.y,
            dir: rival.dir,
            frame: 0,
            pose: 'walk',
            heldItem: rival.appearance?.prop !== 'none' ? rival.appearance.prop : null,
            time: 0,
          });
          if (rival.speechText) {
            drawSpeechBubble(ctx, rival.x, rival.y - 36, rival.speechText);
          }
          ctx.restore();
        },
      });
    }
    return items;
  }

  return {
    npcs,
    rival,
    getAllNpcs: () => (rival ? [...npcs, rival] : npcs),
    update,
    getNearestNpc,
    getNpcById: (id) => npcById.get(id) || null,
    startTagGame,
    getActiveTag: () => (activeTag ? { ...activeTag } : null),
    setOnTagComplete(cb) {
      onTagCompleteCallback = typeof cb === 'function' ? cb : null;
    },
    triggerEmote,
    triggerSproulBoothBuzz,
    getRenderables,
  };
}
