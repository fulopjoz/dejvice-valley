// Berkeley Valley — "From Sproul Table to SkyDeck" (Mega-Expansion Edition)
// Pure Startup Craft Engine, 3 Academic Majors, 12 Berkeley 3D-Print & Craft Blueprints,
// Milk-to-Cheese Refiners (Jacobs 3D Printer ×2.4 + Multi-Printer Rack & Haas Packaging ×3.4),
// 9-Skill 3D Printer / Haas Pitch / Office Scaling Skill Tree, Interactive Investor Pitches,
// Evans Hall Boring 8:00 AM Lecture, Studio Trophies, 9 Local Shop Partners,
// 5 Storyline Milestones, HQ Tier 1->2->3 Upgrades & Act I-III Story Beats.
// Aligned 1:1 with CONTRACT.md Sections 6 & 7.4.

import { t } from '../i18n.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function adjustBucks(state, delta) {
  if (!state) return 0;
  const d = Math.round(Number(delta) || 0);
  state.bucks = Math.max(0, (state.bucks || 0) + d);
  if (state.todayStats) {
    if (d > 0) state.todayStats.bucksEarned = (state.todayStats.bucksEarned || 0) + d;
    if (d < 0) state.todayStats.bucksSpent = (state.todayStats.bucksSpent || 0) + Math.abs(d);
  }
  return state.bucks;
}

function adjustCredits(state, delta) {
  if (!state) return { credits: 0, justReachedGraduation: false };
  const prev = Number(state.credits) || 0;
  const goal = state.graduationCredits || 120;
  const d = Math.max(0, Math.round(Number(delta) || 0));
  state.credits = clamp(prev + d, 0, goal);
  const actual = state.credits - prev;
  if (state.todayStats && actual > 0) {
    state.todayStats.creditsEarned = (state.todayStats.creditsEarned || 0) + actual;
  }
  if (state.credits >= goal) state.graduationReady = true;
  return { credits: state.credits, delta: actual, justReachedGraduation: prev < goal && state.credits >= goal };
}

function adjustGpa(state, delta) {
  if (!state) return 3.2;
  const prev = Number(state.gpa) || 3.2;
  const next = clamp(Number((prev + (Number(delta) || 0)).toFixed(2)), 0.0, 4.0);
  state.gpa = next;
  if (state.todayStats) {
    state.todayStats.gpaDelta = Number(((state.todayStats.gpaDelta || 0) + (next - prev)).toFixed(2));
  }
  return next;
}

function adjustEnergy(state, delta) {
  if (!state) return 0;
  state.energy = clamp(Math.round((state.energy || 0) + (Number(delta) || 0)), 0, state.maxEnergy || 100);
  return state.energy;
}

function adjustVibe(state, delta) {
  if (!state) return 0;
  state.vibe = clamp(Math.round((state.vibe || 0) + (Number(delta) || 0)), 0, state.maxVibe || 100);
  return state.vibe;
}

// ---------------------------------------------------------------------------
// 1. THREE SELECTABLE DEJVICE FOUNDER MAJORS
// ---------------------------------------------------------------------------
export const MAJORS = {
  fit: {
    id: 'fit',
    name: 'FIT (Computer Science)',
    name_cs: 'FIT (informatika)',
    name_en: 'FIT (Computer Science)',
    shortName: 'FIT',
    shortName_cs: 'FIT',
    shortName_en: 'FIT',
    icon: '💼',
    color: '#FDB515',
    perkSummary: '+20% Sproul Sales & Faster Shop Partners',
    saleMult: 1.20,
    qualityBonus: 0.0,
    tinkerEnergyCost: 6,
    tinkerEnergyRefund: 0,
    partnerDailyMult: 1.15,
    instantPartnerPitch: true,
    starterBlueprints: ['riso_zine', 'boba_coaster'],
    description: 'FIT — build and ship software from Dejvice. Earn +20% Kredit-Gold on sales and lock in Local Shop Partners faster!',
  },
  fel: {
    id: 'fel',
    name: 'FEL (Electrical Engineering)',
    name_cs: 'FEL (elektrotechnika)',
    name_en: 'FEL (Electrical Engineering)',
    shortName: 'FEL',
    shortName_cs: 'FEL',
    shortName_en: 'FEL',
    icon: '⚙️',
    color: '#3B7EA1',
    perkSummary: '+20% Gold/4.0 Quality & Free Tinker Energy',
    saleMult: 1.0,
    qualityBonus: 0.20,
    tinkerEnergyCost: 0,
    tinkerEnergyRefund: 6,
    partnerDailyMult: 1.0,
    instantPartnerPitch: false,
    starterBlueprints: ['solar_lamp', 'bearmap_app'],
    description: 'FEL — build precision 3D-printed hardware & apps from FEL. Tinkering costs zero Energy and rolls +20% higher Quality prototypes!',
  },
  hybrid: {
    id: 'hybrid',
    name: 'Hybrid FIT+FEL',
    name_cs: 'Hybridní FIT+FEL',
    name_en: 'Hybrid FIT+FEL',
    shortName: 'Hybrid',
    shortName_cs: 'Hybrid',
    shortName_en: 'Hybrid',
    icon: '⚡',
    color: '#9b6ad6',
    perkSummary: '+10% Sales, +10% 4.0 Quality & Balanced Perks',
    saleMult: 1.10,
    qualityBonus: 0.10,
    tinkerEnergyCost: 3,
    tinkerEnergyRefund: 3,
    partnerDailyMult: 1.08,
    instantPartnerPitch: false,
    starterBlueprints: ['boba_coaster', 'bearmap_app'],
    description: 'Dejvice\'s famed FIT+FEL dual track — blending FIT pitch power with FEL 3D-printer brilliance!',
  },
};

// ---------------------------------------------------------------------------
// 2. TWELVE PURE-STARTUP BERKELEY 3D-PRINT & CRAFT BLUEPRINTS
// ---------------------------------------------------------------------------
export const BLUEPRINTS = {
  riso_zine: {
    id: 'riso_zine',
    name: 'Berkeley Indie Zine',
    shortName: 'Indie Zine',
    icon: 'riso_zine',
    color: '#e87a5d',
    buildDays: 1,
    cost: 8,
    basePrice: 26,
    tier: 1,
    unlockMilestone: null,
    tagline: 'Hand-printed campus art, food maps & Telegraph poetry',
    description: 'Risograph-printed on sunny yellow & Cal blue paper — finishes in 1 day and flies off Sproul tables!',
  },
  boba_coaster: {
    id: 'boba_coaster',
    name: 'Smart Boba Coaster',
    shortName: 'Boba Coaster',
    icon: 'boba_coaster',
    color: '#6bb88a',
    buildDays: 2,
    cost: 12,
    basePrice: 42,
    tier: 1,
    unlockMilestone: null,
    tagline: 'Keeps matcha chilled & glows gold when study break starts',
    description: '3D-printed & laser-etched coaster with a warm LED ring sized for Asha & Chicha San Chen cups.',
  },
  solar_lamp: {
    id: 'solar_lamp',
    name: 'Campanile Solar Study Lamp',
    shortName: 'Solar Lamp',
    icon: 'solar_lamp',
    color: '#f5be41',
    buildDays: 2,
    cost: 16,
    basePrice: 58,
    tier: 1,
    unlockMilestone: null,
    tagline: 'Mini Sierra-granite tower lamp that charges on your sill',
    description: 'Casts warm Doe Reading Room amber light during late-night problem sets — zero outlet clutter!',
  },
  bearmap_app: {
    id: 'bearmap_app',
    name: 'BearMap & TopDog Radar App',
    shortName: 'BearMap App',
    icon: 'bearmap_app',
    color: '#4e8fd6',
    buildDays: 2,
    cost: 18,
    basePrice: 66,
    tier: 1,
    unlockMilestone: null,
    tagline: 'Live boba queues, open Doe desks & Oski sightings!',
    description: 'Built by Berkeley students for Berkeley students — routes you safely around the Bronze UC Seal!',
  },
  matcha_kit: {
    id: 'matcha_kit',
    name: 'Artisan Matcha Brew Kit',
    shortName: 'Matcha Kit',
    icon: 'matcha_kit',
    color: '#5fa85a',
    buildDays: 2,
    cost: 20,
    basePrice: 76,
    tier: 2,
    unlockMilestone: 'm2_partners',
    tagline: 'Bamboo whisk, ceramic bowl & ceremonial Uji matcha tin',
    description: 'Co-designed with University Ave tea lovers for cozy dorm-room morning rituals.',
  },
  squirrel_box: {
    id: 'squirrel_box',
    name: 'Anti-Squirrel Lunchbox',
    shortName: 'Squirrel Box',
    icon: 'squirrel_box',
    color: '#c97b3e',
    buildDays: 3,
    cost: 24,
    basePrice: 92,
    tier: 2,
    unlockMilestone: 'm2_partners',
    tagline: 'Biometric clasp tested against bold Memorial Glade squirrels',
    description: 'Field-tested beside Eucalyptus Grove! Keeps your Top Dog and Berkeley Bowl berries 100% safe.',
  },
  lofi_synth: {
    id: 'lofi_synth',
    name: 'Doe Stacks Lo-Fi Pocket Synth',
    shortName: 'Lo-Fi Synth',
    icon: 'lofi_synth',
    color: '#9b6ad6',
    buildDays: 3,
    cost: 30,
    basePrice: 120,
    tier: 2,
    unlockMilestone: 'm3_lab_stacks',
    tagline: 'Palm-sized warm tape synthesizer built in Jacobs Hall',
    description: 'Samples soft Strawberry Creek rain & Rhodes chords for instant study flow anywhere on campus.',
  },
  golden_carillon: {
    id: 'golden_carillon',
    name: 'Mini Campanile Carillon Speaker',
    shortName: 'Carillon Speaker',
    icon: 'golden_carillon',
    color: '#fdb515',
    buildDays: 3,
    cost: 40,
    basePrice: 165,
    tier: 3,
    unlockMilestone: 'm4_berkeley_soul',
    tagline: 'Brass-accented flagship speaker with gentle hourly chimes',
    description: 'Your signature SkyDeck flagship creation — chimes softly on the hour with authentic Sather Tower harmonics!',
  },
  // --- Skill Tree & Secret Lecture 3D-Printed Blueprints ---
  oski_figurine: {
    id: 'oski_figurine',
    name: 'Articulated Oski Figurine',
    shortName: 'Oski Figurine',
    icon: 'oski_figurine',
    color: '#fdb515',
    buildDays: 1,
    cost: 14,
    basePrice: 54,
    tier: 2,
    unlockSkill: 'cad_speed',
    tagline: 'Print-in-place poseable Oski bear in a Cal gold cardigan!',
    description: 'Unlocked via Rapid Slicer! Print-in-place articulated joints let Oski wave from any Berkeley desk.',
  },
  cal_keycaps: {
    id: 'cal_keycaps',
    name: 'Custom Cal Mechanical Keycaps',
    shortName: 'Cal Keycaps',
    icon: 'cal_keycaps',
    color: '#3b7ea1',
    buildDays: 2,
    cost: 18,
    basePrice: 74,
    tier: 2,
    unlockSkill: 'cad_speed',
    tagline: 'Resin-printed Campanile ESC key & Berkeley Blue artisan set',
    description: 'Every EECS & Haas mechanical keyboard enthusiast on Sproul Plaza immediately wants a set!',
  },
  carbon_drone: {
    id: 'carbon_drone',
    name: 'Carbon Cal Drone Frame',
    shortName: 'Carbon Drone',
    icon: 'carbon_drone',
    color: '#4b5563',
    buildDays: 2,
    cost: 32,
    basePrice: 138,
    tier: 3,
    unlockSkill: 'carbon_filament',
    tagline: 'Ultralight carbon-fiber quadcopter chassis printed in Jacobs',
    description: 'High-margin flagship hardware crafted with Carbon & Resin Filament — SkyDeck angels adore it!',
  },
  daydream_cad: {
    id: 'daydream_cad',
    name: 'Daydream Campanile Kinetic Clock',
    shortName: 'Kinetic Clock',
    icon: 'daydream_cad',
    color: '#d99126',
    buildDays: 2,
    cost: 22,
    basePrice: 105,
    tier: 2,
    secretUnlock: 'evans_lecture',
    tagline: 'Secret CAD blueprint doodled during an 8:00 AM Evans Hall lecture!',
    description: 'A mesmerizing 3D-printed planetary-gear miniature Campanile clock sketched while fighting sleep in Evans!',
  },
};

