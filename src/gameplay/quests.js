// Dejvická Valley — Quests & Journal Engine
// Seven bible §3 quests, all mapping to the existing checkQuestProgress event
// vocabulary (visit/interact/buy_item/gift_npc/talk_npc/transit/study/
// minigame_win/wildlife/graduate). Step keys and labels live in locale files
// as quest.<name>.* — never hardcoded. Legacy Berkeley defs are gone (T5).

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
  {
    id: 'lunch_at_menza',
    milestoneId: 'm2_partners',
    tKey: 'quest.lunchAtMenza',
    icon: 'lunch',
    rewards: { credits: 12, bucks: 18, gpa: 0.08 },
    steps: [
      { key: 'buy_lunch', label: 'Kup oběd v menze Studentský dům', targetId: 'menza_studentsky_dum' },
      { key: 'treat_student', label: 'Pohostěj spolužáka na Kulaťáku', targetId: 'kulatak_plaza' },
    ],
  },
  {
    id: 'transit_hops',
    milestoneId: 'm2_partners',
    tKey: 'quest.transitHops',
    icon: 'transit',
    rewards: { credits: 10, bucks: 14, gpa: 0.04 },
    steps: [
      { key: 'ride_metro', label: 'Projeď se metrem ze stanice Dejvická', targetId: 'metro_dejvicka' },
      { key: 'ride_tram', label: 'Přesedni na tramvaj 8 nebo 26', targetId: 'tram_stop_dejvicka' },
    ],
  },
  {
    id: 'zapoctovy_tyzden',
    milestoneId: 'm3_lab_stacks',
    tKey: 'quest.zapoctovyTyzden',
    icon: 'book',
    rewards: { credits: 15, bucks: 35, gpa: 0.15 },
    steps: [
      { key: 'study_ntk', label: 'Zaskoč si studovat do NTK', targetId: 'ntk' },
      { key: 'win_seat_hunt', label: 'Vyhraj hon na židle v NTK', targetId: 'ntk' },
    ],
  },
  {
    id: 'utvs_match_day',
    milestoneId: 'm4_berkeley_soul',
    tKey: 'quest.utvsMatchDay',
    icon: 'trophy',
    rewards: { credits: 14, bucks: 20, gpa: 0.06 },
    steps: [
      { key: 'play_tennis', label: 'Zahraj si tenis na Kotlářce', targetId: 'kotlarka' },
      { key: 'play_soccer', label: 'Kopni si s Matfyzem Pod Juliskou', targetId: 'utvs_pod_juliskou' },
    ],
  },
  {
    id: 'sarka_boars',
    milestoneId: 'm4_berkeley_soul',
    tKey: 'quest.sarkaBoars',
    icon: 'paw',
    rewards: { credits: 12, bucks: 20, gpa: 0.05 },
    steps: [
      { key: 'visit_sarka', label: 'Dojdi k okraji Divoké Šárky', targetId: 'divoka_sarka' },
      { key: 'boar_highfive', label: 'Dej Borkovi pět', targetId: 'divoka_sarka' },
    ],
  },
  {
    id: 'road_to_demo_day',
    milestoneId: 'm5_demo_day',
    tKey: 'quest.roadToDemoDay',
    icon: 'flag',
    rewards: { credits: 15, bucks: 50, gpa: 0.10 },
    steps: [
      { key: 'visit_ciirc', label: 'Proklep si CIIRC', targetId: 'ciirc' },
      { key: 'check_rival', label: 'Koukni na Vojtův stánek', targetId: 'rival_vojtech' },
      { key: 'pitch_finale', label: 'Prezentuj na demo day', targetId: 'ciirc' },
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
  const npc = payload?.npc || payload?.npcId || {};
  const npcId = typeof npc === 'string' ? npc : (String(npc?.id || npc?.npcId || payload?.npcId || ''));

  // 1. First Day in Dejvice (exit the dorm → talk to a campus student)
  if (ev === 'exit_dorm') {
    markStep(gameState, 'first_day_dejvice', 'exit_dorm', out);
  }
  if (ev === 'talk_npc' && npcId.startsWith('npc_slice_')) {
    markStep(gameState, 'first_day_dejvice', 'talk_campus', out);
  }

  // 2. Lunch at the Canteen (buy lunch → treat a fellow student)
  if (ev === 'buy_item' && (payload?.shopId || payload?.shop?.id) === 'menza_studentsky_dum') {
    markStep(gameState, 'lunch_at_menza', 'buy_lunch', out);
  }
  if (ev === 'gift_npc' && npcId.startsWith('npc_slice_')) {
    markStep(gameState, 'lunch_at_menza', 'treat_student', out);
  }

  // 3. Transit hops (metro Dejvická → tram 8/26)
  if (ev === 'transit') {
    const destId = payload?.destId || payload?.id || '';
    if (destId === 'metro_dejvicka') {
      markStep(gameState, 'transit_hops', 'ride_metro', out);
    }
    if (destId === 'tram_stop_dejvicka') {
      markStep(gameState, 'transit_hops', 'ride_tram', out);
    }
  }

  // 4. Zápočtový týden (study at NTK → win the seat hunt)
  if (ev === 'study' && id === 'ntk') {
    markStep(gameState, 'zapoctovy_tyzden', 'study_ntk', out);
  }
  if (ev === 'minigame_win' && (id === 'finals_week' || payload?.gameType === 'finals_week') && payload?.venue === 'ntk') {
    markStep(gameState, 'zapoctovy_tyzden', 'win_seat_hunt', out);
  }

  // 5. ÚTVS Match Day (tennis at Kotlářka → soccer at Pod Juliskou)
  if (ev === 'minigame_win' && (id === 'tennis' || payload?.gameType === 'tennis') && payload?.venue === 'kotlarka') {
    markStep(gameState, 'utvs_match_day', 'play_tennis', out);
  }
  if (ev === 'minigame_win' && (id === 'soccer' || payload?.gameType === 'soccer') && payload?.venue === 'utvs_pod_juliskou') {
    markStep(gameState, 'utvs_match_day', 'play_soccer', out);
  }

  // 6. Divoká Šárka boars (reach the edge → high five Borek)
  if ((ev === 'visit' || ev === 'discover') && id === 'divoka_sarka') {
    markStep(gameState, 'sarka_boars', 'visit_sarka', out);
  }
  if (ev === 'wildlife' && id === 'borek') {
    markStep(gameState, 'sarka_boars', 'boar_highfive', out);
  }

  // 7. Road to Demo Day (CIIRC → check Vojta → pitch the finale)
  if ((ev === 'visit' || ev === 'discover') && id === 'ciirc') {
    markStep(gameState, 'road_to_demo_day', 'visit_ciirc', out);
  }
  if (ev === 'talk_npc' && npcId === 'rival_vojtech') {
    markStep(gameState, 'road_to_demo_day', 'check_rival', out);
  }
  if (ev === 'graduate' && id === 'ciirc') {
    markStep(gameState, 'road_to_demo_day', 'pitch_finale', out);
  }

  // Evaluate the 5 Story Milestones whenever campus quest progress updates!
  out.milestoneResult = evaluateMilestones(gameState);

  return out;
}
