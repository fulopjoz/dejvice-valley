#!/usr/bin/env node
// verify-minigame-chain — scripted QA-hook evidence for the T7 minigame chain
// and mobility flavors (issue #10). Boots the BUILT dist (vite preview) in
// headless Chromium and drives the real QA hooks + real contract dispatch:
//   - Each minigame startable at its REAL contract venue (Kotlářka → tennis,
//     Pod Juliskou → soccer, NTK → finals_week via the study modal option,
//     Stromovka lawn → big_game) with the minigame canvas live.
//   - forceMinigameFinish(true) runs the REAL win path (rewards, trophy,
//     checkQuestProgress minigame_win) — NOT a fake reward path.
//   - All 6 mobility modes reachable via setMobility + cycleMobility sweep.
//   - Audio cues (tram bell, NTK ambience) execute with no console errors.
//
// Run: node tests/verify-minigame-chain.mjs [--skip-build]
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4187;
const URL = `http://127.0.0.1:${PORT}/`;
const SKIP_BUILD = process.argv.includes('--skip-build');

const failures = [];
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
}

function findChromium() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  if (process.env.DV_CHROMIUM) return process.env.DV_CHROMIUM;
  const cacheDir = join(homedir(), '.cache', 'ms-playwright');
  try {
    const shells = readdirSync(cacheDir).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse();
    for (const d of shells) {
      const p = join(cacheDir, d, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
      if (existsSync(p)) return p;
    }
  } catch { /* no cache dir */ }
  return '/usr/bin/google-chrome';
}

async function waitForHttp(url, ms) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    try { const res = await fetch(url); if (res.ok) return; } catch { /* not up */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`preview server did not come up at ${url}`);
}

const readText = (sel) =>
  `(() => { const el = document.querySelector(${JSON.stringify(sel)}); return el ? el.textContent.trim() : null; })()`;

// Real venue → minigame modal → canvas live check (real contract dispatch).
async function assertMinigameLive(page, label) {
  await page.waitForTimeout(700);
  const info = await page.evaluate(() => {
    const cvs = document.querySelector('#ui-dialogue-layer canvas');
    if (!cvs) return { ok: false, reason: 'no-canvas' };
    const d = cvs.getContext('2d').getImageData(0, 0, cvs.width, cvs.height).data;
    let nonDark = 0;
    for (let i = 0; i < d.length; i += 16) {
      if (d[i] + d[i + 1] + d[i + 2] > 60 && d[i + 3] > 0) nonDark++;
    }
    return { ok: cvs.width > 200 && nonDark > 300, w: cvs.width, h: cvs.height, nonDark };
  });
  check(`${label}: minigame canvas live`, info.ok, JSON.stringify(info));
}

async function winAndReadTrophies(page, label, trophy) {
  await page.evaluate(() => __DEJVICE_VALLEY__.forceMinigameFinish(true));
  await page.waitForTimeout(3500);
  const st = await page.evaluate(() => __DEJVICE_VALLEY__.getState());
  const trophies = st?.startup?.trophies || [];
  check(`${label}: win path awards ${trophy}`, trophies.includes(trophy), `trophies=${JSON.stringify(trophies)}`);
  await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
  await page.waitForTimeout(300);
}

if (!SKIP_BUILD) {
  const b = spawnSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit' });
  if (b.status !== 0) { console.error('build failed'); process.exit(1); }
}
const preview = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: ROOT, stdio: 'ignore', detached: true,
});
process.on('exit', () => { try { process.kill(-preview.pid); } catch {} });
process.on('SIGINT', () => { try { process.kill(-preview.pid); } catch {} });

try { await waitForHttp(URL, 20000); } catch (e) {
  console.error(e.message); try { process.kill(-preview.pid); } catch {} process.exit(1);
}

