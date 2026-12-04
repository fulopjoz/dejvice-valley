// Dejvická Valley — Tabbed Student Journal ([J]), Milestones Board, Sleep Ledger & Founder Diploma
// Features Stardew Community-Center-style MILESTONES (5) tab, Valuation vs. Shipnul.to waitlist bar,
// Local Shop Partner Badges, Quests, Student & Rival Friends Directory, Landmarks
// Scrapbook, Starry-Night Startup Sleep Ledger, and Downloadable PNG Founder & Graduation Diploma!

import { ZONES } from '../config.js';
import { DEJVICE_ROSTER, DEJVICE_ROSTER_ZONES, npcName as localNpcName, npcMajor as localNpcMajor, npcYear as localNpcYear, npcZoneLabel as localNpcZoneLabel } from '../entities/roster.js';
import { t, L, formatKoruny, formatNumber } from '../i18n.js';
import { locName, locShortName, zoneName } from '../nameAdapters.js';
import {
  renderPortraitToCanvas,
} from '../entities/spriteGen.js';
import { getActiveQuests, getCompletedQuests } from '../gameplay/quests.js';
import { majorName, majorShortName } from '../nameAdapters.js';
import {
  PARTNER_SHOPS,
  PARTNER_SHOP_IDS,
  SKILL_BRANCHES,
  SKILL_TREE,
  SKILL_ORDER,
  TROPHY_CATALOG,
  unlockSkill,
  getMilestoneStatuses,
  MILESTONES,
} from '../gameplay/startup.js';
import { drawItemIconToCanvas, renderHeartsHTML } from './hud.js';
import { formatDayLabel, formatWeekday } from '../i18n.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getDiscoveredSet(gameState) {
  const raw = gameState?.discoveredLandmarks;
  if (raw instanceof Set) return raw;
  if (Array.isArray(raw)) return new Set(raw);
  return new Set();
}

function computeFavoriteHangout(gameState, worldMap) {
  if (gameState?.visitCounts && typeof gameState.visitCounts === 'object') {
    let bestId = null;
    let bestCount = 0;
    for (const [id, count] of Object.entries(gameState.visitCounts)) {
      if (count > bestCount) {
        bestCount = count;
        bestId = id;
      }
    }
    if (bestId && worldMap?.getLocationById) {
      const loc = worldMap.getLocationById(bestId);
      if (loc?.shortName || loc?.name) return locShortName(loc);
    }
  }
  return gameState?.favoriteHangout || t('journal.defaultHangout');
}

function countFriendsMade(gameState) {
  if (!gameState?.friendship) return 0;
  let count = 0;
  for (const pts of Object.values(gameState.friendship)) {
    if (Number(pts) > 0) count++;
  }
  return count;
}

