// Dejvická Valley — Wildlife System: Borek (friendly boar, bible §4.5)
// Spawns at the sarka_edge zone edge (west beyond the campus). The boar herd
// roams the green valley; Borek is the mascot analog to the old Oski-the-Bear
// (which was removed in T3). Inert sky renderables — none today.

import { t } from '../i18n.js';
import { addVibe } from '../gameplay/state.js';
import { checkQuestProgress } from '../gameplay/quests.js';

const BOAR_HOME = { x: 38, y: 64 }; // sarka_edge zone edge (contract §2/§8), west of the campus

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

function bakeBoarSprite() {
  // ~22x12px friendly boar — brown body, cream snout, tusks, ears
  const w = 24;
  const h = 14;
  const { canvas, ctx } = createPixelCanvasSafe(w, h);
  if (!ctx) return null;
  // Shadow
  ctx.fillStyle = 'rgba(32, 22, 18, 0.28)';
  ctx.beginPath();
  ctx.ellipse(w / 2, h - 1.5, 8, 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body
  ctx.fillStyle = '#6e4220';
  ctx.beginPath();
  ctx.ellipse(w / 2 - 1, h - 6, 9, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head (right side)
  ctx.fillStyle = '#7a4a24';
  ctx.beginPath();
  ctx.ellipse(w - 7, h - 7, 4, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Snout
  ctx.fillStyle = '#e8c9a8';
  ctx.fillRect(w - 4, h - 7, 3, 2.5);
  ctx.fillStyle = '#3c2415';
  ctx.fillRect(w - 3, h - 6.5, 1, 1);
  // Ears
  ctx.fillStyle = '#5a3218';
  ctx.fillRect(w - 10, h - 12, 2, 4);
  ctx.fillRect(w - 13, h - 11, 2, 3);
  // Tusks
  ctx.fillStyle = '#f2f0eb';
  ctx.fillRect(w - 3.5, h - 4.5, 1.5, 3);
  // Legs
  ctx.fillStyle = '#4a2a14';
  ctx.fillRect(3, h - 3, 2, 2.5);
  ctx.fillRect(8, h - 3, 2, 2.5);
  ctx.fillRect(13, h - 3, 2, 2.5);
  ctx.fillRect(18, h - 3, 2, 2.5);
  // Eye
  ctx.fillStyle = '#1a120a';
  ctx.fillRect(w - 8, h - 9, 1.2, 1.2);
  return canvas;
}

export function createWildlifeSystem(worldMap) {
  const tileSize = worldMap?.tileSize || 16;
  const safeHome = worldMap?.findNearestWalkableTile
    ? worldMap.findNearestWalkableTile(BOAR_HOME.x, BOAR_HOME.y)
    : BOAR_HOME;

  const boar = {
    id: 'borek',
    x: (safeHome.x + 0.5) * tileSize,
    y: (safeHome.y + 0.5) * tileSize,
    tx: safeHome.x,
    ty: safeHome.y,
    dir: 'right',
    speechText: null,
    speechTimer: 0,
    wanderTimer: 0.5,
    wanderTarget: null,
  };

  let boarSprite = null;

  function getSprite() {
    if (boarSprite === null) boarSprite = bakeBoarSprite();
    return boarSprite;
  }

  function isSarkaEdgeTile(tx, ty) {
    const z = typeof worldMap?.getZoneAt === 'function' ? worldMap.getZoneAt(tx, ty) : null;
    return z?.id === 'sarka_edge';
  }

  function getBoarNear(px, py, maxDist = 36) {
    const d = Math.hypot(boar.x - px, boar.y - py);
    if (d > maxDist) return null;
    return { boar, dist: d };
  }

  function interactBoar(gameState, audio = null) {
    if (!gameState) return { ok: false, reason: 'No game state' };
    if (!Array.isArray(gameState.discoveredLandmarks)) gameState.discoveredLandmarks = [];
    gameState.boarHighFives = (gameState.boarHighFives || 0) + 1;
    if (gameState.todayStats) {
      gameState.todayStats.boarHighFives = (gameState.todayStats.boarHighFives || 0) + 1;
    }
    addVibe(gameState, 15);
    const questResult = typeof checkQuestProgress === 'function'
      ? checkQuestProgress(gameState, 'wildlife', { id: 'borek' })
      : null;
    if (audio?.playBlessingChime) audio.playBlessingChime();
    return {
      ok: true,
      boar: boar,
      questResult,
      vibeDelta: 15,
      toast: t('wildlife.boar.highfive'),
      discovered: false,
    };
  }

  function update(dt, map, player, gameState) {
    // Gentle wander within the sarka_edge edge (~±4 tiles of the home tile)
    boar.wanderTimer -= dt;
    if (!boar.wanderTarget && boar.wanderTimer <= 0) {
      boar.wanderTarget = {
        x: Math.max(2, BOAR_HOME.x - 2 + Math.floor(Math.random() * 5)),
        y: Math.max(50, BOAR_HOME.y - 3 + Math.floor(Math.random() * 7)),
      };
      if (!isSarkaEdgeTile(boar.wanderTarget.x, boar.wanderTarget.y)) {
        boar.wanderTarget = null;
        boar.wanderTimer = 1.5 + Math.random() * 2;
      } else {
        boar.wanderTimer = 4 + Math.random() * 5;
      }
    }

    if (boar.wanderTarget) {
      const targetX = (boar.wanderTarget.x + 0.5) * tileSize;
      const targetY = (boar.wanderTarget.y + 0.5) * tileSize;
      const dx = targetX - boar.x;
      const dy = targetY - boar.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 3) {
        boar.wanderTarget = null;
        boar.wanderTimer = 1 + Math.random() * 3;
      } else {
        const spd = 7;
        boar.x += (dx / dist) * spd * dt;
        boar.y += (dy / dist) * spd * dt;
        boar.tx = Math.floor(boar.x / tileSize);
        boar.ty = Math.floor(boar.y / tileSize);
        boar.dir = dx < -0.1 ? 'left' : dx > 0.1 ? 'right' : boar.dir;
      }
    }

    // Ambient chatter when the player is nearby (bible §4.5)
    if (player) {
      const d = Math.hypot(boar.x - player.x, boar.y - player.y);
      if (d < 150 && Math.random() < dt * 0.12) {
        const lines = ['wildlife.boar.chatter.0', 'wildlife.boar.chatter.1'];
        boar.speechText = t(lines[Math.floor(Math.random() * lines.length)]);
        boar.speechTimer = 3.2;
      }
    }
    if (boar.speechTimer > 0) {
      boar.speechTimer -= dt;
      if (boar.speechTimer <= 0) boar.speechText = null;
    }
  }

  function getRenderables() {
    const sprite = getSprite();
    return [{
      y: boar.y,
      draw(ctx) {
        if (!sprite) return;
        ctx.save();
        // Soft contact shadow
        ctx.fillStyle = 'rgba(32, 22, 18, 0.28)';
        ctx.beginPath();
        ctx.ellipse(Math.round(boar.x), Math.round(boar.y - 1), 8, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Sprite (flipped by dir)
        const sx = boar.dir === 'left' ? -1 : 1;
        ctx.translate(Math.round(boar.x), Math.round(boar.y - 6));
        ctx.scale(sx, 1);
        ctx.drawImage(sprite, -12, -7, 24, 14);
        ctx.restore();
        // Speech bubble
        if (boar.speechText && boar.speechTimer > 0) {
          ctx.save();
          ctx.font = 'bold 5px monospace';
          const text = boar.speechText;
          const w = Math.min(160, Math.max(46, ctx.measureText(text).width + 10));
          const bh = 12;
          const bx = Math.max(4, Math.min(boar.x - w / 2, 160 * tileSize - w - 4));
          const by = boar.y - 42;
          ctx.fillStyle = '#fff8e6';
          ctx.strokeStyle = '#4a2511';
          ctx.lineWidth = 1;
          ctx.fillRect(bx, by, w, bh);
          ctx.strokeRect(bx, by, w, bh);
          ctx.fillStyle = '#3b1e0e';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, bx + w / 2, by + bh / 2 + 0.5, w - 4);
          ctx.restore();
        }
      },
    }];
  }

  return {
    boar,
    update,
    getRenderables,
    getSkyRenderables: () => [],
    getBoarNear,
    getBoarDistance: (px, py) => Math.hypot(boar.x - px, boar.y - py),
    interactBoar,
    isSarkaEdgeTile,
  };
}
