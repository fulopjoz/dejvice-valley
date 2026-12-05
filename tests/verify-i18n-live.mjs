#!/usr/bin/env node
// verify-i18n-live — durable browser falsification for the Dejvice slice.
//
// Boots the BUILT dist (vite preview, port 4173) in headless Chromium and runs:
//   Pass A (EN preset):   story boot → intro CTA → studio; HUD/banner language;
//                         dorm-door re-entry via the real E path; booth E → sales.
//   Pass B (CS preset):   same HUD/banner surfaces in Czech (free boot, no intro).
//   Pass C (LIVE toggle): CS boot → title-screen EN toggle → HUD/banner rebind
//                         mid-session via setLang — banner created before the
//                         toggle must refresh (zone-banner live rebind).
//
// Every pass asserts zero console/page errors. Exit 0 only if all checks pass.
//
// Usage: node tests/verify-i18n-live.mjs [--skip-build]
// Chromium discovery: env DV_CHROMIUM, then ~/.cache/ms-playwright
// chromium_headless_shell-*, then /usr/bin/google-chrome.

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 4173;
const URL = `http://127.0.0.1:${PORT}/`;
const SKIP_BUILD = process.argv.includes('--skip-build');

// ---- Expected strings (from locales/*.js + docs/contract/world-contract.json) ----
const EXPECT = {
  questTitle: { en: 'First Day in Dejvice', cs: 'První den v Dejvicích' },
  questStep: { en: 'Exit the dorm', cs: 'Vyjdi z koleje' },
  bucks: { en: 'Crowns', cs: 'Koruny' },
  phase: { en: 'Morning', cs: 'Ráno' },
  mobility: { en: 'Walk', cs: 'Chůze' },
  bannerPlaza: { en: 'Victory Square plaza (Kulaťák)', cs: 'Kulaťák náměstí' },
  bannerDorm: { en: 'Dejvice Dormitory', cs: 'Dejvická kolej' },
  bannerBooth: { en: 'Kulaťák Launch Booth', cs: 'Kulaťák Launch Booth' },
  tier1: { en: 'Cozy Dorm Desk', cs: 'Studentský pokoj' },
  storyChapter: { en: 'Chapter 1 · Morning at the Dorm', cs: 'Kapitola 1 · Ráno na koleji' },
};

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
const state = `(window.__DEJVICE_VALLEY__ && __DEJVICE_VALLEY__.getState()) || null`;

async function waitActiveScene(page, scene, ms = 15000) {
  await page.waitForFunction(
    (s) => {
      const st = (window.__DEJVICE_VALLEY__ && __DEJVICE_VALLEY__.getState()) || null;
      return st && st.activeScene === s;
    },
    scene,
    { timeout: ms },
  );
}

async function bootStory(page) {
  await page.evaluate(() => __DEJVICE_VALLEY__.startGame('story', 'Student', 'hybrid', 'Dejvice Labs', { showIntro: true }));
  await page.waitForSelector('.sv-story-modal', { timeout: 15000 });
  const chapter = await page.evaluate(readText('.sv-story-chapter'));
  await page.click('.sv-story-modal .sv-btn-gold');
  await waitActiveScene(page, 'studio');
  return chapter;
}

async function hudLanguageChecks(page, lang, prefix) {
  const questTitle = await page.evaluate(readText('.sv-quest-title'));
  check(`${prefix} quest title`, questTitle === EXPECT.questTitle[lang], questTitle);
  const questStep = await page.evaluate(readText('.sv-quest-desc'));
  check(`${prefix} quest step`, questStep === EXPECT.questStep[lang], questStep);
  const bucks = await page.evaluate(readText('.sv-bucks-label'));
  check(`${prefix} currency label`, bucks === EXPECT.bucks[lang], bucks);
  const phase = await page.evaluate(readText('.sv-phase-tag'));
  check(`${prefix} time-of-day`, phase === EXPECT.phase[lang], phase);
  const mob = await page.evaluate(readText('.sv-mob-label'));
  check(`${prefix} mobility label`, mob === EXPECT.mobility[lang], mob);
}

async function bannerName(page) {
  return page.evaluate(readText('.sv-zone-name'));
}

async function collectErrors(page, bucket) {
  page.on('pageerror', (err) => bucket.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') bucket.push(`console.error: ${msg.text()}`);
  });
}

