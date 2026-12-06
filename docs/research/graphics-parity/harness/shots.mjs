#!/usr/bin/env node
// Graphics-parity screenshot harness: same scenes, same viewport, both forks.
// Reuses the chrome-discovery pattern from dejvice-valley/tests/verify-qa-sweep.mjs.
import { mkdirSync, existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '/tmp/dejvice-valley/node_modules/playwright-core/index.mjs';

const OUT = '/tmp/gfx-parity';
mkdirSync(OUT, { recursive: true });

function findChrome() {
  const cacheDir = join(homedir(), '.cache', 'ms-playwright');
  try {
    const shells = readdirSync(cacheDir).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse();
    for (const d of shells) {
      const p = join(cacheDir, d, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
      if (existsSync(p)) return p;
    }
  } catch {}
  return '/usr/bin/google-chrome';
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// [name, script (runs in page), waitAfter, captureFullPage]
const SCENES = (H, home) => ([
  ['01-title', null, 900, true],
  ['02-plaza-day', `window.${H}.startGame('free', 'Student', 'hybrid', 'Labs', { showIntro: false });
     window.${H}.teleport('${home}');
     window.${H}.setTime(600); window.${H}.setWeather('sunny'); window.${H}.setZoom(3);
     window.${H}.togglePhotoMode(true);`, 1600, false],
  ['03-plaza-night', `window.${H}.setTime(1290);`, 1300, false],
  ['04-wide-day', `window.${H}.setTime(600); window.${H}.setWeather('sunny'); window.${H}.setZoom(2);`, 1300, false],
  ['05-closeup-day', `window.${H}.setZoom(4);`, 1100, false],
  ['06-fog', `window.${H}.setZoom(3); window.${H}.setWeather('fog'); window.${H}.setTime(600);`, 1300, false],
  ['07-golden', `window.${H}.setWeather('golden'); window.${H}.setTime(1080);`, 1300, false],
  ['08-drizzle', `window.${H}.setWeather('drizzle'); window.${H}.setTime(900);`, 1300, false],
  ['09-street-downtown', `window.${H}.setWeather('sunny'); window.${H}.setTime(660); window.${H}.setZoom(3);
     window.${H}.teleport('${home === 'kulatak_plaza' ? 'dejvicka_kolej' : 'top_dog'}');`, 1400, false],
  ['10-food-street', `window.${H}.teleport('${home === 'kulatak_plaza' ? 'vscht' : 'freehouse'}');`, 1400, false],
]);

const TARGETS = [
  { key: 'dv', url: 'http://127.0.0.1:4311/', H: '__DEJVICE_VALLEY__', home: 'kulatak_plaza' },
  { key: 'bv', url: 'http://127.0.0.1:4312/', H: '__BERKELEY_VALLEY__', home: 'sproul_hall' },
];

const stats = {};
for (const t of TARGETS) {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  await page.goto(t.url, { waitUntil: 'load' });
  await wait(1800);
  for (const [name, code, extra, full] of SCENES(t.H, t.home)) {
    if (code) await page.evaluate(code);
    await wait(extra);
    const file = `${OUT}/${t.key}-${name}.png`;
    if (full) await page.screenshot({ path: file });
    else await page.locator('#game-canvas').screenshot({ path: file });
    stats[`${t.key}-${name}`] = await page.evaluate(() => {
      const c = document.getElementById('game-canvas');
      const g = c.getContext('2d');
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const seen = new Set();
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) {
        seen.add(((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3));
        sum += d[i] + d[i + 1] + d[i + 2];
      }
      return { w: c.width, h: c.height, colors: seen.size, meanLuma: +(sum / (d.length / 4) / 3).toFixed(1) };
    });
  }
  console.log(`[${t.key}] console errors: ${errs.length}`, errs.slice(0, 6));
  await browser.close();
}
console.log(JSON.stringify(stats, null, 1));
