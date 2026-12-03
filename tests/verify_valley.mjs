#!/usr/bin/env node
// Comprehensive Headless Chrome CDP Verification & Visual QA Suite for Berkeley Valley.
// Exclusively owned by `verifier`. Tests against Vite dev server on port 5220 (or custom URL).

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
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p)) || null;
}

async function launchChrome(width = 1280, height = 720) {
  const chromePath = findChromeBinary();
  if (!chromePath) throw new Error('Chrome binary not found');

  const debugPort = 9420 + Math.floor(Math.random() * 200);
  const userDataDir = fs.mkdtempSync('/tmp/berkeley-valley-qa-');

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
      const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      const list = await res.json();
      target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (target) break;
    } catch {
      // waiting for CDP
    }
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
  const consoleWarnings = [];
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
    if (msg.method === 'Runtime.consoleAPICalled') {
      const txt = (msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
      if (msg.params?.type === 'error') consoleErrors.push(txt);
      else if (msg.params?.type === 'warning') consoleWarnings.push(txt);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params?.exceptionDetails;
      pageErrors.push(d?.exception?.description || d?.text || 'Uncaught exception');
    } else if (msg.method === 'Network.responseReceived' && msg.params?.response?.status >= 400) {
      const url = msg.params.response.url || '';
      if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
        failedRequests.push(`${msg.params.response.status} ${url}`);
      }
    } else if (msg.method === 'Network.loadingFailed' && !msg.params?.canceled) {
      const errTxt = msg.params?.errorText || 'network error';
      // Ignore external font blocking in offline environments if any
      if (!String(errTxt).includes('ERR_INTERNET_DISCONNECTED')) {
        failedRequests.push(`FAILED ${errTxt}`);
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
    const res = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res?.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'Eval error');
    }
    return res?.result?.value;
  }

  async function pressKey(code, key = null, holdMs = 80) {
    const k = key || (code.startsWith('Key') ? code.slice(3).toLowerCase() : code);
    const vk =
      k.length === 1
        ? k.toUpperCase().charCodeAt(0)
        : code === 'Space'
          ? 32
          : code === 'Escape'
            ? 27
            : code === 'Enter'
              ? 13
              : 0;
    await send('Input.dispatchKeyEvent', {
      type: 'keyDown',
      code,
      key: k,
      windowsVirtualKeyCode: vk,
      nativeVirtualKeyCode: vk,
    });
    await sleep(holdMs);
    await send('Input.dispatchKeyEvent', {
      type: 'keyUp',
      code,
      key: k,
      windowsVirtualKeyCode: vk,
      nativeVirtualKeyCode: vk,
    });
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
    try {
      ws.close();
    } catch {}
    try {
      proc.kill('SIGTERM');
    } catch {}
    await sleep(200);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {}
  }

  return {
    send,
    evaluate,
    pressKey,
    screenshot,
    setViewport,
    close,
    consoleErrors,
    consoleWarnings,
    pageErrors,
    failedRequests,
  };
}