// ---------------------------------------------------------------------------
async function main() {
  const exe = findChromium();
  console.log(`verify-i18n-live: chromium = ${exe}`);

  if (!SKIP_BUILD && !existsSync(join(ROOT, 'dist', 'index.html'))) {
    console.log('verify-i18n-live: dist missing — building first…');
    const build = spawnSync(process.execPath, [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'build'], {
      cwd: ROOT,
      stdio: 'inherit',
    });
    if (build.status !== 0) throw new Error('vite build failed');
  }

  const preview = spawn(
    process.execPath,
    [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--port', String(PORT), '--strictPort'],
    { cwd: ROOT, stdio: 'ignore' },
  );
  let browser;
  try {
    await waitForHttp(URL, 30000);
    browser = await chromium.launch({
      executablePath: exe,
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    });

    // ---- Pass A: EN preset — story boot, CTA, E-path falsification ----
    {
      const ctx = await browser.newContext();
      await ctx.addInitScript(() => {
        window.localStorage.setItem('dejvice_valley_lang_v1', 'en');
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      const errors = [];
      collectErrors(page, errors);
      await page.goto(URL, { waitUntil: 'load' });
      await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`);

      const chapter = await bootStory(page);
      check('A story chapter EN', chapter === EXPECT.storyChapter.en, chapter);

      const studioBanner = await bannerName(page);
      check('A studio tier banner EN', studioBanner === EXPECT.tier1.en, studioBanner);

      // HUD language assertions while still in the studio
      await hudLanguageChecks(page, 'en', 'A(boot)');

      // Exit the dorm → back to the spawn door (overworld)
      await page.evaluate(() => __DEJVICE_VALLEY__.exitStudio(true));
      await waitActiveScene(page, 'overworld');

      // E at the dorm door re-enters the studio (real interact path)
      await page.evaluate(() => {
        __DEJVICE_VALLEY__.closeModals();
        __DEJVICE_VALLEY__.teleport('dejvicka_kolej');
      });
      await page.waitForTimeout(300);
      await page.evaluate(() => __DEJVICE_VALLEY__.interact());
      await waitActiveScene(page, 'studio');
      check('A dorm-door E re-enters studio', true);

      // E at the booth opens the sales modal (real interact path)
      await page.evaluate(() => {
        __DEJVICE_VALLEY__.exitStudio(true);
        __DEJVICE_VALLEY__.teleport('kulatak_booth');
      });
      await waitActiveScene(page, 'overworld');
      await page.waitForTimeout(300);
      const boothBanner = await bannerName(page);
      check('A booth banner', boothBanner === EXPECT.bannerBooth.en, boothBanner);
      await page.evaluate(() => __DEJVICE_VALLEY__.interact());
      await page.waitForSelector('.sv-modal-backdrop', { timeout: 10000 });
      const boothTitle = await page.evaluate(readText('.sv-modal-title'));
      check('A booth E opens sales', /booth/i.test(boothTitle || ''), boothTitle);

      // Plaza banner in EN (contract name_en verbatim)
      await page.evaluate(() => {
        __DEJVICE_VALLEY__.closeModals();
        __DEJVICE_VALLEY__.teleport('kulatak_plaza');
      });
      await page.waitForTimeout(200);
      const plaza = await bannerName(page);
      check('A plaza banner EN', plaza === EXPECT.bannerPlaza.en, plaza);

      check('A zero console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
      await ctx.close();
    }

    // ---- Pass B: CS preset — same surfaces in Czech ----
    {
      const ctx = await browser.newContext();
      await ctx.addInitScript(() => {
        window.localStorage.setItem('dejvice_valley_lang_v1', 'cs');
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      const errors = [];
      collectErrors(page, errors);
      await page.goto(URL, { waitUntil: 'load' });
      await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`);

      await page.evaluate(() => __DEJVICE_VALLEY__.startGame('story'));
      await waitActiveScene(page, 'overworld');
      await hudLanguageChecks(page, 'cs', 'B');

      await page.evaluate(() => __DEJVICE_VALLEY__.teleport('dejvicka_kolej'));
      await page.waitForTimeout(200);
      check('B dorm banner CS', (await bannerName(page)) === EXPECT.bannerDorm.cs, await bannerName(page));

      await page.evaluate(() => __DEJVICE_VALLEY__.teleport('kulatak_plaza'));
      await page.waitForTimeout(200);
      check('B plaza banner CS', (await bannerName(page)) === EXPECT.bannerPlaza.cs, await bannerName(page));

      // E at the booth opens sales in CS too (mechanism is language-agnostic)
      await page.evaluate(() => __DEJVICE_VALLEY__.teleport('kulatak_booth'));
      await page.waitForTimeout(300);
      await page.evaluate(() => __DEJVICE_VALLEY__.interact());
      await page.waitForSelector('.sv-modal-backdrop', { timeout: 10000 });
      const boothTitle = await page.evaluate(readText('.sv-modal-title'));
      check('B booth E opens sales', /booth|kulaťák/i.test(boothTitle || ''), boothTitle);

      check('B zero console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
      await ctx.close();
    }

    // ---- Pass C: LIVE toggle — banner/labels rebind mid-session ----
    {
      const ctx = await browser.newContext(); // default CS
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      const errors = [];
      collectErrors(page, errors);
      await page.goto(URL, { waitUntil: 'load' });
      await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`);

      // Real user path: title-screen CS/EN toggle (calls the app's own setLang)
      await page.click('.sv-lang-btn[data-lang="en"]');
      const pressed = await page.evaluate(
        `document.querySelector('.sv-lang-btn[data-lang="en"]')?.getAttribute('aria-pressed')`,
      );
      check('C title toggle EN', pressed === 'true', `aria-pressed=${pressed}`);

      await page.evaluate(() => __DEJVICE_VALLEY__.startGame('story'));
      await waitActiveScene(page, 'overworld');
      await hudLanguageChecks(page, 'en', 'C(toggle)');

      await page.evaluate(() => __DEJVICE_VALLEY__.teleport('kulatak_plaza'));
      await page.waitForTimeout(200);
      check('C plaza banner EN', (await bannerName(page)) === EXPECT.bannerPlaza.en, await bannerName(page));

      // Mid-session toggle back to CS: the banner created BEFORE the toggle must rebind
      await page.evaluate(() => __DEJVICE_VALLEY__.setLang('cs'));
      await page.waitForTimeout(250);
      check(
        'C banner live rebind CS',
        (await bannerName(page)) === EXPECT.bannerPlaza.cs,
        await bannerName(page),
      );
      check(
        'C quest rebind CS',
        (await page.evaluate(readText('.sv-quest-title'))) === EXPECT.questTitle.cs,
        await page.evaluate(readText('.sv-quest-title')),
      );

      check('C zero console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
      await ctx.close();
    }

    // ---- Pass D: CS booth-loop falsification (T3 fix round 2) ----
    // 3 NPC talks + 1 booth sale in Czech → all Czech/Dejvice toasts;
    // after closing the booth, the m1_proof beat must surface in Czech
    // (no raw Berkeley/Sproul content anywhere in the loop).
    {
      const ctx = await browser.newContext();
      await ctx.addInitScript(() => {
        window.localStorage.setItem('dejvice_valley_lang_v1', 'cs');
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      const errors = [];
      collectErrors(page, errors);
      await page.goto(URL, { waitUntil: 'load' });
      await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`);

      await page.evaluate(() => __DEJVICE_VALLEY__.startGame('story'));
      await waitActiveScene(page, 'overworld');

      // 3 NPC talks — real overworld interact path (records talkedNpcs + opens the dialogue)
      for (const npcId of ['npc_slice_1', 'npc_slice_2', 'npc_slice_3']) {
        const opened = await page.evaluate((id) => __DEJVICE_VALLEY__.talkNpc(id), npcId);
        await page.waitForSelector('.sv-dialogue-backdrop', { timeout: 10000 });
        const name = await page.evaluate(readText('.sv-npc-name'));
        await page.mouse.click(10, 10);
        await page.waitForTimeout(250);
        const closed = await page.evaluate(
          () => !document.querySelector('.sv-dialogue-backdrop'),
        );
        check(`D talk ${npcId}`, opened === npcId && closed, `name=${name}`);
      }

      // 1 sale — real engine sale path via the QA hook (craft → refine → sell)
      const sale = await page.evaluate(() => {
        const res = __DEJVICE_VALLEY__.craftAndSellDemo();
        const st = __DEJVICE_VALLEY__.getStartupState();
        return {
          ok: Boolean(res?.sellRes?.ok),
          toast: res?.sellRes?.toast,
          quote: res?.sellRes?.quote,
          completed: st?.milestonesCompleted || [],
          pending: st?.pendingStoryBeats || [],
        };
      });
      check('D sale ok', sale.ok === true, String(sale.toast));
      check(
        'D sale toast Czech',
        /Prodáno/.test(sale.toast || '') && /Kulaťáku/.test(sale.toast || ''),
        sale.toast,
      );
      check(
        'D sale quote Czech/Dejvice',
        Boolean(sale.quote) && !/Bear Bucks|Sproul|Sather|Go Bears|Chadwick|Berkeley/.test(sale.quote),
        sale.quote,
      );
      check('D m1 milestone completed', sale.completed.includes('m1_proof'), sale.completed.join(','));
      check('D m1 beat queued', sale.pending.includes('m1_proof'), sale.pending.join(','));

      // Close the booth path → m1_proof beat surfaces in Czech (no raw Berkeley content)
      await page.evaluate(() => __DEJVICE_VALLEY__.openSproulBooth());
      await page.waitForSelector('.sv-modal-backdrop', { timeout: 10000 });
      // click the corner of the backdrop (hits the backdrop itself, not the modal)
      await page.mouse.click(10, 10);
      await page.waitForSelector('.sv-story-modal', { timeout: 15000 });
      const beatText = await page.evaluate(
        () => (document.querySelector('.sv-story-modal')?.textContent || '').trim(),
      );
      check(
        'D story beat Czech',
        /Akt I/.test(beatText) && /Vojta/.test(beatText) && /Shipnul\.to/.test(beatText),
        beatText.slice(0, 140),
      );
      check(
        'D no raw m1_proof',
        !/Chadwick Vance|Enter Chadwick|Sproul|Greek Theatre|Memorial Glade|Golden Bear|Bear Bucks|Go Bears/.test(beatText),
        '',
      );
      check('D zero console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
      await ctx.close();
    }

    // ---- Pass E: EN new-content surfaces (T5 R3) ----
    // EN t-render of every new Menza/Hotel/Transit string must be English —
    // no raw Czech, no raw fallback.
    {
      const ctx = await browser.newContext();
      await ctx.addInitScript(() => {
        window.localStorage.setItem('dejvice_valley_lang_v1', 'en');
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      const errors = [];
      collectErrors(page, errors);
      await page.goto(URL, { waitUntil: 'load' });
      await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`);
      await page.evaluate(() => __DEJVICE_VALLEY__.startGame('story', 'Student', 'hybrid', 'Dejvice Labs', { showIntro: false }));
      await page.waitForTimeout(400);

      // 1. Menza shop — EN title, subtitle, greeting, item names + descriptions
      await page.evaluate(() => {
        __DEJVICE_VALLEY__.teleport('menza_studentsky_dum');
        __DEJVICE_VALLEY__.interact();
      });
      await page.waitForSelector('.sv-shop-modal', { timeout: 10000 });
      const menza = await page.evaluate(() => {
        const m = document.querySelector('.sv-shop-modal');
        return {
          title: m.querySelector('.sv-modal-title')?.textContent.trim(),
          sub: m.querySelector('.sv-modal-sub')?.textContent.trim(),
          greeting: m.querySelector('.sv-inset-box')?.textContent.trim(),
          name: [...m.querySelectorAll('.sv-shop-item-name')].map((e) => e.textContent.trim()),
          descs: [...m.querySelectorAll('.sv-shop-item-desc')].map((e) => e.textContent.trim()),
        };
      });
      check('E menza title EN', menza.title === 'Studentský dům Canteen', menza.title);
      check('E menza subtitle EN', menza.sub?.includes('Canteen'), menza.sub);
      check('E menza greeting EN', /Welcome/.test(menza.greeting || ''), menza.greeting);
      check('E menza items EN', menza.name.length === 3 && menza.name.includes('Tomato Soup') && menza.name.includes('Chicken Schnitzel'), JSON.stringify(menza.name));
      check('E menza descriptions EN', menza.descs.some((d) => /mid-afternoon/.test(d)) && menza.descs.some((d) => /creamy/.test(d)), JSON.stringify(menza.descs));
      await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());

      // 2. Technická menza
      await page.evaluate(() => {
        __DEJVICE_VALLEY__.teleport('technicka_menza');
        __DEJVICE_VALLEY__.interact();
      });
      await page.waitForSelector('.sv-shop-modal', { timeout: 10000 });
      const tech = await page.evaluate(() => {
        const m = document.querySelector('.sv-shop-modal');
        return {
          title: m.querySelector('.sv-modal-title')?.textContent.trim(),
          greeting: m.querySelector('.sv-inset-box')?.textContent.trim(),
          name: [...m.querySelectorAll('.sv-shop-item-name')].map((e) => e.textContent.trim()),
          descs: [...m.querySelectorAll('.sv-shop-item-desc')].map((e) => e.textContent.trim()),
        };
      });
      check('E technicka title EN', tech.title === 'Technická Canteen', tech.title);
      check('E technicka greeting EN', /Welcome/.test(tech.greeting || ''), tech.greeting);
      check('E technicka items EN', tech.name.includes('Workshop Lunch') && tech.name.includes('Technická Soup'), JSON.stringify(tech.name));
      check('E technicka descriptions EN', tech.descs.some((d) => /people who build/.test(d)), JSON.stringify(tech.descs));
      await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());

      // 3. Hotel International — items incl. the repaired tea
      await page.evaluate(() => {
        __DEJVICE_VALLEY__.teleport('hotel_international');
        __DEJVICE_VALLEY__.interact();
      });
      await page.waitForSelector('.sv-shop-modal', { timeout: 10000 });
      const hotel = await page.evaluate(() => {
        const m = document.querySelector('.sv-shop-modal');
        return {
          title: m.querySelector('.sv-modal-title')?.textContent.trim(),
          greeting: m.querySelector('.sv-inset-box')?.textContent.trim(),
          name: [...m.querySelectorAll('.sv-shop-item-name')].map((e) => e.textContent.trim()),
          descs: [...m.querySelectorAll('.sv-shop-item-desc')].map((e) => e.textContent.trim()),
        };
      });
      check('E hotel title EN', hotel.title === 'Hotel International Prague', hotel.title);
      check('E hotel greeting EN', /lobby café/.test(hotel.greeting || ''), hotel.greeting);
      check('E hotel items EN', hotel.name.includes('Lobby Latte') && hotel.name.includes('Royal Tea'), JSON.stringify(hotel.name));
      check('E hotel descriptions EN', hotel.descs.some((d) => /kept its charm/.test(d)), JSON.stringify(hotel.descs));
      await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());

      // 4. Transit modal — EN name/address/description/fareLabel for all 3 stops
      await page.evaluate(() => __DEJVICE_VALLEY__.openTransitModal());
      await page.waitForSelector('.sv-transit-modal', { timeout: 10000 });
      const transit = await page.evaluate(() => document.querySelector('.sv-transit-modal')?.textContent || '');
      check('E transit modal includes Metro A', /Metro line A/.test(transit) && /brisk hop/.test(transit), transit.slice(0, 220));
      check('E transit modal includes both tram hops', /back to Thákurova/.test(transit) && /short hop/.test(transit), transit.slice(0, 220));
      check('E transit fare rendered Free', /Free/.test(transit), transit.slice(0, 120));
      await page.evaluate(() => __DEJVICE_VALLEY__.closeModals?.());

      // 5. Transit trip toast — EN then CS (T5 R3 keyed toasts)
      await page.evaluate(() => {
        __DEJVICE_VALLEY__.teleport('metro_dejvicka');
        __DEJVICE_VALLEY__.interact();
      });
      await page.waitForFunction(
        () => [...document.querySelectorAll('.sv-toast')].some((el) => /Arrived at/.test(el.textContent)),
        undefined,
        { timeout: 10000 },
      );
      const enTripToast = await page.evaluate(() => {
        const toasts = [...document.querySelectorAll('.sv-toast')].map((e) => e.textContent.trim());
        return toasts[toasts.length - 1] || '';
      });
      check('E transit trip toast EN', /Arrived at/.test(enTripToast) && /Metro line A/.test(enTripToast), enTripToast.slice(0, 160));

      await page.evaluate(() => __DEJVICE_VALLEY__.setLang('cs'));
      await page.evaluate(() => {
        __DEJVICE_VALLEY__.teleport('metro_dejvicka');
        __DEJVICE_VALLEY__.interact();
      });
      await page.waitForFunction(
        () => [...document.querySelectorAll('.sv-toast')].some((el) => /Cíl/.test(el.textContent) && !/Arrived at/.test(el.textContent)),
        undefined,
        { timeout: 10000 },
      );
      const csTripToast = await page.evaluate(() => {
        const toasts = [...document.querySelectorAll('.sv-toast')].map((e) => e.textContent.trim());
        return toasts[toasts.length - 1] || '';
      });
      check('E transit trip toast CS', !/Arrived at/.test(csTripToast) && /Cíl/.test(csTripToast) && /Metro A/.test(csTripToast), csTripToast.slice(0, 160));
      await page.evaluate(() => __DEJVICE_VALLEY__.setLang('en'));

      check('E zero console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
      await ctx.close();
    }

    // ---- Pass F: CS studio interiors — bilingual surface falsification (T6 F1) ----
    // Czech session → bed, printer, packaging, sweep bell, workbench:
    // every visible title/body/button is Czech; no Jacobs/Haas/SkyDeck anywhere.
    {
      const ctx = await browser.newContext();
      await ctx.addInitScript(() => {
        window.localStorage.setItem('dejvice_valley_lang_v1', 'cs');
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      const errors = [];
      collectErrors(page, errors);
      await page.goto(URL, { waitUntil: 'load' });
      await page.waitForFunction(`Boolean(window.__DEJVICE_VALLEY__)`);

      await page.evaluate(() => __DEJVICE_VALLEY__.startGame('story', 'Student', 'fit', 'Dejvice Labs', { showIntro: false }));
      await page.waitForTimeout(400);
      await page.evaluate(() => {
        __DEJVICE_VALLEY__.setHqTier(1);
        __DEJVICE_VALLEY__.enterStudio(true);
      });
      await page.waitForTimeout(150);

      const stationDoor = {
        studio_bed: { x: 4, y: 5 },
        station_3d_printer: { x: 17, y: 5 },
        station_packaging: { x: 17, y: 11 },
        station_sweep_bell: { x: 14, y: 13 },
        bench_0: { x: 6, y: 7 },
        bench_1: { x: 9, y: 7 },
      };
      const NO_LEFTOVER = /Jacobs|Haas|SkyDeck|Sky Deck|UC Berkeley/i;

      async function engage(station, readyText = null) {
        const door = stationDoor[station];
        await page.evaluate(({ x, y }) => __DEJVICE_VALLEY__.moveInStudio(x, y), door);
        const resolved = await page.evaluate(() => {
          __DEJVICE_VALLEY__.interact();
          return __DEJVICE_VALLEY__.lastResolvedTarget();
        });
        // Bed infobox body renders via a typewriter — wait for it to finish.
        if (readyText) {
          await page.waitForFunction(
            (s) => document.querySelector('.sv-dialogue-text')?.textContent?.includes(s),
            readyText,
            { timeout: 10000 },
          );
        }
        const text = await page.evaluate(() => {
          const modal = document.querySelector('.sv-modal-backdrop');
          const modalHtml = modal ? modal.innerHTML : '';
          const toasts = [...document.querySelectorAll('.sv-toast')].map((t) => t.textContent || '').join(' | ');
          return { modalHtml, toasts, hasModal: Boolean(modal), hasToast: Boolean(document.querySelector('.sv-toast')) };
        });
        return { resolved, ...text };
      }

      // ---- bed ----
      const bed = await engage('studio_bed', 'spaním');
      check('F bed: resolved', bed.resolved === 'studio_bed', `resolved=${bed.resolved}`);
      check('F bed: title/body/button Czech', bed.hasModal && /Odpočiň si/.test(bed.modalHtml) && /spaním/.test(bed.modalHtml) && /Spát do rána/.test(bed.modalHtml), bed.modalHtml.slice(0, 220));
      check('F bed: no leftover English brands', !NO_LEFTOVER.test(bed.modalHtml), '');
      await page.evaluate(() => __DEJVICE_VALLEY__.closeModals());

      // ---- printer ----
      const printer = await engage('station_3d_printer');
      check('F printer: resolved', printer.resolved === 'station_3d_printer', `resolved=${printer.resolved}`);
      check('F printer: title Czech', printer.hasModal && /3D tiskárna/.test(printer.modalHtml), printer.modalHtml.slice(0, 220));
      check('F printer: subtitle Czech', printer.hasModal && /vyleštěné díly/.test(printer.modalHtml), '');
      check('F printer: no leftover English brands', !NO_LEFTOVER.test(printer.modalHtml), '');
      await page.evaluate(() => __DEJVICE_VALLEY__.closeModals());

      // ---- packaging ----
      const packaging = await engage('station_packaging');
      check('F packaging: resolved', packaging.resolved === 'station_packaging', `resolved=${packaging.resolved}`);
      check('F packaging: title Czech', packaging.hasModal && /Balicí stůl/.test(packaging.modalHtml), packaging.modalHtml.slice(0, 220));
      check('F packaging: subtitle Czech', packaging.hasModal && /balené edice/.test(packaging.modalHtml), '');
      check('F packaging: no leftover English brands', !NO_LEFTOVER.test(packaging.modalHtml), '');
      await page.evaluate(() => __DEJVICE_VALLEY__.closeModals());

      // ---- sweep bell ----
      const sweep = await engage('station_sweep_bell');
      check('F sweep bell: resolved', sweep.resolved === 'station_sweep_bell', `resolved=${sweep.resolved}`);
      check('F sweep bell: toast Czech', sweep.hasToast && /milník 4|Ranní úklid/.test(sweep.toasts), sweep.toasts.slice(0, 200));
      check('F sweep bell: no leftover English brands', !NO_LEFTOVER.test(sweep.toasts), '');
      await page.evaluate(() => __DEJVICE_VALLEY__.closeModals());

      // ---- workbench ----
      const bench = await engage('bench_0');
      check('F workbench: resolved', bench.resolved === 'bench_0', `resolved=${bench.resolved}`);
      check('F workbench: title Czech', bench.hasModal && /Pracovní stůl/.test(bench.modalHtml), bench.modalHtml.slice(0, 220));
      check('F workbench: start button Czech', bench.hasModal && /Spustit stavbu/.test(bench.modalHtml), '');
      check('F workbench: no leftover English brands', !NO_LEFTOVER.test(bench.modalHtml), '');
      await page.evaluate(() => __DEJVICE_VALLEY__.closeModals());

      // ---- Pass F2: real craft/refine lifecycle — both refiners, quality 2 + 4,
      // floating text, zero-energy path, complete Czech strings ----
      // Flow A: printer (Silver). Flow B: packaging (4.0). Invalid repeated
      // refinement for both kinds. Asserts every toast/status/float is Czech
      // with no English lifecycle words (Haas/Bench/Tinker/Harvest/Collect/raw/
      // refine/Regular/Polished/Boxed/COLLECTED/Low Energy).
      const LIFECYCLE_NO_EN = /Haas|Bench|Tinker|Harvest|Collect|raw|refine|Regular|Polished|Boxed|COLLECTED|Low Energy/i;
      const lifecycleChecks = [];
      const lifecycleToasts = [];

      async function readToasts() {
        return page.evaluate(() => [...document.querySelectorAll('.sv-toast')].map((t) => t.textContent || '').join(' | '));
      }

      async function readFloats() {
        return page.evaluate(() => [...document.querySelectorAll('.sv-floating-text')].map((t) => t.textContent || '').join(' | '));
      }

      async function clickButton(re) {
        return page.evaluate((re) => {
          const rx = new RegExp(re);
          const btn = [...document.querySelectorAll('.sv-modal-backdrop button')].find((b) => !b.disabled && rx.test(b.textContent || ''));
          if (btn) { btn.click(); return true; }
          return false;
        }, re);
      }

      async function waitForButton(re, timeout = 8000) {
        await page.waitForFunction((re) => {
          const rx = new RegExp(re);
          return [...document.querySelectorAll('.sv-modal-backdrop button')].some((b) => !b.disabled && rx.test(b.textContent || ''));
        }, re, { timeout }).catch(() => {});
      }

      async function benchReady(slotIdx) {
        return page.evaluate((i) => {
          const st = window.__DEJVICE_VALLEY__.getStartupState();
          const b = st?.workbenches?.[i];
          return b ? Boolean(b.ready) : false;
        }, slotIdx);
      }

      async function lastProductIndex() {
        return page.evaluate(() => {
          const st = window.__DEJVICE_VALLEY__.getStartupState();
          return Math.max(0, (st?.inventory?.length || 1) - 1);
        });
      }

      async function readModalHtml() {
        return page.evaluate(() => document.querySelector('.sv-modal-backdrop')?.innerHTML || '');
      }

      async function driveLifecycle(slotIdx, refinerKind, refineButtonRe, refinerName, quality, qualityExpect, refinedOutExpect, boxedExpect, starExpectRe, refineBadgeExpectRe, randDraw = 0.7) {
        const door = stationDoor[`bench_${slotIdx}`];
        await page.evaluate(({ x, y }) => __DEJVICE_VALLEY__.moveInStudio(x, y), door);
        await page.evaluate(() => __DEJVICE_VALLEY__.interact());
        await page.waitForTimeout(250);
        const started = await page.evaluate(() => {
          const card = [...document.querySelectorAll('.sv-blueprint-card')].find((c) => /zine/i.test(c.textContent || ''));
          if (!card) return false;
          const btn = card.querySelector('button');
          if (btn && !btn.disabled) { btn.click(); return true; }
          return false;
        });
        const startToast = await readToasts();
        lifecycleToasts.push(startToast);
        check(`L ${refinerName}: start resolved`, started === true, startToast.slice(0, 160));
        // Pin quality + deterministic quality roll (the game's own logic, controlled)
        await page.evaluate((r) => { Math.random = () => r; }, randDraw);
        await page.evaluate(({ i, q }) => __DEJVICE_VALLEY__.setBenchQuality(i, q), { i: slotIdx, q: quality });
        await page.waitForFunction(() => [...document.querySelectorAll('.sv-modal-backdrop button')].some((b) => /Doladit/.test(b.textContent || '') && !b.disabled), { timeout: 6000 }).catch(() => {});
        const clicked = await clickButton('Doladit');
        await page.waitForFunction((i) => {
          const st = window.__DEJVICE_VALLEY__.getStartupState();
          return Boolean(st?.workbenches?.[i]?.ready);
        }, slotIdx, { timeout: 8000 }).catch(() => {});
        const tinkerToast = await readToasts();
        lifecycleToasts.push(tinkerToast);
        check(`L ${refinerName}: tinker resolved (quality ${quality})`, clicked === true && await benchReady(slotIdx), tinkerToast.slice(0, 160));
        // Harvest
        await waitForButton('Sklízet', 6000);
        const harvested = await clickButton('Sklízet');
        await page.waitForTimeout(400);
        const harvestToast = await readToasts();
        lifecycleToasts.push(harvestToast);
        check(`L ${refinerName}: harvest resolved — complete string`,
          harvested === true && /Sklizeno/.test(harvestToast) && new RegExp(qualityExpect).test(harvestToast) && /surový výrobek · zvýší hodnotu až 3,4× 3D tiskem!/.test(harvestToast),
          harvestToast.slice(0, 200));
        const harvestFloat = await readFloats();
        lifecycleToasts.push(harvestFloat);
        check(`L ${refinerName}: harvest float present`, /SKLIZENO/.test(harvestFloat), harvestFloat.slice(0, 160));
        await page.evaluate(() => __DEJVICE_VALLEY__.closeModals());
        await page.waitForTimeout(200);
        // Refine via the real refiner door
        await page.evaluate((kind) => {
          const d = kind === 'packaging' ? { x: 17, y: 11 } : { x: 17, y: 5 };
          window.__DEJVICE_VALLEY__.moveInStudio(d.x, d.y);
          window.__DEJVICE_VALLEY__.interact();
        }, refinerKind);
        await page.waitForTimeout(250);
        const refineClicked = await page.evaluate((re) => {
          const rx = new RegExp(re);
          // The pick-raw row is distinguished by its refine badge (raw = 'Prototyp')
          const rows = [...document.querySelectorAll('.sv-shop-row, .sv-inset-box')];
          for (const row of rows) {
            if (/Prototyp/.test(row.textContent || '')) {
              const btn = row.querySelector('button');
              if (btn && !btn.disabled && rx.test(btn.textContent || '')) { btn.click(); return true; }
            }
          }
          return false;
        }, refineButtonRe);
        const refinedToast = await readToasts();
        lifecycleToasts.push(refinedToast);
        check(`L ${refinerName}: refine resolved — complete string`,
          refineClicked === true && refinedOutExpect.test(refinedToast),
          refinedToast.slice(0, 200));
        // R10: assert the ready-card badges render the KEYED labels (not undefined)
        await waitForButton('Nasbírat', 6000);
        const starBadgeHtml = await page.evaluate(() => [...document.querySelectorAll('.sv-star-badge')].map((s) => s.textContent || '').join(' ||| '));
        const refineBadgeHtml = await page.evaluate(() => [...document.querySelectorAll('.sv-refine-badge')].map((s) => s.textContent || '').join(' | '));
        check(`L ${refinerName}: star-badge renders Czech quality label`,
          starExpectRe.test(starBadgeHtml) && !/undefined/.test(starBadgeHtml),
          starBadgeHtml.slice(0, 900));
        check(`L ${refinerName}: refine-badge renders Czech badge`,
          refineBadgeExpectRe.test(refineBadgeHtml) && !/undefined/.test(refineBadgeHtml),
          refineBadgeHtml.slice(0, 200));
        const collected = await clickButton('Nasbírat');
        await page.waitForTimeout(500);
        const collectToast = await readToasts();
        lifecycleToasts.push(collectToast);
        check(`L ${refinerName}: collect resolved — complete string`,
          collected === true && /Nasbíráno/.test(collectToast) && boxedExpect.test(collectToast) && /hodnota \d+ Kč na Kulaťáku/.test(collectToast),
          collectToast.slice(0, 200));
        const collectFloat = await readFloats();
        lifecycleToasts.push(collectFloat);
        check(`L ${refinerName}: collected float present`, /NASBÍRÁNO \(/.test(collectFloat), collectFloat.slice(0, 160));
        await page.evaluate(() => __DEJVICE_VALLEY__.closeModals());
        await page.waitForTimeout(150);
      }

      // Flow A: printer — quality 2 (Silver)
      await driveLifecycle(0, 'printer', 'Vyleštit', 'printer', 2,
        /Stříbrný Zine/, /3D tiskárna vyleštila Zine → Vyleštěný hardware/,
        /3D vyleštěný Zine/, /Stříbrný/, /3D vyleštěný/);

      // Flow B: packaging — quality 4 (4.0)
      await page.evaluate(() => { Math.random = () => 0.05; });
      await driveLifecycle(1, 'packaging', 'Zabalit', 'packaging', 4,
        /4.0 Kvalita Zine/, /Balicí stůl zabalil Zine → Zabalená edice/,
        /Zabalený Zine/, /4.0 Kvalita/, /Zabalený/, 0.05);

      // Zero-energy path — tinker must return the Czech low-energy reason
      const zerodoor = stationDoor['bench_0'];
      await page.evaluate(({ x, y }) => __DEJVICE_VALLEY__.moveInStudio(x, y), zerodoor);
      await page.evaluate(() => __DEJVICE_VALLEY__.interact());
      await page.waitForTimeout(250);
      // Re-start a fresh project on bench_0
      await page.evaluate(() => {
        const card = [...document.querySelectorAll('.sv-blueprint-card')].find((c) => /zine/i.test(c.textContent || ''));
        if (card) card.querySelector('button').click();
      });
      await page.waitForTimeout(300);
      await page.evaluate(() => __DEJVICE_VALLEY__.setEnergy(0));
      const zeroClicked = await clickButton('Doladit');
      await page.waitForTimeout(400);
      const zeroModalHtml = await readModalHtml();
      const zeroFloat = await readFloats();
      lifecycleToasts.push(zeroModalHtml || '');
      lifecycleToasts.push(zeroFloat || '');
      check('L zero-energy: Czech low-energy reason, no English words',
        zeroClicked === true && /Nízká energie/.test(zeroModalHtml) && !/Low Energy/i.test(zeroModalHtml) && !/Haas|Bench|Tinker|Harvest|Collect|raw|refine|Regular|Polished|Boxed|COLLECTED|Low Energy/i.test(zeroModalHtml),
        zeroModalHtml.slice(0, 180));
      await page.evaluate(() => __DEJVICE_VALLEY__.setEnergy(90));
      await page.evaluate(() => __DEJVICE_VALLEY__.closeModals());
      await page.waitForTimeout(150);

      // Invalid repeated refinement — polished/boxed product cannot be refined again
      const productIdx = await lastProductIndex();
      for (const kind of ['printer', 'packaging']) {
        const res = await page.evaluate(({ kind, idx }) => {
          return window.__DEJVICE_VALLEY__.startRefining(kind, idx);
        }, { kind, idx: productIdx });
        check(`L ${kind}: invalid repeat returns Czech reason`,
          res?.ok === false && (res?.reason || '').length > 0 && !LIFECYCLE_NO_EN.test(res?.reason || ''), res?.reason);
        lifecycleToasts.push(res?.reason || '');
      }

      // Union assertion — every toast/status/float Czech, no leftover lifecycle words
      for (const text of lifecycleToasts) {
        if (!text) continue;
        check(`L lifecycle: no lifecycle words`, !LIFECYCLE_NO_EN.test(text), text.slice(0, 180));
      }

      check('F zero console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
      await ctx.close();
    }
  } finally {
    if (browser) await browser.close();
    preview.kill('SIGTERM');
  }

  console.log(
    failures.length
      ? `verify-i18n-live: ${failures.length} check(s) FAILED`
      : 'verify-i18n-live: all checks passed',
  );
  process.exit(failures.length ? 1 : 0);
}

main().catch((err) => {
  console.error('verify-i18n-live: FATAL', err);
  process.exit(1);
});
