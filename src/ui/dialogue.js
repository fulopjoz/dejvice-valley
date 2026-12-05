// Dejvická Valley — Stardew Dialogue Box, Partner Shops, Transit & Founder Craft Modals
// Includes NPC dialogue (Chadwick Vance portrait path), partner shops, transit board,
// Story Cutscene Chapter Cards, Studio Workbench Crafting, 3D Printer & Packaging
// Refiners, Launch Booth, and Dorm / Studio HQ Entry Modal.

import {
  renderPortraitToCanvas,
  renderChadwickPortrait,
} from '../entities/spriteGen.js';
import { DEJVICE_ROSTER, npcName, npcMajor, npcYear, npcGreeting, npcDialogue, npcAmbientChatter, npcZoneLabel } from '../entities/roster.js';
import { t, L, formatNumber, formatKoruny } from '../i18n.js';
import { ITEM_CATALOG } from '../gameplay/state.js';
import {
  BLUEPRINTS,
  QUALITY_TIERS,
  REFINEMENT_TIERS,
  getUnlockedBlueprints,
  computeProductPrice,
  qualityLabel,
  refineBadge,
} from '../gameplay/startup.js';
import { drawItemIconToCanvas, renderHeartsHTML } from './hud.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Resolve a localized record field: t(key) when the record carries a *Key field,
// otherwise the raw string (raw-EN records for legacy shops, raw-Czech records
// kept as fallback for the new Dejvice Menza/Hotel/Transit content).
function localized(record, keyField, rawField, fallback = '') {
  if (!record) return fallback;
  const key = record[keyField];
  if (key) return t(key);
  return record[rawField] || fallback;
}

function shopName(shop) { return localized(shop, 'nameKey', 'name', 'Dejvice Shop'); }
function shopSubtitle(shop) { return localized(shop, 'subtitleKey', 'subtitle', 'Fresh local Dejvice favorite'); }
function shopGreeting(shop) { return localized(shop, 'greetingKey', 'greeting', 'Welcome in! Pick up fresh food, boba, or gifts for your campus friends!'); }
function itemName(item) { return localized(item, 'nameKey', 'name', ''); }
function itemShortName(item) { return localized(item, 'shortNameKey', 'shortName', itemName(item)); }
function itemDescription(item) { return localized(item, 'descriptionKey', 'description', ''); }
function transitName(dest) { return localized(dest, 'nameKey', 'name', ''); }
function transitAddress(dest) { return localized(dest, 'addressKey', 'address', ''); }
function transitFareLabel(dest) { return localized(dest, 'fareLabelKey', 'fareLabel', 'Free w/ Cal Pass'); }
function transitDescription(dest) { return localized(dest, 'descriptionKey', 'description', ''); }

// Resolve a blueprint field through its locale key when one exists.
// Keys only exist for golden_carillon — t() returns the key itself when missing,
// so the key-match is the absence idiom; fall back to the raw record field.
function blueprintString(bp, part, fallback = '') {
  if (!bp || !bp.id) return fallback;
  const key = `blueprint.${bp.id}.${part}`;
  const v = t(key);
  return v === key ? (fallback || '') : v;
}
function blueprintName(bp) { return blueprintString(bp, 'name', bp?.name); }
function blueprintTagline(bp) { return blueprintString(bp, 'tagline', bp?.tagline || bp?.description || ''); }

function getHeldGiftItem(gameState) {
  if (!gameState || !Array.isArray(gameState.hotbar)) return null;
  const slot = gameState.hotbar[gameState.selectedSlot || 0];
  if (!slot || !slot.itemId) return null;
  const item = ITEM_CATALOG[slot.itemId];
  if (!item || item.isTool || !item.consumable) return null;
  return item;
}

function renderStarBadgeHTML(stars = 1) {
  const s = Math.max(1, Math.min(4, Math.floor(Number(stars) || 1)));
  const info = QUALITY_TIERS[s] || QUALITY_TIERS[1];
  return `<span class="sv-star-badge q${s}">${escapeHtml(info.shortLabel)} ${escapeHtml(qualityLabel(info))} (${info.mult}×)</span>`;
}

function renderRefineBadgeHTML(refinement = 'raw') {
  const r = refinement || 'raw';
  const info = REFINEMENT_TIERS[r] || REFINEMENT_TIERS.raw;
  return `<span class="sv-refine-badge ${escapeHtml(r)}">${escapeHtml(refineBadge(r))} (${info.mult}×)</span>`;
}

function renderSpeakerPortrait(canvas, speakerId, mood = 'happy', explicitAppearance = null) {
  if (!canvas) return;
  const id = String(speakerId || '').toLowerCase();
  try {
    if (id === 'chadwick' || id === 'chadwick-vance' || explicitAppearance?.isChadwick) {
      renderChadwickPortrait(canvas, mood || 'smug');
      return;
    }
    if (explicitAppearance) {
      renderPortraitToCanvas(canvas, explicitAppearance, mood || 'happy');
      return;
    }
    const found = DEJVICE_ROSTER.find((n) => n.id === speakerId);
    if (found?.appearance) {
      renderPortraitToCanvas(canvas, found.appearance, mood || 'happy');
      return;
    }
    renderPortraitToCanvas(canvas, {}, mood || 'happy');
  } catch {
    // safe canvas fallback
  }
}

