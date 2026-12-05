#!/usr/bin/env node
// verify-quest-chain — scripted QA-hook evidence for the quest chain (issue #7).
// Boots the BUILT dist (vite preview) in headless Chromium and drives the real
// QA hooks + real world interact dispatch to prove the chain advances:
//   Q1 — exit_dorm + talk_campus (same legs as verify-rival-arc)
//   Q3 — transit dispatch fires ride_metro + ride_tram → chain advances 1/7 → 2/7
//   Q2 — menza contract dispatch opens its shop modal (3 rows); the first
//        enabled buy button registers and drops the wallet
//   NOT covered (honest residual): boar highfive (Q6), arena minigames
//   (Q5/finals), gift-npc (Q2 second step), pitch finale (Q7 — covered by
//   verify-finale-smoke).
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4184;
const URL = `http://127.0.0.1:${PORT}/`;
const SKIP_BUILD = process.argv.includes('--skip-build');

const failures = [];
function check(name, ok, detail = '') {
  const line = `${ok ? 'PASS' : 'FAIL'}: ${name}${detail ? ` — ${detail}` : ''}`;
  console.log(line);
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

  // Q1: exit_dorm + talk_campus → 1/7
  const talk = await page.evaluate(() => __DEJVICE_VALLEY__.talkNpc('npc_slice_1'));
  await page.waitForTimeout(600);
  await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
  const q1count = await page.evaluate(readText('.sv-quest-count'));
  check('Q1 (exit_dorm + talk_campus) → 1/7', q1count === '1/7', q1count);

  // Q3: transit — metro_dejvicka then tram_stop_dejvicka → 2/7
  await page.evaluate(() => __DEJVICE_VALLEY__.teleport('metro_dejvicka'));
  await page.waitForTimeout(400);
  await page.evaluate(() => __DEJVICE_VALLEY__.interact());
  await page.waitForTimeout(600);
  await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
  const q3a = await page.evaluate(readText('.sv-quest-count'));
  check('Q3 leg 1 (metro_dejvicka — ride_metro half-done, chain still 1/7)', q3a === '1/7', q3a);

  await page.evaluate(() => __DEJVICE_VALLEY__.teleport('tram_stop_dejvicka'));
  await page.waitForTimeout(400);
  await page.evaluate(() => __DEJVICE_VALLEY__.interact());
  await page.waitForTimeout(600);
  await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
  const q3count = await page.evaluate(readText('.sv-quest-count'));
  check('Q3 completes (riding metro + tram → 2/7)', q3count === '2/7', q3count);

  // Q3 leg — real trips, not mere visits: the station interaction must ride
  // (metro → tram = 2 trips) via executeTransitTrip.
  const trips = await page.evaluate(() => window.__DEJVICE_VALLEY__.getState()?.gameState?.transitTrips);
  check('Q3 trips (metro + tram → transitTrips === 2)', trips === 2, String(trips));

  // Q2: menza purchase — teleport → interact → shop modal → buy soup → bucks drop
  const bucksBefore = await page.evaluate(() => window.__DEJVICE_VALLEY__.getState()?.gameState?.bucks);
  await page.evaluate(() => __DEJVICE_VALLEY__.teleport('menza_studentsky_dum'));
  await page.waitForTimeout(500);
  await page.evaluate(() => __DEJVICE_VALLEY__.interact());
  await page.waitForSelector('.sv-shop-modal', { timeout: 10000 });
  await page.waitForTimeout(600);
  const rows = await page.$$('.sv-shop-modal .sv-shop-row');
  check('Q2 leg (menza shop modal opens)', rows.length >= 1, `rows=${rows.length}`);
  // buy the soup (cheapest row first is fine — click the FIRST enabled buy button)
  const bought = await page.evaluate(() => {
    const mod = document.querySelector('.sv-shop-modal');
    if (!mod) return { ok: false, reason: 'modal-gone' };
    const btn = mod.querySelectorAll('.sv-shop-buy-col button');
    for (const b of btn) {
      if (!b.disabled) { b.click(); return { ok: true, text: b.textContent }; }
    }
    return { ok: false, reason: 'no-enabled-buy' };
  });
  check('Q2 leg (menza buy click registered)', Boolean(bought?.ok), JSON.stringify(bought));
  await page.waitForTimeout(600);
  const bucksAfter = await page.evaluate(() => window.__DEJVICE_VALLEY__.getState()?.gameState?.bucks);
  check('Q2 leg (bucks dropped after purchase)', typeof bucksAfter === 'number' && typeof bucksBefore === 'number' && bucksAfter < bucksBefore, `${bucksBefore} -> ${bucksAfter}`);
  await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());

  check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await browser.close().catch(() => {});
  try { process.kill(-preview.pid); } catch {}
}

if (failures.length) {
  console.error(`\nverify-quest-chain: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log('\nverify-quest-chain: all checks passed');
process.exit(0);
