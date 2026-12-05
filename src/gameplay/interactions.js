// Berkeley Valley — World Interactions, Shops, Classes, Dorms, BART Transit & Cal Lore
// Covers every single one of the 36 buildings & 9 micro-landmarks in CONTRACT.md!

import {
  ITEM_CATALOG,
  addItem,
  removeItem,
  discoverLandmark,
  addFriendship,
  addBucks,
  addCredits,
  addGpa,
  addEnergy,
  addVibe,
  saveGameState,
  getTimeOfDayInfo,
} from './state.js';
import { checkQuestProgress } from './quests.js';
import { formatDayLabel, L, t, formatKoruny } from '../i18n.js';
import { npcName as localNpcName } from '../entities/roster.js';
import { tierName, locName, locShortName, zoneName } from '../nameAdapters.js';
import {
  PARTNER_SHOPS,
  unlockShopPartner,
  sweepAllWorkbenches,
  evaluateMilestones,
  addFounderXp,
  getEnergyDrainMultiplier,
} from './startup.js';

function hydrateMenuItems(ids) {
  return ids.map((id) => ITEM_CATALOG[id]).filter(Boolean);
}

// Cozy Stardew-style shop menus for all 12 walkable shops + 2 BART transit destinations
export const SHOP_MENUS = {
  // Transit Hop Exclusive Shops!
  // ---- Mega-Expansion: 20 New Walkable Shops across Downtown, Gourmet Ghetto, Southside, College & Northside ----
  // Menza Studentský dům — contract-partner canteen menu (Q2 buy_lunch)
  menza_studentsky_dum: {
    id: 'menza_studentsky_dum',
    name: 'Menza Studentský dům',
    nameKey: 'shop.menza_studentsky_dum.name',
    subtitle: 'Studentský dům · Studentská menza',
    subtitleKey: 'shop.menza_studentsky_dum.subtitle',
    greeting: 'Vítej v Studentské menze! Oběd, polévka i řízky — pořádné jídlo pro pořádné studenty.',
    greetingKey: 'shop.menza_studentsky_dum.greeting',
    themeColor: '#4c7399',
    itemIds: ['menza_studentsky_obed', 'menza_studentsky_soup', 'menza_studentsky_schnitzel'],
    items: hydrateMenuItems(['menza_studentsky_obed', 'menza_studentsky_soup', 'menza_studentsky_schnitzel']),
  },
  // Technická menza — contract-partner canteen menu
  technicka_menza: {
    id: 'technicka_menza',
    name: 'Technická menza',
    nameKey: 'shop.technicka_menza.name',
    subtitle: 'Rektorát · Technická menza',
    subtitleKey: 'shop.technicka_menza.subtitle',
    greeting: 'Vítej v Technické menze! Oběd a polévka — klasika pro lidi, kteří stavějí.',
    greetingKey: 'shop.technicka_menza.greeting',
    themeColor: '#b37a45',
    itemIds: ['menza_technicka_obed', 'menza_technicka_soup'],
    items: hydrateMenuItems(['menza_technicka_obed', 'menza_technicka_soup']),
  },
  // --- T7: Contract partner venues — Bistro MÚVS, Café Prostoru_, Letenský zámeček, Šlechtovka, Vozovna Stromovka ---
  bistro_muvs: {
    id: 'bistro_muvs',
    name: 'Bistro MÚVS',
    nameKey: 'shop.bistro_muvs.name',
    subtitle: 'Thákurova · MÚVS Bistro',
    subtitleKey: 'shop.bistro_muvs.subtitle',
    greeting: 'Vítej v Bistro MÚVS! Lunch a káva pro badatele, kteří studují víc než jedí.',
    greetingKey: 'shop.bistro_muvs.greeting',
    themeColor: '#4c7399',
    itemIds: ['bistro_muvs_lunch', 'bistro_muvs_coffee'],
    items: hydrateMenuItems(['bistro_muvs_lunch', 'bistro_muvs_coffee']),
  },
  cafe_prostoru: {
    id: 'cafe_prostoru',
    name: 'Café Prostoru_',
    nameKey: 'shop.cafe_prostoru.name',
    subtitle: 'Technická · Kaffee pod výlohou',
    subtitleKey: 'shop.cafe_prostoru.subtitle',
    greeting: 'Vítej v Café Prostoru_ u výlohy! Latte a koláč pro studenty Technické čtvrti.',
    greetingKey: 'shop.cafe_prostoru.greeting',
    themeColor: '#7a4b2b',
    itemIds: ['cafe_prostoru_latte', 'cafe_prostoru_cake'],
    items: hydrateMenuItems(['cafe_prostoru_latte', 'cafe_prostoru_cake']),
  },
  letensky_zamecek: {
    id: 'letensky_zamecek',
    name: 'Letenský zámeček',
    nameKey: 'shop.letensky_zamecek.name',
    subtitle: 'Letná · Letenický zámeček',
    subtitleKey: 'shop.letensky_zamecek.subtitle',
    greeting: 'Vítej v Letenském zámečku! Menu a čaj na terase nad Letnou.',
    greetingKey: 'shop.letensky_zamecek.greeting',
    themeColor: '#6d4c3d',
    itemIds: ['letensky_zamecek_terrace', 'letensky_zamecek_tea'],
    items: hydrateMenuItems(['letensky_zamecek_terrace', 'letensky_zamecek_tea']),
  },
  slechtovka: {
    id: 'slechtovka',
    name: 'Šlechtová restaurace',
    nameKey: 'shop.slechtovka.name',
    subtitle: 'Letná · Zahrádka pod kaštanem',
    subtitleKey: 'shop.slechtovka.subtitle',
    greeting: 'Vítej v Šlechtové restauraci! Kuřecí oběd a dort pod kaštany.',
    greetingKey: 'shop.slechtovka.greeting',
    themeColor: '#d99126',
    itemIds: ['slechtovka_chicken', 'slechtovka_cake'],
    items: hydrateMenuItems(['slechtovka_chicken', 'slechtovka_cake']),
  },
  vozovna_stromovka: {
    id: 'vozovna_stromovka',
    name: 'Restaurace Vozovna',
    nameKey: 'shop.vozovna_stromovka.name',
    subtitle: 'Stromovka · Vozovna',
    subtitleKey: 'shop.vozovna_stromovka.subtitle',
    greeting: 'Vítej v Restauraci Vozovna! Oběd a kakao z bývalé vozovny na Stromovce.',
    greetingKey: 'shop.vozovna_stromovka.greeting',
    themeColor: '#5a9a6e',
    itemIds: ['vozovna_stromovka_lunch', 'vozovna_stromovka_cocoa'],
    items: hydrateMenuItems(['vozovna_stromovka_lunch', 'vozovna_stromovka_cocoa']),
  },
  // Hotel International — contract-partner lobby menu (concierge deals)
  hotel_international: {
    id: 'hotel_international',
    name: 'Hotel International',
    nameKey: 'shop.hotel_international.name',
    subtitle: 'Štvanice · Lobby restaurace',
    subtitleKey: 'shop.hotel_international.subtitle',
    greeting: 'Hotel International — lobby s kaviárnou se nalévá v původním šedesátkém stylu.',
    greetingKey: 'shop.hotel_international.greeting',
    themeColor: '#b85a3a',
    itemIds: ['hotel_international_lobby_latte', 'hotel_international_croissant', 'hotel_international_tea'],
    items: hydrateMenuItems(['hotel_international_lobby_latte', 'hotel_international_croissant', 'hotel_international_tea']),
  },
};