export function createDialogueUI(container, callbacks = {}) {
  const mount = container || document.body;

  const root = document.createElement('div');
  root.className = 'sv-dialogue-root hidden';
  mount.appendChild(root);

  let open = false;
  let activeMode = null; // 'npc' | 'shop' | 'transit' | 'info' | 'story' | 'workbench' | 'refiner' | 'booth' | 'dorm' | 'pitch' | 'lobby' | 'minigame'
  let activeNpc = null;
  let activeGameState = null;
  let activeStoryFinish = null;
  let activeCleanup = null;
  let chatStep = 0;

  // Typewriter state
  let fullText = '';
  let shownChars = 0;
  let typeTimer = null;
  let textTargetEl = null;

  function stopTypewriter() {
    if (typeTimer) {
      clearInterval(typeTimer);
      typeTimer = null;
    }
  }

  function startTypewriter(el, text, speedMs = 18) {
    stopTypewriter();
    textTargetEl = el;
    fullText = String(text || '');
    shownChars = 0;
    if (!el) return;
    el.textContent = '';

    typeTimer = setInterval(() => {
      shownChars = Math.min(fullText.length, shownChars + 2);
      el.textContent = fullText.slice(0, shownChars);
      if (shownChars >= fullText.length) {
        stopTypewriter();
        const caret = document.createElement('span');
        caret.className = 'sv-dialogue-caret';
        caret.textContent = '▾';
        el.appendChild(caret);
      }
    }, speedMs);
  }

  function finishTypewriterNow() {
    if (!typeTimer || !textTargetEl) return false;
    stopTypewriter();
    shownChars = fullText.length;
    textTargetEl.textContent = fullText;
    const caret = document.createElement('span');
    caret.className = 'sv-dialogue-caret';
    caret.textContent = '▾';
    textTargetEl.appendChild(caret);
    return true;
  }

  function runActiveCleanup() {
    if (typeof activeCleanup === 'function') {
      const fn = activeCleanup;
      activeCleanup = null;
      try {
        fn();
      } catch {
        // ignore cleanup error
      }
    }
  }

  function close(silent = false) {
    if (!open) return;
    const pendingStoryFinish = activeStoryFinish;
    activeStoryFinish = null;
    if (pendingStoryFinish && !silent) {
      pendingStoryFinish();
      return;
    }
    runActiveCleanup();
    stopTypewriter();
    open = false;
    activeMode = null;
    activeNpc = null;
    root.innerHTML = '';
    root.classList.add('hidden');
    document.body?.classList.remove('sv-dialogue-open');
    if (!silent) {
      callbacks.onClose?.();
    }
  }

  function isOpen() {
    return open;
  }

  function onKeyDown(e) {
    if (!open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (activeMode === 'story' && activeStoryFinish) {
        activeStoryFinish();
      } else {
        close();
      }
    } else if ((e.key === ' ' || e.key === 'Enter') && (activeMode === 'npc' || activeMode === 'info' || activeMode === 'story')) {
      if (document.activeElement && document.activeElement.tagName === 'BUTTON') {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (activeMode === 'story' && activeStoryFinish) {
        activeStoryFinish();
      } else if (!finishTypewriterNow() && activeMode === 'info') {
        close();
      }
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
  }

  // --------------------------------------------------------------------------
  // 1. Classic Bottom-Anchored Stardew NPC Dialogue Box
  // --------------------------------------------------------------------------
  function openNpcDialogue(npc, gameState) {
    if (!npc) return;
    stopTypewriter();
    activeStoryFinish = null;
    open = true;
    activeMode = 'npc';
    activeNpc = npc;
    activeGameState = gameState || {};
    chatStep = 0;

    const isChadwick = Boolean(npc.isChadwick || npc.id === 'chadwick-vance' || npc.appearance?.isChadwick);
    const isRival = Boolean(npc.isRival || npc.id === 'rival_vojtech');
    const friendPts = Number(activeGameState?.friendship?.[npc.id]) || 0;
    const heldGift = getHeldGiftItem(activeGameState);

    root.innerHTML = '';
    root.classList.remove('hidden');
    document.body?.classList.add('sv-dialogue-open');

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-dialogue-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) close();
    });

    const box = document.createElement('div');
    box.className = 'sv-panel sv-dialogue-box';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', `Conversation with ${npcName(npc) || 'Student'}`);

    const left = document.createElement('div');
    left.className = 'sv-dialogue-left';

    const kicker = document.createElement('div');
    kicker.className = 'sv-dialogue-kicker';
    const zoneLabel = npcZoneLabel(npc);
    const kickerLeft = t('npc.kicker');
    kicker.innerHTML = `<span>${kickerLeft}</span><span>${escapeHtml(zoneLabel)}</span>`;

    const textBox = document.createElement('div');
    textBox.className = 'sv-inset-box sv-dialogue-text';
    textBox.title = t('dialogue.click-finish');
    textBox.addEventListener('click', () => {
      if (!finishTypewriterNow()) {
        triggerChat();
      }
    });

    const snippetEl = document.createElement('div');
    snippetEl.className = 'sv-dialogue-snippet';
    const majorKey = activeGameState?.startup?.major;
    const snippetText = L(npc.archetype_cs, npc.archetype_en);
    snippetEl.textContent = snippetText;

    const actions = document.createElement('div');
    actions.className = 'sv-dialogue-actions';

    const chatBtn = document.createElement('button');
    chatBtn.type = 'button';
    chatBtn.className = 'sv-btn sv-btn-gold sv-btn-sm';
    chatBtn.textContent = t('dialogue.chat');

    const giftBtn = document.createElement('button');
    giftBtn.type = 'button';
    giftBtn.className = 'sv-btn sv-btn-green sv-btn-sm';
    giftBtn.textContent = heldGift
      ? `🎁 ${t('dialogue.gift')} ${itemShortName(heldGift)}`
      : `🎁 ${t('dialogue.giftHeldItem')}`;

    const tagBtn = document.createElement('button');
    tagBtn.type = 'button';
    tagBtn.className = 'sv-btn sv-btn-blue sv-btn-sm';
    tagBtn.textContent = t('dialogue.play-tag');

    const joinBtn = document.createElement('button');
    joinBtn.type = 'button';
    joinBtn.className = 'sv-btn sv-btn-wood sv-btn-sm';
    joinBtn.textContent = t('dialogue.join-waitlist');
    const demoDayDone = Boolean(activeGameState?.startup?.demoDayCompleted);
    if (isRival && !demoDayDone) actions.appendChild(joinBtn);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sv-btn sv-btn-wood sv-btn-sm';
    closeBtn.textContent = t('dialogue.close');

    actions.appendChild(chatBtn);
    actions.appendChild(giftBtn);
    if (!isRival) actions.appendChild(tagBtn);
    actions.appendChild(closeBtn);

    left.appendChild(kicker);
    left.appendChild(textBox);
    left.appendChild(snippetEl);
    left.appendChild(actions);

    const right = document.createElement('div');
    right.className = 'sv-inset-box sv-dialogue-right';

    const portraitFrame = document.createElement('div');
    portraitFrame.className = 'sv-portrait-frame';
    const portraitCanvas = document.createElement('canvas');
    portraitCanvas.className = 'sv-portrait-canvas sv-pixel';
    portraitCanvas.width = 96;
    portraitCanvas.height = 96;
    portraitFrame.appendChild(portraitCanvas);

    function getChadwickMood() {
      const done = activeGameState?.startup?.milestonesCompleted || [];
      if (activeGameState?.startup?.demoDayCompleted || done.includes('m5_demo_day')) return 'happy';
      if (done.length >= 2) return 'shocked';
      return 'smug';
    }

    // Rival taunt tier — gated on completed milestones (bible §1.7):
    // 0–1 -> tier 1 (smug) · 2–3 -> tier 2 (rattled) · 4 -> tier 3 (desperate) ·
    // demoDayCompleted -> friendly.
    function rivalTauntTier() {
      const startup = activeGameState?.startup || {};
      const done = startup.milestonesCompleted || [];
      if (startup.demoDayCompleted) return 'friendly';
      if (done.length >= 4) return 3;
      if (done.length >= 2) return 2;
      return 1;
    }

    function rivalPanelLine() {
      const startup = activeGameState?.startup || {};
      if (startup.demoDayCompleted) return t('npc.rival_vojtech.panel.gone');
      return t('npc.rival_vojtech.panel').replace('{waitlist}', formatNumber(rivalWaitlist()));
    }

    function rivalWaitlist() {
      const startup = activeGameState?.startup || {};
      return Math.floor(Number(startup.rivalWaitlist) || 5000);
    }

    function rivalLines() {
      const panel = rivalPanelLine();
      const tier = rivalTauntTier();
      const prefix = tier === 'friendly' ? `npc.rival_vojtech.friendly` : `npc.rival_vojtech.taunt.${tier}`;
      const keys = tier === 'friendly' ? [0, 1] : tier === 3 ? [0, 1] : [0, 1, 2];
      const tierLines = keys.map((n) => t(`${prefix}.${n}`)).filter((line) => line && !line.startsWith(`npc.rival_vojtech.taunt.`));
      return [panel, ...tierLines];
    }

    function drawPortrait(mood) {
      try {
        if (isChadwick) {
          renderChadwickPortrait(portraitCanvas, mood || getChadwickMood());
        } else if (isRival) {
          renderPortraitToCanvas(portraitCanvas, npc.appearance || {}, mood || getChadwickMood());
        } else {
          renderPortraitToCanvas(portraitCanvas, npc.appearance || {}, mood || 'happy');
        }
      } catch {
        // safe fallback
      }
    }
    drawPortrait(isChadwick || isRival ? getChadwickMood() : 'happy');

    const metaWrap = document.createElement('div');
    metaWrap.style.display = 'flex';
    metaWrap.style.flexDirection = 'column';
    metaWrap.style.alignItems = 'center';
    metaWrap.style.gap = '4px';

    const nameEl = document.createElement('div');
    nameEl.className = 'sv-npc-name';
    nameEl.textContent = npcName(npc) || t('npc.default.greeting');

    const metaEl = document.createElement('div');
    metaEl.className = 'sv-npc-meta';
    metaEl.textContent = [npcYear(npc), npcMajor(npc)].filter(Boolean).join(' · ') || t('npc.kicker');

    const heartsEl = document.createElement('div');
    heartsEl.innerHTML = renderHeartsHTML(friendPts);

    metaWrap.appendChild(nameEl);
    metaWrap.appendChild(metaEl);
    metaWrap.appendChild(heartsEl);

    right.appendChild(portraitFrame);
    right.appendChild(metaWrap);

    box.appendChild(left);
    box.appendChild(right);
    backdrop.appendChild(box);
    root.appendChild(backdrop);

    function refreshNpcMeta() {
      const pts = Number(activeGameState?.friendship?.[npc.id]) || 0;
      heartsEl.innerHTML = renderHeartsHTML(pts);
      const nextGift = getHeldGiftItem(activeGameState);
      giftBtn.textContent = nextGift
        ? `🎁 ${t('dialogue.gift')} ${itemShortName(nextGift)}`
        : `🎁 ${t('dialogue.giftHeldItem')}`;
    }

    function buildLocalChatLines() {
      if (isRival) {
        return rivalLines();
      }
      const lines = [];
      const g = npcGreeting(npc);
      if (g) lines.push(g);
      lines.push(...npcDialogue(npc));
      lines.push(...npcAmbientChatter(npc));
      if (!lines.length) {
        lines.push(t('npc.default.chat'));
      }
      return lines;
    }

    function triggerChat() {
      const res = callbacks.onChat?.(npc);
      refreshNpcMeta();
      const lines = buildLocalChatLines();
      if (chatStep === 0 && res) {
        chatStep += 1;
        if (typeof res === 'string' && res.trim()) {
          drawPortrait(isChadwick || isRival ? getChadwickMood() : 'happy');
          startTypewriter(textBox, res);
          return;
        }
        if (typeof res === 'object' && (res.text || res.line || res.message)) {
          drawPortrait(res.mood || (isChadwick || isRival ? getChadwickMood() : 'happy'));
          startTypewriter(textBox, res.text || res.line || res.message);
          return;
        }
      }
      const line = lines[chatStep % lines.length];
      chatStep += 1;
      drawPortrait(isChadwick || isRival ? getChadwickMood() : chatStep % 2 === 0 ? 'happy' : 'excited');
      startTypewriter(textBox, line);
    }

    chatBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerChat();
    });

    giftBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const res = callbacks.onGift?.(npc);
      refreshNpcMeta();
      if (res && typeof res === 'object') {
        if (res.ok) {
          drawPortrait(isChadwick || isRival ? 'happy' : 'excited');
          startTypewriter(textBox, res.reactionLine || t('npc.default.chat'));
        } else if (res.reason) {
          drawPortrait(isChadwick || isRival ? 'shocked' : 'surprised');
          startTypewriter(textBox, res.reason);
        }
      }
    });

    tagBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isRival) return;
      const targetNpc = activeNpc;
      close(true);
      callbacks.onStartTag?.(targetNpc);
    });

    joinBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!isRival) return;
      callbacks.onJoinWaitlist?.(npc);
    });

    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      close();
    });

    const initialLine =
      isRival
        ? rivalPanelLine()
        : (npcGreeting(npc) || t('npc.default.greeting'));
    startTypewriter(textBox, initialLine);
  }

  // --------------------------------------------------------------------------
  // 2. Pierre's General Store Style Wooden Shop Modal
  // --------------------------------------------------------------------------
  function openShopModal(shopData, gameState) {
    if (!shopData) return;
    stopTypewriter();
    activeStoryFinish = null;
    open = true;
    activeMode = 'shop';
    activeGameState = gameState || {};

    root.innerHTML = '';
    root.classList.remove('hidden');
    document.body?.classList.remove('sv-dialogue-open');

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) close();
    });

    const modal = document.createElement('div');
    modal.className = 'sv-panel sv-shop-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', shopName(shopData));

    const header = document.createElement('div');
    header.className = 'sv-modal-header';

    const titleCol = document.createElement('div');
    titleCol.innerHTML = `
      <h2 class="sv-modal-title">${escapeHtml(shopName(shopData))}</h2>
      <div class="sv-modal-sub">${escapeHtml(shopSubtitle(shopData))}</div>
    `;

    const rightControls = document.createElement('div');
    rightControls.style.display = 'flex';
    rightControls.style.alignItems = 'center';
    rightControls.style.gap = '10px';

    const walletEl = document.createElement('div');
    walletEl.className = 'sv-shop-wallet';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sv-close-btn';
    closeBtn.setAttribute('aria-label', t('dialogue.close-shop'));
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => close());

    rightControls.appendChild(walletEl);
    rightControls.appendChild(closeBtn);
    header.appendChild(titleCol);
    header.appendChild(rightControls);

    const greetingBox = document.createElement('div');
    greetingBox.className = 'sv-inset-box';
    greetingBox.style.padding = '9px 12px';
    greetingBox.style.fontSize = '13.5px';
    greetingBox.style.lineHeight = '1.35';
    greetingBox.textContent = shopGreeting(shopData);

    const feedbackEl = document.createElement('div');
    feedbackEl.className = 'sv-modal-sub hidden';
    feedbackEl.style.color = '#24662c';

    const listEl = document.createElement('div');
    listEl.className = 'sv-shop-list sv-scroll';

    const rawItems = Array.isArray(shopData.items) && shopData.items.length
      ? shopData.items
      : (shopData.itemIds || []).map((id) => ITEM_CATALOG[id]).filter(Boolean);

    const buyButtons = [];

    function refreshWalletAndButtons() {
      const bucks = Math.floor(Number(activeGameState?.bucks) || 0);
      const isFree = activeGameState?.mode === 'free';
      walletEl.textContent = isFree ? `🐻 ${formatKoruny(bucks)} (Free Mode)` : `🐻 ${formatKoruny(bucks)}`;
      for (const { btn, price } of buyButtons) {
        btn.disabled = !isFree && bucks < price;
      }
    }

    for (const item of rawItems) {
      const row = document.createElement('div');
      row.className = 'sv-inset-box sv-shop-row';

      const iconWrap = document.createElement('div');
      iconWrap.className = 'sv-shop-icon-box';
      const iconCanvas = document.createElement('canvas');
      iconCanvas.className = 'sv-item-canvas sv-pixel';
      iconCanvas.width = 32;
      iconCanvas.height = 32;
      drawItemIconToCanvas(iconCanvas, item.icon);
      iconWrap.appendChild(iconCanvas);

      const infoCol = document.createElement('div');
      const buffTags = [];
      if (item.energy) buffTags.push(`<span class="sv-buff-tag energy">+${item.energy} Energy</span>`);
      if (item.vibe) buffTags.push(`<span class="sv-buff-tag vibe">+${item.vibe} Vibe</span>`);
      if (item.gpa) buffTags.push(`<span class="sv-buff-tag gpa">+${item.gpa.toFixed(2)} GPA</span>`);
      if (item.speedBuffSec) buffTags.push(`<span class="sv-buff-tag">⚡ Speed Boost</span>`);
      if (item.studyBuffSec) buffTags.push(`<span class="sv-buff-tag gpa">📚 Study Focus</span>`);
      if (item.isLegendaryGift) buffTags.push(`<span class="sv-buff-tag vibe">★ Legendary Gift</span>`);
      else if (item.isBelovedGift) buffTags.push(`<span class="sv-buff-tag vibe">♥ Beloved Gift</span>`);

      infoCol.innerHTML = `
        <div class="sv-shop-item-name">${escapeHtml(itemName(item))}</div>
        <div class="sv-shop-item-desc">${escapeHtml(itemDescription(item))}</div>
        <div class="sv-buff-tags">${buffTags.join('')}</div>
      `;

      const buyCol = document.createElement('div');
      buyCol.className = 'sv-shop-buy-col';
      const priceEl = document.createElement('div');
      priceEl.className = 'sv-price-tag';
      priceEl.textContent = formatKoruny(item.price ?? 0);

      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.className = 'sv-btn sv-btn-gold sv-btn-sm';
      buyBtn.textContent = t('dialogue.buy');

      buyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const res = callbacks.onBuyItem?.(item.id);
        refreshWalletAndButtons();
        if (res && typeof res === 'object') {
          feedbackEl.classList.remove('hidden');
          if (res.ok) {
            feedbackEl.style.color = '#24662c';
            feedbackEl.textContent = res.toast || `Bought ${itemName(item)}! Added to your hotbar.`;
          } else {
            feedbackEl.style.color = '#a82828';
            feedbackEl.textContent = res.reason || t('dialogue.insufficient-funds');
          }
        }
      });

      buyButtons.push({ btn: buyBtn, price: item.price ?? 0 });
      buyCol.appendChild(priceEl);
      buyCol.appendChild(buyBtn);

      row.appendChild(iconWrap);
      row.appendChild(infoCol);
      row.appendChild(buyCol);
      listEl.appendChild(row);
    }

    refreshWalletAndButtons();

    modal.appendChild(header);
    modal.appendChild(greetingBox);
    modal.appendChild(feedbackEl);
    modal.appendChild(listEl);
    backdrop.appendChild(modal);
    root.appendChild(backdrop);
  }

  // --------------------------------------------------------------------------
  // 3. Dejvice transit board modal
  // --------------------------------------------------------------------------
  function openTransitModal(destinations = [], gameState) {
    stopTypewriter();
    activeStoryFinish = null;
    open = true;
    activeMode = 'transit';
    activeGameState = gameState || {};

    root.innerHTML = '';
    root.classList.remove('hidden');
    document.body?.classList.remove('sv-dialogue-open');

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) close();
    });

    const modal = document.createElement('div');
    modal.className = 'sv-panel sv-transit-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', t('dialogue.bart-board'));

    const sign = document.createElement('div');
    sign.className = 'sv-bart-sign';
    sign.innerHTML = `
      <div>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
          <span class="sv-bart-badge">${t('dialogue.bart-badge')}</span>
          <span style="font-family:var(--font-pixel);font-size:9px;color:#ffd873;">${t('dialogue.cal-pass-active')}</span>
        </div>
        <div style="font-family:var(--font-pixel);font-size:14px;">${t('dialogue.bart-plaza')}</div>
      </div>
    `;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sv-close-btn';
    closeBtn.setAttribute('aria-label', t('dialogue.close-transit'));
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => close());
    sign.appendChild(closeBtn);

    const cards = document.createElement('div');
    cards.className = 'sv-transit-cards';

    for (const dest of destinations) {
      const card = document.createElement('div');
      card.className = 'sv-inset-box sv-transit-card';

      const top = document.createElement('div');
      const headerRow = document.createElement('div');
      headerRow.style.display = 'flex';
      headerRow.style.alignItems = 'center';
      headerRow.style.gap = '10px';
      headerRow.style.marginBottom = '8px';

      const iconWrap = document.createElement('div');
      iconWrap.className = 'sv-shop-icon-box';
      const iconCanvas = document.createElement('canvas');
      iconCanvas.className = 'sv-item-canvas sv-pixel';
      iconCanvas.width = 32;
      iconCanvas.height = 32;
      drawItemIconToCanvas(iconCanvas, dest.icon || 'strawberries');
      iconWrap.appendChild(iconCanvas);

      const nameBlock = document.createElement('div');
      nameBlock.innerHTML = `
        <div class="sv-transit-route">${escapeHtml(dest.line || 'AC Transit')}</div>
        <div class="sv-transit-name">${escapeHtml(transitName(dest))}</div>
        <div style="font-size:11px;color:var(--sv-ink-muted);">${escapeHtml(transitAddress(dest))}</div>
      `;

      headerRow.appendChild(iconWrap);
      headerRow.appendChild(nameBlock);

      const desc = document.createElement('div');
      desc.className = 'sv-transit-desc';
      desc.textContent = transitDescription(dest);

      top.appendChild(headerRow);
      top.appendChild(desc);

      const bottom = document.createElement('div');
      bottom.style.display = 'flex';
      bottom.style.alignItems = 'center';
      bottom.style.justifyContent = 'space-between';
      bottom.style.gap = '8px';

      const fareSpan = document.createElement('span');
      fareSpan.className = 'sv-buff-tag gpa';
      fareSpan.textContent = transitFareLabel(dest);

      const rideBtn = document.createElement('button');
      rideBtn.type = 'button';
      rideBtn.className = 'sv-btn sv-btn-gold sv-btn-sm';
      rideBtn.textContent = t('dialogue.hop-board');
      rideBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        close(true);
        callbacks.onTransitTrip?.(dest.id);
      });

      bottom.appendChild(fareSpan);
      bottom.appendChild(rideBtn);

      card.appendChild(top);
      card.appendChild(bottom);
      cards.appendChild(card);
    }

    modal.appendChild(sign);
    modal.appendChild(cards);
    backdrop.appendChild(modal);
    root.appendChild(backdrop);
  }

  // --------------------------------------------------------------------------
  // 4. Cozy Parchment Info / Event / Dorm Rest Box
  // --------------------------------------------------------------------------
  function openInfoBox(title, body, opts = {}) {
    stopTypewriter();
    activeStoryFinish = null;
    open = true;
    activeMode = 'info';

    root.innerHTML = '';
    root.classList.remove('hidden');
    document.body?.classList.remove('sv-dialogue-open');

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) close();
    });

    const box = document.createElement('div');
    box.className = 'sv-panel sv-info-box';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', title || 'Dejvická Valley');

    const header = document.createElement('div');
    header.className = 'sv-modal-header';

    const titleWrap = document.createElement('div');
    titleWrap.innerHTML = `
      <h2 class="sv-modal-title">${escapeHtml(title || 'Dejvická Valley')}</h2>
      ${opts.subtitle ? `<div class="sv-modal-sub">${escapeHtml(opts.subtitle)}</div>` : ''}
    `;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sv-close-btn';
    closeBtn.setAttribute('aria-label', t('dialogue.close-generic'));
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => close());

    header.appendChild(titleWrap);
    header.appendChild(closeBtn);

    const bodyEl = document.createElement('div');
    bodyEl.className = 'sv-inset-box sv-dialogue-text';
    bodyEl.style.minHeight = '64px';
    bodyEl.addEventListener('click', () => finishTypewriterNow());

    const actions = document.createElement('div');
    actions.className = 'sv-dialogue-actions';
    actions.style.justifyContent = 'flex-end';

    if (Array.isArray(opts.choices) && opts.choices.length > 0) {
      actions.style.justifyContent = 'stretch';
      for (const ch of opts.choices) {
        const btn = document.createElement('button');
        btn.type = 'button';
        const variant = ch.variant || ch.style || 'gold';
        btn.className = `sv-btn sv-btn-${variant} sv-btn-sm`;
        btn.style.flex = '1 1 180px';
        btn.textContent = ch.label || ch.text || 'Choose';
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          close(true);
          if (typeof ch.onSelect === 'function') ch.onSelect(ch.value);
          else if (typeof ch.onClick === 'function') ch.onClick(ch.value);
          else if (typeof opts.onChoice === 'function') opts.onChoice(ch.value ?? ch.id);
        });
        actions.appendChild(btn);
      }
    } else if (opts.isSleepPrompt || opts.type === 'sleep') {
      const sleepBtn = document.createElement('button');
      sleepBtn.type = 'button';
      sleepBtn.className = 'sv-btn sv-btn-blue';
      sleepBtn.textContent = opts.confirmLabel || t('dialogue.sleep-until-morning');
      sleepBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        close(true);
        if (typeof opts.onConfirm === 'function') opts.onConfirm();
        else callbacks.onSleepConfirm?.();
      });

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'sv-btn sv-btn-wood';
      cancelBtn.textContent = t('dialogue.stay-up');
      cancelBtn.addEventListener('click', () => close());

      actions.appendChild(cancelBtn);
      actions.appendChild(sleepBtn);
    } else if (opts.confirmLabel && typeof opts.onConfirm === 'function') {
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'sv-btn sv-btn-wood';
      cancelBtn.textContent = opts.cancelLabel || 'Close';
      cancelBtn.addEventListener('click', () => close());

      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'sv-btn sv-btn-gold';
      okBtn.textContent = opts.confirmLabel;
      okBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        close(true);
        opts.onConfirm();
      });

      actions.appendChild(cancelBtn);
      actions.appendChild(okBtn);
    } else {
      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'sv-btn sv-btn-gold';
      okBtn.textContent = opts.okLabel || L('Rozumím!', 'Got it!');
      okBtn.addEventListener('click', () => close());
      actions.appendChild(okBtn);
    }

    box.appendChild(header);
    box.appendChild(bodyEl);
    box.appendChild(actions);
    backdrop.appendChild(box);
    root.appendChild(backdrop);

    startTypewriter(bodyEl, body || '');
  }

  // --------------------------------------------------------------------------
  // 5. Story Cutscene Chapter Modal (Maya, Ethan, Chadwick Vance)
  // --------------------------------------------------------------------------
  function openStoryBeatModal(beat, gameState, onClose) {
    if (!beat) return;
    stopTypewriter();
    open = true;
    activeMode = 'story';
    activeGameState = gameState || {};

    root.innerHTML = '';
    root.classList.remove('hidden');
    document.body?.classList.remove('sv-dialogue-open');

    const finishStory = () => {
      activeStoryFinish = null;
      close(true);
      onClose?.(beat);
    };
    activeStoryFinish = finishStory;

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) finishStory();
    });

    const modal = document.createElement('div');
    modal.className = 'sv-panel sv-story-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', beat.title || 'Dejvická Valley Story');

    // Chapter Ribbon Header
    const ribbon = document.createElement('div');
    ribbon.className = 'sv-story-ribbon';
    ribbon.innerHTML = `
      <div>
        <div class="sv-story-chapter">${escapeHtml(beat.chapter || 'Dejvická Valley Story')}</div>
        <div class="sv-story-title">${escapeHtml(beat.title || t('dialogue.story-fallback-title'))}</div>
      </div>
    `;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sv-close-btn';
    closeBtn.setAttribute('aria-label', t('dialogue.close-chapter'));
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', finishStory);
    ribbon.appendChild(closeBtn);

    // Body: Speaker Portrait + Narrative Parchment
    const bodyGrid = document.createElement('div');
    bodyGrid.className = 'sv-story-body-grid';

    const speakerCol = document.createElement('div');
    speakerCol.className = 'sv-inset-box sv-story-speaker';

    const frame = document.createElement('div');
    frame.className = 'sv-portrait-frame';
    const pCanvas = document.createElement('canvas');
    pCanvas.className = 'sv-portrait-canvas sv-pixel';
    pCanvas.width = 96;
    pCanvas.height = 96;
    renderSpeakerPortrait(pCanvas, beat.speakerId || beat.speaker, beat.mood || 'happy', beat.appearance);
    frame.appendChild(pCanvas);

    const speakerMeta = document.createElement('div');
    speakerMeta.innerHTML = `
      <div class="sv-npc-name">${escapeHtml(beat.speakerName || 'Nový student')}</div>
      <div class="sv-npc-meta">${escapeHtml(beat.speakerRole || 'Dejvická kolej')}</div>
    `;

    speakerCol.appendChild(frame);
    speakerCol.appendChild(speakerMeta);

    const narrativeBox = document.createElement('div');
    narrativeBox.className = 'sv-inset-box sv-story-narrative';
    narrativeBox.style.whiteSpace = 'pre-line';
    narrativeBox.textContent = String(beat.body || beat.text || '');

    bodyGrid.appendChild(speakerCol);
    bodyGrid.appendChild(narrativeBox);

    const footer = document.createElement('div');
    footer.className = 'sv-dialogue-actions';
    footer.style.justifyContent = 'flex-end';

    const goBtn = document.createElement('button');
    goBtn.type = 'button';
    goBtn.className = 'sv-btn sv-btn-gold';
    goBtn.textContent = beat.ctaLabel || "Let's Go!";
    goBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      finishStory();
    });
    footer.appendChild(goBtn);

    modal.appendChild(ribbon);
    modal.appendChild(bodyGrid);
    modal.appendChild(footer);
    backdrop.appendChild(modal);
    root.appendChild(backdrop);
  }

  // --------------------------------------------------------------------------
  // 6. Studio Workbench Crafting Modal (Blueprints, Tinker, Harvest & Sweep)
  // --------------------------------------------------------------------------
  function openWorkbenchModal(slotIdx, gameState, modalCallbacks = {}) {
    stopTypewriter();
    activeStoryFinish = null;
    open = true;
    activeMode = 'workbench';
    activeGameState = gameState || {};

    const cb = { ...callbacks, ...modalCallbacks };
    let statusMessage = '';
    let statusIsError = false;

    root.innerHTML = '';
    root.classList.remove('hidden');
    document.body?.classList.remove('sv-dialogue-open');

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) {
        close(true);
        cb.onClose?.();
      }
    });

    const modal = document.createElement('div');
    modal.className = 'sv-panel sv-craft-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', t('dialogue.workbench-aria').replace('{n}', String(slotIdx + 1)));
    backdrop.appendChild(modal);
    root.appendChild(backdrop);

    function render() {
      modal.innerHTML = '';
      const startup = activeGameState?.startup || {};
      const benches = startup.workbenches || startup.benches || [];
      const bench = benches[slotIdx] || null;
      const bucks = Math.floor(Number(activeGameState?.bucks) || 0);
      const isFree = activeGameState?.mode === 'free';

      // Header
      const header = document.createElement('div');
      header.className = 'sv-modal-header';
      header.innerHTML = `
        <div>
          <h2 class="sv-modal-title">${t('dialogue.workbench-header')} ${slotIdx + 1} · ${escapeHtml(startup.startupName || 'Studio HQ')}</h2>
          <div class="sv-modal-sub">${t('dialogue.workbench-sub')}</div>
        </div>
      `;

      const rightCtrl = document.createElement('div');
      rightCtrl.style.display = 'flex';
      rightCtrl.style.alignItems = 'center';
      rightCtrl.style.gap = '8px';

      const wallet = document.createElement('div');
      wallet.className = 'sv-shop-wallet';
      wallet.textContent = `🐻 ${formatKoruny(bucks)}`;

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'sv-close-btn';
      closeBtn.setAttribute('aria-label', t('dialogue.close-workbench'));
      closeBtn.textContent = '✕';
      closeBtn.addEventListener('click', () => {
        close(true);
        cb.onClose?.();
      });

      rightCtrl.appendChild(wallet);
      rightCtrl.appendChild(closeBtn);
      header.appendChild(rightCtrl);
      modal.appendChild(header);

      if (statusMessage) {
        const msg = document.createElement('div');
        msg.className = 'sv-booth-review';
        msg.style.color = statusIsError ? '#9e2424' : '#1f5c23';
        msg.style.borderColor = statusIsError ? '#9e2424' : '#2d7a36';
        msg.textContent = statusMessage;
        modal.appendChild(msg);
      }

      if (bench && bench.blueprintId && BLUEPRINTS[bench.blueprintId]) {
        // Active Workbench View
        const bp = BLUEPRINTS[bench.blueprintId];
        const done = Number(bench.daysDone ?? bench.progress) || 0;
        const req = Math.max(1, Number(bench.daysRequired ?? bp.buildDays) || 1);
        const pct = Math.min(100, Math.round((done / req) * 100));
        const stars = Number(bench.quality ?? bench.stars) || 1;
        const isReady = Boolean(bench.ready || done >= req);
        const estRaw = computeProductPrice(activeGameState, bp.id, stars, 'raw');
        const estBoxed = computeProductPrice(activeGameState, bp.id, stars, 'boxed');

        const activeCard = document.createElement('div');
        activeCard.className = 'sv-inset-box sv-active-slot-card';

        const iconBox = document.createElement('div');
        iconBox.className = 'sv-shop-icon-box';
        iconBox.style.width = '60px';
        iconBox.style.height = '60px';
        const c = document.createElement('canvas');
        c.className = 'sv-pixel';
        c.width = 48;
        c.height = 48;
        c.style.width = '48px';
        c.style.height = '48px';
        drawItemIconToCanvas(c, bp.icon || bp.id);
        iconBox.appendChild(c);

        const info = document.createElement('div');
        info.style.display = 'flex';
        info.style.flexDirection = 'column';
        info.style.gap = '6px';
        info.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;">
            <strong style="font-family:var(--font-pixel);font-size:13px;color:var(--cal-blue);">${escapeHtml(blueprintName(bp))}</strong>
            ${renderStarBadgeHTML(stars)}
          </div>
          <div style="font-size:12.5px;color:var(--sv-ink-muted);">${escapeHtml(blueprintTagline(bp))}</div>
          <div class="sv-progress-bar"><div class="sv-progress-fill" style="width:${pct}%"></div></div>
          <div style="display:flex;justify-content:space-between;font-family:var(--font-pixel);font-size:9.5px;color:var(--sv-ink);">
            <span>${isReady ? t('dialogue.workbench-ready') : t('dialogue.workbench.build-progress').replace('{done}', String(done)).replace('{req}', String(req))}</span>
            <span>${t('dialogue.price-est')}${escapeHtml(formatKoruny(estRaw))} ${t('dialogue.raw-arrow')} ${escapeHtml(formatKoruny(estBoxed))} ${t('dialogue.boxed-label')}</span>
          </div>
        `;

        activeCard.appendChild(iconBox);
        activeCard.appendChild(info);
        modal.appendChild(activeCard);

        const actions = document.createElement('div');
        actions.className = 'sv-dialogue-actions';
        actions.style.justifyContent = 'space-between';

        const leftBtns = document.createElement('div');
        leftBtns.className = 'sv-dialogue-actions';

        if (isReady) {
          const harvestBtn = document.createElement('button');
          harvestBtn.type = 'button';
          harvestBtn.className = 'sv-btn sv-btn-gold';
          harvestBtn.textContent = t('dialogue.harvest');
          harvestBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const res = cb.onHarvest?.(slotIdx);
            if (res && typeof res === 'object') {
              statusIsError = !res.ok;
              statusMessage = res.toast || res.reason || t('dialogue.workbench.harvest-fallback');
            }
            render();
          });
          leftBtns.appendChild(harvestBtn);
        } else {
          const tinkerBtn = document.createElement('button');
          tinkerBtn.type = 'button';
          tinkerBtn.className = 'sv-btn sv-btn-gold';
          tinkerBtn.disabled = Boolean(bench.tinkeredToday);
          tinkerBtn.textContent = bench.tinkeredToday
            ? t('dialogue.workbench.tinkered-today')
            : t('dialogue.workbench.tinker-today');
          tinkerBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const res = cb.onTinker?.(slotIdx);
            if (res && typeof res === 'object') {
              statusIsError = !res.ok;
              statusMessage = res.toast || res.reason || t('dialogue.workbench.tinker-fallback');
            }
            render();
          });
          leftBtns.appendChild(tinkerBtn);
        }

        if (startup.sweepUnlocked && typeof cb.onSweepAll === 'function') {
          const sweepBtn = document.createElement('button');
          sweepBtn.type = 'button';
          sweepBtn.className = 'sv-btn sv-btn-blue sv-btn-sm';
          sweepBtn.textContent = t('dialogue.sweep-all');
          sweepBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const res = cb.onSweepAll?.();
            if (res && typeof res === 'object') {
              statusIsError = !res.ok;
              statusMessage = res.toast || res.reason || t('dialogue.workbench.sweep-fallback');
            }
            render();
          });
          leftBtns.appendChild(sweepBtn);
        }

        actions.appendChild(leftBtns);
        modal.appendChild(actions);
      } else {
        // Blueprint Picker Grid
        const topBar = document.createElement('div');
        topBar.style.display = 'flex';
        topBar.style.alignItems = 'center';
        topBar.style.justifyContent = 'space-between';
        topBar.style.flexWrap = 'wrap';
        topBar.style.gap = '8px';

        const label = document.createElement('div');
        label.className = 'sv-field-label';
        const blueprints = getUnlockedBlueprints(activeGameState);
        label.textContent = t('dialogue.blueprints-unlocked').replace('{n}', `${blueprints.length} / ${Object.keys(BLUEPRINTS).length}`);
        topBar.appendChild(label);

        if (startup.sweepUnlocked && typeof cb.onSweepAll === 'function') {
          const sweepBtn = document.createElement('button');
          sweepBtn.type = 'button';
          sweepBtn.className = 'sv-btn sv-btn-blue sv-btn-sm';
          sweepBtn.textContent = t('dialogue.sweep-all');
          sweepBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const res = cb.onSweepAll?.();
            if (res && typeof res === 'object') {
              statusIsError = !res.ok;
              statusMessage = res.toast || res.reason || t('dialogue.workbench.sweep-fallback-again');
            }
            render();
          });
          topBar.appendChild(sweepBtn);
        }

        modal.appendChild(topBar);

        const grid = document.createElement('div');
        grid.className = 'sv-blueprint-grid sv-scroll';

        for (const bp of blueprints) {
          const estMin = computeProductPrice(activeGameState, bp.id, 1, 'raw');
          const estMax = computeProductPrice(activeGameState, bp.id, 4, 'boxed');
          const canAfford = isFree || bucks >= (bp.cost || 0);

          const card = document.createElement('div');
          card.className = 'sv-inset-box sv-blueprint-card';

          const top = document.createElement('div');
          top.className = 'sv-blueprint-top';

          const iBox = document.createElement('div');
          iBox.className = 'sv-shop-icon-box';
          const ic = document.createElement('canvas');
          ic.className = 'sv-item-canvas sv-pixel';
          ic.width = 32;
          ic.height = 32;
          drawItemIconToCanvas(ic, bp.icon || bp.id);
          iBox.appendChild(ic);

          const titleWrap = document.createElement('div');
          titleWrap.innerHTML = `
            <div class="sv-shop-item-name" style="font-size:13.5px;">${escapeHtml(blueprintName(bp))}</div>
            <div style="font-size:11px;color:var(--sv-ink-muted);margin-top:2px;">${escapeHtml(blueprintTagline(bp))}</div>
          `;
          top.appendChild(iBox);
          top.appendChild(titleWrap);

          const tags = document.createElement('div');
          tags.className = 'sv-buff-tags';
          tags.innerHTML = `
            <span class="sv-buff-tag gpa">⏱ ${bp.buildDays}${t('dialogue.build-days')}</span>
            <span class="sv-buff-tag vibe">${t('dialogue.cost-label')} ${escapeHtml(formatKoruny(bp.cost))}</span>
            <span class="sv-buff-tag energy">${t('dialogue.sells-label')} ${escapeHtml(formatKoruny(estMin))}–${escapeHtml(formatKoruny(estMax))}</span>
          `;

          const startBtn = document.createElement('button');
          startBtn.type = 'button';
          startBtn.className = 'sv-btn sv-btn-gold sv-btn-sm';
          startBtn.disabled = !canAfford;
          startBtn.textContent = canAfford ? t('dialogue.workbench.start-build').replace('{cost}', formatKoruny(bp.cost)) : t('dialogue.workbench.need').replace('{cost}', formatKoruny(bp.cost));
          startBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const res = cb.onStartProject?.(slotIdx, bp.id);
            if (res && typeof res === 'object') {
              statusIsError = !res.ok;
              statusMessage = res.toast || res.reason || t('dialogue.blueprint.started').replace('{name}', blueprintName(bp));
            }
            render();
          });

          card.appendChild(top);
          card.appendChild(tags);
          card.appendChild(startBtn);
          grid.appendChild(card);
        }

        modal.appendChild(grid);
      }
    }

    render();
  }

  // --------------------------------------------------------------------------
  // 7. Refiner Modal — 3D Printer (×2.4) & Packaging Desk (×3.4)
  // --------------------------------------------------------------------------
  function openRefinerModal(stationKind, gameState, modalCallbacks = {}) {
    stopTypewriter();
    activeStoryFinish = null;
    open = true;
    activeMode = 'refiner';
    activeGameState = gameState || {};

    const kind = stationKind === 'packaging' || stationKind === 'station_packaging' ? 'packaging' : 'printer';
    const isPrinter = kind === 'printer';
    const targetRef = isPrinter ? 'polished' : 'boxed';
    const cb = { ...callbacks, ...modalCallbacks };

    let statusMessage = '';
    let statusIsError = false;

    root.innerHTML = '';
    root.classList.remove('hidden');
    document.body?.classList.remove('sv-dialogue-open');

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) {
        close(true);
        cb.onClose?.();
      }
    });

    const modal = document.createElement('div');
    modal.className = 'sv-panel sv-refiner-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', t(isPrinter ? 'interior.station.station_3d_printer.name' : 'interior.station.station_packaging.name'));
    backdrop.appendChild(modal);
    root.appendChild(backdrop);

    function render() {
      modal.innerHTML = '';
      const startup = activeGameState?.startup || {};
      const activeSlot = startup.refiners?.[kind] || null;
      const stationProduct = activeSlot?.product || (activeSlot?.blueprintId ? activeSlot : null);
      const inventory = Array.isArray(startup.inventory) ? startup.inventory : [];

      const header = document.createElement('div');
      header.className = 'sv-modal-header';
      const stationNameKey = isPrinter ? 'interior.station.station_3d_printer.name' : 'interior.station.station_packaging.name';
      const stationDescKey = isPrinter ? 'interior.station.station_3d_printer.desc' : 'interior.station.station_packaging.desc';
      const titleKey = isPrinter ? 'refiner.printer.title' : 'refiner.packaging.title';
      header.innerHTML = `
        <div>
          <h2 class="sv-modal-title">${t(titleKey).replace('{name}', t(stationNameKey))}</h2>
          <div class="sv-modal-sub">${t(stationDescKey)}</div>
        </div>
      `;

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'sv-close-btn';
      closeBtn.setAttribute('aria-label', t('dialogue.close-refiner'));
      closeBtn.textContent = '✕';
      closeBtn.addEventListener('click', () => {
        close(true);
        cb.onClose?.();
      });
      header.appendChild(closeBtn);
      modal.appendChild(header);

      if (statusMessage) {
        const msg = document.createElement('div');
        msg.className = 'sv-booth-review';
        msg.style.color = statusIsError ? '#9e2424' : '#1f5c23';
        msg.textContent = statusMessage;
        modal.appendChild(msg);
      }

      if (stationProduct) {
        const prod = stationProduct;
        const bp = BLUEPRINTS[prod.blueprintId] || {};
        const prodQuality = prod.quality || prod.stars || 1;
        const prodStage = prod.refinedStage || prod.refinement || targetRef;
        const val = computeProductPrice(activeGameState, prod, prodQuality, prodStage);

        const readyCard = document.createElement('div');
        readyCard.className = 'sv-inset-box sv-active-slot-card';

        const iconBox = document.createElement('div');
        iconBox.className = 'sv-shop-icon-box';
        iconBox.style.width = '60px';
        iconBox.style.height = '60px';
        const c = document.createElement('canvas');
        c.className = 'sv-pixel';
        c.width = 48;
        c.height = 48;
        c.style.width = '48px';
        c.style.height = '48px';
        drawItemIconToCanvas(c, bp.icon || prod.blueprintId);
        iconBox.appendChild(c);

        const info = document.createElement('div');
        info.style.display = 'flex';
        info.style.flexDirection = 'column';
        info.style.gap = '6px';
        info.innerHTML = `
          <div style="font-family:var(--font-pixel);font-size:13px;color:var(--cal-blue);">✨ ${escapeHtml(prod.name || bp.name || t('refiner.ready.fallback'))}</div>
          <div class="sv-buff-tags">
            ${renderStarBadgeHTML(prodQuality)}
            ${renderRefineBadgeHTML(prodStage)}
            <span class="sv-buff-tag energy">${t('dialogue.booth-value')} ${escapeHtml(formatKoruny(val))}</span>
          </div>
        `;

        const collectBtn = document.createElement('button');
        collectBtn.type = 'button';
        collectBtn.className = 'sv-btn sv-btn-gold';
        collectBtn.textContent = t('dialogue.collect-refined');
        collectBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const res = cb.onCollect?.(kind);
          if (res && typeof res === 'object') {
            statusIsError = !res.ok;
            statusMessage = res.toast || res.reason || t('refiner.collect.fallback');
          }
          render();
        });
        info.appendChild(collectBtn);

        readyCard.appendChild(iconBox);
        readyCard.appendChild(info);
        modal.appendChild(readyCard);
        return;
      }

      // Eligible items from inventory
      const eligible = inventory
        .map((prod, idx) => ({ prod, idx }))
        .filter(({ prod }) => {
          const ref = prod.refinedStage || prod.refinement || 'raw';
          if (isPrinter) return ref === 'raw';
          return ref !== 'boxed';
        });

      const listEl = document.createElement('div');
      listEl.className = 'sv-shop-list sv-scroll';

      if (eligible.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'sv-inset-box';
        empty.style.padding = '16px';
        empty.style.textAlign = 'center';
        empty.innerHTML = `
          <div style="font-family:var(--font-pixel);font-size:11px;color:var(--cal-blue);margin-bottom:6px;">${t('dialogue.no-inventory')}</div>
          <div style="font-size:13px;color:var(--sv-ink-muted);">${
            t(isPrinter ? 'refiner.printer.empty' : 'refiner.packaging.empty')
          }</div>
        `;
        listEl.appendChild(empty);
      } else {
        for (const { prod, idx } of eligible) {
          const bp = BLUEPRINTS[prod.blueprintId] || {};
          const prodQuality = prod.quality || prod.stars || 1;
          const prodStage = prod.refinedStage || prod.refinement || 'raw';
          const beforeVal = computeProductPrice(activeGameState, prod, prodQuality, prodStage);
          const afterVal = computeProductPrice(activeGameState, prod, prodQuality, targetRef);

          const row = document.createElement('div');
          row.className = 'sv-inset-box sv-shop-row';

          const iconWrap = document.createElement('div');
          iconWrap.className = 'sv-shop-icon-box';
          const ic = document.createElement('canvas');
          ic.className = 'sv-item-canvas sv-pixel';
          ic.width = 32;
          ic.height = 32;
          drawItemIconToCanvas(ic, bp.icon || prod.blueprintId);
          iconWrap.appendChild(ic);

          const infoCol = document.createElement('div');
          infoCol.innerHTML = `
            <div class="sv-shop-item-name">${escapeHtml(prod.name || bp.name || prod.blueprintId)}</div>
            <div class="sv-buff-tags">
              ${renderStarBadgeHTML(prodQuality)}
              ${renderRefineBadgeHTML(prodStage)}
              <span class="sv-buff-tag energy">${escapeHtml(formatKoruny(beforeVal))} → ${escapeHtml(formatKoruny(afterVal))} (+${escapeHtml(formatKoruny(Math.max(0, afterVal - beforeVal)))})</span>
            </div>
          `;

          const btnCol = document.createElement('div');
          btnCol.className = 'sv-shop-buy-col';
          const refBtn = document.createElement('button');
          refBtn.type = 'button';
          refBtn.className = 'sv-btn sv-btn-gold sv-btn-sm';
          refBtn.textContent = t(isPrinter ? 'refiner.button.polish' : 'refiner.button.box');
          refBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const res = cb.onStartRefine?.(kind, idx);
            if (res && typeof res === 'object') {
              statusIsError = !res.ok;
              statusMessage = res.toast || res.reason || t('refiner.start.fallback');
            }
            render();
          });
          btnCol.appendChild(refBtn);

          row.appendChild(iconWrap);
          row.appendChild(infoCol);
          row.appendChild(btnCol);
          listEl.appendChild(row);
        }
      }

      modal.appendChild(listEl);
    }

    render();
  }

  // --------------------------------------------------------------------------
  // 8. Sproul Plaza Pop-Up Launch Booth Modal
  // --------------------------------------------------------------------------
  function openLaunchBoothModal(gameState, modalCallbacks = {}) {
    stopTypewriter();
    activeStoryFinish = null;
    open = true;
    activeMode = 'booth';
    activeGameState = gameState || {};

    const cb = { ...callbacks, ...modalCallbacks };
    let lastQuote = '';
    let lastStatus = '';

    root.innerHTML = '';
    root.classList.remove('hidden');
    document.body?.classList.remove('sv-dialogue-open');

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) {
        close(true);
        cb.onClose?.();
      }
    });

    const modal = document.createElement('div');
    modal.className = 'sv-panel sv-booth-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', t('dialogue.booth-label'));
    backdrop.appendChild(modal);
    root.appendChild(backdrop);

    const tierLabels = {
      1: `Tier 1 · ${t('dialogue.tier.table')}`,
      2: `Tier 2 · ${t('dialogue.tier.awning')}`,
      3: `Tier 3 · ${t('dialogue.tier.branding')}`,
    };

    function render() {
      modal.innerHTML = '';
      const startup = activeGameState?.startup || {};
      const inventory = Array.isArray(startup.inventory) ? startup.inventory : [];
      const bucks = Math.floor(Number(activeGameState?.bucks) || 0);
      const valuation = Math.floor(Number(startup.valuation) || 500);
      const boothTier = startup.boothTier || 1;

      const header = document.createElement('div');
      header.className = 'sv-modal-header';
      header.innerHTML = `
        <div>
          <h2 class="sv-modal-title">🎪 ${escapeHtml(startup.startupName || 'Dejvice Startup')} ${t('dialogue.booth-title')}</h2>
          <div class="sv-modal-sub">${escapeHtml(tierLabels[boothTier] || tierLabels[1])} ${t('dialogue.booth-plaza')}</div>
        </div>
      `;

      const rightCtrl = document.createElement('div');
      rightCtrl.style.display = 'flex';
      rightCtrl.style.alignItems = 'center';
      rightCtrl.style.gap = '8px';

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'sv-close-btn';
      closeBtn.setAttribute('aria-label', t('dialogue.close-booth'));
      closeBtn.textContent = '✕';
      closeBtn.addEventListener('click', () => {
        close(true);
        cb.onClose?.();
      });

      rightCtrl.appendChild(closeBtn);
      header.appendChild(rightCtrl);
      modal.appendChild(header);

      // Live Wallet & Valuation Bar
      const statsBar = document.createElement('div');
      statsBar.className = 'sv-booth-stats-bar';
      statsBar.innerHTML = `
        <span class="sv-shop-wallet">🐻 ${escapeHtml(formatKoruny(bucks))} ${t('dialogue.bucks-label')}</span>
        <span class="sv-buff-tag gpa">📈 ${t('dialogue.valuation')}: ${escapeHtml(formatKoruny(valuation))}</span>
        <span class="sv-buff-tag vibe">🛍️ ${t('dialogue.shipped')}: ${startup.unitsSold || 0}</span>
        <span class="sv-buff-tag energy">💰 ${t('dialogue.total-rev')}: ${escapeHtml(formatKoruny(startup.totalRevenue || 0))}</span>
      `;
      modal.appendChild(statsBar);

      if (lastQuote || lastStatus) {
        const reviewBox = document.createElement('div');
        reviewBox.className = 'sv-booth-review';
        reviewBox.innerHTML = `${lastQuote ? `💬 <em>"${escapeHtml(lastQuote)}"</em>` : ''}${
          lastStatus ? `<div style="font-size:12px;color:#1f5c23;margin-top:3px;">${escapeHtml(lastStatus)}</div>` : ''
        }`;
        modal.appendChild(reviewBox);
      }

      const listEl = document.createElement('div');
      listEl.className = 'sv-shop-list sv-scroll';

      if (inventory.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'sv-inset-box';
        empty.style.padding = '18px';
        empty.style.textAlign = 'center';
        empty.innerHTML = `
          <div style="font-family:var(--font-pixel);font-size:11.5px;color:var(--cal-blue);margin-bottom:6px;">${t('dialogue.booth-empty')}</div>
          <div style="font-size:13px;color:var(--sv-ink-muted);line-height:1.4;">
            ${t('dialogue.booth-empty-sub')}
          </div>
        `;
        listEl.appendChild(empty);
      } else {
        inventory.forEach((prod, idx) => {
          const bp = BLUEPRINTS[prod.blueprintId] || {};
          const price = computeProductPrice(activeGameState, prod);

          const row = document.createElement('div');
          row.className = 'sv-inset-box sv-shop-row';

          const iconWrap = document.createElement('div');
          iconWrap.className = 'sv-shop-icon-box';
          const ic = document.createElement('canvas');
          ic.className = 'sv-item-canvas sv-pixel';
          ic.width = 32;
          ic.height = 32;
          drawItemIconToCanvas(ic, bp.icon || prod.blueprintId);
          iconWrap.appendChild(ic);

          const prodQuality = prod.quality || prod.stars || 1;
          const prodStage = prod.refinedStage || prod.refinement || 'raw';
          const infoCol = document.createElement('div');
          infoCol.innerHTML = `
            <div class="sv-shop-item-name">${escapeHtml(prod.name || bp.name || prod.blueprintId)}</div>
            <div class="sv-buff-tags">
              ${renderStarBadgeHTML(prodQuality)}
              ${renderRefineBadgeHTML(prodStage)}
            </div>
          `;

          const sellCol = document.createElement('div');
          sellCol.className = 'sv-shop-buy-col';
          const priceEl = document.createElement('div');
          priceEl.className = 'sv-price-tag';
          priceEl.textContent = `+${formatKoruny(price)}`;

          const sellBtn = document.createElement('button');
          sellBtn.type = 'button';
          sellBtn.className = 'sv-btn sv-btn-gold sv-btn-sm';
          sellBtn.textContent = t('dialogue.sell-spaul');
          sellBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const res = cb.onSellProduct?.(idx);
            if (res && typeof res === 'object') {
              lastQuote = res.quote || t('dialogue.booth.quote-fallback');
              lastStatus = res.toast || t('dialogue.booth.status-fallback').replace('{price}', price);
            }
            render();
          });

          sellCol.appendChild(priceEl);
          sellCol.appendChild(sellBtn);

          row.appendChild(iconWrap);
          row.appendChild(infoCol);
          row.appendChild(sellCol);
          listEl.appendChild(row);
        });
      }

      modal.appendChild(listEl);
    }

    render();
  }

  // --------------------------------------------------------------------------
  // 9. Dorm / Studio HQ Door Entry Modal (Step Inside Studio vs. Sleep)
  // --------------------------------------------------------------------------
  function openDormEntryModal(dormName, gameState, modalCallbacks = {}) {
    stopTypewriter();
    activeStoryFinish = null;
    open = true;
    activeMode = 'dorm';
    activeGameState = gameState || {};
    const cb = { ...callbacks, ...modalCallbacks };

    const startup = activeGameState?.startup || {};
    const tier = startup.hqTier || 1;
    const tierDescriptions = {
      1: t('dorm.tier-desc.1'),
      2: t('dorm.tier-desc.2'),
      3: t('dorm.tier-desc.3'),
    };

    root.innerHTML = '';
    root.classList.remove('hidden');
    document.body?.classList.remove('sv-dialogue-open');

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) {
        close(true);
        cb.onClose?.();
      }
    });

    const modal = document.createElement('div');
    modal.className = 'sv-panel sv-dorm-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', dormName || 'Studio HQ Entrance');

    const header = document.createElement('div');
    header.className = 'sv-modal-header';
    header.innerHTML = `
      <div>
        <h2 class="sv-modal-title">🏠 ${escapeHtml(dormName || 'Residence Hall')}</h2>
        <div class="sv-modal-sub">${escapeHtml(startup.startupName || 'Dejvice Startup')}</div>
      </div>
    `;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sv-close-btn';
    closeBtn.setAttribute('aria-label', t('dialogue.close-generic'));
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => {
      close(true);
      cb.onClose?.();
    });
    header.appendChild(closeBtn);

    const preview = document.createElement('div');
    preview.className = 'sv-inset-box';
    preview.style.padding = '11px 13px';
    preview.innerHTML = `
      <div style="font-family:var(--font-pixel);font-size:10px;color:var(--cal-blue);margin-bottom:4px;">${t('dialogue.studio-hq-tag')}</div>
      <div style="font-size:13.5px;font-weight:600;color:var(--sv-ink);">${escapeHtml(tierDescriptions[tier] || tierDescriptions[1])}</div>
      <div style="font-size:12px;color:var(--sv-ink-muted);margin-top:4px;">${t('dialogue.studio-sub')}</div>
    `;

    const choices = document.createElement('div');
    choices.className = 'sv-dorm-choices';

    const enterBtn = document.createElement('button');
    enterBtn.type = 'button';
    enterBtn.className = 'sv-btn sv-btn-gold';
    enterBtn.textContent = t('dialogue.step-inside-studio');
    enterBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      close(true);
      cb.onEnterStudio?.();
    });

    const sleepBtn = document.createElement('button');
    sleepBtn.type = 'button';
    sleepBtn.className = 'sv-btn sv-btn-blue';
    sleepBtn.textContent = t('dialogue.sleep-until-morning');
    sleepBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      close(true);
      if (typeof cb.onSleep === 'function') cb.onSleep();
      else callbacks.onSleepConfirm?.();
    });

    choices.appendChild(enterBtn);
    choices.appendChild(sleepBtn);

    modal.appendChild(header);
    modal.appendChild(preview);
    modal.appendChild(choices);
    backdrop.appendChild(modal);
    root.appendChild(backdrop);
  }

  // --------------------------------------------------------------------------
  // 10. Interactive 3-Question Startup Pitch Modal (Angels / Shop / Demo Day)
  // --------------------------------------------------------------------------
  function openPitchModal(pitchData, gameState, modalCallbacks = {}) {
    if (!pitchData) return;
    runActiveCleanup();
    stopTypewriter();
    activeStoryFinish = null;
    open = true;
    activeMode = 'pitch';
    activeGameState = gameState || {};

    const cb = { ...callbacks, ...modalCallbacks };
    const questions = Array.isArray(pitchData.questions) ? pitchData.questions : [];
    const maxScore = Math.max(1, questions.length * 2);
    let qIdx = 0;
    let totalScore = 0;
    let lastReaction = '';
    let lastChoiceScore = null;
    let finishedResult = null;

    root.innerHTML = '';
    root.classList.remove('hidden');
    document.body?.classList.remove('sv-dialogue-open');

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) {
        close(true);
        cb.onClose?.();
      }
    });

    const modal = document.createElement('div');
    modal.className = 'sv-panel sv-pitch-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', pitchData.title || 'Startup Pitch Round');
    backdrop.appendChild(modal);
    root.appendChild(backdrop);

    function render() {
      modal.innerHTML = '';
      const startup = activeGameState?.startup || {};
      const hypePct = Math.min(100, Math.round((totalScore / maxScore) * 100));

      const ribbon = document.createElement('div');
      ribbon.className = 'sv-story-ribbon';
      ribbon.innerHTML = `
        <div>
          <div class="sv-story-chapter">🎤 ${t('dialogue.pitch-chapter')} · ${escapeHtml(startup.startupName || 'Dejvice Startup')}</div>
          <div class="sv-story-title">${escapeHtml(pitchData.title || 'Startup Pitch')}</div>
        </div>
      `;
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'sv-close-btn';
      closeBtn.textContent = '✕';
      closeBtn.addEventListener('click', () => {
        close(true);
        cb.onClose?.();
      });
      ribbon.appendChild(closeBtn);
      modal.appendChild(ribbon);

      // Judge Hype Meter
      const meterWrap = document.createElement('div');
      meterWrap.innerHTML = `
        <div style="display:flex;justify-content:space-between;font-family:var(--font-pixel);font-size:9.5px;margin-bottom:4px;">
          <span>🔥 ${t('dialogue.pitch-meter')}</span>
          <span>${totalScore} / ${maxScore} ${t('dialogue.pitch-pts')} · ${t('dialogue.pitch-prize')} ${escapeHtml(formatKoruny(pitchData.rewardBucks || 160))}</span>
        </div>
        <div class="sv-hype-meter-track"><div class="sv-hype-meter-fill" style="width:${hypePct}%"></div></div>
      `;
      modal.appendChild(meterWrap);

      // Portrait + Current Question or Results
      const bodyGrid = document.createElement('div');
      bodyGrid.className = 'sv-story-body-grid';

      const speakerCol = document.createElement('div');
      speakerCol.className = 'sv-inset-box sv-story-speaker';
      const frame = document.createElement('div');
      frame.className = 'sv-portrait-frame';
      const pCanvas = document.createElement('canvas');
      pCanvas.className = 'sv-portrait-canvas sv-pixel';
      pCanvas.width = 96;
      pCanvas.height = 96;
      const judgeMood =
        finishedResult
          ? finishedResult.won
            ? 'happy'
            : 'shocked'
          : lastChoiceScore === 2
            ? 'happy'
            : lastChoiceScore === 0
              ? 'shocked'
              : 'smug';
      renderSpeakerPortrait(pCanvas, pitchData.speakerId || 'ethan-patel', judgeMood, pitchData.appearance || null);
      frame.appendChild(pCanvas);
      const sMeta = document.createElement('div');
      sMeta.innerHTML = `
        <div class="sv-npc-name">${escapeHtml(pitchData.speakerName || 'Cal Judges')}</div>
        <div class="sv-npc-meta">${finishedResult ? 'Final Verdict' : `Question ${Math.min(qIdx + 1, questions.length)} / ${questions.length}`}</div>
      `;
      speakerCol.appendChild(frame);
      speakerCol.appendChild(sMeta);

      const contentCol = document.createElement('div');
      contentCol.style.display = 'flex';
      contentCol.style.flexDirection = 'column';
      contentCol.style.gap = '10px';

      if (finishedResult) {
        const resBox = document.createElement('div');
        resBox.className = 'sv-inset-box sv-story-narrative';
        resBox.innerHTML = `
          <div style="font-family:var(--font-pixel);font-size:13px;color:${finishedResult.won ? '#24662c' : 'var(--cal-blue)'};margin-bottom:8px;">
            ${finishedResult.won ? t('dialogue.pitch-final.won') : t('dialogue.pitch-final.practice')}
          </div>
          <div style="font-size:14px;line-height:1.45;">${escapeHtml(finishedResult.summary || '')}</div>
          <div class="sv-buff-tags" style="margin-top:10px;">
            <span class="sv-buff-tag energy">+${escapeHtml(formatKoruny(finishedResult.bucksEarned || 0))} ${t('dialogue.bear-bucks')}</span>
            ${finishedResult.valuationGain ? `<span class="sv-buff-tag vibe">+${escapeHtml(formatKoruny(finishedResult.valuationGain))} Valuation</span>` : ''}
            <span class="sv-buff-tag gpa">+${finishedResult.xpEarned || 0} ${t('dialogue.founder-xp')}</span>
          </div>
        `;
        contentCol.appendChild(resBox);

        const doneBtn = document.createElement('button');
        doneBtn.type = 'button';
        doneBtn.className = 'sv-btn sv-btn-gold';
        doneBtn.textContent = t('dialogue.awesome-back-home');
        doneBtn.addEventListener('click', () => {
          close(true);
          cb.onClose?.();
        });
        contentCol.appendChild(doneBtn);
      } else if (lastReaction) {
        const reactBox = document.createElement('div');
        reactBox.className = 'sv-inset-box sv-story-narrative';
        const scoreTag =
          lastChoiceScore === 2
            ? '⭐ +2 Hype! Nailed It!'
            : lastChoiceScore === 1
              ? '👍 +1 Hype! Solid Answer!'
              : '😅 +0 Hype — Tough Crowd!';
        reactBox.innerHTML = `
          <div style="font-family:var(--font-pixel);font-size:11px;color:var(--cal-blue);margin-bottom:6px;">${scoreTag}</div>
          <div>${escapeHtml(lastReaction)}</div>
        `;
        contentCol.appendChild(reactBox);

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'sv-btn sv-btn-gold';
        nextBtn.textContent = qIdx + 1 >= questions.length ? '🏆 See Judges\' Verdict!' : 'Next Question →';
        nextBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          lastReaction = '';
          lastChoiceScore = null;
          qIdx += 1;
          if (qIdx >= questions.length) {
            const evalRes = cb.onComplete?.(pitchData.id, totalScore);
            finishedResult = evalRes || {
              won: totalScore >= 3,
              bucksEarned: totalScore >= 3 ? pitchData.rewardBucks || 160 : 25,
              valuationGain: totalScore >= 3 ? pitchData.valuationBonus || 1500 : 0,
              xpEarned: pitchData.xpReward || 40,
              summary:
                totalScore >= 3
                  ? `Funded! You scored ${totalScore}/${maxScore}!`
                  : `Scored ${totalScore}/${maxScore} — try again anytime!`,
            };
          }
          render();
        });
        contentCol.appendChild(nextBtn);
      } else {
        const q = questions[qIdx];
        const qBox = document.createElement('div');
        qBox.className = 'sv-inset-box sv-story-narrative';
        qBox.style.minHeight = '76px';
        qBox.textContent = q?.prompt || '';
        contentCol.appendChild(qBox);

        const choicesWrap = document.createElement('div');
        choicesWrap.className = 'sv-pitch-choices';
        for (const ch of q?.choices || []) {
          const cBtn = document.createElement('button');
          cBtn.type = 'button';
          cBtn.className = 'sv-btn sv-pitch-choice-btn';
          cBtn.textContent = `▸ ${ch.text}`;
          cBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const pts = Number(ch.score) || 0;
            totalScore += pts;
            lastChoiceScore = pts;
            lastReaction = ch.reaction || 'Interesting point!';
            render();
          });
          choicesWrap.appendChild(cBtn);
        }
        contentCol.appendChild(choicesWrap);
      }

      bodyGrid.appendChild(speakerCol);
      bodyGrid.appendChild(contentCol);
      modal.appendChild(bodyGrid);
    }

    render();
  }

  // --------------------------------------------------------------------------
  // 11. Online Multiplayer Lobby & Campus Events Board Modal
  // --------------------------------------------------------------------------
  function openOnlineLobbyModal(arena, gameState, modalCallbacks = {}) {
    runActiveCleanup();
    stopTypewriter();
    activeStoryFinish = null;
    open = true;
    activeMode = 'lobby';
    activeGameState = gameState || {};
    const cb = { ...callbacks, ...modalCallbacks };

    root.innerHTML = '';
    root.classList.remove('hidden');
    document.body?.classList.remove('sv-dialogue-open');

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) {
        close(true);
        cb.onClose?.();
      }
    });

    const modal = document.createElement('div');
    modal.className = 'sv-panel sv-lobby-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', t('dialogue.arena-label'));

    const roomCode = arena?.getRoomCode?.() || 'DJV-1868';
    const shareUrl = arena?.getShareUrl?.() || (typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}?room=${roomCode}` : '');
    const peersCount = Array.isArray(arena?.getPeers?.()) ? arena.getPeers().length : 0;
    const matchState = arena?.getMatchState?.() || null;

    const header = document.createElement('div');
    header.className = 'sv-modal-header';
    header.innerHTML = `
      <div>
        <h2 class="sv-modal-title">🎮 ${t('dialogue.arena-title')}</h2>
        <div class="sv-modal-sub">${t('dialogue.arena-sub')}</div>
      </div>
    `;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sv-close-btn';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => {
      close(true);
      cb.onClose?.();
    });
    header.appendChild(closeBtn);
    modal.appendChild(header);

    // Live Room Invite Strip
    const roomStrip = document.createElement('div');
    roomStrip.className = 'sv-room-strip';
    roomStrip.innerHTML = `
      <div>
        <div style="font-family:var(--font-pixel);font-size:9px;color:var(--cal-gold-bright);">${t('dialogue.arena-room-live')} · ${peersCount + 1} ${t('dialogue.arena-in-arena')}</div>
        <div style="font-family:var(--font-pixel);font-size:13px;margin-top:2px;">${escapeHtml(roomCode)}</div>
      </div>
    `;
    const roomBtns = document.createElement('div');
    roomBtns.style.display = 'flex';
    roomBtns.style.gap = '6px';
    roomBtns.style.flexWrap = 'wrap';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'sv-btn sv-btn-gold sv-btn-sm';
    copyBtn.textContent = t('dialogue.copy-invite');
    copyBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(shareUrl);
        copyBtn.textContent = t('dialogue.link-copied');
      } catch {
        copyBtn.textContent = t('dialogue.room-colon').replace('{code}', roomCode);
      }
      cb.onCopyInvite?.(shareUrl);
    });
    roomBtns.appendChild(copyBtn);

    if (matchState?.active) {
      const stopBtn = document.createElement('button');
      stopBtn.type = 'button';
      stopBtn.className = 'sv-btn sv-btn-wood sv-btn-sm';
      stopBtn.textContent = t('dialogue.end-match');
      stopBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        close(true);
        cb.onStopMatch?.();
      });
      roomBtns.appendChild(stopBtn);
    }

    roomStrip.appendChild(roomBtns);
    modal.appendChild(roomStrip);

    // Cards Grid
    const grid = document.createElement('div');
    grid.className = 'sv-lobby-grid sv-scroll';

    const cardSpecs = [
      {
        icon: '🏷️',
        title: t('dialogue.lobby.tag.title'),
        desc: t('dialogue.lobby.tag.desc'),
        cta: t('dialogue.lobby.tag.cta'),
        style: 'gold',
        onClick: () => cb.onStartTag?.(),
      },
      {
        icon: '🚩',
        title: t('dialogue.lobby.ctf.title'),
        desc: t('dialogue.lobby.ctf.desc'),
        cta: t('dialogue.lobby.ctf.cta'),
        style: 'blue',
        onClick: () => cb.onStartCtf?.(),
      },
      {
        icon: '📚',
        title: t('dialogue.lobby.finals.title'),
        desc: t('dialogue.lobby.finals.desc'),
        cta: t('dialogue.lobby.finals.cta'),
        style: 'gold',
        onClick: () => cb.onLaunchMinigame?.('finals_week'),
      },
      {
        icon: '🏈',
        title: t('dialogue.lobby.big-game.title'),
        desc: t('dialogue.lobby.big-game.desc'),
        cta: t('dialogue.lobby.big-game.cta'),
        style: 'blue',
        onClick: () => cb.onLaunchMinigame?.('big_game'),
      },
      {
        icon: '🎾',
        title: t('dialogue.lobby.tennis-soccer.title'),
        desc: t('dialogue.lobby.tennis-soccer.desc'),
        dual: [
          { label: t('lobby.btn.tennis'), style: 'green', onClick: () => cb.onLaunchMinigame?.('tennis') },
          { label: t('lobby.btn.soccer'), style: 'gold', onClick: () => cb.onLaunchMinigame?.('soccer') },
        ],
      },
      {
        icon: '⚡',
        title: t('dialogue.lobby.printer.title'),
        desc: t('dialogue.lobby.skill-desc'),
        dual: [
          { label: t('dialogue.lobby.printer.cta-tree'), style: 'gold', onClick: () => cb.onOpenSkillTree?.() },
          { label: t('dialogue.lobby.printer.cta-pitch'), style: 'blue', onClick: () => cb.onOpenPitch?.() },
        ],
      },
    ];

    for (const spec of cardSpecs) {
      const card = document.createElement('div');
      card.className = 'sv-inset-box sv-lobby-card';
      card.innerHTML = `
        <div>
          <div style="font-family:var(--font-pixel);font-size:11px;color:var(--cal-blue);">${spec.icon} ${escapeHtml(spec.title)}</div>
          <div style="font-size:12px;color:var(--sv-ink-muted);margin-top:4px;line-height:1.35;">${escapeHtml(spec.desc)}</div>
        </div>
      `;

      if (spec.dual) {
        const row = document.createElement('div');
        row.style.display = 'grid';
        row.style.gridTemplateColumns = '1fr 1fr';
        row.style.gap = '6px';
        for (const sub of spec.dual) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `sv-btn sv-btn-${sub.style} sv-btn-sm`;
          b.textContent = sub.label;
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            close(true);
            sub.onClick();
          });
          row.appendChild(b);
        }
        card.appendChild(row);
      } else {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `sv-btn sv-btn-${spec.style} sv-btn-sm`;
        b.textContent = spec.cta;
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          close(true);
          spec.onClick();
        });
        card.appendChild(b);
      }

      grid.appendChild(card);
    }

    modal.appendChild(grid);
    backdrop.appendChild(modal);
    root.appendChild(backdrop);
  }

  // --------------------------------------------------------------------------
  // 12. Stardew Wooden Arcade Cabinet Minigame Modal (480×300 Live Pixel Canvas)
  // --------------------------------------------------------------------------
  function openMinigameModal(title, subtitle, controlsHint, onMountCanvas, onClose) {
    runActiveCleanup();
    stopTypewriter();
    activeStoryFinish = null;
    open = true;
    activeMode = 'minigame';

    root.innerHTML = '';
    root.classList.remove('hidden');
    document.body?.classList.remove('sv-dialogue-open');

    let controller = null;
    let closedAlready = false;

    const closeArcade = () => {
      if (closedAlready) return;
      closedAlready = true;
      close(true);
      onClose?.();
    };

    const backdrop = document.createElement('div');
    backdrop.className = 'sv-modal-backdrop';
    backdrop.addEventListener('pointerdown', (e) => e.stopPropagation());
    backdrop.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target === backdrop) closeArcade();
    });

    const modal = document.createElement('div');
    modal.className = 'sv-panel sv-arcade-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', title || t('dialogue.minigame-fallback-aria'));

    const header = document.createElement('div');
    header.className = 'sv-modal-header';
    header.innerHTML = `
      <div>
        <h2 class="sv-modal-title">🕹️ ${escapeHtml(title || 'Campus Minigame')}</h2>
        <div class="sv-modal-sub">${escapeHtml(subtitle || t('dialogue.minigame-fallback-sub'))}</div>
      </div>
    `;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sv-close-btn';
    closeBtn.setAttribute('aria-label', t('dialogue.exit-minigame'));
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', closeArcade);
    header.appendChild(closeBtn);

    const frame = document.createElement('div');
    frame.className = 'sv-arcade-screen-frame';
    const canvas = document.createElement('canvas');
    canvas.className = 'sv-arcade-canvas';
    canvas.width = 480;
    canvas.height = 300;
    frame.appendChild(canvas);

    const resultBanner = document.createElement('div');
    resultBanner.className = 'sv-booth-review hidden';

    const controlsBar = document.createElement('div');
    controlsBar.className = 'sv-arcade-controls-bar';
    controlsBar.innerHTML = `<span>🎮 ${escapeHtml(controlsHint || 'WASD / Arrows / Drag + Space / Tap')}</span>`;

    const exitBtn = document.createElement('button');
    exitBtn.type = 'button';
    exitBtn.className = 'sv-btn sv-btn-wood sv-btn-sm';
    exitBtn.textContent = t('dialogue.exit-arcade');
    exitBtn.addEventListener('click', closeArcade);
    controlsBar.appendChild(exitBtn);

    // Responsive Mobile Touch Pad (auto-shown on coarse pointer or narrow screens)
    const touchPad = document.createElement('div');
    const showTouch =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth <= 760);
    touchPad.className = `sv-arcade-touch-pad${showTouch ? ' visible' : ''}`;
    touchPad.innerHTML = `
      <div class="sv-arcade-dpad">
        <button type="button" class="sv-arcade-pad-btn" data-key="ArrowLeft">◀</button>
        <button type="button" class="sv-arcade-pad-btn" data-key="ArrowUp">▲</button>
        <button type="button" class="sv-arcade-pad-btn" data-key="ArrowDown">▼</button>
        <button type="button" class="sv-arcade-pad-btn" data-key="ArrowRight">▶</button>
      </div>
      <button type="button" class="sv-arcade-pad-btn action" data-key="Space">★ ${t('dialogue.arcade-act')}</button>
    `;

    touchPad.querySelectorAll('.sv-arcade-pad-btn').forEach((btn) => {
      const code = btn.dataset.key;
      const press = (e) => {
        e.preventDefault();
        e.stopPropagation();
        controller?.handleKey?.(code, true);
      };
      const release = (e) => {
        e.preventDefault();
        e.stopPropagation();
        controller?.handleKey?.(code, false);
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
    });

    // Forward Canvas Pointer & Window Keyboard cleanly to Minigame Controller
    let pointerDown = false;
    function sendPointer(e, isDown) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      controller?.handlePointer?.(nx, ny, isDown);
    }

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      pointerDown = true;
      canvas.setPointerCapture?.(e.pointerId);
      sendPointer(e, true);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!pointerDown) return;
      e.preventDefault();
      sendPointer(e, true);
    });
    canvas.addEventListener('pointerup', (e) => {
      pointerDown = false;
      sendPointer(e, false);
    });
    canvas.addEventListener('pointercancel', (e) => {
      pointerDown = false;
      sendPointer(e, false);
    });

    const GAME_KEYS = new Set([
      'KeyW', 'KeyA', 'KeyS', 'KeyD',
      'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
      'Space', 'Enter',
    ]);

    function onGameKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeArcade();
        return;
      }
      if (GAME_KEYS.has(e.code)) {
        e.preventDefault();
        e.stopPropagation();
        controller?.handleKey?.(e.code, true);
      }
    }

    function onGameKeyUp(e) {
      if (GAME_KEYS.has(e.code)) {
        e.preventDefault();
        e.stopPropagation();
        controller?.handleKey?.(e.code, false);
      }
    }

    window.addEventListener('keydown', onGameKeyDown, true);
    window.addEventListener('keyup', onGameKeyUp, true);

    activeCleanup = () => {
      window.removeEventListener('keydown', onGameKeyDown, true);
      window.removeEventListener('keyup', onGameKeyUp, true);
      controller?.stop?.();
      controller = null;
    };

    modal.appendChild(header);
    modal.appendChild(frame);
    modal.appendChild(resultBanner);
    modal.appendChild(controlsBar);
    modal.appendChild(touchPad);
    backdrop.appendChild(modal);
    root.appendChild(backdrop);

    function showResult(res) {
      if (!res) return;
      resultBanner.classList.remove('hidden');
      resultBanner.style.color = res.won ? '#1f5c23' : 'var(--cal-blue)';
      resultBanner.innerHTML = `
        <strong>${res.won ? t('dialogue.minigame-result.win') : t('dialogue.minigame-result.loss')}</strong>
        ${res.summary ? ` — ${escapeHtml(res.summary)}` : ''}
      `;
    }

    if (typeof onMountCanvas === 'function') {
      controller = onMountCanvas(canvas, {
        close: closeArcade,
        showResult,
      }) || null;
    }
  }

  return {
    openNpcDialogue,
    openShopModal,
    openTransitModal,
    openInfoBox,
    openStoryBeatModal,
    openWorkbenchModal,
    openRefinerModal,
    openLaunchBoothModal,
    openDormEntryModal,
    openPitchModal,
    openOnlineLobbyModal,
    openMinigameModal,
    close,
    isOpen,
    element: root,
  };
}