const results = [];
function assertCheck(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ` — ${detail}` : ''}`);
}

async function run() {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  const browser = await launchChrome(1280, 720);

  try {
    console.log(`\n🐻 Berkeley Valley QA Suite -> ${TARGET_URL}`);
    await browser.send('Page.navigate', { url: TARGET_URL });

    // Wait for boot
    let booted = false;
    for (let i = 0; i < 60; i++) {
      try {
        booted = await browser.evaluate('Boolean(window.__BERKELEY_VALLEY__ && window.__BERKELEY_VALLEY__.getState)');
        if (booted) break;
      } catch {}
      await sleep(200);
    }
    assertCheck('App boot & QA hook', booted, 'window.__BERKELEY_VALLEY__ ready');
    if (!booted) throw new Error('Failed to boot Berkeley Valley');

    // Wait for fonts & canvas animation to settle
    await browser.evaluate(() => document.fonts ? document.fonts.ready : Promise.resolve());
    await sleep(900);

    // 1. Capture Title Screen
    const initState = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState());
    assertCheck('Title Screen visible on boot', initState.titleVisible === true, `npcCount=${initState.npcCount}, buildings=${initState.buildings.length}, landmarks=${initState.landmarks.length}`);
    assertCheck('Canonical world counts', initState.buildings.length === 73 && initState.landmarks.length === 11 && initState.npcCount === 51 && Boolean(initState.oski), `73 buildings (200x140), 11 landmarks, 51 NPCs, Oski present`);

    await browser.screenshot('01_title.png');
    console.log('📸 Saved 01_title.png');

    // Start Semester via REAL button click on Title Screen
    const clickedStart = await browser.evaluate(() => {
      const btns = [...document.querySelectorAll('#ui-title-layer button')];
      const startBtn = btns.find((b) => /start/i.test(b.textContent || ''));
      if (startBtn) {
        startBtn.click();
        return startBtn.textContent.trim();
      }
      return null;
    });
    await sleep(700);
    // Dismiss Act I Welcome Week Story Intro modal if shown on real Story start
    const hadIntroModal = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().modalOpen);
    if (hadIntroModal) {
      await browser.pressKey('Escape', 'Escape', 60);
      await sleep(250);
    }
    const afterStart = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState());
    assertCheck('Start Semester real click', Boolean(clickedStart) && afterStart.titleVisible === false && afterStart.modalOpen === false, `clicked="${clickedStart}", introShown=${hadIntroModal}, spawn=(${afterStart.player.tx},${afterStart.player.ty})`);

    // Set bright morning California sunshine (10:15 AM) for crisp daytime spawn shot
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.setWeather('sunny');
      window.__BERKELEY_VALLEY__.setTime(10 * 60 + 15);
      window.__BERKELEY_VALLEY__.setZoom(3);
    });
    await sleep(450);

    // 2. Sather Gate Spawn Shot
    await browser.screenshot('02_sather_gate_spawn.png');
    console.log('📸 Saved 02_sather_gate_spawn.png');

    // Test REAL WASD Movement: walk NORTH under Sather Gate and across Strawberry Creek Bridge!
    const beforeMove = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().player);
    await browser.pressKey('KeyW', 'w', 1300);
    await sleep(150);
    const afterNorth = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().player);
    const dyNorth = beforeMove.y - afterNorth.y;
    assertCheck('WASD North through Sather Gate & Bridge', dyNorth >= 60, `y: ${beforeMove.y} -> ${afterNorth.y} (Δ=${dyNorth}px, tile y=${afterNorth.ty})`);

    // Walk East & South slightly to verify multi-axis movement
    await browser.pressKey('KeyD', 'd', 450);
    const afterEast = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().player);
    assertCheck('WASD East movement', afterEast.x - afterNorth.x >= 18, `x: ${afterNorth.x} -> ${afterEast.x}`);

    // 3. True-to-Life Sweeping Oval Memorial Glade, Doe Library, Campanile, South Hall, UC Seal & Lounging Students
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(92, 53);
      window.__BERKELEY_VALLEY__.setZoom(2.0);
      window.__BERKELEY_VALLEY__.setTime(11 * 60 + 30);
      window.__BERKELEY_VALLEY__.setWeather('sunny');
    });
    await sleep(550);
    await browser.screenshot('03_memorial_glade_campanile.png');
    console.log('📸 Saved 03_memorial_glade_campanile.png');

    // 4. Highlighted Downtown Berkeley (BART Plaza, SkyDeck, BAMPFA, HEYTEA, Jupiter, Sliver) + bonus Asha/Marugame
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(20, 61);
      window.__BERKELEY_VALLEY__.setZoom(2.0);
      window.__BERKELEY_VALLEY__.setTime(13 * 60 + 15);
    });
    await sleep(550);
    await browser.screenshot('04_downtown_berkeley.png');
    console.log('📸 Saved 04_downtown_berkeley.png');

    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(19, 43);
      window.__BERKELEY_VALLEY__.setZoom(2.15);
    });
    await sleep(450);
    await browser.screenshot('04b_downtown_asha_marugame.png');
    console.log('📸 Saved 04b_downtown_asha_marugame.png');

    // 5. Southside Food & Culture (Top Dog, Gypsy's, Freehouse, Caffe Strada, Amoeba, Mezzo)
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(108, 114);
      window.__BERKELEY_VALLEY__.setZoom(2.0);
      window.__BERKELEY_VALLEY__.setTime(14 * 60 + 30);
    });
    await sleep(550);
    await browser.screenshot('05_southside_food.png');
    console.log('📸 Saved 05_southside_food.png');

    // 6. East Campus: Haas, Memorial Stadium (emerald field & CAL endzones), Witter Soccer, Bowles Hall
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(164, 56);
      window.__BERKELEY_VALLEY__.setZoom(2.0);
      window.__BERKELEY_VALLEY__.setTime(15 * 60 + 30);
    });
    await sleep(550);
    await browser.screenshot('06_east_campus_stadium_greek.png');
    console.log('📸 Saved 06_east_campus_stadium_greek.png');

    // Bonus 06b: Greek Theatre & Big "C" Charter Hill + VLSB T. rex
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(166, 28);
      window.__BERKELEY_VALLEY__.setZoom(2.0);
    });
    await sleep(450);
    await browser.screenshot('06b_greek_theatre_big_c.png');
    console.log('📸 Saved 06b_greek_theatre_big_c.png');

    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(54, 46);
      window.__BERKELEY_VALLEY__.setZoom(2.1);
    });
    await sleep(450);
    await browser.screenshot('06c_vlsb_eucalyptus.png');
    console.log('📸 Saved 06c_vlsb_eucalyptus.png');

    // 7. Nighttime / Dusk Glowing Lanterns, Doe Windows, South Hall, 4.0 Ball & Campanile Spire!
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(96, 61);
      window.__BERKELEY_VALLEY__.setZoom(2.05);
      window.__BERKELEY_VALLEY__.setTime(21 * 60 + 15);
      window.__BERKELEY_VALLEY__.setWeather('sunny');
    });
    await sleep(750);
    await browser.screenshot('07_golden_hour_night_lights.png');
    console.log('📸 Saved 07_golden_hour_night_lights.png');

    // Bonus 07b: Jupiter Nighttime Firepits & Downtown Glow
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(24, 75);
      window.__BERKELEY_VALLEY__.setZoom(2.5);
      window.__BERKELEY_VALLEY__.setTime(21 * 60 + 30);
    });
    await sleep(600);
    await browser.screenshot('07b_downtown_jupiter_night.png');
    console.log('📸 Saved 07b_downtown_jupiter_night.png');

    // Test [B] 6-Mode Mobility Cycle (walk -> scooter -> bike -> back to walk)
    await browser.pressKey('KeyB', 'b', 80);
    await sleep(150);
    const mob1 = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().player.mobility);
    await browser.pressKey('KeyB', 'b', 80);
    await sleep(150);
    const mob2 = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().player.mobility);
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.setMobility('walk'));
    await sleep(120);
    const mobWalk = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().player.mobility);
    assertCheck('[B] Mobility cycle (walk -> scooter -> bike)', mob1 === 'scooter' && mob2 === 'bike' && mobWalk === 'walk', `mob1=${mob1}, mob2=${mob2}, reset=${mobWalk}`);

    // --- Interactive [E] Tests: Landmarks, Shops, NPCs ---
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.setTime(11 * 60);
      window.__BERKELEY_VALLEY__.setZoom(3);
    });

    // Test Landmark [E] on 4.0 Ball
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.teleport('four_oh_ball'));
    await sleep(250);
    await browser.pressKey('KeyE', 'e', 80);
    await sleep(300);
    const afterFourOh = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState());
    assertCheck('[E] Interact on 4.0 Ball', afterFourOh.gameState.fourOhBlessed === true, `fourOhBlessed=${afterFourOh.gameState.fourOhBlessed}, gpa=${afterFourOh.gameState.gpa}`);
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(150);

    // Test Landmark [E] on Doe Library
    const gpaBeforeDoe = afterFourOh.gameState.gpa;
    const creditsBeforeDoe = afterFourOh.gameState.credits;
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.teleport('doe_library'));
    await sleep(250);
    await browser.pressKey('KeyE', 'e', 80);
    await sleep(300);
    const afterDoe = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState());
    assertCheck('[E] Interact on Doe Library', afterDoe.gameState.credits > creditsBeforeDoe || afterDoe.gameState.gpa > gpaBeforeDoe || afterDoe.modalOpen, `credits: ${creditsBeforeDoe}->${afterDoe.gameState.credits}, gpa: ${gpaBeforeDoe}->${afterDoe.gameState.gpa}`);
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(150);

    // Test Shop [E] on Top Dog + Buy Item
    const bucksBeforeShop = afterDoe.gameState.bucks;
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.teleport('top_dog'));
    await sleep(250);
    await browser.pressKey('KeyE', 'e', 80);
    await sleep(350);
    const shopOpenCheck = await browser.evaluate(() => {
      const layer = document.getElementById('ui-dialogue-layer');
      const text = layer?.textContent || '';
      return /top dog/i.test(text);
    });
    await browser.screenshot('10b_shop_top_dog.png');
    console.log('📸 Saved 10b_shop_top_dog.png');

    const boughtItem = await browser.evaluate(() => {
      const btns = [...document.querySelectorAll('#ui-dialogue-layer button')];
      const buyBtn = btns.find((b) => /buy|\$/i.test(b.textContent || '') && !b.disabled);
      if (buyBtn) {
        buyBtn.click();
        return buyBtn.textContent.trim();
      }
      return null;
    });
    await sleep(250);
    const afterShopState = await browser.evaluate(() => {
      const st = window.__BERKELEY_VALLEY__.getState().gameState;
      const filledSlots = [...document.querySelectorAll('.sv-hotbar .sv-slot canvas')].length;
      return { bucks: st.bucks, credits: st.credits, filledSlots };
    });
    // Buying Top Dog Garlic Frank (-$8) also completes "Late-Night Top Dog Run" (+$12, +10 Cr -> net +$4)
    const purchasedOk =
      afterShopState.filledSlots >= 3 &&
      (afterShopState.bucks !== bucksBeforeShop || afterShopState.credits > afterDoe.gameState.credits);
    assertCheck(
      '[E] Top Dog shop open & buy',
      shopOpenCheck && Boolean(boughtItem) && purchasedOk,
      `shopOpen=${shopOpenCheck}, bought="${boughtItem}", hotbarItems=${afterShopState.filledSlots}, bucks: ${bucksBeforeShop}->${afterShopState.bucks} (incl. quest reward)`
    );
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(150);

    // Test Shop [E] on Asha Tea House
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.teleport('asha_tea'));
    await sleep(250);
    await browser.pressKey('KeyE', 'e', 80);
    await sleep(300);
    const ashaOpen = await browser.evaluate(() => /asha/i.test(document.getElementById('ui-dialogue-layer')?.textContent || ''));
    assertCheck('[E] Asha Tea House shop opens', ashaOpen, `ashaOpen=${ashaOpen}`);
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(150);

    // 8. NPC Stardew Dialogue Box with Pixel Portrait & Friendship Hearts
    const npcOpened = await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.setZoom(3);
      return window.__BERKELEY_VALLEY__.openNpcDialogue();
    });
    await sleep(1150);
    const portraitNonEmpty = await browser.evaluate(() => {
      const cvs = document.querySelector('#ui-dialogue-layer canvas');
      if (!cvs) return false;
      const ctx = cvs.getContext('2d');
      const d = ctx.getImageData(0, 0, cvs.width, cvs.height).data;
      let nonZero = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 0) nonZero++;
      return nonZero > 50;
    });
    assertCheck('NPC Dialogue & Pixel Portrait rendered', Boolean(npcOpened) && portraitNonEmpty, `npcId=${npcOpened}, portraitNonEmpty=${portraitNonEmpty}`);
    await browser.screenshot('08_dialogue_and_map.png');
    console.log('📸 Saved 08_dialogue_and_map.png');
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // 9. Illustrated World Map via [M] Key
    await browser.pressKey('KeyM', 'm', 80);
    await sleep(500);
    const mapOpenCheck = await browser.evaluate(() => {
      const cvs = document.querySelector('#ui-modal-layer canvas');
      return Boolean(cvs && cvs.width > 100 && cvs.height > 100);
    });
    assertCheck('[M] Illustrated World Map opens', mapOpenCheck, 'canvas rendered in modal layer');
    await browser.screenshot('09_world_map.png');
    console.log('📸 Saved 09_world_map.png');
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // 10. Student Journal via [J] Key
    await browser.pressKey('KeyJ', 'j', 80);
    await sleep(450);
    const journalOpen = await browser.evaluate(() => {
      const txt = document.getElementById('ui-modal-layer')?.textContent || '';
      return /milestone|quest|journal|proof of concept/i.test(txt);
    });
    assertCheck('[J] Student Journal opens', journalOpen, 'Milestones/Quests journal visible');
    await browser.screenshot('10_journal_diploma.png');
    console.log('📸 Saved 10_journal_diploma.png');

    // Also inspect Friends tab & Graduation Diploma modal!
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.openJournal('friends'));
    await sleep(400);
    await browser.screenshot('10c_journal_friends.png');
    console.log('📸 Saved 10c_journal_friends.png');

    await browser.evaluate(() => window.__BERKELEY_VALLEY__.openDiploma());
    await sleep(450);
    await browser.screenshot('10d_diploma.png');
    console.log('📸 Saved 10d_diploma.png');
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // 11. Mobile Viewport Layout Verification (390x844)
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(88, 93);
      window.__BERKELEY_VALLEY__.setZoom(2.5);
      window.__BERKELEY_VALLEY__.setTime(10 * 60 + 30);
    });
    await browser.setViewport(390, 844, true);
    await sleep(600);

    const mobileAudit = await browser.evaluate(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const hudRoot = document.querySelector('#ui-hud-layer .sv-hud-root');
      if (!hudRoot) return { ok: false, reason: 'no hud root', boxes: [], overlaps: [], clipped: [] };
      const selectors = [
        '.sv-hud-topleft',
        '.sv-hud-topright',
        '.sv-zone-banner',
        '.sv-hud-meters',
        '.sv-hotbar-wrap',
        '.sv-joystick-base',
        '.sv-touch-btns',
      ];
      const boxes = [];
      for (const sel of selectors) {
        const el = hudRoot.querySelector(sel);
        if (!el) continue;
        const st = getComputedStyle(el);
        const parentSt = el.parentElement ? getComputedStyle(el.parentElement) : null;
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.05) continue;
        if (parentSt && (parentSt.display === 'none' || parentSt.visibility === 'hidden')) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 10 || r.height < 10) continue;
        boxes.push({
          cls: sel,
          left: Math.round(r.left),
          top: Math.round(r.top),
          right: Math.round(r.right),
          bottom: Math.round(r.bottom),
          w: Math.round(r.width),
          h: Math.round(r.height),
        });
      }
      const overlaps = [];
      const clipped = [];
      for (const b of boxes) {
        if (b.left < -2 || b.top < -2 || b.right > vw + 2 || b.bottom > vh + 2) {
          clipped.push(b);
        }
      }
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ox > 4 && oy > 4) {
            overlaps.push({ a: a.cls, b: b.cls, ox, oy });
          }
        }
      }
      return { vw, vh, boxes, overlaps, clipped };
    });
    await browser.screenshot('11_mobile_hud.png');
    console.log('📸 Saved 11_mobile_hud.png');
    assertCheck(
      'Mobile 390x844 HUD zero overlaps & zero clipping',
      mobileAudit.overlaps.length === 0 && mobileAudit.clipped.length === 0,
      `boxes=${mobileAudit.boxes.length}, overlaps=${JSON.stringify(mobileAudit.overlaps)}, clipped=${JSON.stringify(mobileAudit.clipped)}`
    );

    // Final error checks
    assertCheck('Zero console errors', browser.consoleErrors.length === 0, browser.consoleErrors.join(' | '));
    assertCheck('Zero uncaught page errors', browser.pageErrors.length === 0, browser.pageErrors.join(' | '));
    assertCheck('Zero failed local requests', browser.failedRequests.length === 0, browser.failedRequests.join(' | '));

    console.log('\n--- SUMMARY ---');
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
  console.error('QA Harness Error:', err);
  process.exit(1);
});
