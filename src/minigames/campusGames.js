import { t, formatKoruny } from '../i18n.js';

// Trophy display: prefer the keyed dictionary (trophy.<id>.name), fall back to raw.
function trophyLabel(r) {
  if (!r || !r.trophyId) return r?.trophyName || '';
  const key = `trophy.${r.trophyId}.name`;
  const keyed = t(key);
  return keyed !== key ? keyed : (r.trophyName || key);
}

// ============================================================================
// Dejvická Valley — 4 Playable Cozy Stardew Arcade Minigames
// 1. tennis      — Tenis na ÚTVS Kotlářce (First to 5 Points, Sweet-Spot Smash)
// 2. soccer      — Fotbal na ÚTVS Pod Juliskou (6 Rounds + Goalie Saves)
// 3. finals_week — "Zápočtový týden: The Great Seat Hunt!" (45s NTK Library Arena)
// 4. big_game    — "Big Game ČVUT vs Matfyz — Defend the Slide Rule!" (3 Drives)
//
// Renders crisp 480×300 pixel art onto any modal <canvas>, supports Keyboard +
// Mouse/Touch pointer input, plays cozy procedural SFX, and awards Koruny,
// GPA/Skill XP, Vibe, and Studio HQ Trophies!
// ============================================================================

const W = 480;
const H = 300;
const HUD_H = 26;

export const MINIGAME_META = {
  tennis: {
    id: 'tennis',
    title: 'Tennis at Kotlářka',
    subtitle: 'ÚTVS Kotlářka · First to 5 Points',
    controlsHint: 'A/D or Drag to Move · Space/Tap at Gold Ring for Power Smash!',
    trophyId: 'tennis_cup',
    trophyName: 'Kotlářka Cup',
  },
  soccer: {
    id: 'soccer',
    title: 'Soccer at Pod Juliskou',
    subtitle: 'ÚTVS Pod Juliskou · Score 4+ Goals in 6 Rounds',
    controlsHint: 'Space/Tap to Aim & Shoot (Hit Gold Zone!) · A/D or Tap to Save!',
    trophyId: 'golden_boot',
    trophyName: 'Pod Juliskou Golden Boot',
  },
  finals_week: {
    id: 'finals_week',
    title: 'Zápočtový týden: The Great Seat Hunt!',
    subtitle: 'NTK · Claim 6 Open Seats in 45s',
    controlsHint: 'WASD / Drag to Race for Open Seats · Grab Boba/Coffee · Dodge Squirrels & Zzz!',
    trophyId: 'finals_survivor',
    trophyName: 'Credit Week Survivor',
  },
  big_game: {
    id: 'big_game',
    title: 'Big Game ČVUT vs Matfyz!',
    subtitle: 'Stromovka Lawn · Defend the Slide Rule',
    controlsHint: 'WASD / Drag to Run · Space / Tap to Juke-Spin Past the Evading Defender!',
    trophyId: 'stanford_axe',
    trophyName: 'Logaritmické pravítko',
  },
};

const PAL = {
  calBlue: '#003262',
  calBlueMid: '#184e82',
  calBlueLight: '#3b7ea1',
  calGold: '#fdb515',
  calGoldBright: '#ffe17d',
  calGoldDark: '#b8760a',
  woodDark: '#4a2612',
  woodMid: '#7d4623',
  woodLight: '#b8743c',
  parchment: '#fff8e6',
  ink: '#2b1810',
  turfDark: '#2f7a3e',
  turfLight: '#3c944c',
  cardinal: '#9e1b22',
  cardinalDark: '#630e14',
  treeGreen: '#266b34',
  treeLight: '#499e52',
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function randRange(min, max) {
  return min + Math.random() * (max - min);
}

// ----------------------------------------------------------------------------
// Shared Pixel-Art Drawing & Juice Helpers
// ----------------------------------------------------------------------------

function drawPixelRect(ctx, x, y, w, h, fill, border = null) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (border) {
    ctx.fillStyle = border;
    ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
  }
  ctx.fillStyle = fill;
  ctx.fillRect(rx, ry, rw, rh);
}

function drawHudBar(ctx, leftText, centerText, rightText, accentColor = PAL.calGold) {
  ctx.fillStyle = PAL.woodDark;
  ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = PAL.calBlue;
  ctx.fillRect(2, 2, W - 4, HUD_H - 5);
  ctx.fillStyle = accentColor;
  ctx.fillRect(2, HUD_H - 3, W - 4, 2);

  ctx.save();
  ctx.font = 'bold 11px monospace';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PAL.parchment;
  ctx.textAlign = 'left';
  ctx.fillText(leftText, 10, HUD_H / 2 - 1);

  ctx.fillStyle = accentColor;
  ctx.textAlign = 'center';
  ctx.fillText(centerText, W / 2, HUD_H / 2 - 1);

  ctx.fillStyle = '#cde8ff';
  ctx.textAlign = 'right';
  ctx.fillText(rightText, W - 10, HUD_H / 2 - 1);
  ctx.restore();
}

function drawBottomHint(ctx, text) {
  ctx.save();
  ctx.fillStyle = 'rgba(24, 15, 10, 0.72)';
  ctx.fillRect(0, H - 18, W, 18);
  ctx.font = 'bold 9px monospace';
  ctx.fillStyle = '#ffe9b8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, H - 9);
  ctx.restore();
}

function drawPixelPerson(ctx, x, y, opts = {}) {
  const {
    shirt = PAL.calBlue,
    trim = PAL.calGold,
    shorts = '#26303d',
    skin = '#f1c7a6',
    hair = '#2c1e16',
    hat = null,
    step = 0,
    scale = 1,
    facing = 'up',
  } = opts;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(-7, 2, 14, 4);

  const legL = Math.sin(step * 10) * 2;
  const legR = -legL;

  // Outline & Legs
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(-5, -3 + legL, 4, 6);
  ctx.fillRect(1, -3 + legR, 4, 6);
  ctx.fillStyle = '#f5f2ea';
  ctx.fillRect(-4, 0 + legL, 3, 2);
  ctx.fillRect(2, 0 + legR, 3, 2);
  ctx.fillStyle = shorts;
  ctx.fillRect(-5, -7, 10, 5);

  // Jersey torso
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(-7, -17, 14, 11);
  ctx.fillStyle = shirt;
  ctx.fillRect(-6, -16, 12, 9);
  ctx.fillStyle = trim;
  ctx.fillRect(-6, -12, 12, 2);

  // Arms
  ctx.fillStyle = skin;
  ctx.fillRect(-9, -15, 2, 7);
  ctx.fillRect(7, -15, 2, 7);

  // Head
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(-6, -26, 12, 10);
  ctx.fillStyle = skin;
  ctx.fillRect(-5, -25, 10, 8);

  // Hair or helmet/visor
  ctx.fillStyle = hat || hair;
  ctx.fillRect(-6, -27, 12, 4);
  if (facing === 'down') {
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(-3, -22, 2, 2);
    ctx.fillRect(1, -22, 2, 2);
  }
  if (hat) {
    ctx.fillStyle = trim;
    ctx.fillRect(-6, -24, 12, 1);
  }

  ctx.restore();
}

function drawResultOverlay(ctx, result, elapsed) {
  ctx.save();
  ctx.fillStyle = 'rgba(18, 12, 10, 0.72)';
  ctx.fillRect(0, 0, W, H);

  const bx = 66;
  const by = 48;
  const bw = W - 132;
  const bh = H - 96;

  // Stardew wooden plaque
  drawPixelRect(ctx, bx - 4, by - 4, bw + 8, bh + 8, PAL.woodDark, PAL.ink);
  drawPixelRect(ctx, bx, by, bw, bh, PAL.woodMid);
  drawPixelRect(ctx, bx + 5, by + 5, bw - 10, bh - 10, PAL.parchment, PAL.woodLight);

  // Header ribbon
  const bannerColor = result.won ? PAL.calBlue : '#693424';
  drawPixelRect(ctx, bx + 20, by + 14, bw - 40, 28, bannerColor, PAL.calGold);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = result.won ? PAL.calGoldBright : '#ffd5b8';
  ctx.fillText(result.won ? t('minigame.results.victory') : t('minigame.results.goodMatch'), W / 2, by + 28);

  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = PAL.ink;
  ctx.fillText(result.headline || result.title, W / 2, by + 60);

  ctx.font = '11px monospace';
  ctx.fillStyle = '#4a2d1b';
  const lines = String(result.summary || '').split('\n');
  lines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, by + 84 + idx * 17);
  });

  // Rewards strip
  const r = result.rewards || {};
  const parts = [];
  if (r.bucks) parts.push(`+${formatKoruny(r.bucks)}`);
  if (r.vibe) parts.push(`+${r.vibe} Vibe`);
  if (r.gpa) parts.push(`+${r.gpa.toFixed(2)} GPA`);
  if (r.skillXp) parts.push(`+${r.skillXp} Skill XP`);

  drawPixelRect(ctx, bx + 18, by + bh - 68, bw - 36, 26, '#f6e7c5', PAL.woodLight);
  ctx.font = 'bold 11px monospace';
  ctx.fillStyle = PAL.calBlue;
  ctx.fillText(parts.join('  ·  ') || t('minigame.results.greatHustle'), W / 2, by + bh - 55);

  if (result.won && r.trophyName) {
    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = '#995c00';
    ctx.fillText(t('minigame.results.trophyUnlocked').replace('{name}', trophyLabel(r)), W / 2, by + bh - 31);
  }

  const pulse = Math.sin(elapsed * 6) > -0.2;
  if (pulse) {
    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = '#5e3c24';
    ctx.fillText(t('minigame.results.pressSpace'), W / 2, by + bh - 14);
  }
  ctx.restore();
}

function createFxSystem() {
  const particles = [];
  const popups = [];
  let shakeTime = 0;
  let shakeMag = 0;
  let hitStop = 0;

  return {
    spawnBurst(x, y, count = 12, colors = [PAL.calGold, PAL.calBlueLight, '#ffffff'], speed = 90) {
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + randRange(-0.3, 0.3);
        const spd = randRange(speed * 0.35, speed);
        particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 20,
          life: randRange(0.28, 0.65),
          maxLife: 0.65,
          size: randRange(2, 4),
          color: colors[i % colors.length],
          gravity: 130,
        });
      }
    },
    spawnConfetti(count = 45) {
      const colors = [PAL.calGold, PAL.calBlue, '#ffffff', '#68c3ff', '#ffe27a'];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: randRange(30, W - 30),
          y: randRange(24, 90),
          vx: randRange(-65, 65),
          vy: randRange(-80, -15),
          life: randRange(1.1, 2.2),
          maxLife: 2.2,
          size: randRange(3, 5),
          color: colors[i % colors.length],
          gravity: 110,
        });
      }
    },
    popup(x, y, text, color = PAL.calGoldBright) {
      popups.push({ x, y, text, color, life: 1.05, maxLife: 1.05 });
    },
    shake(mag = 3, dur = 0.14) {
      shakeMag = Math.max(shakeMag, mag);
      shakeTime = Math.max(shakeTime, dur);
    },
    freeze(dur = 0.045) {
      hitStop = Math.max(hitStop, dur);
    },
    consumeHitStop(dt) {
      if (hitStop > 0) {
        hitStop = Math.max(0, hitStop - dt);
        return true;
      }
      return false;
    },
    update(dt) {
      if (shakeTime > 0) {
        shakeTime = Math.max(0, shakeTime - dt);
        if (shakeTime === 0) shakeMag = 0;
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.life -= dt;
        pop.y -= 26 * dt;
        if (pop.life <= 0) popups.splice(i, 1);
      }
    },
    getShakeOffset() {
      if (shakeTime <= 0) return { ox: 0, oy: 0 };
      return {
        ox: Math.round((Math.random() - 0.5) * 2 * shakeMag),
        oy: Math.round((Math.random() - 0.5) * 2 * shakeMag),
      };
    },
    draw(ctx) {
      for (const p of particles) {
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.size), Math.round(p.size));
      }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const pop of popups) {
        ctx.globalAlpha = clamp(pop.life / 0.4, 0, 1);
        ctx.fillStyle = PAL.ink;
        ctx.fillText(pop.text, Math.round(pop.x) + 1, Math.round(pop.y) + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, Math.round(pop.x), Math.round(pop.y));
      }
      ctx.restore();
    },
  };
}