export const TRANSIT_DESTINATIONS = [
  {
    id: 'metro_dejvicka',
    name: 'Dejvická Metro A',
    nameKey: 'transit.metro_dejvicka.name',
    line: 'Metro line A',
    lineKey: 'transit.metro_dejvicka.line',
    address: 'Stanice Dejvická → Kulaťák',
    addressKey: 'transit.metro_dejvicka.address',
    fare: 0,
    fareLabel: 'Free',
    fareLabelKey: 'transit.metro_dejvicka.fareLabel',
    travelMinutes: 5,
    icon: 'metro',
    badge: 'Metro A',
    shopId: null,
    vibeGain: 12,
    spiritGain: 5,
    description: 'Metro A ze stanice Dejvická přímo pod Kulaťák — rychle přeletíš pod kampus.',
    descriptionKey: 'transit.metro_dejvicka.description',
  },
  {
    id: 'tram_stop_dejvicka',
    name: 'Zastávka Dejvická',
    nameKey: 'transit.tram_stop_dejvicka.name',
    line: 'Tram 8/26',
    lineKey: 'transit.tram_stop_dejvicka.line',
    address: 'Zastávka Dejvická → Thákurova',
    addressKey: 'transit.tram_stop_dejvicka.address',
    fare: 0,
    fareLabel: 'Free',
    fareLabelKey: 'transit.tram_stop_dejvicka.fareLabel',
    travelMinutes: 12,
    icon: 'tram',
    badge: 'Tram 8/26',
    shopId: null,
    vibeGain: 14,
    spiritGain: 6,
    description: 'Tramvaj 8 nebo 26 z Dejvické vás po Evropské doveze zpátky k Thákurově.',
    descriptionKey: 'transit.tram_stop_dejvicka.description',
  },
  {
    id: 'tram_stop_thakurova',
    name: 'Zastávka Thákurova',
    nameKey: 'transit.tram_stop_thakurova.name',
    line: 'Tram 8/26',
    lineKey: 'transit.tram_stop_thakurova.line',
    address: 'Zastávka Thákurova → Dejvická',
    addressKey: 'transit.tram_stop_thakurova.address',
    fare: 0,
    fareLabel: 'Free',
    fareLabelKey: 'transit.tram_stop_thakurova.fareLabel',
    travelMinutes: 12,
    icon: 'tram',
    badge: 'Tram 8/26',
    shopId: null,
    vibeGain: 14,
    spiritGain: 6,
    description: 'Tramvaj 8 nebo 26 z Thákurovy zpátky k Dejvické — krátký výlet pod Evropské.',
    descriptionKey: 'transit.tram_stop_thakurova.description',
  },
];

export function getShopMenu(shopId) {
  return SHOP_MENUS[shopId] || null;
}

function finalizeQuestFeedback(questResult, audio) {
  if (!questResult) return;
  const newlyCompleted = questResult.milestoneResult?.newlyCompleted || [];
  if (newlyCompleted.some((m) => m.id === 'm5_demo_day')) {
    audio?.playDemoDayApplause?.();
  } else if (newlyCompleted.length > 0) {
    audio?.playMilestoneFanfare?.();
  } else if (questResult.completedQuests && questResult.completedQuests.length > 0) {
    audio?.playQuestComplete?.();
  }
}

