// ============================================================================
// Berkeley Valley — Online Multiplayer Presence, Campus Tag & Capture the Flag
// Supports:
//  1. Zero-config real-time cross-tab sync via BroadcastChannel (?room=BEAR-XXXX)
//  2. Optional live Firebase RTDB REST + EventSource SSE sync (?firebase=... or
//     window.__FIREBASE_RTDB_URL__) with automatic fallback & clean disconnect
//  3. Obstacle-aware Berkeley AI Competitors (6 runners in Tag, 5v5 Blue vs Gold
//     in CTF) so matches are ALWAYS thrilling solo or with online friends
//  4. Real Energy & Food/Boba Refuel Loop during Tag & CTF:
//     running drains gameState.energy (~4.5/s sprinting, ~1.8/s jogging);
//     below 20 Energy slows player (tiredSlow = true) & prompts eating hotbar
//     food/boba or visiting Top Dog / Asha to recover full speed mid-match!
// ============================================================================

import { drawRemotePlayer, PLAYER_PRESETS, CAL_BLUE, CAL_GOLD } from '../entities/spriteGen.js';

const SYNC_INTERVAL_MS = 100; // 10 Hz throttled peer sync
const POLL_FALLBACK_MS = 400;
const STALE_BC_MS = 6500;
const STALE_FB_MS = 15000;

const TAG_DURATION = 90;         // 90-second Campus Tag round
const TAG_TOUCH_DIST = 22;       // px tag proximity
const TAG_IMMUNITY_SEC = 2.5;    // tag-back immunity

const CTF_DURATION = 120;        // 120-second Capture the Flag match
const CTF_TARGET_CAPTURES = 3;   // first team to 3 captures wins
const CTF_GRAB_DIST = 22;        // px flag grab radius
const CTF_SCORE_DIST = 28;       // px base score radius
const CTF_TAG_CARRIER_DIST = 21; // px tag carrier radius

const LOW_ENERGY_THRESHOLD = 20;
const LOW_ENERGY_PROMPT = 'LOW ENERGY! Eat food/boba or hit Top Dog/Asha!';

const AI_RUNNER_PROFILES = [
  {
    id: 'ai-maya',
    name: 'Maya (CS)',
    appearance: { skinTone: 0xf1c7a6, hairStyle: 'ponytail', hairColor: 0x1c1512, outfitType: 'hoodie', topColor: 0x003262, bottomColor: 0x263241, shoeColor: 0xf5f2ea, accessory: 'backpack', prop: 'none' },
  },
  {
    id: 'ai-devon',
    name: 'Devon (Haas)',
    appearance: { skinTone: 0x8a5436, hairStyle: 'afro', hairColor: 0x141210, outfitType: 'varsity_jacket', topColor: 0xfdb515, bottomColor: 0x2c3540, shoeColor: 0xffffff, accessory: 'headphones', prop: 'none' },
  },
  {
    id: 'ai-chloe',
    name: 'Chloe (MCB)',
    appearance: { skinTone: 0xf5d2b8, hairStyle: 'wavy', hairColor: 0x4b2e1b, outfitType: 'sweater', topColor: 0x3b7ea1, bottomColor: 0x2a2f38, shoeColor: 0xf0ece4, accessory: 'lanyard', prop: 'none' },
  },
  {
    id: 'ai-mateo',
    name: 'Mateo (EECS)',
    appearance: { skinTone: 0xc68642, hairStyle: 'cap', hairColor: 0x1a1715, outfitType: 'jacket', topColor: 0x1b4d3e, bottomColor: 0x252a33, shoeColor: 0xfdb515, accessory: 'none', prop: 'none' },
  },
  {
    id: 'ai-priya',
    name: 'Priya (Arch)',
    appearance: { skinTone: 0xa66e46, hairStyle: 'ponytail', hairColor: 0x171412, outfitType: 'hoodie', topColor: 0x8c2d3b, bottomColor: 0x2d2f36, shoeColor: 0xf2eee6, accessory: 'scarf', prop: 'none' },
  },
  {
    id: 'ai-liam',
    name: 'Liam (Music)',
    appearance: { skinTone: 0xebd0b4, hairStyle: 'wavy', hairColor: 0x6b4428, outfitType: 'sweater', topColor: 0x4c3575, bottomColor: 0x2b3340, shoeColor: 0xffffff, accessory: 'none', prop: 'none' },
  },
];

const CTF_BLUE_NAMES = ['Alex', 'Jordan', 'Nadia', 'Sam'];
const CTF_GOLD_NAMES = ['Dylan', 'Avery', 'Hana', 'Omar', 'Ruby'];

