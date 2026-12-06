import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '/tmp/dejvice-valley/node_modules/playwright-core/index.mjs';
function findChrome() {
  const cacheDir = join(homedir(), '.cache', 'ms-playwright');
  try { for (const d of readdirSync(cacheDir).filter(x=>x.startsWith('chromium_headless_shell-')).sort().reverse()) {
    const p = join(cacheDir,d,'chrome-headless-shell-linux64','chrome-headless-shell'); if (existsSync(p)) return p; } } catch {}
  return '/usr/bin/google-chrome';
}
const wait = (ms)=>new Promise(r=>setTimeout(r,ms));
const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
const page = await browser.newPage({ viewport:{width:1280,height:800} });
await page.goto('http://127.0.0.1:4311/', { waitUntil:'load' });
await wait(1600);
await page.evaluate(`window.__DEJVICE_VALLEY__.startGame('free','Student','hybrid','Labs',{showIntro:false});
  window.__DEJVICE_VALLEY__.setTime(600); window.__DEJVICE_VALLEY__.setZoom(3); window.__DEJVICE_VALLEY__.togglePhotoMode(true);`);
await wait(1200);
for (const id of ['fs','fit','ciirc','informacni_centrum_cvut','sinkuleho_kolej']) {
  await page.evaluate(`window.__DEJVICE_VALLEY__.teleport('${id}')`);
  await wait(1100);
  await page.locator('#game-canvas').screenshot({ path:`/tmp/gfx-parity/dv-fb-${id}.png` });
}
await browser.close();