// ============================================================================
// Downloadable Unofficial Berkeley Valley Founder & Graduation Diploma (1200x760)
// Strictly unofficial community artwork — Campanile silhouette & Golden Bear
// emblem, NEVER the official UC Berkeley seal.
// ============================================================================

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawPixelPoppy(ctx, cx, cy, size = 16) {
  ctx.save();
  ctx.translate(cx, cy);
  const petals = [
    [-size * 0.48, -size * 0.2],
    [size * 0.48, -size * 0.2],
    [-size * 0.35, size * 0.45],
    [size * 0.35, size * 0.45],
  ];
  ctx.fillStyle = '#ff991f';
  for (const [px, py] of petals) {
    ctx.beginPath();
    ctx.arc(px, py, size * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd24d';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a2511';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderBerkeleyValleyDiplomaCanvas(gameState = {}, worldMap = null) {
  const W = 1200;
  const H = 760;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const startup = gameState.startup || {};
  const playerName = String(gameState.playerName || 'Student').slice(0, 28);
  const startupName = String(startup.startupName || 'Dejvice Labs').slice(0, 28);
  const majorNameCs = majorName(startup.major);
  const valuation = Math.floor(Number(startup.valuation) || 500);
  const partnersWon = Array.isArray(startup.partners) ? startup.partners.length : 0;
  const totalPartners = PARTNER_SHOP_IDS.length || 6;
  const gpa = Number(gameState.gpa ?? 3.85).toFixed(2);
  const friendsMade = countFriendsMade(gameState);
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // 1. Deep UC Berkeley Blue outer velvet + diagonal California sunbeams
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#002347');
  bgGrad.addColorStop(0.5, '#003262');
  bgGrad.addColorStop(1, '#001a35');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.strokeStyle = 'rgba(253, 181, 21, 0.08)';
  ctx.lineWidth = 2;
  for (let i = -H; i < W + H; i += 40) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + H * 0.45, H);
    ctx.stroke();
  }
  ctx.restore();

  // 2. Carved Stardew Wooden Frame surrounding Sunlit Parchment
  const pad = 30;
  ctx.fillStyle = '#4a2511';
  ctx.fillRect(pad - 6, pad - 6, W - (pad - 6) * 2, H - (pad - 6) * 2);
  ctx.fillStyle = '#a86434';
  ctx.fillRect(pad, pad, W - pad * 2, H - pad * 2);
  ctx.fillStyle = '#e0a458';
  ctx.fillRect(pad + 8, pad + 8, W - (pad + 8) * 2, H - (pad + 8) * 2);

  const pPad = pad + 14;
  const parchGrad = ctx.createLinearGradient(0, pPad, 0, H - pPad);
  parchGrad.addColorStop(0, '#fdf4dd');
  parchGrad.addColorStop(0.5, '#f8e7c4');
  parchGrad.addColorStop(1, '#f0d8a5');
  ctx.fillStyle = parchGrad;
  ctx.fillRect(pPad, pPad, W - pPad * 2, H - pPad * 2);

  // Double Cal Gold & Cal Blue ceremonial rules
  ctx.strokeStyle = '#FDB515';
  ctx.lineWidth = 5;
  ctx.strokeRect(pPad + 12, pPad + 12, W - (pPad + 12) * 2, H - (pPad + 12) * 2);
  ctx.strokeStyle = '#003262';
  ctx.lineWidth = 2;
  ctx.strokeRect(pPad + 22, pPad + 22, W - (pPad + 22) * 2, H - (pPad + 22) * 2);

  // California Golden Poppies in all 4 corners
  drawPixelPoppy(ctx, pPad + 44, pPad + 44, 14);
  drawPixelPoppy(ctx, W - pPad - 44, pPad + 44, 14);
  drawPixelPoppy(ctx, pPad + 44, H - pPad - 44, 14);
  drawPixelPoppy(ctx, W - pPad - 44, H - pPad - 44, 14);

  // 3. Subtle Sather Tower (Campanile) Watermark
  ctx.save();
  ctx.translate(W / 2, H / 2 + 10);
  ctx.fillStyle = 'rgba(0, 50, 98, 0.05)';
  ctx.fillRect(-26, -150, 52, 255);
  ctx.fillRect(-33, -168, 66, 18);
  ctx.beginPath();
  ctx.moveTo(-26, -168);
  ctx.lineTo(0, -234);
  ctx.lineTo(26, -168);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-42, 105, 84, 24);
  ctx.restore();

  // 4. Header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7c431d';
  ctx.font = '700 14px "Silkscreen", "Courier New", monospace';
  ctx.fillText(t('journal.diploma.header.edition'), W / 2, 106);

  ctx.fillStyle = '#003262';
  ctx.font = '800 44px Georgia, "Times New Roman", serif';
  ctx.fillText(t('journal.diploma.header.title'), W / 2, 156);

  ctx.strokeStyle = '#FDB515';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 280, 174);
  ctx.lineTo(W / 2 + 280, 174);
  ctx.stroke();

  ctx.fillStyle = '#3b1e0e';
  ctx.font = 'italic 20px Georgia, "Times New Roman", serif';
  ctx.fillText(t('journal.diploma.header.sub'), W / 2, 206);

  // 5. Recipient & Startup Line
  ctx.fillStyle = '#6e4528';
  ctx.font = '600 14px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText(t('journal.diploma.recipient'), W / 2, 244);

  ctx.fillStyle = '#003262';
  ctx.font = '700 48px Georgia, "Times New Roman", serif';
  ctx.fillText(playerName, W / 2, 298);

  ctx.strokeStyle = 'rgba(74, 37, 17, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 260, 314);
  ctx.lineTo(W / 2 + 260, 314);
  ctx.stroke();

  ctx.fillStyle = '#7c431d';
  ctx.font = '700 19px Georgia, "Times New Roman", serif';
  ctx.fillText(t('journal.diploma.founder').replace('{startupName}', startupName).replace('{major}', majorNameCs), W / 2, 344);

  ctx.fillStyle = '#3b1e0e';
  ctx.font = '400 17px Georgia, "Times New Roman", serif';
  ctx.fillText(t('journal.diploma.legacy'), W / 2, 372);

  // 6. Six Rich Founder & Academic Stats Cards (2 rows of 3 — spacious & legible!)
  const cards = [
    { label: t('journal.diploma.card.major'), value: majorNameCs },
    { label: t('journal.diploma.card.valuation'), value: `$${valuation.toLocaleString()}` },
    { label: t('journal.diploma.card.partners'), value: t('journal.diploma.card.partners.val').replace('{n}', partnersWon).replace('{total}', totalPartners) },
    { label: t('journal.diploma.card.gpa'), value: `${gpa} / 4.00` },
    { label: t('journal.diploma.card.friends'), value: t('journal.diploma.card.friends.val').replace('{n}', friendsMade) },
  ];

  const cardW = 304;
  const cardH = 74;
  const gapX = 18;
  const gapY = 12;
  const rowW = 3 * cardW + 2 * gapX;
  const startX = (W - rowW) / 2;
  const startY = 396;

  cards.forEach((c, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = startX + col * (cardW + gapX);
    const y = startY + row * (cardH + gapY);

    ctx.fillStyle = '#fff9eb';
    ctx.strokeStyle = '#8d4d23';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, cardW, cardH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = row === 0 ? '#003262' : '#FDB515';
    roundRect(ctx, x + 2, y + 2, cardW - 4, 6, 3);
    ctx.fill();

    ctx.fillStyle = '#6e4528';
    ctx.font = '700 11px "Trebuchet MS", system-ui, sans-serif';
    ctx.fillText(c.label, x + cardW / 2, y + 29);

    ctx.fillStyle = '#003262';
    ctx.font = '700 19px "Trebuchet MS", system-ui, sans-serif';
    const val = String(c.value).length > 22 ? `${String(c.value).slice(0, 21)}…` : String(c.value);
    ctx.fillText(val, x + cardW / 2, y + 56);
  });

  // 7. Unofficial Golden Bear Medallion & Signatures
  const emblemX = W / 2;
  const emblemY = 612;
  ctx.fillStyle = '#FDB515';
  ctx.strokeStyle = '#003262';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(emblemX - 23, emblemY - 24, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(emblemX + 23, emblemY - 24, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(emblemX, emblemY, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#FDB515';
  ctx.fill();
  ctx.strokeStyle = '#003262';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.fillStyle = '#003262';
  ctx.font = '700 25px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText('🐻', emblemX, emblemY + 9);

  // Left signature
  ctx.strokeStyle = '#4a2511';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(136, 622);
  ctx.lineTo(394, 622);
  ctx.stroke();
  ctx.fillStyle = '#003262';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillStyle = '#6e4528';
  ctx.font = '700 11px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText(t('journal.diploma.host'), 265, 641);

  // Right date & location
  ctx.beginPath();
  ctx.moveTo(W - 394, 622);
  ctx.lineTo(W - 136, 622);
  ctx.stroke();
  ctx.fillStyle = '#003262';
  ctx.font = '600 18px Georgia, serif';
  ctx.fillText(dateStr, W - 265, 610);
  ctx.fillStyle = '#6e4528';
  ctx.font = '700 11px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText(t('journal.diploma.date'), W - 265, 641);

  // 8. Footer
  ctx.fillStyle = '#7c431d';
  ctx.font = '600 12.5px "Trebuchet MS", system-ui, sans-serif';
  ctx.fillText(
    t('journal.diploma.footer').replace('{hangout}', computeFavoriteHangout(gameState, worldMap)),
    W / 2,
    684
  );

  return canvas;
}

// ============================================================================
// Main Journal, Milestone Board, Sleep Summary & Diploma UI Factory
// ============================================================================

export function createJournalAndDiplomaUI(container, worldMap, callbacks = {}) {
  const mount = container || document.body;

  const root = document.createElement('div');
  root.className = 'sv-journal-root hidden';
  mount.appendChild(root);

  let openState = false;
  let activeView = null; // 'journal' | 'sleep' | 'diploma'
  let activeTab = 'milestones';
  let currentGameState = null;

  function close(silent = false) {
    if (!openState) return;
    openState = false;
    activeView = null;
    root.innerHTML = '';
    root.classList.add('hidden');
    if (!silent) callbacks.onClose?.();
  }

  function isOpen() {
    return openState;
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', (e) => {
      if (!openState) return;
      if (e.key === 'Escape' && activeView !== 'sleep') {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    });
  }

  // --------------------------------------------------------------------------
  // 1. Tabbed Parchment Student Journal ([J]) — First Tab: MILESTONES (5)
  // --------------------------------------------------------------------------
  function openJournal(gameState, tab = 'milestones') {
    currentGameState = gameState || {};
    activeTab = tab || 'milestones';
    openState = true;
    activeView = 'journal';

    root.innerHTML = '';
    root.classList.remove('hidden');

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) close();
    });

    const modal = document.createElement('div');
    modal.className = 'sv-panel sv-journal-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', t('journal.aria.label'));

    const header = document.createElement('div');
    header.className = 'sv-modal-header';

    const startup = currentGameState.startup || {};
    const gpa = Number(currentGameState.gpa ?? 3.2).toFixed(2);
    const credits = Math.floor(Number(currentGameState.credits) || 0);
    const goal = Number(currentGameState.graduationCredits) || 120;

    const titleWrap = document.createElement('div');
    titleWrap.innerHTML = `
      <h2 class="sv-modal-title">${escapeHtml(t('journal.header.title').replace('{name}', startup.startupName || 'Dejvice Labs'))}</h2>
      <div class="sv-modal-sub">${escapeHtml(t('journal.header.subtitle')
        .replace('{playerName}', currentGameState.playerName || 'Student')
        .replace('{major}', majorShortName(startup.major))
        .replace('{gpa}', gpa)
        .replace('{credits}', credits)
        .replace('{goal}', goal)
        .replace('{day}', currentGameState.day || 1))}</div>
    `;

    const rightControls = document.createElement('div');
    rightControls.style.display = 'flex';
    rightControls.style.alignItems = 'center';
    rightControls.style.gap = '8px';

    if (credits >= goal || currentGameState.graduated || currentGameState.graduationReady || startup.demoDayCompleted) {
      const dipBtn = document.createElement('button');
      dipBtn.type = 'button';
      dipBtn.className = 'sv-btn sv-btn-gold sv-btn-sm';
      dipBtn.textContent = t('journal.diploma.btn');
      dipBtn.addEventListener('click', () => openDiploma(currentGameState));
      rightControls.appendChild(dipBtn);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sv-close-btn';
    closeBtn.setAttribute('aria-label', t('journal.close'));
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => close());
    rightControls.appendChild(closeBtn);

    header.appendChild(titleWrap);
    header.appendChild(rightControls);

    // Tabs Bar — MILESTONES (5) prominently first!
    const tabsBar = document.createElement('div');
    tabsBar.className = 'sv-tabs';

    const visibleMilestones = getMilestoneStatuses(currentGameState);
    const doneMilestones = visibleMilestones.filter((ms) => ms.completed).length;
    const spAvail = Number(startup.skillPoints) || 0;
    const tabDefs = [
      { id: 'milestones', label: t('journal.tab.milestones').replace('{done}', doneMilestones).replace('{total}', visibleMilestones.length) },
      { id: 'skills', label: t('journal.tab.skills').replace('{sp}', spAvail > 0 ? ` (${spAvail} SP)` : '') },
      { id: 'quests', label: t('journal.tab.quests') },
      { id: 'friends', label: t('journal.tab.friends').replace('{n}', DEJVICE_ROSTER.length) },
      { id: 'landmarks', label: t('journal.tab.landmarks') },
    ];

    const tabButtons = {};
    const bodyEl = document.createElement('div');
    bodyEl.className = 'sv-inset-box sv-journal-body sv-scroll';

    function switchTab(nextTab) {
      activeTab = nextTab;
      for (const [tid, btn] of Object.entries(tabButtons)) {
        btn.classList.toggle('active', tid === activeTab);
      }
      bodyEl.innerHTML = '';
      if (activeTab === 'milestones') renderMilestonesTab(bodyEl);
      else if (activeTab === 'skills') renderSkillsTab(bodyEl);
      else if (activeTab === 'quests') renderQuestsTab(bodyEl);
      else if (activeTab === 'friends') renderFriendsTab(bodyEl);
      else renderLandmarksTab(bodyEl);
    }

    for (const td of tabDefs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sv-tab-btn${td.id === activeTab ? ' active' : ''}`;
      btn.textContent = td.label;
      btn.addEventListener('click', () => switchTab(td.id));
      tabButtons[td.id] = btn;
      tabsBar.appendChild(btn);
    }

    modal.appendChild(header);
    modal.appendChild(tabsBar);
    modal.appendChild(bodyEl);
    backdrop.appendChild(modal);
    root.appendChild(backdrop);

    switchTab(activeTab);
  }

  function openMilestoneBoard(gameState) {
    openJournal(gameState, 'milestones');
  }

  function openSkillTree(gameState) {
    openJournal(gameState, 'skills');
  }

  function renderSkillsTab(containerEl) {
    const startup = currentGameState?.startup || {};
    const level = Number(startup.level) || 1;
    const xp = Number(startup.xp) || 0;
    const xpToNext = Math.max(1, Number(startup.xpToNext) || 100);
    const xpPct = Math.min(100, Math.round((xp / xpToNext) * 100));
    const sp = Number(startup.skillPoints) || 0;
    const bucks = Math.floor(Number(currentGameState?.bucks) || 0);
    const unlocked = new Set(Array.isArray(startup.skills) ? startup.skills : []);
    const isFree = currentGameState?.mode === 'free';

    // 1. Founder Level, XP Bar & Launch Pitch CTA
    const xpBanner = document.createElement('div');
    xpBanner.className = 'sv-panel sv-xp-banner';
    const topRow = document.createElement('div');
    topRow.style.display = 'flex';
    topRow.style.justifyContent = 'space-between';
    topRow.style.alignItems = 'center';
    topRow.style.flexWrap = 'wrap';
    topRow.style.gap = '8px';
    topRow.innerHTML = `
      <div>
        <div style="font-family:var(--font-pixel);font-size:12px;color:var(--cal-blue);">${escapeHtml(t('journal.xp.banner.top').replace('{level}', level).replace('{sp}', sp))}</div>
        <div style="font-size:12px;color:var(--sv-ink-muted);">${escapeHtml(t('journal.xp.banner.sub'))}</div>
      </div>
    `;

    const pitchBtn = document.createElement('button');
    pitchBtn.type = 'button';
    pitchBtn.className = 'sv-btn sv-btn-gold sv-btn-sm';
    pitchBtn.textContent = t('journal.xp.banner.pitch');
    pitchBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      close(true);
      callbacks.onOpenPitch?.();
    });
    topRow.appendChild(pitchBtn);

    const barWrap = document.createElement('div');
    barWrap.innerHTML = `
      <div class="sv-progress-bar"><div class="sv-progress-fill" style="width:${xpPct}%"></div></div>
      <div style="display:flex;justify-content:space-between;font-family:var(--font-pixel);font-size:8.5px;color:var(--sv-ink-muted);margin-top:3px;">
        <span>${escapeHtml(t('journal.xp.line').replace('{xp}', xp).replace('{xpToNext}', xpToNext))}</span>
        <span>${escapeHtml(t('journal.xp.funds').replace('{bucks}', bucks).replace('{unlocked}', unlocked.size).replace('{total}', SKILL_ORDER.length))}</span>
      </div>
    `;
    xpBanner.appendChild(topRow);
    xpBanner.appendChild(barWrap);
    containerEl.appendChild(xpBanner);

    // Feedback line
    const feedback = document.createElement('div');
    feedback.className = 'sv-booth-review hidden';
    containerEl.appendChild(feedback);

    // 2. Three Skill Branches × Three Tiered Skills
    const branchesGrid = document.createElement('div');
    branchesGrid.className = 'sv-skill-branches';

    for (const branch of SKILL_BRANCHES) {
      const col = document.createElement('div');
      col.className = 'sv-panel sv-skill-branch';
      col.innerHTML = `<div class="sv-branch-title">${branch.icon} ${escapeHtml(branch.name)}</div>`;

      const branchSkills = SKILL_ORDER.map((id) => SKILL_TREE[id]).filter(
        (s) => s && s.branch === branch.id
      );

      for (const sk of branchSkills) {
        const isUnlocked = unlocked.has(sk.id);
        const prereqMet = !sk.requires || unlocked.has(sk.requires);
        const canAffordSp = sp >= (sk.spCost || 1);
        const canAffordBucks = isFree || bucks >= (sk.bucksCost || 0);
        const canBuy = !isUnlocked && prereqMet && canAffordSp && canAffordBucks;

        const node = document.createElement('div');
        node.className = `sv-skill-node ${isUnlocked ? 'unlocked' : prereqMet ? '' : 'locked'}`;
        node.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
            <span class="sv-skill-name">${sk.icon} ${escapeHtml(sk.name)}</span>
            <span class="sv-buff-tag ${isUnlocked ? 'energy' : 'vibe'}">${
              isUnlocked ? '✓' : `T${sk.tier}`
            }</span>
          </div>
          <div class="sv-skill-desc">${escapeHtml(sk.summary)}</div>
        `;

        if (!isUnlocked) {
          const costBits = [`${sk.spCost || 1} SP`];
          if (sk.bucksCost > 0) costBits.push(`$${sk.bucksCost}`);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'sv-btn sv-btn-gold sv-btn-sm';
          btn.style.width = '100%';
          btn.disabled = !canBuy;
          btn.textContent = !prereqMet
            ? t('journal.skills.requires').replace('{name}', SKILL_TREE[sk.requires]?.name || sk.requires)
            : t('journal.skills.unlock').replace('{bits}', costBits.join(' + '));
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const res =
              typeof callbacks.onUnlockSkill === 'function'
                ? callbacks.onUnlockSkill(sk.id)
                : unlockSkill(currentGameState, sk.id);
            if (res && !res.ok) {
              feedback.classList.remove('hidden');
              feedback.style.color = '#9e2424';
              feedback.textContent = res.reason || t('journal.skills.feedback');
            } else {
              containerEl.innerHTML = '';
              renderSkillsTab(containerEl);
            }
          });
          node.appendChild(btn);
        }

        col.appendChild(node);
      }

      branchesGrid.appendChild(col);
    }

    containerEl.appendChild(branchesGrid);

    // 3. Studio HQ Trophies Showcase Strip
    const earnedTrophies = new Set(Array.isArray(startup.trophies) ? startup.trophies : []);
    const trophyHeader = document.createElement('div');
    trophyHeader.className = 'sv-field-label';
    trophyHeader.style.marginTop = '6px';
    trophyHeader.textContent = t('journal.trophy.header').replace('{n}', earnedTrophies.size).replace('{total}', Object.keys(TROPHY_CATALOG).length);
    containerEl.appendChild(trophyHeader);

    const trophyStrip = document.createElement('div');
    trophyStrip.className = 'sv-partners-strip';
    for (const tr of Object.values(TROPHY_CATALOG)) {
      const won = earnedTrophies.has(tr.id);
      const pill = document.createElement('div');
      pill.className = `sv-partner-pill${won ? ' won' : ''}`;
      pill.title = t(tr.description);
      pill.innerHTML = `
        <div style="font-size:18px;margin-bottom:2px;">${won ? tr.icon : '🔒'}</div>
        <div style="font-family:var(--font-pixel);font-size:8px;color:${won ? 'var(--cal-blue)' : 'var(--sv-ink-muted)'};">${escapeHtml(t(tr.name))}</div>
      `;
      trophyStrip.appendChild(pill);
    }
    containerEl.appendChild(trophyStrip);
  }

  function renderMilestonesTab(containerEl) {
    const startup = currentGameState?.startup || {};
    const valuation = Math.floor(Number(startup.valuation) || 500);
    const rivalHype = Math.floor(Number(startup.rivalWaitlist) || 5000);
    const maxScale = Math.max(valuation, rivalHype, 5500);
    const playerPct = Math.max(6, Math.min(100, Math.round((valuation / maxScale) * 100)));
    const rivalPct = Math.max(6, Math.min(100, Math.round((rivalHype / maxScale) * 100)));
    const winning = valuation >= rivalHype;

    // 1. Startup Valuation vs. Vojtěch Král's Shipnul.to waitlist (bible §1.5)
    const rivalryBox = document.createElement('div');
    rivalryBox.className = 'sv-panel sv-rivalry-box';
    rivalryBox.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <span class="sv-field-label">${escapeHtml(t('journal.milestones.rivalry.header'))}</span>
        <span class="sv-buff-tag ${winning ? 'energy' : 'vibe'}">${
          winning
            ? escapeHtml(t('journal.milestones.rivalry.tag'))
            : escapeHtml(t('journal.milestones.rivalry.status').replace('{hq}', startup.hqTier || 1).replace('{booth}', startup.boothTier || 1))
        }</span>
      </div>
      <div class="sv-rivalry-row">
        <span style="color:var(--cal-blue);">${escapeHtml(startup.startupName || 'Your Startup')}</span>
        <div class="sv-rivalry-track"><div class="sv-rivalry-fill player" style="width:${playerPct}%"></div></div>
        <strong style="font-family:var(--font-pixel);font-size:10px;color:var(--cal-blue);text-align:right;">${escapeHtml(formatKoruny(valuation))}</strong>
      </div>
      <div class="sv-rivalry-row">
        <span style="color:#643685;">${escapeHtml(t('journal.milestones.rivalry.rival'))}</span>
        <div class="sv-rivalry-track"><div class="sv-rivalry-fill rival" style="width:${rivalPct}%"></div></div>
        <strong style="font-family:var(--font-pixel);font-size:10px;color:#643685;text-align:right;">${escapeHtml(formatNumber(rivalHype))}</strong>
      </div>
    `;
    containerEl.appendChild(rivalryBox);

    // 2. Local Shop Partners Strip — v1: hidden until T5 assigns the contract food buildings
    //    (Berkeley-era PARTNER_SHOPS stay in startup.js as mechanics; display only is gated here,
    //    same pattern as V1_VISIBLE_MILESTONES. T5 lands the 8 Dejvice food partners.)
    const V1_SHOW_PARTNERS_STRIP = false;
    if (V1_SHOW_PARTNERS_STRIP) {
      const partnerIds = Array.isArray(startup.partners) ? startup.partners : [];
      const partnerHeader = document.createElement('div');
      partnerHeader.style.display = 'flex';
      partnerHeader.style.justifyContent = 'space-between';
      partnerHeader.style.alignItems = 'center';
      partnerHeader.innerHTML = `
        <span class="sv-field-label">${escapeHtml(t('journal.partners.header').replace('{n}', partnerIds.length).replace('{total}', PARTNER_SHOP_IDS.length))}</span>
        <span style="font-size:11.5px;color:var(--sv-ink-muted);">${escapeHtml(t('journal.partners.subtitle'))}</span>
      `;
      containerEl.appendChild(partnerHeader);

      const partnersStrip = document.createElement('div');
      partnersStrip.className = 'sv-partners-strip';
      for (const sid of PARTNER_SHOP_IDS) {
        const shop = PARTNER_SHOPS[sid];
        if (!shop) continue;
      const won = partnerIds.includes(sid);
      const pill = document.createElement('div');
      pill.className = `sv-partner-pill${won ? ' won' : ''}`;
      pill.title = won ? `${shop.name}: ${shop.perk}` : `Visit & shop at ${shop.name} (${shop.neighborhood}) to partner!`;

      const iconWrap = document.createElement('div');
      iconWrap.style.display = 'flex';
      iconWrap.style.justifyContent = 'center';
      iconWrap.style.marginBottom = '3px';
      const ic = document.createElement('canvas');
      ic.className = 'sv-pixel';
      ic.width = 24;
      ic.height = 24;
      ic.style.width = '24px';
      ic.style.height = '24px';
      drawItemIconToCanvas(ic, shop.icon);
      iconWrap.appendChild(ic);

      const textEl = document.createElement('div');
      textEl.innerHTML = `
        <div style="font-family:var(--font-pixel);font-size:8.5px;color:${won ? 'var(--cal-blue)' : 'var(--sv-ink-muted)'};">${escapeHtml(shop.name)}</div>
        <div style="font-size:10px;font-weight:700;color:${won ? '#24662c' : 'var(--sv-ink-muted)'};">${won ? `✓ +$${shop.dailyRevenue}/day` : `+$${shop.dailyRevenue}/day`}</div>
      `;

      pill.appendChild(iconWrap);
      pill.appendChild(textEl);
      partnersStrip.appendChild(pill);
      }
      containerEl.appendChild(partnersStrip);
    }

    // 3. Five Storyline Milestones (Community Center Bundle Aesthetic)
    const msTitle = document.createElement('div');
    msTitle.className = 'sv-field-label';
    msTitle.style.marginTop = '4px';
    msTitle.textContent = t('journal.milestones.header');
    containerEl.appendChild(msTitle);

    const statuses = getMilestoneStatuses(currentGameState);
    for (const ms of statuses) {
      const card = document.createElement('div');
      card.className = `sv-panel sv-milestone-card${ms.completed ? ' completed' : ''}`;

      const leftGroup = document.createElement('div');
      leftGroup.style.display = 'flex';
      leftGroup.style.gap = '10px';
      leftGroup.style.alignItems = 'flex-start';

      const seal = document.createElement('div');
      seal.className = 'sv-milestone-seal';
      seal.textContent = ms.completed ? '★' : String(ms.index);

      const reqHtml = (ms.requirements || [])
        .map(
          (r) =>
            `<div style="font-size:12px;margin-top:3px;color:${r.done ? '#24662c' : 'var(--sv-ink)'};">${
              r.done ? '✓' : '○'
            } ${escapeHtml(r.label)}</div>`
        )
        .join('');

      const info = document.createElement('div');
      info.innerHTML = `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="sv-buff-tag gpa">${escapeHtml(ms.act)}</span>
          <strong style="font-family:var(--font-pixel);font-size:11px;color:var(--cal-blue);">${escapeHtml(ms.title)}</strong>
        </div>
        <div style="font-size:12px;color:var(--sv-ink-muted);margin-top:2px;">${escapeHtml(ms.subtitle)}</div>
        <div style="margin-top:4px;">${reqHtml}</div>
        <div style="margin-top:5px;font-size:11.5px;font-weight:700;color:#7c431d;">${escapeHtml(t('journal.milestones.reward'))} ${escapeHtml(ms.rewardSummary)}</div>
      `;

      leftGroup.appendChild(seal);
      leftGroup.appendChild(info);

      const rightBadge = document.createElement('div');
      rightBadge.style.display = 'flex';
      rightBadge.style.flexDirection = 'column';
      rightBadge.style.alignItems = 'flex-end';
      rightBadge.style.gap = '6px';
      rightBadge.innerHTML = `<span class="sv-buff-tag ${ms.completed ? 'energy' : 'vibe'}">${
        ms.completed ? escapeHtml(t('journal.milestones.complete')) : `${ms.progress}/${ms.total}`
      }</span>`;

      if (ms.id === 'm5_demo_day' && (ms.completed || startup.demoDayReady || startup.demoDayUnlocked)) {
        const finaleBtn = document.createElement('button');
        finaleBtn.type = 'button';
        finaleBtn.className = 'sv-btn sv-btn-gold sv-btn-sm';
        finaleBtn.textContent = startup.demoDayCompleted ? '🎓 View Diploma' : '🎭 Demo Day!';
        finaleBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (startup.demoDayCompleted) {
            openDiploma(currentGameState);
          } else if (typeof callbacks.onTriggerDemoDay === 'function') {
            close(true);
            callbacks.onTriggerDemoDay();
          } else {
            openDiploma(currentGameState);
          }
        });
        rightBadge.appendChild(finaleBtn);
      }

      card.appendChild(leftGroup);
      card.appendChild(rightBadge);
      containerEl.appendChild(card);
    }

    // V1 visibility: m2-m5 stay hidden until T5 re-targets them.
    if (statuses.length < MILESTONES.length) {
      const more = document.createElement('div');
      more.className = 'sv-field-label';
      more.style.marginTop = '8px';
      more.style.fontSize = '11.5px';
      more.style.fontWeight = '400';
      more.style.color = 'var(--sv-ink-muted)';
      more.style.textAlign = 'center';
      more.textContent = t('journal.milestones.more');
      containerEl.appendChild(more);
    }
  }

  function renderQuestsTab(containerEl) {
    const active = getActiveQuests(currentGameState);
    const completed = getCompletedQuests(currentGameState);

    const activeTitle = document.createElement('div');
    activeTitle.className = 'sv-field-label';
    activeTitle.textContent = t('journal.quests.active').replace('{n}', active.length);
    containerEl.appendChild(activeTitle);

    if (active.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'sv-panel sv-quest-card';
      empty.innerHTML = `<div><strong>${escapeHtml(t('journal.quests.empty-title'))}</strong><div class="sv-modal-sub">${escapeHtml(t('journal.quests.empty-sub'))}</div></div>`;
      containerEl.appendChild(empty);
    }

    for (const q of active) {
      const isPinned = currentGameState.pinnedQuestId === q.id;
      const card = document.createElement('div');
      card.className = 'sv-panel sv-quest-card';

      const stepsHtml = (q.steps || [])
        .map(
          (s) =>
            `<div style="font-size:12px;margin-top:3px;color:${s.done ? '#2d7a36' : 'var(--sv-ink)'};">${
              s.done ? '✓' : '○'
            } ${escapeHtml(s.label)}</div>`
        )
        .join('');

      const rewards = [];
      if (q.rewards?.credits) rewards.push(`<span class="sv-buff-tag gpa">+${q.rewards.credits} Credits</span>`);
      if (q.rewards?.bucks) rewards.push(`<span class="sv-buff-tag vibe">+$${q.rewards.bucks} Bucks</span>`);
      if (q.rewards?.gpa) rewards.push(`<span class="sv-buff-tag energy">+${q.rewards.gpa.toFixed(2)} GPA</span>`);

      const left = document.createElement('div');
      left.innerHTML = `
        <div style="font-family:var(--font-pixel);font-size:11.5px;color:var(--cal-blue);">${escapeHtml(q.title)}</div>
        <div style="font-size:12.5px;color:var(--sv-ink-muted);margin-top:2px;">${escapeHtml(q.description)}</div>
        <div style="margin-top:5px;">${stepsHtml}</div>
        <div class="sv-quest-rewards">${rewards.join('')}</div>
      `;

      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = `sv-btn sv-btn-sm ${isPinned ? 'sv-btn-gold' : 'sv-btn-wood'}`;
      pinBtn.textContent = isPinned ? `★ ${t('journal.quests.pinned')}` : t('journal.quests.pin');
      pinBtn.addEventListener('click', () => {
        currentGameState.pinnedQuestId = q.id;
        containerEl.innerHTML = '';
        renderQuestsTab(containerEl);
      });

      card.appendChild(left);
      card.appendChild(pinBtn);
      containerEl.appendChild(card);
    }

    if (completed.length > 0) {
      const doneTitle = document.createElement('div');
      doneTitle.className = 'sv-field-label';
      doneTitle.style.marginTop = '8px';
      doneTitle.textContent = t('journal.quests.completed').replace('{n}', completed.length);
      containerEl.appendChild(doneTitle);

      for (const q of completed) {
        const card = document.createElement('div');
        card.className = 'sv-inset-box sv-quest-card completed';
        card.innerHTML = `
          <div>
            <div style="font-family:var(--font-pixel);font-size:11px;color:#24662c;">✓ ${escapeHtml(q.title)}</div>
            <div style="font-size:12px;color:var(--sv-ink-muted);margin-top:2px;">${escapeHtml(q.shortHint)}</div>
          </div>
          <span class="sv-buff-tag energy">${escapeHtml(t('journal.milestones.complete'))}</span>
        `;
        containerEl.appendChild(card);
      }
    }
  }

  function renderFriendsTab(containerEl) {
    const friendsMade = countFriendsMade(currentGameState);
    const controls = document.createElement('div');
    controls.className = 'sv-friends-controls';

    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'sv-friends-search';
    searchInput.placeholder = L('Hledat studenty podle jména nebo oboru...', 'Search students by name or major...');

    const zoneSelect = document.createElement('select');
    zoneSelect.className = 'sv-friends-search';
    zoneSelect.style.flex = '0 0 auto';
    zoneSelect.innerHTML = `<option value="all">${L('Všechny zóny', 'All Zones')} (${DEJVICE_ROSTER.length})</option>`;
    for (const zKey of Object.keys(DEJVICE_ROSTER_ZONES || {})) {
      zoneSelect.innerHTML += `<option value="${escapeHtml(zKey)}">${escapeHtml(t('npc.zone.' + zKey))}</option>`;
    }

    const summaryPill = document.createElement('span');
    summaryPill.className = 'sv-buff-tag vibe';
    summaryPill.textContent = t('journal.friends.summary').replace('{n}', friendsMade).replace('{total}', DEJVICE_ROSTER.length);

    controls.appendChild(searchInput);
    controls.appendChild(zoneSelect);
    controls.appendChild(summaryPill);
    containerEl.appendChild(controls);

    const grid = document.createElement('div');
    grid.className = 'sv-friends-grid';
    containerEl.appendChild(grid);

    function drawList() {
      const q = searchInput.value.trim().toLowerCase();
      const zoneFilter = zoneSelect.value;
      grid.innerHTML = '';

      const filtered = DEJVICE_ROSTER.filter((npc) => {
        if (zoneFilter !== 'all' && npc.zone !== zoneFilter) return false;
        if (!q) return true;
        const hay = `${localNpcName(npc)} ${localNpcMajor(npc)} ${localNpcYear(npc)} ${localNpcZoneLabel(npc)}`.toLowerCase();
        return hay.includes(q);
      }).sort((a, b) => {
        const pa = Number(currentGameState?.friendship?.[a.id]) || 0;
        const pb = Number(currentGameState?.friendship?.[b.id]) || 0;
        return pb - pa;
      });

      for (const npc of filtered) {
        const pts = Number(currentGameState?.friendship?.[npc.id]) || 0;
        const card = document.createElement('div');
        card.className = 'sv-panel sv-friend-card';

        const pCanvas = document.createElement('canvas');
        pCanvas.className = 'sv-friend-portrait sv-pixel';
        pCanvas.width = 48;
        pCanvas.height = 48;
        try {
          renderPortraitToCanvas(pCanvas, npc.appearance || {}, pts >= 100 ? 'happy' : 'neutral');
        } catch {
          // ignore
        }

        const info = document.createElement('div');
        info.style.minWidth = '0';
        const zoneName = localNpcZoneLabel(npc);
        const mentorTag = npc.isMentor ? ' ⭐' : '';
        info.innerHTML = `
          <div class="sv-friend-name">${escapeHtml(localNpcName(npc))}${mentorTag}</div>
          <div class="sv-friend-info">${escapeHtml(localNpcYear(npc))} · ${escapeHtml(localNpcMajor(npc))}</div>
          <div style="font-size:10.5px;color:var(--cal-blue);margin-bottom:4px;">📍 ${escapeHtml(zoneName)}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
            ${renderHeartsHTML(pts)}
          </div>
        `;

        if (typeof callbacks.onLocateNpc === 'function') {
          const visitBtn = document.createElement('button');
          visitBtn.type = 'button';
          visitBtn.className = 'sv-btn sv-btn-gold sv-btn-sm';
          visitBtn.style.padding = '3px 7px';
          visitBtn.style.fontSize = '8.5px';
          visitBtn.textContent = t('journal.friends.visit');
          visitBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            callbacks.onLocateNpc(npc);
          });
          info.lastElementChild.appendChild(visitBtn);
        }

        card.appendChild(pCanvas);
        card.appendChild(info);
        grid.appendChild(card);
      }
    }

    searchInput.addEventListener('input', drawList);
    searchInput.addEventListener('keydown', (e) => e.stopPropagation());
    zoneSelect.addEventListener('change', drawList);
    drawList();
  }

  function renderLandmarksTab(containerEl) {
    const discovered = getDiscoveredSet(currentGameState);
    const locations = [
      ...(worldMap?.buildings || []),
      ...(worldMap?.landmarks || []),
    ];

    const visitedCount = locations.filter((l) => discovered.has(l.id)).length;
    const summary = document.createElement('div');
    summary.style.display = 'flex';
    summary.style.justifyContent = 'space-between';
    summary.style.alignItems = 'center';
    summary.style.marginBottom = '4px';
    summary.innerHTML = `
      <span class="sv-field-label">${escapeHtml(t('journal.landmarks.summary'))}</span>
      <span class="sv-buff-tag gpa">${escapeHtml(t('journal.landmarks.stamps').replace('{visited}', visitedCount).replace('{total}', locations.length))}</span>
    `;
    containerEl.appendChild(summary);

    const grid = document.createElement('div');
    grid.className = 'sv-landmarks-grid';

    for (const loc of locations) {
      const isFound = discovered.has(loc.id);
      const zoneTxt = zoneName(ZONES[loc.zone]) || loc.zone || '';
      const card = document.createElement('div');
      card.className = `sv-panel sv-stamp-card ${isFound ? 'discovered' : 'undiscovered'}`;
      card.innerHTML = `
        <div class="sv-stamp-icon">${isFound ? '★' : '?'}</div>
        <div style="min-width:0;">
          <div style="font-family:var(--font-pixel);font-size:9.5px;color:${isFound ? 'var(--cal-blue)' : 'var(--sv-ink-muted)'};">${escapeHtml(locName(loc))}</div>
          <div style="font-size:11px;color:var(--sv-ink-muted);margin-top:2px;">${escapeHtml(zoneTxt)}</div>
        </div>
      `;
      grid.appendChild(card);
    }

    containerEl.appendChild(grid);
  }

  // --------------------------------------------------------------------------
  // 2. Stardew Starry-Night End-of-Day Founder & Academic Ledger Summary
  // --------------------------------------------------------------------------
  function openSleepSummary(summaryData = {}, onContinue) {
    openState = true;
    activeView = 'sleep';

    root.innerHTML = '';
    root.classList.remove('hidden');

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop sv-sleep-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());

    const modal = document.createElement('div');
    modal.className = 'sv-panel sv-sleep-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', t('journal.sleep.aria'));

    const dormName = summaryData.dormName || t('journal.sleep.dormFallback');
    const dayLabel = formatDayLabel(summaryData);
    const gpaDelta = Number(summaryData.gpaDelta) || 0;
    const gpaDeltaStr = gpaDelta > 0 ? ` (+${gpaDelta.toFixed(2)})` : gpaDelta < 0 ? ` (${gpaDelta.toFixed(2)})` : '';
    const stSum = summaryData.startupSummary || summaryData.startup || null;

    const weatherNames = {
      sunny: t('journal.weather.sunny'),
      fog: t('journal.weather.fog'),
      drizzle: t('journal.weather.drizzle'),
      golden: t('journal.weather.golden'),
    };

    const startupRowsHtml = stSum
      ? `
        <div class="sv-inset-box sv-sleep-row">
          <span>${escapeHtml(t('journal.sleep.rows.sales'))}</span>
          <strong>+$${stSum.sproulSales || 0} (${stSum.unitsSoldToday || 0} sold)</strong>
        </div>
        <div class="sv-inset-box sv-sleep-row">
          <span>${escapeHtml(t('journal.sleep.rows.partner'))}</span>
          <strong>+$${stSum.partnerIncome || 0} (${stSum.partnersCount || 0} partners)</strong>
        </div>
        ${
          stSum.autoBotUnlocked
            ? `<div class="sv-inset-box sv-sleep-row">
                <span>${escapeHtml(t('journal.sleep.rows.autobot'))}</span>
                <strong>${escapeHtml(t('journal.sleep.rows.autobot.val').replace('{ticks}', stSum.autoBotTicks || 0))}</strong>
              </div>`
            : ''
        }
        <div class="sv-inset-box sv-sleep-row">
          <span>${escapeHtml(t('journal.sleep.rows.valuation').replace('{name}', stSum.startupName || 'Startup'))}</span>
          <strong>$${Number(stSum.valuation || 500).toLocaleString()}${
            stSum.valuationGain ? ` (+$${Number(stSum.valuationGain).toLocaleString()})` : ''
          }</strong>
        </div>
      `
      : '';

    modal.innerHTML = `
      <div>
        <div style="font-family:var(--font-pixel);font-size:10px;color:var(--sv-ink-muted);margin-bottom:4px;">${escapeHtml(t('journal.sleep.header').replace('{name}', dormName.toUpperCase()))}</div>
        <h2 class="sv-modal-title" style="font-size:18px;">${escapeHtml(t('journal.sleep.title').replace('{dayLabel}', dayLabel))}</h2>
      </div>
      <div class="sv-sleep-rows">
        ${startupRowsHtml}
        <div class="sv-inset-box sv-sleep-row">
          <span>${escapeHtml(t('journal.sleep.rows.credits'))}</span>
          <strong>${escapeHtml(t('journal.credits.val').replace('{earned}', summaryData.creditsEarned || 0).replace('{total}', summaryData.totalCredits || 0).replace('{goal}', summaryData.graduationCredits || 120))} · ${Number(summaryData.gpa ?? 3.2).toFixed(2)}${escapeHtml(gpaDeltaStr)}</strong>
        </div>
        <div class="sv-inset-box sv-sleep-row">
          <span>${escapeHtml(t('journal.sleep.rows.balance'))}</span>
          <strong>$${summaryData.currentBucks ?? 0} (+$${summaryData.bucksEarned || 0} / -$${summaryData.bucksSpent || 0})</strong>
        </div>
        <div class="sv-inset-box sv-sleep-row">
          <span>${escapeHtml(t('journal.sleep.rows.friends'))}</span>
          <strong>${escapeHtml(t('journal.sleep.rows.friends.val').replace('{n}', summaryData.newFriends || 0).replace('{s}', summaryData.landmarksFound || 0))}</strong>
        </div>
      </div>
      <div style="font-size:13px;color:var(--sv-ink-muted);font-weight:600;">
        ${escapeHtml(t('journal.sleep.next')
          .replace('{nextDay}', summaryData.nextDay || (summaryData.day || 1) + 1)
          .replace('{weekday}', formatWeekday(summaryData.nextWeekday))
          .replace('{weather}', weatherNames[summaryData.nextWeather] || weatherNames.sunny || t('journal.weather.sunny')))}
      </div>
    `;

    const wakeBtn = document.createElement('button');
    wakeBtn.type = 'button';
    wakeBtn.className = 'sv-btn sv-btn-gold';
    wakeBtn.textContent = t('journal.sleep.wake');
    wakeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      close(true);
      onContinue?.();
    });

    modal.appendChild(wakeBtn);
    backdrop.appendChild(modal);
    root.appendChild(backdrop);
  }

  // --------------------------------------------------------------------------
  // 3. Unofficial Berkeley Valley Founder & Graduation Diploma Modal
  // --------------------------------------------------------------------------
  function openDiploma(gameState = {}) {
    currentGameState = gameState || {};
    openState = true;
    activeView = 'diploma';

    root.innerHTML = '';
    root.classList.remove('hidden');

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) close();
    });

    const modal = document.createElement('div');
    modal.className = 'sv-panel sv-diploma-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', t('journal.diploma.aria'));

    const header = document.createElement('div');
    header.className = 'sv-modal-header';
    header.innerHTML = `
      <div>
        <div style="font-family:var(--font-pixel);font-size:9.5px;color:#b87306;">${escapeHtml(t('journal.diploma.congrats'))}</div>
        <h2 class="sv-modal-title">${escapeHtml(t('journal.diploma.title'))}</h2>
      </div>
    `;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sv-close-btn';
    closeBtn.setAttribute('aria-label', t('journal.diploma.close'));
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => close());
    header.appendChild(closeBtn);

    const preview = document.createElement('div');
    preview.className = 'sv-diploma-preview';
    const dipCanvas = renderBerkeleyValleyDiplomaCanvas(currentGameState, worldMap);
    dipCanvas.className = 'sv-diploma-canvas';
    preview.appendChild(dipCanvas);

    const statusLine = document.createElement('div');
    statusLine.className = 'sv-modal-sub hidden';
    statusLine.style.textAlign = 'center';
    statusLine.style.color = '#24662c';

    const actions = document.createElement('div');
    actions.className = 'sv-diploma-actions';

    const downloadBtn = document.createElement('button');
    downloadBtn.type = 'button';
    downloadBtn.className = 'sv-btn sv-btn-gold';
    downloadBtn.textContent = t('journal.diploma.download');
    downloadBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      try {
        const link = document.createElement('a');
        link.download = 'dejvice-founder-diploma.png';
        link.href = dipCanvas.toDataURL('image/png');
        link.click();
        statusLine.textContent = t('journal.diploma.saved').replace('{filename}', 'dejvice-founder-diploma.png');
        statusLine.classList.remove('hidden');
      } catch {
        statusLine.textContent = t('journal.diploma.rightclick');
        statusLine.classList.remove('hidden');
      }
    });

    const shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'sv-btn sv-btn-blue';
    shareBtn.textContent = t('journal.diploma.share');
    shareBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const st = currentGameState.startup || {};
      const gpa = Number(currentGameState.gpa ?? 3.85).toFixed(2);
      const val = Math.floor(Number(st.valuation) || 500).toLocaleString();
      const sName = st.startupName || 'Dejvice Labs';
      const mName = majorShortName(st.major);
      const text = t('journal.diploma.share.text')
        .replace('{startupName}', sName)
        .replace('{major}', mName)
        .replace('{valuation}', val)
        .replace('{gpa}', gpa);
      try {
        await navigator.clipboard.writeText(text);
        statusLine.textContent = t('journal.diploma.copied');
      } catch {
        statusLine.textContent = text;
      }
      statusLine.classList.remove('hidden');
    });

    const keepBtn = document.createElement('button');
    keepBtn.type = 'button';
    keepBtn.className = 'sv-btn sv-btn-wood';
    keepBtn.textContent = t('journal.diploma.keep');
    keepBtn.addEventListener('click', () => close());

    actions.appendChild(downloadBtn);
    actions.appendChild(shareBtn);
    actions.appendChild(keepBtn);

    modal.appendChild(header);
    modal.appendChild(preview);
    modal.appendChild(statusLine);
    modal.appendChild(actions);
    backdrop.appendChild(modal);
    root.appendChild(backdrop);
  }

  return {
    openJournal,
    openMilestoneBoard,
    openSkillTree,
    openSleepSummary,
    openDiploma,
    close,
    isOpen,
    element: root,
  };
}