function applyMinigameRewards(gameState, result) {
  if (!result) return;
  const r = result.rewards || {};
  // Guarantee exact CONTRACT Section 7.6 top-level result fields
  result.bucksEarned = Number(r.bucks) || 0;
  result.xpEarned = Number(r.skillXp) || 0;
  result.gpaDelta = Number(r.gpa) || 0;
  result.vibeDelta = Number(r.vibe) || 0;
  result.trophyId = result.won && r.trophyId ? r.trophyId : null;
  result.trophyName = result.won && r.trophyId ? trophyLabel(r) : null;

  if (!gameState || result.rewardsApplied) return;

  if (result.bucksEarned) {
    gameState.bucks = Math.max(0, Math.round((Number(gameState.bucks) || 0) + result.bucksEarned));
    if (gameState.todayStats) {
      gameState.todayStats.bucksEarned = (gameState.todayStats.bucksEarned || 0) + result.bucksEarned;
    }
  }
  if (result.vibeDelta) {
    gameState.vibe = clamp((Number(gameState.vibe) || 0) + result.vibeDelta, 0, gameState.maxVibe || 100);
  }
  if (result.gpaDelta) {
    const prev = Number(gameState.gpa) || 3.2;
    gameState.gpa = clamp(+(prev + result.gpaDelta).toFixed(2), 0, 4.0);
    if (gameState.todayStats) {
      gameState.todayStats.gpaDelta = +((gameState.todayStats.gpaDelta || 0) + result.gpaDelta).toFixed(2);
    }
  }
  if (result.xpEarned && gameState.startup) {
    // Align with CONTRACT Section 7.4 fields: level, xp, xpToNext, skillPoints, trophies
    const st = gameState.startup;
    st.level = Math.max(1, Number(st.level) || 1);
    st.xpToNext = Math.max(50, Number(st.xpToNext) || 100);
    st.xp = (Number(st.xp) || 0) + result.xpEarned;
    while (st.level < 10 && st.xp >= st.xpToNext) {
      st.xp -= st.xpToNext;
      st.level += 1;
      st.skillPoints = (Number(st.skillPoints) || 0) + 1;
      st.xpToNext = Math.round(st.xpToNext * 1.25);
    }
  }
  if (result.won && result.trophyId && gameState.startup) {
    if (!Array.isArray(gameState.startup.trophies)) {
      gameState.startup.trophies = [];
    }
    if (!gameState.startup.trophies.includes(result.trophyId)) {
      gameState.startup.trophies.push(result.trophyId);
    }
  }
  result.rewardsApplied = true;
}

// ============================================================================
// MINIGAME 1: TENIS NA ÚTVS KOTLÁŘCE
// ============================================================================

