#!/usr/bin/env node
// In-page measurement: bake every building sprite and every prop variant, hash the
// canvases, and report how many distinct visuals the world actually renders.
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

const TARGETS = [
  { key: 'dv', url: 'http://127.0.0.1:4311/' },
  { key: 'bv', url: 'http://127.0.0.1:4312/' },
];

for (const t of TARGETS) {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(t.url, { waitUntil: 'load' });
  await new Promise((r) => setTimeout(r, 2000));
  const res = await page.evaluate(async () => {
    const { createWorldMap } = await import('/src/world/mapData.js');
    const { createBuildingSprites } = await import('/src/art/buildings.js');
    const { createPropsAndFloraBank } = await import('/src/art/propsAndFlora.js');
    const wm = createWorldMap();
    const sprites = createBuildingSprites(wm);
    const hashOf = (cv) => {
      if (!cv) return 'NULL';
      const g = cv.getContext('2d');
      const d = g.getImageData(0, 0, cv.width, cv.height).data;
      let h = 2166136261;
      for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); }
      return (h >>> 0).toString(16);
    };
    const byId = {};
    for (const e of sprites.list) {
      byId[e.id] = { base: hashOf(e.baseCanvas), night: hashOf(e.nightCanvas), w: e.baseCanvas?.width, h: e.baseCanvas?.height };
    }
    const baseGroups = {};
    for (const [id, v] of Object.entries(byId)) (baseGroups[v.base] ||= []).push(id);
    const bank = createPropsAndFloraBank();
    const propHashes = {};
    for (const [k, list] of Object.entries(bank.props)) propHashes[k] = list.map((s) => hashOf(s?.canvas));
    return {
      buildingCount: sprites.list.length,
      distinctBaseSprites: Object.keys(baseGroups).length,
      clonedGroups: Object.values(baseGroups).filter((g) => g.length > 1).map((g) => ({ n: g.length, ids: g.slice(0, 4) })),
      propKeys: Object.keys(propHashes).length,
      propVariantsDistinct: Object.fromEntries(Object.entries(propHashes).map(([k, v]) => [k, new Set(v).size])),
      boothTier: null,
    };
  });
  console.log(t.key, JSON.stringify(res, null, 1));
  await browser.close();
}