const browser = await chromium.launch({ executablePath: findChromium() });
const errors = [];
try {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(String(err)));

  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`);
  await page.evaluate(() => __DEJVICE_VALLEY__.startGame('story', 'Student', 'hybrid', 'Dejvice Labs', { showIntro: true }));
  await page.waitForSelector('.sv-story-modal', { timeout: 20000 });
  await page.click('.sv-story-modal .sv-btn-gold');
  await page.waitForFunction(() => {
    const st = window.__DEJVICE_VALLEY__.getState();
    return st && st.activeScene === 'studio';
  }, { timeout: 15000 });
  await page.evaluate(() => __DEJVICE_VALLEY__.exitStudio(true));
  await page.waitForFunction(() => {
    const st = window.__DEJVICE_VALLEY__.getState();
    return st && st.activeScene === 'overworld';
  }, { timeout: 15000 });

  // ---- 1. Tennis at Kotlářka (real contract venue) ----
  await page.evaluate(() => __DEJVICE_VALLEY__.teleport('kotlarka'));
  await page.waitForTimeout(500);
  await page.evaluate(() => __DEJVICE_VALLEY__.interact());
  await assertMinigameLive(page, 'Tennis (Kotlářka)');
  await winAndReadTrophies(page, 'Tennis (Kotlářka)', 'tennis_cup');

  // ---- 2. Soccer at Pod Juliskou ----
  await page.evaluate(() => __DEJVICE_VALLEY__.teleport('utvs_pod_juliskou'));
  await page.waitForTimeout(500);
  await page.evaluate(() => __DEJVICE_VALLEY__.interact());
  await assertMinigameLive(page, 'Soccer (Pod Juliskou)');
  await winAndReadTrophies(page, 'Soccer (Pod Juliskou)', 'golden_boot');

  // ---- 3. Zápočtový týden at NTK (study modal → real option button) ----
  await page.evaluate(() => __DEJVICE_VALLEY__.teleport('ntk'));
  await page.waitForTimeout(500);
  await page.evaluate(() => __DEJVICE_VALLEY__.interact());
  await page.waitForTimeout(700);
  const ntkInfo = await page.evaluate(() => {
    const mod = document.querySelector('#ui-dialogue-layer');
    if (!mod) return { ok: false, reason: 'modal-gone' };
    const btns = [...mod.querySelectorAll('button')];
    const playBtn = btns.find((b) => /zápočtový|seat hunt/i.test(b.textContent || ''));
    if (!playBtn) return { ok: false, reason: 'play-button-missing', buttons: btns.map((b) => b.textContent) };
    playBtn.click();
    return { ok: true, button: playBtn.textContent };
  });
  check('NTK study modal offers Zápočtový týden', ntkInfo.ok, JSON.stringify(ntkInfo));
  await assertMinigameLive(page, 'Zápočtový týden (NTK)');
  await winAndReadTrophies(page, 'Zápočtový týden (NTK)', 'finals_survivor');

  // ---- 4. Big Game at Stromovka lawn (real contract alignment) ----
  await page.evaluate(() => __DEJVICE_VALLEY__.teleport(139, 50));
  await page.waitForTimeout(500);
  const bigTarget = await page.evaluate(() => window.__DEJVICE_VALLEY__.lastResolvedTarget());
  await page.evaluate(() => __DEJVICE_VALLEY__.interact());
  await assertMinigameLive(page, 'Big Game (Stromovka lawn)');
  const bigResolved = await page.evaluate(() => window.__DEJVICE_VALLEY__.lastResolvedTarget());
  console.log('  big_game resolution:', JSON.stringify({ before: bigTarget, after: bigResolved }));
  await winAndReadTrophies(page, 'Big Game (Stromovka lawn)', 'stanford_axe');

  // ---- 5. 6-mode mobility cycle ----
  for (const m of ['walk', 'scooter', 'bike', 'pogo', 'glider', 'spider']) {
    await page.evaluate((mode) => __DEJVICE_VALLEY__.setMobility(mode), m);
    const st = await page.evaluate(() => __DEJVICE_VALLEY__.getState()?.player?.mobility);
    check(`Mobility set/read: ${m}`, st === m, `read=${st}`);
  }
  await page.evaluate(() => __DEJVICE_VALLEY__.setMobility('walk'));
  const seen = new Set(['walk']);
  for (let i = 0; i < 6; i++) {
    const next = await page.evaluate(() => __DEJVICE_VALLEY__.toggleScooter());
    if (next) seen.add(next);
  }
  check('Mobility cycle visits all 6 modes', seen.size === 6, `seen=${JSON.stringify([...seen])}`);
  await page.evaluate(() => __DEJVICE_VALLEY__.setMobility('walk'));

  // ---- 6. No console errors across the full scripted session ----
  check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await browser.close().catch(() => {});
  try { process.kill(-preview.pid); } catch {}
}

if (failures.length) {
  console.error(`\nverify-minigame-chain: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log('\nverify-minigame-chain: all checks passed');
process.exit(0);
