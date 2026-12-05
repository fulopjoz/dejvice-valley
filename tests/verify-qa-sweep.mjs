#!/usr/bin/env node
// verify-qa-sweep — the T8 day/night screenshot sweep for the Dejvice contract.
//
// Boots the built dist (vite preview, own port — or a QA_URL you provide) in
// headless Chromium and for every building in docs/contract/world-contract.json
// (160x112 map, 40 buildings):
//   1. startGame('free', { showIntro: false })
//   2. teleport(<building id>)
//   3. day time (09:00) + photo mode + wait → <id>-day.png
//   4. night time (21:30) + wait → <id>-night.png
//   5. photo mode off
//
// Each screenshot is asserted non-empty with valid PNG magic bytes; day and
// night PNGs must differ (the renderer must actually respond to the clock);
// zero console errors must fire for the building (page + console).
//
// Artifacts land in <repo>/artifacts/qa/ (gitignored; generated, never edited).
//
// Usage: node tests/verify-qa-sweep.mjs [--skip-build]
// Env:   CHROME_PATH | DV_CHROMIUM | (ms-playwright cache) | /usr/bin/google-chrome
//        QA_URL          — override target URL (default: spawn own preview)
//        QA_SCREENSHOT_DIR — override artifacts/qa/
//        QA_PORT         — own preview port (default 4183)

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.QA_PORT || 4183);
const URL = process.env.QA_URL || `http://127.0.0.1:${PORT}/`;
const SHOT_DIR = resolve(process.env.QA_SCREENSHOT_DIR || join(ROOT, 'artifacts', 'qa'));
const SKIP_BUILD = process.argv.includes('--skip-build');
const DAY_TIME = 540;   // 09:00 — morning phase
const NIGHT_TIME = 1290; // 21:30 — full night phase
const WAIT_AFTER = 550;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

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
    const shells = readdirSync(cacheDir)
      .filter((d) => d.startsWith('chromium_headless_shell-'))
      .sort()
      .reverse();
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
    try { const res = await fetch(url); if (res.ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`preview server did not come up at ${url}`);
}

// Resource failures: only the documented exceptions are allowed to fail
// silently — the favicon request the page may issue even in headless, and
// the Google Fonts the page loads from index.html (Fredoka/Silkscreen/VT323,
// from fonts.googleapis.com with the files on fonts.gstatic.com). ANY other
// non-2xx local asset in the built dist counts and fails the building.
const DOCUMENTED_EXCEPTIONS = [
  /favicon/i,
  /fonts\.googleapis\.com/i,
  /fonts\.gstatic\.com/i,
];
const isDocumentedException = (url) => DOCUMENTED_EXCEPTIONS.some((re) => re.test(url || ''));

if (!SKIP_BUILD) {
  const b = spawnSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit' });
  if (b.status !== 0) { console.error('build failed'); process.exit(1); }
}

let preview = null;
if (!process.env.QA_URL) {
  preview = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT, stdio: 'ignore', detached: true,
  });
  process.on('exit', () => { try { process.kill(-preview.pid); } catch {} });
  process.on('SIGINT', () => { try { process.kill(-preview.pid); } catch {} });
}
await waitForHttp(URL, 20000).catch((e) => { console.error(e.message); try { if (preview) process.kill(-preview.pid); } catch {} process.exit(1); });

mkdirSync(SHOT_DIR, { recursive: true });

const contract = JSON.parse(readFileSync(join(ROOT, 'docs', 'contract', 'world-contract.json'), 'utf8'));
const buildings = contract.buildings;
console.log(`sweep: ${buildings.length} buildings from docs/contract/world-contract.json`);
console.log(`screenshots → ${SHOT_DIR}`);