export const BLUEPRINT_ORDER = [
  'riso_zine',
  'boba_coaster',
  'solar_lamp',
  'bearmap_app',
  'matcha_kit',
  'squirrel_box',
  'lofi_synth',
  'golden_carillon',
  'oski_figurine',
  'cal_keycaps',
  'carbon_drone',
  'daydream_cad',
];

// ---------------------------------------------------------------------------
// 3. QUALITY STARS & "MILK-TO-CHEESE" REFINERY STATIONS
// ---------------------------------------------------------------------------
export const QUALITY_TIERS = {
  1: { quality: 1, stars: 1, id: 'regular', label: 'Regular', shortLabel: '★', mult: 1.0, color: '#e5d4b3' },
  2: { quality: 2, stars: 2, id: 'silver', label: 'Silver', shortLabel: '★★', mult: 1.25, color: '#b9d6eb' },
  3: { quality: 3, stars: 3, id: 'gold', label: 'Gold', shortLabel: '★★★', mult: 1.5, color: '#fdb515' },
  4: { quality: 4, stars: 4, id: 'four_oh', label: '4.0 Quality', shortLabel: '4.0★', mult: 2.0, color: '#d08aff' },
};

export const REFINERY_STATIONS = {
  printer: {
    kind: 'printer',
    stationId: 'station_3d_printer',
    name: 'FEL 3D Printer & Laser',
    shortName: 'FEL 3D Printer',
    outputStage: 'polished',
    outputLabel: 'Polished Hardware',
    badge: '3D Polished',
    mult: 2.4,
    accepts: ['raw'],
    description: 'Refines Raw Prototypes into precision-milled Polished Hardware (2.4× value — doubles output with Multi-Printer Rack!).',
  },
  packaging: {
    kind: 'packaging',
    stationId: 'station_packaging',
    name: 'FIT Design & Packaging Desk',
    shortName: 'FIT Packaging Desk',
    outputStage: 'boxed',
    outputLabel: 'Boxed Launch Edition',
    badge: 'Launch Box',
    mult: 3.4,
    accepts: ['raw', 'polished'],
    description: 'Wraps Raw or 3D-Polished builds in custom Cal-blue poppy-paper retail boxes (3.4× Launch Edition value!).',
  },
};

export const REFINEMENT_TIERS = {
  raw: { id: 'raw', label: 'Raw Prototype', badge: 'Proto', mult: 1.0, station: null },
  polished: { id: 'polished', label: 'Polished Hardware', badge: '3D Polished', mult: 2.4, station: 'printer' },
  boxed: { id: 'boxed', label: 'Boxed Launch Edition', badge: 'Launch Box', mult: 3.4, station: 'packaging' },
};

// ---------------------------------------------------------------------------
// 4. DEEPENED 3D PRINTER & FOUNDER SKILL TREE (9 SKILLS ACROSS 3 BRANCHES)
// ---------------------------------------------------------------------------
export const SKILL_BRANCHES = [
  { id: 'cad', name: 'CAD & 3D Printing', icon: '🖨️', color: '#3B7EA1' },
  { id: 'fit', name: 'FIT Pitch & Deals', icon: '💼', color: '#FDB515' },
  { id: 'office', name: 'Scaling & Office', icon: '🏢', color: '#5a9a6e' },
];

export const SKILL_TREE = {
  // Branch 1: CAD & 3D Printing
  cad_speed: {
    id: 'cad_speed',
    branch: 'cad',
    tier: 1,
    name: 'Rapid Slicer',
    icon: '⚡',
    spCost: 1,
    bucksCost: 0,
    requires: null,
    summary: '-1 Build Day on 2+ day blueprints & unlocks Articulated Oski Figurine + Cal Keycaps!',
    unlocksBlueprints: ['oski_figurine', 'cal_keycaps'],
  },
  carbon_filament: {
    id: 'carbon_filament',
    branch: 'cad',
    tier: 2,
    name: 'Carbon & Resin Filament',
    icon: '🧪',
    spCost: 1,
    bucksCost: 35,
    requires: 'cad_speed',
    summary: '+30% Gold & 4.0 Quality print odds + unlocks Carbon Cal Drone Frame!',
    unlocksBlueprints: ['carbon_drone'],
  },
  multi_printer: {
    id: 'multi_printer',
    branch: 'cad',
    tier: 3,
    name: 'Multi-Printer Rack',
    icon: '🖨️',
    spCost: 1,
    bucksCost: 65,
    requires: 'carbon_filament',
    summary: '3D Printer outputs 2× Double Batches & displays extra glowing printers in Studio HQ!',
  },

  // Branch 2: Haas Pitch & Deals
  pitch_charm: {
    id: 'pitch_charm',
    branch: 'fit',
    tier: 1,
    name: 'Storytelling Edge',
    icon: '🎤',
    spCost: 1,
    bucksCost: 0,
    requires: null,
    summary: '+25% Sproul Launch Booth & craft payout across every product you sell!',
  },
  angel_pitch: {
    id: 'angel_pitch',
    branch: 'fit',
    tier: 2,
    name: 'SkyDeck Pitch Deck',
    icon: '📊',
    spCost: 1,
    bucksCost: 30,
    requires: 'pitch_charm',
    summary: 'Unlocks Interactive Investor & Partner Pitch Rounds for $160–$600 seed checks!',
  },
  retail_empire: {
    id: 'retail_empire',
    branch: 'fit',
    tier: 3,
    name: 'Berkeley Retail Empire',
    icon: '🏪',
    spCost: 1,
    bucksCost: 60,
    requires: 'angel_pitch',
    summary: '+50% passive daily Bear Bucks across all Local Shop Partners (incl. The Freehouse & BAMPFA)!',
  },

  // Branch 3: Scaling & Office
  caffeine_mastery: {
    id: 'caffeine_mastery',
    branch: 'office',
    tier: 1,
    name: 'Night-Owl Stamina',
    icon: '☕',
    spCost: 1,
    bucksCost: 0,
    requires: null,
    summary: '-30% Energy drain during classes, studying, tinkering, sprinting & Tag/CTF!',
  },
  dorm_upgrade_1: {
    id: 'dorm_upgrade_1',
    branch: 'office',
    tier: 2,
    name: 'Jacobs Studio Lease',
    icon: '🔧',
    spCost: 1,
    bucksCost: 50,
    requires: 'caffeine_mastery',
    summary: 'Immediately upgrades Studio HQ → Tier 2 Jacobs Makerspace (6 Benches + Solar Auto-Bot)!',
  },
  dorm_upgrade_2: {
    id: 'dorm_upgrade_2',
    branch: 'office',
    tier: 3,
    name: 'Downtown SkyDeck Office',
    icon: '🏙️',
    spCost: 1,
    bucksCost: 110,
    requires: 'dorm_upgrade_1',
    summary: 'Immediately upgrades Studio HQ → Tier 3 SkyDeck Penthouse (9 Benches + Morning Sweep)!',
  },
};

export const SKILL_ORDER = [
  'cad_speed', 'carbon_filament', 'multi_printer',
  'pitch_charm', 'angel_pitch', 'retail_empire',
  'caffeine_mastery', 'dorm_upgrade_1', 'dorm_upgrade_2',
];

// ---------------------------------------------------------------------------
// 5. INTERACTIVE INVESTOR & PARTNER PITCH CHALLENGES (3 ROUNDS × 3 QUESTIONS)
// ---------------------------------------------------------------------------
export const PITCH_CHALLENGES = {
  local_shop_pitch: {
    id: 'local_shop_pitch',
    title: 'Local Berkeley Shop Pitch',
    subtitle: 'Convince Top Dog, Asha Tea & The Freehouse to stock your 3D-printed line!',
    speakerId: 'ethan-patel',
    speakerName: 'Berkeley Merchants Guild',
    rewardBucks: 160,
    valuationBonus: 1800,
    xpReward: 50,
    requiresSkill: null,
    questions: [
      {
        prompt: 'The Freehouse & Top Dog owners lean over your prototype: "Why will Berkeley students actually buy this between lectures?"',
        choices: [
          { text: 'Show real 3D-printed prototypes tested right on Memorial Glade & Sproul!', score: 2, reaction: '"Now THAT is Berkeley craft! We love student makers who actually test with peers!"' },
          { text: 'Read 45 slides of generic Silicon Valley TAM projections.', score: 0, reaction: '"Whoa, slow down Chadwick Jr.! Show us the actual product!"' },
          { text: 'Offer a free custom-engraved display stand beside their register.', score: 1, reaction: '"Smart merchandising touch! Pretty tempting..."' },
        ],
      },
      {
        prompt: 'Asha Tea House asks: "How do you keep your build quality consistently at 4.0 standards from a dorm room?"',
        choices: [
          { text: 'Every piece goes through our Jacobs 3D Printer polish & Haas poppy-paper packaging!', score: 2, reaction: '"Impressive workflow! That polish totally fits our University Ave aesthetic."' },
          { text: 'We just print super fast and hope nobody notices wobbles.', score: 0, reaction: '"Yikes! Berkeley students notice details immediately."' },
          { text: 'We hand-check each unit over a cup of Uji matcha.', score: 1, reaction: '"Haha, flattery works — and hand-checking shows heart!"' },
        ],
      },
      {
        prompt: 'Final question: "What makes your startup better for Berkeley than Chadwick\'s BlitzScale?"',
        choices: [
          { text: 'We split revenue with local shops & donate proceeds to student clubs!', score: 2, reaction: '"SOLD!! Let\'s put your creations on our front counters tomorrow morning!"' },
          { text: 'We have a slightly louder megaphone on Sproul.', score: 0, reaction: '"Hmm, Sproul is already plenty loud..."' },
          { text: 'Our products actually survive Memorial Glade squirrels.', score: 1, reaction: '"Honestly, squirrel-proofing is a huge selling point in Berkeley!"' },
        ],
      },
    ],
  },
  haas_angel_pitch: {
    id: 'haas_angel_pitch',
    title: 'Haas Alumni Angel Pitch',
    subtitle: 'Pitch UC Berkeley alumni angels in the sunlit Haas Courtyard for a seed check!',
    speakerId: 'maya-chen',
    speakerName: 'Haas Alumni Angel Panel',
    rewardBucks: 340,
    valuationBonus: 4200,
    xpReward: 70,
    requiresSkill: 'angel_pitch',
    questions: [
      {
        prompt: 'An angel investor adjusts their Cal lapel pin: "Walk us through your unit economics on a 3D-printed launch edition."',
        choices: [
          { text: 'Low filament cost in dorm/Jacobs → ×2.4 3D polish → ×3.4 boxed launch edition = huge margins!', score: 2, reaction: '"Textbook Milk-to-Cheese artisan margin expansion! Look at that multiplier!"' },
          { text: 'We lose money on every unit and make it up in vibes.', score: 0, reaction: '"Sounds like BlitzScale\'s pitch deck... we prefer profitable Bears!"' },
          { text: 'Students pay extra for our 4.0 Quality gold-star editions.', score: 1, reaction: '"Strong pricing power on premium tiers — nice!"' },
        ],
      },
      {
        prompt: 'Second angel asks: "How will you scale output once classes and Finals Week hit?"',
        choices: [
          { text: 'Multi-Printer Rack batching, Maya\'s Solar Auto-Builder Bot & One-Tap Harvest Sweeps!', score: 2, reaction: '"Real automation without losing handmade soul — brilliant engineering!"' },
          { text: 'Never sleep and live exclusively on Caffe Strada espresso.', score: 0, reaction: '"Please get sleep! Burnout isn\'t a moat!"' },
          { text: 'Hire friends from EECS & Haas with fair Bear Bucks profit-sharing.', score: 1, reaction: '"Great team culture — very Go Bears!"' },
        ],
      },
      {
        prompt: 'Closing ask: "What will you build first with our $340 Haas Seed Check?"',
        choices: [
          { text: 'Upgrade straight toward our Downtown SkyDeck Penthouse HQ & expand local shop shelves!', score: 2, reaction: '"Deal!! Welcome to the Berkeley Founder portfolio — Go Bears!"' },
          { text: 'Buy matching Patagonia vests for everyone.', score: 0, reaction: '"Leave the vests to Chadwick Vance! Focus on building!"' },
          { text: 'Throw a celebratory Top Dog & boba night on Memorial Glade.', score: 1, reaction: '"Community morale matters, though save half for filament!"' },
        ],
      },
    ],
  },
  skydeck_demo_pitch: {
    id: 'skydeck_demo_pitch',
    title: 'SkyDeck Flagship Demo Pitch',
    subtitle: 'Take the penthouse mic at Berkeley SkyDeck Tower with Chadwick watching!',
    speakerId: 'chadwick-vance',
    speakerName: 'SkyDeck Partners & Chadwick Vance',
    rewardBucks: 600,
    valuationBonus: 8500,
    xpReward: 100,
    requiresSkill: 'angel_pitch',
    questions: [
      {
        prompt: 'SkyDeck Managing Partner smiles: "You started with one dorm 3D printer. What\'s your unfair Berkeley advantage?"',
        choices: [
          { text: 'Fusing EECS hardware craft with Haas storytelling & authentic campus community!', score: 2, reaction: '"That Haas × Engineering magic is literally why Berkeley leads the world in founders!"' },
          { text: 'We stepped on the UC Seal to build character.', score: 0, reaction: '"Bold move... go rub the 4.0 Ball right after this pitch!"' },
          { text: 'Our studio overlooks the Campanile and Golden Gate.', score: 1, reaction: '"Hard to beat that SkyDeck view for inspiration!"' },
        ],
      },
      {
        prompt: 'Chadwick Vance jumps up from row 2: "Wait — how did you beat BlitzScale without burning $10M on ads?!"',
        choices: [
          { text: 'Every student who bought at Sproul Booth brought 3 friends — 100% organic love!', score: 2, reaction: 'Chadwick\'s jaw drops: "Zero CAC?! Organic word-of-mouth on Memorial Glade?!"' },
          { text: 'Pure luck and Oski high-fives.', score: 1, reaction: '"Never underestimate Golden Bear Spirit, honestly!"' },
          { text: 'We printed flyers in Comic Sans.', score: 0, reaction: '"No comment from the design committee..."' },
        ],
      },
      {
        prompt: 'Final SkyDeck gavel: "Ready to scale your Berkeley flagship creations across the entire Bay Area?"',
        choices: [
          { text: 'YES! Starting with Berkeley Bowl, BAMPFA, The Freehouse & Greek Theatre Demo Day!', score: 2, reaction: '"FUNDED!! $600 SkyDeck Flagship Grant approved — standing ovation!!"' },
          { text: 'Let me finish my Evans Hall 8:00 AM problem set first.', score: 1, reaction: '"Respect the 4.0 GPA grind! We\'ll hold your check!"' },
          { text: 'Maybe next semester?', score: 0, reaction: '"Strike while the 3D printer bed is hot, founder!"' },
        ],
      },
    ],
  },
};

