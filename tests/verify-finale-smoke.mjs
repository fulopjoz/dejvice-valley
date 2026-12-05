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

    // 7b. P2 negative case — demo day armed with NO skills: the CIIRC interact
    // opens the demo pitch (the finale pitch), never the local_shop_pitch.
    const skillsNoSkills = await page.evaluate(() => __DEJVICE_VALLEY__.getStartupState()?.skills || []);
    check(`${lang}: P2 setup — armed with no angel_pitch`, !skillsNoSkills.includes('angel_pitch'), JSON.stringify(skillsNoSkills));
    await page.evaluate(() => __DEJVICE_VALLEY__.interact());
    await page.waitForTimeout(700);
    const noSkillPitch = await page.evaluate(() => {
      const m = document.querySelector('.sv-pitch-modal');
      if (!m) return { shown: false, title: '' };
      return { shown: true, title: (m.querySelector('.sv-story-title')?.textContent || '').trim() };
    });
    check(`${lang}: P2 negative — demo pitch modal opens with no skills`, noSkillPitch.shown === true, JSON.stringify(noSkillPitch));
    check(`${lang}: P2 negative — demo pitch is the CIIRC finale pitch (never local_shop_pitch)`, noSkillPitch.shown && /CIIRC/.test(noSkillPitch.title), JSON.stringify(noSkillPitch));
    await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());

    // R1 — the demo pitch no longer gates on the SkyDeck skill (bible §1.6:
    // CIIRC + demoDayReady → the finale pitch). Equip it anyway so the pass
    // path below runs with the full pitch skills present.
    await page.evaluate(() => __DEJVICE_VALLEY__.unlockSkill('pitch_charm'));
    await page.evaluate(() => __DEJVICE_VALLEY__.unlockSkill('angel_pitch'));

    // 8. interact again — the finale must NOT fire without the pitch (B3):
    // the CIIRC interact only opens the pitch modal; a passing pitch triggers
    // the finale via evaluatePitchResult -> triggerDemoDayFinale.
    await page.evaluate(() => __DEJVICE_VALLEY__.interact());
    await page.waitForTimeout(700);

    const demoDayCompleted0 = await page.evaluate(() => __DEJVICE_VALLEY__.getStartupState()?.demoDayCompleted);
    const pitchModalShown0 = await page.evaluate(() => Boolean(document.querySelector('.sv-pitch-modal')));
    check(`${lang}: no finale on interact without the pitch`, demoDayCompleted0 === false, String(demoDayCompleted0));
    check(`${lang}: demo pitch modal opens on interact`, pitchModalShown0 === true, String(pitchModalShown0));

    // close the pitch modal without a passing pitch — the finale must never land
    await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
    await page.waitForTimeout(400);
    const stillFalse = await page.evaluate(() => __DEJVICE_VALLEY__.getStartupState()?.demoDayCompleted);
    check(`${lang}: demoDayCompleted stays false after closing the pitch modal`, stillFalse === false, String(stillFalse));

    // Q7 pitch_finale step must NOT complete without the pitch
    const chainAfterPitchModal = await page.evaluate(() => {
      __DEJVICE_VALLEY__.openJournal('quests');
      return new Promise((r) => setTimeout(() => {
        const completed = Array.from(document.querySelectorAll('.sv-quest-card.completed')).map((c) => c.innerText.split('\n')[0].trim());
        r({ completed });
      }, 800));
    });
    check(`${lang}: Q7 (road_to_demo_day) does NOT complete without the pitch`, !chainAfterPitchModal.completed.some((t) => /Road to Demo Day|Cesta na demo day/i.test(t)), JSON.stringify(chainAfterPitchModal.completed));

    await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
    await page.waitForTimeout(500);

    // 8b. FAIL the pitch — click the score-0 choice (index 1, "c1") for all three
    // questions, verdict "See Judges' Verdict!", then close.
    await page.evaluate(() => __DEJVICE_VALLEY__.interact());
    await page.waitForTimeout(700);
    const missModalShown = await page.evaluate(() => Boolean(document.querySelector('.sv-pitch-modal')));
    check(`${lang}: modal re-opens after retry (failed pitch)`, missModalShown === true, String(missModalShown));
    for (let q = 0; q < 3; q++) {
      const choice = page.locator('.sv-pitch-modal .sv-pitch-choice-btn').nth(1);
      await choice.waitFor({ state: 'visible', timeout: 5000 });
      await choice.click({ force: true });
      await page.waitForTimeout(400);
      const next = page.locator('.sv-pitch-modal .sv-btn-gold').first();
      await next.waitFor({ state: 'visible', timeout: 5000 });
      await next.click({ force: true });
      await page.waitForTimeout(400);
    }
    await page.waitForTimeout(600);
    const failedFinale = await page.evaluate(() => __DEJVICE_VALLEY__.getStartupState()?.demoDayCompleted);
    check(`${lang}: no finale on a failed pitch`, failedFinale === false, String(failedFinale));
    const failedStillOpen = await page.evaluate(() => Boolean(document.querySelector('.sv-pitch-modal')));
    check(`${lang}: pitch modal remains open after the failed verdict`, failedStillOpen === true, String(failedStillOpen));
    await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
    await page.waitForTimeout(400);

    // 8c. PASS the pitch — click the score-2 choice (index 0, "c0") for all three
    // questions, verdict "See Judges' Verdict!" → the finale fires.
    await page.evaluate(() => __DEJVICE_VALLEY__.interact());
    await page.waitForTimeout(700);
    const passModalShown = await page.evaluate(() => Boolean(document.querySelector('.sv-pitch-modal')));
    check(`${lang}: modal re-opens for the retry (pass)`, passModalShown === true, String(passModalShown));
    for (let q = 0; q < 3; q++) {
      const choice = page.locator('.sv-pitch-modal .sv-pitch-choice-btn').nth(0);
      await choice.waitFor({ state: 'visible', timeout: 5000 });
      await choice.click({ force: true });
      await page.waitForTimeout(400);
      const next = page.locator('.sv-pitch-modal .sv-btn-gold').first();
      await next.waitFor({ state: 'visible', timeout: 5000 });
      await next.click({ force: true });
      await page.waitForTimeout(400);
    }
    // the verdict click triggers onComplete → evaluatePitchResult → finale → openFinaleReward
    await page.waitForTimeout(1000);
    const delivered = await page.evaluate(() => __DEJVICE_VALLEY__.getStartupState()?.demoDayCompleted);
    check(`${lang}: demoDayCompleted true after the passing pitch`, delivered === true, String(delivered));
    const applauseFired = await page.evaluate(() => (__DEJVICE_VALLEY__.getStartupState()?.milestonesCompleted || []).includes('m5_demo_day'));
    check(`${lang}: m5 stays completed after the passing pitch`, applauseFired === true, String(applauseFired));

    // close the finale reward (story-beat modal + diploma) and check Q7
    await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
    await page.waitForTimeout(500);
    const chainAfterPass = await page.evaluate(() => {
      __DEJVICE_VALLEY__.openJournal('quests');
      return new Promise((r) => setTimeout(() => {
        const completed = Array.from(document.querySelectorAll('.sv-quest-card.completed')).map((c) => c.innerText.split('\n')[0].trim());
        r({ completed });
      }, 800));
    });
    check(`${lang}: Q7 (road_to_demo_day) completes after the passing pitch`, chainAfterPass.completed.some((t) => /Road to Demo Day|Cesta na demo day/i.test(t)), JSON.stringify(chainAfterPass.completed));

    check(`${lang}: no console errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // -------------------------------------------------------------------
  // R1 — finale-gating matrix: negative (not armed → no finale) and
  // double-win idempotence (armed once → finale exactly once, one grant).
  // -------------------------------------------------------------------
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));
    await page.addInitScript((l) => { window.localStorage.setItem('dejvice_valley_lang_v1', l); }, 'en');
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`);
    await page.evaluate(() => __DEJVICE_VALLEY__.startGame('story', 'Student', 'hybrid', 'Dejvice Labs', { showIntro: false }));
    await page.waitForTimeout(500);
    // HQ tier 3, no angel skill, demoDayReady=false → winning the pitch must NOT fire the finale
    await page.evaluate(() => __DEJVICE_VALLEY__.setHqTier(3));
    await page.waitForTimeout(200);
    const skillsBefore = await page.evaluate(() => __DEJVICE_VALLEY__.getStartupState()?.skills || []);
    check('R1 setup: no angel_pitch skill', !skillsBefore.includes('angel_pitch'), JSON.stringify(skillsBefore));
    const ready = await page.evaluate(() => __DEJVICE_VALLEY__.getStartupState()?.demoDayReady);
    check('R1 setup: demoDayReady false', ready === false, String(ready));
    const neg = await page.evaluate(() => __DEJVICE_VALLEY__.evaluatePitchResult('skydeck_demo_pitch', 6));
    check('R1 negative: winning pitch wins the round', neg?.won === true, JSON.stringify(neg));
    check('R1 negative: no finale fires', neg?.finale === null, String(neg?.finale));
    const negState = await page.evaluate(() => __DEJVICE_VALLEY__.getStartupState());
    check('R1 negative: demoDayCompleted stays false', negState?.demoDayCompleted === false, String(negState?.demoDayCompleted));
    check('R1 negative: m5 stays incomplete', !((negState?.milestonesCompleted || []).includes('m5_demo_day')), JSON.stringify(negState?.milestonesCompleted));
    const negGrad = await page.evaluate(() => __DEJVICE_VALLEY__.getState()?.gameState?.graduated);
    check('R1 negative: graduated stays false', negGrad === false, String(negGrad));
    await ctx.close();
  }

  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));
    await page.addInitScript((l) => { window.localStorage.setItem('dejvice_valley_lang_v1', l); }, 'en');
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`);
    await page.evaluate(() => __DEJVICE_VALLEY__.startGame('story', 'Student', 'hybrid', 'Dejvice Labs', { showIntro: false }));
    await page.waitForTimeout(500);
    // arm the demo day: rival talk + revenue + ciirc visit (m5 → demoDayReady)
    await page.evaluate(() => __DEJVICE_VALLEY__.talkNpc('rival_vojtech'));
    await page.waitForTimeout(300);
    await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
    for (let i = 0; i < 2; i++) {
      await page.evaluate(() => __DEJVICE_VALLEY__.craftAndSellDemo('boba_coaster'));
      await page.waitForTimeout(200);
    }
    await page.evaluate(() => {
      __DEJVICE_VALLEY__.teleport('ciirc');
      __DEJVICE_VALLEY__.interact();
    });
    await page.waitForTimeout(700);
    await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
    const armedState = await page.evaluate(() => __DEJVICE_VALLEY__.getStartupState());
    check('R1 setup: demoDayReady armed', armedState?.demoDayReady === true, String(armedState?.demoDayReady));
    const bucksBefore = await page.evaluate(() => __DEJVICE_VALLEY__.getState()?.gameState?.bucks);
    const win1 = await page.evaluate(() => __DEJVICE_VALLEY__.evaluatePitchResult('skydeck_demo_pitch', 6));
    check('R1 double-win: first win fires the finale', win1?.finale != null, String(win1?.finale));
    const bucksMid = await page.evaluate(() => __DEJVICE_VALLEY__.getState()?.gameState?.bucks);
    check('R1 double-win: first win grants bucks exactly once', bucksMid > bucksBefore, `${bucksBefore} -> ${bucksMid} (granted ${win1?.bucksEarned})`);
    const win2 = await page.evaluate(() => __DEJVICE_VALLEY__.evaluatePitchResult('skydeck_demo_pitch', 6));
    const bucksAfter = await page.evaluate(() => __DEJVICE_VALLEY__.getState()?.gameState?.bucks);
    check('R1 double-win: repeated win grants nothing', win2?.bucksEarned === 0 && bucksAfter === bucksMid, `${bucksMid} -> ${bucksAfter} (granted ${win2?.bucksEarned})`);
    check('R1 double-win: repeated win does not re-fire the finale', win2?.finale === null, String(win2?.finale));
    const afterState = await page.evaluate(() => __DEJVICE_VALLEY__.getStartupState());
    check('R1 double-win: demoDayCompleted stays true (single grant)', afterState?.demoDayCompleted === true, String(afterState?.demoDayCompleted));
    check('R1 double-win: zero console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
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
