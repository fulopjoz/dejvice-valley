#!/usr/bin/env node
// verify-studio-tiers — scripted per-tier studio smoke (issue #8, task 6).
// Boots the built dist in headless Chromium, then for each tier 1/2/3 and each
// language (en + cs):
//   setHqTier → enterStudio → moveInStudio(door) per visible station → interact()
//   → assert the interact resolved (true), and assert the tier + scene are intact.
// The static BFS walkability proof lives in scripts/check-studio-walkability.mjs;
// this smoke exercises the same door paths through the real in-game dispatch.

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import contract from '../docs/contract/world-contract.json' with { type: 'json' };

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4178;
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
    try { const res = await fetch(url); if (res.ok) return; } catch { }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`preview server did not come up at ${url}`);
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

try {
  await waitForHttp(URL, 20000);
} catch (e) {
  console.error(e.message);
  try { process.kill(-preview.pid); } catch {}
  process.exit(1);
}

const visiblePerTier = Object.fromEntries(contract.interiors.tiers.map((t) => [t.unlock, t.visible_stations]));
const tierRecordByUnlock = Object.fromEntries(contract.interiors.tiers.map((t) => [t.unlock, t]));
const stationById = new Map(contract.interiors.stations.map((s) => [s.id, s]));

// F5: expected visible CSS surface per contract station — resolved by exact id.
const modalSelectorFor = (st) => {
  if (st.id === 'studio_exit') return null;             // exits to the overworld
  if (st.id === 'studio_bed') return '.sv-info-box';
  if (st.id === 'station_milestone_board') return '.sv-modal-backdrop';
  if (st.id === 'station_3d_printer' || st.id === 'station_packaging') return '.sv-refiner-modal';
  if (st.id === 'station_sweep_bell') return '.sv-toast';
  if (st.id.startsWith('bench_')) return '.sv-craft-modal';
  return null;
};