const SKIN_TONES = [0xf5d2b8, 0xf1c7a6, 0xd59b73, 0xa66e46, 0x8a5436];
const HAIR_COLORS = [0x1a1614, 0x3b2316, 0x6b4428, 0x241d1a, 0x523420];
const HAIR_STYLES = ['wavy', 'ponytail', 'afro', 'cap'];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function randomCode(len = 4) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function hashString(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function sanitizeRoomCode(raw) {
  const clean = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (clean.length >= 3 && clean.length <= 20) return clean;
  return `BEAR-${randomCode(4)}`;
}

function readInitialRoomCode() {
  try {
    if (typeof window !== 'undefined' && window.location) {
      const params = new URLSearchParams(window.location.search);
      const fromUrl = params.get('room');
      if (fromUrl && /^[A-Za-z0-9_-]{3,20}$/.test(fromUrl)) {
        return fromUrl.toUpperCase();
      }
    }
  } catch {
    // ignore in headless / restricted contexts
  }
  return `BEAR-${randomCode(4)}`;
}

function readFirebaseUrl() {
  try {
    if (typeof window === 'undefined') return null;
    let url = window.__FIREBASE_RTDB_URL__ || null;
    if (!url && window.location) {
      const params = new URLSearchParams(window.location.search);
      url = params.get('firebase');
    }
    if (typeof url === 'string' && /^https:\/\/[a-zA-Z0-9._-]+/i.test(url.trim())) {
      return url.trim().replace(/\/+$/, '');
    }
  } catch {
    // ignore
  }
  return null;
}

function dirFromVec(dx, dy, fallback = 'down') {
  if (Math.hypot(dx, dy) < 0.05) return fallback;
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

function formatClock(sec) {
  const s = Math.max(0, Math.ceil(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function applyFirebasePatch(cache, kind, path, data) {
  const cleanPath = String(path || '/').replace(/^\/+|\/+$/g, '');
  if (!cleanPath) {
    if (kind === 'put') {
      cache.players = (data && data.players) || {};
      cache.tag = (data && data.tag) || null;
      cache.ctf = (data && data.ctf) || null;
    } else if (data && typeof data === 'object') {
      if (data.players) cache.players = { ...cache.players, ...data.players };
      if (data.tag !== undefined) cache.tag = data.tag;
      if (data.ctf !== undefined) cache.ctf = data.ctf;
    }
    return;
  }
  const parts = cleanPath.split('/');
  const rootKey = parts[0];
  if (rootKey === 'players') {
    if (parts.length === 1) {
      cache.players = kind === 'put' ? (data || {}) : { ...cache.players, ...(data || {}) };
    } else {
      const pid = parts[1];
      if (data === null) delete cache.players[pid];
      else cache.players[pid] = kind === 'patch' ? { ...(cache.players[pid] || {}), ...data } : data;
    }
  } else if (rootKey === 'tag') {
    cache.tag = data;
  } else if (rootKey === 'ctf') {
    cache.ctf = data;
  }
}

// ----------------------------------------------------------------------------
// Pixel Drawing Helpers for Flags, Bases, Compass Arrows & World Popups
// ----------------------------------------------------------------------------

function drawBaseCircle(ctx, x, y, team, time) {
  const isBlue = team === 'blue';
  const main = isBlue ? '#2478d6' : CAL_GOLD;
  const glow = isBlue ? 'rgba(36, 120, 214, 0.22)' : 'rgba(253, 181, 21, 0.24)';
  const pulse = 1 + Math.sin(time * 4.5) * 0.08;

  ctx.save();
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(Math.round(x), Math.round(y), 24 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = main;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(Math.round(x), Math.round(y), 24 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = isBlue ? CAL_GOLD : CAL_BLUE;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.ellipse(Math.round(x), Math.round(y), 18, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = 'bold 5px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#24140c';
  ctx.fillText(isBlue ? 'BLUE BASE' : 'GOLD BASE', Math.round(x) + 1, Math.round(y + 15));
  ctx.fillStyle = isBlue ? '#a8d5ff' : '#fff0a6';
  ctx.fillText(isBlue ? 'BLUE BASE' : 'GOLD BASE', Math.round(x), Math.round(y + 14));
  ctx.restore();
}

function drawWorldFlag(ctx, x, y, team, time) {
  const isBlue = team === 'blue';
  const main = isBlue ? '#1c66cc' : CAL_GOLD;
  const trim = isBlue ? CAL_GOLD : CAL_BLUE;
  const wave1 = Math.round(Math.sin(time * 9) * 1.4);
  const wave2 = Math.round(Math.sin(time * 9 + 1.4) * 1.6);
  const px = Math.round(x);
  const py = Math.round(y);

  ctx.save();
  // Ground shadow & sparkle pedestal
  ctx.fillStyle = 'rgba(20, 14, 10, 0.30)';
  ctx.beginPath();
  ctx.ellipse(px, py, 7, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pole + golden finial
  ctx.fillStyle = '#332014';
  ctx.fillRect(px - 2, py - 28, 4, 29);
  ctx.fillStyle = '#e8edf2';
  ctx.fillRect(px - 1, py - 27, 2, 27);
  ctx.fillStyle = CAL_GOLD;
  ctx.fillRect(px - 2, py - 30, 4, 3);

  // Waving pixel cloth in 3 segments!
  ctx.fillStyle = '#2b1810';
  ctx.fillRect(px + 1, py - 27, 6, 10);
  ctx.fillRect(px + 7, py - 27 + wave1, 6, 10);
  ctx.fillRect(px + 13, py - 27 + wave2, 5, 9);

  ctx.fillStyle = main;
  ctx.fillRect(px + 1, py - 26, 6, 8);
  ctx.fillRect(px + 7, py - 26 + wave1, 6, 8);
  ctx.fillRect(px + 13, py - 26 + wave2, 4, 7);

  // Cal stripe & emblem pixel
  ctx.fillStyle = trim;
  ctx.fillRect(px + 2, py - 23, 5, 2);
  ctx.fillRect(px + 7, py - 23 + wave1, 5, 2);
  ctx.fillRect(px + 13, py - 23 + wave2, 3, 2);
  ctx.restore();
}

function drawCompassArrow(ctx, fromX, fromY, targetX, targetY, color, label = '') {
  const dx = targetX - fromX;
  const dy = targetY - fromY;
  const dist = Math.hypot(dx, dy);
  if (dist < 16) return;
  const angle = Math.atan2(dy, dx);
  const orbitR = 21;
  const ax = fromX + Math.cos(angle) * orbitR;
  const ay = fromY - 12 + Math.sin(angle) * (orbitR * 0.72);

  ctx.save();
  ctx.translate(Math.round(ax), Math.round(ay));
  ctx.rotate(angle);
  ctx.fillStyle = '#2b1810';
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-4, -5);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-4, 5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(5.5, 0);
  ctx.lineTo(-3, -3.5);
  ctx.lineTo(-1.5, 0);
  ctx.lineTo(-3, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (label) {
    ctx.save();
    ctx.font = 'bold 4.5px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#24140c';
    ctx.fillText(label, Math.round(ax) + 1, Math.round(ay - 7));
    ctx.fillStyle = color;
    ctx.fillText(label, Math.round(ax), Math.round(ay - 8));
    ctx.restore();
  }
}

// ============================================================================
// PUBLIC FACTORY: createOnlineArena(worldMap, gameState, callbacks)
// ============================================================================

export function createOnlineArena(worldMap, initialGameState = null, callbacks = {}) {
  const tileSize = worldMap?.tileSize || 16;
  const mapW = worldMap?.width || 200;
  const mapH = worldMap?.height || 140;
  const worldW = mapW * tileSize;
  const worldH = mapH * tileSize;

  const localId = `bear-${randomCode(6)}`;
  let roomCode = readInitialRoomCode();
  const firebaseUrl = readFirebaseUrl();

  let bc = null;
  let sse = null;
  let sseConnected = false;
  let sseRetryMs = 3000;
  let sseRetryTimer = null;
  let syncInFlight = false;
  let pollInFlight = false;
  let lastSyncAt = 0;
  let lastPollAt = 0;
  let disposed = false;
  const fbCache = { players: {}, tag: null, ctf: null };

  // Live online peers (BroadcastChannel / Firebase)
  const remotePeers = new Map();

  // AI competitors (rebuilt cleanly per mode)
  let aiRunners = [];
  let worldPopups = [];

  // Resolve walkable world pixel coordinates safely for 200×140 map!
  function resolveTilePx(tx, ty) {
    const clampedTx = clamp(Math.floor(tx), 2, mapW - 3);
    const clampedTy = clamp(Math.floor(ty), 2, mapH - 3);
    const safe =
      typeof worldMap?.findNearestWalkableTile === 'function'
        ? worldMap.findNearestWalkableTile(clampedTx, clampedTy)
        : { x: clampedTx, y: clampedTy };
    return {
      tx: safe.x,
      ty: safe.y,
      x: (safe.x + 0.5) * tileSize,
      y: (safe.y + 0.5) * tileSize,
    };
  }

  function resolveLandmarkPx(id, fallbackTx, fallbackTy) {
    const loc = typeof worldMap?.getLocationById === 'function' ? worldMap.getLocationById(id) : null;
    if (loc && loc.doorTile) return resolveTilePx(loc.doorTile.x, loc.doorTile.y);
    if (loc && typeof loc.tx === 'number') return resolveTilePx(loc.tx + Math.floor((loc.w || 2) / 2), loc.ty + Math.floor((loc.h || 2) / 2));
    return resolveTilePx(fallbackTx, fallbackTy);
  }

  // Canonical CTF Bases (CONTRACT Section 7.5: Sather Gate (88,93) vs Memorial Glade (88,48))
  const blueBase = resolveTilePx(88, 93);
  const goldBase = resolveTilePx(88, 48);

  // Scenic walkable campus waypoints for obstacle-aware AI pathing on 200×140 map!
  const campusWaypoints = [
    resolveTilePx(88, 93), // Sather Gate / Upper Sproul
    resolveTilePx(88, 48), // Memorial Glade bowl center
    resolveLandmarkPx('doe_library', 88, 61),
    resolveLandmarkPx('campanile', 110, 62),
    resolveLandmarkPx('wheeler_hall', 97, 82),
    resolveLandmarkPx('moffitt_fsm', 70, 48),
    resolveLandmarkPx('south_hall', 100, 69),
    resolveLandmarkPx('dwinelle_hall', 74, 81),
    resolveLandmarkPx('sproul_hall', 95, 97),
    resolveLandmarkPx('mlk_union', 80, 97),
  ];

  // Match State
  let mode = 'idle'; // 'idle' | 'tag' | 'ctf'
  let roundId = null;
  let roundSeq = 0;
  let timeLeft = 0;
  let matchDuration = TAG_DURATION;
  let elapsed = 0;

  // Tag state
  let itId = null;
  let itName = '';
  let immunityTimer = 0;
  let localTagsMade = 0;
  let localTagStreak = 0;
  let localSurvivalSec = 0;
  let tagScores = {}; // id -> { name, score, tags, isBot }

  // CTF state
  let blueScore = 0;
  let goldScore = 0;
  let localCaptures = 0;
  const blueFlag = { x: blueBase.x, y: blueBase.y, carrierId: null, atBase: true };
  const goldFlag = { x: goldBase.x, y: goldBase.y, carrierId: null, atBase: true };

  // Energy & Food/Boba Refuel Loop state
  let tiredSlow = false;
  let lowEnergyWarning = false;
  let lowEnergyToastCooldown = 0;
  let prevWasTired = false;
  let lastPlayerX = blueBase.x;
  let lastPlayerY = blueBase.y;
  let lastSummary = null;

  function emitToast(text, icon = '🌐') {
    callbacks?.onToast?.(text, icon);
  }

  function addWorldPopup(x, y, text, color = CAL_GOLD) {
    worldPopups.push({ x, y, text, color, life: 1.35, maxLife: 1.35 });
    if (worldPopups.length > 16) worldPopups.shift();
  }

  function getLocalName(gs) {
    const s = gs || initialGameState;
    return String(s?.playerName || 'Golden Bear').slice(0, 18);
  }

  function assignPeerTeam(peerId) {
    return hashString(peerId) % 2 === 0 ? 'gold' : 'blue';
  }

  // --------------------------------------------------------------------------
  // Obstacles & AI Locomotion Helpers
  // --------------------------------------------------------------------------

  function isBlockedPx(px, py) {
    if (px < 16 || px > worldW - 16 || py < 16 || py > worldH - 16) return true;
    if (typeof worldMap?.isBlocked === 'function') {
      return worldMap.isBlocked(px, py, 4.4);
    }
    return false;
  }

  function moveAiEntity(bot, targetX, targetY, speed, dt) {
    const dx = targetX - bot.x;
    const dy = targetY - bot.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 2) {
      bot.moving = false;
      bot.frame = 0;
      return;
    }

    const dirX = dx / dist;
    const dirY = dy / dist;
    const step = Math.min(dist, speed * dt);
    const prevX = bot.x;
    const prevY = bot.y;

    let moved = false;
    const candX = bot.x + dirX * step;
    const candY = bot.y + dirY * step;

    if (!isBlockedPx(candX, bot.y)) {
      bot.x = candX;
      moved = true;
    }
    if (!isBlockedPx(bot.x, candY)) {
      bot.y = candY;
      moved = true;
    }

    // Tangential obstacle-sliding around buildings, fences & creek banks!
    if (!moved || Math.hypot(bot.x - prevX, bot.y - prevY) < step * 0.28) {
      const slideX = -dirY * bot.avoidSign;
      const slideY = dirX * bot.avoidSign;
      const tryX = bot.x + slideX * step * 0.9;
      const tryY = bot.y + slideY * step * 0.9;
      if (!isBlockedPx(tryX, bot.y)) bot.x = tryX;
      if (!isBlockedPx(bot.x, tryY)) bot.y = tryY;
      bot.stuckTimer = (bot.stuckTimer || 0) + dt;
      if (bot.stuckTimer > 0.65) {
        bot.avoidSign *= -1;
        bot.stuckTimer = 0;
        const wp = campusWaypoints[Math.floor(Math.random() * campusWaypoints.length)];
        bot.goalX = wp.x + (Math.random() - 0.5) * 64;
        bot.goalY = wp.y + (Math.random() - 0.5) * 64;
      }
    } else {
      bot.stuckTimer = Math.max(0, (bot.stuckTimer || 0) - dt);
    }

    const mdx = bot.x - prevX;
    const mdy = bot.y - prevY;
    bot.moving = Math.hypot(mdx, mdy) > 0.1;
    if (bot.moving) {
      bot.dir = dirFromVec(mdx, mdy, bot.dir);
      bot.animTimer = (bot.animTimer || 0) + dt * 9.2;
      bot.frame = Math.floor(bot.animTimer) % 4;
    } else {
      bot.frame = 0;
    }
    bot.tx = Math.floor(bot.x / tileSize);
    bot.ty = Math.floor(bot.y / tileSize);
  }

  // --------------------------------------------------------------------------
  // Network Transports (BroadcastChannel + Optional Firebase RTDB REST/SSE)
  // --------------------------------------------------------------------------

  function getShareUrl() {
    try {
      if (typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin !== 'null') {
        const u = new URL(window.location.href);
        u.searchParams.set('room', roomCode);
        return u.toString();
      }
    } catch {
      // fallback below
    }
    return `?room=${encodeURIComponent(roomCode)}`;
  }

  function upsertRemotePeer(pid, data, transport = 'bc') {
    if (!pid || pid === localId || !data) return;
    const px = Number(data.x);
    const py = Number(data.y);
    if (!Number.isFinite(px) || !Number.isFinite(py)) return;

    const now = Date.now();
    let peer = remotePeers.get(pid);
    if (!peer) {
      const preset = PLAYER_PRESETS[hashString(pid) % PLAYER_PRESETS.length];
      peer = {
        id: pid,
        name: String(data.name || 'Online Bear').slice(0, 18),
        x: px,
        y: py,
        targetX: px,
        targetY: py,
        tx: Math.floor(px / tileSize),
        ty: Math.floor(py / tileSize),
        dir: data.dir || 'down',
        frame: Number(data.frame) || 0,
        mobility: data.mobility || 'walk',
        altitude: Number(data.altitude) || 0,
        appearance: data.appearance || { ...preset.appearance },
        team: data.team || assignPeerTeam(pid),
        isIt: Boolean(data.isIt),
        carryingFlag: data.carryingFlag || null,
        isBot: false,
        isOnline: true,
        transport,
        lastSeen: now,
      };
      remotePeers.set(pid, peer);
      emitToast(`🌐 ${peer.name} joined Room ${roomCode}!`, '🌐');
    } else {
      peer.name = String(data.name || peer.name).slice(0, 18);
      peer.targetX = px;
      peer.targetY = py;
      peer.dir = data.dir || peer.dir;
      peer.frame = Number(data.frame) || 0;
      peer.mobility = data.mobility || 'walk';
      peer.altitude = Number(data.altitude) || 0;
      if (data.appearance) peer.appearance = data.appearance;
      if (data.team) peer.team = data.team;
      if (typeof data.isIt === 'boolean') peer.isIt = data.isIt;
      peer.carryingFlag = data.carryingFlag || null;
      peer.transport = transport;
      peer.lastSeen = now;
    }
  }

  function removeRemotePeer(pid) {
    const peer = remotePeers.get(pid);
    if (!peer) return;
    remotePeers.delete(pid);
    // Drop flag if departing online peer held it
    if (blueFlag.carrierId === pid) {
      blueFlag.carrierId = null;
      blueFlag.atBase = true;
      blueFlag.x = blueBase.x;
      blueFlag.y = blueBase.y;
    }
    if (goldFlag.carrierId === pid) {
      goldFlag.carrierId = null;
      goldFlag.atBase = true;
      goldFlag.x = goldBase.x;
      goldFlag.y = goldBase.y;
    }
    if (mode === 'tag' && itId === pid) {
      itId = localId;
      itName = getLocalName();
    }
  }

  function applyRemoteTagMessage(msg) {
    if (!msg || !msg.roundId) return;
    // Monotonic round/seq reconciliation
    if (roundId === msg.roundId && Number(msg.seq) <= roundSeq) return;
    if (mode !== 'tag' && msg.reason === 'start') {
      startTagMatch({ broadcast: false, remoteRoundId: msg.roundId, remoteItId: msg.itId, remoteItName: msg.itName });
      return;
    }
    if (mode !== 'tag') return;
    roundId = msg.roundId;
    roundSeq = Math.max(roundSeq, Number(msg.seq) || 0);
    if (msg.itId) {
      itId = msg.itId;
      itName = msg.itName || itName;
      immunityTimer = TAG_IMMUNITY_SEC;
    }
    if (typeof msg.timeLeft === 'number' && Number.isFinite(msg.timeLeft)) {
      timeLeft = Math.min(timeLeft, Math.max(0, msg.timeLeft));
    }
  }

  function applyRemoteCtfMessage(msg) {
    if (!msg || !msg.roundId) return;
    if (roundId === msg.roundId && Number(msg.seq) <= roundSeq) return;
    if (mode !== 'ctf' && msg.reason === 'start') {
      startCtfMatch({ broadcast: false, remoteRoundId: msg.roundId });
      return;
    }
    if (mode !== 'ctf') return;
    roundId = msg.roundId;
    roundSeq = Math.max(roundSeq, Number(msg.seq) || 0);
    if (typeof msg.blueScore === 'number') blueScore = Math.max(blueScore, msg.blueScore);
    if (typeof msg.goldScore === 'number') goldScore = Math.max(goldScore, msg.goldScore);
    if (msg.blueFlag) Object.assign(blueFlag, msg.blueFlag);
    if (msg.goldFlag) Object.assign(goldFlag, msg.goldFlag);
  }

  function broadcastMessage(payload) {
    if (bc) {
      try {
        bc.postMessage(payload);
      } catch {
        // ignore closed channel
      }
    }
  }

  function sendFirebasePut(subPath, payload) {
    if (!firebaseUrl || typeof fetch !== 'function') return;
    fetch(`${firebaseUrl}/rooms/${encodeURIComponent(roomCode)}/${subPath}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {});
  }

  function applyFirebaseRoomSnapshot() {
    const now = Date.now();
    const players = fbCache.players || {};
    const seen = new Set();
    for (const [pid, p] of Object.entries(players)) {
      if (pid === localId || !p || typeof p.x !== 'number') continue;
      const t = Number(p.t) || now;
      if (now - t > STALE_FB_MS) continue;
      seen.add(pid);
      upsertRemotePeer(pid, p, 'firebase');
    }
    for (const [pid, peer] of remotePeers.entries()) {
      if (peer.transport === 'firebase' && !seen.has(pid)) {
        removeRemotePeer(pid);
      }
    }
    if (fbCache.tag) applyRemoteTagMessage(fbCache.tag);
    if (fbCache.ctf) applyRemoteCtfMessage(fbCache.ctf);
  }

  function startFirebaseStream() {
    if (!firebaseUrl || typeof EventSource === 'undefined') return;
    if (sse) {
      try { sse.close(); } catch { /* ignore */ }
      sse = null;
    }
    try {
      const es = new EventSource(`${firebaseUrl}/rooms/${encodeURIComponent(roomCode)}.json`);
      sse = es;
      const onEvt = (kind) => (ev) => {
        sseConnected = true;
        sseRetryMs = 3000;
        try {
          const parsed = JSON.parse(ev.data);
          if (parsed && typeof parsed === 'object') {
            applyFirebasePatch(fbCache, kind, parsed.path, parsed.data);
            applyFirebaseRoomSnapshot();
          }
        } catch {
          // ignore malformed SSE chunk
        }
      };
      es.addEventListener('put', onEvt('put'));
      es.addEventListener('patch', onEvt('patch'));
      es.addEventListener('keep-alive', () => { sseConnected = true; });
      es.onerror = () => {
        sseConnected = false;
        try { es.close(); } catch { /* ignore */ }
        if (sse === es) sse = null;
        if (!disposed && !sseRetryTimer) {
          const delay = sseRetryMs;
          sseRetryMs = Math.min(30000, sseRetryMs * 2);
          sseRetryTimer = setTimeout(() => {
            sseRetryTimer = null;
            if (!disposed) startFirebaseStream();
          }, delay);
        }
      };
    } catch {
      sseConnected = false;
    }
  }

  function pollFirebaseFallback() {
    if (!firebaseUrl || sseConnected || pollInFlight || typeof fetch !== 'function') return;
    pollInFlight = true;
    fetch(`${firebaseUrl}/rooms/${encodeURIComponent(roomCode)}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || typeof data !== 'object') return;
        applyFirebasePatch(fbCache, 'put', '/', data);
        applyFirebaseRoomSnapshot();
      })
      .catch(() => {})
      .finally(() => { pollInFlight = false; });
  }

  function closeTransports(sendLeave = true) {
    if (sendLeave) {
      broadcastMessage({ type: 'leave', id: localId });
      if (firebaseUrl && typeof fetch === 'function') {
        try {
          fetch(`${firebaseUrl}/rooms/${encodeURIComponent(roomCode)}/players/${encodeURIComponent(localId)}.json`, {
            method: 'DELETE',
            keepalive: true,
          }).catch(() => {});
        } catch { /* ignore */ }
      }
    }
    if (bc) {
      try { bc.close(); } catch { /* ignore */ }
      bc = null;
    }
    if (sse) {
      try { sse.close(); } catch { /* ignore */ }
      sse = null;
      sseConnected = false;
    }
    if (sseRetryTimer) {
      clearTimeout(sseRetryTimer);
      sseRetryTimer = null;
    }
  }

  function joinRoom(nextCode) {
    closeTransports(true);
    remotePeers.clear();
    roomCode = nextCode ? sanitizeRoomCode(nextCode) : readInitialRoomCode();

    // Open zero-config cross-tab BroadcastChannel
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel(`berkeley_valley_room_${roomCode}`);
        bc.onmessage = (ev) => {
          const msg = ev && ev.data;
          if (!msg || msg.id === localId) return;
          if (msg.type === 'state') {
            upsertRemotePeer(msg.id, msg, 'bc');
          } else if (msg.type === 'tag_state') {
            applyRemoteTagMessage(msg);
          } else if (msg.type === 'ctf_state') {
            applyRemoteCtfMessage(msg);
          } else if (msg.type === 'leave') {
            removeRemotePeer(msg.id);
          }
        };
      } catch {
        bc = null;
      }
    }

    if (firebaseUrl) {
      startFirebaseStream();
    }
    return roomCode;
  }

  function leaveRoom() {
    closeTransports(true);
    remotePeers.clear();
  }

  // Auto-join initial room immediately for effortless online presence!
  joinRoom(roomCode);

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    const onUnload = () => {
      if (disposed) return;
      disposed = true;
      closeTransports(true);
    };
    window.addEventListener('pagehide', onUnload);
    window.addEventListener('beforeunload', onUnload);
  }

  // --------------------------------------------------------------------------
  // Match Setup: Tag (6 AI Runners) & Capture the Flag (5v5 Blue vs Gold)
  // --------------------------------------------------------------------------

  function spawnTagBots(centerX, centerY) {
    aiRunners = AI_RUNNER_PROFILES.map((profile, idx) => {
      const ang = (idx / AI_RUNNER_PROFILES.length) * Math.PI * 2;
      const distTiles = 6 + (idx % 2) * 3;
      const spawn = resolveTilePx(
        Math.floor(centerX / tileSize) + Math.round(Math.cos(ang) * distTiles),
        Math.floor(centerY / tileSize) + Math.round(Math.sin(ang) * distTiles)
      );
      const wp = campusWaypoints[(idx + 2) % campusWaypoints.length];
      return {
        id: profile.id,
        name: profile.name,
        appearance: profile.appearance,
        team: null,
        role: 'runner',
        x: spawn.x,
        y: spawn.y,
        tx: spawn.tx,
        ty: spawn.ty,
        dir: 'down',
        frame: 0,
        animTimer: 0,
        moving: false,
        goalX: wp.x,
        goalY: wp.y,
        avoidSign: idx % 2 === 0 ? 1 : -1,
        stuckTimer: 0,
        stunTimer: 0,
        isBot: true,
        isOnline: false,
      };
    });
  }

  function spawnCtfBots() {
    aiRunners = [];
    const makeTeam = (team, names, base) => {
      names.forEach((name, idx) => {
        const ang = (idx / names.length) * Math.PI * 2;
        const offsetX = Math.round(Math.cos(ang) * 4);
        const offsetY = Math.round(Math.sin(ang) * 3);
        const spawn = resolveTilePx(base.tx + offsetX, base.ty + offsetY);
        const skinTone = SKIN_TONES[(idx + (team === 'gold' ? 2 : 0)) % SKIN_TONES.length];
        const hairColor = HAIR_COLORS[(idx + 1) % HAIR_COLORS.length];
        const hairStyle = HAIR_STYLES[idx % HAIR_STYLES.length];
        aiRunners.push({
          id: `ctf-${team}-${idx}`,
          name: `${name} (${team === 'blue' ? 'Blue' : 'Gold'})`,
          appearance: {
            skinTone,
            hairStyle,
            hairColor,
            outfitType: 'jersey',
            topColor: team === 'blue' ? 0x003262 : 0xfdb515,
            bottomColor: team === 'blue' ? 0x1d2638 : 0x003262,
            shoeColor: 0xf5f2ea,
            accessory: 'none',
            prop: 'none',
          },
          team,
          role: idx < 2 ? 'defender' : 'attacker',
          x: spawn.x,
          y: spawn.y,
          tx: spawn.tx,
          ty: spawn.ty,
          homeX: spawn.x,
          homeY: spawn.y,
          dir: team === 'blue' ? 'up' : 'down',
          frame: 0,
          animTimer: 0,
          moving: false,
          goalX: spawn.x,
          goalY: spawn.y,
          avoidSign: idx % 2 === 0 ? 1 : -1,
          stuckTimer: 0,
          stunTimer: 0,
          isBot: true,
          isOnline: false,
        });
      });
    };
    // 4 Blue AI + Local Player = 5 Blue vs 5 Gold AI = 5v5!
    makeTeam('blue', CTF_BLUE_NAMES, blueBase);
    makeTeam('gold', CTF_GOLD_NAMES, goldBase);
  }

  function resetCtfFlags() {
    blueFlag.x = blueBase.x;
    blueFlag.y = blueBase.y;
    blueFlag.carrierId = null;
    blueFlag.atBase = true;
    goldFlag.x = goldBase.x;
    goldFlag.y = goldBase.y;
    goldFlag.carrierId = null;
    goldFlag.atBase = true;
  }

  function startTagMatch(opts = {}) {
    mode = 'tag';
    roundId = opts.remoteRoundId || `tag-${Date.now()}-${randomCode(3)}`;
    roundSeq = 1;
    matchDuration = TAG_DURATION;
    timeLeft = TAG_DURATION;
    immunityTimer = 0.6;
    localTagsMade = 0;
    localTagStreak = 0;
    localSurvivalSec = 0;
    lastSummary = null;
    prevWasTired = false;
    lowEnergyToastCooldown = 0;

    spawnTagBots(lastPlayerX || blueBase.x, lastPlayerY || blueBase.y);

    // Local player starts IT! (immediately displays crimson/gold halo & compass arrow!)
    itId = opts.remoteItId || localId;
    itName = opts.remoteItName || getLocalName();

    tagScores = {};
    tagScores[localId] = { name: getLocalName(), score: 0, tags: 0, isBot: false };
    for (const bot of aiRunners) {
      tagScores[bot.id] = { name: bot.name, score: 0, tags: 0, isBot: true };
    }
    for (const peer of remotePeers.values()) {
      tagScores[peer.id] = { name: peer.name, score: 0, tags: 0, isBot: false };
    }

    if (opts.broadcast !== false) {
      const payload = { type: 'tag_state', id: localId, roundId, seq: roundSeq, itId, itName, timeLeft, reason: 'start' };
      broadcastMessage(payload);
      sendFirebasePut('tag', payload);
    }

    emitToast(`🏃 ONLINE TAG LIVE (90s)! YOU ARE IT — chase runners! Eat food/boba if energy dips!`, '🏃');
    return getMatchState();
  }

  function startCtfMatch(opts = {}) {
    mode = 'ctf';
    roundId = opts.remoteRoundId || `ctf-${Date.now()}-${randomCode(3)}`;
    roundSeq = 1;
    matchDuration = CTF_DURATION;
    timeLeft = CTF_DURATION;
    blueScore = 0;
    goldScore = 0;
    localCaptures = 0;
    lastSummary = null;
    prevWasTired = false;
    lowEnergyToastCooldown = 0;

    resetCtfFlags();
    spawnCtfBots();

    if (opts.broadcast !== false) {
      const payload = {
        type: 'ctf_state',
        id: localId,
        roundId,
        seq: roundSeq,
        blueScore,
        goldScore,
        blueFlag: { ...blueFlag },
        goldFlag: { ...goldFlag },
        timeLeft,
        reason: 'start',
      };
      broadcastMessage(payload);
      sendFirebasePut('ctf', payload);
    }

    emitToast(`🚩 5v5 CAPTURE THE FLAG! Grab the Gold Flag at Memorial Glade & sprint back to Sather Gate!`, '🚩');
    return getMatchState();
  }

  function stopMatch(silent = false) {
    const wasActive = mode !== 'idle';
    mode = 'idle';
    roundId = null;
    timeLeft = 0;
    aiRunners = [];
    tiredSlow = false;
    lowEnergyWarning = false;
    if (initialGameState) {
      initialGameState.lowEnergyWarning = false;
      initialGameState.tiredSlow = false;
    }
    if (wasActive && !silent) {
      emitToast('Online Arena match ended. Back to cozy Berkeley exploration!', '🐻');
    }
  }

  function awardArenaRewards(gs, { bucks = 0, vibe = 0, xp = 0, trophyId = null, wonTag = false }) {
    if (!gs) return;
    if (bucks) {
      gs.bucks = Math.max(0, Math.round((Number(gs.bucks) || 0) + bucks));
      if (gs.todayStats) gs.todayStats.bucksEarned = (gs.todayStats.bucksEarned || 0) + bucks;
    }
    if (vibe) {
      gs.vibe = clamp((Number(gs.vibe) || 0) + vibe, 0, gs.maxVibe || 100);
    }
    if (wonTag) {
      gs.tagWins = (Number(gs.tagWins) || 0) + 1;
    }
    if (xp && gs.startup) {
      const st = gs.startup;
      st.level = Math.max(1, Number(st.level) || 1);
      st.xpToNext = Math.max(50, Number(st.xpToNext) || 100);
      st.xp = (Number(st.xp) || 0) + xp;
      while (st.level < 10 && st.xp >= st.xpToNext) {
        st.xp -= st.xpToNext;
        st.level += 1;
        st.skillPoints = (Number(st.skillPoints) || 0) + 1;
        st.xpToNext = Math.round(st.xpToNext * 1.25);
      }
    }
    if (trophyId && gs.startup) {
      if (!Array.isArray(gs.startup.trophies)) gs.startup.trophies = [];
      if (!gs.startup.trophies.includes(trophyId)) gs.startup.trophies.push(trophyId);
    }
  }

  function buildTagLeaderboard() {
    return Object.entries(tagScores)
      .map(([id, rec]) => ({
        id,
        name: rec.name,
        score: Math.round(rec.score || 0),
        tags: rec.tags || 0,
        isLocal: id === localId,
        isBot: Boolean(rec.isBot),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }

  function concludeTagMatch(gs, audio) {
    const leaderboard = buildTagLeaderboard();
    const rank = Math.max(1, leaderboard.findIndex((r) => r.isLocal) + 1);
    const won = rank === 1 || localTagsMade >= 3;
    const bucksEarned = rank === 1 ? 60 : rank <= 3 ? 40 : 25;
    const xpEarned = won ? 30 : 15;
    const vibeDelta = won ? 25 : 15;
    const trophyId = won ? 'tag_legend' : null;

    awardArenaRewards(gs, { bucks: bucksEarned, vibe: vibeDelta, xp: xpEarned, trophyId, wonTag: won });
    audio?.playQuestComplete?.();

    const summary = {
      mode: 'tag',
      won,
      rank,
      tagsMade: localTagsMade,
      tagStreak: localTagStreak,
      survivalSec: Math.round(localSurvivalSec),
      score: Math.round(tagScores[localId]?.score || 0),
      leaderboard,
      bucksEarned,
      xpEarned,
      vibeDelta,
      trophyId,
      rewardsApplied: true,
      headline: won
        ? `🏆 TAG CHAMPION (#${rank})! ${localTagsMade} Tags · +$${bucksEarned}`
        : `🏃 TAG COMPLETE (#${rank})! ${localTagsMade} Tags · +$${bucksEarned}`,
    };
    lastSummary = summary;
    stopMatch(true);
    emitToast(summary.headline, won ? '🏆' : '🏃');
    callbacks?.onMatchEnd?.(summary);
  }

  function concludeCtfMatch(gs, audio) {
    const won = blueScore >= goldScore;
    const bucksEarned = won ? 65 + localCaptures * 15 : 25 + localCaptures * 10;
    const xpEarned = won ? 35 : 18;
    const vibeDelta = won ? 30 : 15;
    const trophyId = won ? 'ctf_champ' : null;

    awardArenaRewards(gs, { bucks: bucksEarned, vibe: vibeDelta, xp: xpEarned, trophyId });
    audio?.playQuestComplete?.();

    const summary = {
      mode: 'ctf',
      won,
      blueScore,
      goldScore,
      localCaptures,
      bucksEarned,
      xpEarned,
      vibeDelta,
      trophyId,
      rewardsApplied: true,
      headline: won
        ? `🏆 BLUE TEAM WINS CTF (${blueScore}—${goldScore})! +$${bucksEarned} + CTF Champion Badge!`
        : `🚩 CTF FINAL: BLUE ${blueScore} — ${goldScore} GOLD (+$${bucksEarned} Hustle Bonus)`,
    };
    lastSummary = summary;
    stopMatch(true);
    emitToast(summary.headline, won ? '🏆' : '🚩');
    callbacks?.onMatchEnd?.(summary);
  }

  // --------------------------------------------------------------------------
  // Carrier & Tag Helpers
  // --------------------------------------------------------------------------

  function getEntityPos(id, player) {
    if (!id) return null;
    if (id === localId && player) return { x: player.x, y: player.y, name: getLocalName() };
    const peer = remotePeers.get(id);
    if (peer) return { x: peer.x, y: peer.y, name: peer.name };
    const bot = aiRunners.find((b) => b.id === id);
    if (bot) return { x: bot.x, y: bot.y, name: bot.name };
    return null;
  }

  function transferTag(newItId, newItName, taggerId, x, y, audio) {
    itId = newItId;
    itName = newItName;
    immunityTimer = TAG_IMMUNITY_SEC;
    roundSeq += 1;

    if (!tagScores[taggerId]) tagScores[taggerId] = { name: 'Runner', score: 0, tags: 0, isBot: true };
    tagScores[taggerId].tags = (tagScores[taggerId].tags || 0) + 1;

    if (taggerId === localId) {
      localTagsMade += 1;
      localTagStreak += 1;
      tagScores[localId].score += 100 + localTagStreak * 25;
      addWorldPopup(x, y - 22, `TAGGED ${newItName}! +${100 + localTagStreak * 25}`, CAL_GOLD);
      emitToast(`⚡ Tagged ${newItName}! Run away before immunity ends!`, '⚡');
      audio?.playTagBeep?.() || audio?.playPickup?.();
    } else if (newItId === localId) {
      localTagStreak = 0;
      tagScores[taggerId].score += 90;
      addWorldPopup(x, y - 22, `YOU ARE IT!!`, '#ff5252');
      emitToast(`🔥 ${tagScores[taggerId].name} tagged YOU! Chase the arrow!`, '🔥');
      audio?.playTagBeep?.() || audio?.playBlip?.(340);
    } else {
      tagScores[taggerId].score += 80;
      addWorldPopup(x, y - 22, `${newItName} IS IT!`, '#ffd166');
    }

    const payload = { type: 'tag_state', id: localId, roundId, seq: roundSeq, itId, itName, timeLeft, reason: 'tag' };
    broadcastMessage(payload);
    sendFirebasePut('tag', payload);
  }

  function broadcastCtfUpdate(reason = 'update') {
    roundSeq += 1;
    const payload = {
      type: 'ctf_state',
      id: localId,
      roundId,
      seq: roundSeq,
      blueScore,
      goldScore,
      blueFlag: { ...blueFlag },
      goldFlag: { ...goldFlag },
      timeLeft,
      reason,
    };
    broadcastMessage(payload);
    sendFirebasePut('ctf', payload);
  }

  // --------------------------------------------------------------------------
  // Frame Update Loop
  // --------------------------------------------------------------------------

  function update(dt, player, gs, audio) {
    const clampedDt = Math.min(Math.max(Number(dt) || 0, 0), 0.05);
    elapsed += clampedDt;
    const activeState = gs || initialGameState;
    const now = Date.now();

    if (player && Number.isFinite(player.x) && Number.isFinite(player.y)) {
      // Smoothly update popups
      for (let i = worldPopups.length - 1; i >= 0; i--) {
        worldPopups[i].life -= clampedDt;
        worldPopups[i].y -= 14 * clampedDt;
        if (worldPopups[i].life <= 0) worldPopups.splice(i, 1);
      }

      // 1. REAL ENERGY & FOOD/BOBA REFUEL LOOP (Active during Tag & CTF!)
      if (mode === 'tag' || mode === 'ctf') {
        const skills = activeState?.startup?.skills || activeState?.startup?.unlockedSkills || [];
        const drainScale = Array.isArray(skills) && skills.includes('caffeine_mastery') ? 0.7 : 1.0;

        if (player.moving && activeState && typeof activeState.energy === 'number') {
          const isFast = Boolean(player.sprinting || (player.mobility && player.mobility !== 'walk'));
          // Sprinting/fast drains ~4.5/sec, jogging drains ~1.8/sec!
          // (Account for player.js's own 2.2/s walk-sprint drain so combined drain hits ~4.5/s cleanly!)
          const arenaDrain = isFast ? (player.mobility === 'walk' && player.sprinting ? 2.3 : 4.5) : 1.8;
          activeState.energy = Math.max(0, activeState.energy - arenaDrain * drainScale * clampedDt);
        }

        const curEnergy = activeState && typeof activeState.energy === 'number' ? activeState.energy : 100;
        tiredSlow = curEnergy < LOW_ENERGY_THRESHOLD;
        lowEnergyWarning = tiredSlow;

        if (activeState) {
          activeState.tiredSlow = tiredSlow;
          activeState.lowEnergyWarning = lowEnergyWarning;
        }
        player.tiredSlow = tiredSlow;

        // If player is fatigued on a non-walk mobility toy, gently damp speed so food/boba refuel ALWAYS matters!
        if (tiredSlow && player.moving && player.mobility && player.mobility !== 'walk') {
          const ddx = player.x - lastPlayerX;
          const ddy = player.y - lastPlayerY;
          if (Math.hypot(ddx, ddy) > 0.2 && Math.hypot(ddx, ddy) < 28) {
            const dampedX = player.x - ddx * 0.28;
            const dampedY = player.y - ddy * 0.28;
            if (!isBlockedPx(dampedX, dampedY)) {
              player.x = dampedX;
              player.y = dampedY;
            }
          }
        }

        if (lowEnergyToastCooldown > 0) lowEnergyToastCooldown = Math.max(0, lowEnergyToastCooldown - clampedDt);

        if (tiredSlow && !prevWasTired && lowEnergyToastCooldown <= 0) {
          lowEnergyToastCooldown = 12;
          emitToast(`⚡ ${LOW_ENERGY_PROMPT}`, '🧋');
          addWorldPopup(player.x, player.y - 28, '⚡ LOW ENERGY! EAT FOOD!', '#ff6b6b');
          audio?.playYawn?.() || audio?.playBlip?.(220);
        } else if (!tiredSlow && prevWasTired) {
          emitToast('🧋 Refueled! Back to full Berkeley sprint speed!', '⚡');
          addWorldPopup(player.x, player.y - 28, '⚡ REFUELED! FULL SPEED!', '#7affb2');
          audio?.playPickup?.();
        }
        prevWasTired = tiredSlow;
      } else {
        tiredSlow = false;
        lowEnergyWarning = false;
        prevWasTired = false;
        if (activeState) {
          activeState.tiredSlow = false;
          activeState.lowEnergyWarning = false;
        }
        player.tiredSlow = false;
      }

      lastPlayerX = player.x;
      lastPlayerY = player.y;
    }

    // 2. Smoothly interpolate & prune online remote peers
    const lerpT = Math.min(1, clampedDt * 11);
    for (const [pid, peer] of remotePeers.entries()) {
      const limit = peer.transport === 'firebase' ? STALE_FB_MS : STALE_BC_MS;
      if (now - peer.lastSeen > limit) {
        removeRemotePeer(pid);
        continue;
      }
      peer.x += (peer.targetX - peer.x) * lerpT;
      peer.y += (peer.targetY - peer.y) * lerpT;
      peer.tx = Math.floor(peer.x / tileSize);
      peer.ty = Math.floor(peer.y / tileSize);
    }

    // 3. Throttled 10Hz BroadcastChannel + Firebase RTDB sync
    if (player && now - lastSyncAt >= SYNC_INTERVAL_MS) {
      lastSyncAt = now;
      const localCarrying =
        mode === 'ctf'
          ? goldFlag.carrierId === localId
            ? 'gold'
            : blueFlag.carrierId === localId
              ? 'blue'
              : null
          : null;
      const syncPayload = {
        type: 'state',
        id: localId,
        name: getLocalName(activeState),
        x: Math.round(player.x * 10) / 10,
        y: Math.round(player.y * 10) / 10,
        dir: player.dir || 'down',
        frame: player.frame || 0,
        mobility: player.mobility || 'walk',
        altitude: Math.round((player.altitude || 0) * 10) / 10,
        appearance: player.appearance || PLAYER_PRESETS[0].appearance,
        team: mode === 'ctf' ? 'blue' : null,
        isIt: mode === 'tag' && itId === localId,
        carryingFlag: localCarrying,
        mode,
        t: now,
      };
      broadcastMessage(syncPayload);
      if (firebaseUrl && !syncInFlight && typeof fetch === 'function') {
        syncInFlight = true;
        fetch(`${firebaseUrl}/rooms/${encodeURIComponent(roomCode)}/players/${encodeURIComponent(localId)}.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(syncPayload),
        })
          .catch(() => {})
          .finally(() => { syncInFlight = false; });
      }
    }

    if (firebaseUrl && !sseConnected && now - lastPollAt >= POLL_FALLBACK_MS) {
      lastPollAt = now;
      pollFirebaseFallback();
    }

    // 4. Active Match Simulation (Tag OR Capture the Flag)
    if (mode === 'tag' && player) {
      updateTagMode(clampedDt, player, activeState, audio);
    } else if (mode === 'ctf' && player) {
      updateCtfMode(clampedDt, player, activeState, audio);
    }
  }

  function updateTagMode(dt, player, gs, audio) {
    timeLeft = Math.max(0, timeLeft - dt);
    if (immunityTimer > 0) immunityTimer = Math.max(0, immunityTimer - dt);

    // Ensure local score record stays up to date
    if (!tagScores[localId]) tagScores[localId] = { name: getLocalName(gs), score: 0, tags: 0, isBot: false };
    tagScores[localId].name = getLocalName(gs);

    // Survival points for everyone NOT currently IT!
    if (itId !== localId) {
      localSurvivalSec += dt;
      tagScores[localId].score += 10 * dt;
    }
    for (const bot of aiRunners) {
      if (bot.id !== itId && tagScores[bot.id]) {
        tagScores[bot.id].score += 7.5 * dt;
      }
    }

    const itPos = getEntityPos(itId, player);

    // Build list of all taggable participants
    const allParticipants = [
      { id: localId, name: getLocalName(gs), x: player.x, y: player.y },
      ...aiRunners.map((b) => ({ id: b.id, name: b.name, x: b.x, y: b.y })),
      ...Array.from(remotePeers.values()).map((p) => ({ id: p.id, name: p.name, x: p.x, y: p.y })),
    ];

    // Update 6 AI Runners
    for (const bot of aiRunners) {
      if (bot.stunTimer > 0) {
        bot.stunTimer -= dt;
        bot.moving = false;
        continue;
      }

      if (itId === bot.id) {
        // AI is IT -> chase nearest runner!
        let nearest = null;
        let bestD = Infinity;
        for (const p of allParticipants) {
          if (p.id === bot.id) continue;
          const d = Math.hypot(p.x - bot.x, p.y - bot.y);
          if (d < bestD) {
            bestD = d;
            nearest = p;
          }
        }
        if (nearest) {
          moveAiEntity(bot, nearest.x, nearest.y, 76, dt);
        }
      } else {
        // AI is fleeing -> dodge IT if close, else sprint between campus landmarks!
        const distToIt = itPos ? Math.hypot(bot.x - itPos.x, bot.y - itPos.y) : 999;
        if (itPos && distToIt < 145) {
          const awayX = bot.x - itPos.x;
          const awayY = bot.y - itPos.y;
          const len = Math.max(1, Math.hypot(awayX, awayY));
          const fleeX = clamp(bot.x + (awayX / len) * 110, 32, worldW - 32);
          const fleeY = clamp(bot.y + (awayY / len) * 110, 32, worldH - 32);
          moveAiEntity(bot, fleeX, fleeY, 72, dt);
        } else {
          if (Math.hypot(bot.goalX - bot.x, bot.goalY - bot.y) < 18) {
            const wp = campusWaypoints[Math.floor(Math.random() * campusWaypoints.length)];
            bot.goalX = wp.x + (Math.random() - 0.5) * 80;
            bot.goalY = wp.y + (Math.random() - 0.5) * 80;
          }
          moveAiEntity(bot, bot.goalX, bot.goalY, 58, dt);
        }
      }
    }

    // Check Tag Transfers (when immunity has expired!)
    if (immunityTimer <= 0 && itPos) {
      for (const target of allParticipants) {
        if (target.id === itId) continue;
        const d = Math.hypot(target.x - itPos.x, target.y - itPos.y);
        if (d <= TAG_TOUCH_DIST) {
          const prevItId = itId;
          transferTag(target.id, target.name, prevItId, target.x, target.y, audio);
          const prevBot = aiRunners.find((b) => b.id === prevItId);
          if (prevBot) prevBot.stunTimer = 0.8;
          break;
        }
      }
    }

    if (timeLeft <= 0) {
      concludeTagMatch(gs, audio);
    }
  }

  function updateCtfMode(dt, player, gs, audio) {
    timeLeft = Math.max(0, timeLeft - dt);

    // 1. Update 9 AI players (4 Blue teammates + 5 Gold opponents)
    for (const bot of aiRunners) {
      if (bot.stunTimer > 0) {
        bot.stunTimer -= dt;
        bot.moving = false;
        continue;
      }

      const isBlue = bot.team === 'blue';
      const ownFlag = isBlue ? blueFlag : goldFlag;
      const enemyFlag = isBlue ? goldFlag : blueFlag;
      const ownBase = isBlue ? blueBase : goldBase;

      let tx = bot.homeX;
      let ty = bot.homeY;
      let spd = 62;

      if (enemyFlag.carrierId === bot.id) {
        // Carrying enemy flag -> sprint home to score!
        tx = ownBase.x;
        ty = ownBase.y;
        spd = 72;
      } else if (ownFlag.carrierId && bot.role === 'defender') {
        // Intercept enemy carrier!
        const cPos = getEntityPos(ownFlag.carrierId, player);
        if (cPos) {
          tx = cPos.x;
          ty = cPos.y;
          spd = 73;
        }
      } else if (bot.role === 'attacker' && !enemyFlag.carrierId) {
        // Rush enemy flag!
        tx = enemyFlag.x;
        ty = enemyFlag.y;
        spd = 69;
      } else if (bot.role === 'attacker' && enemyFlag.carrierId) {
        // Escort friendly flag carrier!
        const cPos = getEntityPos(enemyFlag.carrierId, player);
        if (cPos) {
          tx = cPos.x + bot.avoidSign * 26;
          ty = cPos.y + 12;
          spd = 66;
        }
      } else {
        // Patrol near own base!
        tx = ownBase.x + Math.cos(elapsed * 0.65 + bot.homeX) * 58;
        ty = ownBase.y + Math.sin(elapsed * 0.65 + bot.homeY) * 42;
        spd = 52;
      }

      moveAiEntity(bot, tx, ty, spd, dt);

      // Bot grabs enemy flag
      if (!enemyFlag.carrierId && Math.hypot(bot.x - enemyFlag.x, bot.y - enemyFlag.y) <= CTF_GRAB_DIST) {
        enemyFlag.carrierId = bot.id;
        enemyFlag.atBase = false;
        addWorldPopup(bot.x, bot.y - 24, isBlue ? 'BLUE GRABBED FLAG!' : 'GOLD STOLE FLAG!', isBlue ? '#6cb4ff' : CAL_GOLD);
        emitToast(
          isBlue ? `🔵 ${bot.name} grabbed the Gold Flag!` : `🟡 ${bot.name} stole the Blue Flag! Intercept them!`,
          isBlue ? '🔵' : '🟡'
        );
        broadcastCtfUpdate('grab');
      }

      // Bot scores carrying enemy flag to own base
      if (enemyFlag.carrierId === bot.id && Math.hypot(bot.x - ownBase.x, bot.y - ownBase.y) <= CTF_SCORE_DIST) {
        enemyFlag.carrierId = null;
        enemyFlag.atBase = true;
        enemyFlag.x = isBlue ? goldBase.x : blueBase.x;
        enemyFlag.y = isBlue ? goldBase.y : blueBase.y;
        if (isBlue) {
          blueScore += 1;
          addWorldPopup(ownBase.x, ownBase.y - 26, `🔵 BLUE SCORES! (${blueScore}-${goldScore})`, '#7ce0ff');
          emitToast(`🔵 BLUE TEAM SCORES! (${blueScore} — ${goldScore})`, '🔵');
          audio?.playPickup?.();
        } else {
          goldScore += 1;
          addWorldPopup(ownBase.x, ownBase.y - 26, `🟡 GOLD SCORES! (${blueScore}-${goldScore})`, CAL_GOLD);
          emitToast(`🟡 GOLD TEAM SCORES! (${blueScore} — ${goldScore})`, '🟡');
          audio?.playBlip?.(260);
        }
        broadcastCtfUpdate('score');
      }

      // Defender tags enemy flag carrier
      if (ownFlag.carrierId) {
        const cPos = getEntityPos(ownFlag.carrierId, player);
        if (cPos && Math.hypot(bot.x - cPos.x, bot.y - cPos.y) <= CTF_TAG_CARRIER_DIST) {
          const wasLocal = ownFlag.carrierId === localId;
          ownFlag.carrierId = null;
          ownFlag.atBase = true;
          ownFlag.x = ownBase.x;
          ownFlag.y = ownBase.y;
          bot.stunTimer = 1.4;
          if (wasLocal) {
            addWorldPopup(player.x, player.y - 24, 'TAGGED! FLAG RETURNED!', '#ff7676');
            emitToast(`💥 Tagged by ${bot.name}! Gold Flag returned to Memorial Glade.`, '💥');
            audio?.playBlip?.(230);
          } else {
            addWorldPopup(cPos.x, cPos.y - 24, 'FLAG RETURNED!', '#a8e6ff');
          }
          broadcastCtfUpdate('return');
        }
      }
    }

    // 2. Local Player interactions (Blue Team!)
    // Grab Gold Flag
    if (!goldFlag.carrierId && Math.hypot(player.x - goldFlag.x, player.y - goldFlag.y) <= CTF_GRAB_DIST + 4) {
      goldFlag.carrierId = localId;
      goldFlag.atBase = false;
      addWorldPopup(player.x, player.y - 26, '🚩 GOT GOLD FLAG! SPRINT TO SATHER GATE!', CAL_GOLD);
      emitToast('🚩 YOU GRABBED THE GOLD FLAG! Sprint back to Blue Base (Sather Gate)!', '🚩');
      audio?.playPickup?.();
      broadcastCtfUpdate('grab');
    }

    // Score Gold Flag at Blue Base (Sather Gate)
    if (goldFlag.carrierId === localId && Math.hypot(player.x - blueBase.x, player.y - blueBase.y) <= CTF_SCORE_DIST + 6) {
      goldFlag.carrierId = null;
      goldFlag.atBase = true;
      goldFlag.x = goldBase.x;
      goldFlag.y = goldBase.y;
      blueScore += 1;
      localCaptures += 1;
      addWorldPopup(blueBase.x, blueBase.y - 30, `🏆 CAPTURE!! BLUE ${blueScore}—${goldScore} GOLD`, CAL_GOLD);
      emitToast(`🏆 FLAG CAPTURE! BLUE ${blueScore} — ${goldScore} GOLD!`, '🏆');
      audio?.playOskiFanfare?.() || audio?.playPickup?.();
      broadcastCtfUpdate('score');
    }

    // Tag Gold enemy carrying Blue Flag
    if (blueFlag.carrierId && blueFlag.carrierId !== localId) {
      const cPos = getEntityPos(blueFlag.carrierId, player);
      if (cPos && Math.hypot(player.x - cPos.x, player.y - cPos.y) <= CTF_TAG_CARRIER_DIST + 6) {
        const carrierBot = aiRunners.find((b) => b.id === blueFlag.carrierId);
        if (carrierBot) carrierBot.stunTimer = 2.0;
        blueFlag.carrierId = null;
        blueFlag.atBase = true;
        blueFlag.x = blueBase.x;
        blueFlag.y = blueBase.y;
        addWorldPopup(cPos.x, cPos.y - 24, '🛡️ BLUE FLAG RETURNED!', '#7ce0ff');
        emitToast('🛡️ You tagged the carrier and returned the Blue Flag!', '🛡️');
        audio?.playTagBeep?.() || audio?.playPickup?.();
        broadcastCtfUpdate('return');
      }
    }

    // Keep carried flags pinned smoothly to their carriers
    for (const flag of [blueFlag, goldFlag]) {
      if (flag.carrierId) {
        const cPos = getEntityPos(flag.carrierId, player);
        if (cPos) {
          flag.x = cPos.x;
          flag.y = cPos.y;
        }
      }
    }

    // Win check: first to 3 captures OR timer runs out
    if (blueScore >= CTF_TARGET_CAPTURES || goldScore >= CTF_TARGET_CAPTURES || timeLeft <= 0) {
      concludeCtfMatch(gs, audio);
    }
  }

  // --------------------------------------------------------------------------
  // World-Space Renderables (sorted cleanly with buildings, trees & player!)
  // --------------------------------------------------------------------------

  function getRenderables() {
    const list = [];

    // 1. Online Remote Peers (always visible in shared room!)
    for (const peer of remotePeers.values()) {
      const p = peer;
      list.push({
        y: p.y,
        draw(ctx, time) {
          drawRemotePlayer(ctx, p.x, p.y, p.appearance, p.dir, p.frame, {
            name: p.name,
            team: mode === 'ctf' ? p.team : null,
            isIt: mode === 'tag' && itId === p.id,
            carryingFlag:
              mode === 'ctf'
                ? goldFlag.carrierId === p.id
                  ? 'gold'
                  : blueFlag.carrierId === p.id
                    ? 'blue'
                    : null
                : p.carryingFlag,
            mobility: p.mobility,
            altitude: p.altitude,
            time,
          });
        },
      });
    }

    // 2. Active Match AI Competitors
    for (const bot of aiRunners) {
      const b = bot;
      list.push({
        y: b.y,
        draw(ctx, time) {
          drawRemotePlayer(ctx, b.x, b.y, b.appearance, b.dir, b.frame, {
            name: b.name,
            team: mode === 'ctf' ? b.team : null,
            isIt: mode === 'tag' && itId === b.id,
            carryingFlag:
              mode === 'ctf'
                ? goldFlag.carrierId === b.id
                  ? 'gold'
                  : blueFlag.carrierId === b.id
                    ? 'blue'
                    : null
                : null,
            mobility: 'walk',
            altitude: 0,
            time,
          });
        },
      });
    }

    // 3. CTF Bases & Ground/Dropped Flags
    if (mode === 'ctf') {
      list.push({
        y: blueBase.y - 200,
        sortOffset: -200,
        draw(ctx, time) {
          drawBaseCircle(ctx, blueBase.x, blueBase.y, 'blue', time);
        },
      });
      list.push({
        y: goldBase.y - 200,
        sortOffset: -200,
        draw(ctx, time) {
          drawBaseCircle(ctx, goldBase.x, goldBase.y, 'gold', time);
        },
      });

      if (!blueFlag.carrierId) {
        list.push({
          y: blueFlag.y,
          draw(ctx, time) {
            drawWorldFlag(ctx, blueFlag.x, blueFlag.y, 'blue', time);
          },
        });
      }
      if (!goldFlag.carrierId) {
        list.push({
          y: goldFlag.y,
          draw(ctx, time) {
            drawWorldFlag(ctx, goldFlag.x, goldFlag.y, 'gold', time);
          },
        });
      }
    }

    // 4. Local Player Halo, Carried Flag, Low-Energy Alert & Compass Arrow
    if (mode === 'tag' || mode === 'ctf') {
      const px = lastPlayerX;
      const py = lastPlayerY;
      list.push({
        y: py + 4,
        draw(ctx, time) {
          // Tag glowing crimson/gold IT! halo or immunity shimmer
          if (mode === 'tag') {
            if (itId === localId) {
              const pulse = 1 + Math.sin(time * 9) * 0.16;
              ctx.save();
              ctx.strokeStyle = '#ff3b3b';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(Math.round(px), Math.round(py - 1), 11 * pulse, 5.2 * pulse, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.strokeStyle = CAL_GOLD;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.ellipse(Math.round(px), Math.round(py - 1), 14 * pulse, 6.6 * pulse, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();

              // Compass arrow pointing toward nearest runner!
              let nearest = null;
              let bestD = Infinity;
              for (const r of [...aiRunners, ...remotePeers.values()]) {
                const d = Math.hypot(r.x - px, r.y - py);
                if (d < bestD) {
                  bestD = d;
                  nearest = r;
                }
              }
              if (nearest) {
                drawCompassArrow(ctx, px, py, nearest.x, nearest.y, '#ff5252', 'CHASE');
              }
            } else {
              // Compass arrow pointing AWAY from IT!
              const itPos = getEntityPos(itId, null);
              if (itPos) {
                const awayX = px + (px - itPos.x);
                const awayY = py + (py - itPos.y);
                drawCompassArrow(ctx, px, py, awayX, awayY, '#52f295', 'RUN!');
              }
              if (immunityTimer > 0) {
                ctx.save();
                ctx.strokeStyle = 'rgba(100, 235, 255, 0.85)';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.ellipse(Math.round(px), Math.round(py - 1), 10, 4.6, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }
            }
          }

          // CTF local player Blue team ring, carried flag & compass arrow
          if (mode === 'ctf') {
            ctx.save();
            ctx.strokeStyle = 'rgba(46, 138, 230, 0.85)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(Math.round(px), Math.round(py - 1), 9.5, 4.4, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            if (goldFlag.carrierId === localId) {
              drawWorldFlag(ctx, px + 8, py - 4, 'gold', time);
              drawCompassArrow(ctx, px, py, blueBase.x, blueBase.y, '#5cb3ff', 'SCORE!');
            } else {
              drawCompassArrow(ctx, px, py, goldFlag.x, goldFlag.y, CAL_GOLD, 'FLAG');
            }
          }

          // Low energy overhead sweat warning pill
          if (tiredSlow) {
            const bob = Math.sin(time * 10) * 1.5;
            ctx.save();
            ctx.font = 'bold 5px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#3b1010';
            ctx.fillRect(Math.round(px - 22), Math.round(py - 46 + bob), 44, 8);
            ctx.fillStyle = '#ff6b6b';
            ctx.fillText('⚡ LOW EN!', Math.round(px), Math.round(py - 40 + bob));
            ctx.restore();
          }
        },
      });
    }

    // 5. Floating world popups
    for (const pop of worldPopups) {
      const p = pop;
      list.push({
        y: p.y + 500,
        sortOffset: 500,
        draw(ctx) {
          ctx.save();
          ctx.globalAlpha = clamp(p.life / 0.45, 0, 1);
          ctx.font = 'bold 5.5px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#24140c';
          ctx.fillText(p.text, Math.round(p.x) + 1, Math.round(p.y) + 1);
          ctx.fillStyle = p.color;
          ctx.fillText(p.text, Math.round(p.x), Math.round(p.y));
          ctx.restore();
        },
      });
    }

    return list;
  }

  // --------------------------------------------------------------------------
  // State & HUD Summary Getters
  // --------------------------------------------------------------------------

  function getPeers() {
    const out = [];
    for (const peer of remotePeers.values()) {
      out.push({
        id: peer.id,
        name: peer.name,
        x: peer.x,
        y: peer.y,
        tx: peer.tx,
        ty: peer.ty,
        dir: peer.dir,
        team: mode === 'ctf' ? peer.team : null,
        isIt: mode === 'tag' && itId === peer.id,
        carryingFlag: peer.carryingFlag,
        isBot: false,
        isOnline: true,
        transport: peer.transport,
      });
    }
    for (const bot of aiRunners) {
      out.push({
        id: bot.id,
        name: bot.name,
        x: bot.x,
        y: bot.y,
        tx: bot.tx,
        ty: bot.ty,
        dir: bot.dir,
        team: mode === 'ctf' ? bot.team : null,
        isIt: mode === 'tag' && itId === bot.id,
        carryingFlag:
          mode === 'ctf'
            ? goldFlag.carrierId === bot.id
              ? 'gold'
              : blueFlag.carrierId === bot.id
                ? 'blue'
                : null
            : null,
        isBot: true,
        isOnline: false,
        transport: 'ai',
      });
    }
    return out;
  }

  function getMatchState() {
    const active = mode !== 'idle';
    return {
      active,
      mode,
      roomCode,
      shareUrl: getShareUrl(),
      onlineCount: remotePeers.size,
      botCount: aiRunners.length,
      timeLeft: Math.max(0, +timeLeft.toFixed(1)),
      duration: matchDuration,
      // Tag
      itId,
      itName,
      isLocalIt: mode === 'tag' && itId === localId,
      tagsMade: localTagsMade,
      tagStreak: localTagStreak,
      survivalSec: Math.round(localSurvivalSec),
      score: Math.round(tagScores[localId]?.score || 0),
      leaderboard: mode === 'tag' ? buildTagLeaderboard() : [],
      // CTF
      localTeam: 'blue',
      blueScore,
      goldScore,
      targetCaptures: CTF_TARGET_CAPTURES,
      localCaptures,
      blueBase: { ...blueBase },
      goldBase: { ...goldBase },
      blueFlag: {
        ...blueFlag,
        tx: Math.floor(blueFlag.x / tileSize),
        ty: Math.floor(blueFlag.y / tileSize),
      },
      goldFlag: {
        ...goldFlag,
        tx: Math.floor(goldFlag.x / tileSize),
        ty: Math.floor(goldFlag.y / tileSize),
      },
      // Energy Refuel Loop
      tiredSlow,
      lowEnergyWarning,
      lowEnergyPrompt: lowEnergyWarning ? LOW_ENERGY_PROMPT : '',
      lastSummary,
    };
  }

  function getHudSummary() {
    const active = mode !== 'idle';
    let headline = `Room ${roomCode}`;
    let subline = `${remotePeers.size + 1} Online`;

    if (mode === 'tag') {
      const isIt = itId === localId;
      headline = isIt ? 'YOU ARE IT! Chase Runners!' : `DODGE ${itName} (IT!)`;
      subline = `Tags: ${localTagsMade} · Streak: ${localTagStreak}x · Score: ${Math.round(tagScores[localId]?.score || 0)}`;
    } else if (mode === 'ctf') {
      headline = `BLUE ${blueScore} — ${goldScore} GOLD (First to ${CTF_TARGET_CAPTURES})`;
      subline =
        goldFlag.carrierId === localId
          ? 'YOU HAVE THE GOLD FLAG! Run to Sather Gate!'
          : blueFlag.carrierId
            ? 'BLUE FLAG STOLEN! Intercept carrier!'
            : 'Grab Gold Flag at Memorial Glade!';
    }

    return {
      active,
      mode,
      roomCode,
      shareUrl: getShareUrl(),
      peerCount: remotePeers.size,
      totalPlayers: 1 + remotePeers.size + aiRunners.length,
      timeLeft: Math.ceil(timeLeft),
      timeFormatted: formatClock(timeLeft),
      headline,
      subline,
      isLocalIt: mode === 'tag' && itId === localId,
      itName,
      blueScore,
      goldScore,
      localHasFlag: mode === 'ctf' && goldFlag.carrierId === localId,
      tiredSlow,
      lowEnergyWarning,
      lowEnergyPrompt: lowEnergyWarning ? LOW_ENERGY_PROMPT : '',
      flags:
        mode === 'ctf'
          ? {
              blue: { x: blueFlag.x, y: blueFlag.y, tx: Math.floor(blueFlag.x / tileSize), ty: Math.floor(blueFlag.y / tileSize), atBase: blueFlag.atBase },
              gold: { x: goldFlag.x, y: goldFlag.y, tx: Math.floor(goldFlag.x / tileSize), ty: Math.floor(goldFlag.y / tileSize), atBase: goldFlag.atBase },
            }
          : null,
    };
  }

  return {
    joinRoom,
    leaveRoom,
    getRoomCode: () => roomCode,
    getShareUrl,
    getPeers,
    startTagMatch,
    startCtfMatch,
    stopMatch,
    getMatchState,
    update,
    getRenderables,
    getHudSummary,
  };
}