export function handleStudioInteraction(target, gameState, audio) {
  if (!target || !gameState) return null;
  const id = typeof target === 'string' ? target : (target.id || target.data?.id || '');
  if (!id) return null;

  const hqTier = gameState.startup?.hqTier || 1;
  const tierNames = { 1: tierName(1), 2: tierName(2), 3: tierName(3) };
  const timeInfo = getTimeOfDayInfo(gameState);

  if (id === 'studio_exit') {
    audio?.playClick?.();
    return { type: 'studio_exit', id };
  }

  if (id === 'studio_bed') {
    audio?.playSleepLullaby?.();
    const tier = tierNames[hqTier] || t('interior.station.studio_bed.name');
    return {
      type: 'sleep',
      id,
      dormName: tier,
      title: t('studio.bed.title').replace('{tier}', tier),
      subtitle: t('studio.bed.subtitle').replace('{day}', formatDayLabel(timeInfo)),
      body: t('studio.bed.body'),
    };
  }

  if (id === 'station_milestone_board') {
    audio?.playClick?.();
    return { type: 'milestone_board', id };
  }

  if (id.startsWith('bench_')) {
    const slotIndex = Number(id.slice('bench_'.length));
    audio?.playClick?.();
    return { type: 'workbench', id, slotIndex: Number.isFinite(slotIndex) ? slotIndex : 0 };
  }

  if (id === 'station_3d_printer') {
    audio?.playClick?.();
    return { type: 'refiner', id, stationKind: 'printer' };
  }

  if (id === 'station_packaging') {
    audio?.playClick?.();
    return { type: 'refiner', id, stationKind: 'packaging' };
  }

  if (id === 'station_sweep_bell') {
    const sweepRes = sweepAllWorkbenches(gameState, audio);
    saveGameState(gameState);
    return {
      type: 'toast',
      id,
      icon: sweepRes.ok ? 'sparkles' : 'info',
      text: sweepRes.toast || sweepRes.reason,
      sweepResult: sweepRes,
    };
  }

  return null;
}

