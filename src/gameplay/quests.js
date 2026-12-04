// Dejvická Valley — Quests & Journal Engine
// Only the active starter quest is live: wake at the dorm → step onto the Kulaťák
// plaza → see a student outside the Dejvická metro. Legacy Berkeley quest definitions
// were removed (T3 fix round 2) — future Dejvice ids (dejvice_*) can be added back
// one re-themed entry at a time.

import { addBucks, addCredits, addGpa } from './state.js';
import { evaluateMilestones } from './startup.js';
import { t } from '../i18n.js';

export const QUEST_DEFINITIONS = [
  {
    id: 'first_day_dejvice',
    milestoneId: 'm1_proof',
    tKey: 'quest.firstDay',
    icon: 'landmark',
    rewards: { credits: 10, bucks: 15, gpa: 0.06 },
    steps: [
      { key: 'exit_dorm', label: 'Vyjdi z koleje', targetId: 'dejvicka_kolej' },
      { key: 'talk_campus', label: 'Promluv si s někým na kampusu', targetId: 'kulatak_plaza' },
    ],
  },
];

export function initQuests(gameState) {
  if (!gameState) return {};
  if (!gameState.quests || typeof gameState.quests !== 'object') {
    gameState.quests = {};
  }

  for (const def of QUEST_DEFINITIONS) {
    const existing = gameState.quests[def.id];
    const stepState = {};
    for (const s of def.steps) {
      stepState[s.key] = Boolean(existing?.steps?.[s.key]);
    }
    const allDone = def.steps.every((s) => stepState[s.key]);
    gameState.quests[def.id] = {
      id: def.id,
      completed: Boolean(existing?.completed || allDone),
      rewardClaimed: Boolean(existing?.rewardClaimed || existing?.completed),
      steps: stepState,
    };
  }

  // Sync graduation readiness if loaded from save
  if ((gameState.credits || 0) >= (gameState.graduationCredits || 120)) {
    gameState.graduationReady = true;
  }

  return gameState.quests;
}

function hydrateQuest(def, qState) {
  const stepMap = qState?.steps || {};
  const pick = (key, fallback) => (def.tKey ? t(`${def.tKey}.${key}`) : fallback);
  const steps = def.steps.map((s) => ({
    key: s.key,
    label: pick(`step.${s.key}`, s.label),
    targetId: s.targetId,
    done: Boolean(stepMap[s.key]),
  }));
  const progress = steps.filter((s) => s.done).length;
  const nextStep = steps.find((s) => !s.done) || steps[steps.length - 1];

  return {
    id: def.id,
    milestoneId: def.milestoneId || null,
    title: def.tKey ? t(`${def.tKey}.title`) : def.title,
    shortHint: def.tKey ? t(`${def.tKey}.shortHint`) : def.shortHint,
    description: def.tKey ? t(`${def.tKey}.description`) : def.description,
    icon: def.icon,
    rewards: { ...def.rewards },
    completed: Boolean(qState?.completed),
    progress,
    totalSteps: steps.length,
    nextStepLabel: nextStep ? nextStep.label : '',
    targetLocationId: nextStep ? nextStep.targetId : def.steps[0]?.targetId || 'kulatak_plaza',
    steps,
  };
}

export function getActiveQuests(gameState) {
  if (!gameState) return [];
  if (!gameState.quests || !gameState.quests.first_day_dejvice) {
    initQuests(gameState);
  }
  const active = [];
  for (const def of QUEST_DEFINITIONS) {
    const qState = gameState.quests[def.id];
    if (!qState?.completed) {
      active.push(hydrateQuest(def, qState));
    }
  }
  // If a quest is pinned and active, bubble it to the top for the HUD scroll
  if (gameState.pinnedQuestId) {
    const idx = active.findIndex((q) => q.id === gameState.pinnedQuestId);
    if (idx > 0) {
      const [pinned] = active.splice(idx, 1);
      active.unshift(pinned);
    }
  }
  return active;
}

