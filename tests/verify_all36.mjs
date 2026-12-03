#!/usr/bin/env node
// All-36-Buildings + 6-Lore-Landmarks Photo-Comparison Visual Audit Sweep for Berkeley Valley.
// Captures clean full-window 1280x720 views (in Photo Mode so zero HUD obscures any architecture!)
// covering every single building & micro-landmark across Day and Night.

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

const SHOTS = [
  // Daytime — Every single building & lore landmark across the entire 160x112 world!
  { file: 'v2_01_sather_sproul_mlk.png', tx: 78, ty: 78, zoom: 2.3, mins: 10 * 60 + 30, label: 'Sather Gate, Sproul Hall, MLK Union, Ludwig Fountain' },
  { file: 'v2_02_doe_south_campanile.png', tx: 85, ty: 49, zoom: 2.05, mins: 11 * 60 + 15, label: 'Doe Library, South Hall, Campanile, UC Seal, 4.0 Ball' },
  { file: 'v2_03_wheeler_faculty.png', tx: 96, ty: 64, zoom: 2.25, mins: 11 * 60 + 45, label: 'Wheeler Hall, Faculty Club, Faculty Glade' },
  { file: 'v2_04_moffitt_cvstarr_vlsb.png', tx: 60, ty: 35, zoom: 2.0, mins: 12 * 60 + 15, label: 'VLSB, Moffitt & FSM Cafe, C.V. Starr East Asian Library' },
  { file: 'v2_05_hearst_physics_nl.png', tx: 108, ty: 38, zoom: 2.15, mins: 12 * 60 + 45, label: 'Hearst Mining, Physics Hall, NL Parking' },
  { file: 'v2_06a_northside_west.png', tx: 84, ty: 12, zoom: 2.15, mins: 13 * 60, label: 'La Vals Pizza, Northside Cafe, Soda/Cory/Jacobs' },
  { file: 'v2_06b_founders_foothill.png', tx: 125, ty: 15, zoom: 2.3, mins: 13 * 60 + 15, label: 'Founders Rock & Foothill Student Housing' },
  { file: 'v2_07_stadium_haas.png', tx: 135, ty: 54, zoom: 2.0, mins: 14 * 60, label: 'Haas School of Business & Memorial Stadium' },
  { file: 'v2_08_greek_bigc.png', tx: 138, ty: 28, zoom: 2.1, mins: 14 * 60 + 30, label: 'Hearst Greek Theatre & Big C Charter Hill' },
  { file: 'v2_09_rsf_haas_pavilion.png', tx: 42, ty: 74, zoom: 2.6, mins: 14 * 60 + 45, label: 'RSF & Haas Pavilion' },
  { file: 'v2_10_downtown_north.png', tx: 17, ty: 37, zoom: 2.2, mins: 13 * 60 + 30, label: 'Downtown Asha Tea House, Marugame Udon, HEYTEA' },
  { file: 'v2_11_downtown_south.png', tx: 17, ty: 58, zoom: 2.05, mins: 13 * 60 + 45, label: 'Downtown BART Plaza, Jupiter, Sliver Pizzeria' },
  { file: 'v2_12_southside_shops.png', tx: 86, ty: 91, zoom: 2.1, mins: 15 * 60, label: 'Chicha San Chen, Gypsys, Top Dog, Caffe Strada' },
  { file: 'v2_13a_unit3_blackwell_mezzo.png', tx: 63, ty: 99, zoom: 2.2, mins: 15 * 60 + 15, label: 'Unit 3, Blackwell Hall, Mezzo' },
  { file: 'v2_13b_unit1_unit2_strada.png', tx: 108, ty: 97, zoom: 2.15, mins: 15 * 60 + 30, label: 'Caffe Strada, Unit 1, Unit 2' },
  // Nighttime showcase views
  { file: 'v2_14_night_campus_core.png', tx: 85, ty: 50, zoom: 2.05, mins: 21 * 60 + 15, label: 'Nighttime Doe, South Hall, Campanile, 4.0 Ball' },
  { file: 'v2_15_night_downtown.png', tx: 17, ty: 58, zoom: 2.1, mins: 21 * 60 + 30, label: 'Nighttime BART Plaza, Jupiter Neon & Fire Pit, Sliver' },
  { file: 'v2_16_night_southside.png', tx: 86, ty: 93, zoom: 2.1, mins: 21 * 60 + 45, label: 'Nighttime Chicha, Gypsys, Top Dog, Caffe Strada, Unit 1' },
];

async function run() {
  const chromePath = findChromeBinary();
  if (!chromePath) throw new Error('Chrome not found');
  const debugPort = 9570 + Math.floor(Math.random() * 100);
  const userDataDir = fs.mkdtempSync('/tmp/bv-all36-');
  const proc = spawn(
    chromePath,
    [
      '--headless=new',
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1280,720',
      '--no-first-run',
      '--no-default-browser-check',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--autoplay-policy=no-user-gesture-required',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let ws;
  const errors = [];
  try {
    let target;
    for (let i = 0; i < 60; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
        target = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (target) break;
      } catch {}
      await sleep(150);
    }
    if (!target) throw new Error('Chrome CDP failed');
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true });
      ws.addEventListener('error', rej, { once: true });
    });

    let msgId = 1;
    const pending = new Map();
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && pending.has(m.id)) {
        const { resolve, reject } = pending.get(m.id);
        pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message));
        else resolve(m.result);
        return;
      }
      if (m.method === 'Runtime.consoleAPICalled' && m.params?.type === 'error') {
        errors.push((m.params.args || []).map((a) => a.value ?? a.description ?? '').join(' '));
      } else if (m.method === 'Runtime.exceptionThrown') {
        errors.push(m.params?.exceptionDetails?.exception?.description || 'Uncaught exception');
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
    await send('Page.bringToFront');
    await send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const evalJs = async (expr) => {
      const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (r?.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'Eval error');
      return r?.result?.value;
    };

    await send('Page.navigate', { url: TARGET_URL });
    for (let i = 0; i < 60; i++) {
      try {
        if (await evalJs('Boolean(window.__BERKELEY_VALLEY__)')) break;
      } catch {}
      await sleep(200);
    }
    await sleep(600);
    await evalJs('window.__BERKELEY_VALLEY__.startGame("free", "Architect QA")');
    await evalJs('window.__BERKELEY_VALLEY__.setWeather("sunny")');
    await evalJs('window.__BERKELEY_VALLEY__.togglePhotoMode(true)');
    // Also hide the tiny photo-mode exit pill during pure architectural beauty shots
    await evalJs('document.querySelectorAll(".sv-photo-pill").forEach(el => el.style.display = "none")');
    await sleep(300);

    for (const s of SHOTS) {
      await evalJs(`
        window.__BERKELEY_VALLEY__.teleport(${s.tx}, ${s.ty});
        window.__BERKELEY_VALLEY__.setZoom(${s.zoom});
        window.__BERKELEY_VALLEY__.setTime(${s.mins});
      `);
      await sleep(380);
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      const outPath = path.join(ARTIFACT_DIR, s.file);
      fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
      console.log(`📸 ${s.file} — ${s.label}`);
    }

    if (errors.length > 0) {
      console.error('❌ Errors during all-36 sweep:', errors);
      process.exitCode = 1;
    } else {
      console.log(`✅ Captured all ${SHOTS.length} architectural verification shots with 0 errors!`);
    }
  } finally {
    try { ws?.close(); } catch {}
    try { proc.kill('SIGTERM'); } catch {}
    await sleep(200);
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
