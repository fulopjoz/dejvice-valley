// ============================================================================
// Dejvická Valley — Slice NPC roster (contract-driven, bilingual)
// Source of truth: docs/contract/world-contract.json → npc_slice.slots (20 slots).
// homeTile/anchor/zone come from the contract — never hand-edit coordinates.
// All user-facing text is a t-key (npc.<id>.*); locales/{cs,en}.js hold the strings.
// Names are fictional campus-archetype characters (no real people).
// ============================================================================

import { sliceNpcSlots, RIVAL_TILE } from '../world/sliceData.js';
import { t } from '../i18n.js';

export const DEJVICE_ROSTER_ZONES = {
  technicka: 'Technická',
  vitezne_namesti: 'Vítězné náměstí',
  thakurova: 'Thákurova',
  podbaba: 'Podbaba',
  rektorat: 'Rektorát',
};

// Daily schedule: fromHour is local hour (0-23); when hour24 >= fromHour the
// entry wins (latest wins). Anchors are 'campus' (day, home neighborhood) and
// 'dorm' (night, the dejvicka_kolej dormitory door).
const DAILY_SCHEDULE = [
  { fromHour: 19, anchor: 'dorm' },
  { fromHour: 6, anchor: 'campus' },
];

// Per-slot archetype + bilingual profile (fictional campus-archetype characters).
const PROFILES = {
  npc_slice_1: { archetype_cs: 'pouliční hudebník', archetype_en: 'metro busker', major_cs: 'informatika', major_en: 'computer science', year_cs: '2. ročník', year_en: '2nd year', behavior: 'walk', appearance: { skinTone: 0xf2c79f, hairStyle: 'wavy', hairColor: 0x241b15, outfitType: 'hoodie', topColor: 0x35576f, bottomColor: 0x2c3038, shoeColor: 0xe3ded4, accessory: 'lanyard', prop: 'flyer' } },
  npc_slice_2: { archetype_cs: 'metro prodavač', archetype_en: 'metro seller', major_cs: 'strojírenství', major_en: 'mechanical engineering', year_cs: '1. ročník', year_en: '1st year', behavior: 'walk', appearance: { skinTone: 0xc68a5e, hairStyle: 'afro', hairColor: 0x171413, outfitType: 'jersey', topColor: 0x1f3a5c, bottomColor: 0x262930, shoeColor: 0xf0b95a, accessory: 'headphones', prop: 'flyer' } },
  npc_slice_3: { archetype_cs: 'prodavačka u Kulaťáku', archetype_en: 'plaza coffee vendor', major_cs: 'pedagogická', major_en: 'pedagogy', year_cs: '3. ročník', year_en: '3rd year', behavior: 'walk', appearance: { skinTone: 0xecc09d, hairStyle: 'braids', hairColor: 0x1c1715, outfitType: 'sweater', topColor: 0x2d6a4f, bottomColor: 0x4b4237, shoeColor: 0xd9d2c5, accessory: 'tote', prop: 'clipboard' } },
  npc_slice_4: { archetype_cs: 'student z Kulaťáku', archetype_en: 'plaza student', major_cs: 'informatika', major_en: 'computer science', year_cs: '4. ročník', year_en: '4th year', behavior: 'walk', appearance: { skinTone: 0xf1c7a6, hairStyle: 'ponytail', hairColor: 0x1b1918, outfitType: 'hoodie', topColor: 0x003262, bottomColor: 0x242c3a, shoeColor: 0xf2f0eb, accessory: 'lanyard', prop: 'flyer' } },
  npc_slice_5: { archetype_cs: 'knihovník NTK', archetype_en: 'NTK librarian', major_cs: 'knihovnictví', major_en: 'library science', year_cs: 'M.A.', year_en: 'M.A.', behavior: 'walk', appearance: { skinTone: 0xb67b54, hairStyle: 'long', hairColor: 0x1c1715, outfitType: 'blazer', topColor: 0x173a52, bottomColor: 0x2b2830, shoeColor: 0x3d332a, accessory: 'tote', prop: 'clipboard' } },
  npc_slice_6: { archetype_cs: 'student z NTK', archetype_en: 'NTK study partner', major_cs: 'stavebnictví', major_en: 'civil engineering', year_cs: '3. ročník', year_en: '3rd year', behavior: 'walk', appearance: { skinTone: 0xf2c79f, hairStyle: 'short', hairColor: 0x241b15, outfitType: 'hoodie', topColor: 0x37475a, bottomColor: 0x262c33, shoeColor: 0xe3ded4, accessory: 'lanyard', prop: 'flyer' } },
  npc_slice_7: { archetype_cs: 'hacker FEL', archetype_en: 'FEL hacker', major_cs: 'kybernetika', major_en: 'cybernetics', year_cs: '4. ročník', year_en: '4th year', behavior: 'walk', appearance: { skinTone: 0xe8c19a, hairStyle: 'cap', hairColor: 0x241b15, outfitType: 'jacket', topColor: 0x1f3a2a, bottomColor: 0x2a2e34, shoeColor: 0x31424f, accessory: 'headphones', prop: 'laptop' } },
  npc_slice_8: { archetype_cs: 'student z FEL', archetype_en: 'FEL robotics student', major_cs: 'automatizace', major_en: 'automation', year_cs: '2. ročník', year_en: '2nd year', behavior: 'walk', appearance: { skinTone: 0xc68a5e, hairStyle: 'wavy', hairColor: 0x171413, outfitType: 'sweater', topColor: 0x2d6a4f, bottomColor: 0x4b4237, shoeColor: 0xd9d2c5, accessory: 'tote', prop: 'flyer' } },
  npc_slice_9: { archetype_cs: 'student koleje', archetype_en: 'dorm student', major_cs: 'informatika', major_en: 'computer science', year_cs: '1. ročník', year_en: '1st year', behavior: 'walk', appearance: { skinTone: 0xf2c79f, hairStyle: 'bob', hairColor: 0x241b15, outfitType: 'hoodie', topColor: 0x54363a, bottomColor: 0x2b2830, shoeColor: 0xe3ded4, accessory: 'scarf', prop: 'flyer' } },
  npc_slice_10: { archetype_cs: 'student koleje', archetype_en: 'dorm student', major_cs: 'strojírenství', major_en: 'mechanical engineering', year_cs: '2. ročník', year_en: '2nd year', behavior: 'walk', appearance: { skinTone: 0xe8c19a, hairStyle: 'bun', hairColor: 0x1c1715, outfitType: 'sweater', topColor: 0x31424f, bottomColor: 0x272b31, shoeColor: 0xc4b9a8, accessory: 'lanyard', prop: 'flyer' } },
  npc_slice_11: { archetype_cs: 'biochemik', archetype_en: 'biochemistry researcher', major_cs: 'biochemie', major_en: 'biochemistry', year_cs: 'PhD', year_en: 'PhD', behavior: 'walk', appearance: { skinTone: 0xf2c79f, hairStyle: 'long', hairColor: 0x241b15, outfitType: 'blazer', topColor: 0x173a52, bottomColor: 0x2b2830, shoeColor: 0x3d332a, accessory: 'lanyard', prop: 'clipboard' } },
  npc_slice_12: { archetype_cs: 'postgraduální student', archetype_en: 'PhD student', major_cs: 'biochemie', major_en: 'biochemistry', year_cs: 'PhD', year_en: 'PhD', behavior: 'walk', appearance: { skinTone: 0xc68a5e, hairStyle: 'short', hairColor: 0x1c1715, outfitType: 'hoodie', topColor: 0x37475a, bottomColor: 0x262c33, shoeColor: 0xe3ded4, accessory: 'headphones', prop: 'laptop' } },
  npc_slice_13: { archetype_cs: 'kuchař menzy', archetype_en: 'menza cook', major_cs: 'potravinářské inženýrství', major_en: 'food engineering', year_cs: 'M.A.', year_en: 'M.A.', behavior: 'walk', appearance: { skinTone: 0xecc09d, hairStyle: 'cap', hairColor: 0x241b15, outfitType: 'jersey', topColor: 0x1f3a5c, bottomColor: 0x262930, shoeColor: 0x31424f, accessory: 'none', prop: 'clipboard' } },
  npc_slice_14: { archetype_cs: 'studentka biotechnologie', archetype_en: 'biotech student', major_cs: 'biotechnologie', major_en: 'biotechnology', year_cs: '2. ročník', year_en: '2nd year', behavior: 'walk', appearance: { skinTone: 0xf1c7a6, hairStyle: 'braids', hairColor: 0x1b1918, outfitType: 'sweater', topColor: 0x2d6a4f, bottomColor: 0x4b4237, shoeColor: 0xd9d2c5, accessory: 'tote', prop: 'flyer' } },
  npc_slice_15: { archetype_cs: 'chemik z VŠCHT', archetype_en: 'VŠCHT chemist', major_cs: 'organická chemie', major_en: 'organic chemistry', year_cs: 'M.A.', year_en: 'M.A.', behavior: 'walk', appearance: { skinTone: 0xe8c19a, hairStyle: 'wavy', hairColor: 0x1c1715, outfitType: 'sweater', topColor: 0x31424f, bottomColor: 0x272b31, shoeColor: 0xc4b9a8, accessory: 'lanyard', prop: 'clipboard' } },
  npc_slice_16: { archetype_cs: 'technický pracovník z VŠCHT', archetype_en: 'VŠCHT lab tech', major_cs: 'analytická chemie', major_en: 'analytical chemistry', year_cs: '3. ročník', year_en: '3rd year', behavior: 'walk', appearance: { skinTone: 0xf2c79f, hairStyle: 'short', hairColor: 0x241b15, outfitType: 'patagonia_vest', topColor: 0x1f3a2a, bottomColor: 0x2a2e34, shoeColor: 0x31424f, accessory: 'backpack', prop: 'laptop' } },
  npc_slice_17: { archetype_cs: 'receptionistka hotelu', archetype_en: 'hotel concierge', major_cs: 'hotelnictví', major_en: 'hospitality', year_cs: '2. ročník', year_en: '2nd year', behavior: 'walk', appearance: { skinTone: 0xc68a5e, hairStyle: 'bob', hairColor: 0x241b15, outfitType: 'blazer', topColor: 0x54363a, bottomColor: 0x2b2830, shoeColor: 0xe3ded4, accessory: 'scarf', prop: 'none' } },
  npc_slice_18: { archetype_cs: 'nosič zavazadel', archetype_en: 'hotel bellhop', major_cs: 'hotelnictví', major_en: 'hospitality', year_cs: '1. ročník', year_en: '1st year', behavior: 'walk', appearance: { skinTone: 0xf2c79f, hairStyle: 'ponytail', hairColor: 0x1c1715, outfitType: 'varsity_jacket', topColor: 0x3a5a6b, bottomColor: 0x2c3038, shoeColor: 0xf0b95a, accessory: 'none', prop: 'pitch_tablet' } },
  npc_slice_19: { archetype_cs: 'úředník rektorátu', archetype_en: 'rektorat clerk', major_cs: 'administrativa', major_en: 'administration', year_cs: 'M.A.', year_en: 'M.A.', behavior: 'walk', appearance: { skinTone: 0xecc09d, hairStyle: 'bun', hairColor: 0x171413, outfitType: 'blazer', topColor: 0x1f3a3a, bottomColor: 0x272b31, shoeColor: 0x31424f, accessory: 'lanyard', prop: 'clipboard' } },
  npc_slice_20: { archetype_cs: 'studijní úředník', archetype_en: 'study officer', major_cs: 'veřejné právo', major_en: 'public law', year_cs: '4. ročník', year_en: '4th year', behavior: 'walk', appearance: { skinTone: 0xf2c79f, hairStyle: 'short', hairColor: 0x241b15, outfitType: 'jacket', topColor: 0x35576f, bottomColor: 0x242c3a, shoeColor: 0xe3ded4, accessory: 'sunglasses', prop: 'none' } },
};