function createTennisGame(audio, fx) {
  const COURT = { left: 108, right: 372, top: 52, bottom: 266, netY: 158 };
  const WIN_SCORE = 5;

  const state = {
    playerScore: 0,
    rivalScore: 0,
    rally: 0,
    bestRally: 0,
    smashes: 0,
    phase: 'serve', // 'serve' | 'rally' | 'pointPause' | 'done'
    phaseTimer: 0.9,
    server: 'player',
    player: { x: W / 2, y: 248, swingTimer: 0, swingSide: 1, sweetGlow: 0, step: 0 },
    rival: { x: W / 2, y: 74, swingTimer: 0, step: 0, diveTimer: 0 },
    ball: {
      x: W / 2,
      y: 230,
      z: 10,
      vx: 0,
      vy: 0,
      vz: 0,
      power: false,
      lastHitBy: 'player',
      trail: [],
    },
    result: null,
    elapsed: 0,
  };

  function playHit(isSmash) {
    if (audio?.playTennisHit) audio.playTennisHit(isSmash);
    else if (audio?.playBlip) audio.playBlip(isSmash ? 780 : 520);
  }

  function resetPoint(server = 'player') {
    state.phase = 'serve';
    state.phaseTimer = 0.85;
    state.server = server;
    state.rally = 0;
    state.ball.trail = [];
    state.ball.power = false;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.vz = 0;
    state.ball.z = 12;
    state.ball.x = server === 'player' ? state.player.x : state.rival.x;
    state.ball.y = server === 'player' ? state.player.y - 16 : state.rival.y + 16;
  }

  function launchServe() {
    state.phase = 'rally';
    if (state.server === 'player') {
      state.ball.x = state.player.x;
      state.ball.y = state.player.y - 14;
      state.ball.vx = randRange(-48, 48);
      state.ball.vy = -175;
      state.ball.vz = 95;
      state.ball.lastHitBy = 'player';
      state.player.swingTimer = 0.24;
      playHit(false);
    } else {
      state.ball.x = state.rival.x;
      state.ball.y = state.rival.y + 14;
      state.ball.vx = randRange(-55, 55);
      state.ball.vy = 152;
      state.ball.vz = 92;
      state.ball.lastHitBy = 'rival';
      state.rival.swingTimer = 0.24;
      playHit(false);
    }
  }

  function awardPoint(winner, reasonText) {
    if (winner === 'player') {
      state.playerScore++;
      fx.popup(W / 2, 130, reasonText || t('minigame.tennis.popupPointPlayer'), PAL.calGoldBright);
      fx.spawnBurst(state.ball.x, state.ball.y, 14, [PAL.calGold, '#ffffff', PAL.calBlueLight], 100);
      audio?.playPickup?.();
    } else {
      state.rivalScore++;
      fx.popup(W / 2, 130, reasonText || t('minigame.tennis.popupPointRival'), '#ff9494');
      audio?.playBlip?.(240);
    }

    if (state.playerScore >= WIN_SCORE || state.rivalScore >= WIN_SCORE) {
      const won = state.playerScore >= WIN_SCORE;
      state.phase = 'done';
      state.result = {
        gameType: 'tennis',
        won,
        score: state.playerScore,
        rivalScore: state.rivalScore,
        title: MINIGAME_META.tennis.title,
        headline: t('minigame.tennis.headline').replace('{p}', state.playerScore).replace('{r}', state.rivalScore),
        summary: (won ? t('minigame.tennis.summaryWon') : t('minigame.tennis.summaryLost'))
          .replace('{smashes}', state.smashes)
          .replace('{bestRally}', state.bestRally),
        rewards: won
          ? {
              bucks: 45,
              vibe: 30,
              skillXp: 25,
              trophyId: 'tennis_cup',
              trophyName: trophyLabel({ trophyId: 'tennis_cup' }),
            }
          : { bucks: 12, vibe: 10, skillXp: 10 },
      };
      if (won) {
        fx.spawnConfetti(55);
        audio?.playQuestComplete?.();
      }
      return;
    }

    state.phase = 'pointPause';
    state.phaseTimer = 1.0;
    state.server = winner === 'player' ? 'rival' : 'player';
  }

  function attemptPlayerSwing(input) {
    if (state.phase === 'serve' && state.server === 'player') {
      launchServe();
      return;
    }
    if (state.phase !== 'rally' || state.player.swingTimer > 0.08) return;

    state.player.swingTimer = 0.26;
    state.player.swingSide = state.ball.x >= state.player.x ? 1 : -1;

    const dx = state.ball.x - state.player.x;
    const dy = state.ball.y - state.player.y;
    const dist = Math.hypot(dx, dy);

    if (state.ball.vy > 0 && dist <= 46 && dy > -44 && dy < 24) {
      // Sweet spot right around dy in [-24, -4] and |dx| < 26
      const sweetQuality = 1 - clamp(Math.abs(dy + 13) / 19, 0, 1);
      const isSmash = sweetQuality > 0.52 && Math.abs(dx) < 30;
      const aimDir =
        (input.right ? 1 : input.left ? -1 : 0) * 0.65 +
        clamp(dx / 32, -1, 1) * 0.55;

      state.ball.lastHitBy = 'player';
      state.ball.power = isSmash;
      const baseSpeed = isSmash ? 248 : 178;
      state.ball.vy = -baseSpeed;
      state.ball.vx = clamp(aimDir * (isSmash ? 155 : 112), -158, 158);
      state.ball.vz = isSmash ? 75 : 105;
      state.rally++;
      state.bestRally = Math.max(state.bestRally, state.rally);

      if (isSmash) {
        state.smashes++;
        fx.freeze(0.045);
        fx.shake(3.5, 0.14);
        fx.spawnBurst(state.ball.x, state.ball.y, 16, [PAL.calGoldBright, PAL.calGold, '#ffffff'], 135);
        fx.popup(state.player.x, state.player.y - 34, t('mg.tennis.smash'), PAL.calGoldBright);
      } else {
        fx.spawnBurst(state.ball.x, state.ball.y, 6, ['#e8ff7a', '#ffffff'], 65);
      }
      playHit(isSmash);
    } else {
      // Whiff swing feedback
      audio?.playBlip?.(310);
    }
  }

  return {
    onAction(input) {
      attemptPlayerSwing(input);
    },
    update(dt, input) {
      state.elapsed += dt;
      if (state.phase === 'done') return state.result;

      // Player horizontal movement (keyboard OR pointer drag)
      let moveX = 0;
      if (input.left) moveX -= 1;
      if (input.right) moveX += 1;
      if (input.pointerActive) {
        const targetX = clamp(input.pointerX * W, COURT.left + 12, COURT.right - 12);
        const diff = targetX - state.player.x;
        if (Math.abs(diff) > 3) moveX = clamp(diff / 28, -1.2, 1.2);
      }
      state.player.x = clamp(state.player.x + moveX * 195 * dt, COURT.left + 12, COURT.right - 12);
      if (Math.abs(moveX) > 0.08) state.player.step += dt;
      if (state.player.swingTimer > 0) state.player.swingTimer = Math.max(0, state.player.swingTimer - dt);
      if (state.rival.swingTimer > 0) state.rival.swingTimer = Math.max(0, state.rival.swingTimer - dt);
      if (state.rival.diveTimer > 0) state.rival.diveTimer = Math.max(0, state.rival.diveTimer - dt);

      // Sweet-spot proximity glow indicator
      const dyP = state.ball.y - state.player.y;
      if (state.phase === 'rally' && state.ball.vy > 0 && dyP > -58 && dyP < 14) {
        state.player.sweetGlow = 1 - clamp(Math.abs(dyP + 13) / 34, 0, 1);
      } else {
        state.player.sweetGlow = Math.max(0, state.player.sweetGlow - dt * 4);
      }

      if (state.phase === 'pointPause') {
        state.phaseTimer -= dt;
        if (state.phaseTimer <= 0) resetPoint(state.server);
        return null;
      }

      if (state.phase === 'serve') {
        state.ball.x = state.server === 'player' ? state.player.x : state.rival.x;
        state.phaseTimer -= dt;
        if (state.phaseTimer <= 0) launchServe();
        return null;
      }

      // Rally ball physics
      const b = state.ball;
      b.trail.push({ x: b.x, y: b.y, z: b.z, power: b.power });
      if (b.trail.length > 9) b.trail.shift();

      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vz -= 290 * dt;
      b.z += b.vz * dt;
      if (b.z <= 0) {
        b.z = 0;
        b.vz = Math.abs(b.vz) * 0.62;
      }

      // Side-fence gentle cushion if within court bounce bounds
      if (b.x < COURT.left + 5) {
        b.x = COURT.left + 5;
        b.vx = Math.abs(b.vx) * 0.85;
      } else if (b.x > COURT.right - 5) {
        b.x = COURT.right - 5;
        b.vx = -Math.abs(b.vx) * 0.85;
      }

      // Rival AI (Matfyz Challenger — readable, competitive, beatable with smashes!)
      const rivalTargetX =
        b.vy < 0
          ? clamp(b.x + Math.sin(state.elapsed * 2.1) * 8, COURT.left + 16, COURT.right - 16)
          : W / 2 + Math.sin(state.elapsed * 1.4) * 28;
      const rivalMaxSpeed = b.power ? 118 : 146;
      const rDiff = rivalTargetX - state.rival.x;
      if (Math.abs(rDiff) > 3) {
        state.rival.x += Math.sign(rDiff) * Math.min(Math.abs(rDiff), rivalMaxSpeed * dt);
        state.rival.step += dt;
      }

      // Rival returns ball
      if (b.vy < 0 && b.y <= state.rival.y + 18 && b.y >= state.rival.y - 16) {
        const reach = b.power ? 24 : 34;
        if (Math.abs(b.x - state.rival.x) <= reach) {
          b.lastHitBy = 'rival';
          b.power = false;
          const targetPlayerOffset = randRange(-72, 72);
          const aimX = clamp(W / 2 + targetPlayerOffset, COURT.left + 22, COURT.right - 22);
          const flightT = 1.08;
          b.vx = clamp((aimX - b.x) / flightT, -135, 135);
          b.vy = clamp(154 + state.rally * 5, 154, 198);
          b.vz = 96;
          state.rival.swingTimer = 0.24;
          state.rally++;
          state.bestRally = Math.max(state.bestRally, state.rally);
          playHit(false);
          fx.spawnBurst(b.x, b.y, 6, ['#ffffff', '#e8ff7a'], 60);
        } else if (Math.abs(b.x - state.rival.x) <= reach + 22) {
          state.rival.diveTimer = 0.35;
        }
      }

      // Scoring out-of-bounds checks
      if (b.y < COURT.top - 10) {
        awardPoint('player', b.power ? t('minigame.tennis.popupSmash') : t('minigame.tennis.popupAce'));
      } else if (b.y > COURT.bottom + 14) {
        awardPoint('rival', t('minigame.tennis.popupOutOfReach'));
      }

      return state.result;
    },
    draw(ctx) {
      // Sunlit green Kotlářka outer surround
      ctx.fillStyle = '#2d6b45';
      ctx.fillRect(0, HUD_H, W, H - HUD_H);

      // Decorative canopy blobs & Kotlářka bleachers along sides
      for (let i = 0; i < 6; i++) {
        const ty = 48 + i * 40;
        ctx.fillStyle = '#1f5233';
        ctx.fillRect(10, ty, 30, 26);
        ctx.fillStyle = '#3b8252';
        ctx.fillRect(14, ty + 2, 22, 18);
        ctx.fillStyle = '#1f5233';
        ctx.fillRect(W - 40, ty, 30, 26);
        ctx.fillStyle = '#3b8252';
        ctx.fillRect(W - 36, ty + 2, 22, 18);
      }

      // Back ČVUT Windscreen Banner
      drawPixelRect(ctx, COURT.left - 18, 30, COURT.right - COURT.left + 36, 18, PAL.calBlue, PAL.calGold);
      ctx.save();
      ctx.font = 'bold 9px monospace';
      ctx.fillStyle = PAL.calGoldBright;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t('mg.tennis.sign'), W / 2, 39);
      ctx.restore();

      // Inner Hardcourt (Iconic ČVUT Blue!)
      drawPixelRect(
        ctx,
        COURT.left,
        COURT.top,
        COURT.right - COURT.left,
        COURT.bottom - COURT.top,
        '#225c91',
        '#ffffff'
      );

      // Crisp white court lines (singles alleys, service boxes, center T)
      ctx.fillStyle = '#f2f7ff';
      ctx.fillRect(COURT.left + 22, COURT.top, 2, COURT.bottom - COURT.top);
      ctx.fillRect(COURT.right - 24, COURT.top, 2, COURT.bottom - COURT.top);
      // Service lines
      ctx.fillRect(COURT.left + 22, 108, COURT.right - COURT.left - 44, 2);
      ctx.fillRect(COURT.left + 22, 208, COURT.right - COURT.left - 44, 2);
      // Center service line
      ctx.fillRect(W / 2 - 1, 108, 2, 100);
      // Center baseline hash marks
      ctx.fillRect(W / 2 - 1, COURT.top, 2, 6);
      ctx.fillRect(W / 2 - 1, COURT.bottom - 6, 2, 6);

      // Tennis Net & posts
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(COURT.left - 6, COURT.netY + 3, COURT.right - COURT.left + 12, 4);
      ctx.fillStyle = '#d7e2ec';
      for (let nx = COURT.left - 4; nx <= COURT.right + 4; nx += 6) {
        ctx.fillRect(nx, COURT.netY - 4, 1, 7);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(COURT.left - 6, COURT.netY - 5, COURT.right - COURT.left + 12, 3);
      ctx.fillStyle = PAL.calGold;
      ctx.fillRect(COURT.left - 8, COURT.netY - 7, 4, 10);
      ctx.fillRect(COURT.right + 4, COURT.netY - 7, 4, 10);

      // Sweet-spot timing ring under player when ball approaches
      if (state.player.sweetGlow > 0.05) {
        const g = state.player.sweetGlow;
        const isGold = g > 0.55;
        ctx.save();
        ctx.strokeStyle = isGold ? PAL.calGoldBright : '#79d8ff';
        ctx.lineWidth = isGold ? 3 : 2;
        ctx.globalAlpha = 0.4 + g * 0.6;
        ctx.beginPath();
        ctx.arc(state.player.x, state.player.y - 10, 26 - g * 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Rival (Matfyz Challenger)
      const rDive = state.rival.diveTimer > 0 ? 5 : 0;
      drawPixelPerson(ctx, state.rival.x, state.rival.y + rDive, {
        shirt: '#f4f4f0',
        trim: '#162944',
        shorts: '#9b896e',
        hair: '#b68a4c',
        hat: '#ffffff',
        step: state.rival.step,
        facing: 'down',
      });
      // Rival racket
      ctx.fillStyle = state.rival.swingTimer > 0 ? PAL.calGoldBright : '#e2e8f0';
      ctx.fillRect(
        Math.round(state.rival.x + (state.rival.swingTimer > 0 ? 11 : 8)),
        Math.round(state.rival.y - 16),
        4,
        10
      );

      // Ball trail + shadow + yellow tennis ball
      const b = state.ball;
      for (let i = 0; i < b.trail.length; i++) {
        const t = b.trail[i];
        ctx.globalAlpha = ((i + 1) / b.trail.length) * (t.power ? 0.65 : 0.3);
        ctx.fillStyle = t.power ? PAL.calGoldBright : '#e4ff6b';
        ctx.fillRect(Math.round(t.x - 2), Math.round(t.y - t.z * 0.35 - 2), 4, 4);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(Math.round(b.x - 3), Math.round(b.y + 1), 6, 3);
      const bz = Math.round(b.y - b.z * 0.38);
      drawPixelRect(ctx, b.x - 3, bz - 3, 6, 6, b.power ? '#fff176' : '#d9ff3b', PAL.ink);

      // Player (ČVUT Tennis Athlete)
      drawPixelPerson(ctx, state.player.x, state.player.y, {
        shirt: PAL.calBlue,
        trim: PAL.calGold,
        shorts: '#1e2c3e',
        hat: PAL.calBlue,
        step: state.player.step,
        facing: 'up',
      });
      // Animated player racket
      const swingReach = state.player.swingTimer > 0 ? 14 : 9;
      const rx = state.player.x + state.player.swingSide * swingReach;
      const ry = state.player.y - (state.player.swingTimer > 0 ? 22 : 14);
      drawPixelRect(ctx, rx - 3, ry - 4, 6, 8, state.player.swingTimer > 0 ? PAL.calGoldBright : '#ffffff', PAL.ink);

      // Sweet-spot Power Smash Meter (bottom-left compact gauge)
      drawPixelRect(ctx, 12, 232, 82, 34, 'rgba(18, 30, 48, 0.85)', PAL.calGold);
      ctx.save();
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = PAL.calGoldBright;
      ctx.textAlign = 'center';
      ctx.fillText(t('mg.tennis.timing'), 53, 243);
      ctx.fillStyle = '#1b2b3d';
      ctx.fillRect(18, 250, 70, 9);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(18, 250, Math.round(70 * state.player.sweetGlow), 9);
      if (state.player.sweetGlow > 0.55) {
        ctx.fillStyle = PAL.calGoldBright;
        ctx.fillRect(18, 250, Math.round(70 * state.player.sweetGlow), 9);
      }
      ctx.restore();

      drawHudBar(
        ctx,
        t('mg.tennis.score').replace('{p}', state.playerScore).replace('{n}', WIN_SCORE),
        t('mg.tennis.rally').replace('{r}', state.rally),
        `MATFYZ: ${state.rivalScore}/${WIN_SCORE}`
      );
      drawBottomHint(
        ctx,
        state.phase === 'serve'
          ? t('mg.tennis.serve')
          : t('mg.tennis.hint')
      );
    },
    getState: () => state,
  };
}

// ============================================================================
// MINIGAME 2: FOTBAL NA ÚTVS POD JULISKOU
// ============================================================================

function createSoccerGame(audio, fx) {
  const GOAL = { left: 112, right: 368, top: 44, bottom: 130 };
  const TOTAL_ROUNDS = 6;
  const WIN_GOALS = 4;

  const state = {
    round: 1,
    goals: 0,
    saves: 0,
    topBins: 0,
    phase: 'aim', // 'aim' | 'power' | 'shotFly' | 'defendPrep' | 'defendFly' | 'roundPause' | 'done'
    phaseTimer: 0,
    reticleX: W / 2,
    reticleY: 74,
    reticleSweepT: 0,
    powerVal: 0,
    powerDir: 1,
    goalie: { x: W / 2, targetX: W / 2, diveDir: 0, diving: false },
    ball: { x: W / 2, y: 244, startX: W / 2, startY: 244, targetX: W / 2, targetY: 74, t: 0, curve: 0, scale: 1 },
    netRipple: 0,
    // Rival counter-kick state
    playerKeeperX: W / 2,
    rivalAimLane: 0, // -1 left, 0 center, 1 right
    didDefendThisRound: false,
    result: null,
    elapsed: 0,
  };

  function playKick() {
    if (audio?.playSoccerKick) audio.playSoccerKick();
    else if (audio?.playBlip) audio.playBlip(260);
  }

  function playWhistle() {
    if (audio?.playWhistle) audio.playWhistle();
    else if (audio?.playBlip) audio.playBlip(880);
  }

  function startAimPhase() {
    state.phase = 'aim';
    state.powerVal = 0;
    state.powerDir = 1;
    state.ball = { x: W / 2, y: 244, startX: W / 2, startY: 244, targetX: W / 2, targetY: 74, t: 0, curve: 0, scale: 1 };
    state.goalie = { x: W / 2, targetX: W / 2, diveDir: 0, diving: false };
    state.didDefendThisRound = false;
  }

  function firePlayerShot(power) {
    state.phase = 'shotFly';
    state.ball.startX = W / 2;
    state.ball.startY = 244;
    state.ball.targetX = state.reticleX;
    state.ball.targetY = state.reticleY;
    state.ball.t = 0;
    // Sweet spot [0.58..0.86] gives wicked curve and beats goalie!
    const isSweet = power >= 0.56 && power <= 0.88;
    const isOverPower = power > 0.93;
    state.ball.isSweet = isSweet;
    state.ball.isOverPower = isOverPower;
    state.ball.curve = (state.reticleX < W / 2 ? -1 : 1) * (isSweet ? 28 : 10);
    if (isOverPower) {
      state.ball.targetY = GOAL.top - 12; // skims over crossbar!
    }

    // Rival keeper dives toward a smart guess (leaves sweet-spot corners genuinely beatable!)
    const guessAccuracy = isSweet ? 0.35 : 0.65;
    const guessX =
      Math.random() < guessAccuracy
        ? state.reticleX + randRange(-26, 26)
        : W / 2 + (state.reticleX < W / 2 ? 1 : -1) * randRange(48, 95);
    state.goalie.targetX = clamp(guessX, GOAL.left + 26, GOAL.right - 26);
    state.goalie.diving = true;
    state.goalie.diveDir = Math.sign(state.goalie.targetX - state.goalie.x);
    playKick();
  }

  function startDefendPhase() {
    state.phase = 'defendPrep';
    state.phaseTimer = 0.85;
    state.playerKeeperX = W / 2;
    const lanes = [-1, 0, 1];
    state.rivalAimLane = lanes[Math.floor(Math.random() * lanes.length)];
    state.ball = {
      x: W / 2,
      y: 252,
      startX: W / 2,
      startY: 252,
      targetX: W / 2 + state.rivalAimLane * 88,
      targetY: 96,
      t: 0,
      curve: 0,
      scale: 1,
    };
    playWhistle();
    fx.popup(W / 2, 148, t('minigame.soccer.popupCounterKick'), '#7ce0ff');
  }

  function finishOrNextRound() {
    if (state.round >= TOTAL_ROUNDS) {
      const won = state.goals >= WIN_GOALS;
      state.phase = 'done';
      state.result = {
        gameType: 'soccer',
        won,
        score: state.goals,
        rivalScore: TOTAL_ROUNDS - state.goals,
        title: MINIGAME_META.soccer.title,
        headline: t('minigame.soccer.headline')
          .replace('{goals}', state.goals).replace('{rounds}', TOTAL_ROUNDS).replace('{saves}', state.saves),
        summary: (won ? t('minigame.soccer.summaryWon') : t('minigame.soccer.summaryLost'))
          .replace('{topBins}', state.topBins).replace('{saves}', state.saves)
          .replace('{goals}', state.goals).replace('{winGoals}', WIN_GOALS),
        rewards: won
          ? {
              bucks: 50 + state.saves * 5,
              vibe: 30,
              skillXp: 25,
              trophyId: 'golden_boot',
              trophyName: 'Pod Juliskou Golden Boot',
            }
          : { bucks: 15, vibe: 10, skillXp: 10 },
      };
      if (won) {
        fx.spawnConfetti(55);
        audio?.playQuestComplete?.();
      }
      return;
    }
    state.round++;
    startAimPhase();
  }

  return {
    onAction(input, fromPointer = false) {
      if (state.phase === 'aim') {
        if (fromPointer && input.pointerY * H <= GOAL.bottom + 24) {
          state.reticleX = clamp(input.pointerX * W, GOAL.left + 14, GOAL.right - 14);
          state.reticleY = clamp(input.pointerY * H, GOAL.top + 12, GOAL.bottom - 14);
        }
        state.phase = 'power';
        state.powerVal = 0.12;
        state.powerDir = 1;
        audio?.playClick?.();
      } else if (state.phase === 'power') {
        firePlayerShot(state.powerVal);
      } else if (state.phase === 'defendPrep' || state.phase === 'defendFly') {
        if (fromPointer) {
          const px = input.pointerX * W;
          state.playerKeeperX = px < W * 0.38 ? W / 2 - 88 : px > W * 0.62 ? W / 2 + 88 : W / 2;
        }
      }
    },
    update(dt, input) {
      state.elapsed += dt;
      if (state.netRipple > 0) state.netRipple = Math.max(0, state.netRipple - dt * 2.5);
      if (state.phase === 'done') return state.result;

      if (state.phase === 'aim') {
        state.reticleSweepT += dt * (1.85 + state.round * 0.14);
        // Sweeping figure-8 arc + player nudge support!
        let rx = W / 2 + Math.sin(state.reticleSweepT) * 108;
        let ry = 82 + Math.cos(state.reticleSweepT * 1.7) * 26;
        if (input.left) rx -= 45;
        if (input.right) rx += 45;
        if (input.up) ry -= 20;
        if (input.down) ry += 20;
        state.reticleX = clamp(rx, GOAL.left + 14, GOAL.right - 14);
        state.reticleY = clamp(ry, GOAL.top + 14, GOAL.bottom - 14);
        state.goalie.x = W / 2 + Math.sin(state.elapsed * 2.6) * 28;
      } else if (state.phase === 'power') {
        state.powerVal += state.powerDir * dt * 1.48;
        if (state.powerVal >= 1) {
          state.powerVal = 1;
          state.powerDir = -1;
        } else if (state.powerVal <= 0.05) {
          state.powerVal = 0.05;
          state.powerDir = 1;
        }
      } else if (state.phase === 'shotFly') {
        state.ball.t = Math.min(1, state.ball.t + dt * 2.15);
        const t = state.ball.t;
        const curveOffset = Math.sin(t * Math.PI) * state.ball.curve;
        state.ball.x = lerp(state.ball.startX, state.ball.targetX, t) + curveOffset;
        state.ball.y = lerp(state.ball.startY, state.ball.targetY, t) - Math.sin(t * Math.PI) * 24;
        state.ball.scale = lerp(1.2, 0.65, t);
        state.goalie.x = lerp(state.goalie.x, state.goalie.targetX, Math.min(1, dt * 6.5));

        if (t >= 1) {
          const hitKeeper = Math.abs(state.ball.targetX - state.goalie.x) < 26 && !state.ball.isOverPower;
          if (state.ball.isOverPower) {
            fx.shake(2.5, 0.12);
            fx.popup(W / 2, 108, t('mg.soccer.clang'), '#ffb4a2');
            audio?.playBlip?.(220);
          } else if (hitKeeper) {
            fx.spawnBurst(state.goalie.x, 102, 10, ['#ffffff', '#ff9e9e'], 85);
            fx.popup(W / 2, 112, t('mg.soccer.saved'), '#ff9494');
            audio?.playBlip?.(280);
          } else {
            state.goals++;
            state.netRipple = 1;
            const isCorner =
              (state.ball.targetX < GOAL.left + 64 || state.ball.targetX > GOAL.right - 64) &&
              state.ball.targetY < GOAL.top + 38;
            if (isCorner || state.ball.isSweet) {
              state.topBins++;
              fx.popup(W / 2, 106, t('mg.soccer.topBins'), PAL.calGoldBright);
            } else {
              fx.popup(W / 2, 106, t('mg.soccer.goal'), PAL.calGoldBright);
            }
            fx.shake(3.5, 0.16);
            fx.spawnBurst(state.ball.targetX, state.ball.targetY, 20, [PAL.calGold, '#ffffff', PAL.calBlueLight], 125);
            audio?.playFanfare?.() || audio?.playPickup?.();
          }
          state.phase = 'roundPause';
          state.phaseTimer = 1.0;
        }
      } else if (state.phase === 'defendPrep' || state.phase === 'defendFly') {
        // Player moves the goalkeeper left/center/right
        if (input.left) state.playerKeeperX = clamp(state.playerKeeperX - 270 * dt, W / 2 - 96, W / 2 + 96);
        if (input.right) state.playerKeeperX = clamp(state.playerKeeperX + 270 * dt, W / 2 - 96, W / 2 + 96);
        if (input.pointerActive) {
          state.playerKeeperX = clamp(input.pointerX * W, W / 2 - 96, W / 2 + 96);
        }

        if (state.phase === 'defendPrep') {
          state.phaseTimer -= dt;
          if (state.phaseTimer <= 0) {
            state.phase = 'defendFly';
            playKick();
          }
        } else {
          state.ball.t = Math.min(1, state.ball.t + dt * 2.0);
          const t = state.ball.t;
          state.ball.x = lerp(state.ball.startX, state.ball.targetX, t);
          state.ball.y = lerp(state.ball.startY, state.ball.targetY, t) - Math.sin(t * Math.PI) * 18;
          state.ball.scale = lerp(1.1, 0.72, t);
          if (t >= 1) {
            const saved = Math.abs(state.playerKeeperX - state.ball.targetX) <= 38;
            if (saved) {
              state.saves++;
              fx.spawnBurst(state.playerKeeperX, 106, 16, [PAL.calGoldBright, '#7ee8fa', '#ffffff'], 110);
              fx.popup(W / 2, 118, t('mg.soccer.heroic'), '#7ee8fa');
              audio?.playPickup?.();
            } else {
              state.netRipple = 0.8;
              fx.popup(W / 2, 118, t('mg.soccer.rivalScored'), '#ff9b9b');
              audio?.playBlip?.(240);
            }
            state.didDefendThisRound = true;
            state.phase = 'roundPause';
            state.phaseTimer = 0.95;
          }
        }
      } else if (state.phase === 'roundPause') {
        state.phaseTimer -= dt;
        if (state.phaseTimer <= 0) {
          // Trigger rival counter-kick on rounds 2 and 4 for 1-touch goalie saves!
          if (!state.didDefendThisRound && (state.round === 2 || state.round === 4)) {
            startDefendPhase();
          } else {
            finishOrNextRound();
          }
        }
      }

      return state.result;
    },
    draw(ctx) {
      // Sky & Pod Juliskou hillside backdrop behind the pitch
      ctx.fillStyle = '#73b3e6';
      ctx.fillRect(0, HUD_H, W, 56);
      // Golden hillside trees
      ctx.fillStyle = '#3c7a49';
      for (let i = 0; i < 12; i++) {
        ctx.fillRect(i * 44, 52 + (i % 2) * 5, 48, 32);
      }

      // Lush mowed emerald stripes on the pitch
      for (let row = 0; row < 11; row++) {
        ctx.fillStyle = row % 2 === 0 ? PAL.turfLight : PAL.turfDark;
        ctx.fillRect(0, 82 + row * 20, W, 20);
      }

      // Pitch markings (penalty box, arc, penalty spot)
      ctx.strokeStyle = 'rgba(255,255,255,0.82)';
      ctx.lineWidth = 2;
      ctx.strokeRect(58, 130, W - 116, 134);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(W / 2 - 3, 242, 6, 4);

      // Ad boards behind goal line
      drawPixelRect(ctx, 14, 114, 92, 16, PAL.calBlue, PAL.calGold);
      drawPixelRect(ctx, W - 106, 114, 92, 16, PAL.calBlue, PAL.calGold);
      ctx.save();
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = PAL.calGoldBright;
      ctx.textAlign = 'center';
      ctx.fillText(t('mg.biggame.podJuliskou'), 60, 125);
      ctx.fillText(t('mg.biggame.ctu'), W - 60, 125);
      ctx.restore();

      // Goal net mesh (ripples on goal!)
      const rip = Math.sin(state.elapsed * 32) * state.netRipple * 4;
      ctx.fillStyle = 'rgba(20, 44, 28, 0.35)';
      ctx.fillRect(GOAL.left, GOAL.top, GOAL.right - GOAL.left, GOAL.bottom - GOAL.top);
      ctx.strokeStyle = 'rgba(235, 245, 255, 0.55)';
      ctx.lineWidth = 1;
      for (let gx = GOAL.left + 8; gx < GOAL.right; gx += 12) {
        ctx.beginPath();
        ctx.moveTo(gx, GOAL.top);
        ctx.lineTo(gx + rip, GOAL.bottom);
        ctx.stroke();
      }
      for (let gy = GOAL.top + 8; gy < GOAL.bottom; gy += 12) {
        ctx.beginPath();
        ctx.moveTo(GOAL.left, gy + rip * 0.5);
        ctx.lineTo(GOAL.right, gy - rip * 0.5);
        ctx.stroke();
      }

      // Crisp white goalposts & crossbar
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(GOAL.left - 4, GOAL.top - 4, GOAL.right - GOAL.left + 8, 6);
      ctx.fillRect(GOAL.left - 4, GOAL.top, 6, GOAL.bottom - GOAL.top);
      ctx.fillRect(GOAL.right - 2, GOAL.top, 6, GOAL.bottom - GOAL.top);

      const isDefend = state.phase === 'defendPrep' || state.phase === 'defendFly';

      if (isDefend) {
        // Telegraph rival's shot direction arrow during defendPrep
        if (state.phase === 'defendPrep') {
          const tx = W / 2 + state.rivalAimLane * 88;
          ctx.save();
          ctx.strokeStyle = '#ff6b6b';
          ctx.lineWidth = 3;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(W / 2, 246);
          ctx.lineTo(tx, 98);
          ctx.stroke();
          ctx.setLineDash([]);
          drawPixelRect(ctx, tx - 14, 84, 28, 28, 'rgba(255, 90, 90, 0.32)', '#ff6b6b');
          ctx.restore();
        }
        // Player is the Blue/Gold Goalkeeper!
        drawPixelPerson(ctx, state.playerKeeperX, 126, {
          shirt: PAL.calGold,
          trim: PAL.calBlue,
          shorts: PAL.calBlue,
          hat: PAL.calBlue,
          scale: 1.2,
          facing: 'down',
        });
        // Rival striker at bottom
        drawPixelPerson(ctx, W / 2 + 12, 268, {
          shirt: PAL.cardinal,
          trim: '#ffffff',
          shorts: '#222222',
          facing: 'up',
        });
      } else {
        // Rival goalkeeper in goal
        const diveTilt = state.goalie.diving ? state.goalie.diveDir * 6 : 0;
        drawPixelPerson(ctx, state.goalie.x + diveTilt, 124, {
          shirt: PAL.cardinal,
          trim: '#ffd166',
          shorts: '#242933',
          hat: '#441114',
          scale: 1.12,
          facing: 'down',
        });

        // Target reticle during aim/power
        if (state.phase === 'aim' || state.phase === 'power') {
          const rx = Math.round(state.reticleX);
          const ry = Math.round(state.reticleY);
          ctx.save();
          ctx.strokeStyle = state.phase === 'power' ? PAL.calGoldBright : '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(rx, ry, 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = PAL.calGold;
          ctx.fillRect(rx - 15, ry - 1, 8, 2);
          ctx.fillRect(rx + 7, ry - 1, 8, 2);
          ctx.fillRect(rx - 1, ry - 15, 2, 8);
          ctx.fillRect(rx - 1, ry + 7, 2, 8);
          ctx.restore();
        }

        // Player ČVUT striker
        drawPixelPerson(ctx, W / 2 - 16, 266, {
          shirt: PAL.calBlue,
          trim: PAL.calGold,
          shorts: PAL.calBlue,
          facing: 'up',
        });
      }

      // Soccer ball (pixel pentagon style!)
      const b = state.ball;
      const rad = Math.round(7 * b.scale);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(Math.round(b.x - rad), Math.round(b.y + rad - 1), rad * 2, 3);
      drawPixelRect(ctx, b.x - rad, b.y - rad, rad * 2, rad * 2, '#ffffff', PAL.ink);
      ctx.fillStyle = '#222831';
      ctx.fillRect(Math.round(b.x - 2), Math.round(b.y - 2), 4, 4);

      // Sweeping Power Bar during power phase
      if (state.phase === 'power') {
        const bx = 130;
        const by = 204;
        const bw = 220;
        const bh = 18;
        drawPixelRect(ctx, bx, by, bw, bh, '#1d2733', PAL.parchment);
        // Sweet-spot Gold Zone (0.56..0.88)
        ctx.fillStyle = 'rgba(253, 181, 21, 0.45)';
        ctx.fillRect(bx + Math.round(bw * 0.56), by + 1, Math.round(bw * 0.32), bh - 2);
        // Danger red zone (>0.93)
        ctx.fillStyle = 'rgba(235, 64, 52, 0.55)';
        ctx.fillRect(bx + Math.round(bw * 0.93), by + 1, Math.round(bw * 0.07), bh - 2);
        // Moving cursor
        const cx = bx + Math.round(bw * state.powerVal);
        drawPixelRect(ctx, cx - 3, by - 3, 6, bh + 6, PAL.calGoldBright, PAL.ink);

        ctx.save();
        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = PAL.calGoldBright;
        ctx.textAlign = 'center';
        ctx.fillText(t('mg.soccer.goldZone'), W / 2, by - 8);
        ctx.restore();
      }

      drawHudBar(
        ctx,
        t('mg.soccer.goals').replace('{g}', state.goals).replace('{w}', WIN_GOALS),
        t('mg.soccer.center').replace('{r}', state.round).replace('{n}', TOTAL_ROUNDS),
        t('mg.soccer.saves').replace('{s}', state.saves)
      );
      drawBottomHint(
        ctx,
        isDefend
          ? t('mg.soccer.dive')
          : state.phase === 'power'
            ? t('mg.soccer.kick')
            : t('mg.soccer.aim')
      );
    },
    getState: () => state,
  };
}

// ============================================================================
// MINIGAME 3: "ZÁPOČTOVÝ TÝDEN — HON NA ŽIDLE" (NTK READING ROOM)
// ============================================================================

function createFinalsWeekGame(audio, fx) {
  const DURATION = 45;
  const TARGET_SEATS = 6;

  // 6 Cozy NTK Oak Study Tables (with aisles between them!)
  const TABLES = [
    { x: 64, y: 74, w: 92, h: 32 },
    { x: 194, y: 74, w: 92, h: 32 },
    { x: 324, y: 74, w: 92, h: 32 },
    { x: 64, y: 176, w: 92, h: 32 },
    { x: 194, y: 176, w: 92, h: 32 },
    { x: 324, y: 176, w: 92, h: 32 },
  ];

  // 12 Seat spots (north & south side of each oak table)
  const SEAT_SPOTS = [];
  TABLES.forEach((t, ti) => {
    SEAT_SPOTS.push({ x: t.x + t.w * 0.5, y: t.y - 12, tableIdx: ti });
    SEAT_SPOTS.push({ x: t.x + t.w * 0.5, y: t.y + t.h + 12, tableIdx: ti });
  });

  const state = {
    timeLeft: DURATION,
    seatsClaimed: 0,
    mastery: 0, // 0..100
    energy: 100,
    speedBoost: 0,
    stumbleTimer: 0,
    yawnCooldown: 0,
    player: { x: W / 2, y: 148, step: 0, dir: 'down' },
    openSeats: [], // { id, x, y, life, maxLife, claimProg }
    powerups: [],  // { x, y, kind: 'boba'|'coffee', life }
    rivals: [
      { x: 80, y: 142, speed: 62, shirt: '#3b7ea1', hair: '#1f1612', step: 0, targetIdx: 0 },
      { x: 400, y: 142, speed: 66, shirt: '#7d3a58', hair: '#4a2e1a', step: 0, targetIdx: 1 },
      { x: 240, y: 244, speed: 60, shirt: '#2b6b52', hair: '#2a221d', step: 0, targetIdx: 2 },
    ],
    squirrels: [
      { x: 40, y: 138, vx: 76, vy: 22 },
      { x: 430, y: 232, vx: -72, vy: -18 },
    ],
    zzzClouds: [
      { x: 150, y: 132, vx: 28, vy: 18, r: 16 },
      { x: 330, y: 230, vx: -24, vy: -20, r: 16 },
    ],
    seatSpawnTimer: 0.2,
    powerupTimer: 3.5,
    nextSeatId: 1,
    result: null,
    elapsed: 0,
  };

  function collidesTable(nx, ny, rad = 8) {
    for (const t of TABLES) {
      if (nx + rad > t.x && nx - rad < t.x + t.w && ny + rad > t.y && ny - rad < t.y + t.h) {
        return true;
      }
    }
    return false;
  }

  function spawnOpenSeat() {
    if (state.openSeats.length >= 2) return;
    const freeSpots = SEAT_SPOTS.filter(
      (sp) => !state.openSeats.some((os) => Math.hypot(os.x - sp.x, os.y - sp.y) < 12)
    );
    if (!freeSpots.length) return;
    const pick = freeSpots[Math.floor(Math.random() * freeSpots.length)];
    state.openSeats.push({
      id: state.nextSeatId++,
      x: pick.x,
      y: pick.y,
      life: 9.5,
      maxLife: 9.5,
      claimProg: 0,
    });
  }

  function spawnPowerup() {
    if (state.powerups.length >= 2) return;
    const aisles = [
      { x: 42, y: 140 },
      { x: 176, y: 140 },
      { x: 306, y: 140 },
      { x: 440, y: 140 },
      { x: 176, y: 244 },
      { x: 306, y: 244 },
    ];
    const spot = aisles[Math.floor(Math.random() * aisles.length)];
    state.powerups.push({
      x: spot.x,
      y: spot.y,
      kind: Math.random() < 0.5 ? 'boba' : 'coffee',
      life: 11,
    });
  }

  function finishGame(won) {
    state.result = {
      gameType: 'finals_week',
      won,
      score: state.seatsClaimed,
      rivalScore: TARGET_SEATS,
      title: MINIGAME_META.finals_week.title,
      headline: (won ? t('minigame.finals.headlineWon') : t('minigame.finals.headlineLost'))
        .replace('{seats}', state.seatsClaimed)
        .replace('{target}', TARGET_SEATS)
        .replace('{mastery}', Math.round(state.mastery)),
      summary: won ? t('minigame.finals.summaryWon') : t('minigame.finals.summaryLost'),
      rewards: won
        ? {
            bucks: 60,
            vibe: 20,
            gpa: 0.35,
            skillXp: 35,
            trophyId: 'finals_survivor',
            trophyName: 'Credit Week Survivor',
          }
        : { bucks: 18, vibe: 8, gpa: 0.1, skillXp: 15 },
    };
    if (won) {
      fx.spawnConfetti(55);
      audio?.playQuestComplete?.();
    }
  }

  // Start immediately with 2 sparkling seats and 1 iced boba!
  spawnOpenSeat();
  spawnOpenSeat();
  spawnPowerup();

  return {
    onAction() {
      // Small caffeine hop burst if energy >= 12
      if (state.energy >= 12 && state.speedBoost <= 0.1) {
        state.energy = Math.max(0, state.energy - 8);
        state.speedBoost = 0.7;
        fx.spawnBurst(state.player.x, state.player.y, 7, [PAL.calGoldBright, '#ffffff'], 70);
        audio?.playBlip?.(640);
      }
    },
    update(dt, input) {
      state.elapsed += dt;
      if (state.result) return state.result;

      state.timeLeft = Math.max(0, state.timeLeft - dt);
      if (state.speedBoost > 0) state.speedBoost = Math.max(0, state.speedBoost - dt);
      if (state.stumbleTimer > 0) state.stumbleTimer = Math.max(0, state.stumbleTimer - dt);
      if (state.yawnCooldown > 0) state.yawnCooldown = Math.max(0, state.yawnCooldown - dt);

      // Cram energy drain
      state.energy = Math.max(0, state.energy - 4.8 * dt);
      if (state.energy < 22 && state.yawnCooldown <= 0) {
        state.yawnCooldown = 4.5;
        fx.popup(state.player.x, state.player.y - 26, t('mg.finals.zzz'), '#a5d8ff');
        audio?.playYawn?.() || audio?.playBlip?.(220);
      }

      // Player movement (WASD / Arrows / Drag)
      let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      if (input.pointerActive && mx === 0 && my === 0) {
        const dx = input.pointerX * W - state.player.x;
        const dy = input.pointerY * H - state.player.y;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          mx = dx / d;
          my = dy / d;
        }
      }
      const mag = Math.hypot(mx, my);
      if (mag > 0.05) {
        mx /= Math.max(1, mag);
        my /= Math.max(1, mag);
        const lowEnergyMult = state.energy < 20 ? 0.62 : 1.0;
        const boostMult = state.speedBoost > 0 ? 1.42 : 1.0;
        const stumbleMult = state.stumbleTimer > 0 ? 0.42 : 1.0;
        const spd = 128 * lowEnergyMult * boostMult * stumbleMult;

        const nx = clamp(state.player.x + mx * spd * dt, 20, W - 20);
        if (!collidesTable(nx, state.player.y)) state.player.x = nx;
        const ny = clamp(state.player.y + my * spd * dt, HUD_H + 18, H - 28);
        if (!collidesTable(state.player.x, ny)) state.player.y = ny;
        state.player.step += dt;
        state.player.dir = Math.abs(mx) > Math.abs(my) ? (mx < 0 ? 'left' : 'right') : my < 0 ? 'up' : 'down';
      }

      // Spawn seats & powerups
      state.seatSpawnTimer -= dt;
      if (state.seatSpawnTimer <= 0) {
        spawnOpenSeat();
        state.seatSpawnTimer = 1.6;
      }
      state.powerupTimer -= dt;
      if (state.powerupTimer <= 0) {
        spawnPowerup();
        state.powerupTimer = 4.6;
      }

      // Check Powerup pickup (Boba / Café Prostoru Latte)
      for (let i = state.powerups.length - 1; i >= 0; i--) {
        const pu = state.powerups[i];
        pu.life -= dt;
        if (pu.life <= 0) {
          state.powerups.splice(i, 1);
          continue;
        }
        if (Math.hypot(state.player.x - pu.x, state.player.y - pu.y) < 20) {
          state.energy = Math.min(100, state.energy + 36);
          state.speedBoost = 2.8;
          fx.spawnBurst(pu.x, pu.y, 12, [PAL.calGoldBright, '#8bf0ba', '#ffffff'], 95);
          fx.popup(
            pu.x,
            pu.y - 14,
            pu.kind === 'boba' ? t('mg.pickup.boba') : t('mg.pickup.coffee'),
            '#a3ffcb'
          );
          audio?.playPickup?.();
          state.powerups.splice(i, 1);
        }
      }

      // Update Open Seats + Player Claiming
      for (let i = state.openSeats.length - 1; i >= 0; i--) {
        const seat = state.openSeats[i];
        seat.life -= dt;
        if (seat.life <= 0) {
          state.openSeats.splice(i, 1);
          continue;
        }
        const pDist = Math.hypot(state.player.x - seat.x, state.player.y - seat.y);
        if (pDist < 22) {
          seat.claimProg += dt * 3.1; // ~0.32s instant cozy claim
          if (seat.claimProg >= 1) {
            state.seatsClaimed++;
            state.mastery = Math.min(100, Math.round((state.seatsClaimed / TARGET_SEATS) * 100));
            fx.spawnBurst(seat.x, seat.y, 16, [PAL.calGoldBright, PAL.calGold, '#ffffff'], 115);
            fx.popup(seat.x, seat.y - 16, t('minigame.finals.seatClaimed').replace('{seats}', state.seatsClaimed).replace('{target}', TARGET_SEATS), PAL.calGoldBright);
            audio?.playBlessingChime?.() || audio?.playPickup?.();
            state.openSeats.splice(i, 1);
            if (state.seatsClaimed >= TARGET_SEATS) {
              finishGame(true);
              return state.result;
            }
            continue;
          }
        } else {
          seat.claimProg = Math.max(0, seat.claimProg - dt * 1.5);
        }
      }

      // Rival students race toward open seats!
      for (let ri = 0; ri < state.rivals.length; ri++) {
        const rv = state.rivals[ri];
        const seat = state.openSeats[ri % Math.max(1, state.openSeats.length)];
        if (seat) {
          const dx = seat.x - rv.x;
          const dy = seat.y - rv.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 6) {
            const nx = rv.x + (dx / dist) * rv.speed * dt;
            const ny = rv.y + (dy / dist) * rv.speed * dt;
            if (!collidesTable(nx, rv.y, 7)) rv.x = nx;
            else rv.y += (rv.y < 140 ? 1 : -1) * rv.speed * dt;
            if (!collidesTable(rv.x, ny, 7)) rv.y = ny;
            rv.step += dt;
          } else {
            // Rival steals the seat!
            const idx = state.openSeats.indexOf(seat);
            if (idx >= 0) {
              state.openSeats.splice(idx, 1);
              fx.popup(seat.x, seat.y - 12, t('mg.finals.rivalSeat'), '#ffb0b0');
              audio?.playBlip?.(280);
            }
          }
        }
      }

      // Distraction Squirrels bouncing through aisles
      for (const sq of state.squirrels) {
        sq.x += sq.vx * dt;
        sq.y += sq.vy * dt;
        if (sq.x < 22 || sq.x > W - 22 || collidesTable(sq.x, sq.y, 6)) sq.vx *= -1;
        if (sq.y < HUD_H + 18 || sq.y > H - 28 || collidesTable(sq.x, sq.y, 6)) sq.vy *= -1;
        sq.x = clamp(sq.x, 22, W - 22);
        sq.y = clamp(sq.y, HUD_H + 18, H - 28);

        if (state.stumbleTimer <= 0 && Math.hypot(state.player.x - sq.x, state.player.y - sq.y) < 16) {
          state.stumbleTimer = 0.65;
          state.energy = Math.max(0, state.energy - 8);
          fx.shake(2.5, 0.12);
          fx.popup(state.player.x, state.player.y - 20, t('mg.finals.squirrel'), '#ffd18c');
          audio?.playBlip?.(340);
        }
      }

      // Drifting Boring Lecture Zzz Clouds
      for (const z of state.zzzClouds) {
        z.x += z.vx * dt;
        z.y += z.vy * dt;
        if (z.x < 30 || z.x > W - 30) z.vx *= -1;
        if (z.y < HUD_H + 26 || z.y > H - 36) z.vy *= -1;
        if (Math.hypot(state.player.x - z.x, state.player.y - z.y) < z.r + 8) {
          state.energy = Math.max(0, state.energy - 14 * dt);
          if (state.stumbleTimer <= 0) {
            state.stumbleTimer = 0.25;
            if (state.yawnCooldown <= 0) {
              state.yawnCooldown = 2.5;
              audio?.playYawn?.() || audio?.playBlip?.(190);
            }
          }
        }
      }

      if (state.timeLeft <= 0) {
        finishGame(state.seatsClaimed >= TARGET_SEATS);
      }

      return state.result;
    },
    draw(ctx) {
      // Warm NTK Reading Room hardwood & woven runner floor
      ctx.fillStyle = '#c49a6c';
      ctx.fillRect(0, HUD_H, W, H - HUD_H);
      // Warm wood floorboards
      ctx.fillStyle = '#b4895b';
      for (let y = HUD_H; y < H; y += 12) {
        ctx.fillRect(0, y, W, 1);
      }
      // ČVUT Blue reading room aisle carpet
      ctx.fillStyle = '#244b73';
      ctx.fillRect(14, 130, W - 28, 28);
      ctx.fillStyle = '#c9972e';
      ctx.fillRect(14, 132, W - 28, 2);
      ctx.fillRect(14, 154, W - 28, 2);

      // Top library bookshelves & arched windows
      ctx.fillStyle = '#5c361c';
      ctx.fillRect(0, HUD_H, W, 24);
      for (let bx = 12; bx < W - 20; bx += 46) {
        drawPixelRect(ctx, bx, HUD_H + 4, 34, 16, '#1f3654', '#8f5a30');
        // Little twinkling night stars outside NTK windows
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(bx + 8, HUD_H + 8, 2, 2);
        ctx.fillRect(bx + 22, HUD_H + 12, 2, 2);
      }

      // Oak study tables + glowing emerald banker's lamps
      for (const t of TABLES) {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(t.x + 3, t.y + 4, t.w, t.h);
        drawPixelRect(ctx, t.x, t.y, t.w, t.h, '#8a552b', PAL.woodDark);
        ctx.fillStyle = '#a36939';
        ctx.fillRect(t.x + 3, t.y + 3, t.w - 6, t.h - 6);
        // Banker's lamp in center
        drawPixelRect(ctx, t.x + t.w / 2 - 7, t.y + 10, 14, 7, '#27a85d', '#144d2b');
        ctx.fillStyle = 'rgba(180, 255, 190, 0.22)';
        ctx.fillRect(t.x + t.w / 2 - 14, t.y + 5, 28, 18);
        // Scattered open notebooks
        ctx.fillStyle = PAL.parchment;
        ctx.fillRect(t.x + 10, t.y + 8, 12, 9);
        ctx.fillRect(t.x + t.w - 24, t.y + 14, 12, 9);
      }

      // Sparkling Open Study Seats
      for (const seat of state.openSeats) {
        const pulse = 1 + Math.sin(state.elapsed * 9) * 0.25;
        ctx.save();
        ctx.strokeStyle = PAL.calGoldBright;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(seat.x, seat.y, 12 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        // Cozy wooden chair
        drawPixelRect(ctx, seat.x - 6, seat.y - 6, 12, 12, PAL.calGold, PAL.woodDark);
        ctx.fillStyle = '#fff9d6';
        ctx.fillRect(Math.round(seat.x - 2), Math.round(seat.y - 2), 4, 4);

        if (seat.claimProg > 0) {
          drawPixelRect(ctx, seat.x - 14, seat.y - 18, 28, 5, '#1d2430', PAL.ink);
          ctx.fillStyle = '#52f295';
          ctx.fillRect(Math.round(seat.x - 13), Math.round(seat.y - 17), Math.round(26 * seat.claimProg), 3);
        }
      }

      // Powerups (Iced Boba & Café Prostoru Latte)
      for (const pu of state.powerups) {
        const bob = Math.sin(state.elapsed * 6 + pu.x) * 2;
        if (pu.kind === 'boba') {
          drawPixelRect(ctx, pu.x - 5, pu.y - 7 + bob, 10, 12, '#c8f0a8', PAL.ink);
          ctx.fillStyle = '#2d1c14';
          ctx.fillRect(Math.round(pu.x - 3), Math.round(pu.y + 1 + bob), 2, 2);
          ctx.fillRect(Math.round(pu.x + 1), Math.round(pu.y + 2 + bob), 2, 2);
          ctx.fillStyle = '#e85d75';
          ctx.fillRect(Math.round(pu.x - 1), Math.round(pu.y - 12 + bob), 2, 6);
        } else {
          drawPixelRect(ctx, pu.x - 5, pu.y - 5 + bob, 10, 10, '#fff5e4', PAL.ink);
          ctx.fillStyle = '#6f3e1d';
          ctx.fillRect(Math.round(pu.x - 4), Math.round(pu.y - 4 + bob), 8, 4);
        }
      }

      // Distraction Squirrels
      for (const sq of state.squirrels) {
        drawPixelRect(ctx, sq.x - 5, sq.y - 4, 10, 7, '#8c5a32', PAL.ink);
        ctx.fillStyle = '#b57b4a';
        ctx.fillRect(Math.round(sq.x - (sq.vx >= 0 ? 9 : -4)), Math.round(sq.y - 8), 5, 7);
        ctx.fillStyle = '#1b120e';
        ctx.fillRect(Math.round(sq.x + (sq.vx >= 0 ? 2 : -3)), Math.round(sq.y - 2), 2, 2);
      }

      // Rival Students
      for (const rv of state.rivals) {
        drawPixelPerson(ctx, rv.x, rv.y + 8, {
          shirt: rv.shirt,
          trim: '#ffffff',
          hair: rv.hair,
          step: rv.step,
          scale: 0.9,
          facing: 'down',
        });
      }

      // Player Student
      drawPixelPerson(ctx, state.player.x, state.player.y + 8, {
        shirt: PAL.calBlue,
        trim: state.speedBoost > 0 ? '#78ffba' : PAL.calGold,
        hat: PAL.calGold,
        step: state.player.step,
        scale: 0.95,
        facing: state.player.dir === 'up' ? 'up' : 'down',
      });

      // Drifting Boring Lecture Zzz Clouds
      for (const z of state.zzzClouds) {
        ctx.save();
        ctx.fillStyle = 'rgba(130, 155, 210, 0.42)';
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#e6f0ff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t('campusGames.snooze'), z.x, z.y);
        ctx.restore();
      }

      // Cram Energy bar (bottom-left)
      drawPixelRect(ctx, 10, H - 36, 134, 14, '#1b1d26', PAL.parchment);
      const enColor = state.energy < 22 ? '#ff595e' : state.energy < 50 ? PAL.calGold : '#58e68c';
      ctx.fillStyle = enColor;
      ctx.fillRect(12, H - 34, Math.round(130 * (state.energy / 100)), 10);
      ctx.save();
      ctx.font = 'bold 8px monospace';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(t('mg.finals.energy').replace('{n}', Math.round(state.energy)), 77, H - 26);
      ctx.restore();

      drawHudBar(
        ctx,
        t('mg.finals.seats').replace('{c}', state.seatsClaimed).replace('{n}', TARGET_SEATS),
        t('mg.finals.hud').replace('{m}', Math.round(state.mastery)),
        t('mg.finals.time').replace('{n}', Math.ceil(state.timeLeft))
      );
      drawBottomHint(ctx, t('mg.finals.hint'));
    },
    getState: () => state,
  };
}

// ============================================================================
// MINIGAME 4: "BIG GAME ČVUT VS MATFYZ — DEFEND THE SLIDE RULE!"
// ============================================================================

function createBigGame(audio, fx) {
  const FIELD = { left: 46, right: 434, endzoneBottom: 68, startY: 256 };
  const TOTAL_DRIVES = 3;

  const state = {
    drive: 1,
    downsLeft: 2,
    calScore: 0,
    stanfordScore: 0,
    touchdowns: 0,
    treesJuked: 0,
    phase: 'play', // 'play' | 'drivePause' | 'done'
    phaseTimer: 0,
    player: {
      x: W / 2,
      y: FIELD.startY,
      step: 0,
      jukeTimer: 0,
      jukeCooldown: 0,
      invulnTimer: 0,
      afterimages: [],
    },
    defenders: [],
    boostPads: [],
    result: null,
    elapsed: 0,
  };

  function setupDrive(driveNum) {
    state.drive = driveNum;
    state.downsLeft = 2;
    state.phase = 'play';
    state.player.x = W / 2;
    state.player.y = FIELD.startY;
    state.player.jukeTimer = 0;
    state.player.jukeCooldown = 0;
    state.player.invulnTimer = 0.6;
    state.player.afterimages = [];
    state.defenders = [];

    // Spawn defenders on the lawn!
    const numCardinal = 3 + driveNum;
    const numTrees = driveNum === 1 ? 1 : 2;

    for (let i = 0; i < numCardinal; i++) {
      const rowY = 92 + (i / numCardinal) * 118;
      state.defenders.push({
        kind: 'cardinal',
        x: lerp(FIELD.left + 32, FIELD.right - 32, ((i + 0.5) / numCardinal)),
        y: rowY,
        vx: (i % 2 === 0 ? 1 : -1) * (46 + driveNum * 11),
        vy: 16 + driveNum * 5,
        step: Math.random() * 6,
        juked: false,
      });
    }

    for (let t = 0; t < numTrees; t++) {
      state.defenders.push({
        kind: 'tree',
        x: t === 0 ? W / 2 : FIELD.left + 110,
        y: 112 + t * 52,
        vx: (t % 2 === 0 ? 1 : -1) * (58 + driveNum * 12),
        vy: 12 + driveNum * 4,
        step: Math.random() * 6,
        juked: false,
      });
    }

    // Golden speed turf pads
    state.boostPads = [
      { x: randRange(100, 190), y: 196, used: false },
      { x: randRange(290, 380), y: 146, used: false },
    ];
    audio?.playWhistle?.();
  }

  function finishBigGame() {
    const won = state.touchdowns >= 2 || state.calScore > state.stanfordScore;
    state.phase = 'done';
    state.result = {
      gameType: 'big_game',
      won,
      score: state.calScore,
      rivalScore: state.stanfordScore,
      title: MINIGAME_META.big_game.title,
      headline: t('minigame.bigGame.headline')
        .replace('{p}', state.calScore).replace('{r}', state.stanfordScore),
      summary: (won ? t('minigame.bigGame.summaryWon') : t('minigame.bigGame.summaryLost'))
        .replace('{td}', `${state.touchdowns}/3`)
        .replace('{juked}', state.treesJuked),
      rewards: won
        ? {
            bucks: 75,
            vibe: 40,
            skillXp: 30,
            trophyId: 'stanford_axe',
            trophyName: 'Logaritmické pravítko',
          }
        : { bucks: 20, vibe: 15, skillXp: 12 },
    };
    if (won) {
      fx.spawnConfetti(70);
      audio?.playFightSongChord?.() || audio?.playFanfare?.();
    }
  }

  setupDrive(1);

  return {
    onAction() {
      if (state.phase !== 'play') return;
      if (state.player.jukeCooldown <= 0) {
        state.player.jukeTimer = 0.42;
        state.player.jukeCooldown = 1.25;
        fx.spawnBurst(state.player.x, state.player.y, 10, [PAL.calGoldBright, '#ffffff'], 90);
        fx.popup(state.player.x, state.player.y - 24, t('minigame.bigGame.popupJuke'), PAL.calGoldBright);
        audio?.playBlip?.(720);
      }
    },
    update(dt, input) {
      state.elapsed += dt;
      if (state.phase === 'done') return state.result;

      if (state.phase === 'drivePause') {
        state.phaseTimer -= dt;
        if (state.phaseTimer <= 0) {
          if (state.drive >= TOTAL_DRIVES) {
            finishBigGame();
          } else {
            setupDrive(state.drive + 1);
          }
        }
        return state.result;
      }

      const p = state.player;
      if (p.jukeTimer > 0) {
        p.jukeTimer = Math.max(0, p.jukeTimer - dt);
        p.afterimages.push({ x: p.x, y: p.y, life: 0.22 });
      }
      if (p.jukeCooldown > 0) p.jukeCooldown = Math.max(0, p.jukeCooldown - dt);
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      for (let i = p.afterimages.length - 1; i >= 0; i--) {
        p.afterimages[i].life -= dt;
        if (p.afterimages[i].life <= 0) p.afterimages.splice(i, 1);
      }

      // Movement (WASD / Arrows / Touch-drag)
      let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
      if (input.pointerActive && mx === 0 && my === 0) {
        const dx = input.pointerX * W - p.x;
        const dy = input.pointerY * H - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          mx = dx / d;
          my = dy / d;
        }
      }
      const mag = Math.hypot(mx, my);
      if (mag > 0.05) {
        mx /= Math.max(1, mag);
        my /= Math.max(1, mag);
        const speed = p.jukeTimer > 0 ? 182 : 126;
        p.x = clamp(p.x + mx * speed * dt, FIELD.left + 12, FIELD.right - 12);
        p.y = clamp(p.y + my * speed * dt, 44, FIELD.startY + 12);
        p.step += dt;
      } else if (p.jukeTimer > 0) {
        p.y = clamp(p.y - 120 * dt, 44, FIELD.startY + 12);
      }

      // Golden Speed Boost Pads
      for (const pad of state.boostPads) {
        if (!pad.used && Math.hypot(p.x - pad.x, p.y - pad.y) < 18) {
          pad.used = true;
          p.jukeTimer = Math.max(p.jukeTimer, 0.55);
          p.jukeCooldown = 0;
          fx.spawnBurst(pad.x, pad.y, 12, [PAL.calGoldBright, '#ffffff'], 100);
          fx.popup(pad.x, pad.y - 16, t('mg.biggame.turbo'), PAL.calGoldBright);
          audio?.playPickup?.();
        }
      }

      // Defenders AI
      for (const d of state.defenders) {
        d.step += dt;
        // Track horizontally toward ball-carrier with realistic reaction lag
        const dx = p.x - d.x;
        const dy = p.y - d.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 120 && dy > -14) {
          const chaseSpd = d.kind === 'tree' ? 62 + state.drive * 8 : 54 + state.drive * 9;
          d.x += Math.sign(dx) * Math.min(Math.abs(dx), chaseSpd * dt);
          d.y += Math.sign(dy) * Math.min(Math.abs(dy), chaseSpd * 0.65 * dt);
        } else {
          d.x += d.vx * dt;
          if (d.x < FIELD.left + 16 || d.x > FIELD.right - 16) d.vx *= -1;
        }
        d.x = clamp(d.x, FIELD.left + 16, FIELD.right - 16);
        d.y = clamp(d.y, FIELD.endzoneBottom + 14, FIELD.startY - 12);

        const hitR = d.kind === 'tree' ? 18 : 14;
        if (Math.hypot(p.x - d.x, p.y - d.y) < hitR) {
          if (p.jukeTimer > 0) {
            if (!d.juked) {
              d.juked = true;
              if (d.kind === 'tree') {
                state.treesJuked++;
                fx.popup(d.x, d.y - 22, t('mg.biggame.ankles'), PAL.calGoldBright);
              } else {
                fx.popup(d.x, d.y - 18, t('mg.biggame.juke'), '#8ef5ff');
              }
              fx.spawnBurst(d.x, d.y, 10, [PAL.calGold, '#ffffff'], 85);
            }
          } else if (p.invulnTimer <= 0) {
            // Tackled!
            fx.shake(4.5, 0.22);
            fx.spawnBurst(p.x, p.y, 14, [PAL.cardinal, '#ffffff', PAL.calGold], 105);
            state.downsLeft--;
            if (state.downsLeft > 0) {
              p.y = Math.min(FIELD.startY, p.y + 42);
              p.invulnTimer = 1.15;
              fx.popup(p.x, p.y - 24, t('mg.biggame.tackled'), '#ffb0b0');
              audio?.playBlip?.(200);
            } else {
              state.stanfordScore += 3;
              fx.popup(W / 2, 138, t('mg.biggame.turnover'), '#ff8c8c');
              audio?.playWhistle?.();
              state.phase = 'drivePause';
              state.phaseTimer = 1.1;
            }
            break;
          }
        }
      }

      // Touchdown check!
      if (p.y <= FIELD.endzoneBottom) {
        state.touchdowns++;
        state.calScore += 7;
        fx.spawnConfetti(42);
        fx.shake(3.5, 0.18);
        fx.popup(W / 2, 118, t('mg.biggame.touchdown'), PAL.calGoldBright);
        audio?.playFightSongChord?.() || audio?.playFanfare?.();
        state.phase = 'drivePause';
        state.phaseTimer = 1.25;
      }

      return state.result;
    },
    draw(ctx) {
      // Packed Memorial Stadium Sideline Stands (left & right!)
      ctx.fillStyle = '#574e47';
      ctx.fillRect(0, HUD_H, FIELD.left, H - HUD_H);
      ctx.fillRect(FIELD.right, HUD_H, W - FIELD.right, H - HUD_H);
      // Animated Blue & Gold pixel crowd dots cheering!
      for (let row = 0; row < 20; row++) {
        for (let col = 0; col < 4; col++) {
          const hop = Math.sin(state.elapsed * 7 + row + col) > 0.3 ? -1 : 0;
          ctx.fillStyle = (row + col) % 2 === 0 ? PAL.calGold : PAL.calBlueLight;
          ctx.fillRect(6 + col * 9, HUD_H + 8 + row * 12 + hop, 5, 5);
          ctx.fillStyle = (row + col) % 3 === 0 ? PAL.calGold : PAL.calBlue;
          ctx.fillRect(FIELD.right + 6 + col * 9, HUD_H + 8 + row * 12 + hop, 5, 5);
        }
      }

      // Alternating Memorial Stadium emerald turf stripes
      for (let y = FIELD.endzoneBottom; y < H; y += 22) {
        ctx.fillStyle = Math.floor((y - FIELD.endzoneBottom) / 22) % 2 === 0 ? PAL.turfLight : PAL.turfDark;
        ctx.fillRect(FIELD.left, y, FIELD.right - FIELD.left, 22);
      }

      // ČVUT Blue Endzone at Top!
      drawPixelRect(ctx, FIELD.left, HUD_H + 2, FIELD.right - FIELD.left, FIELD.endzoneBottom - HUD_H - 2, PAL.calBlue);
      ctx.save();
      ctx.font = 'bold 18px monospace';
      ctx.fillStyle = PAL.calGold;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t('campusGames.endzone'), W / 2, (HUD_H + FIELD.endzoneBottom) / 2 + 2);
      ctx.restore();

      // Yard lines + hash marks + Midfield ČVUT Logo
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(FIELD.left, FIELD.endzoneBottom - 2, FIELD.right - FIELD.left, 3);
      for (let ly = FIELD.endzoneBottom + 40; ly < H - 18; ly += 42) {
        ctx.fillRect(FIELD.left, ly, FIELD.right - FIELD.left, 2);
      }
      // Midfield ČVUT Script medallion
      ctx.save();
      ctx.fillStyle = 'rgba(0, 50, 98, 0.45)';
      ctx.beginPath();
      ctx.ellipse(W / 2, 168, 36, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = 'bold 14px serif';
      ctx.fillStyle = 'rgba(253, 181, 21, 0.72)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t('campusGames.logo'), W / 2, 168);
      ctx.restore();

      // Golden Speed Boost Pads
      for (const pad of state.boostPads) {
        if (pad.used) continue;
        const glow = 0.65 + Math.sin(state.elapsed * 8) * 0.35;
        ctx.globalAlpha = glow;
        drawPixelRect(ctx, pad.x - 10, pad.y - 6, 20, 12, PAL.calGold, '#ffffff');
        ctx.globalAlpha = 1;
        ctx.fillStyle = PAL.calBlue;
        ctx.fillRect(Math.round(pad.x - 2), Math.round(pad.y - 3), 4, 6);
      }

      // Defenders on the lawn!
      for (const d of state.defenders) {
        if (d.kind === 'tree') {
          const waddle = Math.sin(d.step * 12) * 2;
          ctx.save();
          ctx.translate(Math.round(d.x), Math.round(d.y));
          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.32)';
          ctx.fillRect(-10, 4, 20, 5);
          // Red sneakers!
          ctx.fillStyle = PAL.cardinal;
          ctx.fillRect(-6, 1 + waddle, 5, 4);
          ctx.fillRect(1, 1 - waddle, 5, 4);
          // Pine tree tiers
          drawPixelRect(ctx, -12, -10, 24, 12, PAL.treeGreen, PAL.ink);
          drawPixelRect(ctx, -9, -20, 18, 11, PAL.treeLight, PAL.ink);
          drawPixelRect(ctx, -5, -28, 10, 9, PAL.treeGreen, PAL.ink);
          // Googly Tree Eyes & goofy red lips!
          drawPixelRect(ctx, -6, -17, 5, 5, '#ffffff', PAL.ink);
          drawPixelRect(ctx, 1, -17, 5, 5, '#ffffff', PAL.ink);
          ctx.fillStyle = '#000000';
          ctx.fillRect(-4, -15, 2, 2);
          ctx.fillRect(3, -15, 2, 2);
          ctx.fillStyle = '#ff3b3b';
          ctx.fillRect(-5, -10, 10, 3);
          ctx.restore();
        } else {
          drawPixelPerson(ctx, d.x, d.y + 4, {
            shirt: PAL.cardinal,
            trim: '#ffffff',
            shorts: '#f2f2f2',
            hat: '#ffffff',
            step: d.step,
            facing: 'down',
          });
        }
      }

      // Juke afterimages
      for (const img of state.player.afterimages) {
        ctx.globalAlpha = clamp(img.life * 2.5, 0, 0.5);
        ctx.fillStyle = PAL.calGoldBright;
        ctx.fillRect(Math.round(img.x - 7), Math.round(img.y - 18), 14, 20);
      }
      ctx.globalAlpha = 1;

      // Player ČVUT Running Back
      const p = state.player;
      const blink = p.invulnTimer > 0 && Math.floor(state.elapsed * 18) % 2 === 0;
      if (!blink) {
        drawPixelPerson(ctx, p.x, p.y + 4, {
          shirt: PAL.calBlue,
          trim: p.jukeTimer > 0 ? '#ffffff' : PAL.calGold,
          shorts: PAL.calGold,
          hat: PAL.calBlue,
          step: p.step,
          facing: 'up',
        });
        // Tucked pixel football
        drawPixelRect(ctx, p.x + 6, p.y - 12, 6, 4, '#8b4513', PAL.ink);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(p.x + 8), Math.round(p.y - 11), 2, 1);
      }

      // Juke cooldown badge under player
      if (p.jukeCooldown > 0) {
        const pct = 1 - p.jukeCooldown / 1.25;
        ctx.fillStyle = '#1b2230';
        ctx.fillRect(Math.round(p.x - 10), Math.round(p.y + 8), 20, 3);
        ctx.fillStyle = PAL.calGoldBright;
        ctx.fillRect(Math.round(p.x - 10), Math.round(p.y + 8), Math.round(20 * pct), 3);
      }

      drawHudBar(
        ctx,
        `ČVUT ${state.calScore} — ${state.stanfordScore} MATFYZ`,
        t('mg.biggame.drive').replace('{d}', state.drive).replace('{n}', TOTAL_DRIVES),
        t('mg.biggame.downs').replace('{n}', state.downsLeft)
      );
      drawBottomHint(ctx, t('mg.biggame.hint'));
    },
    getState: () => state,
  };
}