// ---------------------------------------------------------------------------
// 6. STUDIO HQ TROPHIES CATALOG
// ---------------------------------------------------------------------------
export const TROPHY_CATALOG = {
  stanford_axe: {
    id: 'stanford_axe',
    name: 'The Stanford Axe',
    icon: '🪓',
    color: '#FDB515',
    description: 'Won the Big Game vs. Stanford at California Memorial Stadium! Displayed proudly in Studio HQ.',
  },
  tennis_cup: {
    id: 'tennis_cup',
    name: 'Cal Tennis Trophy',
    icon: '🎾',
    color: '#6ec45a',
    description: 'Champion of the Hellman / Channing Tennis Courts showdown!',
  },
  golden_boot: {
    id: 'golden_boot',
    name: 'Golden Boot Soccer Trophy',
    icon: '⚽',
    color: '#f5be41',
    description: 'Top goal-scorer on Witter / Maxwell Soccer Field!',
  },
  finals_survivor: {
    id: 'finals_survivor',
    name: 'Finals Week Survivor Plaque',
    icon: '📚',
    color: '#60a5fa',
    description: 'Conquered Finals Week: The Great Doe & Moffitt Seat Hunt!',
  },
  ctf_champ: {
    id: 'ctf_champ',
    name: 'Campus CTF Champion Banner',
    icon: '🚩',
    color: '#a78bfa',
    description: 'Captured the flag across Sather Gate & Memorial Glade in Online Arena!',
  },
  tag_legend: {
    id: 'tag_legend',
    name: 'Campus Tag Legend Medal',
    icon: '🏃',
    color: '#fb7185',
    description: 'Outran Berkeley\'s fastest Golden Bears in Online Multiplayer Tag!',
  },
};

// ---------------------------------------------------------------------------
// 7. LOCAL BERKELEY SHOP PARTNERS (EXPANDED TO 9 BELOVED BERKELEY SPOTS!)
// ---------------------------------------------------------------------------
export const PARTNER_SHOPS = {
  top_dog: {
    id: 'top_dog',
    name: 'Top Dog',
    neighborhood: 'Durant Ave',
    dailyRevenue: 14,
    icon: 'hotdog',
    badgeColor: '#c95e3a',
    perk: 'Late-Night Counter Display',
    dealQuote: '"Wait — students actually love this! Put a display right next to the mustard & sauerkraut!"',
  },
  asha_tea: {
    id: 'asha_tea',
    name: 'Asha Tea House',
    neighborhood: 'University Ave',
    dailyRevenue: 18,
    icon: 'matcha_boba',
    badgeColor: '#5a9a6e',
    perk: 'Matcha Bar Feature Shelf',
    dealQuote: '"Such clean craft! Let\'s stock your creations right beside our ceremonial Uji matcha tins!"',
  },
  chicha_san_chen: {
    id: 'chicha_san_chen',
    name: 'Chicha San Chen',
    neighborhood: 'Bancroft Way',
    dailyRevenue: 20,
    icon: 'teapresso_boba',
    badgeColor: '#b37a45',
    perk: 'Bancroft Queue Promo Card',
    dealQuote: '"Everyone waiting for teapresso on Bancroft keeps asking about your booth — let\'s partner up!"',
  },
  jupiter: {
    id: 'jupiter',
    name: 'Jupiter',
    neighborhood: 'Downtown Shattuck',
    dailyRevenue: 22,
    icon: 'woodfire_pizza',
    badgeColor: '#b85a3a',
    perk: 'Beer Garden Patio Showcase',
    dealQuote: '"Looks incredible beside our flickering fire pits — Jupiter is officially your Downtown sponsor!"',
  },
  caffe_strada: {
    id: 'caffe_strada',
    name: 'Caffe Strada',
    neighborhood: 'College & Bancroft',
    dailyRevenue: 16,
    icon: 'coffee_latte',
    badgeColor: '#7a4b2b',
    perk: 'Ivy Pergola Study Table Deal',
    dealQuote: '"Half our patio regulars already swear by your stuff while cramming — count Caffe Strada in!"',
  },
  berkeley_bowl: {
    id: 'berkeley_bowl',
    name: 'Berkeley Bowl Original',
    neighborhood: '2020 Oregon St',
    dailyRevenue: 28,
    icon: 'strawberries',
    badgeColor: '#4f9c4f',
    perk: 'East Bay Flagship Endcap',
    dealQuote: '"Berkeley Bowl has championed local makers for decades — welcome to our legendary Oregon St aisles!"',
  },
  freehouse: {
    id: 'freehouse',
    name: 'The Freehouse',
    neighborhood: 'College & Bancroft',
    dailyRevenue: 24,
    icon: 'pretzel',
    badgeColor: '#6d4c3d',
    perk: 'Tudor Patio Founder Showcase',
    dealQuote: '"Every Cal alum & grad student on our patio is asking where to get these — welcome to The Freehouse!"',
  },
  bampfa: {
    id: 'bampfa',
    name: 'BAMPFA Museum Shop',
    neighborhood: 'Oxford & Center',
    dailyRevenue: 26,
    icon: 'museum',
    badgeColor: '#4a6b82',
    perk: 'Museum Design Gift Curated Shelf',
    dealQuote: '"Our curators love your Berkeley industrial design — we\'d be thrilled to feature it in the BAMPFA shop!"',
  },
  cheese_board_bakery: {
    id: 'cheese_board_bakery',
    name: 'Cheese Board Collective',
    neighborhood: 'North Shattuck',
    dailyRevenue: 28,
    icon: 'cheese_board',
    badgeColor: '#d99126',
    perk: 'Gourmet Ghetto Sidewalk Feature',
    dealQuote: '"Worker-owned craft recognizes student-owned craft! Welcome to North Shattuck!"',
  },
};

export const PARTNER_SHOP_IDS = Object.keys(PARTNER_SHOPS);

