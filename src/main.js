// Berkeley Valley — Main Entry Point, Game Loop & Full Mega-Expansion Integration
// Wires 200x140 Overworld (73 buildings + True-to-Life Memorial Glade) + 3-Tier Walkable Studio HQ,
// 6 Mobility Toys (Walk/Scooter/Bike/Pogo/Glider/Web-Swing), 3D Printer Skill Tree + Pitches +
// FS Boring Lecture, 4 Playable Arcade Minigames (Tennis, Soccer, Finals Week, Big Game),
// Online Multiplayer Tag & 5v5 Capture the Flag, and Authentic Stardew UI!

import { TILE_SIZE, WORLD_W, WORLD_H, WEATHER_TYPES } from './config.js';
import { createWorldMap } from './world/mapData.js';
import { contract, sliceSpawn } from './world/sliceData.js';
import { createStudioInterior, STUDIO_W, STUDIO_H } from './world/studioInterior.js';
import { createCamera } from './engine/camera.js';
import { createInput } from './engine/input.js';

import { createRenderer } from './art/renderer.js';
import { createStudioRenderer } from './art/studioRenderer.js';

import { createPlayer, MOBILITY_MODES } from './entities/player.js';
import { createNpcSystem } from './entities/npcSystem.js';
import { createWildlifeSystem } from './entities/oskiAndWildlife.js';

import { createOnlineArena } from './multiplayer/onlineArena.js';
import { createCampusMinigames, MINIGAME_META } from './minigames/campusGames.js';

import {
  ITEM_CATALOG,
  createGameState,
  saveGameState,
  loadGameState,
  hasSavedGame,
  advanceClock,
  getTimeOfDayInfo,
  consumeItem,
  discoverLandmark,
  addFriendship,
  addBucks,
  addVibe,
  addEnergy,
  advanceToNextMorning,
} from './gameplay/state.js';
import {
  SHOP_MENUS,
  TRANSIT_DESTINATIONS,
  handleWorldInteraction,
  handleStudioInteraction,
  executeShopPurchase,
  executeTransitTrip,
  executeGiftNpc,
  runNtkStudySession,
} from './gameplay/interactions.js';
import {
  MAJORS,
  BLUEPRINTS,
  blueprintShortName,
  PITCH_CHALLENGES,
  createStartupState,
  startWorkbenchProject,
  tinkerWorkbenchSlot,
  harvestWorkbenchSlot,
  sweepAllWorkbenches,
  startRefining,
  collectRefined,
  sellAtLaunchBooth,
  unlockSkill,
  getPitchChallenge,
  evaluatePitchResult,
  runBoringLecture,
  awardTrophy,
  evaluateMilestones,
  getStoryBeat,
  getNextPendingStoryBeat,
  markStoryBeatSeen,
  triggerDemoDayFinale,
} from './gameplay/startup.js';
import { initQuests, checkQuestProgress } from './gameplay/quests.js';
import { createSoundEngine } from './audio/soundEngine.js';

import { createTitleScreen } from './ui/titleScreen.js';
import { createHud } from './ui/hud.js';
import { createDialogueUI } from './ui/dialogue.js';
import { createWorldMapUI } from './ui/worldMap.js';
import { createJournalAndDiplomaUI } from './ui/journalAndDiploma.js';
import { formatDayLabel, L, t, setLang as i18nSetLang, onChange as i18nOnChange, formatKoruny, formatNumber, formatGameClock } from './i18n.js';
import { zoneName, zoneSubtitle, locName, locShortName, tierName, tierLabel, majorName } from './nameAdapters.js';
import { npcName, npcGreeting } from './entities/roster.js';