export function getCompletedQuests(gameState) {
  if (!gameState) return [];
  if (!gameState.quests || !gameState.quests.first_day_dejvice) {
    initQuests(gameState);
  }
  const done = [];
  for (const def of QUEST_DEFINITIONS) {
    const qState = gameState.quests[def.id];
    if (qState?.completed) {
      done.push(hydrateQuest(def, qState));
    }
  }
  return done;
}

export function getAllQuests(gameState) {
  if (!gameState) return [];
  if (!gameState.quests || !gameState.quests.first_day_dejvice) {
    initQuests(gameState);
  }
  return QUEST_DEFINITIONS.map((def) => hydrateQuest(def, gameState.quests[def.id]));
}

function markStep(gameState, questId, stepKey, out) {
  const qState = gameState.quests?.[questId];
  const def = QUEST_DEFINITIONS.find((d) => d.id === questId);
  if (!qState || !def || qState.completed) return;
  if (!Object.prototype.hasOwnProperty.call(qState.steps, stepKey)) return;
  if (qState.steps[stepKey]) return;

  qState.steps[stepKey] = true;
  out.updated = true;

  const stepDef = def.steps.find((s) => s.key === stepKey);
  out.completedSteps.push({
    questId: def.id,
    questTitle: def.tKey ? t(`${def.tKey}.title`) : (def.title || def.id),
    stepKey,
    stepLabel: stepDef ? stepDef.label : stepKey,
  });

  // Check if entire quest is now completed
  const allDone = def.steps.every((s) => qState.steps[s.key]);
  if (allDone) {
    qState.completed = true;
    if (!qState.rewardClaimed) {
      qState.rewardClaimed = true;
      const r = def.rewards || {};
      if (r.credits) {
        const res = addCredits(gameState, r.credits);
        out.rewardsGranted.credits += r.credits;
        if (res.justReachedGraduation) out.graduationJustUnlocked = true;
      }
      if (r.bucks) {
        addBucks(gameState, r.bucks);
        out.rewardsGranted.bucks += r.bucks;
      }
      if (r.gpa) {
        addGpa(gameState, r.gpa);
        out.rewardsGranted.gpa = Number((out.rewardsGranted.gpa + r.gpa).toFixed(2));
      }
    }
    out.completedQuests.push({
      id: def.id,
      title: def.tKey ? t(`${def.tKey}.title`) : (def.title || def.id),
      rewards: { ...def.rewards },
    });
  }
}

export function checkQuestProgress(gameState, eventType, payload = {}) {
  if (!gameState) {
    return {
      updated: false,
      completedSteps: [],
      completedQuests: [],
      rewardsGranted: { credits: 0, bucks: 0, gpa: 0 },
      graduationJustUnlocked: false,
    };
  }
  if (!gameState.quests || !gameState.quests.first_day_dejvice) {
    initQuests(gameState);
  }

  const out = {
    updated: false,
    completedSteps: [],
    completedQuests: [],
    rewardsGranted: { credits: 0, bucks: 0, gpa: 0 },
    graduationJustUnlocked: false,
  };

  const ev = String(eventType || '').toLowerCase();
  const id = payload?.id || payload?.landmarkId || payload?.locationId || payload?.shopId || '';
  const itemId = payload?.itemId || payload?.item?.id || '';

  // 1. First Day in Dejvice (exit the dorm → talk to a campus student)
  if (ev === 'exit_dorm') {
    markStep(gameState, 'first_day_dejvice', 'exit_dorm', out);
  }
  if (ev === 'talk_npc') {
    const npc = payload?.npc || payload || {};
    const npcId = String(npc.id || npc.npcId || payload?.npcId || '');
    if (npcId.startsWith('npc_slice_')) {
      markStep(gameState, 'first_day_dejvice', 'talk_campus', out);
    }
  }

  // Evaluate the 5 Story Milestones whenever campus quest progress updates!
  out.milestoneResult = evaluateMilestones(gameState);

  return out;
}