const browser = await chromium.launch({ executablePath: findChromium(), args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const errorsByLang = {};
try {
  for (const lang of ['cs', 'en']) {
    console.log(`\n--- studio tier smoke (${lang}) ---`);
    const errors = [];
    errorsByLang[lang] = errors;
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));
    await ctx.addInitScript((l) => { window.localStorage.setItem('dejvice_valley_lang_v1', l); }, lang);
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`);

    const boot = await page.evaluate(() => window.__DEJVICE_VALLEY__.startGame('story', 'Student', 'hybrid', 'Dejvice Labs', { showIntro: false }));
    check(`${lang}: booted`, boot === true);
    await page.waitForTimeout(400);

    for (const tier of [1, 2, 3]) {
      const visible = visiblePerTier[tier];
      const expectedNames = new Set(visible);
      const stations = visible.map((id) => stationById.get(id));
      if (stations.some((s) => !s)) { check(`${lang}: tier ${tier} contract data`, false, 'unknown station'); continue; }

      const tierState = await page.evaluate((t) => {
        window.__DEJVICE_VALLEY__.setHqTier(t);
        window.__DEJVICE_VALLEY__.enterStudio(true);
        return window.__DEJVICE_VALLEY__.getState();
      }, tier);
      check(`${lang}: tier ${tier} scene + hqTier`, tierState.activeScene === 'studio' && tierState.hqTier === tier,
        `activeScene=${tierState.activeScene} hqTier=${tierState.hqTier}`);

      const resolvedIds = new Set();

      for (const st of stations) {
        const doorOk = await page.evaluate(({ x, y }) => {
          const ok = window.__DEJVICE_VALLEY__.moveInStudio(x, y);
          return ok === true;
        }, { x: st.doorX, y: st.doorY });

        const interacted = await page.evaluate(() => window.__DEJVICE_VALLEY__.interact());
        const resolved = await page.evaluate(() => window.__DEJVICE_VALLEY__.lastResolvedTarget());
        const scene = await page.evaluate(() => window.__DEJVICE_VALLEY__.getState());

        if (st.id === 'studio_exit') {
          // The exit station exits the studio — the exit happens on a fade
          // transition (non-immediate), so wait for it to complete before
          // asserting the post-dispatch state, then bounce back in.
          await page.waitForTimeout(600);
          const afterExit = await page.evaluate(() => window.__DEJVICE_VALLEY__.getState());
          check(`${lang}: tier ${tier} ${st.id} resolved + exit`,
            doorOk && interacted === true && resolved === 'studio_exit' && afterExit.activeScene === 'overworld',
            `resolved=${resolved} scene=${afterExit.activeScene}`);
          const reEnter = await page.evaluate(() => {
            window.__DEJVICE_VALLEY__.enterStudio(true);
            return window.__DEJVICE_VALLEY__.getState();
          });
          check(`${lang}: tier ${tier} exit → overworld → re-enter`,
            reEnter.activeScene === 'studio' && reEnter.hqTier === tier,
            `scene=${reEnter.activeScene} hqTier=${reEnter.hqTier}`);
          resolvedIds.add('studio_exit');
          continue;
        }

        // F5: assert the exact contract station id the dispatch resolved to…
        check(`${lang}: tier ${tier} ${st.id} resolved station`,
          doorOk && interacted === true && resolved === st.id,
          `resolved=${resolved}`);

        // …and the expected surface kind for that door (modal/toast/scene).
        const sel = modalSelectorFor(st);
        const surfaceOk = sel === null
          ? scene.activeScene === 'studio'
          : await page.evaluate((s) => Boolean(s && document.querySelector(s)), sel);
        check(`${lang}: tier ${tier} ${st.id} expected surface`, surfaceOk === true, `selector=${sel}`);
        await page.evaluate(() => window.__DEJVICE_VALLEY__.closeModals());
        const afterClose = await page.evaluate(() => window.__DEJVICE_VALLEY__.getState());
        check(`${lang}: tier ${tier} ${st.id} scene intact after close`,
          afterClose.activeScene === 'studio', `scene=${afterClose.activeScene}`);
        resolvedIds.add(st.id);
      }

      // F5: every expected station for this tier was resolved (never dropped).
      check(`${lang}: tier ${tier} all expected stations resolved`,
        expectedNames.size === resolvedIds.size && [...expectedNames].every((id) => resolvedIds.has(id)),
        `saw=${[...resolvedIds].join(',')}`);
    }
    const errs = errors.filter((e) => !/favicon|manifest/i.test(e));
    check(`${lang}: no console errors`, errs.length === 0, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
    // ---------- P1 entrance path: dorm = tier 1 entrance, NTK = tier 2/3 entrance ----------
    {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      const p1Errors = [];
      page.on('console', (msg) => { if (msg.type() === 'error') p1Errors.push(msg.text()); });
      page.on('pageerror', (err) => p1Errors.push(String(err)));
      await page.goto(URL, { waitUntil: 'load' });
      await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`);
      const bootP1 = await page.evaluate(() => window.__DEJVICE_VALLEY__.startGame('story', 'Student', 'hybrid', 'Dejvice Labs', { showIntro: false }));
      check('P1: booted', bootP1 === true);
      await page.waitForTimeout(400);

      // Dorm — the tier-1 entrance
      await page.evaluate(() => {
        window.__DEJVICE_VALLEY__.setHqTier(1);
        window.__DEJVICE_VALLEY__.teleport('dejvicka_kolej');
        window.__DEJVICE_VALLEY__.interact();
      });
      await page.waitForTimeout(700);
      const dormT1 = await page.evaluate(() => window.__DEJVICE_VALLEY__.getState());
      check('P1: dorm is the tier-1 entrance', dormT1.activeScene === 'studio', `scene=${dormT1.activeScene}`);

      // Dorm — NOT the entrance at tier 2 (contract §tiers: tier 2/3 entrance = NTK)
      await page.evaluate(() => {
        window.__DEJVICE_VALLEY__.setHqTier(2);
        window.__DEJVICE_VALLEY__.teleport('dejvicka_kolej');
        window.__DEJVICE_VALLEY__.interact();
      });
      await page.waitForTimeout(700);
      const dormT2 = await page.evaluate(() => window.__DEJVICE_VALLEY__.getState());
      check('P1: dorm is NOT the tier-2 entrance', dormT2.activeScene === 'overworld', `scene=${dormT2.activeScene}`);

      // NTK — NOT the entrance at tier 1 (study-session event instead)
      await page.evaluate(() => {
        window.__DEJVICE_VALLEY__.setHqTier(1);
        window.__DEJVICE_VALLEY__.teleport('ntk');
        window.__DEJVICE_VALLEY__.interact();
      });
      await page.waitForTimeout(700);
      const ntkT1 = await page.evaluate(() => window.__DEJVICE_VALLEY__.getState());
      check('P1: NTK is NOT the tier-1 entrance', ntkT1.activeScene === 'overworld', `scene=${ntkT1.activeScene}`);

      // NTK — the tier-2 entrance
      await page.evaluate(() => {
        window.__DEJVICE_VALLEY__.setHqTier(2);
        window.__DEJVICE_VALLEY__.teleport('ntk');
        window.__DEJVICE_VALLEY__.interact();
      });
      await page.waitForTimeout(700);
      const ntkT2 = await page.evaluate(() => window.__DEJVICE_VALLEY__.getState());
      check('P1: NTK is the tier-2 entrance', ntkT2.activeScene === 'studio', `scene=${ntkT2.activeScene}`);

      // NTK — the tier-3 entrance
      await page.evaluate(() => {
        window.__DEJVICE_VALLEY__.setHqTier(3);
        window.__DEJVICE_VALLEY__.teleport('ntk');
        window.__DEJVICE_VALLEY__.interact();
      });
      await page.waitForTimeout(700);
      const ntkT3 = await page.evaluate(() => window.__DEJVICE_VALLEY__.getState());
      check('P1: NTK is the tier-3 entrance', ntkT3.activeScene === 'studio', `scene=${ntkT3.activeScene}`);

      const p1Errs = p1Errors.filter((e) => !/favicon|manifest/i.test(e));
      check('P1: no console errors', p1Errs.length === 0, p1Errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
} catch (err) {
  console.error('smoke harness error:', err);
  failures.push('smoke harness error');
} finally {
  await browser.close().catch(() => {});
  try { process.kill(-preview.pid); } catch {}
}

if (failures.length) {
  console.error(`\nverify-studio-tiers: FAIL (${failures.length})`);
  process.exit(1);
}
console.log('\nverify-studio-tiers: OK — tiers 1/2/3 × cs/en, every station door resolved to its contract id + surface');
process.exit(0);
