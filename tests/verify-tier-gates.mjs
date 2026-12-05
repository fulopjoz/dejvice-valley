#!/usr/bin/env node
// verify-tier-gates — T6 F2 falsification for the Studio HQ ladder.
//
// With empty milestonesCompleted, the skills unlock their BENEFITS (Solar Auto-Bot /
// Morning Sweep) but must NOT write hqTier. Tier 2/3 unlock ONLY via m3/m4 milestones
// (upgradeHqIfReady). (F3 — legacy-save reconciliation — is verified by the same file
// as it lands.)
//
// Module-level (no browser) — deterministic. Exit 0 only if all checks pass.

import {
  createStartupState,
  unlockSkill,
  upgradeHqIfReady,
  normalizeStartupState,
} from '../src/gameplay/startup.js';
import { loadGameState, SAVE_STORAGE_KEY } from '../src/gameplay/state.js';

// Stub a minimal browser localStorage so the REAL load path
// (loadGameState → createGameState + normalizeStartupState) can be driven
// in a plain Node process.
const store = new Map();
globalThis.window = {
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
};

const failures = [];
function check(name, ok, detail = '') {
  const line = `${ok ? 'PASS' : 'FAIL'}: ${name}${detail ? ` — ${detail}` : ''}`;
  console.log(line);
  if (!ok) failures.push(name);
}

function freshState(overrides = {}) {
  // Free mode: bypasses SP/bucks locks — the test targets the TIER gate, not bucks.
  return {
    mode: 'free',
    bucks: 1e9,
    ...overrides,
    startup: {
      ...createStartupState('hybrid', 'Tier Gate Lab'),
      ...(overrides.startup || {}),
    },
  };
}

// ---------- F2: skill-tree tiers stay LOCKED ----------------------------
console.log('\n--- F2: skill-tree tier bypass stays locked ---');

// 4: fresh state, empty milestones — unlock the full prereq chain.
{
  const state = freshState();
  const r1 = unlockSkill(state, 'caffeine_mastery');
  check('F2 caffeine_mastery unlocks (prereq)', r1.ok === true, JSON.stringify(r1.reason || ''));
  check('F2 caffeine: hqTier stays 1', state.startup.hqTier === 1, `hqTier=${state.startup.hqTier}`);

  const r2 = unlockSkill(state, 'dorm_upgrade_1');
  check('F2 dorm_upgrade_1 unlocks (skill benefits OK)', r2.ok === true, JSON.stringify(r2.reason || ''));
  check('F2 dorm_upgrade_1 does NOT write hqTier (stays 1)', state.startup.hqTier === 1, `hqTier=${state.startup.hqTier}`);
  check('F2 dorm_upgrade_1 still grants Solar Auto-Bot benefit', state.startup.autoBotUnlocked === true,
    `autoBotUnlocked=${state.startup.autoBotUnlocked}`);

  const r3 = unlockSkill(state, 'dorm_upgrade_2');
  check('F2 dorm_upgrade_2 unlocks (skill benefits OK)', r3.ok === true, JSON.stringify(r3.reason || ''));
  check('F2 dorm_upgrade_2 does NOT write hqTier (stays 1)', state.startup.hqTier === 1, `hqTier=${state.startup.hqTier}`);
  check('F2 dorm_upgrade_2 still grants Morning Sweep benefit', state.startup.sweepUnlocked === true,
    `sweepUnlocked=${state.startup.sweepUnlocked}`);
  check('F2 dorm_upgrade_2 still grants Booth Tier 3', state.startup.boothTier === 3, `boothTier=${state.startup.boothTier}`);

  // The sole tier writer — milestones — still lifts the tier when m3/m4 land.
  state.startup.milestonesCompleted.push('m3_lab_stacks');
  const up3 = upgradeHqIfReady(state);
  check('F2 m3 → escalate to tier 2', up3.upgraded === true && state.startup.hqTier === 2, `hqTier=${state.startup.hqTier}`);

  state.startup.milestonesCompleted.push('m4_berkeley_soul');
  const up4 = upgradeHqIfReady(state);
  check('F2 m4 → escalate to tier 3', up4.upgraded === true && state.startup.hqTier === 3, `hqTier=${state.startup.hqTier}`);
}


console.log('\n--- F3: legacy save tier reconciliation at load ---');

{
  const s = normalizeStartupState({ major: 'hybrid', startupName: 'X', milestonesCompleted: ['m3_lab_stacks', 'm4_berkeley_soul'] });
  check('F3 m3+m4 save (no hqTier) → tier 3', s.hqTier === 3, `hqTier=${s.hqTier}`);
}
{
  const s = normalizeStartupState({ major: 'hybrid', startupName: 'X', milestonesCompleted: ['m3_lab_stacks'] });
  check('F3 m3-only save → tier 2', s.hqTier === 2, `hqTier=${s.hqTier}`);
}
{
  const s = normalizeStartupState({ major: 'hybrid', startupName: 'X', milestonesCompleted: ['m1_proof'], hqTier: 1 });
  check('F3 m1-only save → tier 1', s.hqTier === 1, `hqTier=${s.hqTier}`);
}
{
  const s = normalizeStartupState({ major: 'hybrid', startupName: 'X', milestonesCompleted: ['m3_lab_stacks'], hqTier: 3 });
  check('F3 explicit hqTier=3 preserved (monotonic)', s.hqTier === 3, `hqTier=${s.hqTier}`);
}

console.log('\n--- F3: real save → loadGameState (end-to-end) ---');

function loadLegacySave(startupOverrides = {}) {
  store.clear();
  store.set(SAVE_STORAGE_KEY, JSON.stringify({
    version: 2,
    mode: 'story',
    playerName: 'Tier Gate',
    avatarPreset: 0,
    major: 'hybrid',
    startupName: 'Tier Gate Lab',
    startup: {
      major: 'hybrid',
      startupName: 'Tier Gate Lab',
      hqTier: 1,
      ...startupOverrides,
    },
  }));
  return loadGameState();
}

{
  const loaded = loadLegacySave({
    milestonesCompleted: ['m3_lab_stacks', 'm4_berkeley_soul'],
    hqTier: 1, // dropped below — legacy save carries tier 1
  });
  check('F3 e2e m3+m4 save → tier 3', loaded?.startup?.hqTier === 3, `hqTier=${loaded?.startup?.hqTier}`);
}
{
  const loaded = loadLegacySave({
    milestonesCompleted: ['m3_lab_stacks'],
    hqTier: 1,
  });
  check('F3 e2e m3-only save → tier 2', loaded?.startup?.hqTier === 2, `hqTier=${loaded?.startup?.hqTier}`);
}
{
  const loaded = loadLegacySave({
    milestonesCompleted: ['m1_proof'],
    hqTier: 1,
  });
  check('F3 e2e m1-only save → tier 1', loaded?.startup?.hqTier === 1, `hqTier=${loaded?.startup?.hqTier}`);
}

console.log(failures.length ? `\nverify-tier-gates: ${failures.length} check(s) FAILED` : '\nverify-tier-gates: all checks passed');
process.exit(failures.length ? 1 : 0);
