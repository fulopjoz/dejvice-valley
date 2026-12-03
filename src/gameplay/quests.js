// Berkeley Valley — 10 Joyful Stardew-Style UC Berkeley Quests & Journal Engine
// Guides players organically across Sather Gate, Sproul Plaza, Memorial Glade, Campanile,
// Downtown Berkeley, Southside food icons, Northside engineering, Memorial Stadium & Big "C".

import { addBucks, addCredits, addGpa } from './state.js';
import { evaluateMilestones } from './startup.js';

export const QUEST_DEFINITIONS = [
  {
    id: 'through_sather_gate',
    milestoneId: 'm1_proof',
    title: 'Through Sather Gate',
    shortHint: 'Walk north through Sather Gate & chat with a Sproul Plaza tabler!',
    description: 'Every Golden Bear\'s journey begins on Sproul Plaza. Pass under Sather Gate and say hi to a student tabling near the canopies.',
    icon: 'gate',
    rewards: { credits: 10, bucks: 15, gpa: 0.06 },
    steps: [
      { key: 'cross_sather', label: 'Walk under Sather Gate', targetId: 'sather_gate' },
      { key: 'talk_sproul', label: 'Chat with a Sproul Plaza student or tabler', targetId: 'sproul_hall' },
    ],
  },
  {
    id: 'berkeley_rite',
    milestoneId: 'm4_berkeley_soul',
    title: 'Berkeley Rite of Passage',
    shortHint: 'Rub the 4.0 Ball on the Campanile Esplanade — and watch out for the UC Seal!',
    description: 'Campus superstition says stepping on the Bronze UC Seal curses your GPA. Rub the granite 4.0 Ball near the Campanile for exam luck!',
    icon: 'ball',
    rewards: { credits: 10, bucks: 15, gpa: 0.10 },
    steps: [
      { key: 'rub_four_oh_ball', label: 'Rub the 4.0 Ball at the Campanile Esplanade', targetId: 'four_oh_ball' },
    ],
  },
  {
    id: 'late_night_top_dog',
    milestoneId: 'm2_partners',
    title: 'Late-Night Top Dog Run',
    shortHint: 'Grab a sizzling garlic frank at Top Dog on Durant Ave!',
    description: 'Open since 1966 on Southside\'s Durant Ave, Top Dog is the ultimate Berkeley fuel — and an iconic Local Shop Partner for your startup!',
    icon: 'hotdog',
    rewards: { credits: 10, bucks: 12, gpa: 0.04 },
    steps: [
      { key: 'buy_top_dog', label: 'Order a garlic frank at Top Dog (Durant Ave)', targetId: 'top_dog' },
    ],
  },
  {
    id: 'boba_diplomacy',
    milestoneId: 'm2_partners',
    title: 'Boba Diplomacy',
    shortHint: 'Buy boba at Asha Tea House or Chicha San Chen & gift it to a student!',
    description: 'Nothing sparks a Berkeley friendship or Local Partner deal faster than fresh boba! Pick up a cup at Asha Tea House or Chicha San Chen and gift it to a fellow Bear.',
    icon: 'boba',
    rewards: { credits: 12, bucks: 18, gpa: 0.08 },
    steps: [
      { key: 'buy_boba', label: 'Buy boba at Asha Tea House or Chicha San Chen', targetId: 'chicha_san_chen' },
      { key: 'gift_boba', label: 'Gift boba to a student on campus (e.g. Memorial Glade)', targetId: 'memorial_glade' },
    ],
  },
  {
    id: 'golden_bear_spirit',
    milestoneId: 'm5_demo_day',
    title: 'Golden Bear Spirit',
    shortHint: 'Spot & High-Five Oski the Bear roaming campus!',
    description: 'Look for Cal\'s beloved mascot Oski strolling in his gold cardigan between Sproul, Memorial Glade, Campanile, and Stadium — give him a high-five!',
    icon: 'oski',
    rewards: { credits: 12, bucks: 20, gpa: 0.08 },
    steps: [
      { key: 'highfive_oski', label: 'Find & High-Five Oski the Bear', targetId: 'memorial_glade' },
    ],
  },
  {
    id: 'bart_grocery_run',
    milestoneId: 'm2_partners',
    title: 'BART Grocery Run',
    shortHint: 'Hop AC Transit / BART at Downtown Plaza to Berkeley Bowl Original!',
    description: 'Head west past the Eucalyptus Grove to Downtown Berkeley BART Plaza and take a quick transit hop to legendary Berkeley Bowl Original.',
    icon: 'transit',
    rewards: { credits: 12, bucks: 18, gpa: 0.06 },
    steps: [
      { key: 'visit_berkeley_bowl', label: 'Take Downtown BART / Bus hop to Berkeley Bowl', targetId: 'bart_plaza' },
    ],
  },
  {
    id: 'hit_the_stacks',
    milestoneId: 'm3_lab_stacks',
    title: 'Hit the Stacks',
    shortHint: 'Attend 2 classes & study at Doe Library or Moffitt!',
    description: 'Balance startup building with Cal academics: catch two lectures (Wheeler, Haas, Soda/Cory/Jacobs, VLSB, or Physics) and study at Doe or Moffitt.',
    icon: 'book',
    rewards: { credits: 16, bucks: 24, gpa: 0.14 },
    steps: [
      { key: 'attend_class_1', label: 'Attend your 1st lecture (Wheeler, Soda, Haas, VLSB)', targetId: 'wheeler_hall' },
      { key: 'attend_class_2', label: 'Attend a 2nd lecture anywhere on campus', targetId: 'soda_cory_jacobs' },
      { key: 'study_library', label: 'Study at Doe Library, Moffitt/FSM, or C.V. Starr', targetId: 'doe_library' },
    ],
  },
  {
    id: 'gameday_amphitheater',
    milestoneId: 'm5_demo_day',
    title: 'Game Day & Amphitheater',
    shortHint: 'Watch a Cal game at Memorial Stadium or a show at the Greek Theatre!',
    description: 'Head up the East Hillside to cheer with the Cal Band at California Memorial Stadium or enjoy twilight music under the eucalyptus at the Greek Theatre.',
    icon: 'stadium',
    rewards: { credits: 12, bucks: 20, gpa: 0.06 },
    steps: [
      { key: 'attend_cal_event', label: 'Catch kickoff at Memorial Stadium or a show at Greek Theatre', targetId: 'memorial_stadium' },
    ],
  },
  {
    id: 'climb_big_c',
    milestoneId: 'm4_berkeley_soul',
    title: 'Climb to the Big "C"',
    shortHint: 'Hike past Foothill & Greek Theatre up Charter Hill to the Big "C"!',
    description: 'Follow the winding hillside trail east above Foothill and the Greek Theatre to stand at the golden Big "C" overlooking the entire Bay.',
    icon: 'hill',
    rewards: { credits: 14, bucks: 20, gpa: 0.08 },
    steps: [
      { key: 'reach_big_c', label: 'Reach the Big "C" overlook on Charter Hill', targetId: 'big_c_hill' },
    ],
  },
  {
    id: 'walk_the_stage',
    milestoneId: 'm5_demo_day',
    title: 'Walk the Stage!',
    shortHint: 'Earn 120 Credits & graduate at Memorial Glade with your Berkeley Diploma!',
    description: 'Complete classes, study sessions, and startup milestones to earn 120 Credits, then celebrate at Memorial Glade or Greek Theatre Demo Day to claim your Founder & Graduation Diploma!',
    icon: 'diploma',
    rewards: { credits: 0, bucks: 50, gpa: 0.15 },
    steps: [
      { key: 'earn_120_credits', label: 'Earn 120 Credits toward graduation', targetId: 'doe_library' },
      { key: 'graduate_ceremony', label: 'Claim your Founder & Graduation Diploma', targetId: 'memorial_glade' },
    ],
  },
  {
    id: 'finals_week_survivor',
    milestoneId: 'm3_lab_stacks',
    title: 'Finals Week: The Great Seat Hunt',
    shortHint: 'Survive Finals Week Seat Hunt at Doe or Moffitt Library (or Arena Hub)!',
    description: 'It\'s Finals Week at UC Berkeley! Dash past frantic cramming students in Doe & Moffitt to claim golden open study desks and unlock the Finals Survivor Plaque!',
    icon: 'book',
    rewards: { credits: 15, bucks: 35, gpa: 0.15 },
    steps: [
      { key: 'win_finals_week', label: 'Win Finals Week: The Great Seat Hunt at Doe or Moffitt', targetId: 'moffitt_fsm' },
    ],
  },
  {
    id: 'beat_stanford_big_game',
    milestoneId: 'm5_demo_day',
    title: 'Big Game: Keep the Stanford Axe!',
    shortHint: 'Defeat Stanford in the Big Game at California Memorial Stadium!',
    description: 'The Cal Band is roaring and Memorial Stadium is packed! Lead the Golden Bears to victory over Stanford to bring the Golden Axe Trophy back to your Studio HQ!',
    icon: 'stadium',
    rewards: { credits: 15, bucks: 50, gpa: 0.10 },
    steps: [
      { key: 'win_big_game', label: 'Beat Stanford in the Big Game at Memorial Stadium', targetId: 'memorial_stadium' },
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

  // Sync credit milestone if loaded from save
  if ((gameState.credits || 0) >= (gameState.graduationCredits || 120)) {
    gameState.quests.walk_the_stage.steps.earn_120_credits = true;
    gameState.graduationReady = true;
  }
  if (gameState.graduated) {
    gameState.quests.walk_the_stage.steps.earn_120_credits = true;
    gameState.quests.walk_the_stage.steps.graduate_ceremony = true;
    gameState.quests.walk_the_stage.completed = true;
    gameState.quests.walk_the_stage.rewardClaimed = true;
  }

  return gameState.quests;
}

function hydrateQuest(def, qState) {
  const stepMap = qState?.steps || {};
  const steps = def.steps.map((s) => ({
    key: s.key,
    label: s.label,
    targetId: s.targetId,
    done: Boolean(stepMap[s.key]),
  }));
  const progress = steps.filter((s) => s.done).length;
  const nextStep = steps.find((s) => !s.done) || steps[steps.length - 1];

  return {
    id: def.id,
    milestoneId: def.milestoneId || null,
    title: def.title,
    shortHint: def.shortHint,
    description: def.description,
    icon: def.icon,
    rewards: { ...def.rewards },
    completed: Boolean(qState?.completed),
    progress,
    totalSteps: steps.length,
    nextStepLabel: nextStep ? nextStep.label : '',
    targetLocationId: nextStep ? nextStep.targetId : def.steps[0]?.targetId || 'memorial_glade',
    steps,
  };
}

export function getActiveQuests(gameState) {
  if (!gameState) return [];
  if (!gameState.quests || !gameState.quests.through_sather_gate) {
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
  if (!gameState.quests || !gameState.quests.through_sather_gate) {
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
  if (!gameState.quests || !gameState.quests.through_sather_gate) {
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
    questTitle: def.title,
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
      title: def.title,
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
  if (!gameState.quests || !gameState.quests.through_sather_gate) {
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

  // 1. Through Sather Gate
  if (ev === 'cross_sather' || ((ev === 'visit' || ev === 'interact' || ev === 'discover') && id === 'sather_gate')) {
    markStep(gameState, 'through_sather_gate', 'cross_sather', out);
  }
  if (ev === 'talk_npc') {
    const npc = payload?.npc || payload || {};
    const zone = String(npc.zone || payload?.zone || '').toLowerCase();
    const behavior = String(npc.behavior || '').toLowerCase();
    const isSproul = zone.includes('sproul') || behavior.includes('tabl') || behavior.includes('flyer') || payload?.nearSproul;
    if (isSproul) {
      markStep(gameState, 'through_sather_gate', 'talk_sproul', out);
    }
  }
  // Also allow interacting with Sproul Hall or MLK Union to count if player talked to anyone on Sproul
  if ((ev === 'interact' || ev === 'visit') && (id === 'sproul_hall' || id === 'mlk_union')) {
    if ((gameState.talkedNpcs?.length || 0) > 0) {
      markStep(gameState, 'through_sather_gate', 'talk_sproul', out);
    }
  }

  // 2. Berkeley Rite of Passage (4.0 Ball)
  if (ev === 'rub_four_oh_ball' || ((ev === 'interact' || ev === 'visit') && id === 'four_oh_ball')) {
    markStep(gameState, 'berkeley_rite', 'rub_four_oh_ball', out);
  }

  // 3. Late-Night Top Dog Run
  if (
    (ev === 'buy_item' || ev === 'purchase') &&
    (itemId === 'top_dog_frank' || id === 'top_dog')
  ) {
    markStep(gameState, 'late_night_top_dog', 'buy_top_dog', out);
  }

  // 4. Boba Diplomacy
  if (
    (ev === 'buy_item' || ev === 'purchase') &&
    (itemId === 'asha_matcha' || itemId === 'chicha_boba' || itemId === 'heytea_grape' || id === 'asha_tea' || id === 'chicha_san_chen')
  ) {
    markStep(gameState, 'boba_diplomacy', 'buy_boba', out);
  }
  if (ev === 'gift_npc') {
    const isBoba = itemId === 'asha_matcha' || itemId === 'chicha_boba' || itemId === 'heytea_grape' || payload?.item?.category === 'boba';
    const bobaBought = gameState.quests.boba_diplomacy?.steps?.buy_boba;
    if (isBoba || bobaBought) {
      markStep(gameState, 'boba_diplomacy', 'gift_boba', out);
    }
  }

  // 5. Golden Bear Spirit (Oski High-Five)
  if (ev === 'highfive_oski' || ev === 'oski' || (ev === 'interact' && id === 'oski')) {
    markStep(gameState, 'golden_bear_spirit', 'highfive_oski', out);
  }

  // 6. BART Grocery Run (Berkeley Bowl — via BART or walking straight to Oregon St!)
  if (ev === 'transit' && (payload?.destId === 'berkeley_bowl' || id === 'berkeley_bowl')) {
    markStep(gameState, 'bart_grocery_run', 'visit_berkeley_bowl', out);
  }
  if ((ev === 'visit' || ev === 'interact' || ev === 'discover') && id === 'berkeley_bowl_market') {
    markStep(gameState, 'bart_grocery_run', 'visit_berkeley_bowl', out);
  }
  if ((ev === 'buy_item' || ev === 'purchase') && itemId === 'berkeley_bowl_fruit') {
    markStep(gameState, 'bart_grocery_run', 'visit_berkeley_bowl', out);
  }

  // 7. Hit the Stacks (2 classes + 1 library study)
  if (ev === 'attend_class') {
    const q = gameState.quests.hit_the_stacks;
    if (!q.steps.attend_class_1) {
      markStep(gameState, 'hit_the_stacks', 'attend_class_1', out);
    } else if (!q.steps.attend_class_2) {
      markStep(gameState, 'hit_the_stacks', 'attend_class_2', out);
    }
  }
  if (ev === 'study') {
    markStep(gameState, 'hit_the_stacks', 'study_library', out);
  }

  // 8. Game Day & Amphitheater
  if (
    ev === 'cal_event' ||
    ((ev === 'interact' || ev === 'visit') && (id === 'memorial_stadium' || id === 'greek_theatre'))
  ) {
    markStep(gameState, 'gameday_amphitheater', 'attend_cal_event', out);
  }

  // 9. Climb to the Big "C"
  if ((ev === 'interact' || ev === 'visit' || ev === 'discover') && id === 'big_c_hill') {
    markStep(gameState, 'climb_big_c', 'reach_big_c', out);
  }

  // 10. Walk the Stage! (always check credits threshold after any reward grants!)
  if ((gameState.credits || 0) >= (gameState.graduationCredits || 120)) {
    gameState.graduationReady = true;
    markStep(gameState, 'walk_the_stage', 'earn_120_credits', out);
  }
  if (ev === 'graduate') {
    markStep(gameState, 'walk_the_stage', 'earn_120_credits', out);
    markStep(gameState, 'walk_the_stage', 'graduate_ceremony', out);
    gameState.graduated = true;
  }

  // 11 & 12. Finals Week Seat Hunt & Big Game vs. Stanford Minigame Quests!
  if (ev === 'minigame_win' || ev === 'minigame') {
    const gameType = String(payload?.gameType || payload?.game || id || '').toLowerCase();
    if (gameType === 'finals_week') {
      markStep(gameState, 'finals_week_survivor', 'win_finals_week', out);
    }
    if (gameType === 'big_game') {
      markStep(gameState, 'beat_stanford_big_game', 'win_big_game', out);
      markStep(gameState, 'gameday_amphitheater', 'attend_cal_event', out);
    }
  }
  if (ev === 'boring_lecture') {
    const q = gameState.quests.hit_the_stacks;
    if (q && !q.steps.attend_class_1) markStep(gameState, 'hit_the_stacks', 'attend_class_1', out);
    else if (q && !q.steps.attend_class_2) markStep(gameState, 'hit_the_stacks', 'attend_class_2', out);
  }

  // Evaluate the 5 Story Milestones whenever campus quest progress updates!
  out.milestoneResult = evaluateMilestones(gameState);

  return out;
}
