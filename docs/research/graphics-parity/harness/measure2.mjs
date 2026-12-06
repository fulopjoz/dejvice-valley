import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '/tmp/dejvice-valley/node_modules/playwright-core/index.mjs';
function findChrome(){const c=join(homedir(),'.cache','ms-playwright');try{for(const d of readdirSync(c).filter(x=>x.startsWith('chromium_headless_shell-')).sort().reverse()){const p=join(c,d,'chrome-headless-shell-linux64','chrome-headless-shell');if(existsSync(p))return p;}}catch{}return '/usr/bin/google-chrome';}
const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
const page = await browser.newPage({ viewport:{width:1280,height:800} });
await page.goto('http://127.0.0.1:4311/', { waitUntil:'load' });
await new Promise(r=>setTimeout(r,1800));
const out = await page.evaluate(async () => {
  const { createWorldMap } = await import('/src/world/mapData.js');
  const { createBuildingSprites } = await import('/src/art/buildings.js');
  const wm = createWorldMap();
  const { sprites } = createBuildingSprites(wm);
  const res = [];
  for (const id of ['informacni_centrum_cvut','pfp_gate','ppf_gate','skautska_klubovna','vn_laborator','masarykuv_ustav_vyssich_studii','urad_prumysloveho_vlastnictvi','bistro_muvs']) {
    const e = sprites.get(id); if (!e) continue;
    const cv = e.baseCanvas, g = cv.getContext('2d');
    const d = g.getImageData(0,0,cv.width,cv.height).data;
    let touchLeft=0, touchRight=0;
    for (let y=0;y<cv.height;y++) {
      if (d[(y*cv.width)*4+3] > 0) touchLeft++;
      if (d[(y*cv.width+cv.width-1)*4+3] > 0) touchRight++;
    }
    res.push({ id, w: cv.width, h: cv.height, opaqueAtLeftEdge: touchLeft, opaqueAtRightEdge: touchRight });
  }
  return res;
});
console.log(JSON.stringify(out,null,1));
await browser.close();