const PROFILE_BY_ID = PROFILES;

// ---------------------------------------------------------------------------
// Rival — Vojtěch Král of Shipnul.to (bible §1). NOT a contract npc_slice slot:
// the rival is a distinct appended entry, kept out of sliceNpcSlots() so the
// 20-slot roster gate stays untouched. Home comes from the contract's rival
// slot (sliceData.RIVAL_TILE) — never hand-edited.
// ---------------------------------------------------------------------------
export const RIVAL_ID = 'rival_vojtech';

export const RIVAL_DEF = {
  id: RIVAL_ID,
  isRival: true,
  name: `npc.${RIVAL_ID}.name`,
  major: `npc.${RIVAL_ID}.major`,
  year: `npc.${RIVAL_ID}.year`,
  zone: 'vitezne_namesti',
  homeTile: RIVAL_TILE ? { ...RIVAL_TILE } : null,
  behavior: 'idle',
  facing: 'left',
  greeting: `npc.${RIVAL_ID}.greeting`,
  dialogue: [],
  ambientChatter: [],
  archetype_cs: 'zakladatel a CEO Shipnul.to',
  archetype_en: 'Shipnul.to founder & CEO',
  appearance: {
    skinTone: 0xe8c19a, hairStyle: 'short', hairColor: 0x241b15,
    outfitType: 'jacket', topColor: 0x7c3aed, bottomColor: 0x2c3a5c,
    shoeColor: 0xf2f0eb, accessory: 'headphones', prop: 'flyer',
  },
};


