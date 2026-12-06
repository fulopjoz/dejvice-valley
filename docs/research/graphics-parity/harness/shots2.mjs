#!/usr/bin/env node
// Interior + live-entity-count pass.
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '/tmp/dejvice-valley/node_modules/playwright-core/index.mjs';

function findChrome() {
  const cacheDir = join(homedir(), '.cache', 'ms-playwright');
  try {
    for (const d of readdirSync(cacheDir).filter((x) => x.startsWith('chromium_headless_shell-')).sort().reverse()) {
      const p = join(cacheDir, d, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
      if (existsSync(p)) return p;
    }
  } catch {}
  return '/usr/bin/google-chrome';
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

for (const t of [
  { key: 'dv', url: 'http://127.0.0.1:4311/', H: '__DEJVICE_VALLEY__' },
  { key: 'bv', url: 'http://127.0.0.1:4312/', H: '__BERKELEY_VALLEY__' },
]) {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(t.url, { waitUntil: 'load' });
  await wait(1800);
  await page.evaluate(`window.${t.H}.startGame('free','Student','hybrid','Labs',{showIntro:false});
     window.${t.H}.setTime(600); window.${t.H}.setZoom(3);`);
  await wait(1200);
  await page.evaluate(`window.${t.H}.enterStudio(true)`);
  await wait(1400);
  await page.screenshot({ path: `/tmp/gfx-parity/${t.key}-11-studio-t1.png` });
  await page.evaluate(`window.${t.H}.setHqTier(3)`);
  await wait(1400);
  await page.screenshot({ path: `/tmp/gfx-parity/${t.key}-12-studio-t3.png` });
  await page.evaluate(`window.${t.H}.exitStudio(true)`);
  await wait(900);
  // live counts: NPCs + wildlife as instantiated by the game's own systems
  const counts = await page.evaluate(async () => {
    const { createWorldMap } = await import('/src/world/mapData.js');
    const wm = createWorldMap();
    const npc = await import('/src/entities/npcSystem.js');
    const wild = await import('/src/entities/oskiAndWildlife.js');
    const n = typeof npc.createNpcSystem === 'function' ? npc.createNpcSystem(wm) : (npc.createNpcSystem?.default ? null : null);
    const npcs = n && typeof n.getRenderables === 'function' ? n.getRenderables().length : null;
    const w = typeof wild.createWildlifeSystem === 'function' ? wild.createWildlifeSystem(wm) : null;
    const wl = w && typeof w.getRenderables === 'function' ? w.getRenderables().length : null;
    const sky = w && typeof w.getSkyRenderables === 'function' ? w.getSkyRenderables().length : null;
    return { npcs, wildlife: wl, skyWildlife: sky };
  });
  console.log(t.key, JSON.stringify(counts));
  await browser.close();
}