function bootDejviceValley() {
  const canvas = document.getElementById('game-canvas');
  const hudLayer = document.getElementById('ui-hud-layer');
  const dialogueLayer = document.getElementById('ui-dialogue-layer');
  const modalLayer = document.getElementById('ui-modal-layer');
  const titleLayer = document.getElementById('ui-title-layer');

  if (!canvas) {
    throw new Error('Dejvická Valley: #game-canvas not found in DOM.');
  }

  // 1. Core World, Studio Interior, Cameras, Input, Audio & State
  const worldMap = createWorldMap();
  const camera = createCamera(WORLD_W, WORLD_H);
  const studioCamera = createCamera(STUDIO_W * TILE_SIZE, STUDIO_H * TILE_SIZE);
  const input = createInput(canvas);
  const audio = createSoundEngine();

  let gameState = createGameState({
    mode: 'story',
    playerName: 'Student',
    major: 'hybrid',
    startupName: 'Dejvice Labs',
  });
  gameState.activeScene = 'overworld';
  initQuests(gameState);

  let activeScene = 'overworld';
  let lastResolvedTarget = null;
  let studioInterior = createStudioInterior(gameState.startup?.hqTier || 1);
  let overworldReturnPos = {
    x: sliceSpawn().x,
    y: sliceSpawn().y,
    dir: 'down',
  };

  // Smooth Stardew door fade curtain state
  const transition = {
    phase: 'idle', // 'idle' | 'out' | 'in'
    alpha: 0,
    onMidpoint: null,
  };

  // 2. Renderers, Entities, Online Multiplayer Arena & 4 Campus Minigames
  const renderer = createRenderer(canvas, worldMap);
  const studioRenderer = createStudioRenderer(canvas);
  const player = createPlayer(worldMap, gameState);
  const npcSystem = createNpcSystem(worldMap, gameState);
  const wildlife = createWildlifeSystem(worldMap);
  const campusMinigames = createCampusMinigames();

  const onlineArena = createOnlineArena(worldMap, gameState, {
    onToast(text, icon = '🏃') {
      hud.showToast(text, icon);
    },
    onMatchEnd(summary) {
      if (!summary) return;
      if (summary.won) {
        audio.playQuestComplete();
      } else {
        audio.playWhistle?.();
      }
      if (summary.trophyId) {
        awardTrophy(gameState, summary.trophyId, audio);
      }
      surfaceMilestoneFeedback(evaluateMilestones(gameState, audio));
      saveGameState(gameState);

      const isCtf = summary.mode === 'ctf';
      const kind = isCtf ? 'ctf' : 'tag';
      const titleKey = `arena.${kind}.${summary.won ? 'won' : 'complete'}`;
      const title = t(titleKey);
      const fallback = summary.headline || summary.summary || t('arena.match.fallback')
        .replace('{bucks}', formatKoruny(summary.bucksEarned || 0))
        .replace('{xp}', summary.xpEarned || 0);
      dialogueUI.openInfoBox(
        title,
        fallback,
        { subtitle: t('arena.match.subtitle').replace('{code}', String(onlineArena.getRoomCode() || '')) }
      );
    },
  });
  // Join room automatically so ?room=BEAR-XXXX sharing works immediately!
  onlineArena.joinRoom();

  // Initial scenic camera framing the Dejvice landmarks
  camera.snapTo(player.x, player.y - 24);

  let currentZoneId = '';
  let lastBanner = null; // { kind: 'tier'|'boot'|'sleep'|'loc'|'zone', id?: string }
  let photoMode = false;
  let activeSleepDorm = null;
  let elapsed = 0;
  let exitDoorCooldown = 0;

  // Hide HUD while on the animated Stardew Title Screen
  document.body.classList.add('sv-on-title');

  function getActiveCamera() {
    return activeScene === 'studio' ? studioCamera : camera;
  }

  function spawnFloatingWorldText(wx, wy, text, color = '#ffe570') {
    const cam = getActiveCamera();
    const pos = cam.worldToScreen(wx, wy, window.innerWidth, window.innerHeight);
    hud.showFloatingText(pos.x, pos.y, text, color);
  }

  function syncStudioTier() {
    const targetTier = Math.max(1, Math.min(3, Math.floor(Number(gameState.startup?.hqTier) || 1)));
    if (studioInterior.tier !== targetTier) {
      studioInterior = createStudioInterior(targetTier);
      if (activeScene === 'studio') {
        player.setActiveMap?.(studioInterior);
        const safe = studioInterior.findNearestWalkableTile(player.tx, player.ty);
        player.setPosition(safe.x, safe.y, player.dir);
        hud.setSceneMode?.('studio', targetTier);
      }
    }
  }

  function startFadeTransition(onMidpoint, immediate = false) {
    if (immediate) {
      transition.phase = 'idle';
      transition.alpha = 0;
      transition.onMidpoint = null;
      onMidpoint?.();
      return;
    }
    if (transition.phase !== 'idle') return;
    transition.phase = 'out';
    transition.alpha = 0;
    transition.onMidpoint = onMidpoint;
  }

  function computeStudioZoom() {
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    const roomW = STUDIO_W * TILE_SIZE;
    const roomH = STUDIO_H * TILE_SIZE;
    if (vw <= 720) {
      return Math.max(2.0, Math.min(2.6, vw / 185));
    }
    const fit = Math.min((vw - 48) / roomW, (vh - 56) / roomH);
    return Math.max(2.0, Math.min(3.2, Number(fit.toFixed(2))));
  }

  // Re-resolve and re-show the most recent banner in the current language.
  // Every showZoneBanner call site in this file goes through here so a live
  // language change re-binds the banner text; prompts never go stale.
  function showBanner(kind, id) {
    lastBanner = { kind, id };
    let name = '';
    let subtitle = '';

    if (kind === 'tier') {
      name = tierName(studioInterior.tier);
      subtitle = `${tierLabel(studioInterior.tier)} · ${gameState.startup?.startupName || t('session.defaultStartup')}`;
    } else if (kind === 'boot') {
      name = t('session.zoneBanner.title');
      subtitle = `${gameState.startup?.startupName || t('session.defaultStartup')} (${majorName(gameState.startup?.major)}) · ${t('session.zoneBanner.subtitle')}`;
    } else if (kind === 'sleep') {
      const tInfo = getTimeOfDayInfo(gameState);
      const w = gameState.weather || 'sunny';
      const wKey = `session.weather.${w}`;
      const wLabel = t(wKey);
      const weather = wLabel === wKey ? w.toUpperCase() : wLabel;
      name = `${t('session.goodMorning')} ${formatDayLabel(tInfo)}`;
      subtitle = t('session.sleepBanner.subtitle').replace('{weather}', weather);
    } else if (kind === 'loc') {
      const loc = id ? worldMap.getLocationById(id) : null;
      if (!loc) { lastBanner = null; return; }
      const zone = worldMap.getZoneAt(player.tx, player.ty);
      name = locName(loc);
      subtitle = zone ? zoneSubtitle(zone) : '';
    } else {
      const zone = worldMap.getZoneAt(player.tx, player.ty);
      name = zone ? zoneName(zone) : '';
      subtitle = zone ? zoneSubtitle(zone) : '';
    }

    if (name) hud.showZoneBanner(name, subtitle);
  }

  i18nOnChange(() => {
    if (!lastBanner) return;
    showBanner(lastBanner.kind, lastBanner.id);
  });

  function enterStudio(opts = {}) {
    const immediate = Boolean(opts.immediate);
    if (activeScene === 'studio' && !opts.force) {
      syncStudioTier();
      showBanner('tier');
      return true;
    }
    closeAllModals();
    audio.playClick();

    if (activeScene === 'overworld') {
      overworldReturnPos = {
        x: player.tx,
        y: player.ty,
        dir: 'down',
      };
    }

    startFadeTransition(() => {
      syncStudioTier();
      activeScene = 'studio';
      gameState.activeScene = 'studio';
      exitDoorCooldown = 0.65;

      player.setActiveMap?.(studioInterior);
      player.setPosition(studioInterior.spawnTile.x, studioInterior.spawnTile.y, 'up');

      const z = computeStudioZoom();
      studioCamera.setZoom(z, true);
      studioCamera.snapTo((STUDIO_W * TILE_SIZE) * 0.5, (STUDIO_H * TILE_SIZE) * 0.5);

      hud.setSceneMode?.('studio', studioInterior.tier);
      hud.setMobility?.(player.mobility || 'walk');
      showBanner('tier');
    }, immediate);
    return true;
  }

  function exitStudio(opts = {}) {
    const immediate = Boolean(opts.immediate);
    if (activeScene === 'overworld') return false;
    closeAllModals();
    audio.playClick();

    startFadeTransition(() => {
      activeScene = 'overworld';
      gameState.activeScene = 'overworld';
      player.setActiveMap?.(worldMap);

      const safe = worldMap.findNearestWalkableTile(overworldReturnPos.x, overworldReturnPos.y);
      player.setPosition(safe.x, safe.y, overworldReturnPos.dir || 'down');
      camera.snapTo(player.x, player.y);

      hud.setSceneMode?.('overworld', gameState.startup?.hqTier || 1);
      const zone = worldMap.getZoneAt(safe.x, safe.y);
      if (zone) {
        currentZoneId = zone.id;
        showBanner('zone');
      }

      // C2 — mark the starter quest's exit_dorm step on studio exit
      const qRes = checkQuestProgress(gameState, 'exit_dorm');
      surfaceQuestFeedback(qRes);
      saveGameState(gameState);
    }, immediate);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Mobility Toys (Walk / Scooter / Bike / Pogo / Glider / Web-Swing!)
  // ---------------------------------------------------------------------------
  // Resolved at use time (F9) — a boot-time snapshot would stay in the boot language after a lang toggle.
  function mobilityLabel(mode) {
    const labels = {
      walk: [t('session.mobility.walk'), '🚶'],
      scooter: [t('session.mobility.scooter'), '🛴'],
      bike: [t('session.mobility.bike'), '🚲'],
      pogo: [t('session.mobility.pogo'), '🦘'],
      glider: [t('session.mobility.glider'), '🪂'],
      spider: [t('session.mobility.spider'), '🕷️'],
    };
    return labels[mode] || ['Ready!', '✨'];
  }

  function setPlayerMobility(mode) {
    if (activeScene === 'studio' && mode !== 'walk') {
      hud.showToast(t('session.step-outside-toys'), '🏠');
      return 'walk';
    }
    const target = MOBILITY_MODES.includes(mode) ? mode : 'walk';
    const next = typeof player.setMobility === 'function' ? player.setMobility(target, audio) : target;
    hud.setMobility?.(next);
    const [msg, icon] = mobilityLabel(next);
    hud.showToast(msg, icon);
    spawnFloatingWorldText(player.x, player.y - 20, `${icon} ${next.toUpperCase()}!`, '#fdb515');
    return next;
  }

  function cyclePlayerMobility() {
    if (activeScene === 'studio') {
      hud.showToast(t('session.step-outside-cycle'), '🏠');
      return 'walk';
    }
    const next = typeof player.cycleMobility === 'function' ? player.cycleMobility(audio) : 'scooter';
    hud.setMobility?.(next);
    const [msg, icon] = mobilityLabel(next);
    hud.showToast(msg, icon);
    spawnFloatingWorldText(player.x, player.y - 20, `${icon} ${next.toUpperCase()}!`, '#fdb515');
    return next;
  }

  function triggerMobilityStunt(targetWorldPos = null) {
    if (activeScene !== 'overworld') return false;
    const res = player.triggerMobilityAction?.(worldMap, audio, targetWorldPos);
    if (res) {
      const m = player.mobility || 'walk';
      if (m === 'spider') {
        const roofLabel = res?.anchor ? `THWIP → ${locName(res.anchor)}!` : '🕷️ THWIP!';
        spawnFloatingWorldText(player.x, player.y - 28, roofLabel, '#ffffff');
      } else if (m === 'pogo') {
        spawnFloatingWorldText(player.x, player.y - 24, t('session.float.pogo'), '#fdb515');
      } else if (m === 'glider') {
        spawnFloatingWorldText(player.x, player.y - 30, t('session.float.glider'), '#9ce2f7');
      }
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // Minigames, Online Tag/CTF, Skill Tree, Pitches & FS Boring Lecture
  // ---------------------------------------------------------------------------
  function launchCampusMinigame(gameType = 'tennis', venueId = 'arena') {
    const typeKey = typeof gameType === 'string' ? gameType : (gameType?.game || 'tennis');
    const raw = MINIGAME_META?.[typeKey] || {
      title: 'ČVUT Campus Minigame',
      subtitle: 'Dejvická Valley Arcade',
      controlsHint: 'WASD / Arrows / Drag + Space / Tap',
    };
    // Bilingual modal chrome — keyed via t() (falls back to raw Dejvice text).
    const titleKey = `minigame.${typeKey}.title`;
    const subtitleKey = `minigame.${typeKey}.subtitle`;
    const hintKey = `minigame.${typeKey}.hint`;
    const meta = {
      ...raw,
      title: t(titleKey) !== titleKey ? t(titleKey) : raw.title,
      subtitle: t(subtitleKey) !== subtitleKey ? t(subtitleKey) : raw.subtitle,
      controlsHint: t(hintKey) !== hintKey ? t(hintKey) : raw.controlsHint,
    };

    closeAllModals();
    audio.unlock();

    // Sync ambient campus event vibe while playing Zápočtový týden or Big Game!
    if (typeKey === 'finals_week' || typeKey === 'big_game') {
      gameState.activeEvent = typeKey;
      if (gameState.startup) gameState.startup.activeEvent = typeKey;
    }

    dialogueUI.openMinigameModal(
      meta.title,
      meta.subtitle,
      meta.controlsHint || meta.controls || 'WASD / Arrows / Drag + Space / Tap',
      (arcadeCanvas, modalCtrl) => {
        campusMinigames.launch(typeKey, arcadeCanvas, gameState, audio, (res) => {
          modalCtrl?.showResult?.(res);
          if (res?.won) {
            if (res.trophyId) awardTrophy(gameState, res.trophyId, audio);
            const qRes = checkQuestProgress(gameState, 'minigame_win', { gameType: typeKey, id: typeKey, venue: venueId });
            surfaceQuestFeedback(qRes);
            surfaceMilestoneFeedback(evaluateMilestones(gameState, audio));
            hud.showToast(
              t('session.won-match').replace('{meta}', meta.title).replace('{bucks}', res.bucksEarned || 0) + (res.trophyId ? t('session.new-studio-trophy') : ''),
              '🏆'
            );
          } else {
            hud.showToast(t('session.nice-match').replace('{meta}', meta.title).replace('{bucks}', res.bucksEarned || 0), '🎮');
          }
          saveGameState(gameState);
        });
        return campusMinigames;
      },
      () => {
        campusMinigames.stop();
        gameState.activeEvent = null;
        if (gameState.startup) gameState.startup.activeEvent = null;
        audio.playClick();
      }
    );
    return true;
  }

  function startOnlineTag() {
    if (activeScene === 'studio') exitStudio({ immediate: true });
    closeAllModals();
    audio.unlock();
    onlineArena.startTagMatch();
    audio.playWhistle?.();
    hud.showToast(t('session.online-tag-started').replace('{code}', onlineArena.getRoomCode()), '🏃');
    return onlineArena.getMatchState();
  }

  function startOnlineCtf() {
    if (activeScene === 'studio') exitStudio({ immediate: true });
    closeAllModals();
    audio.unlock();
    onlineArena.startCtfMatch();
    audio.playWhistle?.();
    hud.showToast(t('session.ctf-live'), '🚩');
    return onlineArena.getMatchState();
  }

  function openOnlineLobby() {
    closeAllModals();
    audio.unlock();
    audio.playClick();
    dialogueUI.openOnlineLobbyModal(onlineArena, gameState, {
      onStartTag: () => startOnlineTag(),
      onStartCtf: () => startOnlineCtf(),
      onStopMatch: () => {
        onlineArena.stopMatch();
        hud.showToast(t('session.arena-left'), '🎮');
      },
      onLaunchMinigame: (type) => launchCampusMinigame(type),
      onOpenSkillTree: () => openSkillTree(),
      onOpenPitch: () => openPitchChallenge(),
      onCopyInvite: () => hud.showToast(t('session.invite-copied').replace('{code}', onlineArena.getRoomCode()), '🔗'),
      onClose: () => audio.playClick(),
    });
    return true;
  }

  function openSkillTree() {
    closeAllModals();
    audio.playClick();
    if (typeof journalUI.openSkillTree === 'function') {
      journalUI.openSkillTree(gameState);
    } else {
      journalUI.openJournal(gameState, 'skills');
    }
    return true;
  }

  function openPitchChallenge(pitchId = null) {
    closeAllModals();
    audio.unlock();
    const demoDayArmed = gameState.startup?.demoDayReady === true && gameState.startup?.demoDayCompleted !== true;
    const chosenId =
      pitchId && PITCH_CHALLENGES[pitchId]
        ? pitchId
        : demoDayArmed
          // Demo day armed: CIIRC finale pitch — whenever demoDayReady is
          // true, regardless of HQ tier or skill prerequisites.
          ? 'skydeck_demo_pitch'
          : (gameState.startup?.skills || []).includes('angel_pitch')
            ? 'haas_angel_pitch'
            : 'local_shop_pitch';
    // Missing skill prerequisite: surface the pitch's own prerequisite
    // messaging — never silently redirect to a different pitch.
    const needsSkill = PITCH_CHALLENGES[chosenId]?.requiresSkill;
    if (needsSkill && !(gameState.startup?.skills || []).includes(needsSkill)) {
      const reqName = t(`skill.${needsSkill}.name`);
      const reqLabel = reqName === `skill.${needsSkill}.name` ? needsSkill : reqName;
      hud.showToast(t('journal.skills.requires').replace('{name}', reqLabel), '🔒');
      return false;
    }
    const pitchData = getPitchChallenge(chosenId, gameState);
    if (!pitchData) return false;

    dialogueUI.openPitchModal(pitchData, gameState, {
      onComplete(id, score) {
        const res = evaluatePitchResult(gameState, id, score, audio);
        surfaceMilestoneFeedback(evaluateMilestones(gameState, audio));
        saveGameState(gameState);
        if (res?.won && res.bucksEarned > 0) {
          hud.showToast(t('session.pitch-funded').replace('{bucks}', res.bucksEarned).replace('{valuation}', res.valuationGain), '💰');
          spawnFloatingWorldText(player.x, player.y - 24, `+${formatKoruny(res.bucksEarned)} ${t('session.float.funded')}`, '#ffd954');
        }
        // The CIIRC demo pitch is the only door to the finale — a passing
        // pitch calls the finale; the CIIRC interact never does. The finale
        // fires only when the demo day is armed and not yet completed (an
        // idempotent re-win must not re-open the reward or re-fire the quest).
        if (id === 'skydeck_demo_pitch' && res?.finale) {
          const qRes = checkQuestProgress(gameState, 'graduate', { id: 'ciirc' });
          surfaceQuestFeedback(qRes);
          surfaceMilestoneFeedback(qRes?.milestoneResult);
          openFinaleReward(res.finale);
        }
        return res;
      },
      onClose() {
        audio.playClick();
        showNextPendingStoryBeatIfIdle();
      },
    });
    return chosenId;
  }

  function handleBoringLectureChoice(choiceId) {
    const res = runBoringLecture(gameState, choiceId, audio);
    if (!res) return null;
    const qRes = checkQuestProgress(gameState, 'boring_lecture', { id: 'fs', choice: choiceId });
    surfaceQuestFeedback(qRes);
    surfaceMilestoneFeedback(res.milestoneRes || evaluateMilestones(gameState, audio));
    saveGameState(gameState);

    const unlockedSecret = Boolean(res.discoveredSecret || res.unlockedBlueprint);
    hud.showToast(
      unlockedSecret
        ? t('session.secret-blueprint')
        : (res.toast || t('session.survived-lecture')),
      '🖨️'
    );
    if (res.xpResult?.toast) hud.showToast(res.xpResult.toast, '🌟');
    spawnFloatingWorldText(player.x, player.y - 24, unlockedSecret ? t('session.float.secret-cad') : t('session.float.xp-credits'), '#8cf57a');

    dialogueUI.openInfoBox(res.title || t('session.survived-lecture'), res.body || res.toast || '', {
      subtitle: res.subtitle || 'The FS 8:00 Amenity',
    });
    return res;
  }

  function triggerBoringClassModal() {
    closeAllModals();
    const res = handleWorldInteraction({ id: 'fs' }, gameState, player, audio);
    processInteractionResult(res);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Story Beats, Milestones & Quests
  // ---------------------------------------------------------------------------
  function showStoryBeatById(beatId, onDone = null) {
    const beat = getStoryBeat(beatId, gameState);
    if (!beat) {
      onDone?.();
      return false;
    }
    dialogueUI.openStoryBeatModal(beat, gameState, () => {
      markStoryBeatSeen(gameState, beat.id);
      saveGameState(gameState);
      onDone?.();
    });
    return true;
  }

  function showNextPendingStoryBeatIfIdle() {
    if (isAnyModalOpen()) return false;
    const nextBeat = getNextPendingStoryBeat(gameState);
    if (!nextBeat) return false;
    showStoryBeatById(nextBeat.id);
    return true;
  }

  function surfaceMilestoneFeedback(milestoneRes) {
    if (!milestoneRes) return;
    if (Array.isArray(milestoneRes.newlyCompleted) && milestoneRes.newlyCompleted.length > 0) {
      syncStudioTier();
      for (const m of milestoneRes.newlyCompleted) {
        hud.showToast(t('session.milestone-unlocked').replace('{title}', m.title).replace('{summary}', m.rewardSummary), '🏆');
        spawnFloatingWorldText(player.x, player.y - 28, `★ ${m.title}!`, '#fdb515');
      }
      if (milestoneRes.hqUpgraded) {
        const tier = gameState.startup?.hqTier || 1;
        hud.showToast(t('session.studio-upgraded').replace('{tier}', tier), '✨');
      }
      saveGameState(gameState);
    }
  }

  function surfaceQuestFeedback(questResult) {
    if (!questResult) return;
    if (Array.isArray(questResult.completedQuests)) {
      for (const cq of questResult.completedQuests) {
        const rewardBits = [];
        if (cq.rewards?.credits) rewardBits.push(`+${cq.rewards.credits} Cr`);
        if (cq.rewards?.bucks) rewardBits.push(`+${formatKoruny(cq.rewards.bucks)}`);
        if (cq.rewards?.gpa) rewardBits.push(`+${cq.rewards.gpa.toFixed(2)} GPA`);
        hud.showToast(
          t('session.quest-complete-toast').replace('{title}', cq.title).replace('{rewards}', rewardBits.length ? `(${rewardBits.join(', ')})` : ''),
          '⭐'
        );
        spawnFloatingWorldText(player.x, player.y - 26, `★ ${cq.title}!`, '#ffd954');
      }
    }
    if (questResult.graduationJustUnlocked) {
      hud.showToast(t('session.graduation'), '🎓');
    }
    if (questResult.milestoneResult) {
      surfaceMilestoneFeedback(questResult.milestoneResult);
    }
  }

  function openFinaleReward(finaleRes) {
    closeAllModals();
    if (finaleRes?.beat) {
      dialogueUI.openStoryBeatModal(finaleRes.beat, gameState, () => {
        markStoryBeatSeen(gameState, finaleRes.beat.id);
        saveGameState(gameState);
        audio.playDiplomaFanfare?.();
        journalUI.openDiploma(gameState);
      });
    } else {
      audio.playDiplomaFanfare?.();
      journalUI.openDiploma(gameState);
    }
    return finaleRes;
  }

  // QA-only wrapper kept for legacy tests (triggerDemoDayFinale without a pitch).
  function runDemoDayFinale() {
    const res = triggerDemoDayFinale(gameState, audio);
    saveGameState(gameState);
    return openFinaleReward(res);
  }

  // Startup Craft Modal Callbacks
  const workbenchCallbacks = {
    onStartProject(slotIdx, blueprintId) {
      const res = startWorkbenchProject(gameState, slotIdx, blueprintId, audio);
      if (res.ok) {
        hud.showToast(res.toast, '🔧');
        spawnFloatingWorldText(player.x, player.y - 20, t('lifecycle.float.started').replace('{name}', blueprintShortName(res.blueprint)), '#ffe570');
        saveGameState(gameState);
      }
      return res;
    },
    onTinker(slotIdx) {
      const res = tinkerWorkbenchSlot(gameState, slotIdx, audio);
      if (res.ok) {
        hud.showToast(res.toast, res.ready ? '✨' : '🔧');
        spawnFloatingWorldText(player.x, player.y - 20, res.ready ? t('lifecycle.float.ready') : t('lifecycle.float.tinker'), '#8cf57a');
        saveGameState(gameState);
      }
      return res;
    },
    onHarvest(slotIdx) {
      const res = harvestWorkbenchSlot(gameState, slotIdx, audio);
      if (res.ok) {
        hud.showToast(res.toast, '📦');
        spawnFloatingWorldText(player.x, player.y - 22, t('lifecycle.float.harvested').replace('{name}', blueprintShortName(BLUEPRINTS[res.product.blueprintId])), '#fdb515');
        saveGameState(gameState);
      }
      return res;
    },
    onSweepAll() {
      const res = sweepAllWorkbenches(gameState, audio);
      if (res.ok) {
        hud.showToast(res.toast, '🔔');
        spawnFloatingWorldText(player.x, player.y - 22, t('studio.sweep.float').replace('{n}', String(res.harvestedCount)), '#fdb515');
        saveGameState(gameState);
      }
      return res;
    },
    onClose() {
      audio.playClick();
      showNextPendingStoryBeatIfIdle();
    },
  };

  const refinerCallbacks = {
    onStartRefine(stationKind, productIdx) {
      const res = startRefining(gameState, stationKind, productIdx, audio);
      if (res.ok) {
        hud.showToast(res.toast, stationKind === 'packaging' ? '🎁' : '🖨️');
        spawnFloatingWorldText(player.x, player.y - 22, `${formatKoruny(res.beforePrice)} → ${formatKoruny(res.afterPrice)}!`, '#8cf57a');
        saveGameState(gameState);
      }
      return res;
    },
    onCollect(stationKind) {
      const res = collectRefined(gameState, stationKind, audio);
      if (res.ok) {
        hud.showToast(res.toast, '✨');
        spawnFloatingWorldText(player.x, player.y - 22, t('lifecycle.float.collected').replace('{price}', formatKoruny(res.estimatedPrice)), '#fdb515');
        surfaceMilestoneFeedback(res.milestoneRes);
        saveGameState(gameState);
      }
      return res;
    },
    onClose() {
      audio.playClick();
      showNextPendingStoryBeatIfIdle();
    },
  };

  const boothCallbacks = {
    onSellProduct(productIdx) {
      const boothLoc = (worldMap.landmarks || []).find(
        (l) => (l.kind || l.interaction?.kind) === 'booth'
      );
      const bx = boothLoc ? (boothLoc.tx + boothLoc.w * 0.5) * TILE_SIZE : player.x;
      const by = boothLoc ? (boothLoc.ty + boothLoc.h * 0.5) * TILE_SIZE : player.y;

      const nearbyNpcs = (npcSystem.npcs || []).filter(
        (n) => Math.hypot(n.x - bx, n.y - by) <= 150
      );
      const res = sellAtLaunchBooth(gameState, productIdx, nearbyNpcs, audio);
      if (res.ok) {
        npcSystem.triggerBoothBuzz?.(bx, by, blueprintShortName(BLUEPRINTS[res.product?.blueprintId]) || 'prototype');
        camera.shake(2.0, 0.22);
        hud.showToast(res.toast, '💰');
        spawnFloatingWorldText(bx, by - 18, `+${formatKoruny(res.price)} ${t('session.float.sold')}`, '#ffd954');

        if (Array.isArray(res.newlySignedPartners)) {
          for (const p of res.newlySignedPartners) {
            hud.showToast(t('session.partner-signed').replace('{name}', t(p.name)).replace('{revenue}', formatKoruny(p.dailyRevenue)), '🤝');
          }
        }
        surfaceMilestoneFeedback(res.milestoneRes);
        saveGameState(gameState);
      }
      return res;
    },
    onClose() {
      audio.playClick();
      showNextPendingStoryBeatIfIdle();
    },
  };

  function openMilestoneBoard() {
    closeAllModals();
    audio.playClick();
    if (typeof journalUI.openMilestoneBoard === 'function') {
      journalUI.openMilestoneBoard(gameState);
    } else {
      journalUI.openJournal(gameState, 'milestones');
    }
  }

  function isPlayerNearCreek() {
    if (activeScene === 'studio') return false;
    const ptx = player.x / TILE_SIZE;
    const pty = player.y / TILE_SIZE;
    let minD2 = Infinity;
    const pts = worldMap.creekPoints || [];
    for (let i = 0; i < pts.length; i += 3) {
      const dx = pts[i].x - ptx;
      const dy = pts[i].y - pty;
      const d2 = dx * dx + dy * dy;
      if (d2 < minD2) minD2 = d2;
    }
    return minD2 <= 8 * 8;
  }

  function isAnyModalOpen() {
    return (
      titleScreen.isVisible() ||
      dialogueUI.isOpen() ||
      worldMapUI.isOpen() ||
      journalUI.isOpen()
    );
  }

  function closeAllModals() {
    campusMinigames.stop();
    dialogueUI.close();
    worldMapUI.close();
    journalUI.close();
  }

  function performSleepTransition(dormName = 'Studio HQ') {
    activeSleepDorm = null;
    dialogueUI.close();
    const summary = advanceToNextMorning(gameState);
    const mRes = evaluateMilestones(gameState, audio);
    surfaceMilestoneFeedback(mRes);

    if (summary) {
      summary.dormName = dormName;
      journalUI.openSleepSummary(summary, () => {
        audio.playPickup();
        showBanner('sleep');
        showNextPendingStoryBeatIfIdle();
      });
    }
  }

  function detectZoneChange(tx, ty) {
    const zone = worldMap.getZoneAt(tx, ty);
    if (!zone || zone.id === currentZoneId) return;
    currentZoneId = zone.id;
    showBanner('zone');
    // Zone-arrival hook: first arrival at sarka_edge discovers divoka_sarka (bible §4.5)
    if (zone.id === 'sarka_edge') {
      const isNewSarka = discoverLandmark(gameState, 'divoka_sarka');
      if (isNewSarka) {
        const sRes = checkQuestProgress(gameState, 'visit', { id: 'divoka_sarka' });
        surfaceQuestFeedback(sRes);
        surfaceMilestoneFeedback(evaluateMilestones(gameState, audio));
        hud.showToast(t('wildlife.boar.spotted'), '🐗');
        saveGameState(gameState);
      }
    }
  }

  function teleportTo(targetIdOrTx, ty) {
    if (activeScene === 'studio') {
      exitStudio({ immediate: true });
    }
    let destTile = null;

    if (typeof targetIdOrTx === 'string') {
      const loc = worldMap.getLocationById(targetIdOrTx);
      if (loc) {
        destTile = loc.doorTile || { x: loc.tx + Math.floor(loc.w / 2), y: loc.ty + loc.h };
      }
    } else if (Number.isFinite(targetIdOrTx) && Number.isFinite(ty)) {
      destTile = { x: targetIdOrTx, y: ty };
    }

    if (!destTile) return false;
    const safe = worldMap.findNearestWalkableTile(destTile.x, destTile.y);
    player.setPosition(safe.x, safe.y);
    camera.snapTo(player.x, player.y);

    // Fire the zone-arrival hook synchronously on arrival (the hook must fire
    // on teleport too, regardless of whether the frame loop has run). The loc
    // banner then overrides it so the targeted location stays the banner.
    detectZoneChange(safe.x, safe.y);
    if (typeof targetIdOrTx === 'string') showBanner('loc', targetIdOrTx);
    return true;
  }

  // Contract transit destinations (docs/contract/world-contract.json,
  // frozen at T2): interactive stops teleport the player onto the
  // frozen contract target tile, not just the departure stop.
  const transitTargets = Object.fromEntries(
    (contract.transit_destinations || []).map((d) => [d.id, d.to?.tile])
  );

  function teleportToTransitTarget(stationId) {
    const tile = transitTargets[stationId];
    if (!tile) return false;
    return teleportTo(tile[0], tile[1]);
  }

  function useHotbarSlot(slotIdx) {
    const res = consumeItem(gameState, slotIdx);
    if (!res) return;
    if (res.isTool) {
      if (res.itemId === 'scooter_pass') {
        cyclePlayerMobility();
      } else if (res.itemId === 'cal_notebook') {
        openSkillTree();
      }
      return;
    }
    if (res.consumed && res.item) {
      audio.playPickup();
      const parts = [];
      if (res.effects?.energy) parts.push(`+${res.effects.energy}E`);
      if (res.effects?.vibe) parts.push(`+${res.effects.vibe}V`);
      if (res.effects?.gpa) parts.push(`+${res.effects.gpa.toFixed(2)} GPA`);
      const buffNote = res.founderBuff ? ` · ⚡ ${res.founderBuff.name}!` : '';
      hud.showToast(t('session.enjoyed').replace('{item}', res.item.nameKey ? t(res.item.nameKey) : res.item.name).replace('{parts}', parts.join(' ')).replace('{buff}', buffNote), '🧋');
      spawnFloatingWorldText(player.x, player.y - 20, parts.join(' '), '#8cf57a');
      saveGameState(gameState);
    }
  }

  function togglePhotoMode(forceVal) {
    photoMode = typeof forceVal === 'boolean' ? forceVal : !photoMode;
    hud.setPhotoMode(photoMode);
    if (!photoMode) {
      hud.showToast(t('session.photo-off'), '📷');
    }
  }

  function cycleWeather() {
    const idx = WEATHER_TYPES.indexOf(gameState.weather);
    gameState.weather = WEATHER_TYPES[(idx + 1) % WEATHER_TYPES.length];
    audio.playClick();
    const wKey = `session.weather.${gameState.weather}`;
    const wLabel = t(wKey);
    hud.showToast(t('session.weather-toast').replace('{weather}', wLabel === wKey ? gameState.weather : wLabel), '🌤️');
    saveGameState(gameState);
  }

  // Handle World & Studio Interaction Result Payloads from interactions.js
  function processInteractionResult(res) {
    if (!res) return;
    surfaceQuestFeedback(res.questResult);
    surfaceMilestoneFeedback(res.milestoneResult);

    if (res.discovered && res.title) {
      spawnFloatingWorldText(player.x, player.y - 28, t('session.new-stamp'), '#fdb515');
    }
    if (res.xpResult?.toast) {
      hud.showToast(res.xpResult.toast, '🌟');
    }
    if (res.partnerResult?.unlocked) {
      hud.showToast(res.partnerResult.toast, '🤝');
    }

    switch (res.type) {
      case 'studio_exit':
        exitStudio();
        break;
      case 'enter_studio':
        enterStudio();
        // NTK dual-use venue (contract §tiers): the tier>=2 entrance must ALSO
        // keep the study/Zápočtový týden flow reachable, or Q4
        // (study_ntk + win_seat_hunt at venue ntk) soft-locks on legal
        // progressions. Offer the study flow alongside the entrance.
        if (res.studyOption) {
          const so = res.studyOption;
          dialogueUI.openInfoBox(so.title, so.body, {
            subtitle: so.subtitle || '',
            choices: [
              {
                label: so.choiceLabel,
                variant: 'gold',
                onSelect: () => {
                  const study = runNtkStudySession(gameState, so.id || 'ntk', { audio, shortName: so.subtitle });
                  processInteractionResult(study);
                },
              },
              { label: so.dismissLabel, variant: 'wood', onSelect: () => audio.playClick() },
            ],
          });
        }
        break;
      case 'milestone_board':
        openMilestoneBoard();
        break;
      case 'workbench':
        dialogueUI.openWorkbenchModal(res.slotIndex ?? 0, gameState, workbenchCallbacks);
        break;
      case 'refiner':
        dialogueUI.openRefinerModal(res.stationKind || 'printer', gameState, refinerCallbacks);
        break;
      case 'booth':
        dialogueUI.openLaunchBoothModal(gameState, boothCallbacks);
        break;
      case 'minigame':
        launchCampusMinigame(res.game || 'tennis', res.id || 'arena');
        break;
      case 'boring_lecture':
        dialogueUI.openInfoBox(res.title, res.body, {
          subtitle: res.subtitle,
          choices: (res.choices || []).map((c, idx) => ({
            id: c.id,
            label: c.label,
            variant: idx === 1 ? 'gold' : idx === 0 ? 'blue' : 'green',
            onSelect: () => handleBoringLectureChoice(c.id),
          })),
        });
        break;
      case 'dorm_entry':
        activeSleepDorm = res.dormName || 'Residence Hall';
        dialogueUI.openDormEntryModal(res.dormName || 'Residence Hall', gameState, {
          onEnterStudio: () => enterStudio(),
          onSleep: () => performSleepTransition(activeSleepDorm),
          onClose: () => audio.playClick(),
        });
        break;
      case 'pitch_demo':
        openPitchChallenge('skydeck_demo_pitch');
        break;
      case 'shop':
        dialogueUI.openShopModal(res.shop, gameState);
        break;
      case 'transit':
        dialogueUI.openTransitModal(res.destinations || TRANSIT_DESTINATIONS, gameState);
        break;
      case 'sleep':
        activeSleepDorm = res.dormName || 'Residence Hall';
        dialogueUI.openInfoBox(res.title, res.body, {
          subtitle: res.subtitle,
          isSleepPrompt: true,
          confirmLabel: t('dialogue.sleep-until-morning'),
          onConfirm: () => performSleepTransition(activeSleepDorm),
        });
        break;
      case 'diploma':
        audio.playDiplomaFanfare?.();
        journalUI.openDiploma(gameState);
        break;
      case 'toast':
        hud.showToast(res.text || res.body, res.icon === 'warning' ? '⚠️' : '✨');
        if (res.sweepResult?.ok) {
          spawnFloatingWorldText(player.x, player.y - 22, t('studio.sweep.float').replace('{n}', String(res.sweepResult.harvestedCount)), '#fdb515');
        }
        break;
      case 'transit_station':
        // Real trip — surface the trip's feedback and toast (quest, milestones, vibe).
        if (res.transitTrip?.ok) {
          surfaceQuestFeedback(res.questResult);
          teleportToTransitTarget(res.transitTrip.destination?.id || res.id);
          hud.showToast(res.transitTrip.toast || `🚇 ${res.title || ''}`, '🚌');
        } else {
          hud.showToast(`🚇 ${res.title || ''} · ${t('interactions.transit.toast')}`, '🚇');
        }
        break;
      case 'event':
      default: {
        if (res.statsDelta) {
          const d = res.statsDelta;
          const chunks = [];
          if (d.credits) chunks.push(`+${d.credits} Cr`);
          if (d.gpa) chunks.push(`${d.gpa > 0 ? '+' : ''}${d.gpa.toFixed(2)} GPA`);
          if (d.bucks) chunks.push(`+${formatKoruny(d.bucks)}`);
          if (d.vibe) chunks.push(`+${d.vibe}V`);
          if (chunks.length) {
            spawnFloatingWorldText(
              player.x,
              player.y - 22,
              chunks.slice(0, 2).join(' '),
              d.gpa < 0 ? '#ff6b6b' : '#ffe570'
            );
          }
        }
        // Offer optional playable minigame button (Zápočtový týden at the NTK door, Big Game at the Stromovka lawn)
        if (res.minigameOption) {
          const mg = typeof res.minigameOption === 'string' ? res.minigameOption : res.minigameOption?.game;
          const mgLabel =
            (typeof res.minigameOption === 'object' && res.minigameOption?.label) ||
            (mg === 'big_game'
              ? t('interact.option.big-game')
              : mg === 'finals_week'
                ? t('interact.option.finals-week')
                : t('interact.option.default'));
          dialogueUI.openInfoBox(res.title || t('game.title'), res.body || '', {
            subtitle: res.subtitle || '',
            choices: [
              { label: mgLabel, variant: 'gold', onSelect: () => launchCampusMinigame(mg, res.id || 'ntk') },
              { label: 'Chválím!', variant: 'wood', onSelect: () => {} },
            ],
          });
        } else {
          dialogueUI.openInfoBox(res.title || t('game.title'), res.body || '', {
            subtitle: res.subtitle || '',
            icon: res.icon,
          });
        }
        break;
      }
    }
  }

  // Unified target resolution used by BOTH the floating [E] hint badge & [E] action
  function resolvePrimaryInteractTarget() {
    if (activeScene === 'studio') {
      const nearStation = studioInterior.getInteractableNear(player.x, player.y, player.dir, 28);
      if (!nearStation) return null;
      return {
        type: 'studio_station',
        target: nearStation,
        hint: {
          kind: 'studio_station',
          id: nearStation.id,
          label: nearStation.data ? locShortName(nearStation.data) : nearStation.id,
          x: nearStation.x,
          y: nearStation.y - 8,
        },
      };
    }

    const nearNpc = npcSystem.getNearestNpc?.(player.x, player.y, 34) || null;
    const nearBoar = wildlife?.getBoarNear?.(player.x, player.y, 36) || null;
    const nearWorld = worldMap.getInteractableNear(player.x, player.y, player.dir, 36) || null;
    const boarDist = nearBoar ? nearBoar.dist : Infinity;
    const npcDist = nearNpc ? Math.hypot(nearNpc.x - player.x, nearNpc.y - player.y) : Infinity;

    if (nearBoar && (!nearNpc || boarDist < npcDist) && (!nearWorld || boarDist < nearWorld.dist - 4)) {
      return {
        type: 'wildlife',
        target: nearBoar.boar,
        hint: { kind: 'wildlife', id: 'borek', label: t('wildlife.boar.name'), x: nearBoar.boar.x, y: nearBoar.boar.y - 24 },
      };
    }

    if (nearWorld && (nearWorld.dist <= 16 || !nearNpc || nearWorld.dist < npcDist)) {
      return {
        type: 'world',
        target: nearWorld,
        hint: {
          kind: nearWorld.kind,
          id: nearWorld.id,
          label: nearWorld.data ? locShortName(nearWorld.data) : nearWorld.id,
          x: nearWorld.x,
          y: nearWorld.y - 16,
        },
      };
    }

    if (nearNpc) {
      return {
        type: 'npc',
        target: nearNpc,
        hint: { kind: 'npc', id: nearNpc.id, label: npcName(nearNpc), x: nearNpc.x, y: nearNpc.y - 24 },
      };
    }

    if (nearWorld) {
      return {
        type: 'world',
        target: nearWorld,
        hint: {
          kind: nearWorld.kind,
          id: nearWorld.id,
          label: nearWorld.data ? locShortName(nearWorld.data) : nearWorld.id,
          x: nearWorld.x,
          y: nearWorld.y - 16,
        },
      };
    }

    return null;
  }

  // Primary [E] Interact Action
  function triggerPrimaryInteract() {
    audio.unlock();

    const resolved = resolvePrimaryInteractTarget();
    lastResolvedTarget = resolved?.target?.id || null;

    if (resolved?.type === 'studio_station') {
      const res = handleStudioInteraction(resolved.target, gameState, audio);
      processInteractionResult(res);
      return true;
    }

    if (resolved?.type === 'world') {
      const res = handleWorldInteraction(resolved.target, gameState, player, audio);
      processInteractionResult(res);
      return true;
    }

    if (resolved?.type === 'wildlife') {
      const res = wildlife?.interactBoar?.(gameState, audio);
      if (res?.ok) {
        surfaceQuestFeedback(res.questResult);
        surfaceMilestoneFeedback(evaluateMilestones(gameState, audio));
        hud.showToast(res.toast, '🐗');
        spawnFloatingWorldText(player.x, player.y - 24, t('wildlife.boar.highfive').split('.')[0], '#e8c19a');
        saveGameState(gameState);
      }
      return true;
    }

    if (resolved?.type === 'npc') {
      const nearNpc = resolved.target;
      audio.playBlip(1.05);
      if (!Array.isArray(gameState.talkedNpcs)) gameState.talkedNpcs = [];
      if (!gameState.talkedNpcs.includes(nearNpc.id)) {
        gameState.talkedNpcs.push(nearNpc.id);
      }
      addFriendship(gameState, nearNpc.id, 20);
      const nearBooth = String(nearNpc.zone || '').toLowerCase().includes('booth') || (worldMap.landmarks || []).some((l) => (l.kind || l.interaction?.kind) === 'booth' && String(l.zone).toLowerCase() === String(nearNpc.zone || '').toLowerCase());
      const qRes = checkQuestProgress(gameState, 'talk_npc', { npc: nearNpc, zone: nearNpc.zone, nearBooth });
      surfaceQuestFeedback(qRes);
      surfaceMilestoneFeedback(evaluateMilestones(gameState, audio));
      saveGameState(gameState);
      dialogueUI.openNpcDialogue(nearNpc, gameState);
      return true;
    }

    // Fallback: consume currently selected hotbar snack if holding one
    const slot = gameState.hotbar?.[gameState.selectedSlot];
    if (slot && ITEM_CATALOG[slot.itemId]?.consumable) {
      useHotbarSlot(gameState.selectedSlot);
      return true;
    }

    return false;
  }

  // 3. Instantiate Stardew Valley UI Modules
  const hud = createHud(hudLayer, {
    onSelectSlot(idx) {
      gameState.selectedSlot = idx;
      audio.playClick();
    },
    onUseSlot(idx) {
      useHotbarSlot(idx);
    },
    onSelectMobility(mode) {
      audio.unlock();
      setPlayerMobility(mode);
    },
    onToggleScooter() {
      audio.unlock();
      cyclePlayerMobility();
    },
    onMobileJumpAction() {
      audio.unlock();
      triggerMobilityStunt();
    },
    onToggleMap() {
      audio.unlock();
      audio.playClick();
      dialogueUI.close();
      journalUI.close();
      worldMapUI.toggle(gameState, player, wildlife, onlineArena);
    },
    onToggleJournal(tab = 'milestones') {
      audio.unlock();
      audio.playClick();
      dialogueUI.close();
      worldMapUI.close();
      if (journalUI.isOpen()) journalUI.close();
      else journalUI.openJournal(gameState, typeof tab === 'string' ? tab : 'milestones');
    },
    onOpenMilestones() {
      audio.unlock();
      openMilestoneBoard();
    },
    onOpenSkillTree() {
      audio.unlock();
      openSkillTree();
    },
    onOpenOnlineLobby() {
      audio.unlock();
      openOnlineLobby();
    },
    onStopOnlineMatch() {
      onlineArena.stopMatch();
      hud.showToast(t('session.arena-left'), '🎮');
    },
    onToggleMute() {
      audio.unlock();
      audio.setMuted(!audio.isMuted());
      hud.setMutedState?.(audio.isMuted());
      hud.showToast(audio.isMuted() ? t('session.audio-muted') : t('session.audio-on'), audio.isMuted() ? '🔇' : '🎵');
    },
    onTogglePhoto() {
      togglePhotoMode();
    },
    onCycleWeather() {
      cycleWeather();
    },
    onOpenDiploma() {
      audio.playDiplomaFanfare?.();
      closeAllModals();
      journalUI.openDiploma(gameState);
    },
    onMobileMove(dx, dy) {
      input.setVirtualStick(dx, dy, Math.hypot(dx, dy) > 0.05);
    },
    onMobileInteract() {
      if (!isAnyModalOpen()) triggerPrimaryInteract();
    },
  });

  const dialogueUI = createDialogueUI(dialogueLayer, {
    onChat(npc) {
      audio.playBlip(1.1);
      const res = addFriendship(gameState, npc.id, 25);
      addVibe(gameState, 5);
      if (res.leveledUp) {
        audio.playPickup();
        hud.showToast(t('session.hearts-reached').replace('{name}', npcName(npc)).replace('{hearts}', res.hearts), '❤️');
      }
      saveGameState(gameState);
      return {
        line: npcGreeting(npc) || L(`${npcName(npc)} se usmívá v čistém světle Dejvicích!`, `${npcName(npc)} smiles warmly in the Dejvice sunshine!`),
        hearts: res.hearts,
      };
    },
    onGift(npc) {
      const giftRes = executeGiftNpc(gameState, npc, gameState.selectedSlot, audio);
      if (giftRes.ok) {
        surfaceQuestFeedback(giftRes.questResult);
        hud.showToast(giftRes.toast, '🎁');
        spawnFloatingWorldText(player.x, player.y - 24, `+${giftRes.points} ♥`, '#ff7799');
      } else {
        hud.showToast(giftRes.reason, '💡');
      }
      return giftRes;
    },
    onJoinWaitlist(npc) {
      // Position reflects the current waitlist, not a hardcoded constant.
      const startup = gameState.startup || {};
      const position = Math.floor(Number(startup.rivalWaitlist) || 5000) + 1;
      hud.showToast(t('session.rival-join-waitlist').replace('{pos}', formatNumber(position)), '🎟️');
      return { ok: true };
    },
    onStartTag(npc) {
      dialogueUI.close();
      if (npc && typeof npcSystem.startTagGame === 'function') {
        npcSystem.startTagGame(npc, audio);
        hud.showToast(t('session.tag-started').replace('{name}', npcName(npc)), '🏃');
      }
    },
    onBuyItem(itemId) {
      const res = executeShopPurchase(gameState, itemId, audio);
      if (res.ok) {
        surfaceQuestFeedback(res.questResult);
        surfaceMilestoneFeedback(res.milestoneResult);
        hud.showToast(res.toast, '🛍️');
        spawnFloatingWorldText(player.x, player.y - 20, t('shop.item-got.toast').replace('{item}', res.item.shortNameKey ? t(res.item.shortNameKey) : res.item.shortName), '#ffd954');
        if (res.partnerResult?.unlocked) {
          hud.showToast(res.partnerResult.toast, '🤝');
        }
      } else {
        hud.showToast(res.reason, '💸');
      }
      return res;
    },
    onTransitTrip(destId) {
      const res = executeTransitTrip(gameState, destId, audio);
      if (res.ok) {
        surfaceQuestFeedback(res.questResult);
        surfaceMilestoneFeedback(res.milestoneResult);
        teleportToTransitTarget(res.destination?.id || destId);
        hud.showToast(res.toast, '🚌');
        if (res.shop) {
          dialogueUI.openShopModal(res.shop, gameState);
        }
      }
      return res;
    },
    onSleepConfirm() {
      performSleepTransition(activeSleepDorm || 'Residence Hall');
    },
    onClose() {
      audio.playClick();
      showNextPendingStoryBeatIfIdle();
    },
  });

  const worldMapUI = createWorldMapUI(modalLayer, worldMap, {
    onFastTravel(locationId) {
      audio.playScooterBell();
      worldMapUI.close();
      if (teleportTo(locationId)) {
        discoverLandmark(gameState, locationId);
        saveGameState(gameState);
      }
    },
    onClose() {
      audio.playClick();
    },
  });

  const journalUI = createJournalAndDiplomaUI(modalLayer, worldMap, {
    onClose() {
      audio.playClick();
    },
    onLocateNpc(npc) {
      journalUI.close();
      if (npc?.homeTile) {
        teleportTo(npc.homeTile.x, npc.homeTile.y);
        hud.showToast(t('session.headed-over').replace('{name}', npcName(npc)), '🧭');
      }
    },
    onUnlockSkill(skillId) {
      const res = unlockSkill(gameState, skillId, audio);
      if (res.ok) {
        syncStudioTier();
        hud.showToast(res.toast || t('session.unlocked-skill'), '⚡');
        spawnFloatingWorldText(player.x, player.y - 24, t('session.float.skill-unlocked'), '#fdb515');
        saveGameState(gameState);
      }
      return res;
    },
    onOpenPitch() {
      openPitchChallenge();
    },
    onTriggerDemoDay() {
      openPitchChallenge('skydeck_demo_pitch');
    },
  });

  // Wire Campus Tag win/timeout completion handler once cleanly
  if (typeof npcSystem.setOnTagComplete === 'function') {
    npcSystem.setOnTagComplete((res) => {
      if (!res) return;
      if (res.won) {
        audio.playQuestComplete();
        addBucks(gameState, res.rewardBucks || 15);
        addVibe(gameState, 20);
        if (res.npc?.id) addFriendship(gameState, res.npc.id, res.friendshipDelta || 60);
        gameState.tagWins = (gameState.tagWins || 0) + 1;
        hud.showToast(t('session.tag-won').replace('{name}', npcName(res.npc) || t('hud.tag.student')).replace('{bucks}', res.rewardBucks || 15).replace('{bucksLabel}', t('hud.bucks')), '🏆');
        spawnFloatingWorldText(player.x, player.y - 24, `+${formatKoruny(res.rewardBucks || 15)} ${t('session.float.tag-win')}`, '#ffd954');
      } else {
        hud.showToast(t('session.tag-lost').replace('{name}', npcName(res.npc) || t('hud.tag.student')), '🏃');
      }
      saveGameState(gameState);
    });
  }

  function startSession(
    mode,
    studentName,
    appearance,
    presetIndex = 0,
    major = 'hybrid',
    startupName = 'Dejvice Labs',
    loadedState = null,
    opts = {}
  ) {
    audio.unlock();
    if (loadedState) {
      gameState = loadedState;
    } else {
      gameState = createGameState({
        mode: mode === 'free' ? 'free' : 'story',
        playerName: studentName || 'Student',
        avatarPreset: presetIndex,
        major: MAJORS[major] ? major : 'hybrid',
        startupName: startupName || 'Dejvice Labs',
      });
    }
    gameState.activeScene = 'overworld';
    activeScene = 'overworld';
    studioInterior = createStudioInterior(gameState.startup?.hqTier || 1);

    if (appearance) {
      gameState.playerAppearance = { ...appearance };
      player.setAppearance?.(appearance);
    }
    initQuests(gameState);

    player.setActiveMap?.(worldMap);
    player.setMobility?.('walk');
    const spawn = sliceSpawn();
    player.setPosition(spawn.x, spawn.y, spawn.dir || 'up');
    camera.snapTo(player.x, player.y);

    titleScreen.hide();
    document.body.classList.remove('sv-on-title');

    const storyBoot =
      opts.showIntro &&
      gameState.mode === 'story' &&
      !gameState.startup?.seenStoryBeats?.includes('intro_dejvice');

    if (storyBoot) {
      // Story boot: player wakes inside the dorm; intro beat shows on top of the dorm.
      enterStudio({ immediate: true });
      showStoryBeatById('intro_dejvice', () => {
        enterStudio();
        const questRes = checkQuestProgress(gameState, 'visit', { id: 'sincoolka_club' });
        surfaceQuestFeedback(questRes);
        saveGameState(gameState);
      });
    } else {
      hud.setSceneMode?.('overworld', studioInterior.tier);
      hud.setMobility?.('walk');
      audio.playPickup();

      const zone = worldMap.getZoneAt(spawn.x, spawn.y);
      currentZoneId = zone.id;
      showBanner('boot');
      saveGameState(gameState);
    }

    // Hydrate the HUD (quest scroll, clock, credits) synchronously so the
    // first interaction frame does not render an empty first quest title.
    hud.update(gameState, player, wildlife, worldMap);
  }

  const titleScreen = createTitleScreen(titleLayer, {
    hasSave: () => hasSavedGame(),
    onStartStory(name, appearance, presetIdx, major, startupName) {
      startSession('story', name, appearance, presetIdx, major, startupName, null, { showIntro: true });
    },
    onStartFreeExplore(name, appearance, presetIdx, major, startupName) {
      startSession('free', name, appearance, presetIdx, major, startupName, null, { showIntro: false });
    },
    onContinue() {
      const saved = loadGameState();
      if (saved) {
        startSession(
          saved.mode,
          saved.playerName,
          saved.playerAppearance,
          saved.avatarPreset,
          saved.startup?.major,
          saved.startup?.startupName,
          saved,
          { showIntro: false }
        );
        hud.showToast(t('session.welcome-back').replace('{name}', saved.playerName), '🐻');
      } else {
        startSession('story', 'Student', null, 0, 'hybrid', 'Dejvice Labs', null, { showIntro: false });
      }
    },
  });

  // Resize handler (updates both overworld & interior renderers)
  const onResize = () => {
    renderer.resize();
    studioRenderer.resize?.();
    if (activeScene === 'studio') {
      studioCamera.setZoom(computeStudioZoom(), true);
    }
  };
  window.addEventListener('resize', onResize);
  renderer.resize();
  studioRenderer.resize?.();

  // ---------------------------------------------------------------------------
  // 4. MAIN 60 FPS GAME LOOP
  // ---------------------------------------------------------------------------
  let lastFrame = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    elapsed += dt;

    // Tick smooth Stardew door fade transition
    if (transition.phase === 'out') {
      transition.alpha = Math.min(1, transition.alpha + dt / 0.16);
      if (transition.alpha >= 1) {
        const cb = transition.onMidpoint;
        transition.onMidpoint = null;
        cb?.();
        transition.phase = 'in';
      }
    } else if (transition.phase === 'in') {
      transition.alpha = Math.max(0, transition.alpha - dt / 0.18);
      if (transition.alpha <= 0) {
        transition.phase = 'idle';
      }
    }

    if (exitDoorCooldown > 0) {
      exitDoorCooldown = Math.max(0, exitDoorCooldown - dt);
    }

    const onTitle = titleScreen.isVisible();
    const modalOpen = isAnyModalOpen();
    const isTransitioning = transition.phase !== 'idle';

    // Global keybinds
    if (!onTitle && !isTransitioning) {
      if (input.consumePressed('Escape')) {
        if (dialogueUI.isOpen() || worldMapUI.isOpen() || journalUI.isOpen()) {
          closeAllModals();
        } else if (photoMode) {
          togglePhotoMode(false);
        }
      }

      if (input.consumePressed('KeyP') && !dialogueUI.isOpen() && !worldMapUI.isOpen() && !journalUI.isOpen()) {
        togglePhotoMode();
      }

      if (input.consumePressed('KeyM') && !dialogueUI.isOpen()) {
        audio.unlock();
        audio.playClick();
        journalUI.close();
        worldMapUI.toggle(gameState, player, wildlife, onlineArena);
      }

      if (input.consumePressed('KeyJ') && !dialogueUI.isOpen()) {
        audio.unlock();
        audio.playClick();
        worldMapUI.close();
        if (journalUI.isOpen()) journalUI.close();
        else journalUI.openJournal(gameState, 'milestones');
      }

      if (input.consumePressed('KeyK') && !dialogueUI.isOpen()) {
        audio.unlock();
        openSkillTree();
      }

      if (!modalOpen) {
        if (input.consumePressed('KeyB')) {
          audio.unlock();
          cyclePlayerMobility();
        }

        const hotbarIdx = input.getHotbarDigitPressed();
        if (hotbarIdx >= 0) {
          audio.unlock();
          if (gameState.selectedSlot === hotbarIdx && gameState.hotbar?.[hotbarIdx]) {
            useHotbarSlot(hotbarIdx);
          } else {
            gameState.selectedSlot = hotbarIdx;
            audio.playClick();
            const picked = gameState.hotbar?.[hotbarIdx];
            if (picked?.itemId === 'scooter_pass') cyclePlayerMobility();
          }
        }

        // [E] / Enter always interacts cleanly!
        if (input.wasInteractPressed()) {
          triggerPrimaryInteract();
        }

        // [Space] triggers Pogo / Glider / Web-Swing stunts when active, else convenient Interact!
        if (input.wasMobilityActionPressed()) {
          audio.unlock();
          const m = player.mobility || 'walk';
          if (activeScene === 'overworld' && (m === 'pogo' || m === 'glider' || m === 'spider')) {
            triggerMobilityStunt();
          } else {
            triggerPrimaryInteract();
          }
        }

        // Mouse wheel zoom (overworld: 2..4)
        const wheel = input.consumeWheelDelta();
        if (wheel !== 0 && activeScene === 'overworld') {
          camera.setZoom(camera.targetZoom - wheel * 0.5);
        }

        // Canvas click: Web-Swing toward clicked rooftop, OR interact if clicking nearby!
        const click = input.consumeClick();
        if (click) {
          audio.unlock();
          const activeCam = getActiveCamera();
          const worldPt = activeCam.screenToWorld(click.screenX, click.screenY, window.innerWidth, window.innerHeight);
          if (activeScene === 'overworld' && player.mobility === 'spider' && Math.hypot(worldPt.x - player.x, worldPt.y - player.y) > 40) {
            triggerMobilityStunt(worldPt);
          } else if (Math.hypot(worldPt.x - player.x, worldPt.y - player.y) <= 64) {
            triggerPrimaryInteract();
          }
        }
      }
    }

    // Clock & Simulation Updates
    gameState.clockPaused = onTitle || modalOpen || isTransitioning;
    const clockRes = advanceClock(gameState, dt);
    const timeOfDayInfo = clockRes.timeInfo || getTimeOfDayInfo(gameState);

    if (!onTitle && clockRes.hourChanged) {
      audio.playTramBell(clockRes.newHour);
      hud.showToast(t('session.tram-bell-chime').replace('{hour}', formatGameClock({ ...timeOfDayInfo, minute: 0 })), '🔔');
    }

    if (!onTitle && !modalOpen && !isTransitioning && clockRes.passedOut && gameState.mode !== 'free') {
      hud.showToast(t('session.2am'), '🌙');
      performSleepTransition(tierName(studioInterior.tier));
    }

    // Update Player (in either Overworld or Studio Interior!)
    const activeMap = activeScene === 'studio' ? studioInterior : worldMap;
    if (!onTitle && !modalOpen && !isTransitioning) {
      player.update(dt, input, activeMap, gameState, audio);

      if (activeScene === 'studio') {
        if (
          exitDoorCooldown <= 0 &&
          player.moving &&
          player.dir === 'down' &&
          player.ty >= 14 &&
          player.tx >= 10 &&
          player.tx <= 12
        ) {
          exitStudio();
        }
      } else {
        detectZoneChange(player.tx, player.ty);

        const nearLandmark = worldMap.getInteractableNear(player.x, player.y, player.dir, 26);
        if (
          nearLandmark &&
          nearLandmark.kind === 'landmark' &&
          (nearLandmark.data?.kind || nearLandmark.data?.interaction?.kind) !== 'booth' &&
          (nearLandmark.data?.category) !== 'dorm'
        ) {
          const isNew = discoverLandmark(gameState, nearLandmark.id);
          if (isNew) {
            const qRes = checkQuestProgress(gameState, 'discover', { id: nearLandmark.id });
            surfaceQuestFeedback(qRes);
            surfaceMilestoneFeedback(evaluateMilestones(gameState, audio));
            hud.showToast(t('session.discovered').replace('{loc}', locName(nearLandmark.data) || '???'), '🗺️');
            saveGameState(gameState);
          }
        }
      }
    }

    // Keep living overworld NPCs, wildlife & Online Multiplayer Arena ticking smoothly!
    npcSystem.update(dt, worldMap, player, gameState, audio);
    wildlife.update(dt, worldMap, player, gameState);
    if (!onTitle && activeScene === 'overworld') {
      onlineArena.update(dt, player, gameState, audio);
    }

    // Sync HUD Banners (NPC Tag + Online Arena Tag/CTF + Mobility)
    const activeNpcTag = activeScene === 'overworld' ? (npcSystem.getActiveTag?.() || null) : null;
    hud.setActiveTag?.(activeNpcTag);
    const arenaSummary = activeScene === 'overworld' ? onlineArena.getHudSummary?.() : null;
    hud.setArenaSummary?.(arenaSummary);
    hud.setMobility?.(player.mobility || 'walk');

    // Ambient Audio
    if (!onTitle) {
      audio.updateAmbient(timeOfDayInfo.phase, activeScene === 'studio' ? 'sunny' : gameState.weather, isPlayerNearCreek());
    }

    // Resolve closest interactable hint for floating [E] indicator
    let nearbyInteractable = null;
    if (!onTitle && !modalOpen && !isTransitioning) {
      nearbyInteractable = resolvePrimaryInteractTarget()?.hint || null;
    }

    // Camera Follow & Scene Rendering
    if (activeScene === 'studio') {
      const targetZoom = computeStudioZoom();
      studioCamera.setZoom(targetZoom);
      studioCamera.follow(player.x, player.y - 6, dt, window.innerWidth, window.innerHeight);

      studioRenderer.render(
        dt,
        {
          gameState,
          player,
          studioInterior,
          nearbyInteractable,
          time: elapsed,
          timeOfDayInfo,
          weather: gameState.weather,
          showHints: !onTitle && !photoMode && !modalOpen && !isTransitioning,
          transitionAlpha: transition.alpha,
        },
        player.getRenderable(),
        studioCamera
      );
    } else {
      if (onTitle) {
        const panX = (88 + Math.sin(elapsed * 0.14) * 8) * TILE_SIZE;
        const panY = (72 + Math.cos(elapsed * 0.11) * 10) * TILE_SIZE;
        camera.follow(panX, panY, dt, window.innerWidth, window.innerHeight);
      } else {
        camera.follow(player.x, player.y - 6, dt, window.innerWidth, window.innerHeight);
      }

      const renderables = [
        player.getRenderable(),
        ...(npcSystem.getRenderables?.() || []),
        ...(wildlife.getRenderables?.() || []),
      ];
      const skyRenderables = wildlife.getSkyRenderables?.() || [];
      const onlineRenderables = !onTitle ? (onlineArena.getRenderables?.() || []) : [];

      renderer.render(
        dt,
        {
          gameState,
          player,
          wildlife,
          nearbyInteractable,
          skyRenderables,
          onlineRenderables,
          time: elapsed,
          timeOfDayInfo,
          weather: gameState.weather,
          showHints: !onTitle && !photoMode && !modalOpen && !isTransitioning,
          transitionAlpha: transition.alpha,
        },
        renderables,
        camera
      );
    }

    // Update Stardew HUD
    if (!onTitle) {
      hud.update(gameState, player, wildlife, worldMap);
    }

    input.endFrame();
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);

  // ---------------------------------------------------------------------------
  // 5. DETERMINISTIC QA & DEBUG HOOK (`window.__DEJVICE_VALLEY__`)
  // ---------------------------------------------------------------------------
  window.__DEJVICE_VALLEY__ = {
    startGame(mode = 'story', studentName = 'Student', major = 'hybrid', startupName = 'Dejvice Labs', opts = {}) {
      startSession(mode, studentName, null, 0, major, startupName, null, { showIntro: Boolean(opts?.showIntro) });
      return true;
    },
    teleport(locationIdOrTx, ty) {
      return teleportTo(locationIdOrTx, ty);
    },
    enterStudio(immediate = true) {
      return enterStudio({ immediate: Boolean(immediate) });
    },
    exitStudio(immediate = true) {
      return exitStudio({ immediate: Boolean(immediate) });
    },
    moveInStudio(tx, ty) {
      if (activeScene !== 'studio') return false;
      const safe = studioInterior.findNearestWalkableTile(Number(tx), Number(ty));
      player.setPosition(safe.x, safe.y, 'up');
      getActiveCamera().snapTo(player.x, player.y - 12);
      return true;
    },
    setHqTier(tier) {
      const clamped = Math.max(1, Math.min(3, Math.floor(Number(tier) || 1)));
      if (!gameState.startup) {
        gameState.startup = createStartupState('hybrid', 'Dejvice Labs');
      }
      gameState.startup.hqTier = clamped;
      if (clamped >= 2) {
        gameState.startup.autoBotUnlocked = true;
        if (gameState.startup.boothTier < 2) gameState.startup.boothTier = 2;
      }
      if (clamped >= 3) {
        gameState.startup.sweepUnlocked = true;
        gameState.startup.boothTier = 3;
      }
      syncStudioTier();
      hud.setSceneMode?.(activeScene, clamped);
      saveGameState(gameState);
      return studioInterior.tier;
    },
    setMobility(mode = 'walk') {
      return setPlayerMobility(mode);
    },
    triggerWebSwing() {
      if (player.mobility !== 'spider') setPlayerMobility('spider');
      return triggerMobilityStunt();
    },
    launchMinigame(type = 'tennis') {
      return launchCampusMinigame(type);
    },
    forceMinigameFinish(won = true) {
      // Deterministic QA seam — drives the REAL completion path (rewards,
      // trophy, quest progression, result banner) without playing the game.
      return campusMinigames.forceFinish ? campusMinigames.forceFinish(Boolean(won)) : false;
    },
    startOnlineTag() {
      return startOnlineTag();
    },
    startOnlineCtf() {
      return startOnlineCtf();
    },
    stopOnlineMatch() {
      onlineArena.stopMatch();
      return true;
    },
    openOnlineLobby() {
      return openOnlineLobby();
    },
    openSkillTree() {
      return openSkillTree();
    },
    openPitchChallenge(pitchId = null) {
      return openPitchChallenge(pitchId);
    },
    triggerBoringClass() {
      return triggerBoringClassModal();
    },
    awardTrophy(trophyId) {
      const res = awardTrophy(gameState, trophyId, audio);
      saveGameState(gameState);
      return res;
    },
    unlockSkill(skillId) {
      if (gameState.startup) gameState.startup.skillPoints = Math.max(gameState.startup.skillPoints || 0, 5);
      const res = unlockSkill(gameState, skillId, audio);
      syncStudioTier();
      saveGameState(gameState);
      return res;
    },
    openLaunchBooth() {
      closeAllModals();
      dialogueUI.openLaunchBoothModal(gameState, boothCallbacks);
      return true;
    },
    openWorkbench(slotIndex = 0) {
      closeAllModals();
      dialogueUI.openWorkbenchModal(Math.max(0, Math.min(8, Number(slotIndex) || 0)), gameState, workbenchCallbacks);
      return true;
    },
    openRefiner(kind = 'printer') {
      closeAllModals();
      dialogueUI.openRefinerModal(kind === 'packaging' ? 'packaging' : 'printer', gameState, refinerCallbacks);
      return true;
    },
    openMilestoneBoard() {
      openMilestoneBoard();
      return true;
    },
    triggerStoryBeat(id = 'intro_dejvice') {
      closeAllModals();
      return showStoryBeatById(id);
    },
    triggerDemoDayFinale() {
      return Boolean(runDemoDayFinale());
    },
    evaluatePitchResult(pitchId, score = 0) {
      // QA/test hook — bypasses the modal guard so the finale-gating matrix
      // (ready/not-ready, first-win/double-win) can be driven deterministically.
      const res = evaluatePitchResult(gameState, pitchId, score, audio);
      saveGameState(gameState);
      return res;
    },
    openTransitModal() {
      // QA/test hook — opens the real transit modal over TRANSIT_DESTINATIONS.
      dialogueUI.openTransitModal(TRANSIT_DESTINATIONS, gameState);
      return true;
    },
    getStartupState() {
      return gameState.startup ? JSON.parse(JSON.stringify(gameState.startup)) : null;
    },
    craftAndSellDemo(blueprintId = 'boba_coaster') {
      if (!gameState.startup) return null;
      const startRes = startWorkbenchProject(gameState, 0, blueprintId, audio);
      const bp = BLUEPRINTS[blueprintId] || BLUEPRINTS.boba_coaster;
      for (let d = 0; d < (bp?.buildDays || 2); d++) {
        if (gameState.startup.workbenches[0]) gameState.startup.workbenches[0].tinkeredToday = false;
        tinkerWorkbenchSlot(gameState, 0, audio);
      }
      const harvestRes = harvestWorkbenchSlot(gameState, 0, audio);
      const invIdx = Math.max(0, gameState.startup.inventory.length - 1);
      startRefining(gameState, 'printer', invIdx, audio);
      collectRefined(gameState, 'printer', audio);
      const latestIdx = Math.max(0, gameState.startup.inventory.length - 1);
      const sellRes = sellAtLaunchBooth(gameState, latestIdx, npcSystem.npcs.slice(0, 3), audio);
      syncStudioTier();
      saveGameState(gameState);
      return { startRes, harvestRes, sellRes, startup: gameState.startup };
    },
    setTime(minutes) {
      if (Number.isFinite(minutes)) {
        gameState.timeMinutes = Number(minutes);
        gameState.lastChimedHour = Math.floor(((minutes % 1440) + 1440) % 1440 / 60);
      }
      return getTimeOfDayInfo(gameState);
    },
    setEnergy(v) {
      gameState.energy = Math.max(0, Math.min(100, Number(v) || 0));
      return gameState.energy;
    },
    setBenchQuality(slotIndex = 0, quality = 1) {
      const st = gameState?.startup;
      if (!st) return null;
      const bench = st.workbenches?.[Math.floor(Number(slotIndex) || 0)];
      if (!bench) return null;
      bench.quality = Math.max(1, Math.min(4, Math.floor(Number(quality) || 1)));
      return bench.quality;
    },
    setWeather(weather) {
      if (WEATHER_TYPES.includes(weather)) {
        gameState.weather = weather;
      }
      return gameState.weather;
    },
    setZoom(z) {
      getActiveCamera().setZoom(z, true);
      return getActiveCamera().zoom;
    },
    interact() {
      return triggerPrimaryInteract();
    },
    setLang(lang) {
      return i18nSetLang(lang);
    },
    toggleScooter() {
      return cyclePlayerMobility();
    },
    togglePhotoMode(on) {
      togglePhotoMode(on);
      return photoMode;
    },
    openNpcDialogue(npcId) {
      if (activeScene === 'studio') exitStudio({ immediate: true });
      const list = npcSystem.getAllNpcs ? npcSystem.getAllNpcs() : (npcSystem.npcs || []);
      const target = (npcId ? list.find((n) => n.id === npcId) : list[0]) || list[0];
      if (!target) return false;
      const safe = worldMap.findNearestWalkableTile(Math.round(target.x / TILE_SIZE), Math.round(target.y / TILE_SIZE) + 1);
      player.setPosition(safe.x, safe.y, 'up');
      camera.snapTo(player.x, player.y);
      closeAllModals();
      dialogueUI.openNpcDialogue(target, gameState);
      return target.id;
    },
    talkNpc(npcId) {
      // Faithful overworld talk path: records talkedNpcs, friendship, quest
      // progression and milestones — then opens the dialogue.
      if (activeScene === 'studio') exitStudio({ immediate: true });
      const list = npcSystem.getAllNpcs ? npcSystem.getAllNpcs() : (npcSystem.npcs || []);
      const target = (npcId ? list.find((n) => n.id === npcId) : list[0]) || list[0];
      if (!target) return false;
      if (!Array.isArray(gameState.talkedNpcs)) gameState.talkedNpcs = [];
      if (!gameState.talkedNpcs.includes(target.id)) {
        gameState.talkedNpcs.push(target.id);
      }
      addFriendship(gameState, target.id, 20);
      let qRes = null;
      try {
        qRes = checkQuestProgress(gameState, 'talk_npc', { npc: target, zone: target.zone });
        surfaceQuestFeedback(qRes);
      } catch { /* non-fatal in QA hook */ }
      saveGameState(gameState);
      const safe = worldMap.findNearestWalkableTile(Math.round(target.x / TILE_SIZE), Math.round(target.y / TILE_SIZE) + 1);
      player.setPosition(safe.x, safe.y, 'up');
      camera.snapTo(player.x, player.y);
      closeAllModals();
      dialogueUI.openNpcDialogue(target, gameState);
      return target.id;
    },
    openShop(shopId = 'menza_studentsky_dum') {
      const shop = SHOP_MENUS[shopId] || SHOP_MENUS.menza_studentsky_dum;
      closeAllModals();
      dialogueUI.openShopModal(shop, gameState);
      return shop.id;
    },
    openMap() {
      closeAllModals();
      worldMapUI.open(gameState, player, wildlife, onlineArena);
      return true;
    },
    openJournal(tab = 'milestones') {
      closeAllModals();
      journalUI.openJournal(gameState, tab);
      return true;
    },
    openDiploma() {
      closeAllModals();
      journalUI.openDiploma(gameState);
      return true;
    },
    closeModals() {
      closeAllModals();
      return true;
    },
    startRefining(stationKind = 'printer', productIdx = null) {
      const res = startRefining(gameState, stationKind, productIdx, audio);
      saveGameState(gameState);
      return res;
    },
    lastResolvedTarget() {
      return lastResolvedTarget;
    },
    getState() {
      return {
        activeScene,
        hqTier: studioInterior.tier,
        mapSize: { width: worldMap.width, height: worldMap.height },
        player: {
          x: Math.round(player.x),
          y: Math.round(player.y),
          tx: player.tx,
          ty: player.ty,
          dir: player.dir,
          mobility: player.mobility || 'walk',
          altitude: Math.round(player.altitude || 0),
          onRoof: Boolean(player.onRoof),
          ridingBike: player.ridingBike,
        },
        zone: activeScene === 'studio' ? 'studio' : worldMap.getZoneAt(player.tx, player.ty)?.id,
        timeInfo: getTimeOfDayInfo(gameState),
        weather: gameState.weather,
        arena: onlineArena.getHudSummary?.() || null,
        gameState: {
          day: gameState.day,
          gpa: gameState.gpa,
          credits: gameState.credits,
          bucks: gameState.bucks,
          energy: Math.round(gameState.energy),
          vibe: Math.round(gameState.vibe),
          discoveredCount: gameState.discoveredLandmarks?.length || 0,
          founderBuff: gameState.founderBuff || null,
          graduated: Boolean(gameState.graduated),
          transitTrips: gameState.transitTrips || 0,
        },
        startup: gameState.startup
          ? {
              major: gameState.startup.major,
              startupName: gameState.startup.startupName,
              hqTier: gameState.startup.hqTier,
              boothTier: gameState.startup.boothTier,
              level: gameState.startup.level || 1,
              xp: gameState.startup.xp || 0,
              skillPoints: gameState.startup.skillPoints || 0,
              skills: [...(gameState.startup.skills || [])],
              trophies: [...(gameState.startup.trophies || [])],
              valuation: gameState.startup.valuation,
              totalRevenue: gameState.startup.totalRevenue,
              unitsSold: gameState.startup.unitsSold,
              inventoryCount: gameState.startup.inventory?.length || 0,
              partners: [...(gameState.startup.partners || [])],
              milestonesCompleted: [...(gameState.startup.milestonesCompleted || [])],
              autoBotUnlocked: Boolean(gameState.startup.autoBotUnlocked),
              sweepUnlocked: Boolean(gameState.startup.sweepUnlocked),
              demoDayReady: Boolean(gameState.startup.demoDayReady),
              demoDayCompleted: Boolean(gameState.startup.demoDayCompleted),
            }
          : null,

        npcCount: npcSystem.getAllNpcs ? npcSystem.getAllNpcs().length : (npcSystem.npcs?.length || 0),
        titleVisible: titleScreen.isVisible(),
        modalOpen: isAnyModalOpen(),
        buildings: worldMap.buildings.map((b) => b.id),
        landmarks: worldMap.landmarks.map((l) => l.id),
      };
    },
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootDejviceValley);
} else {
  bootDejviceValley();
}