const browser = await chromium.launch({ executablePath: findChromium() });
try {
  for (const b of buildings) {
    const id = b.id;
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const text = String(msg.text() || '');
      // "Failed to load resource" console messages duplicate the response
      // listener below (which carries the failing URL and status) — skip
      // them here so a resource 404 is reported once, with its URL.
      if (/Failed to load resource/i.test(text)) return;
      errors.push(text);
    });
    page.on('pageerror', (err) => errors.push(String(err)));
    page.on('response', (res) => {
      if (res.status() >= 400 && !isDocumentedException(res.url())) {
        errors.push(`resource ${res.status()}: ${res.url()}`);
      }
    });
    // Requests aborted before any HTTP response (e.g. CSS connection reset,
    // net::ERR_FAILED) fire no response — listen for requestfailed too, with
    // the same documented-exception filter, so an aborted non-font asset
    // still fails the building.
    page.on('requestfailed', (req) => {
      if (isDocumentedException(req.url())) return;
      const reason = req.failure()?.errorText || 'aborted';
      errors.push(`request failed: ${reason}: ${req.url()}`);
    });
    const dayPath = join(SHOT_DIR, `${id}-day.png`);
    const nightPath = join(SHOT_DIR, `${id}-night.png`);
    try {
      await page.goto(URL, { waitUntil: 'load' });
      await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`, { timeout: 20000 });
      await page.evaluate(() => window.__DEJVICE_VALLEY__.startGame('free', 'Student', 'hybrid', 'Dejvice Labs', { showIntro: false }));
      await page.waitForTimeout(500);
      const teleported = await page.evaluate((bid) => window.__DEJVICE_VALLEY__.teleport(bid), id);
      await page.waitForTimeout(3300); // let the teleport zone banner hide (~3.2s)

      await page.evaluate((t) => window.__DEJVICE_VALLEY__.setTime(t), DAY_TIME);
      await page.evaluate(() => window.__DEJVICE_VALLEY__.togglePhotoMode(true));
      await page.waitForTimeout(WAIT_AFTER);
      await page.screenshot({ path: dayPath });

      await page.evaluate((t) => window.__DEJVICE_VALLEY__.setTime(t), NIGHT_TIME);
      await page.waitForTimeout(WAIT_AFTER);
      await page.screenshot({ path: nightPath });

      await page.evaluate(() => window.__DEJVICE_VALLEY__.togglePhotoMode(false));

      // --- assertions ---
      let shotOk = true;
      const shotErr = [];
      for (const [label, path] of [['day', dayPath], ['night', nightPath]]) {
        if (!existsSync(path) || statSync(path).size === 0) { shotErr.push(`${label}: missing/empty`); shotOk = false; continue; }
        const head = readFileSync(path).subarray(0, 8);
        if (!head.equals(PNG_MAGIC)) { shotErr.push(`${label}: not a PNG`); shotOk = false; }
      }
      if (shotOk) {
        const a = readFileSync(dayPath); const n = readFileSync(nightPath);
        if (a.equals(n)) { shotErr.push('day and night images identical'); shotOk = false; }
      }
      check(`${id}: ${teleported ? 'teleport ok' : 'teleport FAILED'} + day/night screenshots + 0 console/resource errors`,
        teleported && shotOk && errors.length === 0 && shotErr.length === 0,
        shotErr.length ? shotErr.join('; ') + (errors.length ? `; errors=${errors.length}` : '')
          : (errors.length ? `${errors.length} console/resource error(s)` : ''));
      if (errors.length) {
        for (const e of errors.slice(0, 5)) console.log(`   error: ${e.slice(0, 240)}`);
      }
    } catch (err) {
      check(`${id}: sweep error`, false, String(err).slice(0, 240));
    } finally {
      await ctx.close().catch(() => {});
    }
  }
} finally {
  await browser.close().catch(() => {});
  if (preview) { try { process.kill(-preview.pid); } catch {} }
}

const n = buildings.length;
console.log(`\nsweep: ${n - failures.length}/${n} buildings clean`);
if (failures.length) {
  console.log(`sweep: FAILED — ${failures.length} failing building(s)`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log('sweep: OK');
process.exit(0);