// ============================================================================
// PUBLIC CONTROLLER: createCampusMinigames()
// ============================================================================

export function createCampusMinigames() {
  let running = false;
  let activeType = null;
  let activeGame = null;
  let activeCanvas = null;
  let activeCtx = null;
  let activeStateRef = null;
  let activeAudio = null;
  let activeOnFinish = null;
  let activeFx = null;

  let rafId = null;
  let lastTs = 0;
  let resultTimer = 0;
  let finishedNotified = false;
  let finalResult = null;
  let boundPointerCleanup = null;

  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    pointerX: 0.5,
    pointerY: 0.5,
    pointerActive: false,
  };

  function resetInput() {
    input.left = false;
    input.right = false;
    input.up = false;
    input.down = false;
    input.pointerActive = false;
  }

  function notifyFinishOnce() {
    if (finishedNotified || !finalResult) return;
    finishedNotified = true;
    applyMinigameRewards(activeStateRef, finalResult);
    const cb = activeOnFinish;
    const payload = { ...finalResult };
    stop();
    if (typeof cb === 'function') {
      cb(payload);
    }
  }

  function step(dt) {
    if (!running || !activeGame) return;
    const clampedDt = Math.min(Math.max(dt, 0.001), 0.05);

    if (finalResult) {
      resultTimer += clampedDt;
      activeFx?.update(clampedDt);
      render();
      // Auto-complete after cozy celebration banner unless player already clicked
      if (resultTimer >= 2.2) {
        notifyFinishOnce();
      }
      return;
    }

    if (activeFx?.consumeHitStop(clampedDt)) {
      activeFx.update(clampedDt);
      render();
      return;
    }

    const res = activeGame.update(clampedDt, input);
    activeFx?.update(clampedDt);
    if (res) {
      finalResult = res;
      resultTimer = 0;
      applyMinigameRewards(activeStateRef, finalResult);
    }
    render();
  }

  function render() {
    if (!activeCtx || !activeGame) return;
    const ctx = activeCtx;
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    const { ox, oy } = activeFx ? activeFx.getShakeOffset() : { ox: 0, oy: 0 };
    if (ox || oy) ctx.translate(ox, oy);

    activeGame.draw(ctx);
    activeFx?.draw(ctx);

    if (finalResult) {
      drawResultOverlay(ctx, finalResult, resultTimer);
    }
    ctx.restore();
  }

  function loop(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    const dt = (ts - lastTs) / 1000;
    lastTs = ts;
    step(dt);
    if (running && typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(loop);
    }
  }

  function attachDirectCanvasPointers(canvas) {
    if (!canvas || typeof canvas.addEventListener !== 'function') return null;
    const toNorm = (ev) => {
      const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: W, height: H };
      const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
      const clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
      return {
        nx: clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1),
        ny: clamp((clientY - rect.top) / Math.max(1, rect.height), 0, 1),
      };
    };
    const onDown = (ev) => {
      const { nx, ny } = toNorm(ev);
      handlePointer(nx, ny, true);
    };
    const onMove = (ev) => {
      if (!input.pointerActive && ev.buttons === 0 && !ev.touches) return;
      const { nx, ny } = toNorm(ev);
      input.pointerX = nx;
      input.pointerY = ny;
    };
    const onUp = () => {
      input.pointerActive = false;
    };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    return () => {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
    };
  }

  function launch(gameType, canvas, gameState, audio, onFinish) {
    stop();

    const normalized = String(gameType || 'tennis').toLowerCase();
    activeType = MINIGAME_META[normalized] ? normalized : 'tennis';
    activeCanvas = canvas || null;
    activeStateRef = gameState || null;
    activeAudio = audio || null;
    activeOnFinish = typeof onFinish === 'function' ? onFinish : null;
    activeFx = createFxSystem();
    finalResult = null;
    resultTimer = 0;
    finishedNotified = false;
    lastTs = 0;
    resetInput();

    if (activeCanvas) {
      activeCanvas.width = W;
      activeCanvas.height = H;
      activeCtx = typeof activeCanvas.getContext === 'function' ? activeCanvas.getContext('2d') : null;
      if (activeCtx) activeCtx.imageSmoothingEnabled = false;
      boundPointerCleanup = attachDirectCanvasPointers(activeCanvas);
    } else {
      activeCtx = null;
    }

    if (activeType === 'tennis') {
      activeGame = createTennisGame(activeAudio, activeFx);
    } else if (activeType === 'soccer') {
      activeGame = createSoccerGame(activeAudio, activeFx);
    } else if (activeType === 'finals_week') {
      activeGame = createFinalsWeekGame(activeAudio, activeFx);
    } else {
      activeGame = createBigGame(activeAudio, activeFx);
    }

    running = true;
    render();
    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(loop);
    }
    return MINIGAME_META[activeType];
  }

  // Deterministic QA/testing seam — force the active game to finish as if the
  // game loop returned a result, then run the REAL completion path (rewards,
  // trophy, quest progression, result banner) exactly as a real game end does.
  function forceFinish(won = true) {
    if (!running || !activeGame || !activeType) return false;
    const meta = MINIGAME_META[activeType] || MINIGAME_META.tennis;
    const victory = Boolean(won);
    finalResult = {
      gameType: activeType,
      won: victory,
      headline: victory
        ? `${meta.title} — victory!`
        : `${meta.title} — defeat!`,
      summary: victory
        ? `QA forced win · ${meta.title}`
        : `QA forced loss · ${meta.title}`,
      rewards: victory
        ? { bucks: 45, vibe: 30, skillXp: 25, trophyId: meta.trophyId, trophyName: meta.trophyName }
        : { bucks: 12, vibe: 10, skillXp: 10 },
    };
    resultTimer = 0;
    finishedNotified = false;
    applyMinigameRewards(activeStateRef, finalResult);
    render();
    return true;
  }

  function stop() {
    running = false;
    if (rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    rafId = null;
    if (boundPointerCleanup) {
      boundPointerCleanup();
      boundPointerCleanup = null;
    }
    activeGame = null;
    activeCanvas = null;
    activeCtx = null;
    resetInput();
  }

  function isRunning() {
    return running;
  }

  function handleKey(code, isDown) {
    if (!running || !activeGame) return;
    const c = String(code || '');
    if (c === 'KeyA' || c === 'ArrowLeft') input.left = !!isDown;
    else if (c === 'KeyD' || c === 'ArrowRight') input.right = !!isDown;
    else if (c === 'KeyW' || c === 'ArrowUp') input.up = !!isDown;
    else if (c === 'KeyS' || c === 'ArrowDown') input.down = !!isDown;
    else if ((c === 'Space' || c === 'Enter' || c === 'KeyE') && isDown) {
      if (finalResult && resultTimer >= 0.35) {
        notifyFinishOnce();
      } else if (!finalResult) {
        activeGame.onAction?.(input, false);
      }
    }
  }

  function handlePointer(normX, normY, isDown) {
    if (!running || !activeGame) return;
    const nx = normX > 1.5 ? clamp(normX / W, 0, 1) : clamp(Number(normX) || 0.5, 0, 1);
    const ny = normY > 1.5 ? clamp(normY / H, 0, 1) : clamp(Number(normY) || 0.5, 0, 1);
    input.pointerX = nx;
    input.pointerY = ny;
    input.pointerActive = !!isDown;

    if (isDown) {
      if (finalResult && resultTimer >= 0.35) {
        notifyFinishOnce();
      } else if (!finalResult) {
        activeGame.onAction?.(input, true);
      }
    }
  }

  return {
    launch,
    stop,
    isRunning,
    handleKey,
    handlePointer,
    // Helpful extras for deterministic testing & HUD queries
    step,
    getActiveType: () => activeType,
    getMeta: (type) => MINIGAME_META[type || activeType] || null,
    forceFinish,
  };
}
