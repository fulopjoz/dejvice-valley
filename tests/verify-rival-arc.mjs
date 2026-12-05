#!/usr/bin/env node
// verify-rival-arc — scripted QA-hook evidence for the rival arc (issue #7).
// Boots the BUILT dist (vite preview) in headless Chromium and drives the real
// QA hooks (__DEJVICE_VALLEY__) to prove:
//   1. the rival is present in the live cast (npcCount === 21),
//   2. Adam's intro beat wires the intro (chapter + title, before any NPC talk),
//   3. talking to the rival opens the waitlist panel line (tier-1 smug taunts),
//   4. the waitlist counter starts at 5000 and the milestone chain ticks,
//   5. the 7-quest chain advances (Q1 exit_dorm + talk_campus → 1/7).
//
// It does NOT play the full game (that would require ~40 mock interactions);
// each leg is checked at the QA-hook boundary, which is the only honest way
// to check the wiring without a second interaction engine.
//
// Usage: node tests/verify-rival-arc.mjs [--skip-build]

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4174;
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
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`preview server did not come up at ${url}`);
}

const readText = (sel) =>
  `(() => { const el = document.querySelector(${JSON.stringify(sel)}); return el ? el.textContent.trim() : null; })()`;

// --- 1. build + preview ----------------------------------------------------
if (!SKIP_BUILD) {
  const b = spawnSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit' });
  if (b.status !== 0) {
    console.error('build failed');
    process.exit(1);
  }
}
const preview = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: ROOT,
  stdio: 'ignore',
  detached: true,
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

const browser = await chromium.launch({ executablePath: findChromium() });
const errors = [];
try {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (err) => errors.push(String(err)));

  // --- boot + Adam intro beat ---
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`);
  await page.evaluate(() => __DEJVICE_VALLEY__.startGame('story', 'Student', 'hybrid', 'Dejvice Labs', { showIntro: true }));
  await page.waitForSelector('.sv-story-modal', { timeout: 20000 });
  const chapter = await page.evaluate(readText('.sv-story-chapter'));
  const title = await page.evaluate(readText('.sv-story-title'));
  check('1. Adam intro beat chapter', chapter === 'Kapitola 1 · Ráno na koleji', chapter);
  check('1b. Adam intro beat title', title === 'První den v Dejvicích', title);

  // --- rival present in the cast ---
  const npcCount = await page.evaluate(() => __DEJVICE_VALLEY__.getState()?.npcCount);
  check('2. rival present in cast (npcCount === 21)', npcCount === 21, `npcCount=${npcCount}`);

  // --- exit studio → overworld (fires exit_dorm) ---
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
  check('3. intro beat CTA wires studio→overworld + exit_dorm', true, 'studio → overworld');

  // --- rival arc: waitlist panel line + taunt ---
  const talk = await page.evaluate(() => __DEJVICE_VALLEY__.talkNpc('rival_vojtech'));
  check('4. talkNpc(rival_vojtech) resolves', talk === 'rival_vojtech', String(talk));
  await page.waitForSelector('.sv-dialogue-text', { timeout: 10000 });
  await page.waitForTimeout(3500); // let the typewriter finish
  const dlgText = await page.evaluate(readText('.sv-dialogue-text'));
  check('4b. rival panel line (waitlist)', /listina|waitlist/i.test(dlgText || ''), dlgText);
  const waitlist = await page.evaluate(() => __DEJVICE_VALLEY__.getStartupState()?.rivalWaitlist);
  check('4c. rivalWaitlist starts at 5000', waitlist === 5000, String(waitlist));
  await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());

  // --- m1 milestone + the rival arc confrontation ---
  await page.evaluate(() => __DEJVICE_VALLEY__.talkNpc('npc_slice_1'));
  await page.waitForTimeout(250);
  await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
  await page.evaluate(() => __DEJVICE_VALLEY__.talkNpc('npc_slice_3'));
  await page.waitForTimeout(250);
  await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
  await page.evaluate(() => __DEJVICE_VALLEY__.craftAndSellDemo('boba_coaster'));
  await page.waitForTimeout(300);
  await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());
  const m1Done = await page.evaluate(() => {
    const st = __DEJVICE_VALLEY__.getStartupState();
    return { m1: (st.milestonesCompleted || []).includes('m1_proof'), beats: [...(st.seenStoryBeats || []), ...(st.pendingStoryBeats || [])], rivalWaitlist: st.rivalWaitlist };
  });
  check('5. m1_proof milestone completes (unitsSold + talk_three)', m1Done.m1 === true, JSON.stringify(m1Done.m1));
  check('5b. m1 rival arc beat queues', m1Done.beats.includes('m1_proof'), JSON.stringify(m1Done.beats).slice(0, 120));

  // --- Q1 advances the chain ---
  await page.evaluate(() => __DEJVICE_VALLEY__.talkNpc('npc_slice_3'));
  await page.waitForTimeout(400);
  const qcount = await page.evaluate(readText('.sv-quest-count'));
  check('6. Q1 (exit_dorm + talk_campus) advances chain → 1/7', qcount === '1/7', qcount);
  await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());

  // --- milestone m5 check_rival requirement ticks ---
  const milestoneBoard = await page.evaluate(() => {
    __DEJVICE_VALLEY__.openMilestoneBoard();
    return new Promise((r) => setTimeout(() => {
      const cards = Array.from(document.querySelectorAll('.sv-milestone-card'));
      const m5 = cards.find((c) => /Demo day|Demo Day/i.test(c.textContent));
      r(m5 ? m5.textContent : null);
    }, 700));
  });
  check('7. m5 card present', Boolean(milestoneBoard), String(milestoneBoard).slice(0, 80));
  check('7b. m5 check_rival requirement ticks', Boolean(milestoneBoard) && /✓[^✓]*Vojta/.test(milestoneBoard), (milestoneBoard || '').replace(/\s+/g, ' ').slice(0, 120));
  await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());

  check('8. no console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally {
  await browser.close().catch(() => {});
  try { process.kill(-preview.pid); } catch {}
}

if (failures.length) {
  console.error(`\nverify-rival-arc: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log('\nverify-rival-arc: all checks passed');
process.exit(0);
