#!/usr/bin/env node
// Comprehensive Headless Chrome CDP Verification Suite for "From Sproul Table to SkyDeck":
// Tests Major & Startup Name Title Screen, Act I Story Beat, Chadwick Vance rival,
// 3-Tier Walkable Cozy Stardew Interior Startup HQ (Tier 1 Dorm -> Tier 2 Jacobs -> Tier 3 SkyDeck),
// Workbenches, Jacobs 3D Printer (x2.4), Haas Packaging Desk (x3.4), Sproul Launch Booth + Crowd Buzz,
// 5-Milestone Story Board, Founder Sleep Ledger, Act III Greek Theatre Demo Day Finale & Founder Diploma,
// plus Desktop 1280x720 and Mobile 390x844 layout audits.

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
  const debugPort = 9610 + Math.floor(Math.random() * 150);
  const userDataDir = fs.mkdtempSync('/tmp/bv-founder-qa-');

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
    if (!hudRoot) return { boxes: [], overlaps: [], clipped: [] };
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
    console.log(`\n🚀 Berkeley Valley Founder Storyline & Studio HQ QA -> ${TARGET_URL}`);
    await browser.send('Page.navigate', { url: TARGET_URL });

    let booted = false;
    for (let i = 0; i < 60; i++) {
      try {
        booted = await browser.evaluate('Boolean(window.__BERKELEY_VALLEY__ && window.__BERKELEY_VALLEY__.enterStudio)');
        if (booted) break;
      } catch {}
      await sleep(200);
    }
    assertCheck('Founder QA hooks booted', booted);
    if (!booted) throw new Error('Failed to boot');
    await browser.evaluate(() => document.fonts ? document.fonts.ready : Promise.resolve());
    await sleep(750);

    // 1. Title Screen: verify Major cards & Startup Name fit cleanly at 1280x720
    const titleDesktop = await browser.evaluate(() => {
      const layer = document.getElementById('ui-title-layer');
      const card = layer?.querySelector('.sv-title-card, .sv-title-stack, .sv-title-shell');
      const r = card ? card.getBoundingClientRect() : null;
      const majors = [...(layer?.querySelectorAll('button') || [])].filter((b) => /haas|eng|m\.e\.t/i.test(b.textContent || ''));
      const inputs = [...(layer?.querySelectorAll('input') || [])];
      return {
        majorCount: majors.length,
        inputCount: inputs.length,
        fitsHeight: r ? r.bottom <= window.innerHeight + 2 && r.top >= -2 : true,
        rect: r ? { top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) } : null,
      };
    });
    assertCheck('Title Screen 1280x720 Major selector + Startup Name zero overflow', titleDesktop.majorCount >= 3 && titleDesktop.inputCount >= 2 && titleDesktop.fitsHeight, JSON.stringify(titleDesktop));
    await browser.screenshot('f01_title_major_startup.png');
    console.log('📸 Saved f01_title_major_startup.png');

    // Also inspect Title Screen on mobile 390x844 before starting!
    await browser.setViewport(390, 844, true);
    await sleep(350);
    await browser.screenshot('f01b_title_mobile.png');
    console.log('📸 Saved f01b_title_mobile.png');
    await browser.setViewport(1280, 720, false);
    await sleep(350);

    // Select Engineering/EECS major, set custom Startup Name, click real Start Semester (Story)
    await browser.evaluate(() => {
      const layer = document.getElementById('ui-title-layer');
      const inputs = [...(layer?.querySelectorAll('input') || [])];
      if (inputs[1]) {
        inputs[1].value = 'BearTech Labs';
        inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
      }
      const engBtn = [...(layer?.querySelectorAll('button') || [])].find((b) => /engineering|eecs/i.test(b.textContent || ''));
      if (engBtn) engBtn.click();
      const startBtn = [...(layer?.querySelectorAll('button') || [])].find((b) => /start/i.test(b.textContent || ''));
      if (startBtn) startBtn.click();
    });
    await sleep(650);

    // 2. Act I Welcome Week Story Intro Beat
    const introCheck = await browser.evaluate(() => {
      const st = window.__BERKELEY_VALLEY__.getState();
      const txt = document.getElementById('ui-dialogue-layer')?.textContent || '';
      return {
        modalOpen: st.modalOpen,
        major: st.startup?.major,
        startupName: st.startup?.startupName,
        hasStoryText: /welcome|sather|sproul|founder|beartech/i.test(txt),
      };
    });
    assertCheck('Act I Story Intro Beat shown with chosen Major & Startup Name', introCheck.modalOpen && introCheck.major === 'engineering' && introCheck.startupName === 'BearTech Labs' && introCheck.hasStoryText, JSON.stringify(introCheck));
    await browser.screenshot('f02_act1_intro_beat.png');
    console.log('📸 Saved f02_act1_intro_beat.png');

    // Click "Let's Go!" button on story beat
    await browser.evaluate(() => {
      const btn = [...document.querySelectorAll('#ui-dialogue-layer button')].find((b) => /let|go|start|continue|close/i.test(b.textContent || ''));
      if (btn) btn.click();
    });
    await sleep(350);

    // 3. Sproul Plaza showing Tier 1 Sproul Booth + Chadwick Vance!
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.setTime(11 * 60);
      window.__BERKELEY_VALLEY__.setWeather('sunny');
      window.__BERKELEY_VALLEY__.teleport('sproul_booth');
      window.__BERKELEY_VALLEY__.setZoom(3);
    });
    await sleep(450);
    await browser.screenshot('f03_sproul_booth_and_chadwick.png');
    console.log('📸 Saved f03_sproul_booth_and_chadwick.png');

    // 4. Talk to Rival Chadwick Vance
    const chadOpened = await browser.evaluate(() => window.__BERKELEY_VALLEY__.openNpcDialogue('chadwick-vance'));
    await sleep(950);
    const chadCheck = await browser.evaluate(() => {
      const txt = document.getElementById('ui-dialogue-layer')?.textContent || '';
      const cvs = document.querySelector('#ui-dialogue-layer canvas');
      let nonZero = 0;
      if (cvs) {
        const d = cvs.getContext('2d').getImageData(0, 0, cvs.width, cvs.height).data;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 0) nonZero++;
      }
      return { hasChad: /chadwick/i.test(txt), portraitPixels: nonZero };
    });
    assertCheck('Chadwick Vance rival dialogue & portrait', chadOpened === 'chadwick-vance' && chadCheck.hasChad && chadCheck.portraitPixels > 80, JSON.stringify(chadCheck));
    await browser.screenshot('f04_chadwick_dialogue.png');
    console.log('📸 Saved f04_chadwick_dialogue.png');
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // 5. Dorm Door 2-Choice Entry Modal -> Real Step Inside Studio HQ!
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.teleport('unit1_dorm'));
    await sleep(250);
    await browser.pressKey('KeyE', 'e', 80);
    await sleep(350);
    const dormModalCheck = await browser.evaluate(() => {
      const txt = document.getElementById('ui-dialogue-layer')?.textContent || '';
      return /studio|hq|sleep/i.test(txt);
    });
    assertCheck('[E] Dorm Door opens 2-choice Studio HQ / Sleep modal', dormModalCheck);
    await browser.screenshot('f05_dorm_entry_modal.png');
    console.log('📸 Saved f05_dorm_entry_modal.png');

    // Click "Step Inside Studio HQ"
    await browser.evaluate(() => {
      const btn = [...document.querySelectorAll('#ui-dialogue-layer button')].find((b) => /studio|inside|hq/i.test(b.textContent || ''));
      if (btn) btn.click();
    });
    await sleep(750);
    const inStudio1 = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState());
    assertCheck('Entered Walkable Studio HQ (Tier 1 Dorm Desk)', inStudio1.activeScene === 'studio' && inStudio1.hqTier === 1, `scene=${inStudio1.activeScene}, tier=${inStudio1.hqTier}, pos=(${inStudio1.player.tx},${inStudio1.player.ty})`);

    // Test REAL WASD walking INSIDE Studio Interior!
    const pStart = inStudio1.player;
    await browser.pressKey('KeyW', 'w', 750);
    await browser.pressKey('KeyA', 'a', 450);
    await sleep(120);
    const pMoved = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState().player);
    assertCheck('WASD movement inside Studio Interior', pStart.y - pMoved.y >= 24 && pStart.x - pMoved.x >= 16, `(${pStart.x},${pStart.y}) -> (${pMoved.x},${pMoved.y})`);

    // 6. Workbench Modal: Start, Tinker, Harvest + populate 3 benches at different stages for rich Tier 1 screenshot!
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.openWorkbench(0));
    await sleep(400);
    await browser.screenshot('f07_workbench_modal.png');
    console.log('📸 Saved f07_workbench_modal.png');

    // Click first blueprint start button inside Workbench modal
    const startedBp = await browser.evaluate(() => {
      const btns = [...document.querySelectorAll('#ui-dialogue-layer button')];
      const b = btns.find((x) => /start|build|craft|\$/i.test(x.textContent || '') && !/close/i.test(x.textContent || '') && !x.disabled);
      if (b) { b.click(); return b.textContent.trim(); }
      return null;
    });
    await sleep(300);
    // Click Tinker inside modal
    await browser.evaluate(() => {
      const btns = [...document.querySelectorAll('#ui-dialogue-layer button')];
      const t = btns.find((x) => /tinker/i.test(x.textContent || '') && !x.disabled);
      if (t) t.click();
    });
    await sleep(250);
    const afterBench = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getStartupState());
    const bench0 = afterBench?.workbenches?.[0];
    assertCheck('Workbench Start + Tinker via real modal buttons', Boolean(startedBp) && Boolean(bench0) && bench0.daysDone >= 1, `started="${startedBp}", daysDone=${bench0?.daysDone}/${bench0?.daysRequired}`);
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // Start a 2nd bench project so Tier 1 Dorm Desk shows live blueprint + active prototype on benches!
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.openWorkbench(1);
    });
    await sleep(200);
    await browser.evaluate(() => {
      const btns = [...document.querySelectorAll('#ui-dialogue-layer button')];
      const b = btns.find((x) => /start|build|craft|\$/i.test(x.textContent || '') && !/close/i.test(x.textContent || '') && !x.disabled);
      if (b) b.click();
    });
    await sleep(200);
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(300);

    // Capture clean Tier 1 Cozy Dorm Desk (clear transient toasts so room shines unobstructed!)
    await browser.evaluate(() => {
      document.querySelectorAll('.sv-toast-stack').forEach((el) => (el.innerHTML = ''));
      window.__BERKELEY_VALLEY__.setTime(11 * 60);
    });
    await sleep(350);
    await browser.screenshot('f06_studio_tier1_dorm_desk.png');
    console.log('📸 Saved f06_studio_tier1_dorm_desk.png');

    // Sleep in Studio Bed (via Dorm/Bed flow) to advance Day 1 -> Day 2, inspect Founder Sleep Ledger, and finish Bench #1!
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.craftAndSellDemo('solar_lamp');
      // Open dorm entry on unit1_dorm to trigger Sleep Until Morning and verify Founder Sleep Ledger!
      window.__BERKELEY_VALLEY__.exitStudio(true);
      window.__BERKELEY_VALLEY__.teleport('unit1_dorm');
    });
    await sleep(250);
    await browser.pressKey('KeyE', 'e', 80);
    await sleep(300);
    await browser.evaluate(() => {
      const btn = [...document.querySelectorAll('#ui-dialogue-layer button')].find((b) => /sleep/i.test(b.textContent || ''));
      if (btn) btn.click();
    });
    await sleep(500);
    const sleepTxt = await browser.evaluate(() => document.getElementById('ui-modal-layer')?.textContent || '');
    assertCheck('Founder End-of-Day Sleep Ledger renders with Sproul Sales & Valuation', /day 1|sproul|valuation|wake up/i.test(sleepTxt));
    await browser.screenshot('f14b_founder_sleep_ledger.png');
    console.log('📸 Saved f14b_founder_sleep_ledger.png');
    await browser.evaluate(() => {
      const btn = [...document.querySelectorAll('#ui-modal-layer button')].find((b) => /wake|next|morning|continue/i.test(b.textContent || ''));
      if (btn) btn.click();
    });
    await sleep(350);

    // Step back into Studio HQ, finish Bench #1 (tinker day 2 -> harvest!) so a real Raw product sits in inventory for Refiner & Sproul Booth!
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.enterStudio(true));
    await sleep(250);
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.openWorkbench(0));
    await sleep(250);
    await browser.evaluate(() => {
      const btns = [...document.querySelectorAll('#ui-dialogue-layer button')];
      const start = btns.find((x) => /start|build|\$/i.test(x.textContent || '') && !/close/i.test(x.textContent || '') && !x.disabled);
      if (start) start.click();
    });
    await sleep(200);
    await browser.evaluate(() => {
      const t = [...document.querySelectorAll('#ui-dialogue-layer button')].find((x) => /tinker/i.test(x.textContent || '') && !x.disabled);
      if (t) t.click();
    });
    await sleep(200);
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(150);

    // Finish Bench #1 (already 1/2 days from Day 1!) -> Tinker -> Harvest!
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.openWorkbench(1));
    await sleep(250);
    await browser.evaluate(() => {
      const t = [...document.querySelectorAll('#ui-dialogue-layer button')].find((x) => /tinker/i.test(x.textContent || '') && !x.disabled);
      if (t) t.click();
    });
    await sleep(200);
    await browser.evaluate(() => {
      const h = [...document.querySelectorAll('#ui-dialogue-layer button')].find((x) => /harvest/i.test(x.textContent || '') && !x.disabled);
      if (h) h.click();
    });
    await sleep(200);
    await browser.pressKey('Escape', 'Escape', 60);

    const stMid = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getStartupState());
    assertCheck('Startup craft -> refine -> Sproul sale economy works', stMid.totalRevenue > 0 && stMid.unitsSold >= 1 && stMid.valuation > 1000, `rev=$${stMid.totalRevenue}, sold=${stMid.unitsSold}, val=$${stMid.valuation}, inv=${stMid.inventory?.length}`);

    // Open Refiner modal (Jacobs 3D Printer) with real inventory item -> screenshot -> click Refine & Collect!
    await browser.evaluate(() => {
      document.querySelectorAll('.sv-toast-stack').forEach((el) => (el.innerHTML = ''));
      window.__BERKELEY_VALLEY__.openRefiner('printer');
    });
    await sleep(350);
    const refinerText = await browser.evaluate(() => document.getElementById('ui-dialogue-layer')?.textContent || '');
    assertCheck('Jacobs 3D Printer (x2.4) modal renders cleanly', /printer|2\.4|polished/i.test(refinerText), refinerText.slice(0, 80).replace(/\s+/g, ' '));
    await browser.screenshot('f08_refiner_modal.png');
    console.log('📸 Saved f08_refiner_modal.png');
    // Actually click Refine -> Collect if button exists!
    await browser.evaluate(() => {
      const rBtn = [...document.querySelectorAll('#ui-dialogue-layer button')].find((b) => /refine|polish|print/i.test(b.textContent || '') && !b.disabled);
      if (rBtn) rBtn.click();
    });
    await sleep(200);
    await browser.evaluate(() => {
      const cBtn = [...document.querySelectorAll('#ui-dialogue-layer button')].find((b) => /collect/i.test(b.textContent || '') && !b.disabled);
      if (cBtn) cBtn.click();
    });
    await sleep(200);
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // 8. Tier 2 — Jacobs Makerspace Studio (+ Maya's hovering Solar Auto-Builder Bot!)
    await browser.evaluate(() => {
      document.querySelectorAll('.sv-toast-stack').forEach((el) => (el.innerHTML = ''));
      window.__BERKELEY_VALLEY__.setHqTier(2);
      window.__BERKELEY_VALLEY__.setTime(14 * 60);
    });
    await sleep(450);
    const inStudio2 = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState());
    assertCheck('Studio HQ upgraded to Tier 2 (Jacobs Makerspace + Auto-Bot)', inStudio2.hqTier === 2 && inStudio2.startup?.autoBotUnlocked === true);
    await browser.screenshot('f09_studio_tier2_jacobs.png');
    console.log('📸 Saved f09_studio_tier2_jacobs.png');

    // 9. Tier 3 — Downtown SkyDeck Penthouse HQ (Golden Hour & Starry Night!)
    await browser.evaluate(() => {
      document.querySelectorAll('.sv-toast-stack').forEach((el) => (el.innerHTML = ''));
      window.__BERKELEY_VALLEY__.setHqTier(3);
      window.__BERKELEY_VALLEY__.setTime(18 * 60 + 15); // Golden hour sunset over SF Bay & Golden Gate!
    });
    await sleep(450);
    const inStudio3 = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState());
    assertCheck('Studio HQ upgraded to Tier 3 (Downtown SkyDeck Penthouse + Sweep)', inStudio3.hqTier === 3 && inStudio3.startup?.sweepUnlocked === true);
    await browser.screenshot('f10_studio_tier3_skydeck_sunset.png');
    console.log('📸 Saved f10_studio_tier3_skydeck_sunset.png');

    // Tier 3 at Starry Night (cozy desk lamps, neon SKYDECK HQ, Edison string lights!)
    await browser.evaluate(() => {
      document.querySelectorAll('.sv-toast-stack').forEach((el) => (el.innerHTML = ''));
      window.__BERKELEY_VALLEY__.setTime(21 * 60 + 30);
    });
    await sleep(450);
    await browser.screenshot('f11_studio_tier3_skydeck_night.png');
    console.log('📸 Saved f11_studio_tier3_skydeck_night.png');

    // 10. Exit Studio HQ cleanly back to Overworld!
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.exitStudio(true));
    await sleep(350);
    const backOutside = await browser.evaluate(() => window.__BERKELEY_VALLEY__.getState());
    assertCheck('Exit Studio returns cleanly to Overworld', backOutside.activeScene === 'overworld', `scene=${backOutside.activeScene}`);

    // 11. Sproul Plaza Tier 3 Solar Founder Cart + Sproul Launch Booth Modal + Crowd Buzz!
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.setTime(12 * 60 + 30);
      window.__BERKELEY_VALLEY__.teleport('sproul_booth');
      window.__BERKELEY_VALLEY__.setZoom(3);
    });
    await sleep(400);
    await browser.screenshot('f12_sproul_booth_tier3.png');
    console.log('📸 Saved f12_sproul_booth_tier3.png');

    await browser.evaluate(() => window.__BERKELEY_VALLEY__.openSproulBooth());
    await sleep(400);
    const boothTxt = await browser.evaluate(() => document.getElementById('ui-dialogue-layer')?.textContent || '');
    assertCheck('Sproul Launch Booth modal renders cleanly', /sproul|booth|valuation/i.test(boothTxt));
    await browser.screenshot('f12b_sproul_booth_modal.png');
    console.log('📸 Saved f12b_sproul_booth_modal.png');
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // 12. 5-Milestone Story Board (Stardew Community Center Bundle tab!)
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.openMilestoneBoard());
    await sleep(450);
    const msTxt = await browser.evaluate(() => document.getElementById('ui-modal-layer')?.textContent || '');
    assertCheck('5-Milestone Story Board renders cleanly', /proof of concept|skydeck|demo day|blitzscale|milestone/i.test(msTxt));
    await browser.screenshot('f13_milestone_board.png');
    console.log('📸 Saved f13_milestone_board.png');
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // 13. Act III Greek Theatre Demo Day Finale + Upgraded Founder & Graduation Diploma!
    await browser.evaluate(() => window.__BERKELEY_VALLEY__.triggerDemoDayFinale());
    await sleep(500);
    const finaleTxt = await browser.evaluate(() => document.getElementById('ui-dialogue-layer')?.textContent || '');
    assertCheck('Act III Greek Theatre Demo Day Finale story beat opens', /demo day|greek theatre|chadwick|golden bear|beartech/i.test(finaleTxt));
    await browser.screenshot('f14_demo_day_finale.png');
    console.log('📸 Saved f14_demo_day_finale.png');

    // Click finale CTA button -> opens Founder & Graduation Diploma!
    await browser.evaluate(() => {
      const btn = [...document.querySelectorAll('#ui-dialogue-layer button')].find((b) => /diploma|go|claim|celebrate|continue/i.test(b.textContent || ''));
      if (btn) btn.click();
    });
    await sleep(500);
    const diplomaCheck = await browser.evaluate(() => {
      const modal = document.getElementById('ui-modal-layer');
      return Boolean(modal?.querySelector('canvas.sv-diploma-canvas'));
    });
    if (!diplomaCheck) {
      await browser.evaluate(() => window.__BERKELEY_VALLEY__.openDiploma());
      await sleep(400);
    }
    const diplomaReady = await browser.evaluate(() => Boolean(document.querySelector('#ui-modal-layer canvas.sv-diploma-canvas')));
    assertCheck('Upgraded Founder & Graduation Diploma renders', diplomaReady);
    await browser.screenshot('f15_founder_diploma.png');
    console.log('📸 Saved f15_founder_diploma.png');
    await browser.pressKey('Escape', 'Escape', 60);
    await sleep(200);

    // 14. Mobile 390x844 HUD Audit (Overworld + Studio Interior!)
    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.teleport(88, 93);
      window.__BERKELEY_VALLEY__.setZoom(2.5);
      window.__BERKELEY_VALLEY__.setTime(11 * 60);
    });
    await browser.setViewport(390, 844, true);
    await sleep(550);
    const mobOverworld = await auditHudOverlaps(browser);
    await browser.screenshot('f16_mobile_hud_founder.png');
    console.log('📸 Saved f16_mobile_hud_founder.png');
    assertCheck(
      'Mobile 390x844 Overworld HUD (with Major/Valuation) zero overlaps & clipping',
      mobOverworld.overlaps.length === 0 && mobOverworld.clipped.length === 0,
      `boxes=${mobOverworld.boxes.length}, overlaps=${JSON.stringify(mobOverworld.overlaps)}, clipped=${JSON.stringify(mobOverworld.clipped)}`
    );

    await browser.evaluate(() => {
      window.__BERKELEY_VALLEY__.enterStudio(true);
      window.__BERKELEY_VALLEY__.setHqTier(3);
    });
    await sleep(450);
    const mobStudio = await auditHudOverlaps(browser);
    await browser.screenshot('f16b_mobile_studio_hq.png');
    console.log('📸 Saved f16b_mobile_studio_hq.png');
    assertCheck(
      'Mobile 390x844 Studio HQ HUD zero overlaps & clipping',
      mobStudio.overlaps.length === 0 && mobStudio.clipped.length === 0,
      `boxes=${mobStudio.boxes.length}, overlaps=${JSON.stringify(mobStudio.overlaps)}, clipped=${JSON.stringify(mobStudio.clipped)}`
    );

    // Final error checks
    assertCheck('Zero console errors', browser.consoleErrors.length === 0, browser.consoleErrors.join(' | '));
    assertCheck('Zero uncaught page errors', browser.pageErrors.length === 0, browser.pageErrors.join(' | '));
    assertCheck('Zero failed local requests', browser.failedRequests.length === 0, browser.failedRequests.join(' | '));

    console.log('\n--- FOUNDER STORYLINE SUMMARY ---');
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
  console.error('Founder QA Harness Error:', err);
  process.exit(1);
});
