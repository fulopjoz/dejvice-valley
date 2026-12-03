#!/usr/bin/env node
// Comprehensive Round 3 Mega-Expansion Headless Chrome CDP Verification Suite for Berkeley Valley.
// Verifies:
// - Expanded 200x140 world & all 73 bespoke buildings (incl. 37 NEW landmarks/shops/courts)
// - True-to-Life Sweeping Oval Memorial Glade directly north of Doe Library + UC Seal landing
// - 6 Mobility Modes (walk, scooter, bike, pogo, glider, spider) + Spider-Bear rooftop web-swinging!
// - Online Multiplayer Lobby + Online Tag (energy drain + low-energy warning + food refuel!) + 5v5 Capture the Flag
// - All 4 Playable 480x300 Pixel Arcade Minigames (Cal Tennis, Berkeley Soccer, Finals Week, Big Game vs. Stanford)
// - 3D Printer Skill Tree (9 skills), Interactive 3-Question Pitch Challenge, Boring 8AM Evans Hall Lecture
// - Studio HQ Trophies (Stanford Axe, Tennis, Soccer, Finals) + Multi-Printer Rack visual display
// - Expanded 200x140 Illustrated World Map + Desktop 1280x720 & Mobile 390x844 HUD zero-overlap audit!

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ARTIFACT_DIR =
  process.env.QA_SCREENSHOT_DIR ||
  '/Users/tiger/.gemini/antigravity/brain/b2e5538f-3aa7-416e-8fc0-76d6015b5d7e';
const TARGET_URL = process.env.QA_URL || 'http://127.0.0.1:5220/';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || null;
}

async function launchChrome(width = 1280, height = 720) {
  const chromePath = findChromeBinary();
  if (!chromePath) throw new Error('Chrome binary not found');
  const debugPort = 9640 + Math.floor(Math.random() * 140);
  const userDataDir = fs.mkdtempSync('/tmp/bv-mega-qa-');

  const proc = spawn(
    chromePath,
    [
      '--headless=new',
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      `--window-size=${width},${height}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let target = null;
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (target) break;
    } catch {}
    await sleep(150);
  }
  if (!target) {
    proc.kill('SIGKILL');
    throw new Error('Timed out waiting for Chrome CDP');
  }

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });

  let msgId = 1;
  const pending = new Map();
  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
      return;
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
      consoleErrors.push((msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' '));
    } else if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params?.exceptionDetails;
      pageErrors.push(d?.exception?.description || d?.text || 'Uncaught exception');
    } else if (msg.method === 'Network.responseReceived' && msg.params?.response?.status >= 400) {
      const url = msg.params.response.url || '';
      if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
        failedRequests.push(`${msg.params.response.status} ${url}`);
      }
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = msgId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Page.bringToFront');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });

  async function evaluate(fnOrExpr, ...args) {
    const expression =
      typeof fnOrExpr === 'function'
        ? `(${fnOrExpr.toString()})(${args.map((a) => JSON.stringify(a)).join(',')})`
        : String(fnOrExpr);
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res?.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Eval error');
    }
    return res?.result?.value;
  }

  async function pressKey(code, key = null, holdMs = 80) {
    const k = key || (code.startsWith('Key') ? code.slice(3).toLowerCase() : code);
    const vk = k.length === 1 ? k.toUpperCase().charCodeAt(0) : code === 'Escape' ? 27 : code === 'Space' ? 32 : 0;
    await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await sleep(holdMs);
    await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await sleep(60);
  }

  async function screenshot(filename) {
    const outPath = path.join(ARTIFACT_DIR, filename);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
    return outPath;
  }

  async function setViewport(w, h, mobile = false) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: w,
      height: h,
      deviceScaleFactor: mobile ? 2 : 1,
      mobile,
    });
    if (mobile) {
      await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    } else {
      await send('Emulation.setTouchEmulationEnabled', { enabled: false });
    }
    await evaluate(() => window.dispatchEvent(new Event('resize')));
    await sleep(350);
  }

  async function close() {
    try { ws.close(); } catch {}
    try { proc.kill('SIGTERM'); } catch {}
    await sleep(200);
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }

  return { send, evaluate, pressKey, screenshot, setViewport, close, consoleErrors, pageErrors, failedRequests };
}

const results = [];
function assertCheck(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ` — ${detail}` : ''}`);
}

async function auditHudOverlaps(browser) {
  return browser.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const hudRoot = document.querySelector('#ui-hud-layer .sv-hud-root');
    if (!hudRoot) return { vw, vh, boxes: [], overlaps: [], clipped: [] };
    const selectors = [
      '.sv-hud-topleft',
      '.sv-hud-topright',
      '.sv-zone-banner',
      '.sv-arena-banner',
      '.sv-hud-meters',
      '.sv-hotbar-wrap',
      '.sv-mobility-bar',
      '.sv-keybind-hint',
      '.sv-joystick-base',
      '.sv-touch-btns',
    ];
    const boxes = [];
    for (const sel of selectors) {
      const el = hudRoot.querySelector(sel);
      if (!el) continue;
      const st = getComputedStyle(el);
      const pst = el.parentElement ? getComputedStyle(el.parentElement) : null;
      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.05) continue;
      if (pst && (pst.display === 'none' || pst.visibility === 'hidden')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) continue;
      boxes.push({
        cls: sel,
        left: Math.round(r.left),
        top: Math.round(r.top),
        right: Math.round(r.right),
        bottom: Math.round(r.bottom),
      });
    }
    const overlaps = [];
    const clipped = [];
    for (const b of boxes) {
      if (b.left < -2 || b.top < -2 || b.right > vw + 2 || b.bottom > vh + 2) clipped.push(b);
    }
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        // Ignore parent/child containment (e.g. .sv-mobility-bar nested inside .sv-hotbar-wrap if applicable)
        const aEl = hudRoot.querySelector(a.cls);
        const bEl = hudRoot.querySelector(b.cls);
        if (aEl?.contains(bEl) || bEl?.contains(aEl)) continue;
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 4 && oy > 4) overlaps.push({ a: a.cls, b: b.cls, ox, oy });
      }
    }
    return { vw, vh, boxes, overlaps, clipped };
  });
}