export const DEJVICE_ROSTER = sliceNpcSlots().map((slot) => {
  const profile = PROFILE_BY_ID[slot.id];
  if (!profile) {
    throw new Error(`DEJVICE_ROSTER: no archetype profile for contract slot '${slot.id}'`);
  }
  const id = slot.id;
  return {
    id,
    name: `npc.${id}.name`,
    major: `npc.${id}.major`,
    year: `npc.${id}.year`,
    zone: slot.zone,
    anchor: slot.anchor,
    homeTile: { x: slot.tile[0], y: slot.tile[1] },
    behavior: profile.behavior,
    appearance: profile.appearance,
    greeting: `npc.${id}.greeting`,
    dialogue: [`npc.${id}.line.0`, `npc.${id}.line.1`, `npc.${id}.line.2`],
    ambientChatter: [`npc.${id}.chatter.0`, `npc.${id}.chatter.1`],
    archetype_cs: profile.archetype_cs,
    archetype_en: profile.archetype_en,
    schedule: DAILY_SCHEDULE.map((e) => ({ ...e })),
  };
});

// Render-time localized text (the roster stores t-keys, never raw strings).
export function npcName(npc) {
  return t(npc?.name);
}
export function npcMajor(npc) {
  return t(npc?.major);
}
export function npcYear(npc) {
  return t(npc?.year);
}
export function npcGreeting(npc) {
  return t(npc?.greeting);
}
export function npcDialogue(npc) {
  return Array.isArray(npc?.dialogue) ? npc.dialogue.map((k) => t(k)) : [];
}
export function npcAmbientChatter(npc) {
  return Array.isArray(npc?.ambientChatter) ? npc.ambientChatter.map((k) => t(k)) : [];
}
export function npcZoneLabel(npc) {
  return t(`npc.zone.${npc?.zone}`);
}
