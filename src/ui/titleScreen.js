// Berkeley Valley — Live Animated Stardew Valley Title Screen
// Carved wooden banner over the living pixel Berkeley canvas with Student Name,
// Startup Name, 3 Major Track Cards (Haas / Engineering / M.E.T.), 4 live pixel
// avatar presets, and Story / Free Explore / Continue buttons.

import {
  PLAYER_PRESETS,
  renderPortraitToCanvas,
} from '../entities/spriteGen.js';

const FALLBACK_PRESETS = [
  {
    id: 'golden-bear-hoodie',
    label: 'Cal Hoodie',
    appearance: {
      skinTone: 0xf1c7a6,
      hairStyle: 'wavy',
      hairColor: 0x261b16,
      outfitType: 'hoodie',
      topColor: 0x003262,
      bottomColor: 0x293342,
      shoeColor: 0xf5f2ea,
      accessory: 'lanyard',
      prop: 'none',
    },
  },
  {
    id: 'sunny-varsity',
    label: 'Cal Varsity',
    appearance: {
      skinTone: 0x8a5436,
      hairStyle: 'afro',
      hairColor: 0x181412,
      outfitType: 'varsity_jacket',
      topColor: 0x0b3266,
      bottomColor: 0x2c303a,
      shoeColor: 0xfdb515,
      accessory: 'headphones',
      prop: 'none',
    },
  },
  {
    id: 'glade-sweater',
    label: 'Cozy Knit',
    appearance: {
      skinTone: 0xd59b73,
      hairStyle: 'ponytail',
      hairColor: 0x3b2316,
      outfitType: 'sweater',
      topColor: 0xd98e2b,
      bottomColor: 0x324054,
      shoeColor: 0xebe6db,
      accessory: 'scarf',
      prop: 'none',
    },
  },
  {
    id: 'southside-cap',
    label: 'Bear Cap',
    appearance: {
      skinTone: 0xf5d2b8,
      hairStyle: 'cap',
      hairColor: 0x6b4428,
      outfitType: 'jacket',
      topColor: 0x2e6b54,
      bottomColor: 0x383e4a,
      shoeColor: 0xf2eee6,
      accessory: 'backpack',
      prop: 'none',
    },
  },
];

const MAJOR_OPTIONS = [
  {
    id: 'haas',
    icon: '💼',
    title: 'Haas Business',
    perk: '+20% Sales & Shop Partners',
  },
  {
    id: 'engineering',
    icon: '⚙️',
    title: 'Engineering / EECS',
    perk: '+20% 4.0 Quality & Free Tinker',
  },
  {
    id: 'met',
    icon: '⚡',
    title: 'M.E.T. Hybrid',
    perk: 'Balanced Haas × Eng Perks',
  },
];