export function handleWorldInteraction(target, gameState, player, audio) {
  if (!target || !gameState) return null;

  const id = typeof target === 'string' ? target : (target.id || target.data?.id || '');
  if (!id) return null;

  // Support Studio Interior station IDs seamlessly if routed here too
  if (
    id === 'studio_exit' ||
    id === 'studio_bed' ||
    id === 'station_milestone_board' ||
    id === 'station_3d_printer' ||
    id === 'station_packaging' ||
    id === 'station_sweep_bell' ||
    id.startsWith('bench_')
  ) {
    return handleStudioInteraction(target, gameState, audio);
  }

  const hqTier = gameState.startup?.hqTier || 1;
  const firstVisit = discoverLandmark(gameState, id);
  const visits = gameState.visitCounts?.[id] || 1;
  const timeInfo = getTimeOfDayInfo(gameState);

  // 0A. DEJVICE CONTRACT DISPATCH — the slice's one live branch.
  // Read the landmark/building's contract kind/category, never hardcoded ids.
  const data = (target && typeof target === 'object') ? (target.data ?? target) : null;
  // Prefer the interaction surface (e.g. park_marker) — parks/landmarks carry
  // kind:'park' but their contract surface lives in interaction.kind.
  const contractKind = data?.interaction?.kind || data?.kind;
  const contractCategory = data?.category;
  if (
    contractKind === 'booth' ||
    contractKind === 'transit' ||
    contractKind === 'tram_stop' ||
    contractKind === 'plaza' ||
    contractKind === 'club' ||
    contractKind === 'props' ||
    contractKind === 'park_marker' ||
    contractCategory === 'transit' ||
    contractCategory === 'dorm' ||
    contractCategory === 'library' ||
    contractCategory === 'canteen' ||
    contractCategory === 'cafe' ||
    contractCategory === 'restaurant' ||
    contractCategory === 'hotel' ||
    contractCategory === 'athletics'
  ) {
    audio?.playClick?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    if (contractKind === 'transit' || contractCategory === 'transit' || contractKind === 'tram_stop' || contractCategory === 'tram_stop') {
      // Transit station interaction — ride HERE via executeTransitTrip so the
      // quest advances only on REAL trips (transitTrips increments), not on
      // mere visits (metro_dejvicka → ride_metro, tram_stop_dejvicka → ride_tram).
      const trip = executeTransitTrip(gameState, id, audio);
      if (!trip.ok) {
        // Unknown/unsupported stop — fall through to the visit-only path below.
        const merged = { ...questResult };
        finalizeQuestFeedback(merged, audio);
        saveGameState(gameState);
        return { type: 'transit_station', id, title: locName(data), discovered: firstVisit, questResult: merged };
      }
      const transitQuest = trip.questResult;
      const merged = {
        ...questResult,
        completedSteps: [...questResult.completedSteps, ...transitQuest.completedSteps],
        completedQuests: [...questResult.completedQuests, ...transitQuest.completedQuests],
        rewardsGranted: {
          credits: questResult.rewardsGranted.credits + transitQuest.rewardsGranted.credits,
          bucks: questResult.rewardsGranted.bucks + transitQuest.rewardsGranted.bucks,
          gpa: questResult.rewardsGranted.gpa + transitQuest.rewardsGranted.gpa,
        },
        updated: questResult.updated || transitQuest.updated,
        graduationJustUnlocked: questResult.graduationJustUnlocked || transitQuest.graduationJustUnlocked,
        milestoneResult: transitQuest.milestoneResult,
      };
      // executeTransitTrip already finalized feedback and saved state.
      return {
        type: 'transit_station',
        id,
        title: locName(data),
        discovered: firstVisit,
        questResult: merged,
        transitTrip: trip,
      };
    }
    if (contractCategory === 'library') {
      // Contract §tiers: tier 1 = dorm entrance, tier 2/3 = NTK entrance. At
      // tier >=2 the NTK is the studio entrance — skip the study-session event.
      if (hqTier >= 2) {
        return { type: 'enter_studio', id, discovered: firstVisit, questResult };
      }
      // NTK — study spot (contract §3 / design §5.4). Mirrors the study-session
      // analog: fire 'study' (zapoctovy_tyzden → study_ntk) with the finals_week
      // option at the door (Zápočtový týden → win_seat_hunt).
      audio?.playNtkAmbience?.();
      const energyCost = 10;
      if (gameState.mode !== 'free' && (gameState.energy || 0) < energyCost) {
        audio?.playClick?.();
        return {
          type: 'event',
          id,
          title: t('interactions.study.low-energy-title'),
          subtitle: locShortName(data) || id,
          icon: 'coffee_latte',
          body: t('interactions.study.low-energy-body'),
          discovered: firstVisit,
        };
      }
      if (gameState.mode !== 'free') addEnergy(gameState, -energyCost);
      addVibe(gameState, 6);
      addBucks(gameState, 8);
      addGpa(gameState, 0.18);
      const credRes = addCredits(gameState, 12);
      const xpResult = addFounderXp(gameState, 18, audio);
      gameState.studySessions = (gameState.studySessions || 0) + 1;
      if (gameState.todayStats) gameState.todayStats.studySessions = (gameState.todayStats.studySessions || 0) + 1;
      audio?.playPickup?.();
      const studyQuest = checkQuestProgress(gameState, 'study', { id });
      const mergedStudy = {
        ...questResult,
        completedSteps: [...questResult.completedSteps, ...studyQuest.completedSteps],
        completedQuests: [...questResult.completedQuests, ...studyQuest.completedQuests],
        rewardsGranted: {
          credits: questResult.rewardsGranted.credits + studyQuest.rewardsGranted.credits,
          bucks: questResult.rewardsGranted.bucks + studyQuest.rewardsGranted.bucks,
          gpa: questResult.rewardsGranted.gpa + studyQuest.rewardsGranted.gpa,
        },
        updated: questResult.updated || studyQuest.updated,
        graduationJustUnlocked: questResult.graduationJustUnlocked || studyQuest.graduationJustUnlocked,
        milestoneResult: studyQuest.milestoneResult,
      };
      finalizeQuestFeedback(mergedStudy, audio);
      saveGameState(gameState);
      return {
        type: 'event',
        id,
        title: `${t('interactions.study.title')} · ${locShortName(data) || 'NTK'}`,
        subtitle: t('interactions.study.subtitle').replace('{credits}', '12').replace('{gpa}', '0.18').replace('{xp}', '18'),
        icon: 'notebook',
        body: t('interactions.study.body'),
        minigameOption: { game: 'finals_week', label: t('interact.finals-option') },
        xpResult,
        discovered: firstVisit,
        questResult: mergedStudy,
      };
    }
    // Athletics — real launches at the contract venues (bible §3 Q5):
    // Kotlářka → tennis, Pod Juliskou → soccer. The minigame completes
    // Q5's play_tennis/play_soccer steps through the real launch + win path.
    if (contractCategory === 'athletics') {
      const gameType = id === 'utvs_pod_juliskou' ? 'soccer' : 'tennis';
      const questResult = checkQuestProgress(gameState, 'visit', { id });
      finalizeQuestFeedback(questResult, audio);
      saveGameState(gameState);
      return {
        type: 'minigame',
        game: gameType,
        id,
        title: locName(data) || id,
        subtitle: t(gameType === 'tennis' ? 'interact.athletics.tennis' : 'interact.athletics.soccer'),
        discovered: firstVisit,
        questResult,
      };
    }

    // Big Game at the Stromovka lawn (contract §10: big_game = park_stromovka).
    // Real launch — inter-faculty Big Game at the campus lawn.
    if (contractKind === 'park_marker' && id === 'park_stromovka') {
      const questResult = checkQuestProgress(gameState, 'visit', { id });
      finalizeQuestFeedback(questResult, audio);
      saveGameState(gameState);
      return {
        type: 'minigame',
        game: 'big_game',
        id,
        title: locName(data) || id,
        subtitle: t('interact.big-game'),
        discovered: firstVisit,
        questResult,
      };
    }

    // Partner shop block — contract food & drink buildings (bible §4.1):
    // signing on visit; menza & hotel open their keyed menu via the shop modal.
    if (contractCategory === 'canteen' || contractCategory === 'cafe' || contractCategory === 'restaurant' || contractCategory === 'hotel') {
      audio?.playClick?.();
      const partnerResult = unlockShopPartner(gameState, id, audio);
      const visitQuest = checkQuestProgress(gameState, 'visit', { id });
      finalizeQuestFeedback(visitQuest, audio);
      saveGameState(gameState);
      if (SHOP_MENUS[id]) {
        return {
          type: 'shop',
          id,
          shop: SHOP_MENUS[id],
          discovered: firstVisit,
          partnerResult,
          questResult: visitQuest,
        };
      }
      const pNote = partnerResult?.unlocked
        ? `\n\n🤝 ${partnerResult.toast}`
        : partnerResult?.queuedProspect
          ? `\n\n💡 ${partnerResult.hint}`
          : '';
      return {
        type: 'event',
        id,
        title: locName(data) || id,
        icon: 'landmark',
        body: t('interactions.partner.body') + pNote,
        discovered: firstVisit,
        partnerResult,
        questResult: visitQuest,
      };
    }
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    if (contractKind === 'booth') {
      return {
        type: 'booth',
        id,
        title: `${gameState.startup?.startupName || 'Startup'} — ${locShortName(data) || 'Booth'}`,
        boothTier: gameState.startup?.boothTier || 1,
        discovered: firstVisit,
        questResult,
      };
    }
    if (contractCategory === 'dorm' && hqTier <= 1) {
      return { type: 'enter_studio', id, discovered: firstVisit, questResult };
    }
    return {
      type: 'event',
      id,
      title: locName(data),
      subtitle: firstVisit ? t('interactions.plaza.new') : t('interactions.plaza.again'),
      icon: 'landmark',
      body: t('interactions.plaza.body'),
      discovered: firstVisit,
      questResult,
    };
  }

  // 0C. PLAYABLE CAMPUS MINIGAMES & BORING 8AM EVANS LECTURE!
  if (id === 'hellman_tennis') {
    audio?.playTennisHit?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    saveGameState(gameState);
    return {
      type: 'minigame',
      game: 'tennis',
      id,
      title: 'Cal Tennis Match at Hellman Courts',
      subtitle: 'Sweet-Spot Power Smash · Win 45 Kč & Studio Tennis Trophy!',
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'witter_soccer') {
    audio?.playWhistle?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    saveGameState(gameState);
    return {
      type: 'minigame',
      game: 'soccer',
      id,
      title: 'Berkeley Soccer Showdown at Witter Pitch',
      subtitle: 'Bend Top-Corner Shots · Win 50 Kč & Golden Boot Trophy!',
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'fs') {
    audio?.playYawn?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    saveGameState(gameState);
    return {
      type: 'boring_lecture',
      id,
      title: t('interactions.fs.title'),
      subtitle: t('interactions.fs.subtitle'),
      icon: 'notebook',
      body: t('interactions.fs.body'),
      choices: [
        { id: 'coffee', label: t('interactions.fs.choice.coffee') },
        { id: 'doodle', label: t('interactions.fs.choice.doodle') },
        { id: 'nap', label: t('interactions.fs.choice.nap') },
      ],
      discovered: firstVisit,
      questResult,
    };
  }

  // 1. ALL WALKABLE FOOD / BOBA / COFFEE SHOPS
  if (SHOP_MENUS[id]) {
    audio?.playClick?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'shop',
      id,
      shop: SHOP_MENUS[id],
      discovered: firstVisit,
      questResult,
    };
  }

  // 2. DOWNTOWN BERKELEY BART / AC TRANSIT HUB
  if (id === 'bart_plaza') {
    audio?.playTransitChime?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'transit',
      id: 'bart_plaza',
      title: 'Downtown Berkeley BART & AC Transit',
      subtitle: '2160 Shattuck Ave · Free Rides with Your Cal 1 Card!',
      destinations: TRANSIT_DESTINATIONS,
      discovered: firstVisit,
      questResult,
    };
  }

  // 6. LIVE CAL EVENTS & ICONIC CENTERPIECES
  if (id === 'memorial_stadium') {
    addVibe(gameState, 30);
    gameState.spirit = (gameState.spirit || 0) + 12;
    addBucks(gameState, firstVisit ? 12 : 6);
    const xpResult = addFounderXp(gameState, 20, audio);
    audio?.playFightSongChord?.();
    audio?.playStadiumCheer?.();
    const questResult = checkQuestProgress(gameState, 'cal_event', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Game Day at California Memorial Stadium!',
      subtitle: 'GO BEARS! · +30 Vibe · +12 Golden Bear Spirit',
      icon: 'stadium',
      body: 'The Cal Marching Band blasts "Fight for California!" as the Golden Bears score a touchdown right in front of Tightwad Hill! Ready to take the field in the Big Game vs. Stanford for the Golden Axe?',
      statsDelta: { vibe: 30, spirit: 12, bucks: firstVisit ? 12 : 6, xp: 20 },
      minigameOption: { game: 'big_game', label: '🏈 Play Big Game vs. Stanford (Win the Axe!)' },
      xpResult,
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'ciirc') {
    // Act III Demo Day at CIIRC — the pitch is the only path to the finale
    // (bible §1.6): interact opens the demo pitch; a passing pitch calls
    // triggerDemoDayFinale via main.js onComplete.
    if (gameState.startup?.demoDayReady && !gameState.startup?.demoDayCompleted) {
      const questResult = checkQuestProgress(gameState, 'visit', { id });
      finalizeQuestFeedback(questResult, audio);
      saveGameState(gameState);
      return {
        type: 'pitch_demo',
        id,
        title: t('interactions.ciirc.title'),
        subtitle: t('interactions.ciirc.subtitle'),
        icon: 'theater',
        body: t('interactions.ciirc.body'),
        discovered: firstVisit,
        questResult,
      };
    }

    addVibe(gameState, 30);
    gameState.spirit = (gameState.spirit || 0) + 10;
    addEnergy(gameState, 8);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: t('interactions.ciirc.title'),
      subtitle: t('interactions.ciirc.subtitle'),
      icon: 'theater',
      body: t('interactions.ciirc.body'),
      statsDelta: { vibe: 30, energy: 8, spirit: 10 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'rsf_haas_pavilion') {
    addVibe(gameState, 22);
    gameState.spirit = (gameState.spirit || 0) + 8;
    if (gameState.mode !== 'free') addEnergy(gameState, -6);
    addBucks(gameState, firstVisit ? 10 : 4);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'RSF & Haas Pavilion',
      subtitle: 'Cal Athletics & Rec Sports · +22 Vibe',
      icon: 'trophy',
      body: 'Swish! You sink a celebratory 3-pointer at Haas Pavilion and catch a pickup game at RSF. Nothing beats post-workout endorphins!',
      statsDelta: { vibe: 22, spirit: 8, bucks: firstVisit ? 10 : 4 },
      discovered: firstVisit,
      questResult,
    };
  }

  // 7. CAMPUS LORE MICRO-LANDMARKS & HISTORIC GEMS
  if (id === 'mlk_union') {
    addVibe(gameState, 12);
    addEnergy(gameState, 10);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'interact', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'MLK Jr. Student Union',
      subtitle: 'Cal Student Store & Bear\'s Lair · +12 Vibe · +10 Energy',
      icon: 'landmark',
      body: 'You browse Cal hoodies on the sunny terrace and grab a complimentary student-union granola bar while listening to acoustic guitar on Lower Sproul!',
      statsDelta: { vibe: 12, energy: 10 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'south_hall') {
    const gpaBonus = firstVisit ? 0.05 : 0;
    if (gpaBonus) addGpa(gameState, gpaBonus);
    addVibe(gameState, 14);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'South Hall (1873)',
      subtitle: gpaBonus ? 'Oldest Campus Building · +0.05 GPA · +14 Vibe' : 'Oldest Campus Building · +14 Vibe',
      icon: 'landmark',
      body: 'Standing proudly since 1873 in warm red brick and slate Victorian gables, South Hall is home to the School of Information — a beloved jewel beside the Campanile!',
      statsDelta: { gpa: gpaBonus, vibe: 14 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'hearst_mining') {
    const gpaBonus = firstVisit ? 0.04 : 0;
    if (gpaBonus) addGpa(gameState, gpaBonus);
    addVibe(gameState, 16);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Hearst Memorial Mining Building',
      subtitle: 'Beaux-Arts Masterpiece & Mining Circle · +16 Vibe',
      icon: 'landmark',
      body: 'Deep terracotta eaves, triple arched granite doorways, and a cathedral-like skylit atrium overlooking the tranquil lily-rimmed Mining Circle.',
      statsDelta: { gpa: gpaBonus, vibe: 16 },
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'faculty_club') {
    addVibe(gameState, 18);
    addEnergy(gameState, 14);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'The Faculty Club',
      subtitle: 'Bernard Maybeck Redwood Lodge · +18 Vibe · +14 Energy',
      icon: 'leaf',
      body: 'Warm brown cedar shingles tucked into the redwoods of Faculty Glade — soft piano notes drift through the leaded-glass windows beside Strawberry Creek.',
      statsDelta: { vibe: 18, energy: 14 },
      discovered: firstVisit,
      questResult,
    };
  }

  // ---- Mega-Expansion Cultural Icons, Music Halls & Frat Row ----
  if (id === 'bampfa') {
    addVibe(gameState, 30);
    const gpaBonus = firstVisit ? 0.08 : 0.02;
    addGpa(gameState, gpaBonus);
    const xpResult = addFounderXp(gameState, 22, audio);
    const partnerResult = unlockShopPartner(gameState, 'bampfa', audio);
    audio?.playPickup?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    const pNote = partnerResult?.unlocked
      ? `\n\n🤝 ${partnerResult.toast}`
      : partnerResult?.queuedProspect
        ? `\n\n💡 ${partnerResult.hint}`
        : '';
    return {
      type: 'event',
      id,
      title: 'BAMPFA · Art Museum & Film Archive',
      subtitle: `Oxford & Center · +30 Vibe · +${gpaBonus.toFixed(2)} GPA · +22 XP`,
      icon: 'sparkles',
      body: `Sunlight gleams across BAMPFA's sweeping curved silver facade! You wander contemporary galleries and catch an avant-garde film screening right across from BART.${pNote}`,
      statsDelta: { vibe: 30, gpa: gpaBonus, xp: 22 },
      partnerResult,
      xpResult,
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'amoeba_music') {
    addVibe(gameState, 32);
    gameState.spirit = (gameState.spirit || 0) + 10;
    const xpResult = addFounderXp(gameState, 16, audio);
    audio?.playGreekChords?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Amoeba Music · Telegraph Ave',
      subtitle: 'Legendary Vinyl & Indie Tunes · +32 Vibe · +10 Spirit',
      icon: 'music',
      body: 'Neon red-and-yellow lights buzz over endless bins of vinyl records, cassette tapes, and live East Bay indie bands playing an afternoon in-store set!',
      statsDelta: { vibe: 32, spirit: 10, xp: 16 },
      xpResult,
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'zellerbach_hall') {
    addVibe(gameState, 30);
    gameState.spirit = (gameState.spirit || 0) + 10;
    const xpResult = addFounderXp(gameState, 18, audio);
    audio?.playGreekChords?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Zellerbach Hall · Cal Performances',
      subtitle: 'Lower Sproul Auditorium · +30 Vibe · +10 Spirit',
      icon: 'music',
      body: 'Warm auditorium lights dim inside Zellerbach Hall as a world-class orchestra and student comedy troupe bring Lower Sproul to its feet!',
      statsDelta: { vibe: 30, spirit: 10, xp: 18 },
      xpResult,
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'hertz_morrison') {
    addVibe(gameState, 28);
    addEnergy(gameState, 12);
    const xpResult = addFounderXp(gameState, 15, audio);
    audio?.playGreekChords?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Morrison & Hertz Music Hall',
      subtitle: 'Acoustic Sanctuary by Faculty Glade · +28 Vibe · +12 Energy',
      icon: 'music',
      body: 'Cello harmonies and grand-piano arpeggios drift out through tall sunlit windows onto Faculty Glade — pure restorative magic between midterms!',
      statsDelta: { vibe: 28, energy: 12, xp: 15 },
      xpResult,
      discovered: firstVisit,
      questResult,
    };
  }

  if (id === 'piedmont_frat_row') {
    addVibe(gameState, 24);
    gameState.spirit = (gameState.spirit || 0) + 12;
    const bonus = firstVisit ? 12 : 4;
    addBucks(gameState, bonus);
    const xpResult = addFounderXp(gameState, 15, audio);
    audio?.playFightSongChord?.();
    const questResult = checkQuestProgress(gameState, 'visit', { id });
    finalizeQuestFeedback(questResult, audio);
    saveGameState(gameState);
    return {
      type: 'event',
      id,
      title: 'Piedmont Ave · Historic Greek Row',
      subtitle: `Big Game Spirit & Porch Banners · +24 Vibe · +${formatKoruny(bonus)}`,
      icon: 'stadium',
      body: 'Historic Craftsman & Colonial mansions along Piedmont Ave fly bright blue-and-gold "BEAT STANFURD!" banners while students cheer before heading up to Memorial Stadium!',
      statsDelta: { vibe: 24, spirit: 12, bucks: bonus, xp: 15 },
      xpResult,
      discovered: firstVisit,
      questResult,
    };
  }

  // Graceful fallback for any other custom landmark/prop
  const fallbackName = locName(target?.data ?? target) || id.replace(/_/g, ' ');
  addVibe(gameState, 10);
  audio?.playPickup?.();
  const questResult = checkQuestProgress(gameState, 'visit', { id });
  finalizeQuestFeedback(questResult, audio);
  saveGameState(gameState);
  return {
    type: 'event',
    id,
    title: fallbackName,
    subtitle: firstVisit ? t('interact.fallback.firstVisit') : t('interact.fallback.visit'),
    icon: 'landmark',
    body: t('interact.fallback.body').replace('{name}', fallbackName),
    statsDelta: { vibe: 10 },
    discovered: firstVisit,
    questResult,
  };
}

export function executeShopPurchase(gameState, itemId, audio) {
  if (!gameState || !itemId) {
    return { ok: false, reason: 'Invalid purchase' };
  }
  const item = ITEM_CATALOG[itemId];
  if (!item) {
    return { ok: false, reason: 'Item not found' };
  }

  const price = item.price || 0;
  const isFreeMode = gameState.mode === 'free';
  if (!isFreeMode && (gameState.bucks || 0) < price) {
    audio?.playClick?.();
    return {
      ok: false,
      reason: `Not enough funds! Need ${formatKoruny(price)} (you have ${formatKoruny(gameState.bucks || 0)}). Attend a class or play Campus Tag to earn more!`,
      item,
    };
  }

  if ((gameState.bucks || 0) >= price) {
    addBucks(gameState, -price);
  }

  const addedRes = addItem(gameState, itemId, 1);
  if (!addedRes.added) {
    return { ok: false, reason: addedRes.reason || 'Inventory full' };
  }

  audio?.playPurchase?.();
  const questResult = checkQuestProgress(gameState, 'buy_item', {
    itemId,
    shopId: item.shopId,
    category: item.category,
  });

  // Check if purchasing from one of the Local Partner Shops wins a Startup Partnership!
  let partnerResult = null;
  if (item.shopId) {
    const pRes = unlockShopPartner(gameState, item.shopId, audio);
    if (pRes?.partner) partnerResult = pRes;
  }
  const milestoneResult = evaluateMilestones(gameState, audio);

  finalizeQuestFeedback(questResult, audio);
  saveGameState(gameState);

  const itemName = item?.nameKey ? t(item.nameKey) : item.name;
  const baseToast = t('shop.purchase.toast').replace('{item}', itemName);
  const toast = partnerResult?.unlocked
    ? `${baseToast} ${partnerResult.toast}`
    : baseToast;

  return {
    ok: true,
    item,
    slotIndex: addedRes.slotIndex,
    bucksRemaining: gameState.bucks,
    questResult,
    partnerResult,
    milestoneResult,
    toast,
  };
}

export function executeTransitTrip(gameState, destId, audio) {
  if (!gameState || !destId) {
    return { ok: false, reason: 'Invalid destination' };
  }
  const dest = TRANSIT_DESTINATIONS.find((d) => d.id === destId);
  if (!dest) {
    return { ok: false, reason: 'Unknown transit stop' };
  }

  // Advance clock gently for the quick East Bay bus/BART hop
  gameState.timeMinutes = (gameState.timeMinutes || 570) + (dest.travelMinutes || 15);
  addVibe(gameState, dest.vibeGain || 15);
  gameState.spirit = (gameState.spirit || 0) + (dest.spiritGain || 5);
  gameState.transitTrips = (gameState.transitTrips || 0) + 1;
  discoverLandmark(gameState, dest.id);

  audio?.playTransitChime?.();
  const questResult = checkQuestProgress(gameState, 'transit', { destId: dest.id });
  const milestoneResult = evaluateMilestones(gameState, audio);
  finalizeQuestFeedback(questResult, audio);
  saveGameState(gameState);

  return {
    ok: true,
    type: 'transit',
    destination: dest,
    questResult,
    milestoneResult,
    toast: t('transit.trip.toast')
      .replace('{name}', dest.nameKey ? t(dest.nameKey) : dest.name)
      .replace('{line}', dest.lineKey ? t(dest.lineKey) : dest.line)
      .replace('{vibe}', String(dest.vibeGain)),
  };
}

// Exact-id match between roster favoriteFood keys and canonical ITEM_CATALOG IDs
function isFavoriteFoodMatch(itemId, npcFavorite) {
  if (!itemId || !npcFavorite) return false;
  return String(npcFavorite).toLowerCase() === String(itemId).toLowerCase();
}

export function executeGiftNpc(gameState, npc, slotIndex, audio) {
  if (!gameState || !npc) {
    return { ok: false, reason: 'No recipient selected' };
  }

  const idx = Number.isFinite(slotIndex) ? slotIndex : (gameState.selectedSlot || 0);
  const slot = Array.isArray(gameState.hotbar) ? gameState.hotbar[idx] : null;
  if (!slot || !slot.itemId) {
    audio?.playClick?.();
    return {
      ok: false,
      reason: 'Select a food, boba, or snack in your hotbar first before gifting!',
    };
  }

  const item = ITEM_CATALOG[slot.itemId];
  if (!item || item.isTool || !item.consumable) {
    audio?.playClick?.();
    return {
      ok: false,
      reason: `You can't gift your ${item?.nameKey ? t(item.nameKey) : (item?.name || 'tool')}! Pick up a food or snack from the partner shops to share!`,
    };
  }

  // Consume 1 gift item from hotbar
  removeItem(gameState, idx, 1);

  const isLegendary = Boolean(item.isLegendaryGift);
  const isBeloved = Boolean(item.isBelovedGift);
  const isNpcFav = isFavoriteFoodMatch(item.id, npc.favoriteFood);
  const isLoved = isLegendary || isBeloved || isNpcFav;

  const basePts = item.giftPoints || 95;
  const points = isLegendary ? 190 : isLoved ? Math.max(150, basePts + 45) : basePts;

  const friendRes = addFriendship(gameState, npc.id, points);
  addVibe(gameState, isLoved ? 16 : 10);
  gameState.giftsGiven = (gameState.giftsGiven || 0) + 1;
  if (!gameState.giftedToday) gameState.giftedToday = {};
  gameState.giftedToday[npc.id] = (gameState.giftedToday[npc.id] || 0) + 1;

  if (isLoved) {
    audio?.playBlessingChime?.();
  } else {
    audio?.playPickup?.();
  }

  const questResult = checkQuestProgress(gameState, 'gift_npc', {
    npc,
    itemId: item.id,
    item,
    zone: npc.zone,
  });
  finalizeQuestFeedback(questResult, audio);
  saveGameState(gameState);

  const npcName = localNpcName(npc) || 'Friend';
  let reactionLine;
  if (isLegendary) {
    const itemName = item?.nameKey ? t(item.nameKey) : item.name;
    reactionLine = L(`Počkej — je to ${itemName}?! Tohle je víc než jen dárek — jsi můj nejoblíbenější student!`, `Wait — is that ${itemName}?! This is more than a gift — you are my favorite student!`);
  } else if (isNpcFav) {
    reactionLine = L(`OMG!! Jak jsi tušil, že mi ${itemName} je nejoblíbenější v Dejvicích?! Učinil jsi mi tento den skvělým!`, `OMG!! How did you know ${itemName} is my absolute favorite in Dejvice?! You totally made my whole week!`);
  } else if (isBeloved) {
    reactionLine = L(`Koblihy z naší kavárny?! To je radost — děkuji mockrát!!`, `Coffee from our campus cafe?! This is joy — thank you so much!!`);
  } else {
    reactionLine = L(`Wow, ${itemName} pro mě?! Děkuji — je to tolik důležité!`, `Wow, ${itemName} for me?! Thank you — that is so thoughtful!`);
  }

  return {
    ok: true,
    tier: isLoved ? 'loved' : 'liked',
    item,
    points: friendRes.delta,
    totalPoints: friendRes.points,
    hearts: friendRes.hearts,
    leveledUp: friendRes.leveledUp,
    reactionLine,
    toast: friendRes.leveledUp
      ? L(`❤️ ${npcName} miloval: ${item.shortNameKey ? t(item.shortNameKey) : item.shortName}! Přátelství: ${friendRes.hearts}`, `❤️ ${npcName} loved: ${item.shortNameKey ? t(item.shortNameKey) : item.shortName}! Friendship: ${friendRes.hearts}`)
      : L(`💛 Získal ${item.shortNameKey ? t(item.shortNameKey) : item.shortName} od ${npcName} (+${friendRes.delta} přátelství)!`, `💛 ${item.shortNameKey ? t(item.shortNameKey) : item.shortName} given to ${npcName} (+${friendRes.delta} Friendship)!`),
    questResult,
  };
}
