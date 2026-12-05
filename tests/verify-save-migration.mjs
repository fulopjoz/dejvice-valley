#!/usr/bin/env node
// verify-save-migration — falsification test for the T5 save migration (issue #7).
// Seeds legacy saves through window.localStorage and asserts the load-path
// migration maps live values BEFORE the base defaults apply:
//   - oskiHighFives -> boarHighFives (and the todayStats equivalent)
//   - chadwickHype  -> rivalWaitlist (startup state)
//   - live new-format saves keep their own values (defaults must not clobber)
//
// Pure Node (no browser). Exits 0 on success, 1 on failure.

const failures = [];
function check(name, ok, detail = '') {
  const line = `${ok ? 'PASS' : 'FAIL'}: ${name}${detail ? ` — ${detail}` : ''}`;
  console.log(line);
  if (!ok) failures.push(name);
}

// --- stub the browser global the save layer reads ---
const store = new Map();
globalThis.window = {
  localStorage: {
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); },
  },
};

const { loadGameState, SAVE_STORAGE_KEY } = await import('../src/gameplay/state.js');

function seed(save) {
  const clone = JSON.parse(JSON.stringify(save));
  store.set(SAVE_STORAGE_KEY, JSON.stringify(clone));
}

function load() {
  return loadGameState();
}

// --- 1. legacy save: oskiHighFives + todayStats.oskiHighFives + chadwickHype ---
seed({
  version: 2, mode: 'story', playerName: 'Legacy', major: 'hybrid', startupName: 'Legacy Startup',
  oskiHighFives: 7,
  todayStats: { day: 3, oskiHighFives: 5 },
  startup: {
    chadwickHype: 4200, major: 'hybrid', startupName: 'Legacy Startup',
    milestonesCompleted: [], seenStoryBeats: [], pendingStoryBeats: [],
  },
});
let st = load();
check('legacy: boarHighFives survives (7)', st?.boarHighFives === 7, String(st?.boarHighFives));
check('legacy: todayStats.boarHighFives survives (5)', st?.todayStats?.boarHighFives === 5, String(st?.todayStats?.boarHighFives));
check('legacy: rivalWaitlist survives (4200)', st?.startup?.rivalWaitlist === 4200, String(st?.startup?.rivalWaitlist));

// --- 2. live new-format save: own values win over defaults (never clobbered) ---
seed({
  version: 2, mode: 'story', playerName: 'Live', major: 'hybrid', startupName: 'Live Startup',
  boarHighFives: 3,
  todayStats: { day: 4, boarHighFives: 2, oskiHighFives: 9 },
  startup: {
    rivalWaitlist: 3000, major: 'hybrid', startupName: 'Live Startup',
    milestonesCompleted: [], seenStoryBeats: [], pendingStoryBeats: [],
  },
});
st = load();
check('live: boarHighFives preserved (3)', st?.boarHighFives === 3, String(st?.boarHighFives));
check('live: todayStats.boarHighFives preserved (2)', st?.todayStats?.boarHighFives === 2, String(st?.todayStats?.boarHighFives));
check('live: rivalWaitlist preserved (3000)', st?.startup?.rivalWaitlist === 3000, String(st?.startup?.rivalWaitlist));

// --- 3. fresh save: defaults intact ---
seed({ version: 2, mode: 'story', playerName: 'Fresh', major: 'hybrid', startupName: 'Fresh' });
st = load();
check('fresh: boarHighFives defaults to 0', st?.boarHighFives === 0, String(st?.boarHighFives));
check('fresh: todayStats.boarHighFives defaults to 0', st?.todayStats?.boarHighFives === 0, String(st?.todayStats?.boarHighFives));
check('fresh: rivalWaitlist defaults to 5000', st?.startup?.rivalWaitlist === 5000, String(st?.startup?.rivalWaitlist));

if (failures.length) {
  console.error(`\nverify-save-migration: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log('\nverify-save-migration: all checks passed');
process.exit(0);