export function createTitleScreen(container, callbacks = {}) {
  const mount = container || document.body;
  const presets = (Array.isArray(PLAYER_PRESETS) && PLAYER_PRESETS.length >= 4)
    ? PLAYER_PRESETS.slice(0, 4)
    : FALLBACK_PRESETS;

  let selectedPresetIdx = 0;
  let selectedMajor = 'met';
  let visible = true;

  const overlay = document.createElement('div');
  overlay.className = 'sv-title-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', 'Berkeley Valley Title Screen');

  // Drifting pixel clouds layer
  const cloudsEl = document.createElement('div');
  cloudsEl.className = 'sv-title-clouds';
  const cloudSpecs = [
    { top: '7%', dur: 46, delay: -8, scale: 1.15, opacity: 0.72 },
    { top: '16%', dur: 62, delay: -31, scale: 0.9, opacity: 0.6 },
    { top: '26%', dur: 54, delay: -18, scale: 1.0, opacity: 0.55 },
    { top: '11%', dur: 70, delay: -52, scale: 1.3, opacity: 0.48 },
  ];
  for (const spec of cloudSpecs) {
    const cloud = document.createElement('div');
    cloud.className = 'sv-pixel-cloud';
    cloud.style.top = spec.top;
    cloud.style.opacity = String(spec.opacity);
    cloud.style.animationDuration = `${spec.dur}s`;
    cloud.style.animationDelay = `${spec.delay}s`;
    cloud.style.transform = `scale(${spec.scale})`;
    cloudsEl.appendChild(cloud);
  }
  overlay.appendChild(cloudsEl);

  const stack = document.createElement('div');
  stack.className = 'sv-title-stack';

  // Carved Wooden Stardew Banner Plaque
  const banner = document.createElement('div');
  banner.className = 'sv-title-banner';
  banner.innerHTML = `
    <div class="sv-bear-ears" aria-hidden="true">
      <div class="sv-bear-ear"></div>
      <div class="sv-bear-ear"></div>
    </div>
    <div class="sv-title-poppies" aria-hidden="true">
      <span class="sv-poppy-dot"></span>
      <span class="sv-title-kicker">SPROUL TABLE TO SKYDECK · FALL SEMESTER</span>
      <span class="sv-poppy-dot"></span>
    </div>
    <h1 class="sv-title-heading">BERKELEY VALLEY</h1>
    <div class="sv-title-subtitle">UC Berkeley &amp; Downtown · Founder Edition</div>
  `;
  stack.appendChild(banner);

  // Parchment Student & Startup Registration Card
  const card = document.createElement('div');
  card.className = 'sv-panel sv-title-card';

  // 2-Column Student Name + Startup Name Row
  const inputsGrid = document.createElement('div');
  inputsGrid.className = 'sv-title-inputs-2col';

  const nameRow = document.createElement('div');
  nameRow.className = 'sv-title-row';
  const nameLabel = document.createElement('label');
  nameLabel.className = 'sv-field-label';
  nameLabel.htmlFor = 'bv-student-name';
  nameLabel.textContent = 'Founder Name';

  const nameInput = document.createElement('input');
  nameInput.id = 'bv-student-name';
  nameInput.type = 'text';
  nameInput.className = 'sv-text-input';
  nameInput.maxLength = 24;
  nameInput.value = 'Golden Bear';
  nameInput.placeholder = 'Oski Fan';
  nameInput.autocomplete = 'off';
  nameRow.appendChild(nameLabel);
  nameRow.appendChild(nameInput);

  const startupRow = document.createElement('div');
  startupRow.className = 'sv-title-row';
  const startupLabel = document.createElement('label');
  startupLabel.className = 'sv-field-label';
  startupLabel.htmlFor = 'bv-startup-name';
  startupLabel.textContent = 'Startup Name';

  const startupInput = document.createElement('input');
  startupInput.id = 'bv-startup-name';
  startupInput.type = 'text';
  startupInput.className = 'sv-text-input';
  startupInput.maxLength = 26;
  startupInput.value = 'Golden Bear Labs';
  startupInput.placeholder = 'Golden Bear Labs';
  startupInput.autocomplete = 'off';
  startupRow.appendChild(startupLabel);
  startupRow.appendChild(startupInput);

  inputsGrid.appendChild(nameRow);
  inputsGrid.appendChild(startupRow);
  card.appendChild(inputsGrid);

  // 3 Clickable Major Track Cards (Haas / Engineering / M.E.T.)
  const majorRow = document.createElement('div');
  majorRow.className = 'sv-title-row';
  const majorLabel = document.createElement('div');
  majorLabel.className = 'sv-field-label';
  majorLabel.textContent = 'Choose Your Cal Major Track';
  majorRow.appendChild(majorLabel);

  const majorGrid = document.createElement('div');
  majorGrid.className = 'sv-major-grid';
  const majorButtons = [];

  for (const opt of MAJOR_OPTIONS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `sv-major-card${opt.id === selectedMajor ? ' selected' : ''}`;
    btn.dataset.major = opt.id;
    btn.setAttribute('aria-pressed', opt.id === selectedMajor ? 'true' : 'false');
    btn.innerHTML = `
      <div class="sv-major-title">${opt.icon} ${opt.title}</div>
      <div class="sv-major-perk">${opt.perk}</div>
    `;
    btn.addEventListener('click', () => {
      selectedMajor = opt.id;
      majorButtons.forEach((b) => {
        const sel = b.dataset.major === selectedMajor;
        b.classList.toggle('selected', sel);
        b.setAttribute('aria-pressed', sel ? 'true' : 'false');
      });
    });
    majorButtons.push(btn);
    majorGrid.appendChild(btn);
  }

  majorRow.appendChild(majorGrid);
  card.appendChild(majorRow);

  // Avatar Preset selector
  const avatarRow = document.createElement('div');
  avatarRow.className = 'sv-title-row';
  const avatarLabel = document.createElement('div');
  avatarLabel.className = 'sv-field-label';
  avatarLabel.textContent = 'Choose Your Golden Bear Look';
  avatarRow.appendChild(avatarLabel);

  const avatarGrid = document.createElement('div');
  avatarGrid.className = 'sv-avatar-grid';

  const avatarButtons = [];
  const avatarCanvases = [];

  presets.forEach((preset, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `sv-avatar-option${idx === selectedPresetIdx ? ' selected' : ''}`;
    btn.setAttribute('aria-pressed', idx === selectedPresetIdx ? 'true' : 'false');

    const canvas = document.createElement('canvas');
    canvas.className = 'sv-avatar-canvas sv-pixel';
    canvas.width = 48;
    canvas.height = 48;

    try {
      renderPortraitToCanvas(canvas, preset.appearance, idx === selectedPresetIdx ? 'happy' : 'neutral');
    } catch {
      // Safe fallback if canvas unavailable
    }

    const labelEl = document.createElement('span');
    labelEl.className = 'sv-avatar-name';
    labelEl.textContent = preset.label || `Bear ${idx + 1}`;

    btn.appendChild(canvas);
    btn.appendChild(labelEl);

    btn.addEventListener('click', () => {
      selectedPresetIdx = idx;
      avatarButtons.forEach((b, j) => {
        const isSel = j === selectedPresetIdx;
        b.classList.toggle('selected', isSel);
        b.setAttribute('aria-pressed', isSel ? 'true' : 'false');
        try {
          renderPortraitToCanvas(
            avatarCanvases[j],
            presets[j].appearance,
            isSel ? 'happy' : 'neutral'
          );
        } catch {
          // ignore
        }
      });
    });

    avatarButtons.push(btn);
    avatarCanvases.push(canvas);
    avatarGrid.appendChild(btn);
  });

  avatarRow.appendChild(avatarGrid);
  card.appendChild(avatarRow);

  // Primary Action Buttons
  const actionsRow = document.createElement('div');
  actionsRow.className = 'sv-title-actions';

  const storyBtn = document.createElement('button');
  storyBtn.type = 'button';
  storyBtn.className = 'sv-btn sv-btn-gold';
  storyBtn.textContent = '★ Start Founder Story';

  const freeBtn = document.createElement('button');
  freeBtn.type = 'button';
  freeBtn.className = 'sv-btn sv-btn-blue';
  freeBtn.textContent = '🌿 Free Explore';

  actionsRow.appendChild(storyBtn);
  actionsRow.appendChild(freeBtn);
  card.appendChild(actionsRow);

  // Continue Saved Semester Button (conditionally shown)
  const continueWrap = document.createElement('div');
  continueWrap.className = 'sv-title-continue-wrap hidden';
  const continueBtn = document.createElement('button');
  continueBtn.type = 'button';
  continueBtn.className = 'sv-btn sv-btn-green sv-btn-sm';
  continueBtn.textContent = '↻ Continue Saved Semester';
  continueWrap.appendChild(continueBtn);
  card.appendChild(continueWrap);

  // Cozy controls footer
  const footer = document.createElement('div');
  footer.className = 'sv-title-footer';
  footer.textContent = 'Craft at your Studio HQ · Pitch on Sproul · Beat BlitzScale at Greek Theatre Demo Day!';
  card.appendChild(footer);

  stack.appendChild(card);
  overlay.appendChild(stack);
  mount.appendChild(overlay);

  function getSelectedProfile() {
    const rawName = (nameInput.value || '').trim();
    const rawStartup = (startupInput.value || '').trim();
    const studentName = rawName ? rawName.slice(0, 24) : 'Golden Bear';
    const startupName = rawStartup ? rawStartup.slice(0, 26) : 'Golden Bear Labs';
    const preset = presets[selectedPresetIdx] || presets[0];
    return {
      name: studentName,
      startupName,
      major: selectedMajor,
      appearance: { ...preset.appearance },
      presetIndex: selectedPresetIdx,
    };
  }

  function refreshContinueButton() {
    let saved = false;
    try {
      if (typeof callbacks.hasSave === 'function') {
        saved = Boolean(callbacks.hasSave());
      } else if (typeof window !== 'undefined' && window.localStorage) {
        saved = Boolean(window.localStorage.getItem('berkeley_valley_save_v1'));
      }
    } catch {
      saved = false;
    }
    continueWrap.classList.toggle('hidden', !saved);
  }

  function launchStory() {
    const profile = getSelectedProfile();
    hide();
    if (typeof callbacks.onStartStory === 'function') {
      callbacks.onStartStory(
        profile.name,
        profile.appearance,
        profile.presetIndex,
        profile.major,
        profile.startupName
      );
    }
  }

  function launchFree() {
    const profile = getSelectedProfile();
    hide();
    if (typeof callbacks.onStartFreeExplore === 'function') {
      callbacks.onStartFreeExplore(
        profile.name,
        profile.appearance,
        profile.presetIndex,
        profile.major,
        profile.startupName
      );
    }
  }

  storyBtn.addEventListener('click', launchStory);
  freeBtn.addEventListener('click', launchFree);
  continueBtn.addEventListener('click', () => {
    hide();
    if (typeof callbacks.onContinue === 'function') {
      callbacks.onContinue();
    }
  });

  for (const inp of [nameInput, startupInput]) {
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        launchStory();
      }
    });
  }

  // Prevent clicks on title screen from leaking to game canvas
  overlay.addEventListener('pointerdown', (e) => e.stopPropagation());
  overlay.addEventListener('mousedown', (e) => e.stopPropagation());

  function show() {
    visible = true;
    refreshContinueButton();
    overlay.classList.remove('hidden');
    document.body?.classList.add('sv-on-title');
  }

  function hide() {
    visible = false;
    overlay.classList.add('hidden');
    document.body?.classList.remove('sv-on-title');
  }

  function isVisible() {
    return visible;
  }

  document.body?.classList.add('sv-on-title');
  refreshContinueButton();

  return {
    show,
    hide,
    isVisible,
    getSelectedProfile,
    element: overlay,
  };
}