// ---------------------------------------------------------------------------
// 8. FIVE STORYLINE MILESTONES ("FROM SPROUL TABLE TO SKYDECK")
// ---------------------------------------------------------------------------
export const MILESTONES = [
  {
    id: 'm1_proof',
    index: 1,
    act: 'Act I',
    title: 'Proof of Concept',
    subtitle: 'First Sproul Pop-Up Launch',
    rewardSummary: 'Upgrades Sproul Booth → Cal Blue & Gold Canopy · Unlocks all Tier-1 Blueprints · +$40',
    rewards: { bucks: 40, credits: 15, valuation: 800, boothTier: 2 },
    storyBeatId: 'm1_proof',
    requirements: [
      {
        key: 'sell_one',
        label: 'Craft & sell 1 product at Your Sproul Launch Booth',
        check: (s) => (s.startup?.unitsSold || 0) >= 1,
      },
      {
        key: 'talk_three',
        label: 'Talk to 3 Berkeley students around campus',
        check: (s) => (s.talkedNpcs?.length || 0) >= 3,
      },
    ],
  },
  {
    id: 'm2_partners',
    index: 2,
    act: 'Act II',
    title: 'Local Love & Pilot Partners',
    subtitle: 'Win Berkeley\'s Beloved Shops',
    rewardSummary: 'Unlocks Passive Shop Partner Daily Revenue · Unlocks Matcha Kit & Anti-Squirrel Box · +$60',
    rewards: { bucks: 60, credits: 15, valuation: 1800 },
    storyBeatId: 'm2_partners',
    requirements: [
      {
        key: 'two_partners',
        label: 'Partner with 2 Berkeley shops (buy/visit after crafting)',
        check: (s) => (s.startup?.partners?.length || 0) >= 2,
      },
      {
        key: 'bart_bowl',
        label: 'Visit Berkeley Bowl Original (walk or BART/Bus hop)',
        check: (s) =>
          Boolean(s.hasBerkeleyBowlGroceries) ||
          (s.transitTrips || 0) >= 1 ||
          (Array.isArray(s.discoveredLandmarks) &&
            (s.discoveredLandmarks.includes('berkeley_bowl') || s.discoveredLandmarks.includes('berkeley_bowl_market'))),
      },
    ],
  },
  {
    id: 'm3_lab_stacks',
    index: 3,
    act: 'Act II',
    title: 'The Lab & The Stacks',
    subtitle: 'Refine Craft & Upgrade to Jacobs Studio',
    rewardSummary: 'Upgrades HQ → Tier 2 Jacobs Makerspace (6 Benches) · Maya\'s Solar Auto-Builder Bot · Lo-Fi Synth!',
    rewards: { bucks: 80, credits: 20, valuation: 3200, hqTier: 2 },
    storyBeatId: 'm3_lab_stacks',
    requirements: [
      {
        key: 'refine_one',
        label: 'Refine 1 product at Jacobs 3D Printer (×2.4) or Haas Desk (×3.4)',
        check: (s) => (s.startup?.productsRefined || 0) >= 1,
      },
      {
        key: 'class_or_study',
        label: 'Attend a lecture OR study at Doe / Moffitt / C.V. Starr',
        check: (s) => (s.classesAttended || 0) >= 1 || (s.studySessions || 0) >= 1,
      },
    ],
  },
  {
    id: 'm4_berkeley_soul',
    index: 4,
    act: 'Act II',
    title: 'Soul of Berkeley',
    subtitle: 'Campus Spirit & SkyDeck Penthouse HQ',
    rewardSummary: 'Upgrades HQ → Tier 3 SkyDeck Penthouse (9 Benches) · One-Tap Harvest Sweep · Carillon Speaker!',
    rewards: { bucks: 120, credits: 20, valuation: 6000, hqTier: 3, boothTier: 3 },
    storyBeatId: 'm4_berkeley_soul',
    requirements: [
      {
        key: 'rub_ball',
        label: 'Rub the 4.0 Ball on the Campanile Esplanade',
        check: (s) => Boolean(s.fourOhBlessed),
      },
      {
        key: 'scenic_visit',
        label: 'Visit Charter Hill (The Big "C") or Faculty Glade',
        check: (s) =>
          Array.isArray(s.discoveredLandmarks) &&
          (s.discoveredLandmarks.includes('big_c_hill') || s.discoveredLandmarks.includes('faculty_glade')),
      },
      {
        key: 'forty_credits',
        label: 'Earn 40 Academic Credits',
        check: (s) => (s.credits || 0) >= 40,
      },
    ],
  },
  {
    id: 'm5_demo_day',
    index: 5,
    act: 'Act III',
    title: 'Greek Theatre Demo Day & Commencement',
    subtitle: 'Outshine BlitzScale Under the Eucalyptus',
    rewardSummary: 'Unlocks Act III Greek Theatre Demo Day Finale & Founder\'s Graduation Diploma!',
    rewards: { bucks: 200, credits: 30, valuation: 12500 },
    storyBeatId: 'm5_demo_day',
    requirements: [
      {
        key: 'highfive_oski',
        label: 'Spot & High-Five Oski the Bear',
        check: (s) => (s.oskiHighFives || 0) >= 1,
      },
      {
        key: 'stadium_or_greek',
        label: 'Visit Memorial Stadium OR Hearst Greek Theatre',
        check: (s) =>
          Array.isArray(s.discoveredLandmarks) &&
          (s.discoveredLandmarks.includes('memorial_stadium') || s.discoveredLandmarks.includes('greek_theatre')),
      },
      {
        key: 'revenue_or_credits',
        label: 'Reach $250 Total Startup Revenue OR 60 Credits',
        check: (s) => (s.startup?.totalRevenue || 0) >= 250 || (s.credits || 0) >= 60,
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// 9. NARRATIVE STORY BEATS
// ---------------------------------------------------------------------------
export const STORY_BEATS = {
  intro_dejvice: {
    id: 'intro_dejvice',
    chapter: 'story.beat.intro.chapter',
    title: 'story.beat.intro.title',
    speakerId: 'dejvice_welcome',
    speakerName: 'story.beat.intro.speakerName',
    speakerRole: 'story.beat.intro.speakerRole',
    mood: 'happy',
    ctaLabel: 'story.beat.intro.cta',
    body: 'story.beat.intro.body',
    appearance: {
      skinTone: 0xecc09d, hairStyle: 'short', hairColor: 0x241b15,
      outfitType: 'hoodie', topColor: 0x003262, bottomColor: 0x242c3a,
      shoeColor: 0x2a2722, accessory: 'lanyard', prop: 'none',
    },
  },
  m1_proof: {
    id: 'm1_proof',
    chapter: 'Act I · Rival Appears!',
    title: 'Enter Chadwick Vance (BlitzScale)',
    speakerId: 'chadwick-vance',
    speakerName: 'Chadwick Vance',
    speakerRole: 'Founder & CEO, BlitzScale (Patagonia Vest)',
    mood: 'smug',
    ctaLabel: 'Challenge Accepted!',
    body: '"Oh, how *quaint*! A 3D-printed folding table on Sproul Plaza? Let me guess — {startupName} is handcrafted with \'community love\'? Ha! My VC-backed BlitzScale app just raised $10M on Sand Hill Road to disrupt campus!"\n\n"Bet you can\'t even land TWO real Berkeley spots like Top Dog, Asha Tea, or The Freehouse as partners. See you at Greek Theatre Demo Day, freshman!"\n\n✨ Milestone 1 Complete! Sproul Booth upgraded to a Cal Blue & Gold Canopy + all Tier-1 Blueprints unlocked!',
  },
  m2_partners: {
    id: 'm2_partners',
    chapter: 'Act II · Community Traction',
    title: 'Berkeley\'s Local Heartbeat',
    speakerId: 'ethan-patel',
    speakerName: 'Ethan Patel',
    speakerRole: 'Haas Business Mentor',
    mood: 'happy',
    ctaLabel: 'Keep Scaling!',
    body: '"WHOA, {playerName}!! Beloved Berkeley icons are stocking {startupName} right on their counters — while Chadwick\'s BlitzScale QR flyers are blowing straight into Strawberry Creek!"\n\n"Your Local Shop Partners will now send you passive Bear Bucks every morning! Next up: polish a build on the Jacobs 3D Printer (×2.4) or Haas Packaging Desk (×3.4) and hit class or Doe Library!"\n\n✨ Milestone 2 Complete! Passive Partner Revenue & Tier-2 Blueprints unlocked!',
  },
  m3_lab_stacks: {
    id: 'm3_lab_stacks',
    chapter: 'Act II · Jacobs Upgrade!',
    title: 'Welcome to Jacobs Makerspace Studio!',
    speakerId: 'maya-chen',
    speakerName: 'Maya Chen',
    speakerRole: 'EECS & CalSol Engineering Lead',
    mood: 'happy',
    ctaLabel: 'Explore Tier 2 Studio!',
    body: '"Surprise, {playerName}!! Jacobs Hall just granted {startupName} a Tier 2 Makerspace Studio with SIX Workbenches — and I built you a floating Solar Auto-Builder Bot that tinkers your benches automatically every morning while you sleep!"\n\n"I also uploaded the Doe Stacks Lo-Fi Pocket Synth blueprint! Next, soak in the Soul of Berkeley: rub the 4.0 Ball, visit the Big C or Faculty Glade, and reach 40 Credits for SkyDeck!"',
  },
  m4_berkeley_soul: {
    id: 'm4_berkeley_soul',
    chapter: 'Act II · SkyDeck Penthouse!',
    title: 'Downtown SkyDeck HQ & Rattled Rival',
    speakerId: 'chadwick-vance',
    speakerName: 'Chadwick Vance',
    speakerRole: 'Visibly Sweating BlitzScale CEO',
    mood: 'shocked',
    ctaLabel: 'Onward to Demo Day!',
    body: '"W-WAIT A SECOND! {startupName} just got accepted into Downtown Berkeley SKYDECK PENTHOUSE HQ?! With NINE Workbenches, a One-Tap Harvest Sweep Bell, AND a Mini Campanile Carillon Speaker?!"\n\n"My Sand Hill Road investors keep asking why every student on Memorial Glade has YOUR sticker on their laptop instead of BlitzScale! Fine — we settle this on stage at the Hearst Greek Theatre Demo Day!"',
  },
  m5_demo_day: {
    id: 'm5_demo_day',
    chapter: 'Act III · Demo Day Unlocked!',
    title: 'All Eyes on the Greek Theatre!',
    speakerId: 'ethan-patel',
    speakerName: 'Ethan Patel',
    speakerRole: 'Haas Demo Day Host',
    mood: 'happy',
    ctaLabel: 'Head to Demo Day!',
    body: '"IT\'S OFFICIAL, {playerName}!! {startupName} has qualified for the Hearst Greek Theatre Demo Day & Commencement Showcase! Oski, Maya, Devon, and all your Local Shop Partners are saving you a spot on stage!"\n\nHead to the Hearst Greek Theatre (or Memorial Glade) whenever you\'re ready to step into the spotlight and claim your Unofficial Founder & Graduation Diploma!',
  },
  demo_day_finale: {
    id: 'demo_day_finale',
    chapter: 'Act III · Greek Theatre Demo Day',
    title: 'Standing Ovation Under the Eucalyptus!',
    speakerId: 'chadwick-vance',
    speakerName: 'Chadwick Vance',
    speakerRole: 'Converted Top Dog Fan & Former Rival',
    mood: 'happy',
    ctaLabel: 'Claim Founder\'s Diploma!',
    body: 'Twilight golden spotlights bathe the classical Doric columns of the Hearst Greek Theatre as thousands of Golden Bears erupt in cheers for {startupName}!\n\nEven Chadwick Vance strolls onstage grinning with a Top Dog garlic frank in hand: "Okay, {playerName}... I was totally wrong. Real craft, real Berkeley community, and real friendships beat empty hype every time. Can I buy a 4.0 Quality Carillon Speaker?"\n\n🎓 CONGRATULATIONS! You\'ve gone From Sproul Table to SkyDeck — claim your Official Founder & Graduation Diploma!',
  },
};

export const SPROUL_CUSTOMER_QUOTES = [
  'Shut up & take my Bear Bucks!!',
  'Way cooler than BlitzScale!',
  'Wait — this is 4.0 Quality?! Instant buy!',
  'OMG my whole dorm floor needs one!',
  'Worth skipping my BlitzScale waitlist for this!',
  'Sather Gate approved! Go Bears!!',
  'How did you 3D-print this in a dorm?! Pure Berkeley magic!',
  'Taking this straight to Memorial Glade!',
  'Even the squirrels are impressed!',
];

// ---------------------------------------------------------------------------
// 10. STATE FACTORY & SAFE MIGRATION (CONTRACT.md §§6.3 & 7.4)
// ---------------------------------------------------------------------------
function xpThresholdForLevel(level) {
  const lv = clamp(Math.floor(Number(level) || 1), 1, 10);
  return 100 + (lv - 1) * 45;
}

export function createStartupState(major = 'hybrid', startupName = 'Dejvice Labs') {
  const majorKey = MAJORS[major] ? major : 'hybrid';
  const majorDef = MAJORS[majorKey];
  const cleanName = (typeof startupName === 'string' && startupName.trim())
    ? startupName.trim().slice(0, 28)
    : 'Dejvice Labs';

  return {
    major: majorKey,
    startupName: cleanName,
    hqTier: 1,
    boothTier: 1,
    totalRevenue: 0,
    valuation: 1000,
    chadwickHype: 5000,
    unitsSold: 0,
    productsRefined: 0,
    itemsCrafted: 0,
    todayRevenue: 0,
    todayPartnerIncome: 0,
    todayUnitsSold: 0,
    todayAutoBotTicks: 0,
    todayValuationGain: 0,
    unlockedBlueprints: [...majorDef.starterBlueprints],
    workbenches: Array(9).fill(null),
    refiners: {
      printer: null,
      packaging: null,
    },
    inventory: [],
    partners: [],
    partnerProspects: [],
    milestonesCompleted: [],
    seenStoryBeats: [],
    pendingStoryBeats: ['intro_dejvice'],
    autoBotUnlocked: false,
    sweepUnlocked: false,
    partnerIncomeUnlocked: false,
    demoDayReady: false,
    demoDayCompleted: false,
    nextProductUid: 1,

    // Section 7.4 Mega-Expansion: Skill Tree, Founder Level, Pitches, Trophies & Campus Events
    level: 1,
    xp: 0,
    xpToNext: xpThresholdForLevel(1),
    skillPoints: 1, // 1 starter SP so players can unlock their first Branch-1 skill right away!
    skills: [],
    trophies: [],
    pitchesWon: 0,
    completedPitches: [],
    boringLecturesSurvived: 0,
    activeEvent: null, // null | 'finals_week' | 'big_game'
  };
}

function normalizeBenchSlot(b) {
  if (!b || typeof b !== 'object' || !b.blueprintId || !BLUEPRINTS[b.blueprintId]) {
    return null;
  }
  const bp = BLUEPRINTS[b.blueprintId];
  const daysRequired = Math.max(1, Number(b.daysRequired) || bp.buildDays);
  const daysDone = clamp(Number(b.daysDone ?? b.progress) || 0, 0, daysRequired);
  const quality = clamp(Number(b.quality ?? b.stars) || 1, 1, 4);
  const ready = Boolean(b.ready || daysDone >= daysRequired);
  return {
    blueprintId: b.blueprintId,
    daysDone,
    daysRequired,
    tinkeredToday: Boolean(b.tinkeredToday),
    quality,
    ready,
  };
}

function normalizeRefinerSlot(r, fallbackStage) {
  if (!r || typeof r !== 'object') return null;
  const inner = r.product && r.product.blueprintId ? r.product : r;
  if (!inner.blueprintId || !BLUEPRINTS[inner.blueprintId]) return null;
  const bp = BLUEPRINTS[inner.blueprintId];
  return {
    uid: inner.uid || `ref_${Date.now()}`,
    blueprintId: bp.id,
    name: bp.name,
    shortName: bp.shortName,
    icon: bp.icon,
    quality: clamp(Number(inner.quality ?? inner.stars) || 1, 1, 4),
    refinedStage: inner.refinedStage || inner.refinement || fallbackStage,
    ready: inner.ready !== undefined ? Boolean(inner.ready) : true,
    startedAt: Number(inner.startedAt) || Date.now(),
  };
}

export function normalizeStartupState(existing, fallbackMajor = 'hybrid', fallbackName = 'Dejvice Labs') {
  const base = createStartupState(existing?.major || fallbackMajor, existing?.startupName || fallbackName);
  if (!existing || typeof existing !== 'object') return base;

  const rawBenches = Array.isArray(existing.workbenches)
    ? existing.workbenches
    : Array.isArray(existing.benches)
      ? existing.benches
      : [];

  const workbenches = Array.from({ length: 9 }, (_, i) => normalizeBenchSlot(rawBenches[i]));

  const inventory = Array.isArray(existing.inventory)
    ? existing.inventory
        .filter((it) => it && it.blueprintId && BLUEPRINTS[it.blueprintId])
        .map((it, idx) => {
          const bp = BLUEPRINTS[it.blueprintId];
          return {
            uid: it.uid || `prod_migrated_${idx + 1}`,
            blueprintId: bp.id,
            name: bp.name,
            shortName: bp.shortName,
            icon: bp.icon,
            quality: clamp(Number(it.quality ?? it.stars) || 1, 1, 4),
            refinedStage: it.refinedStage || it.refinement || 'raw',
            createdDay: Number(it.createdDay) || 1,
          };
        })
    : [];

  const level = clamp(Number(existing.level) || 1, 1, 10);

  return {
    ...base,
    ...existing,
    major: MAJORS[existing.major] ? existing.major : base.major,
    startupName: (typeof existing.startupName === 'string' && existing.startupName.trim())
      ? existing.startupName.trim().slice(0, 28)
      : base.startupName,
    hqTier: clamp(Number(existing.hqTier) || 1, 1, 3),
    boothTier: clamp(Number(existing.boothTier) || 1, 1, 3),
    totalRevenue: Math.max(0, Number(existing.totalRevenue) || 0),
    valuation: Math.max(500, Number(existing.valuation) || 1000),
    chadwickHype: Math.max(1000, Number(existing.chadwickHype) || 5000),
    unitsSold: Math.max(0, Number(existing.unitsSold) || 0),
    productsRefined: Math.max(0, Number(existing.productsRefined ?? existing.itemsRefined) || 0),
    itemsCrafted: Math.max(0, Number(existing.itemsCrafted) || 0),
    todayRevenue: Math.max(0, Number(existing.todayRevenue) || 0),
    todayPartnerIncome: Math.max(0, Number(existing.todayPartnerIncome) || 0),
    todayUnitsSold: Math.max(0, Number(existing.todayUnitsSold) || 0),
    todayAutoBotTicks: Math.max(0, Number(existing.todayAutoBotTicks) || 0),
    todayValuationGain: Math.max(0, Number(existing.todayValuationGain) || 0),
    unlockedBlueprints: Array.isArray(existing.unlockedBlueprints) && existing.unlockedBlueprints.length
      ? [...new Set(existing.unlockedBlueprints.filter((id) => Boolean(BLUEPRINTS[id])))]
      : base.unlockedBlueprints,
    workbenches,
    refiners: {
      printer: normalizeRefinerSlot(existing.refiners?.printer, 'polished'),
      packaging: normalizeRefinerSlot(existing.refiners?.packaging, 'boxed'),
    },
    inventory,
    partners: Array.isArray(existing.partners) ? [...new Set(existing.partners.filter((id) => Boolean(PARTNER_SHOPS[id])))] : [],
    partnerProspects: Array.isArray(existing.partnerProspects) ? [...new Set(existing.partnerProspects)] : [],
    milestonesCompleted: Array.isArray(existing.milestonesCompleted) ? [...new Set(existing.milestonesCompleted)] : [],
    seenStoryBeats: Array.isArray(existing.seenStoryBeats) ? [...new Set(existing.seenStoryBeats)] : [],
    pendingStoryBeats: Array.isArray(existing.pendingStoryBeats) ? [...existing.pendingStoryBeats] : [],
    autoBotUnlocked: Boolean(existing.autoBotUnlocked),
    sweepUnlocked: Boolean(existing.sweepUnlocked),
    partnerIncomeUnlocked: Boolean(existing.partnerIncomeUnlocked || (existing.milestonesCompleted || []).includes('m2_partners')),
    demoDayReady: Boolean(existing.demoDayReady || existing.demoDayUnlocked || (existing.milestonesCompleted || []).includes('m5_demo_day')),
    demoDayCompleted: Boolean(existing.demoDayCompleted),
    nextProductUid: Math.max(inventory.length + 1, Number(existing.nextProductUid) || 1),
    // Mega-expansion fields
    level,
    xp: Math.max(0, Number(existing.xp) || 0),
    xpToNext: xpThresholdForLevel(level),
    skillPoints: Number.isFinite(existing.skillPoints) ? Math.max(0, existing.skillPoints) : 1,
    skills: Array.isArray(existing.skills) ? [...new Set(existing.skills.filter((id) => Boolean(SKILL_TREE[id])))] : [],
    trophies: Array.isArray(existing.trophies) ? [...new Set(existing.trophies.filter((id) => Boolean(TROPHY_CATALOG[id])))] : [],
    pitchesWon: Math.max(0, Number(existing.pitchesWon) || 0),
    completedPitches: Array.isArray(existing.completedPitches) ? [...new Set(existing.completedPitches)] : [],
    boringLecturesSurvived: Math.max(0, Number(existing.boringLecturesSurvived) || 0),
    activeEvent: existing.activeEvent || null,
  };
}

function ensureStartup(state) {
  if (!state) return null;
  if (!state.startup) {
    state.startup = createStartupState(state.major || 'hybrid', state.startupName || 'Dejvice Labs');
  }
  if (!Array.isArray(state.startup.skills)) state.startup.skills = [];
  if (!Array.isArray(state.startup.trophies)) state.startup.trophies = [];
  if (!Array.isArray(state.startup.completedPitches)) state.startup.completedPitches = [];
  if (!Number.isFinite(state.startup.level)) state.startup.level = 1;
  if (!Number.isFinite(state.startup.xp)) state.startup.xp = 0;
  if (!Number.isFinite(state.startup.xpToNext)) state.startup.xpToNext = xpThresholdForLevel(state.startup.level);
  if (!Number.isFinite(state.startup.skillPoints)) state.startup.skillPoints = 1;
  return state.startup;
}

export function hasSkill(state, skillId) {
  return Boolean(state?.startup?.skills?.includes(skillId));
}

export function getEnergyDrainMultiplier(state) {
  return hasSkill(state, 'caffeine_mastery') ? 0.7 : 1.0;
}

export function getUnlockedBenchCount(state) {
  const tier = clamp(Number(state?.startup?.hqTier) || 1, 1, 3);
  if (tier >= 3) return 9;
  if (tier === 2) return 6;
  return 3;
}

export function getUnlockedBlueprints(state) {
  const st = ensureStartup(state);
  const unlockedSet = new Set(st?.unlockedBlueprints || []);
  return BLUEPRINT_ORDER
    .filter((id) => unlockedSet.has(id))
    .map((id) => BLUEPRINTS[id]);
}

// ---------------------------------------------------------------------------
// 11. FOUNDER LEVEL, XP, SKILL TREE, PITCHES, BORING CLASS & TROPHIES
// ---------------------------------------------------------------------------
export function addFounderXp(state, xp = 15, audio = null) {
  const st = ensureStartup(state);
  if (!st) return { level: 1, xp: 0, xpToNext: 100, leveledUp: false, levelsGained: 0, skillPoints: 0 };

  const gain = Math.max(0, Math.round(Number(xp) || 0));
  if (gain <= 0) {
    return { level: st.level, xp: st.xp, xpToNext: st.xpToNext, leveledUp: false, levelsGained: 0, skillPoints: st.skillPoints };
  }

  st.xp += gain;
  let levelsGained = 0;
  while (st.level < 10 && st.xp >= st.xpToNext) {
    st.xp -= st.xpToNext;
    st.level += 1;
    st.skillPoints += 1;
    st.xpToNext = xpThresholdForLevel(st.level);
    st.valuation = (st.valuation || 1000) + 350;
    levelsGained += 1;
  }
  if (st.level >= 10) {
    st.xp = Math.min(st.xp, st.xpToNext);
  }

  if (levelsGained > 0) {
    audio?.playBlessingChime?.();
  }

  return {
    level: st.level,
    xp: st.xp,
    xpToNext: st.xpToNext,
    gained: gain,
    leveledUp: levelsGained > 0,
    levelsGained,
    skillPoints: st.skillPoints,
    toast: levelsGained > 0 ? `🌟 Founder Level ${st.level}! +${levelsGained} Skill Point earned — open [J] → Skills!` : null,
  };
}

export function unlockSkill(state, skillId, audio = null) {
  const st = ensureStartup(state);
  const skill = SKILL_TREE[skillId];
  if (!st || !skill) return { ok: false, reason: 'Unknown skill' };

  if (st.skills.includes(skillId)) {
    return { ok: false, reason: `${skill.name} is already unlocked!` };
  }
  if (skill.requires && !st.skills.includes(skill.requires)) {
    const reqName = SKILL_TREE[skill.requires]?.name || skill.requires;
    return { ok: false, reason: `Unlock "${reqName}" first!` };
  }
  const spCost = skill.spCost || 1;
  if (state.mode !== 'free' && (st.skillPoints || 0) < spCost) {
    audio?.playClick?.();
    return { ok: false, reason: `Need ${spCost} Skill Point (earn Founder XP from classes, 3D printing, Sproul sales & minigames)!` };
  }
  const bucksCost = skill.bucksCost || 0;
  if (state.mode !== 'free' && bucksCost > 0 && (state.bucks || 0) < bucksCost) {
    audio?.playClick?.();
    return { ok: false, reason: `Need $${bucksCost} Bear Bucks to fund ${skill.name} (you have $${state.bucks || 0})!` };
  }

  if ((st.skillPoints || 0) >= spCost) st.skillPoints -= spCost;
  if (bucksCost > 0 && (state.bucks || 0) >= bucksCost) adjustBucks(state, -bucksCost);

  st.skills.push(skillId);
  let hqUpgraded = false;

  // Apply immediate structural unlocks
  if (Array.isArray(skill.unlocksBlueprints)) {
    for (const bpId of skill.unlocksBlueprints) {
      if (BLUEPRINTS[bpId] && !st.unlockedBlueprints.includes(bpId)) {
        st.unlockedBlueprints.push(bpId);
      }
    }
  }
  if (skillId === 'dorm_upgrade_1') {
    if (st.hqTier < 2) {
      st.hqTier = 2;
      hqUpgraded = true;
    }
    st.autoBotUnlocked = true;
    st.valuation = (st.valuation || 1000) + 1800;
  } else if (skillId === 'dorm_upgrade_2') {
    if (st.hqTier < 3) {
      st.hqTier = 3;
      hqUpgraded = true;
    }
    st.autoBotUnlocked = true;
    st.sweepUnlocked = true;
    if (st.boothTier < 3) st.boothTier = 3;
    if (!st.unlockedBlueprints.includes('golden_carillon')) st.unlockedBlueprints.push('golden_carillon');
    st.valuation = (st.valuation || 1000) + 4200;
  } else {
    st.valuation = (st.valuation || 1000) + 600;
  }

  audio?.playMilestoneFanfare?.();
  return {
    ok: true,
    skill,
    hqUpgraded,
    hqTier: st.hqTier,
    skillPointsRemaining: st.skillPoints,
    toast: `✨ Unlocked Skill: ${skill.icon} ${skill.name}! ${skill.summary}`,
  };
}

export function getPitchChallenge(id = 'local_shop_pitch') {
  const key = PITCH_CHALLENGES[id] ? id : 'local_shop_pitch';
  const raw = PITCH_CHALLENGES[key];
  return {
    ...raw,
    questions: raw.questions.map((q) => ({
      prompt: q.prompt,
      choices: q.choices.map((c) => ({ ...c })),
    })),
  };
}

export function evaluatePitchResult(state, pitchId, score = 0, audio = null) {
  const st = ensureStartup(state);
  const pitch = PITCH_CHALLENGES[pitchId] || PITCH_CHALLENGES.local_shop_pitch;
  if (!st || !pitch) return { ok: false, won: false, reason: 'Invalid pitch' };

  const numScore = clamp(Number(score) || 0, 0, 6);
  const maxScore = (pitch.questions?.length || 3) * 2;
  const passed = numScore >= 3; // 3+/6 wins the round!
  const bonusMult = hasSkill(state, 'pitch_charm') ? 1.25 : 1.0;

  let bucksEarned = 0;
  let valuationGain = 0;
  let xpEarned = 20;

  if (passed) {
    const perfectBonus = numScore >= maxScore ? 1.25 : 1.0;
    bucksEarned = Math.round(pitch.rewardBucks * bonusMult * perfectBonus);
    valuationGain = Math.round(pitch.valuationBonus * perfectBonus);
    xpEarned = pitch.xpReward || 60;

    adjustBucks(state, bucksEarned);
    adjustVibe(state, 24);
    st.totalRevenue = (st.totalRevenue || 0) + bucksEarned;
    st.valuation = (st.valuation || 1000) + valuationGain;
    st.todayValuationGain = (st.todayValuationGain || 0) + valuationGain;
    st.pitchesWon = (st.pitchesWon || 0) + 1;
    if (!st.completedPitches.includes(pitch.id)) st.completedPitches.push(pitch.id);
    audio?.playMilestoneFanfare?.();
  } else {
    bucksEarned = 25; // Encouraging stipend for pitching!
    adjustBucks(state, bucksEarned);
    adjustVibe(state, 8);
    audio?.playPickup?.();
  }

  const xpResult = addFounderXp(state, xpEarned, audio);
  const milestoneRes = evaluateMilestones(state, audio);

  return {
    ok: true,
    won: passed,
    perfect: numScore >= maxScore,
    pitchId: pitch.id,
    title: pitch.title,
    score: numScore,
    maxScore,
    bucksEarned,
    valuationGain,
    xpEarned,
    xpResult,
    milestoneRes,
    summary: passed
      ? `🎉 FUNDED! You crushed ${pitch.title} (${numScore}/${maxScore})! Earned +$${bucksEarned} Bear Bucks, +$${valuationGain} Valuation & +${xpEarned} Founder XP!`
      : `Good practice at ${pitch.title} (${numScore}/${maxScore})! Earned +$${bucksEarned} pitch feedback stipend & +${xpEarned} XP — try again anytime!`,
  };
}

export function runBoringLecture(state, choice = 'doodle', audio = null) {
  const st = ensureStartup(state);
  if (!st) return null;

  const pick = String(choice || 'doodle').toLowerCase();
  const drainMult = getEnergyDrainMultiplier(state);
  st.boringLecturesSurvived = (st.boringLecturesSurvived || 0) + 1;
  state.classesAttended = (state.classesAttended || 0) + 1;
  if (state.todayStats) state.todayStats.classesAttended = (state.todayStats.classesAttended || 0) + 1;

  let discoveredSecret = false;
  let creditsGain = 15;
  let gpaGain = 0.12;
  let bucksGain = 14;
  let energyDelta = -Math.round(10 * drainMult);
  let vibeDelta = 8;
  let xpGain = 25;
  let title = 'Evans Hall 8:00 AM Lecture Survived!';
  let body = '';

  if (pick === 'coffee' || pick === 'espresso' || pick === 'awake') {
    gpaGain = 0.16;
    energyDelta = -Math.round(6 * drainMult);
    vibeDelta = 10;
    body = 'You power through an intense 8:00 AM differential equations proof in Evans Hall powered by pure Berkeley caffeine! While half the lecture hall nods off, your crisp notes earn professor praise (+15 Credits, +0.16 GPA, +25 Founder XP)!';
    audio?.playPickup?.();
  } else if (pick === 'nap' || pick === 'sleep') {
    creditsGain = 10;
    gpaGain = 0.04;
    energyDelta = 18;
    vibeDelta = 14;
    xpGain = 15;
    body = 'You curl up in the back row of Evans Hall for a legendary 12-minute micro-nap to the soothing drone of chalk on slate. Somehow you wake up right as the exam hint is announced! (+18 Energy, +10 Credits, +15 XP)';
    audio?.playYawn?.();
  } else {
    // 'doodle' — discover the secret Daydream CAD Blueprint!
    if (!st.unlockedBlueprints.includes('daydream_cad')) {
      st.unlockedBlueprints.push('daydream_cad');
      discoveredSecret = true;
    }
    vibeDelta = 18;
    xpGain = 30;
    body = discoveredSecret
      ? 'While fighting sleep in Evans Hall at 8:00 AM, your margin doodles turn into an ingenious planetary-gear CAD sketch!\n\n✨ SECRET BLUEPRINT UNLOCKED: "Daydream Campanile Kinetic Clock" (Base $105) — build it on any Studio Workbench! (+15 Credits, +30 Founder XP)'
      : 'You refine your 3D-printer CAD gears in the margins of your Evans Hall notebook while half-listening to linear algebra! (+15 Credits, +0.12 GPA, +30 Founder XP)';
    audio?.playBlessingChime?.();
  }

  if (state.mode !== 'free' || energyDelta > 0) adjustEnergy(state, energyDelta);
  adjustVibe(state, vibeDelta);
  adjustBucks(state, bucksGain);
  adjustGpa(state, gpaGain);
  const credRes = adjustCredits(state, creditsGain);
  const xpResult = addFounderXp(state, xpGain, audio);
  const milestoneRes = evaluateMilestones(state, audio);

  return {
    ok: true,
    choice: pick,
    title,
    subtitle: `+${creditsGain} Credits · +${gpaGain.toFixed(2)} GPA · +${xpGain} Founder XP`,
    body,
    discoveredSecret,
    secretBlueprintId: discoveredSecret ? 'daydream_cad' : null,
    statsDelta: { credits: creditsGain, gpa: gpaGain, bucks: bucksGain, energy: energyDelta, vibe: vibeDelta, xp: xpGain },
    xpResult,
    milestoneRes,
    graduationReady: Boolean(state.graduationReady || credRes.justReachedGraduation),
  };
}

export function awardTrophy(state, trophyId, audio = null) {
  const st = ensureStartup(state);
  const trophy = TROPHY_CATALOG[trophyId];
  if (!st || !trophy) return { awarded: false, alreadyHad: false, trophy: null };

  if (st.trophies.includes(trophyId)) {
    return { awarded: false, alreadyHad: true, trophy };
  }

  st.trophies.push(trophyId);
  st.valuation = (st.valuation || 1000) + 1000;
  st.todayValuationGain = (st.todayValuationGain || 0) + 1000;
  const xpResult = addFounderXp(state, 50, audio);
  audio?.playMilestoneFanfare?.();

  return {
    awarded: true,
    alreadyHad: false,
    trophy,
    xpResult,
    toast: `🏆 TROPHY EARNED: ${trophy.icon} ${trophy.name}! Now displayed in your Studio HQ!`,
  };
}

// ---------------------------------------------------------------------------
// 12. MULTIPLICATIVE PAYOUT & QUALITY FORMULAS (WITH SKILL TREE PERKS!)
// ---------------------------------------------------------------------------
export function estimateProductValue(state, productOrBlueprintId, quality = null, refinedStage = null) {
  if (!productOrBlueprintId) return 0;
  let qArg = quality;
  let refArg = refinedStage;
  if (typeof qArg === 'string' && REFINEMENT_TIERS[qArg] && !refArg) {
    refArg = qArg;
    qArg = null;
  }

  let bpId = null;
  let q = 1;
  let ref = 'raw';

  if (typeof productOrBlueprintId === 'string') {
    bpId = productOrBlueprintId;
    q = clamp(Number(qArg) || 1, 1, 4);
    ref = refArg || 'raw';
  } else {
    bpId = productOrBlueprintId.blueprintId || productOrBlueprintId.id;
    q = clamp(Number(qArg ?? productOrBlueprintId.quality ?? productOrBlueprintId.stars) || 1, 1, 4);
    ref = refArg || productOrBlueprintId.refinedStage || productOrBlueprintId.refinement || 'raw';
  }

  const bp = BLUEPRINTS[bpId];
  const basePrice = bp ? bp.basePrice : 26;
  const starMult = QUALITY_TIERS[q]?.mult || 1.0;
  const refineMult = REFINEMENT_TIERS[ref]?.mult || 1.0;
  const majorDef = MAJORS[state?.startup?.major] || MAJORS.hybrid;
  const majorMult = majorDef.saleMult || 1.0;
  const partnerCount = state?.startup?.partners?.length || 0;
  const partnerMult = 1 + partnerCount * 0.05;
  const skillMult = hasSkill(state, 'pitch_charm') ? 1.25 : 1.0;
  return Math.floor(basePrice * starMult * refineMult * majorMult * partnerMult * skillMult);
}

export const computeProductPrice = estimateProductValue;

function rollQualityStars(state, currentQuality = 1) {
  const majorDef = MAJORS[state?.startup?.major] || MAJORS.hybrid;
  let founderBonus = 0;
  if (state?.founderBuff && (!state.founderBuff.expiresAt || state.founderBuff.expiresAt > Date.now())) {
    founderBonus = Number(state.founderBuff.qualityBonus) || 0;
  }
  const blessBonus = state?.fourOhBlessed ? 0.10 : 0;
  const gpaBonus = Math.max(0, ((state?.gpa || 3.2) - 3.2) * 0.18);
  const filamentBonus = hasSkill(state, 'carbon_filament') ? 0.30 : 0;
  const totalBonus = (majorDef.qualityBonus || 0) + founderBonus + blessBonus + gpaBonus + filamentBonus;

  const r = Math.random() - totalBonus;
  let rolled = 1;
  if (r < 0.08) rolled = 4;       // 4.0 Quality!
  else if (r < 0.28) rolled = 3;  // Gold
  else if (r < 0.60) rolled = 2;  // Silver
  else rolled = 1;

  return Math.max(currentQuality || 1, rolled);
}

// ---------------------------------------------------------------------------
// 13. WORKBENCH SLOTS & DAILY CRAFTING LOOP
// ---------------------------------------------------------------------------
export function startWorkbenchProject(state, slotIdx, blueprintId, audio = null) {
  const st = ensureStartup(state);
  if (!st) return { ok: false, reason: 'No game state' };

  const idx = Math.floor(Number(slotIdx));
  const unlockedCount = getUnlockedBenchCount(state);
  if (!Number.isFinite(idx) || idx < 0 || idx >= unlockedCount) {
    return { ok: false, reason: `Upgrade your Studio HQ to unlock Workbench #${idx + 1}!` };
  }

  if (st.workbenches[idx]) {
    return { ok: false, reason: 'This workbench already has an active project!' };
  }

  const bp = BLUEPRINTS[blueprintId];
  if (!bp) return { ok: false, reason: 'Unknown blueprint' };

  if (!st.unlockedBlueprints.includes(blueprintId) && state.mode !== 'free') {
    return { ok: false, reason: `Unlock ${bp.name} via its Story Milestone or Skill Tree first!` };
  }

  if (state.mode !== 'free' && (state.bucks || 0) < bp.cost) {
    audio?.playClick?.();
    return {
      ok: false,
      reason: `Need $${bp.cost} Bear Bucks for parts/filament (you have $${state.bucks || 0}). Attend a class or sell on Sproul!`,
    };
  }

  if ((state.bucks || 0) >= bp.cost) {
    adjustBucks(state, -bp.cost);
  }

  // Rapid Slicer skill trims 1 day off 2+ day builds!
  const effectiveDays = hasSkill(state, 'cad_speed') ? Math.max(1, bp.buildDays - 1) : bp.buildDays;

  const slot = {
    blueprintId,
    daysDone: 0,
    daysRequired: effectiveDays,
    tinkeredToday: false,
    quality: 1,
    ready: false,
  };
  st.workbenches[idx] = slot;

  audio?.playTinker?.();
  return {
    ok: true,
    slotIndex: idx,
    blueprint: bp,
    bench: { ...slot },
    toast: `Started ${bp.name} on Bench #${idx + 1} (${effectiveDays}d)! Click [Tinker Today] to build!`,
  };
}

export function tinkerWorkbenchSlot(state, slotIdx, audio = null) {
  const st = ensureStartup(state);
  if (!st) return { ok: false, reason: 'No game state' };

  const idx = Math.floor(Number(slotIdx));
  const bench = st.workbenches[idx];
  if (!bench || !bench.blueprintId) {
    return { ok: false, reason: 'Start a blueprint on this workbench first!' };
  }
  if (bench.ready) {
    return { ok: false, reason: 'Creation is complete! Click [Harvest] to collect it!' };
  }
  if (bench.tinkeredToday) {
    return { ok: false, reason: 'Already tinkered today! Sleep at your Dorm bed to continue tomorrow.' };
  }

  const majorDef = MAJORS[st.major] || MAJORS.hybrid;
  const rawCost = state.mode === 'free' ? 0 : majorDef.tinkerEnergyCost;
  const energyCost = Math.round(rawCost * getEnergyDrainMultiplier(state));
  if (energyCost > 0 && (state.energy || 0) < energyCost) {
    audio?.playClick?.();
    return { ok: false, reason: 'Low Energy! Grab a Top Dog, Boba, or nap in your bed to recharge.' };
  }

  if (energyCost > 0) adjustEnergy(state, -energyCost);
  adjustVibe(state, 4);

  bench.daysDone = Math.min(bench.daysRequired, bench.daysDone + 1);
  bench.tinkeredToday = true;
  bench.quality = rollQualityStars(state, bench.quality);
  if (bench.daysDone >= bench.daysRequired) {
    bench.ready = true;
  }

  const xpResult = addFounderXp(state, 12, audio);
  const bp = BLUEPRINTS[bench.blueprintId];
  const qInfo = QUALITY_TIERS[bench.quality] || QUALITY_TIERS[1];
  audio?.playTinker?.();

  return {
    ok: true,
    slotIndex: idx,
    ready: bench.ready,
    quality: bench.quality,
    qualityLabel: qInfo.label,
    blueprint: bp,
    bench: { ...bench },
    energySpent: energyCost,
    xpResult,
    toast: bench.ready
      ? `✨ ${bp.shortName} COMPLETE (${qInfo.label} ${qInfo.shortLabel})! Ready to Harvest!`
      : `🔧 Tinkered ${bp.shortName} (${bench.daysDone}/${bench.daysRequired} days · ${qInfo.shortLabel})!`,
  };
}

export function harvestWorkbenchSlot(state, slotIdx, audio = null) {
  const st = ensureStartup(state);
  if (!st) return { ok: false, reason: 'No game state' };

  const idx = Math.floor(Number(slotIdx));
  const bench = st.workbenches[idx];
  if (!bench || !bench.blueprintId) {
    return { ok: false, reason: 'Workbench is empty.' };
  }
  if (!bench.ready) {
    return { ok: false, reason: `Still building (${bench.daysDone}/${bench.daysRequired} days). Tinker or sleep first!` };
  }

  const bp = BLUEPRINTS[bench.blueprintId];
  const product = {
    uid: `prod_${st.nextProductUid++}`,
    blueprintId: bp.id,
    name: bp.name,
    shortName: bp.shortName,
    icon: bp.icon,
    quality: bench.quality || 1,
    refinedStage: 'raw',
    createdDay: state.day || 1,
  };

  st.inventory.push(product);
  st.itemsCrafted = (st.itemsCrafted || 0) + 1;
  st.workbenches[idx] = null;

  const xpResult = addFounderXp(state, 20, audio);
  const qInfo = QUALITY_TIERS[product.quality] || QUALITY_TIERS[1];
  const estPrice = estimateProductValue(state, product);
  audio?.playPickup?.();

  return {
    ok: true,
    slotIndex: idx,
    product,
    estimatedPrice: estPrice,
    xpResult,
    toast: `📦 Harvested ${qInfo.label} ${bp.shortName} (~$${estPrice} raw · 3D-print refine up to 3.4×!)`,
  };
}

export function sweepAllWorkbenches(state, audio = null) {
  const st = ensureStartup(state);
  if (!st) return { ok: false, reason: 'No game state' };
  if (!st.sweepUnlocked && state.mode !== 'free') {
    return { ok: false, reason: 'Complete Milestone 4 or unlock Downtown SkyDeck Office skill for One-Tap Harvest Sweep!' };
  }

  const unlockedCount = getUnlockedBenchCount(state);
  let harvestedCount = 0;
  let tinkeredCount = 0;
  const harvestedProducts = [];
  let chimeStep = 0;

  for (let i = 0; i < unlockedCount; i++) {
    const bench = st.workbenches[i];
    if (!bench || !bench.blueprintId) continue;

    if (bench.ready) {
      const h = harvestWorkbenchSlot(state, i, null);
      if (h.ok) {
        harvestedCount++;
        harvestedProducts.push(h.product);
        audio?.playHarvestSweep?.(chimeStep++);
      }
    } else if (!bench.tinkeredToday) {
      const t = tinkerWorkbenchSlot(state, i, null);
      if (t.ok) {
        tinkeredCount++;
        audio?.playHarvestSweep?.(chimeStep++);
        if (t.ready) {
          const h2 = harvestWorkbenchSlot(state, i, null);
          if (h2.ok) {
            harvestedCount++;
            harvestedProducts.push(h2.product);
            audio?.playHarvestSweep?.(chimeStep++);
          }
        }
      }
    }
  }

  if (harvestedCount === 0 && tinkeredCount === 0) {
    audio?.playClick?.();
    return {
      ok: false,
      harvestedCount: 0,
      tinkeredCount: 0,
      reason: 'All active benches are already tended or empty! Start new blueprints to sweep!',
    };
  }

  return {
    ok: true,
    harvestedCount,
    tinkeredCount,
    harvestedProducts,
    toast: `🔔 Morning Sweep! Tinkered ${tinkeredCount} & harvested ${harvestedCount} creations!`,
  };
}

// ---------------------------------------------------------------------------
// 14. STARDEW "MILK-TO-CHEESE" REFINERS (3D PRINTER ×2.4 & HAAS PACKAGING ×3.4)
// ---------------------------------------------------------------------------
export function startRefining(state, stationKind, productIdx, audio = null) {
  const st = ensureStartup(state);
  if (!st) return { ok: false, reason: 'No game state' };

  const kind = stationKind === 'packaging' || stationKind === 'station_packaging' ? 'packaging' : 'printer';
  const stationDef = REFINERY_STATIONS[kind];
  if (st.refiners[kind]) {
    return { ok: false, reason: 'Collect the finished creation on this station first!' };
  }

  const idx = Math.floor(Number(productIdx));
  if (!Number.isFinite(idx) || idx < 0 || idx >= st.inventory.length) {
    return { ok: false, reason: 'Pick a crafted creation from your studio inventory!' };
  }

  const item = st.inventory[idx];
  const currentStage = item.refinedStage || 'raw';
  if (!stationDef.accepts.includes(currentStage)) {
    return {
      ok: false,
      reason: kind === 'printer'
        ? 'Already 3D-polished or boxed! Send it to the Haas Packaging Desk or Sproul Booth!'
        : 'Already a Boxed Launch Edition (3.4× max value)! Ready to sell on Sproul!',
    };
  }

  const beforePrice = estimateProductValue(state, item);
  st.inventory.splice(idx, 1);

  // Carbon & Resin Filament skill gives a chance to boost Star Quality by +1 during 3D printing!
  let nextQuality = item.quality || 1;
  if (kind === 'printer' && hasSkill(state, 'carbon_filament') && nextQuality < 4 && Math.random() < 0.45) {
    nextQuality = Math.min(4, nextQuality + 1);
  }

  const batchQty = (kind === 'printer' && hasSkill(state, 'multi_printer')) ? 2 : 1;

  const refinedSlot = {
    uid: item.uid,
    blueprintId: item.blueprintId,
    name: item.name || BLUEPRINTS[item.blueprintId]?.name || item.blueprintId,
    shortName: item.shortName || BLUEPRINTS[item.blueprintId]?.shortName || item.blueprintId,
    icon: item.icon || BLUEPRINTS[item.blueprintId]?.icon || item.blueprintId,
    quality: nextQuality,
    refinedStage: stationDef.outputStage,
    batchQty,
    ready: true,
    startedAt: Date.now(),
    createdDay: item.createdDay || state.day || 1,
  };
  st.refiners[kind] = refinedSlot;

  const afterPrice = estimateProductValue(state, refinedSlot);

  if (kind === 'printer') audio?.playPrinterHum?.();
  else audio?.playPackagePop?.();

  const batchTag = batchQty > 1 ? ` (${batchQty}× Multi-Printer Batch!)` : '';
  return {
    ok: true,
    stationKind: kind,
    product: refinedSlot,
    batchQty,
    beforePrice,
    afterPrice,
    toast: kind === 'printer'
      ? `🖨️ 3D Printer polished ${refinedSlot.shortName} → ${stationDef.outputLabel}${batchTag} ($${beforePrice} → $${afterPrice})! Click [Collect]!`
      : `🎁 Haas Desk boxed ${refinedSlot.shortName} → ${stationDef.outputLabel} ($${beforePrice} → $${afterPrice})! Click [Collect]!`,
  };
}

export function collectRefined(state, stationKind, audio = null) {
  const st = ensureStartup(state);
  if (!st) return { ok: false, reason: 'No game state' };

  const kind = stationKind === 'packaging' || stationKind === 'station_packaging' ? 'packaging' : 'printer';
  const slot = st.refiners[kind];
  if (!slot) {
    return { ok: false, reason: 'Nothing waiting to collect on this station.' };
  }

  const batchQty = Math.max(1, Number(slot.batchQty) || ((kind === 'printer' && hasSkill(state, 'multi_printer')) ? 2 : 1));
  const collected = [];

  for (let b = 0; b < batchQty; b++) {
    const product = {
      uid: b === 0 ? (slot.uid || `prod_${st.nextProductUid++}`) : `prod_${st.nextProductUid++}`,
      blueprintId: slot.blueprintId,
      name: slot.name || BLUEPRINTS[slot.blueprintId]?.name || slot.blueprintId,
      shortName: slot.shortName || BLUEPRINTS[slot.blueprintId]?.shortName || slot.blueprintId,
      icon: slot.icon || BLUEPRINTS[slot.blueprintId]?.icon || slot.blueprintId,
      quality: slot.quality || 1,
      refinedStage: slot.refinedStage || (kind === 'printer' ? 'polished' : 'boxed'),
      createdDay: slot.createdDay || state.day || 1,
    };
    st.inventory.push(product);
    collected.push(product);
  }

  st.refiners[kind] = null;
  st.productsRefined = (st.productsRefined || 0) + batchQty;
  adjustVibe(state, 8);

  const primary = collected[0];
  const estPrice = estimateProductValue(state, primary);
  const xpResult = addFounderXp(state, 25 * batchQty, audio);
  const milestoneRes = evaluateMilestones(state, audio);
  audio?.playPickup?.();

  return {
    ok: true,
    stationKind: kind,
    product: primary,
    products: collected,
    batchQty,
    estimatedPrice: estPrice,
    xpResult,
    milestoneRes,
    toast: batchQty > 1
      ? `🖨️ Multi-Printer Rack! Collected ${batchQty}× ${REFINEMENT_TIERS[primary.refinedStage].badge} ${primary.shortName} ($${estPrice} each)!`
      : `✨ Collected ${REFINEMENT_TIERS[primary.refinedStage].badge} ${primary.shortName} (worth $${estPrice} on Sproul)!`,
  };
}

// ---------------------------------------------------------------------------
// 15. SPROUL PLAZA POP-UP LAUNCH BOOTH SALES
// ---------------------------------------------------------------------------
export function sellAtSproulBooth(state, productIdx, nearbyNpcs = [], audio = null) {
  const st = ensureStartup(state);
  if (!st) return { ok: false, reason: 'No game state' };

  const idx = Math.floor(Number(productIdx));
  if (!Number.isFinite(idx) || idx < 0 || idx >= st.inventory.length) {
    return { ok: false, reason: 'No crafted product in studio inventory! Build one at your Dorm/Studio Workbench first!' };
  }

  const product = st.inventory[idx];
  const price = estimateProductValue(state, product);
  st.inventory.splice(idx, 1);

  adjustBucks(state, price);
  adjustVibe(state, 14);
  state.spirit = (state.spirit || 0) + 6;

  st.totalRevenue = (st.totalRevenue || 0) + price;
  st.unitsSold = (st.unitsSold || 0) + 1;
  const valGain = Math.round(price * 4.5);
  st.valuation = (st.valuation || 1000) + valGain;

  st.todayRevenue = (st.todayRevenue || 0) + price;
  st.todayUnitsSold = (st.todayUnitsSold || 0) + 1;
  st.todayValuationGain = (st.todayValuationGain || 0) + valGain;

  // Early-adopter friendship bump for nearby Sproul students!
  const npcs = Array.isArray(nearbyNpcs) ? nearbyNpcs.slice(0, 4) : [];
  if (npcs.length > 0) {
    if (!state.friendship) state.friendship = {};
    for (const npc of npcs) {
      if (npc?.id) {
        state.friendship[npc.id] = clamp((state.friendship[npc.id] || 0) + 20, 0, 500);
      }
    }
  }

  // Convert any previously visited partner prospects once you launch on Sproul!
  const newlySignedPartners = [];
  if (Array.isArray(st.partnerProspects) && st.partnerProspects.length > 0) {
    const prospects = [...st.partnerProspects];
    st.partnerProspects = [];
    for (const sid of prospects) {
      const pRes = unlockShopPartner(state, sid, null);
      if (pRes.unlocked) newlySignedPartners.push(pRes.partner);
    }
  }

  audio?.playCashRegister?.();
  const xpResult = addFounderXp(state, 30, audio);
  const milestoneRes = evaluateMilestones(state, audio);

  const quote = SPROUL_CUSTOMER_QUOTES[(st.unitsSold - 1) % SPROUL_CUSTOMER_QUOTES.length];
  const qBadge = QUALITY_TIERS[product.quality || 1]?.shortLabel || '★';
  const refBadge = REFINEMENT_TIERS[product.refinedStage || 'raw']?.badge || 'Proto';

  return {
    ok: true,
    product,
    price,
    valuationGain: valGain,
    newValuation: st.valuation,
    quote,
    newlySignedPartners,
    xpResult,
    milestoneRes,
    toast: `💰 Sold ${qBadge} ${refBadge} ${product.shortName} on Sproul for +$${price}! "${quote}"`,
  };
}

// ---------------------------------------------------------------------------
// 16. LOCAL BERKELEY SHOP PARTNERS
// ---------------------------------------------------------------------------
function normalizePartnerId(shopId) {
  if (shopId === 'berkeley_bowl_market') return 'berkeley_bowl';
  if (shopId === 'cheese_board') return 'cheese_board_bakery';
  return shopId;
}

export function unlockShopPartner(state, shopId, audio = null) {
  const st = ensureStartup(state);
  const canonId = normalizePartnerId(shopId);
  const partner = PARTNER_SHOPS[canonId];
  if (!st || !partner) return { unlocked: false, alreadyPartner: false, partner: null };

  if (st.partners.includes(canonId)) {
    return { unlocked: false, alreadyPartner: true, partner };
  }

  const majorDef = MAJORS[st.major] || MAJORS.hybrid;
  const hasTraction =
    majorDef.instantPartnerPitch ||
    hasSkill(state, 'pitch_charm') ||
    (st.unitsSold || 0) >= 1 ||
    (st.itemsCrafted || 0) >= 1 ||
    (st.inventory?.length || 0) >= 1;

  if (!hasTraction) {
    if (!st.partnerProspects.includes(canonId)) {
      st.partnerProspects.push(canonId);
    }
    return {
      unlocked: false,
      queuedProspect: true,
      partner,
      hint: `${partner.name} loved chatting with you! Craft & sell your first creation to make them an official Local Partner!`,
    };
  }

  st.partners.push(canonId);
  const valGain = partner.dailyRevenue * 35;
  st.valuation = (st.valuation || 1000) + valGain;
  st.todayValuationGain = (st.todayValuationGain || 0) + valGain;

  audio?.playBlessingChime?.();
  const xpResult = addFounderXp(state, 35, audio);
  const milestoneRes = evaluateMilestones(state, audio);

  return {
    unlocked: true,
    partner,
    valuationGain: valGain,
    xpResult,
    milestoneRes,
    toast: `🤝 NEW LOCAL PARTNER: ${partner.name}! (+$${partner.dailyRevenue}/day passive income!)`,
  };
}

export const tryUnlockShopPartner = unlockShopPartner;

// ---------------------------------------------------------------------------
// 17. MORNING ADVANCE (MAYA'S SOLAR AUTO-BUILDER BOT + PASSIVE PARTNER REVENUE)
// ---------------------------------------------------------------------------
export function advanceStartupMorning(state) {
  const st = ensureStartup(state);
  if (!st) return null;

  const majorDef = MAJORS[st.major] || MAJORS.hybrid;
  const unlockedCount = getUnlockedBenchCount(state);

  // 1. Reset daily tinker flags & run Maya's Solar Auto-Builder Bot (unlocked at Milestone 3 or Jacobs Lease!)
  let autoBotTicks = 0;
  for (let i = 0; i < unlockedCount; i++) {
    const bench = st.workbenches[i];
    if (!bench) continue;
    bench.tinkeredToday = false;
    if (bench.blueprintId && !bench.ready && st.autoBotUnlocked) {
      bench.daysDone = Math.min(bench.daysRequired, bench.daysDone + 1);
      bench.quality = rollQualityStars(state, bench.quality);
      if (bench.daysDone >= bench.daysRequired) bench.ready = true;
      autoBotTicks++;
    }
  }

  // 2. Local Shop Partner Passive Daily Revenue (+50% boost with Berkeley Retail Empire skill!)
  let partnerIncome = 0;
  const partnerBreakdown = [];
  const empireMult = hasSkill(state, 'retail_empire') ? 1.50 : 1.0;
  if ((st.partnerIncomeUnlocked || st.milestonesCompleted.includes('m2_partners') || hasSkill(state, 'retail_empire')) && st.partners.length > 0) {
    for (const sid of st.partners) {
      const p = PARTNER_SHOPS[sid];
      if (!p) continue;
      const amt = Math.round(p.dailyRevenue * (majorDef.partnerDailyMult || 1.0) * empireMult);
      partnerIncome += amt;
      partnerBreakdown.push({ id: sid, name: p.name, amount: amt });
    }
    if (partnerIncome > 0) {
      adjustBucks(state, partnerIncome);
      st.totalRevenue = (st.totalRevenue || 0) + partnerIncome;
      st.valuation = (st.valuation || 1000) + partnerIncome * 2;
    }
  }

  if (!st.demoDayCompleted) {
    st.chadwickHype = Math.min(6400, (st.chadwickHype || 5000) + 250);
  }

  const morningSummary = {
    startupName: st.startupName,
    major: st.major,
    majorName: majorDef.name,
    hqTier: st.hqTier,
    sproulSales: st.todayRevenue || 0,
    unitsSoldToday: st.todayUnitsSold || 0,
    partnerIncome,
    partnerBreakdown,
    autoBotTicks,
    autoBotUnlocked: Boolean(st.autoBotUnlocked),
    valuation: st.valuation || 1000,
    valuationGain: (st.todayValuationGain || 0) + partnerIncome * 2,
    chadwickHype: st.chadwickHype || 5000,
    totalRevenue: st.totalRevenue || 0,
    partnersCount: st.partners.length,
    milestonesCount: st.milestonesCompleted.length,
    level: st.level || 1,
    trophiesCount: st.trophies?.length || 0,
  };

  st.todayRevenue = 0;
  st.todayPartnerIncome = partnerIncome;
  st.todayUnitsSold = 0;
  st.todayAutoBotTicks = autoBotTicks;
  st.todayValuationGain = 0;

  return morningSummary;
}

// ---------------------------------------------------------------------------
// 18. FIVE STORYLINE MILESTONES, HQ UPGRADES & STORY BEATS
// ---------------------------------------------------------------------------
function queueStoryBeat(st, beatId) {
  if (!beatId || !STORY_BEATS[beatId]) return;
  if (st.seenStoryBeats.includes(beatId) || st.pendingStoryBeats.includes(beatId)) return;
  st.pendingStoryBeats.push(beatId);
}

export function upgradeHqIfReady(state, audio = null) {
  const st = ensureStartup(state);
  if (!st) return { upgraded: false, hqTier: 1 };

  let targetTier = st.hqTier || 1;
  if (st.milestonesCompleted.includes('m4_berkeley_soul') || hasSkill(state, 'dorm_upgrade_2')) {
    targetTier = Math.max(targetTier, 3);
  } else if (st.milestonesCompleted.includes('m3_lab_stacks') || hasSkill(state, 'dorm_upgrade_1')) {
    targetTier = Math.max(targetTier, 2);
  }

  if (targetTier > st.hqTier) {
    st.hqTier = targetTier;
    audio?.playMilestoneFanfare?.();
    return {
      upgraded: true,
      hqTier: st.hqTier,
      title: st.hqTier === 3
        ? 'Tier 3 · Downtown SkyDeck Penthouse HQ (9 Benches!)'
        : 'Tier 2 · Jacobs Makerspace Studio (6 Benches!)',
    };
  }
  return { upgraded: false, hqTier: st.hqTier };
}

export function evaluateMilestones(state, audio = null) {
  const st = ensureStartup(state);
  if (!st) return { newlyCompleted: [], hqUpgraded: false, newBeats: [] };

  const newlyCompleted = [];
  const newBeats = [];
  let hqUpgraded = false;

  for (const m of MILESTONES) {
    if (st.milestonesCompleted.includes(m.id)) continue;
    const allMet = m.requirements.every((req) => {
      try {
        return Boolean(req.check(state));
      } catch {
        return false;
      }
    });
    if (!allMet) continue;

    st.milestonesCompleted.push(m.id);
    newlyCompleted.push(m);

    const r = m.rewards || {};
    if (r.bucks) adjustBucks(state, r.bucks);
    if (r.credits) adjustCredits(state, r.credits);
    if (r.valuation) {
      st.valuation = (st.valuation || 1000) + r.valuation;
      st.todayValuationGain = (st.todayValuationGain || 0) + r.valuation;
    }
    if (r.boothTier && r.boothTier > st.boothTier) {
      st.boothTier = r.boothTier;
    }

    // Bonus Skill XP per milestone!
    addFounderXp(state, 55, null);

    if (m.id === 'm1_proof') {
      for (const id of ['riso_zine', 'boba_coaster', 'solar_lamp', 'bearmap_app']) {
        if (!st.unlockedBlueprints.includes(id)) st.unlockedBlueprints.push(id);
      }
    } else if (m.id === 'm2_partners') {
      st.partnerIncomeUnlocked = true;
      for (const id of ['matcha_kit', 'squirrel_box']) {
        if (!st.unlockedBlueprints.includes(id)) st.unlockedBlueprints.push(id);
      }
    } else if (m.id === 'm3_lab_stacks') {
      st.autoBotUnlocked = true;
      if (!st.unlockedBlueprints.includes('lofi_synth')) st.unlockedBlueprints.push('lofi_synth');
    } else if (m.id === 'm4_berkeley_soul') {
      st.sweepUnlocked = true;
      if (!st.unlockedBlueprints.includes('golden_carillon')) st.unlockedBlueprints.push('golden_carillon');
    } else if (m.id === 'm5_demo_day') {
      st.demoDayReady = true;
      state.graduationReady = true;
    }

    const up = upgradeHqIfReady(state, null);
    if (up.upgraded) hqUpgraded = true;

    if (m.storyBeatId) {
      queueStoryBeat(st, m.storyBeatId);
      newBeats.push(m.storyBeatId);
    }
  }

  if (newlyCompleted.length > 0) {
    if (newlyCompleted.some((m) => m.id === 'm5_demo_day')) {
      audio?.playDemoDayApplause?.();
    } else {
      audio?.playMilestoneFanfare?.();
    }
  }

  return { newlyCompleted, hqUpgraded, newBeats };
}

export function getMilestoneStatuses(state) {
  const st = ensureStartup(state);
  return MILESTONES.map((m) => {
    const completed = Boolean(st?.milestonesCompleted?.includes(m.id));
    const requirements = m.requirements.map((req) => ({
      key: req.key,
      label: req.label,
      done: completed || Boolean(req.check(state)),
    }));
    return {
      id: m.id,
      index: m.index,
      act: m.act,
      title: m.title,
      subtitle: m.subtitle,
      rewardSummary: m.rewardSummary,
      rewards: { ...m.rewards },
      completed,
      progress: requirements.filter((r) => r.done).length,
      total: requirements.length,
      requirements,
    };
  });
}

export function getStoryBeat(id, state = null) {
  const raw = STORY_BEATS[id];
  if (!raw) return null;
  const playerName = state?.playerName || 'Nový student';
  const startupName = state?.startup?.startupName || 'Dejvice Startup';
  const majorName = MAJORS[state?.startup?.major]?.name_cs || MAJORS.hybrid.name_cs;

  const interpolate = (str) =>
    String(str || '')
      .replace(/\{playerName\}/g, playerName)
      .replace(/\{startupName\}/g, startupName)
      .replace(/\{majorName\}/g, majorName);
  const resolve = (str) => interpolate(t(String(str || '')));

  return {
    ...raw,
    chapter: resolve(raw.chapter),
    title: resolve(raw.title),
    ctaLabel: resolve(raw.ctaLabel),
    body: resolve(raw.body),
    speakerName: raw.speakerName ? resolve(raw.speakerName) : '',
    speakerRole: raw.speakerRole ? resolve(raw.speakerRole) : '',
    appearance: raw.appearance || null,
  };
}

export function getNextPendingStoryBeat(state) {
  const st = ensureStartup(state);
  if (!st || !Array.isArray(st.pendingStoryBeats) || st.pendingStoryBeats.length === 0) {
    return null;
  }
  const beatId = st.pendingStoryBeats[0];
  return getStoryBeat(beatId, state);
}

export function markStoryBeatSeen(state, beatId) {
  const st = ensureStartup(state);
  if (!st || !beatId) return;
  st.pendingStoryBeats = st.pendingStoryBeats.filter((id) => id !== beatId);
  if (!st.seenStoryBeats.includes(beatId)) {
    st.seenStoryBeats.push(beatId);
  }
}

export function triggerDemoDayFinale(state, audio = null) {
  const st = ensureStartup(state);
  if (!st) return null;
  st.demoDayReady = true;
  st.demoDayCompleted = true;
  state.graduated = true;
  state.graduationReady = true;
  if (!st.milestonesCompleted.includes('m5_demo_day')) {
    st.milestonesCompleted.push('m5_demo_day');
  }
  st.valuation = Math.max(st.valuation || 1000, 18500);
  audio?.playDemoDayApplause?.();
  return {
    beat: getStoryBeat('demo_day_finale', state),
    valuation: st.valuation,
    startupName: st.startupName,
  };
}
