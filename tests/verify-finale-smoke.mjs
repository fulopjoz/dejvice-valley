#!/usr/bin/env node
// verify-finale-smoke — scripted finale smoke for the demo day at CIIRC (issue #7).
// Boots the built dist in headless Chromium, plays the slice via the QA hooks
// (startGame + talk + craftAndSellDemo + NTK study + partner visits + boar interact),
// then interacts at ciirc until demoDayReady, and verifies the finale fires.

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4175;
const URL = `http://127.0.0.1:${PORT}/`;
const SKIP_BUILD = process.argv.includes('--skip-build');

const failures = [];
function check(name, ok, detail = '') {
  const line = `${ok ? 'PASS' : 'FAIL'}: ${name}${detail ? ` — ${detail}` : ''}`;
  console.log(line);
  if (!ok) failures.push(name);
}

function findChromium() {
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

const readText = (sel) =>
  `(() => { const el = document.querySelector(${JSON.stringify(sel)}); return el ? el.textContent.trim() : null; })()`;

async function dismissModalIfOpen(page) {
  await page.evaluate(() => {
    const btn = document.querySelector('.sv-story-modal .sv-btn-gold, .sv-modal-backdrop .sv-btn-wood, .sv-info-modal .sv-btn-wood, .sv-info-modal .sv-btn-gold');
    if (btn) btn.click();
  }).catch(() => {});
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

await waitForHttp(URL, 20000).catch((e) => { console.error(e.message); try { process.kill(-preview.pid); } catch {} process.exit(1); });

const browser = await chromium.launch({ executablePath: findChromium() });
try {
  for (const lang of ['cs', 'en']) {
    console.log(`\n--- finale smoke (${lang}) ---`);
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.addInitScript((l) => { window.localStorage.setItem('dejvice_valley_lang_v1', l); }, lang);
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`);
    await page.evaluate(() => __DEJVICE_VALLEY__.startGame('story', 'Student', 'hybrid', 'Dejvice Labs', { showIntro: false }));
    await page.waitForTimeout(500);

    // intro-beat-less boot: make sure the studio exit is not needed; check interactable
    // 1. rival talk (m5 check_rival)
    await page.evaluate(() => __DEJVICE_VALLEY__.talkNpc('rival_vojtech'));
    await page.waitForTimeout(300);
    await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());

    // 2. craft + sell demo (revenue + unitsSold) — x2
    for (let i = 0; i < 2; i++) {
      await page.evaluate(() => __DEJVICE_VALLEY__.craftAndSellDemo('boba_coaster'));
      await page.waitForTimeout(250);
    }

    // 3. study at NTK x4 (credits ≥ 48, studySessions ≥ 1)
    for (let i = 0; i < 4; i++) {
      const res = await page.evaluate(() => {
        __DEJVICE_VALLEY__.teleport('ntk');
        return __DEJVICE_VALLEY__.interact();
      });
      await page.waitForTimeout(150);
      await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
    }

    // 4. visit partner shops (partners ≥ 2) + menza discovery
    for (const shopId of ['menza_studentsky_dum', 'technicka_menza']) {
      await page.evaluate((id) => {
        __DEJVICE_VALLEY__.teleport(id);
        __DEJVICE_VALLEY__.interact();
      }, shopId);
      await page.waitForTimeout(200);
      await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
    }

    // 5. Borek high five (meet_boar)
    await page.evaluate(() => {
      __DEJVICE_VALLEY__.teleport(38, 64);
      __DEJVICE_VALLEY__.interact();
    });
    await page.waitForTimeout(250);
    await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());

    // 6. scenic visit — teleport into park_letna walkable area
    await page.evaluate(() => __DEJVICE_VALLEY__.teleport('park_letna'));
    await page.waitForTimeout(400);

    // Q3 transit — ride metro + tram
    for (const stopId of ['metro_dejvicka', 'tram_stop_dejvicka']) {
      await page.evaluate((id) => {
        __DEJVICE_VALLEY__.teleport(id);
        __DEJVICE_VALLEY__.interact();
      }, stopId);
      await page.waitForTimeout(150);
      await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
    }

    const st = await page.evaluate(() => {
      const s = __DEJVICE_VALLEY__.getStartupState();
      return { valuation: s.valuation, totalRevenue: s.totalRevenue, milestones: [...s.milestonesCompleted], demoDayReady: s.demoDayReady, demoDayCompleted: s.demoDayCompleted, unitsSold: s.unitsSold, credits: window.__DEJVICE_VALLEY__.getState()?.gameState?.credits, partners: [...(s.partners || [])] };
    });

    // 7-quest chain — read the journal quests tab and count completed quests
    const chain = await page.evaluate(() => {
      __DEJVICE_VALLEY__.openJournal('quests');
      return new Promise((r) => setTimeout(() => {
        const text = document.body.innerText;
        const completed = Array.from(document.querySelectorAll('.sv-quest-card.completed')).map((c) => c.innerText.split('\n')[0].trim());
        const active = Array.from(document.querySelectorAll('.sv-quest-card:not(.completed)')).map((c) => c.innerText.split('\n')[0].trim());
        r({ text, completed: completed.length, completedTitles: completed, active: active.length, activeTitles: active });
      }, 700));
    });
    console.log(`quest chain — active=${chain.active} completed=${chain.completed} titles=${JSON.stringify(chain.completedTitles)}`);
    check(`${lang}: Q3 (transit_hops) completes in-chain`, chain.completed >= 1, `active=${chain.active} completed=${chain.completed}`);
    const boarStepDone = /visit_sarka|Dojdi|přestupy|Přestupy/i.test(chain.text);
    check(`${lang}: Q3 (transit_hops) card visible with step progress`, /Přestupy|Transfers/i.test(chain.text), chain.text.match(/(Přestupy|Transfers)[^\n]*/)?.[0]);
    check(`${lang}: Q6 (sarka_boars) completes via boar interact + zone hook`, chain.completedTitles?.some((t) => /Za kanci|Boar/i.test(t)) ?? false, JSON.stringify(chain.completedTitles));
    await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
    console.log(`pre-ciirc state: revenue=${st.totalRevenue} valuation=${st.valuation} unitsSold=${st.unitsSold} credits=${st.credits} partners=${st.partners.length} milestones=${JSON.stringify(st.milestones)}`);

    // 7. finish m5 by interacting at CIIRC (first = visit; the m5 completion
    //    fires inside the interaction — demoDayReady then true)
    await page.evaluate(() => {
      __DEJVICE_VALLEY__.teleport('ciirc');
      __DEJVICE_VALLEY__.interact();
    });
    await page.waitForTimeout(600);
    await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());

    const readyAfterVisit = await page.evaluate(() => __DEJVICE_VALLEY__.getStartupState()?.demoDayReady);
    console.log(`demoDayReady after visit: ${readyAfterVisit}`);
    const m5DoneAfterVisit = await page.evaluate(() => (__DEJVICE_VALLEY__.getStartupState()?.milestonesCompleted || []).includes('m5_demo_day'));
    check(`${lang}: m5_demo_day milestone completes on the ciirc visit`, m5DoneAfterVisit === true, `m5Done=${m5DoneAfterVisit}`);
    check(`${lang}: demoDayReady set`, readyAfterVisit === true, String(readyAfterVisit));

    // 8. trigger the finale — second ciirc interact (the bible's path)
    await page.evaluate(() => __DEJVICE_VALLEY__.interact());
    await page.waitForTimeout(1200);

    const finaleModal = await page.evaluate(() => {
      const chapter = document.querySelector('.sv-story-modal .sv-story-chapter')?.textContent?.trim() ?? '';
      const title = document.querySelector('.sv-story-modal .sv-story-title')?.textContent?.trim() ?? '';
      const bodyGrid = document.querySelector('.sv-story-modal .sv-story-body-grid');
      const body = bodyGrid ? bodyGrid.textContent : '';
      return `${chapter} | ${title} | ${body}`.trim();
    });
    const demoDayCompleted = await page.evaluate(() => __DEJVICE_VALLEY__.getStartupState()?.demoDayCompleted);

    check(`${lang}: demoDayCompleted fires on ciirc interact`, demoDayCompleted === true, String(demoDayCompleted));
    check(`${lang}: finale beat shows`, Boolean(finaleModal), String(finaleModal).slice(0, 100));
    if (lang === 'cs') {
      check('cs finale body mentions CIIRC', /CIIRC/.test(finaleModal || ''), String(finaleModal).slice(0, 120));
    } else {
      check('en finale body mentions CIIRC', /CIIRC/.test(finaleModal || ''), String(finaleModal).slice(0, 120));
    }
    // Q7/road_to_demo_day completes after the finale (visit_ciirc + check_rival + pitch_finale)
    await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
    const chainAfterFinale = await page.evaluate(() => {
      __DEJVICE_VALLEY__.openJournal('quests');
      return new Promise((r) => setTimeout(() => {
        const text = document.body.innerText;
        const completed = Array.from(document.querySelectorAll('.sv-quest-card.completed')).map((c) => c.innerText.split('\n')[0].trim());
        r({ text, completed });
      }, 800));
    });
    check(`${lang}: Q7 (road_to_demo_day) completes after the finale`, chainAfterFinale.completed.some((t) => /Cesta na demo day|Road to Demo Day/i.test(t)), JSON.stringify(chainAfterFinale.completed));
    check(`${lang}: no console errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
} finally {
  await browser.close().catch(() => {});
  try { process.kill(-preview.pid); } catch {}
}

if (failures.length) {
  console.error(`\nverify-finale-smoke: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log('\nverify-finale-smoke: all checks passed');
process.exit(0);