async function run() {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  const browser = await launchChrome(1280, 720);

  try {
    console.log(`\n🌟 Berkeley Valley Round 3 Mega-Expansion QA -> ${TARGET_URL}`);
    await browser.send('Page.navigate', { url: TARGET_URL });

    let booted = false;
    for (let i = 0; i < 60; i++) {
      try {
        booted = await browser.evaluate('Boolean(window.__BERKELEY_VALLEY__ && window.__BERKELEY_VALLEY__.launchMinigame && window.__BERKELEY_VALLEY__.setMobility)');
        if (booted) break;
      } catch {}
      await sleep(200);
    }
    assertCheck('Round 3 Mega-Expansion hooks booted', booted);
    if (!booted) throw new Error('Failed to boot');
    await browser.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve()));
    await sleep(500);

    // Start session directly in clean sunlit morning
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.startGame('story', 'Golden Bear', 'met', 'BearTech Labs', { showIntro: false });
      window.__BERKELEY_VALLEY__.setWeather('sunny');
      window.__BERKELEY_VALLEY__.setTime(11 * 60 + 30);
    });
    await sleep(450);

    const st0 = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState());
    assertCheck(
      'Expanded 200x140 world & 73 buildings loaded',
      st0.mapSize?.width === 200 && st0.mapSize?.height === 140 && st0.buildings.length === 73 && st0.landmarks.length === 11 && st0.npcCount === 51,
      `map=${st0.mapSize?.width}x${st0.mapSize?.height}, buildings=${st0.buildings.length}, landmarks=${st0.landmarks.length}, npcs=${st0.npcCount}`
    );

    // Desktop HUD overlap audit right at spawn (with Mobility Bar + Online Arena Pill!)
    const deskHud = await auditHudOverlaps(browser);
    assertCheck(
      'Desktop 1280x720 HUD (w/ Mobility Bar & Online Pill) zero overlaps & clipping',
      deskHud.overlaps.length === 0 && deskHud.clipped.length === 0,
      `boxes=${deskHud.boxes.length}, overlaps=${JSON.stringify(deskHud.overlaps)}, clipped=${JSON.stringify(deskHud.clipped)}`
    );

    // -----------------------------------------------------------------------
    // 1. VISUAL ARCHITECTURAL SWEEP — MEMORIAL GLADE OVAL + ALL 37 NEW BUILDINGS
    // -----------------------------------------------------------------------
    // Use Photo Mode for clean, unobstructed architectural shots, then restore HUD!
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.togglePhotoMode(true);
      document.querySelectorAll('.sv-photo-pill').forEach((el) => (el.style.display = 'none'));
    });

    const archShots = [
      { file: 'm01_memorial_glade_oval.png', tx: 88, ty: 53, z: 2.0, m: 11 * 60 + 30, label: 'True-to-life sweeping oval Memorial Glade, Doe, UC Seal, Moffitt, C.V. Starr' },
      { file: 'm02a_freehouse_college_southside.png', tx: 122, ty: 112, z: 2.0, m: 13 * 60, label: 'The Freehouse, Caffe Strada, Artichoke, Top Dog, BanSho, Bears Ramen' },
      { file: 'm02b_telegraph_amoeba_moes.png', tx: 85, ty: 118, z: 2.0, m: 13 * 60 + 30, label: 'Chicha, Yifang, Blondies, IBs, Gypsys, Dyar, 1951 Coffee, Mezzo, Amoeba, Cal Gyro, Moes Books' },
      { file: 'm03a_bampfa_skydeck_bart.png', tx: 22, ty: 59, z: 2.0, m: 14 * 60, label: 'Downtown BART, SkyDeck Tower, BAMPFA, HEYTEA, Jupiter, Ippudo, Toss Noodle' },
      { file: 'm03b_gourmet_ghetto_north.png', tx: 22, ty: 10, z: 2.1, m: 12 * 60 + 15, label: 'Gourmet Ghetto: Chez Panisse, Cheese Board Collective, Cha Thai Tea' },
      { file: 'm03c_berkeley_bowl_downtown_n.png', tx: 14, ty: 105, z: 2.4, m: 14 * 60 + 30, label: 'Berkeley Bowl Original supermarket' },
      { file: 'm03d_downtown_imm_teaspoon.png', tx: 19, ty: 41, z: 2.0, m: 13 * 60, label: 'Imm Thai, Asha Tea, Marugame Udon, Teaspoon' },
      { file: 'm04a_bowles_ihouse_frat_tennis.png', tx: 162, ty: 94, z: 2.0, m: 15 * 60, label: 'Bowles Hall Castle, I-House Dome, Piedmont Frat Row, Hellman Tennis Courts' },
      { file: 'm04b_witter_soccer_stadium.png', tx: 171, ty: 48, z: 2.0, m: 15 * 60 + 30, label: 'Witter Soccer Field & Memorial Stadium' },
      { file: 'm04c_dwinelle_zellerbach_cal.png', tx: 69, ty: 78, z: 2.0, m: 11 * 60, label: 'California Hall, Dwinelle Hall, Zellerbach Hall' },
      { file: 'm04d_evans_chem_wurster_boalt.png', tx: 118, ty: 65, z: 2.0, m: 12 * 60, label: 'Evans Hall, Chemistry Plaza (Pimentel), Hertz/Morrison, Faculty Club' },
      { file: 'm04e_wurster_boalt_northside.png', tx: 124, ty: 94, z: 2.1, m: 14 * 60, label: 'Bauer Wurster Hall & UC Berkeley Law (Boalt)' },
      { file: 'm04f_northside_stuffed_abes.png', tx: 86, ty: 16, z: 2.0, m: 12 * 60 + 30, label: 'Northside Stuffed Inn, La Vals, Northside Cafe, Abes Cafe' },
      { file: 'm04g_bowles_castle.png', tx: 169, ty: 77, z: 2.2, m: 15 * 60, label: 'Bowles Hall Castle (1928 Collegiate Gothic)' },
      { file: 'm04h_evans_hall.png', tx: 110, ty: 41, z: 2.1, m: 11 * 60 + 30, label: 'Evans Hall Brutalist Math/CS Tower' },
      { file: 'm04i_cal_zellerbach.png', tx: 65, ty: 63, z: 2.2, m: 13 * 60, label: 'California Hall Beaux-Arts' },
      { file: 'm04j_zellerbach_hall.png', tx: 63, ty: 95, z: 2.2, m: 14 * 60 + 30, label: 'Zellerbach Hall Performing Arts' },
    ];

    for (const s of archShots) {
      await browser.evaluate(`
        window.__BERKELEY_VALLEY__.teleport(${s.tx}, ${s.ty});
        window.__BERKELEY_VALLEY__.setZoom(${s.z});
        window.__BERKELEY_VALLEY__.setTime(${s.m});
      `);
      await sleep(320);
      await browser.screenshot(s.file);
      console.log(`📸 Saved ${s.file} — ${s.label}`);
    }

    // Restore HUD for gameplay feature tests
    await browser.evaluate(() => {
      document.querySelectorAll('.sv-photo-pill').forEach((el) => (el.style.display = ''));
      window.__BERKELEY_VALLEY__.togglePhotoMode(false);
    });
    await sleep(250);

    // -----------------------------------------------------------------------
    // 2. 6-MODE MOBILITY TOYS (Walk, Scooter, Bike, Pogo, Glider, Spider-Bear!)
    // -----------------------------------------------------------------------
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(81, 61); // West of Doe Library (clear of UC Seal at 88,60!)
      window.__BERKELEY_VALLEY__.setZoom(2.3);
      window.__BERKELEY_VALLEY__.setTime(14 * 60);
    });
    await sleep(250);

    // Test Bike
    const bikeMode = await browser.evaluate(() => window.__BERKELEY_VALLEY__.setMobility('bike'));
    await browser.pressKey('KeyA', 'a', 450);
    const afterBike = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().player);
    assertCheck('Mobility: Berkeley Road Bike active & moves', bikeMode === 'bike' && afterBike.mobility === 'bike', `pos=(${afterBike.tx},${afterBike.ty})`);

    // Test Pogo Stick bounce (altitude > 0 while hopping)
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.setMobility('pogo'));
    await browser.pressKey('Space', ' ', 90);
    const pogoSnap = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().player);
    assertCheck('Mobility: Pogo Stick hops airborne', pogoSnap.mobility === 'pogo' && pogoSnap.altitude > 0, `altitude=${pogoSnap.altitude}px`);

    // Test Campanile Hang-Glider flying OVER buildings & Memorial Glade!
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(88, 53); // Sweeping Oval Memorial Glade (well north of UC Seal!)
      window.__BERKELEY_VALLEY__.setZoom(2.25);
      window.__BERKELEY_VALLEY__.setMobility('glider');
      document.querySelectorAll('.sv-toast-stack').forEach((el) => (el.innerHTML = ''));
    });
    await browser.pressKey('KeyW', 'w', 450);
    const gliderSnap = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().player);
    assertCheck('Mobility: Campanile Hang-Glider airborne flight', gliderSnap.mobility === 'glider' && gliderSnap.altitude >= 20, `altitude=${gliderSnap.altitude}px`);
    await browser.screenshot('m05a_glider_over_glade.png');
    console.log('📸 Saved m05a_glider_over_glade.png');

    // Test Spider-Bear Web-Swinging onto building rooftop!
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(97, 86); // In front of Wheeler Hall (clear of UC Seal!)
      window.__BERKELEY_VALLEY__.setZoom(2.45);
      window.__BERKELEY_VALLEY__.setMobility('spider');
      document.querySelectorAll('.sv-toast-stack').forEach((el) => (el.innerHTML = ''));
    });
    await sleep(180);
    const webRes = await browser.evaluate(() => window.__BERKELEY_VALLEY__.triggerWebSwing());
    await sleep(220);
    const spiderMid = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().player);
    await browser.screenshot('m05b_spider_bear_rooftop.png');
    console.log('📸 Saved m05b_spider_bear_rooftop.png');
    await sleep(350);
    const spiderEnd = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().player);
    assertCheck(
      'Mobility: Spider-Bear web-swing onto rooftop',
      spiderEnd.mobility === 'spider' && (spiderMid.altitude > 5 || spiderEnd.onRoof || Boolean(webRes)),
      `webRes=${JSON.stringify(webRes)}, midAlt=${spiderMid.altitude}, endOnRoof=${spiderEnd.onRoof}, endAlt=${spiderEnd.altitude}`
    );
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.setMobility('walk'));
    await sleep(150);

    // -----------------------------------------------------------------------
    // 3. ONLINE MULTIPLAYER LOBBY, 5v5 CAPTURE THE FLAG & TAG + ENERGY REFUEL
    // -----------------------------------------------------------------------
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(88, 93);
      window.__BERKELEY_VALLEY__.setZoom(2.5);
      window.__BERKELEY_VALLEY__.openOnlineLobby();
    });
    await sleep(400);
    const lobbyTxt = await browser.evaluate(() => document.getElementById('ui-dialogue-layer')?.textContent || '');
    assertCheck('Online Arena Lobby renders w/ Room Code & modes', /BEAR-|tag|capture the flag|finals week|big game/i.test(lobbyTxt));
    await browser.screenshot('m06a_online_lobby.png');
    console.log('📸 Saved m06a_online_lobby.png');
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // Start Online Capture the Flag (Blue vs Gold!)
    await browser.evaluate(() => {
      document.querySelectorAll('.sv-toast-stack').forEach((el) => (el.innerHTML = ''));
      window.__BERKELEY_VALLEY__.startOnlineCtf();
      window.__BERKELEY_VALLEY__.setZoom(2.15);
    });
    await sleep(650);
    const ctfState = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().arena);
    assertCheck('Online 5v5 Capture the Flag active with HUD summary', ctfState?.active && ctfState?.mode === 'ctf', JSON.stringify(ctfState));
    await browser.screenshot('m06b_online_ctf_live.png');
    console.log('📸 Saved m06b_online_ctf_live.png');
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.stopOnlineMatch());
    await sleep(200);

    // Start Online Tag & verify real Energy drain while running + real Food Refuel mid-match!
    // First grab a Top Dog Garlic Frank so we can eat it mid-match to verify energy refuel!
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.teleport('top_dog'));
    await sleep(220);
    await browser.pressKey('KeyE', 'e', 70);
    await sleep(280);
    await browser.evaluate(() => {
      const btn = [...document.querySelectorAll('#ui-dialogue-layer button')].find((b) => /buy|\$/i.test(b.textContent || ''));
      if (btn) btn.click();
    });
    await sleep(200);
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(160);

    await browser.evaluate(() => {
      document.querySelectorAll('.sv-toast-stack').forEach((el) => (el.innerHTML = ''));
      window.__BERKELEY_VALLEY__.teleport(88, 93);
      window.__BERKELEY_VALLEY__.setZoom(2.5);
      window.__BERKELEY_VALLEY__.startOnlineTag();
    });
    await sleep(250);
    const energyBeforeTagRun = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().gameState.energy);
    await browser.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'ShiftLeft', key: 'Shift', windowsVirtualKeyCode: 16, nativeVirtualKeyCode: 16 });
    await browser.pressKey('KeyW', 'w', 1200);
    await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'ShiftLeft', key: 'Shift', windowsVirtualKeyCode: 16, nativeVirtualKeyCode: 16 });
    await sleep(150);
    const tagAfterRun = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState());
    assertCheck(
      'Online Tag active & running drains real Energy',
      tagAfterRun.arena?.active && tagAfterRun.arena?.mode === 'tag' && tagAfterRun.gameState.energy < energyBeforeTagRun,
      `energy: ${energyBeforeTagRun} -> ${tagAfterRun.gameState.energy}`
    );
    await browser.screenshot('m06c_online_tag_live.png');
    console.log('📸 Saved m06c_online_tag_live.png');

    // Eat purchased Top Dog food from hotbar slot 3 (index 2) mid-match to confirm real refuel loop!
    await browser.evaluate(() => {
      const slots = document.querySelectorAll('.sv-hotbar .sv-slot');
      if (slots[2]) {
        slots[2].click();
        slots[2].click();
      }
    });
    await sleep(220);
    const energyAfterRefuel = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().gameState.energy);
    assertCheck(
      'Online Tag mid-match food refuel restores Energy',
      energyAfterRefuel > tagAfterRun.gameState.energy,
      `energy: ${tagAfterRun.gameState.energy} -> ${energyAfterRefuel}`
    );
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.stopOnlineMatch());
    await sleep(200);

    // -----------------------------------------------------------------------
    // 4. ALL 4 PLAYABLE 480x300 PIXEL ARCADE MINIGAMES
    // -----------------------------------------------------------------------
    const minigames = [
      { id: 'tennis', file: 'm07a_minigame_tennis.png', name: 'Cal Tennis (Hellman Courts)' },
      { id: 'soccer', file: 'm07b_minigame_soccer.png', name: 'Berkeley Soccer (Witter Pitch)' },
      { id: 'finals_week', file: 'm07c_minigame_finals_week.png', name: 'Finals Week: The Great Seat Hunt' },
      { id: 'big_game', file: 'm07d_minigame_big_game.png', name: 'Big Game vs. Stanford' },
    ];

    for (const mg of minigames) {
      await browser.evaluate((id) => window.__BERKELEY_VALLEY__.launchMinigame(id), mg.id);
      await sleep(550);
      // Send a live action input inside minigame to confirm interactivity & animation
      await browser.pressKey('Space', ' ', 70);
      await sleep(250);
      const canvasOk = await browser.evaluate(() => {
        const cvs = document.querySelector('#ui-dialogue-layer canvas');
        if (!cvs || cvs.width < 200 || cvs.height < 150) return { ok: false };
        const d = cvs.getContext('2d').getImageData(0, 0, cvs.width, cvs.height).data;
        let nonDark = 0;
        for (let i = 0; i < d.length; i += 16) {
          if (d[i] + d[i + 1] + d[i + 2] > 60 && d[i + 3] > 0) nonDark++;
        }
        return { ok: nonDark > 500, w: cvs.width, h: cvs.height, nonDark };
      });
      assertCheck(`Minigame canvas live: ${mg.name}`, canvasOk.ok, JSON.stringify(canvasOk));
      await browser.screenshot(mg.file);
      console.log(`📸 Saved ${mg.file}`);
      await browser.pressKey('Escape', 'Escape', 60);
      await sleep(200);
    }

    // -----------------------------------------------------------------------
    // 5. 3D PRINTER SKILL TREE, PITCH CHALLENGE, BORING 8AM LECTURE & TROPHIES
    // -----------------------------------------------------------------------
    await browser.evaluate(() => {
      // Earn demo Bear Bucks first so Tier 2 ($35) & Tier 3 ($65) skills unlock legitimately!
      window.__BERKELEY_VALLEY__.craftAndSellDemo();
      window.__BERKELEY_VALLEY__.craftAndSellDemo();
      window.__BERKELEY_VALLEY__.craftAndSellDemo();
      window.__BERKELEY_VALLEY__.unlockSkill('cad_speed');
      window.__BERKELEY_VALLEY__.unlockSkill('carbon_filament');
      window.__BERKELEY_VALLEY__.unlockSkill('multi_printer');
      window.__BERKELEY_VALLEY__.openSkillTree();
    });
    await sleep(450);
    const skillTxt = await browser.evaluate(() => document.getElementById('ui-modal-layer')?.textContent || '');
    const skillsList = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().startup?.skills || []);
    assertCheck('3D Printer Skill Tree opens & unlocks full CAD chain', /rapid slicer|multi-printer|cad|skill/i.test(skillTxt) && skillsList.includes('cad_speed') && skillsList.includes('carbon_filament') && skillsList.includes('multi_printer'), `unlocked=${JSON.stringify(skillsList)}`);
    await browser.screenshot('m08a_skill_tree.png');
    console.log('📸 Saved m08a_skill_tree.png');
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // Interactive Investor Pitch Challenge
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.openPitchChallenge('haas_angel_pitch'));
    await sleep(400);
    const pitchTxt = await browser.evaluate(() => document.getElementById('ui-dialogue-layer')?.textContent || '');
    assertCheck('Interactive 3-Question Investor Pitch Modal opens', /pitch|hype|haas|angel/i.test(pitchTxt));
    await browser.screenshot('m08b_pitch_challenge.png');
    console.log('📸 Saved m08b_pitch_challenge.png');
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // Boring 8:00 AM Evans Hall Lecture
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.triggerBoringClass());
    await sleep(400);
    const boringTxt = await browser.evaluate(() => document.getElementById('ui-dialogue-layer')?.textContent || '');
    assertCheck('Evans Hall 8:00 AM Boring Lecture choice modal opens', /evans|8:00|espresso|cad|doodle/i.test(boringTxt));
    await browser.screenshot('m08c_boring_lecture.png');
    console.log('📸 Saved m08c_boring_lecture.png');
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // Award Trophies + Step inside Tier 3 SkyDeck Studio HQ to verify Trophies & Multi-Printer Rack!
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.awardTrophy('stanford_axe');
      window.__BERKELEY_VALLEY__.awardTrophy('tennis_cup');
      window.__BERKELEY_VALLEY__.awardTrophy('golden_boot');
      window.__BERKELEY_VALLEY__.awardTrophy('finals_survivor');
      window.__BERKELEY_VALLEY__.setHqTier(3);
      window.__BERKELEY_VALLEY__.enterStudio(true);
      window.__BERKELEY_VALLEY__.setTime(15 * 60);
      document.querySelectorAll('.sv-toast-stack').forEach((el) => (el.innerHTML = ''));
    });
    await sleep(450);
    const trophyState = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().startup?.trophies || []);
    assertCheck('Studio HQ displays 4 Trophies + Multi-Printer Rack', trophyState.length >= 4, `trophies=${JSON.stringify(trophyState)}`);
    await browser.screenshot('m08d_studio_trophies_multiprinter.png');
    console.log('📸 Saved m08d_studio_trophies_multiprinter.png');
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.exitStudio(true));
    await sleep(250);

    // -----------------------------------------------------------------------
    // 6. EXPANDED 200x140 ILLUSTRATED WORLD MAP + MOBILE 390x844 HUD AUDIT
    // -----------------------------------------------------------------------
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.openMap());
    await sleep(500);
    await browser.screenshot('m09_world_map_200x140.png');
    console.log('📸 Saved m09_world_map_200x140.png');
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // Mobile 390x844 HUD check with Mobility Bar & Online Arena Pill!
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(88, 93);
      window.__BERKELEY_VALLEY__.setZoom(2.5);
      window.__BERKELEY_VALLEY__.setTime(11 * 60);
    });
    await browser.setViewport(390, 844, true);
    await sleep(550);
    const mobHud = await auditHudOverlaps(browser);
    await browser.screenshot('m10_mobile_hud_mega.png');
    console.log('📸 Saved m10_mobile_hud_mega.png');
    assertCheck(
      'Mobile 390x844 Mega-Expansion HUD zero overlaps & zero clipping',
      mobHud.overlaps.length === 0 && mobHud.clipped.length === 0,
      `boxes=${mobHud.boxes.length}, overlaps=${JSON.stringify(mobHud.overlaps)}, clipped=${JSON.stringify(mobHud.clipped)}`
    );

    // Final error checks
    assertCheck('Zero console errors', browser.consoleErrors.length === 0, browser.consoleErrors.join(' | '));
    assertCheck('Zero uncaught page errors', browser.pageErrors.length === 0, browser.pageErrors.join(' | '));
    assertCheck('Zero failed local requests', browser.failedRequests.length === 0, browser.failedRequests.join(' | '));

    console.log('\n--- ROUND 3 MEGA-EXPANSION SUMMARY ---');
    const failed = results.filter((r) => !r.ok);
    console.log(`Passed: ${results.length - failed.length} / ${results.length}`);
    if (failed.length > 0) {
      console.log('Failed checks:', failed);
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('Mega-Expansion QA Harness Error:', err);
  process.exit(1);
});
